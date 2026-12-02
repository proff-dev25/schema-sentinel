import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadSqlite } from '../src/adapters/sqlite.js';
import { auditSchema } from '../src/engine/audit.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dbPath = resolve(root, 'fixtures/sqlite/bad.db');

describe('sqlite adapter + audit', () => {
  beforeAll(() => {
    execFileSync('npx', ['tsx', 'scripts/build-sqlite-fixture.ts'], {
      cwd: root,
      stdio: 'pipe',
    });
  });

  it('loads sqlite and finds missing PK / FK index / soft-delete', () => {
    const schema = loadSqlite(dbPath);
    expect(schema.tables.map((t) => t.name).sort()).toEqual(
      expect.arrayContaining(['users', 'posts', 'events', 'order_items']),
    );

    const result = auditSchema(schema);
    const rules = result.findings.map((f) => f.rule);
    expect(rules).toContain('missing-primary-key');
    expect(rules).toContain('fk-without-index');
    expect(rules).toContain('soft-delete-index');
  });
});
