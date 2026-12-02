import type { Finding, NormalizedSchema } from '../ir/types.js';

/** Flag classic polymorphic pairs (foo_type + foo_id) without a composite index. */
export function polymorphicColumns(schema: NormalizedSchema): Finding[] {
  if (schema.source === 'mongodb') return [];
  const out: Finding[] = [];

  for (const table of schema.tables) {
    const names = new Set(table.columns.map((c) => c.name));
    for (const col of table.columns) {
      const m = col.name.match(/^(.+)_(type|Type)$/);
      if (!m) continue;
      const base = m[1];
      const idName = names.has(`${base}_id`)
        ? `${base}_id`
        : names.has(`${base}Id`)
          ? `${base}Id`
          : null;
      if (!idName) continue;

      const indexed = table.indexes.some(
        (idx) =>
          idx.columns.length >= 2 &&
          ((idx.columns[0] === col.name && idx.columns[1] === idName) ||
            (idx.columns[0] === idName && idx.columns[1] === col.name) ||
            (idx.columns.includes(col.name) && idx.columns.includes(idName))),
      );
      if (!indexed) {
        out.push({
          id: `polymorphic:${table.name}:${base}`,
          rule: 'polymorphic-columns',
          severity: 'high',
          title: 'Polymorphic association without composite index',
          table: table.name,
          column: `${col.name} + ${idName}`,
          detail: `${table.name} looks like a polymorphic pair (${col.name}, ${idName}) but has no composite index covering both columns.`,
          hint: 'Add INDEX(type, id) matching your query order — polymorphic lookups are expensive without it.',
          fixSnippet:
            schema.source === 'prisma'
              ? `@@index([${col.name}, ${idName}])`
              : `CREATE INDEX idx_${table.name}_${base}_poly ON ${table.name} (${col.name}, ${idName});`,
        });
      }
    }
  }
  return out;
}
