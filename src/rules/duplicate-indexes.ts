import type { Finding, NormalizedSchema } from '../ir/types.js';

export function duplicateIndexes(schema: NormalizedSchema): Finding[] {
  const out: Finding[] = [];
  for (const table of schema.tables) {
    const seen = new Map<string, string>();
    for (const idx of table.indexes) {
      const key = idx.columns.join('|').toLowerCase();
      if (!key) continue;
      const prev = seen.get(key);
      if (prev) {
        out.push({
          id: `dup-index:${table.name}:${key}`,
          rule: 'duplicate-indexes',
          severity: 'low',
          title: 'Redundant index definitions',
          table: table.name,
          detail: `${table.name} has overlapping indexes "${prev}" and "${idx.name}" on (${idx.columns.join(', ')}).`,
          hint: 'Drop the redundant index to reduce write amplification.',
        });
      } else {
        seen.set(key, idx.name);
      }
    }
  }
  return out;
}
