import type { Finding, NormalizedSchema } from '../ir/types.js';

const CANDIDATES = [
  'created_at',
  'updated_at',
  'createdAt',
  'updatedAt',
  'inserted_at',
];

export function missingTimestamps(schema: NormalizedSchema): Finding[] {
  if (schema.source === 'mongodb') return [];
  const out: Finding[] = [];
  for (const table of schema.tables) {
    const names = new Set(table.columns.map((c) => c.name));
    const hasAny = CANDIDATES.some((c) => names.has(c));
    if (!hasAny && table.columns.length >= 3) {
      out.push({
        id: `timestamps:${table.name}`,
        rule: 'missing-timestamps',
        severity: 'low',
        title: 'No created/updated timestamp columns',
        table: table.name,
        detail: `${table.name} has no created_at/updated_at (or camelCase equivalents). Auditing production incidents becomes harder.`,
        hint: 'Add timestamp columns (Prisma @default(now()) / @updatedAt) unless the table is a pure join or cache.',
      });
    }
  }
  return out;
}
