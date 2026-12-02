import type { Finding, NormalizedSchema } from '../ir/types.js';

export function riskyPrimaryKey(schema: NormalizedSchema): Finding[] {
  if (schema.source === 'mongodb') return [];
  const out: Finding[] = [];
  for (const table of schema.tables) {
    for (const col of table.columns.filter((c) => c.primaryKey)) {
      const t = col.type.toUpperCase();
      if (/\b(TEXT|BLOB|CLOB|BYTEA|JSON|JSONB)\b/.test(t)) {
        out.push({
          id: `risky-pk:${table.name}:${col.name}`,
          rule: 'risky-primary-key',
          severity: 'medium',
          title: 'Primary key uses a wide / LOB type',
          table: table.name,
          column: col.name,
          detail: `${table.name}.${col.name} is PK typed as ${col.type}. Wide or LOB primary keys inflate secondary indexes and hurt join cost.`,
          hint: 'Prefer INTEGER/BIGINT or fixed UUID/ULID (CHAR(36)/BINARY(16)) for primary keys.',
        });
      }
    }

    const nonPkIndexes = table.indexes.filter((i) => !i.primary);
    if (table.columns.length >= 4 && nonPkIndexes.length === 0 && table.foreignKeys.length === 0) {
      out.push({
        id: `no-secondary-index:${table.name}`,
        rule: 'risky-primary-key',
        severity: 'low',
        title: 'No secondary indexes on a multi-column table',
        table: table.name,
        detail: `${table.name} has ${table.columns.length} columns but only the primary key index. List/filter queries will scan.`,
        hint: 'Index columns used in WHERE / JOIN / ORDER BY for your hottest endpoints.',
      });
    }
  }
  return out;
}
