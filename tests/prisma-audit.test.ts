import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadPrisma } from '../src/adapters/prisma.js';
import { auditSchema, shouldFail } from '../src/engine/audit.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const schemaPath = resolve(root, 'fixtures/prisma/schema.prisma');

describe('prisma adapter + audit', () => {
  it('parses models and flags structural issues', () => {
    const schema = loadPrisma(schemaPath);
    expect(schema.source).toBe('prisma');
    expect(schema.tables.some((t) => t.name === 'Post')).toBe(true);

    const result = auditSchema(schema);
    const rules = new Set(result.findings.map((f) => f.rule));

    expect(rules.has('missing-primary-key')).toBe(true); // AuditLog
    expect(rules.has('fk-without-index')).toBe(true); // Post.authorId
    expect(rules.has('orphan-relations')).toBe(true); // MissingOrder
    expect(rules.has('soft-delete-index')).toBe(true); // deletedAt
    expect(result.score.points).toBeLessThan(90);
    expect(shouldFail(result)).toBe(true);
  });
});
