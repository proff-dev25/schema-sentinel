import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadMongoDump } from '../src/adapters/mongo-dump.js';
import { auditSchema } from '../src/engine/audit.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

describe('mongo dump adapter', () => {
  it('flags heavy arrays and missing filter indexes', () => {
    const schema = loadMongoDump(resolve(root, 'fixtures/mongo/sample-dump.json'));
    expect(schema.source).toBe('mongodb');
    const result = auditSchema(schema);
    const titles = result.findings.map((f) => f.title);
    expect(titles.some((t) => /array|filter field/i.test(t))).toBe(true);
  });
});
