import { existsSync, readFileSync } from 'node:fs';
import type { ColumnIR, ForeignKeyIR, IndexIR, NormalizedSchema, TableIR } from '../ir/types.js';
import { asStringArray } from '../ir/normalize.js';

/**
 * Lightweight Prisma schema parser — enough for design audit (models, fields, ids, relations, indexes).
 * Does not invoke the Prisma engine or a live database.
 */
export function loadPrisma(path: string): NormalizedSchema {
  if (!existsSync(path)) {
    throw new Error(`Prisma schema not found: ${path}`);
  }
  const raw = readFileSync(path, 'utf8');
  if (!/model\s+\w+\s*\{/.test(raw)) {
    throw new Error(`No Prisma models found in ${path}. Expected model ModelName { … }.`);
  }
  const models = [...raw.matchAll(/model\s+(\w+)\s*\{([^}]*)\}/g)];

  const tables: TableIR[] = [];
  for (const m of models) {
    const name = m[1];
    const body = m[2];
    const lines = body
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('//'));

    const columns: ColumnIR[] = [];
    const indexes: IndexIR[] = [];
    const foreignKeys: ForeignKeyIR[] = [];
    let idxCounter = 0;

    for (const line of lines) {
      if (line.startsWith('@@')) {
        const indexMatch = line.match(/@@index\(\[([^\]]+)\](?:,\s*map:\s*"([^"]+)")?\)/);
        if (indexMatch) {
          indexes.push({
            name: indexMatch[2] || `idx_${name}_${++idxCounter}`,
            columns: asStringArray(indexMatch[1].split(',').map((s) => s.trim().replace(/"/g, ''))),
            unique: false,
          });
        }
        const uniqueMatch = line.match(/@@unique\(\[([^\]]+)\]/);
        if (uniqueMatch) {
          indexes.push({
            name: `uq_${name}_${++idxCounter}`,
            columns: asStringArray(uniqueMatch[1].split(',').map((s) => s.trim().replace(/"/g, ''))),
            unique: true,
          });
        }
        const idMatch = line.match(/@@id\(\[([^\]]+)\]/);
        if (idMatch) {
          const cols = asStringArray(idMatch[1].split(',').map((s) => s.trim().replace(/"/g, '')));
          indexes.push({ name: 'PRIMARY', columns: cols, unique: true, primary: true });
          for (const c of columns) {
            if (cols.includes(c.name)) c.primaryKey = true;
          }
        }
        continue;
      }

      // relation-only field: posts Post[]
      const relOnly = line.match(/^(\w+)\s+(\w+)(\[\])?(\?)?\s+@relation\(/);
      if (relOnly && !line.match(/^(\w+)\s+(String|Int|BigInt|Float|Decimal|Boolean|DateTime|Bytes|Json|Unsupported)/)) {
        // Skip pure relation fields for column list; FK attrs handled below when fields present
        const rel = parseRelation(line);
        if (rel?.fields?.length && rel.references?.length) {
          foreignKeys.push({
            name: `rel_${name}_${relOnly[1]}`,
            columns: rel.fields,
            referencedTable: relOnly[2],
            referencedColumns: rel.references,
            onDelete: rel.onDelete ?? null,
          });
        }
        continue;
      }

      const field = line.match(
        /^(\w+)\s+(\w+)(\[\])?(\?)?(.*)$/,
      );
      if (!field) continue;
      const [, fname, ftype, , optional, attrs = ''] = field;
      if (/^(String|Int|BigInt|Float|Decimal|Boolean|DateTime|Bytes|Json)$/.test(ftype) === false && attrs.includes('@relation')) {
        const rel = parseRelation(line);
        if (rel?.fields?.length && rel.references?.length) {
          foreignKeys.push({
            name: `rel_${name}_${fname}`,
            columns: rel.fields,
            referencedTable: ftype,
            referencedColumns: rel.references,
            onDelete: rel.onDelete ?? null,
          });
        }
        continue;
      }
      if (!/^(String|Int|BigInt|Float|Decimal|Boolean|DateTime|Bytes|Json|Unsupported)/.test(ftype)) {
        continue;
      }

      const col: ColumnIR = {
        name: fname,
        type: ftype.toUpperCase(),
        nullable: Boolean(optional),
        primaryKey: attrs.includes('@id'),
        unique: attrs.includes('@unique') || attrs.includes('@id'),
      };
      columns.push(col);
      if (attrs.includes('@id')) {
        indexes.push({ name: 'PRIMARY', columns: [fname], unique: true, primary: true });
      } else if (attrs.includes('@unique')) {
        indexes.push({ name: `uq_${fname}`, columns: [fname], unique: true });
      }
    }

    tables.push({ name, columns, indexes, foreignKeys });
  }

  return {
    source: 'prisma',
    label: path,
    tables,
    notes: ['Parsed from schema.prisma (no live database connection).'],
  };
}

function parseRelation(line: string): {
  fields?: string[];
  references?: string[];
  onDelete?: string;
} | null {
  const fields = line.match(/fields:\s*\[([^\]]+)\]/);
  const references = line.match(/references:\s*\[([^\]]+)\]/);
  const onDelete = line.match(/onDelete:\s*(\w+)/);
  if (!fields && !references) return null;
  return {
    fields: fields?.[1].split(',').map((s) => s.trim()),
    references: references?.[1].split(',').map((s) => s.trim()),
    onDelete: onDelete?.[1],
  };
}
