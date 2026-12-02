import { describe, expect, it } from 'vitest';
import { asStringArray, assertSchemaIr, normalizeSchema } from '../src/ir/normalize.js';
import { pgTextArray } from '../src/adapters/postgres.js';
import { normalizePostgresUrl, normalizeMysqlUrl, mongoDbFromUri, isConnectionUrl } from '../src/adapters/url.js';

describe('asStringArray / pgTextArray', () => {
  it('parses postgres array literals from node-pg', () => {
    expect(asStringArray('{id}')).toEqual(['id']);
    expect(asStringArray('{userId,date}')).toEqual(['userId', 'date']);
    expect(pgTextArray('{userId,date,sourceKey,periodKey}')).toEqual([
      'userId',
      'date',
      'sourceKey',
      'periodKey',
    ]);
  });

  it('handles already-parsed arrays and empties', () => {
    expect(asStringArray(['a', 'b'])).toEqual(['a', 'b']);
    expect(asStringArray('{}')).toEqual([]);
    expect(asStringArray(null)).toEqual([]);
    expect(asStringArray({ a: 1, b: -1 })).toEqual(['a', 'b']);
  });
});

describe('connection URL helpers', () => {
  it('detects provider URL schemes', () => {
    expect(isConnectionUrl('postgresql://u:p@h/db?sslmode=require')).toBe(true);
    expect(isConnectionUrl('postgres://u:p@h/db')).toBe(true);
    expect(isConnectionUrl('mysql://u:p@h:3306/db')).toBe(true);
    expect(isConnectionUrl('mysql2://u:p@h/db')).toBe(true);
    expect(isConnectionUrl('mongodb+srv://u:p@cluster/db')).toBe(true);
    expect(isConnectionUrl('./schema.prisma')).toBe(false);
  });

  it('strips Neon channel_binding and normalizes mysql2', () => {
    const neon =
      'postgresql://u:p@ep-x.neon.tech/neondb?sslmode=require&channel_binding=require';
    const out = normalizePostgresUrl(neon);
    expect(out).not.toMatch(/channel_binding/);
    expect(out).toMatch(/sslmode=require/);
    expect(normalizeMysqlUrl('mysql2://u:p@h/db')).toMatch(/^mysql:\/\//);
  });

  it('extracts mongo db from URI path', () => {
    expect(mongoDbFromUri('mongodb+srv://u:p@cluster.mongodb.net/app')).toBe('app');
    expect(mongoDbFromUri('mongodb://127.0.0.1:27017')).toBeUndefined();
  });
});

describe('normalizeSchema safety net', () => {
  it('coerces string index columns so rules never crash', () => {
    const schema = normalizeSchema({
      source: 'postgres',
      label: 'public',
      tables: [
        {
          name: 'T',
          columns: [{ name: 'id', type: 'TEXT', nullable: false, primaryKey: true }],
          indexes: [
            // @ts-expect-error intentional bad shape from drivers
            { name: 'T_pkey', columns: '{id}' as unknown as string[], unique: true, primary: true },
          ],
          foreignKeys: [],
        },
      ],
    });
    expect(schema.tables[0]!.indexes[0]!.columns).toEqual(['id']);
    expect(() => assertSchemaIr(schema)).not.toThrow();
    expect(() => schema.tables[0]!.indexes[0]!.columns.join(',')).not.toThrow();
  });
});
