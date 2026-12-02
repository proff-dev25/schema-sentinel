import { existsSync, readFileSync } from 'node:fs';
import type { ColumnIR, ForeignKeyIR, IndexIR, NormalizedSchema, TableIR } from '../ir/types.js';
import { asStringArray } from '../ir/normalize.js';

/**
 * Lightweight Drizzle schema parser (pgTable / mysqlTable / sqliteTable).
 * Enough for design audit without executing TypeScript.
 */
export function loadDrizzle(path: string): NormalizedSchema {
  if (!existsSync(path)) throw new Error(`Drizzle schema not found: ${path}`);
  const raw = readFileSync(path, 'utf8');

  const tables: TableIR[] = [];
  // export const users = pgTable('users', { ... })
  const tableRe =
    /(?:export\s+)?const\s+(\w+)\s*=\s*(?:pgTable|mysqlTable|sqliteTable)\(\s*['"](\w+)['"]\s*,\s*\{([\s\S]*?)\}\s*(?:,\s*\(([\s\S]*?)\)\s*=>\s*\(|\))/g;

  let m: RegExpExecArray | null;
  while ((m = tableRe.exec(raw))) {
    const tableName = m[2]!;
    const colsBody = m[3]!;
    const extra = m[4] || '';

    const columns: ColumnIR[] = [];
    const indexes: IndexIR[] = [];
    const foreignKeys: ForeignKeyIR[] = [];

    for (const line of colsBody.split('\n')) {
      const t = line.trim();
      if (!t || t.startsWith('//')) continue;
      const col = t.match(
        /^(\w+)\s*:\s*(serial|integer|bigint|text|varchar|boolean|timestamp|json|uuid|real|numeric|date)\s*\(/i,
      );
      if (!col) continue;
      const name = col[1]!;
      const type = col[2]!.toUpperCase();
      const rest = t.slice(col[0].length);
      const primaryKey = /\.primaryKey\(/.test(rest) || /\.primaryKey\b/.test(t);
      const nullable = !/\.notNull\(/.test(rest);
      columns.push({
        name,
        type,
        nullable: primaryKey ? false : nullable,
        primaryKey,
        unique: /\.unique\(/.test(rest),
      });
      if (primaryKey) {
        indexes.push({ name: 'PRIMARY', columns: [name], unique: true, primary: true });
      } else if (/\.unique\(/.test(rest)) {
        indexes.push({ name: `uq_${name}`, columns: [name], unique: true });
      }

      const ref = rest.match(/\.references\(\s*\(\)\s*=>\s*(\w+)\.(\w+)/);
      if (ref) {
        foreignKeys.push({
          name: `fk_${tableName}_${name}`,
          columns: [name],
          referencedTable: guessTableName(raw, ref[1]!),
          referencedColumns: [ref[2]!],
        });
      }
    }

    // (t) => ({ userIdIdx: index('...').on(t.userId) })
    const idxRe = /index\(\s*['"]([^'"]+)['"]\s*\)\.on\(([^)]+)\)/g;
    let im: RegExpExecArray | null;
    while ((im = idxRe.exec(extra))) {
      const cols = asStringArray(
        im[2]!.split(',').map((s) => s.trim().replace(/^t\./, '').replace(/[^.\w]/g, '').split('.').pop() || ''),
      );
      indexes.push({ name: im[1]!, columns: cols, unique: false });
    }
    const uqRe = /uniqueIndex\(\s*['"]([^'"]+)['"]\s*\)\.on\(([^)]+)\)/g;
    while ((im = uqRe.exec(extra))) {
      const cols = asStringArray(
        im[2]!.split(',').map((s) => s.trim().replace(/^t\./, '').replace(/[^.\w]/g, '').split('.').pop() || ''),
      );
      indexes.push({ name: im[1]!, columns: cols, unique: true });
    }

    tables.push({ name: tableName, columns, indexes, foreignKeys });
  }

  if (!tables.length) {
    throw new Error(
      `No Drizzle tables found in ${path}. Expected pgTable/mysqlTable/sqliteTable('name', { … }).`,
    );
  }

  return {
    source: 'drizzle',
    label: path,
    tables,
    notes: ['Parsed from Drizzle schema TypeScript (static — no DB connection).'],
  };
}

function guessTableName(raw: string, exportName: string): string {
  const m = raw.match(
    new RegExp(`(?:export\\s+)?const\\s+${exportName}\\s*=\\s*(?:pgTable|mysqlTable|sqliteTable)\\(\\s*['"](\\w+)['"]`),
  );
  return m?.[1] || exportName;
}
