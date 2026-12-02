import type { Finding, NormalizedSchema } from '../ir/types.js';

const SQL_WIDE = 40;
const MONGO_WIDE = 60;

export function wideEntities(schema: NormalizedSchema): Finding[] {
  const limit = schema.source === 'mongodb' ? MONGO_WIDE : SQL_WIDE;
  const out: Finding[] = [];
  for (const table of schema.tables) {
    if (table.columns.length >= limit) {
      out.push({
        id: `wide:${table.name}`,
        rule: 'wide-entities',
        severity: 'medium',
        title: schema.source === 'mongodb' ? 'Very wide document shape' : 'Very wide table',
        table: table.name,
        detail: `${table.name} exposes ${table.columns.length} fields/columns (threshold ${limit}). Wide rows hurt cache locality and make migrations risky.`,
        hint: 'Split rarely used attributes into satellite tables/collections or JSON documents with a clear boundary.',
      });
    }
  }
  return out;
}
