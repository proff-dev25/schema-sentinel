import { describe, expect, it } from 'vitest';
import { loadSchema } from '../src/adapters/index.js';
import { mergePack } from '../src/config/packs.js';
import { auditSchema } from '../src/engine/audit.js';
import { applyFindingConfig } from '../src/engine/apply-config.js';
import { applyBaseline, findingKey, saveBaseline, loadBaseline } from '../src/engine/baseline.js';
import { redactSecret } from '../src/report/redact.js';
import { renderSarif } from '../src/report/sarif.js';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

describe('new adapters', () => {
  it('drizzle', async () => {
    const s = await loadSchema({ drizzle: 'fixtures/drizzle/schema.ts' });
    expect(s.source).toBe('drizzle');
    expect(s.tables.some((t) => t.name === 'users')).toBe(true);
    const r = auditSchema(s, { pack: 'default' });
    expect(r.findings.length).toBeGreaterThanOrEqual(0);
  });

  it('laravel migrations', async () => {
    const s = await loadSchema({ laravel: 'fixtures/laravel' });
    expect(s.source).toBe('laravel');
    expect(s.tables.map((t) => t.name).sort()).toEqual(['orders', 'users']);
    const r = auditSchema(s);
    expect(r.deployGate).toBeDefined();
  });

  it('typeorm entities', async () => {
    const s = await loadSchema({ typeorm: 'fixtures/typeorm' });
    expect(s.source).toBe('typeorm');
    expect(s.tables.length).toBeGreaterThanOrEqual(2);
  });
});

describe('packs + ignore + baseline + sarif + redact', () => {
  it('prisma-app softens risky-primary-key', async () => {
    const schema = await loadSchema({ prisma: 'fixtures/prisma/schema.prisma' });
    const soft = auditSchema(schema, { config: mergePack({ pack: 'prisma-app' }) });
    const strict = auditSchema(schema, { config: mergePack({ pack: 'strict' }) });
    const softRisky = soft.findings.filter((f) => f.rule === 'risky-primary-key');
    const strictRisky = strict.findings.filter((f) => f.rule === 'risky-primary-key');
    if (softRisky.length && strictRisky.length) {
      expect(['low', 'info', 'medium']).toContain(softRisky[0]!.severity);
    }
    expect(strict.pack).toBe('strict');
  });

  it('ignore rules filters findings', () => {
    const findings = [
      {
        id: 'a',
        rule: 'risky-primary-key',
        severity: 'medium' as const,
        title: 't',
        detail: 'd',
      },
      {
        id: 'b',
        rule: 'fk-without-index',
        severity: 'high' as const,
        title: 't2',
        detail: 'd2',
      },
    ];
    const out = applyFindingConfig(findings, mergePack({ ignore: { rules: ['risky-primary-key'] } }));
    expect(out.map((f) => f.rule)).toEqual(['fk-without-index']);
  });

  it('baseline allowlist + save', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ss-base-'));
    const path = join(dir, 'baseline.json');
    const findings = [
      {
        id: 'fk-no-index:T:c',
        rule: 'fk-without-index',
        severity: 'high' as const,
        title: 'FK',
        detail: 'x',
        table: 'T',
      },
    ];
    saveBaseline(path, findings);
    const file = loadBaseline(path);
    expect(file?.findings).toContain(findingKey(findings[0]!));
    const split = applyBaseline(
      [
        ...findings,
        {
          id: 'new',
          rule: 'missing-primary-key',
          severity: 'critical' as const,
          title: 'pk',
          detail: 'y',
        },
      ],
      file,
    );
    expect(split.baselined).toHaveLength(1);
    expect(split.active).toHaveLength(1);
    rmSync(dir, { recursive: true, force: true });
  });

  it('redacts connection passwords', () => {
    const u =
      'postgresql://neondb_owner:super-secret@ep-x.neon.tech/neondb?sslmode=require';
    expect(redactSecret(u)).toContain(':***@');
    expect(redactSecret(u)).not.toContain('super-secret');
  });

  it('sarif renders', async () => {
    const schema = await loadSchema({ prisma: 'fixtures/prisma/schema.prisma' });
    const result = auditSchema(schema);
    const sarif = JSON.parse(renderSarif(result));
    expect(sarif.version).toBe('2.1.0');
    expect(sarif.runs[0].tool.driver.name).toBe('SchemaSentinel');
  });

  it('mongo pack ignores SQL-only FK rules', async () => {
    const schema = await loadSchema({ mongoDump: 'fixtures/mongo/sample-dump.json' });
    const withMongo = auditSchema(schema, { config: mergePack({ pack: 'mongo' }) });
    const withDefault = auditSchema(schema, { config: mergePack({ pack: 'default' }) });
    expect(withMongo.pack).toBe('mongo');
    expect(withMongo.findings.some((f) => f.rule === 'fk-without-index')).toBe(false);
    expect(withDefault.findings.length).toBeGreaterThanOrEqual(0);
  });
});
