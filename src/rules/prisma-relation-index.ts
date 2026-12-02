import type { Finding, NormalizedSchema } from '../ir/types.js';

/** Extra Prisma-oriented wording when source is prisma (FK-without-index already covers mechanics). */
export function prismaRelationIndex(schema: NormalizedSchema): Finding[] {
  if (schema.source !== 'prisma') return [];
  const out: Finding[] = [];
  for (const table of schema.tables) {
    for (const fk of table.foreignKeys) {
      if (!fk.onDelete) {
        out.push({
          id: `prisma-ondelete:${table.name}:${fk.name}`,
          rule: 'prisma-relation-index',
          severity: 'low',
          title: 'Relation missing explicit onDelete',
          table: table.name,
          detail: `${table.name} relation ${fk.name} → ${fk.referencedTable} has no onDelete. Default cascade/restrict behavior differs across providers.`,
          hint: 'Set onDelete: Cascade | Restrict | SetNull explicitly in @relation(...).',
        });
      }
    }
  }
  return out;
}
