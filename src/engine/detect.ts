import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { LoadOptions } from '../adapters/index.js';

export interface DetectedSource {
  opts: LoadOptions;
  label: string;
  detail: string;
}

function readEnvFile(cwd: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of ['.env', '.env.local', '.env.development']) {
    const p = resolve(cwd, name);
    if (!existsSync(p)) continue;
    for (const line of readFileSync(p, 'utf8').split('\n')) {
      const t = line.trim();
      if (!t || t.startsWith('#')) continue;
      const m = t.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
      if (!m) continue;
      let v = m[2]!.trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      if (!(m[1]! in out)) out[m[1]!] = v;
    }
  }
  return out;
}

function firstExisting(cwd: string, rels: string[]): string | null {
  for (const r of rels) {
    const p = resolve(cwd, r);
    if (existsSync(p)) return p;
  }
  return null;
}

/** Auto-pick a schema source from project layout + .env (never prints secrets). */
export function detectSchemaSource(cwd = process.cwd()): DetectedSource | null {
  const env = { ...readEnvFile(cwd), ...process.env } as Record<string, string>;

  const prisma = firstExisting(cwd, [
    'prisma/schema.prisma',
    'schema.prisma',
    'apps/web/prisma/schema.prisma',
  ]);
  if (prisma) {
    return {
      opts: { prisma },
      label: 'prisma',
      detail: `Found ${rel(cwd, prisma)}`,
    };
  }

  const drizzle = firstExisting(cwd, [
    'src/db/schema.ts',
    'src/schema.ts',
    'drizzle/schema.ts',
    'db/schema.ts',
  ]);
  if (drizzle) {
    return {
      opts: { drizzle },
      label: 'drizzle',
      detail: `Found ${rel(cwd, drizzle)}`,
    };
  }

  const typeorm = firstExisting(cwd, [
    'src/entities',
    'src/entity',
    'entities',
  ]);
  if (typeorm) {
    return {
      opts: { typeorm },
      label: 'typeorm',
      detail: `Found entities dir ${rel(cwd, typeorm)}`,
    };
  }

  const laravel = firstExisting(cwd, ['database/migrations']);
  if (laravel) {
    return {
      opts: { laravel },
      label: 'laravel',
      detail: `Found ${rel(cwd, laravel)}`,
    };
  }

  const sqlite = firstExisting(cwd, [
    'database.sqlite',
    'database/database.sqlite',
    'storage/database.sqlite',
    'prisma/dev.db',
  ]);
  if (sqlite) {
    return {
      opts: { sqlite },
      label: 'sqlite',
      detail: `Found ${rel(cwd, sqlite)}`,
    };
  }

  const databaseUrl = env.DATABASE_URL || env.DIRECT_URL || env.POSTGRES_URL || env.MYSQL_URL || '';
  if (databaseUrl) {
    if (/^postgres(ql)?:\/\//i.test(databaseUrl)) {
      return {
        opts: { postgres: databaseUrl },
        label: 'postgres',
        detail: 'Using DATABASE_URL / DIRECT_URL (PostgreSQL)',
      };
    }
    if (/^mysql2?:\/\//i.test(databaseUrl)) {
      return {
        opts: { mysql: databaseUrl },
        label: 'mysql',
        detail: 'Using DATABASE_URL / MYSQL_URL (MySQL)',
      };
    }
    if (/^mongodb(\+srv)?:\/\//i.test(databaseUrl)) {
      return {
        opts: { mongo: databaseUrl, mongoDb: env.MONGO_DB || env.MONGODB_DB },
        label: 'mongo',
        detail: 'Using DATABASE_URL (MongoDB)',
      };
    }
  }

  const mongoUrl = env.MONGO_URL || env.MONGODB_URI || env.MONGO_URI || '';
  if (mongoUrl) {
    return {
      opts: { mongo: mongoUrl, mongoDb: env.MONGO_DB || env.MONGODB_DB },
      label: 'mongo',
      detail: 'Using MONGO_URL / MONGODB_URI',
    };
  }

  // Last resort: any *.prisma under cwd (shallow)
  try {
    for (const ent of readdirSync(cwd, { withFileTypes: true })) {
      if (ent.isFile() && ent.name.endsWith('.prisma')) {
        const p = join(cwd, ent.name);
        return { opts: { prisma: p }, label: 'prisma', detail: `Found ${ent.name}` };
      }
    }
  } catch {
    /* ignore */
  }

  return null;
}

function rel(cwd: string, abs: string): string {
  return abs.startsWith(cwd) ? abs.slice(cwd.length).replace(/^[\\/]/, '') || abs : abs;
}
