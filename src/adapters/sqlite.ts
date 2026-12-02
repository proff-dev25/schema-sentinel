import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import type { ColumnIR, ForeignKeyIR, IndexIR, NormalizedSchema, TableIR } from '../ir/types.js';

export function loadSqlite(path: string): NormalizedSchema {
  if (!existsSync(path)) {
    throw new Error(`SQLite file not found: ${path}`);
  }

  const tableNames = sql(path, `SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name;`)
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const tables: TableIR[] = [];
  for (const name of tableNames) {
    const colLines = sql(path, `PRAGMA table_info(${quoteIdent(name)});`);
    const columns: ColumnIR[] = colLines
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => {
        // cid|name|type|notnull|dflt_value|pk
        const parts = splitPipe(line);
        return {
          name: parts[1] || '',
          type: (parts[2] || 'ANY').toUpperCase(),
          nullable: parts[3] === '0' && parts[5] === '0',
          primaryKey: Number(parts[5] || 0) > 0,
          defaultValue: parts[4] === '' ? null : parts[4],
        };
      })
      .filter((c) => c.name);

    const fkLines = sql(path, `PRAGMA foreign_key_list(${quoteIdent(name)});`);
    const fkGroups = new Map<string, ForeignKeyIR>();
    for (const line of fkLines.split('\n').map((l) => l.trim()).filter(Boolean)) {
      // id|seq|table|from|to|on_update|on_delete|match
      const p = splitPipe(line);
      const id = p[0] || '0';
      const existing = fkGroups.get(id);
      if (existing) {
        existing.columns.push(p[3] || '');
        existing.referencedColumns.push(p[4] || '');
      } else {
        fkGroups.set(id, {
          name: `fk_${name}_${id}`,
          columns: [p[3] || ''],
          referencedTable: p[2] || '',
          referencedColumns: [p[4] || ''],
          onUpdate: p[5] || null,
          onDelete: p[6] || null,
        });
      }
    }

    const idxList = sql(path, `PRAGMA index_list(${quoteIdent(name)});`);
    const indexes: IndexIR[] = [];
    for (const line of idxList.split('\n').map((l) => l.trim()).filter(Boolean)) {
      // seq|name|unique|origin|partial
      const p = splitPipe(line);
      const idxName = p[1];
      if (!idxName) continue;
      const parts = sql(path, `PRAGMA index_info(${quoteIdent(idxName)});`)
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((row) => splitPipe(row)[2] || '')
        .filter(Boolean);
      indexes.push({
        name: idxName,
        columns: parts,
        unique: p[2] === '1',
        primary: p[3] === 'pk',
      });
    }

    const pkCols = columns.filter((c) => c.primaryKey).map((c) => c.name);
    if (pkCols.length && !indexes.some((i) => i.primary)) {
      indexes.push({ name: 'PRIMARY', columns: pkCols, unique: true, primary: true });
    }

    tables.push({
      name,
      columns,
      indexes,
      foreignKeys: [...fkGroups.values()],
    });
  }

  return { source: 'sqlite', label: path, tables };
}

function sql(dbPath: string, statement: string): string {
  try {
    return execFileSync('sqlite3', ['-batch', '-noheader', '-separator', '|', dbPath, statement], {
      encoding: 'utf8',
      maxBuffer: 10 * 1024 * 1024,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`sqlite3 failed for ${dbPath}: ${msg}. Install the sqlite3 CLI.`);
  }
}

function splitPipe(line: string): string[] {
  return line.split('|');
}

function quoteIdent(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}
