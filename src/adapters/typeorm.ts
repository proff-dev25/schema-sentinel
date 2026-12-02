import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { ColumnIR, ForeignKeyIR, IndexIR, NormalizedSchema, TableIR } from '../ir/types.js';
import { asStringArray } from '../ir/normalize.js';

/**
 * Parse TypeORM entity classes (@Entity / @Column / @Index / relations).
 */
export function loadTypeorm(path: string): NormalizedSchema {
  if (!existsSync(path)) throw new Error(`TypeORM path not found: ${path}`);

  const files = collectTs(path);
  if (!files.length) throw new Error(`No TypeScript entity files under ${path}`);

  const tables: TableIR[] = [];

  for (const file of files) {
    const raw = readFileSync(file, 'utf8');
    const entityMatch = raw.match(/@Entity\(\s*(?:['"](\w+)['"])?\s*\)[\s\S]*?export\s+class\s+(\w+)/);
    if (!entityMatch) continue;
    const tableName = entityMatch[1] || camelToSnake(entityMatch[2]!);
    const classBody = raw.slice(entityMatch.index || 0);

    const columns: ColumnIR[] = [];
    const indexes: IndexIR[] = [];
    const foreignKeys: ForeignKeyIR[] = [];

    // Class-level @Index
    const classIdx = [...classBody.matchAll(/@Index\(\s*(?:['"][^'"]+['"]\s*,\s*)?\[([^\]]+)\]/g)];
    for (const im of classIdx) {
      const cols = asStringArray(im[1]!.split(',').map((s) => s.trim().replace(/['"]/g, '')));
      indexes.push({ name: `idx_${tableName}_${cols.join('_')}`, columns: cols, unique: false });
    }

    const propBlocks = classBody.split(/(?=@Column|@PrimaryGeneratedColumn|@PrimaryColumn|@ManyToOne|@JoinColumn|@CreateDateColumn|@UpdateDateColumn|@DeleteDateColumn)/);
    for (const block of propBlocks) {
      if (/@PrimaryGeneratedColumn|@PrimaryColumn/.test(block)) {
        const name = propName(block) || 'id';
        const type = typeFromBlock(block) || 'INT';
        columns.push({ name, type, nullable: false, primaryKey: true });
        indexes.push({ name: 'PRIMARY', columns: [name], unique: true, primary: true });
        continue;
      }
      if (/@CreateDateColumn/.test(block)) {
        columns.push({ name: propName(block) || 'createdAt', type: 'TIMESTAMP', nullable: false });
        continue;
      }
      if (/@UpdateDateColumn/.test(block)) {
        columns.push({ name: propName(block) || 'updatedAt', type: 'TIMESTAMP', nullable: false });
        continue;
      }
      if (/@DeleteDateColumn/.test(block)) {
        columns.push({ name: propName(block) || 'deletedAt', type: 'TIMESTAMP', nullable: true });
        continue;
      }
      if (/@Column\(/.test(block)) {
        const name = propName(block);
        if (!name) continue;
        const type = typeFromBlock(block) || 'VARCHAR';
        const nullable = /nullable:\s*true/.test(block);
        const unique = /unique:\s*true/.test(block);
        columns.push({ name, type, nullable, unique });
        if (unique) indexes.push({ name: `uq_${name}`, columns: [name], unique: true });
        continue;
      }
      if (/@ManyToOne/.test(block) && /@JoinColumn/.test(block)) {
        const join = block.match(/@JoinColumn\(\s*\{?\s*name:\s*['"](\w+)['"]/);
        const name = join?.[1] || propName(block);
        if (!name) continue;
        columns.push({ name, type: 'INT', nullable: /nullable:\s*true/.test(block) });
        const target = block.match(/@ManyToOne\(\s*\(\)\s*=>\s*(\w+)/)?.[1] || 'unknown';
        foreignKeys.push({
          name: `fk_${tableName}_${name}`,
          columns: [name],
          referencedTable: camelToSnake(target),
          referencedColumns: ['id'],
        });
      }
    }

    if (columns.length) tables.push({ name: tableName, columns, indexes, foreignKeys });
  }

  if (!tables.length) {
    throw new Error(`No TypeORM @Entity classes found under ${path}`);
  }

  return {
    source: 'typeorm',
    label: path,
    tables,
    notes: ['Parsed from TypeORM entity TypeScript (static — no DB connection).'],
  };
}

function propName(block: string): string | null {
  const m = block.match(/(?:public|private|protected|readonly)?\s*(\w+)\s*[!:?]/);
  return m?.[1] || null;
}

function typeFromBlock(block: string): string | null {
  const t = block.match(/type:\s*['"](\w+)['"]/);
  if (t) return t[1]!.toUpperCase();
  const ts = block.match(/:\s*(string|number|boolean|Date)\s*[;=]/);
  if (!ts) return null;
  return { string: 'VARCHAR', number: 'INT', boolean: 'BOOLEAN', Date: 'TIMESTAMP' }[ts[1]!] || null;
}

function camelToSnake(s: string): string {
  return s.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
}

function collectTs(path: string): string[] {
  const st = statSync(path);
  if (st.isFile()) return /\.tsx?$/.test(path) ? [path] : [];
  const out: string[] = [];
  for (const name of readdirSync(path)) {
    if (name === 'node_modules' || name === 'dist') continue;
    const p = join(path, name);
    const s = statSync(p);
    if (s.isDirectory()) out.push(...collectTs(p));
    else if (/\.tsx?$/.test(name)) out.push(p);
  }
  return out;
}
