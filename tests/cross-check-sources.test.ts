import { describe, expect, it } from 'vitest';
import { loadSchema } from '../src/adapters/index.js';
import { auditSchema } from '../src/engine/audit.js';
import { assertSchemaIr } from '../src/ir/normalize.js';

async function auditFileSource(opts: Parameters<typeof loadSchema>[0]) {
  const schema = await loadSchema(opts);
  assertSchemaIr(schema);
  const result = auditSchema(schema);
  expect(result.findings).toBeDefined();
  expect(result.score).toBeDefined();
  expect(result.deployGate).toBeDefined();
  expect(result.fixPlan).toBeDefined();
  // Every index/FK column list must support .join (the Neon crash class)
  for (const t of result.schema.tables) {
    for (const idx of t.indexes) {
      expect(Array.isArray(idx.columns)).toBe(true);
      expect(typeof idx.columns.join(',')).toBe('string');
    }
    for (const fk of t.foreignKeys) {
      expect(Array.isArray(fk.columns)).toBe(true);
      expect(typeof fk.columns.join(',')).toBe('string');
    }
  }
  return result;
}

describe('cross-check: file / offline sources', () => {
  it('Prisma schema', async () => {
    const r = await auditFileSource({ prisma: 'fixtures/prisma/schema.prisma' });
    expect(r.schema.source).toBe('prisma');
    expect(r.schema.tables.length).toBeGreaterThan(0);
  });

  it('SQLite file', async () => {
    const r = await auditFileSource({ sqlite: 'fixtures/sqlite/bad.db' });
    expect(r.schema.source).toBe('sqlite');
    expect(r.schema.tables.length).toBeGreaterThan(0);
  });

  it('Mongo JSON dump', async () => {
    const r = await auditFileSource({ mongoDump: 'fixtures/mongo/sample-dump.json' });
    expect(r.schema.source).toBe('mongodb');
    expect(r.schema.tables.length).toBeGreaterThan(0);
  });
});

describe('cross-check: clear errors for bad inputs', () => {
  it('missing prisma file', async () => {
    await expect(loadSchema({ prisma: 'fixtures/missing.prisma' })).rejects.toThrow(/not found/i);
  });

  it('missing sqlite file', async () => {
    await expect(loadSchema({ sqlite: 'fixtures/missing.db' })).rejects.toThrow(/not found/i);
  });

  it('mongo URI without database name', async () => {
    await expect(loadSchema({ mongo: 'mongodb://127.0.0.1:27017' })).rejects.toThrow(/database name/i);
  });

  it('rejects multiple sources', async () => {
    await expect(
      loadSchema({ prisma: 'fixtures/prisma/schema.prisma', sqlite: 'fixtures/sqlite/bad.db' }),
    ).rejects.toThrow(/exactly one source/i);
  });
});
