import { existsSync, readFileSync } from 'node:fs';
import type { ColumnIR, IndexIR, NormalizedSchema, TableIR } from '../ir/types.js';
import { asStringArray } from '../ir/normalize.js';

interface DumpFile {
  database?: string;
  collections: Array<{
    name: string;
    indexes?: Array<{ name?: string; key?: Record<string, unknown>; unique?: boolean }>;
    sample?: Array<Record<string, unknown>>;
  }>;
}

/** Offline Mongo shape audit from a JSON dump (no live cluster required). */
export function loadMongoDump(path: string): NormalizedSchema {
  if (!existsSync(path)) {
    throw new Error(`Mongo dump not found: ${path}`);
  }
  let dump: DumpFile;
  try {
    dump = JSON.parse(readFileSync(path, 'utf8')) as DumpFile;
  } catch (err) {
    throw new Error(`Invalid Mongo dump JSON at ${path}: ${err instanceof Error ? err.message : err}`);
  }
  if (!Array.isArray(dump.collections)) {
    throw new Error(`Mongo dump must have a "collections" array. See fixtures/mongo/sample-dump.json.`);
  }
  const tables: TableIR[] = [];

  for (const col of dump.collections || []) {
    const indexes: IndexIR[] = (col.indexes || []).map((idx) => ({
      name: String(idx.name || 'idx'),
      columns: asStringArray(Object.keys(idx.key || {})),
      unique: Boolean(idx.unique),
      primary: idx.name === '_id_',
    }));

    const fieldTypes = new Map<string, Set<string>>();
    const arrayMax = new Map<string, number>();
    for (const doc of col.sample || []) {
      for (const [k, v] of Object.entries(doc)) {
        const set = fieldTypes.get(k) ?? new Set<string>();
        if (Array.isArray(v)) {
          set.add('ARRAY');
          arrayMax.set(k, Math.max(arrayMax.get(k) || 0, v.length));
        } else if (v === null) set.add('NULL');
        else set.add(typeof v);
        fieldTypes.set(k, set);
      }
    }

    const columns: ColumnIR[] = [...fieldTypes.entries()].map(([name, types]) => ({
      name,
      type: [...types].sort().join('|'),
      nullable: types.has('NULL'),
      primaryKey: name === '_id',
    }));

    tables.push({
      name: col.name,
      columns,
      indexes,
      foreignKeys: [],
      meta: {
        sampleSize: (col.sample || []).length,
        arrayHeavyFields: [...arrayMax.entries()]
          .filter(([, n]) => n >= 50)
          .map(([field, maxLen]) => ({ field, maxLen })),
      },
    });
  }

  return {
    source: 'mongodb',
    label: dump.database || path,
    tables,
    notes: ['Loaded from Mongo JSON dump (offline).'],
  };
}
