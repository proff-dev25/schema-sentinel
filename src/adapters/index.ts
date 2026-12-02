import { normalizeSchema } from '../ir/normalize.js';
import type { NormalizedSchema } from '../ir/types.js';
import { loadDrizzle } from './drizzle.js';
import { loadLaravel } from './laravel.js';
import { loadMongoDump } from './mongo-dump.js';
import { loadMongo } from './mongodb.js';
import { loadMysql } from './mysql.js';
import { loadPostgres } from './postgres.js';
import { loadPrisma } from './prisma.js';
import { loadSqlite } from './sqlite.js';
import { loadTypeorm } from './typeorm.js';

export interface LoadOptions {
  sqlite?: string;
  mysql?: string;
  postgres?: string;
  prisma?: string;
  mongo?: string;
  mongoDb?: string;
  mongoDump?: string;
  drizzle?: string;
  laravel?: string;
  typeorm?: string;
  /** Postgres schemas to introspect */
  postgresSchemas?: string[];
}

export async function loadSchema(opts: LoadOptions): Promise<NormalizedSchema> {
  const selected = [
    opts.sqlite && 'sqlite',
    opts.mysql && 'mysql',
    opts.postgres && 'postgres',
    opts.prisma && 'prisma',
    opts.mongo && 'mongodb',
    opts.mongoDump && 'mongodb',
    opts.drizzle && 'drizzle',
    opts.laravel && 'laravel',
    opts.typeorm && 'typeorm',
  ].filter(Boolean);

  if (selected.length !== 1) {
    throw new Error(
      'Choose exactly one source: --sqlite | --mysql | --postgres | --prisma | --mongo | --mongo-dump | --drizzle | --laravel | --typeorm (or use --detect)',
    );
  }

  let schema: NormalizedSchema;
  if (opts.sqlite) schema = loadSqlite(opts.sqlite);
  else if (opts.mysql) schema = await loadMysql(opts.mysql);
  else if (opts.postgres) schema = await loadPostgres(opts.postgres, { schemas: opts.postgresSchemas });
  else if (opts.prisma) schema = loadPrisma(opts.prisma);
  else if (opts.mongoDump) schema = loadMongoDump(opts.mongoDump);
  else if (opts.mongo) schema = await loadMongo(opts.mongo, opts.mongoDb);
  else if (opts.drizzle) schema = loadDrizzle(opts.drizzle);
  else if (opts.laravel) schema = loadLaravel(opts.laravel);
  else if (opts.typeorm) schema = loadTypeorm(opts.typeorm);
  else throw new Error('No schema source provided.');

  return normalizeSchema(schema);
}

export {
  loadSqlite,
  loadMysql,
  loadPostgres,
  loadPrisma,
  loadMongo,
  loadMongoDump,
  loadDrizzle,
  loadLaravel,
  loadTypeorm,
};
