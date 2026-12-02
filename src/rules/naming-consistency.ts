import type { Finding, NormalizedSchema } from '../ir/types.js';

export function namingConsistency(schema: NormalizedSchema): Finding[] {
  const names = schema.tables.flatMap((t) => [
    t.name,
    ...t.columns.map((c) => c.name),
  ]);
  if (names.length < 4) return [];

  let snake = 0;
  let camel = 0;
  for (const n of names) {
    if (n.includes('_')) snake += 1;
    if (/[a-z][A-Z]/.test(n)) camel += 1;
  }
  if (snake > 0 && camel > 0 && Math.min(snake, camel) / names.length >= 0.15) {
    return [
      {
        id: 'naming-mix',
        rule: 'naming-consistency',
        severity: 'medium',
        title: 'Mixed snake_case and camelCase identifiers',
        detail: `Detected both snake_case (~${snake}) and camelCase (~${camel}) names. Mixed conventions complicate ORMs, codegen, and onboarding.`,
        hint: 'Pick one convention per datastore (SQL → snake_case; Prisma/Mongo often camelCase) and apply consistently.',
      },
    ];
  }
  return [];
}
