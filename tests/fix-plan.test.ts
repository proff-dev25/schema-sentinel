import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadPrisma } from '../src/adapters/prisma.js';
import { auditSchema } from '../src/engine/audit.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

describe('fix plan + deploy gate', () => {
  it('includes deploy gate and ordered fix plan', () => {
    const result = auditSchema(loadPrisma(resolve(root, 'fixtures/prisma/schema.prisma')));
    expect(result.deployGate?.status).toBe('BLOCK');
    expect(result.fixPlan?.length).toBeGreaterThan(0);
    expect(result.fixPlan?.[0].severity).toMatch(/critical|high/);
    expect(result.inventory?.some((t) => t.name === 'Post')).toBe(true);
    expect(result.findings.some((f) => f.fixSnippet)).toBe(true);
  });
});
