import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import { detectSchemaSource } from '../src/engine/detect.js';

describe('detectSchemaSource', () => {
  it('prefers prisma schema files', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ss-detect-prisma-'));
    mkdirSync(join(dir, 'prisma'));
    writeFileSync(join(dir, 'prisma', 'schema.prisma'), 'generator client { provider = "prisma-client-js" }\n');
    const found = detectSchemaSource(dir);
    expect(found?.label).toBe('prisma');
    expect(found?.opts.prisma).toContain('schema.prisma');
    rmSync(dir, { recursive: true, force: true });
  });

  it('detects drizzle schema path', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ss-detect-drizzle-'));
    mkdirSync(join(dir, 'src', 'db'), { recursive: true });
    writeFileSync(join(dir, 'src', 'db', 'schema.ts'), 'export const users = {};\n');
    const found = detectSchemaSource(dir);
    expect(found?.label).toBe('drizzle');
    expect(found?.opts.drizzle).toContain('schema.ts');
    rmSync(dir, { recursive: true, force: true });
  });

  it('detects laravel migrations directory', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ss-detect-laravel-'));
    mkdirSync(join(dir, 'database', 'migrations'), { recursive: true });
    writeFileSync(join(dir, 'database', 'migrations', '2024_01_01_000000_create_users.php'), '<?php\n');
    const found = detectSchemaSource(dir);
    expect(found?.label).toBe('laravel');
    expect(found?.opts.laravel).toContain('migrations');
    rmSync(dir, { recursive: true, force: true });
  });

  it('uses DATABASE_URL for postgres without exposing password in detail', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ss-detect-pg-'));
    writeFileSync(
      join(dir, '.env'),
      'DATABASE_URL=postgresql://neondb_owner:super-secret@ep-x.neon.tech/neondb?sslmode=require\n',
    );
    const found = detectSchemaSource(dir);
    expect(found?.label).toBe('postgres');
    expect(found?.opts.postgres).toContain('super-secret');
    expect(found?.detail).not.toContain('super-secret');
    expect(found?.detail).toMatch(/DATABASE_URL|PostgreSQL/i);
    rmSync(dir, { recursive: true, force: true });
  });

  it('returns null when nothing matches', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ss-detect-empty-'));
    writeFileSync(join(dir, 'README.md'), '# empty\n');
    expect(detectSchemaSource(dir)).toBeNull();
    rmSync(dir, { recursive: true, force: true });
  });
});
