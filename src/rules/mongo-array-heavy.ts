import type { Finding, NormalizedSchema } from '../ir/types.js';

export function mongoArrayHeavy(schema: NormalizedSchema): Finding[] {
  if (schema.source !== 'mongodb') return [];
  const out: Finding[] = [];
  for (const table of schema.tables) {
    const heavy = (table.meta?.arrayHeavyFields as Array<{ field: string; maxLen: number }> | undefined) || [];
    for (const h of heavy) {
      out.push({
        id: `mongo-array:${table.name}:${h.field}`,
        rule: 'mongo-array-heavy',
        severity: 'medium',
        title: 'Large embedded array in sampled documents',
        table: table.name,
        column: h.field,
        detail: `${table.name}.${h.field} reached length ${h.maxLen} in the sample. Unbounded arrays in documents cause document growth and slow updates.`,
        hint: 'Extract to a child collection with a parent reference, or cap array size with application rules.',
      });
    }

    // Common filter fields without indexes
    for (const col of table.columns) {
      if (!/(userId|user_id|email|status|tenantId|tenant_id|orgId|organizationId)$/i.test(col.name)) {
        continue;
      }
      const indexed = table.indexes.some((i) => i.columns.includes(col.name) || i.columns.includes(col.name.split('.').pop() || ''));
      if (!indexed) {
        out.push({
          id: `mongo-missing-index:${table.name}:${col.name}`,
          rule: 'mongo-array-heavy',
          severity: 'high',
          title: 'Likely filter field without index',
          table: table.name,
          column: col.name,
          detail: `${table.name}.${col.name} appears in sampled docs and looks like a query filter, but no index covers it.`,
          hint: 'Create an index matching your hottest query patterns before production traffic.',
        });
      }
    }
  }
  return out;
}
