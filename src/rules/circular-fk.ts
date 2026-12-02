import type { Finding, NormalizedSchema } from '../ir/types.js';

/** Detect A→B→…→A foreign-key cycles. */
export function circularFk(schema: NormalizedSchema): Finding[] {
  if (schema.source === 'mongodb') return [];

  const edges = new Map<string, Set<string>>();
  for (const t of schema.tables) {
    const set = edges.get(t.name) ?? new Set<string>();
    for (const fk of t.foreignKeys) {
      if (fk.referencedTable) set.add(fk.referencedTable);
    }
    edges.set(t.name, set);
  }

  const out: Finding[] = [];
  const seenCycles = new Set<string>();
  const color = new Map<string, 0 | 1 | 2>(); // 0=unseen 1=stack 2=done

  const stack: string[] = [];

  const dfs = (node: string): void => {
    color.set(node, 1);
    stack.push(node);
    for (const next of edges.get(node) || []) {
      const c = color.get(next) ?? 0;
      if (c === 1) {
        const i = stack.indexOf(next);
        if (i >= 0) {
          const cycle = [...stack.slice(i), next];
          const key = [...new Set(cycle)].sort().join('>');
          if (!seenCycles.has(key) && cycle.length > 2) {
            seenCycles.add(key);
            out.push({
              id: `circular-fk:${key}`,
              rule: 'circular-fk',
              severity: 'high',
              title: 'Circular foreign-key dependency',
              detail: `Cycle detected: ${cycle.join(' → ')}. Circular FKs complicate migrations, deletes, and seed order.`,
              hint: 'Break the cycle with a nullable FK, a join table, or deferrable constraints where the engine supports them.',
              fixSnippet: '-- Resolve by making one side nullable or introducing a join/association table.',
            });
          }
        }
      } else if (c === 0) {
        dfs(next);
      }
    }
    stack.pop();
    color.set(node, 2);
  };

  for (const node of edges.keys()) {
    if ((color.get(node) ?? 0) === 0) dfs(node);
  }

  return out;
}
