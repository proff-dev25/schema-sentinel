import type { Finding, NormalizedSchema } from '../ir/types.js';

export function orphanRelations(schema: NormalizedSchema): Finding[] {
  const names = new Set(schema.tables.map((t) => t.name));
  // Prisma often references model names; SQL uses table names — both live in IR as table.name
  const out: Finding[] = [];
  for (const table of schema.tables) {
    for (const fk of table.foreignKeys) {
      if (!names.has(fk.referencedTable)) {
        out.push({
          id: `orphan-rel:${table.name}:${fk.name}`,
          rule: 'orphan-relations',
          severity: 'critical',
          title: 'Relation references missing table/model',
          table: table.name,
          detail: `${table.name} → ${fk.referencedTable} (columns ${fk.columns.join(', ')}) but ${fk.referencedTable} is not in the schema.`,
          hint: 'Rename the reference, add the missing model/table, or remove the dead relation before deploy.',
        });
      }
    }
  }
  return out;
}
