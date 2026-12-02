import type { Finding, NormalizedSchema } from '../ir/types.js';

export function missingPrimaryKey(schema: NormalizedSchema): Finding[] {
  const out: Finding[] = [];
  for (const table of schema.tables) {
    const hasPk =
      table.columns.some((c) => c.primaryKey) ||
      table.indexes.some((i) => i.primary) ||
      (schema.source === 'mongodb' && table.columns.some((c) => c.name === '_id'));
    if (!hasPk) {
      out.push({
        id: `missing-pk:${table.name}`,
        rule: 'missing-primary-key',
        severity: 'critical',
        title: 'Missing primary key',
        table: table.name,
        detail: `${table.name} has no primary key (or _id). Updates, replication, and ORM identity break down without one.`,
        hint: 'Add an explicit primary key (or @id in Prisma). Prefer stable opaque ids over natural composite keys unless required.',
      });
    }
  }
  return out;
}
