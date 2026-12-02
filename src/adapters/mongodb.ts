import { MongoClient } from 'mongodb';
import type { ColumnIR, IndexIR, NormalizedSchema, TableIR } from '../ir/types.js';
import { asStringArray } from '../ir/normalize.js';
import { friendlyConnectionError, mongoDbFromUri } from './url.js';

export async function loadMongo(url: string, dbName?: string): Promise<NormalizedSchema> {
  const uri = url.trim();
  const resolvedDb = (dbName || mongoDbFromUri(uri) || '').trim();
  if (!resolvedDb) {
    throw new Error(
      'MongoDB database name required. Put it in the URI path (mongodb://host/dbname or mongodb+srv://…/dbname) or pass --db / UI “Mongo database name”.',
    );
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
  } catch (err) {
    throw friendlyConnectionError('MongoDB', err);
  }

  try {
    const db = client.db(resolvedDb);
    const collections = await db.listCollections().toArray();
    const tables: TableIR[] = [];

    for (const col of collections.sort((a, b) => a.name.localeCompare(b.name))) {
      if (col.name.startsWith('system.')) continue;
      const collection = db.collection(col.name);
      const indexesRaw = await collection.indexes();
      const indexes: IndexIR[] = indexesRaw.map((idx) => ({
        name: String(idx.name || 'idx'),
        columns: asStringArray(Object.keys(idx.key || {})),
        unique: Boolean(idx.unique),
        primary: idx.name === '_id_',
      }));

      const sample = await collection.find({}).limit(25).toArray();
      const fieldStats = new Map<string, { types: Set<string>; nulls: number; arrayMax: number }>();
      for (const doc of sample) {
        walkDoc(doc, '', fieldStats);
      }

      const columns: ColumnIR[] = [...fieldStats.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(0, 80)
        .map(([name, stats]) => ({
          name: name || '_root',
          type: [...stats.types].sort().join('|') || 'UNKNOWN',
          nullable: stats.nulls > 0,
          primaryKey: name === '_id',
        }));

      if (!columns.some((c) => c.name === '_id')) {
        columns.unshift({ name: '_id', type: 'OBJECTID', nullable: false, primaryKey: true });
      }

      const approx = await collection.estimatedDocumentCount();
      tables.push({
        name: col.name,
        columns,
        indexes,
        foreignKeys: [],
        approxRows: approx,
        meta: {
          sampleSize: sample.length,
          arrayHeavyFields: [...fieldStats.entries()]
            .filter(([, s]) => s.arrayMax >= 50)
            .map(([n, s]) => ({ field: n, maxLen: s.arrayMax })),
        },
      });
    }

    return {
      source: 'mongodb',
      label: db.databaseName,
      tables,
      notes: [
        'MongoDB shape inferred from indexes + sample documents (Atlas / local URI compatible).',
      ],
    };
  } catch (err) {
    if (err instanceof Error && /database name required/i.test(err.message)) throw err;
    throw friendlyConnectionError('MongoDB', err);
  } finally {
    await client.close().catch(() => undefined);
  }
}

function walkDoc(
  value: unknown,
  prefix: string,
  stats: Map<string, { types: Set<string>; nulls: number; arrayMax: number }>,
  depth = 0,
): void {
  if (depth > 4) return;
  const key = prefix || '_root';
  const entry = stats.get(key) ?? { types: new Set<string>(), nulls: 0, arrayMax: 0 };
  if (value === null || value === undefined) {
    entry.nulls += 1;
    entry.types.add('NULL');
    stats.set(key, entry);
    return;
  }
  if (Array.isArray(value)) {
    entry.types.add('ARRAY');
    entry.arrayMax = Math.max(entry.arrayMax, value.length);
    stats.set(key, entry);
    if (value.length && typeof value[0] === 'object' && value[0] !== null) {
      walkDoc(value[0], prefix ? `${prefix}[]` : '[]', stats, depth + 1);
    }
    return;
  }
  if (typeof value === 'object') {
    const ctor = (value as { constructor?: { name?: string } }).constructor?.name || 'OBJECT';
    if (ctor === 'ObjectId' || ctor === 'Date' || ctor === 'Binary') {
      entry.types.add(ctor.toUpperCase());
      stats.set(key, entry);
      return;
    }
    entry.types.add('OBJECT');
    stats.set(key, entry);
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      walkDoc(v, prefix ? `${prefix}.${k}` : k, stats, depth + 1);
    }
    return;
  }
  entry.types.add(typeof value);
  stats.set(key, entry);
}
