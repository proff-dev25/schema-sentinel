import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { ColumnIR, ForeignKeyIR, IndexIR, NormalizedSchema, TableIR } from '../ir/types.js';
import { asStringArray } from '../ir/normalize.js';

/**
 * Parse Laravel migration PHP for Schema::create blueprints.
 * Best-effort static audit when no live DB is available.
 */
export function loadLaravel(path: string): NormalizedSchema {
  if (!existsSync(path)) throw new Error(`Laravel migrations path not found: ${path}`);

  const files = collectPhp(path).sort();
  if (!files.length) throw new Error(`No PHP migration files under ${path}`);

  const tableMap = new Map<string, TableIR>();

  for (const file of files) {
    const raw = readFileSync(file, 'utf8');
    // Schema::create('users', function (Blueprint $table) { ... });
    const createRe =
      /Schema::create\(\s*['"](\w+)['"]\s*,\s*function\s*\([^)]*\)\s*\{([\s\S]*?)\}\s*\)\s*;/g;
    let m: RegExpExecArray | null;
    while ((m = createRe.exec(raw))) {
      const name = m[1]!;
      const body = m[2]!;
      tableMap.set(name, parseBlueprint(name, body));
    }

    // Schema::table('users', ...) — merge indexes/fks
    const alterRe =
      /Schema::table\(\s*['"](\w+)['"]\s*,\s*function\s*\([^)]*\)\s*\{([\s\S]*?)\}\s*\)\s*;/g;
    while ((m = alterRe.exec(raw))) {
      const name = m[1]!;
      const existing = tableMap.get(name) || {
        name,
        columns: [],
        indexes: [],
        foreignKeys: [],
      };
      const patch = parseBlueprint(name, m[2]!);
      existing.columns.push(...patch.columns);
      existing.indexes.push(...patch.indexes);
      existing.foreignKeys.push(...patch.foreignKeys);
      tableMap.set(name, existing);
    }
  }

  const tables = [...tableMap.values()];
  if (!tables.length) {
    throw new Error(`No Schema::create tables found under ${path}`);
  }

  return {
    source: 'laravel',
    label: path,
    tables,
    notes: ['Parsed from Laravel migration PHP (static — prefer --mysql/--sqlite against a real DB when possible).'],
  };
}

function parseBlueprint(table: string, body: string): TableIR {
  const columns: ColumnIR[] = [];
  const indexes: IndexIR[] = [];
  const foreignKeys: ForeignKeyIR[] = [];

  for (const line of body.split('\n').map((l) => l.trim()).filter(Boolean)) {
    if (line.startsWith('//') || line.startsWith('/*')) continue;

    if (/\$table->id\(/.test(line) || /\$table->bigIncrements\(/.test(line)) {
      columns.push({ name: 'id', type: 'BIGINT', nullable: false, primaryKey: true });
      indexes.push({ name: 'PRIMARY', columns: ['id'], unique: true, primary: true });
      continue;
    }
    if (/\$table->uuid\(['"]id['"]\)/.test(line) || /\$table->uuid\('id'\)/.test(line)) {
      columns.push({ name: 'id', type: 'UUID', nullable: false, primaryKey: true });
      indexes.push({ name: 'PRIMARY', columns: ['id'], unique: true, primary: true });
      continue;
    }
    if (/\$table->timestamps\(/.test(line)) {
      columns.push(
        { name: 'created_at', type: 'TIMESTAMP', nullable: true },
        { name: 'updated_at', type: 'TIMESTAMP', nullable: true },
      );
      continue;
    }
    if (/\$table->softDeletes\(/.test(line)) {
      columns.push({ name: 'deleted_at', type: 'TIMESTAMP', nullable: true });
      continue;
    }

    const col = line.match(
      /\$table->(string|text|integer|bigInteger|boolean|json|uuid|foreignId|unsignedBigInteger|dateTime|timestamp|float|decimal)\(\s*['"](\w+)['"]/,
    );
    if (col) {
      const type = col[1] === 'foreignId' ? 'BIGINT' : col[1]!.toUpperCase();
      const name = col[2]!;
      const nullable = /->nullable\(/.test(line);
      const unique = /->unique\(/.test(line);
      columns.push({ name, type, nullable, unique, primaryKey: false });
      if (unique) indexes.push({ name: `uq_${name}`, columns: [name], unique: true });
      if (col[1] === 'foreignId' || /->constrained\(/.test(line)) {
        const refTable =
          line.match(/->constrained\(\s*['"](\w+)['"]\s*\)/)?.[1] ||
          (name.endsWith('_id') ? pluralize(name.slice(0, -3)) : 'unknown');
        foreignKeys.push({
          name: `fk_${table}_${name}`,
          columns: [name],
          referencedTable: refTable,
          referencedColumns: ['id'],
        });
      }
      continue;
    }

    const idx = line.match(/\$table->index\(\s*\[([^\]]+)\]/);
    if (idx) {
      const cols = asStringArray(idx[1]!.split(',').map((s) => s.trim().replace(/['"]/g, '')));
      indexes.push({ name: `idx_${table}_${cols.join('_')}`, columns: cols, unique: false });
      continue;
    }
    const uq = line.match(/\$table->unique\(\s*\[([^\]]+)\]/);
    if (uq) {
      const cols = asStringArray(uq[1]!.split(',').map((s) => s.trim().replace(/['"]/g, '')));
      indexes.push({ name: `uq_${table}_${cols.join('_')}`, columns: cols, unique: true });
      continue;
    }
    const fk = line.match(
      /\$table->foreign\(\s*['"](\w+)['"]\s*\)->references\(\s*['"](\w+)['"]\s*\)->on\(\s*['"](\w+)['"]\s*\)/,
    );
    if (fk) {
      foreignKeys.push({
        name: `fk_${table}_${fk[1]}`,
        columns: [fk[1]!],
        referencedTable: fk[3]!,
        referencedColumns: [fk[2]!],
      });
    }
  }

  return { name: table, columns, indexes, foreignKeys };
}

function collectPhp(path: string): string[] {
  const st = statSync(path);
  if (st.isFile()) return path.endsWith('.php') ? [path] : [];
  const out: string[] = [];
  for (const name of readdirSync(path)) {
    const p = join(path, name);
    const s = statSync(p);
    if (s.isDirectory()) out.push(...collectPhp(p));
    else if (name.endsWith('.php')) out.push(p);
  }
  return out;
}

function pluralize(word: string): string {
  if (word.endsWith('y')) return word.slice(0, -1) + 'ies';
  if (word.endsWith('s')) return word + 'es';
  return word + 's';
}
