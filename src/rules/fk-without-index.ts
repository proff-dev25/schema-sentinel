import type { Finding, NormalizedSchema } from '../ir/types.js';

export function fkWithoutIndex(schema: NormalizedSchema): Finding[] {
  if (schema.source === 'mongodb') return [];
  const out: Finding[] = [];
  for (const table of schema.tables) {
    for (const fk of table.foreignKeys) {
      const covered = table.indexes.some((idx) => {
        if (!idx.columns.length || !fk.columns.length) return false;
        // leftmost prefix coverage
        return fk.columns.every((c, i) => idx.columns[i] === c);
      });
      if (!covered) {
        const cols = fk.columns.join(', ');
        out.push({
          id: `fk-no-index:${table.name}:${fk.columns.join(',')}`,
          rule: 'fk-without-index',
          severity: 'high',
          title: 'Foreign key without supporting index',
          table: table.name,
          column: cols,
          detail: `${table.name}.(${cols}) references ${fk.referencedTable} but no matching index covers the FK columns.`,
          hint: 'Add an index on the FK columns (Prisma: @@index([…])). Joins and ON DELETE checks will otherwise scan the child table.',
          fixSnippet:
            schema.source === 'prisma'
              ? `@@index([${fk.columns.join(', ')}])`
              : `CREATE INDEX idx_${table.name}_${fk.columns.join('_')} ON ${table.name} (${cols});`,
        });
      }
    }
  }
  return out;
}
