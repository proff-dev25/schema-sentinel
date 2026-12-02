import type { Finding, NormalizedSchema } from '../ir/types.js';

const SOFT = ['deleted_at', 'deletedAt', 'is_deleted', 'isDeleted', 'archived_at', 'archivedAt'];

export function softDeleteIndex(schema: NormalizedSchema): Finding[] {
  const out: Finding[] = [];
  for (const table of schema.tables) {
    for (const col of table.columns) {
      if (!SOFT.includes(col.name)) continue;
      const indexed = table.indexes.some((i) => i.columns[0] === col.name);
      if (!indexed) {
        out.push({
          id: `soft-delete:${table.name}:${col.name}`,
          rule: 'soft-delete-index',
          severity: 'high',
          title: 'Soft-delete column without index',
          table: table.name,
          column: col.name,
          detail: `${table.name}.${col.name} looks like a soft-delete flag/timestamp but is not indexed.`,
          hint: 'Index the soft-delete column (often as a partial/filtered index where supported) — most list queries filter it.',
          fixSnippet:
            schema.source === 'prisma'
              ? `@@index([${col.name}])`
              : `CREATE INDEX idx_${table.name}_${col.name} ON ${table.name} (${col.name});`,
        });
      }
    }
  }
  return out;
}
