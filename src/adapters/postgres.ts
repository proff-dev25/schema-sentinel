import pg from 'pg';
import type { ColumnIR, ForeignKeyIR, IndexIR, NormalizedSchema, TableIR } from '../ir/types.js';
import { asStringArray } from '../ir/normalize.js';
import { friendlyConnectionError, normalizePostgresUrl } from './url.js';

const { Client } = pg;

/** @deprecated use asStringArray — kept for existing tests */
export const pgTextArray = asStringArray;

export async function loadPostgres(
  url: string,
  opts: { schemas?: string[] } = {},
): Promise<NormalizedSchema> {
  const connectionString = normalizePostgresUrl(url);
  const client = new Client({ connectionString });
  try {
    await client.connect();
  } catch (err) {
    throw friendlyConnectionError('PostgreSQL', err);
  }

  try {
    const schemaRes = await client.query(`SELECT current_schema() AS schema`);
    const current = String(schemaRes.rows[0]?.schema || 'public');
    const schemas =
      opts.schemas?.map((s) => s.trim()).filter(Boolean).length
        ? opts.schemas!.map((s) => s.trim()).filter(Boolean)
        : [current];
    const multi = schemas.length > 1;

    const tables: TableIR[] = [];
    for (const schema of schemas) {
      const tablesRes = await client.query(
        `SELECT table_name AS name
         FROM information_schema.tables
         WHERE table_schema = $1 AND table_type = 'BASE TABLE'
         ORDER BY table_name`,
        [schema],
      );

      for (const { name: rawName } of tablesRes.rows as Array<{ name: string }>) {
        if (rawName === '_prisma_migrations') continue;
        const name = multi ? `${schema}.${rawName}` : rawName;
        const tableName = rawName;

      const colsRes = await client.query(
        `SELECT column_name AS name, data_type AS type, is_nullable AS nullable,
                column_default AS dflt
         FROM information_schema.columns
         WHERE table_schema = $1 AND table_name = $2
         ORDER BY ordinal_position`,
        [schema, tableName],
      );

      const pkRes = await client.query(
        `SELECT kcu.column_name AS name
         FROM information_schema.table_constraints tc
         JOIN information_schema.key_column_usage kcu
           ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
         WHERE tc.table_schema = $1 AND tc.table_name = $2 AND tc.constraint_type = 'PRIMARY KEY'
         ORDER BY kcu.ordinal_position`,
        [schema, tableName],
      );
      const pkSet = new Set((pkRes.rows as Array<{ name: string }>).map((r) => r.name));

      const columns: ColumnIR[] = (
        colsRes.rows as Array<{ name: string; type: string; nullable: string; dflt: string | null }>
      ).map((c) => ({
        name: c.name,
        type: String(c.type).toUpperCase(),
        nullable: c.nullable === 'YES',
        primaryKey: pkSet.has(c.name),
        defaultValue: c.dflt,
      }));

      // attname::text → text[] so node-pg parses when possible; asStringArray handles "{a,b}" fallback.
      const idxRes = await client.query(
        `SELECT i.relname AS name, ix.indisunique AS is_unique, ix.indisprimary AS is_primary,
                array_agg(a.attname::text ORDER BY array_position(ix.indkey::int2[], a.attnum)) AS columns
         FROM pg_class t
         JOIN pg_index ix ON t.oid = ix.indrelid
         JOIN pg_class i ON i.oid = ix.indexrelid
         JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY (ix.indkey)
         JOIN pg_namespace n ON n.oid = t.relnamespace
         WHERE n.nspname = $1 AND t.relname = $2 AND t.relkind = 'r'
         GROUP BY i.relname, ix.indisunique, ix.indisprimary`,
        [schema, tableName],
      );
      const indexes: IndexIR[] = (
        idxRes.rows as Array<{ name: string; is_unique: boolean; is_primary: boolean; columns: unknown }>
      ).map((r) => ({
        name: r.name,
        columns: asStringArray(r.columns),
        unique: Boolean(r.is_unique),
        primary: Boolean(r.is_primary),
      }));

      const fkRes = await client.query(
        `SELECT tc.constraint_name AS name,
                kcu.column_name AS column_name,
                ccu.table_name AS ref_table,
                ccu.column_name AS ref_column,
                rc.delete_rule AS on_delete,
                rc.update_rule AS on_update
         FROM information_schema.table_constraints AS tc
         JOIN information_schema.key_column_usage AS kcu
           ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
         JOIN information_schema.constraint_column_usage AS ccu
           ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
         JOIN information_schema.referential_constraints AS rc
           ON rc.constraint_name = tc.constraint_name AND rc.constraint_schema = tc.table_schema
         WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = $1 AND tc.table_name = $2
         ORDER BY tc.constraint_name, kcu.ordinal_position`,
        [schema, tableName],
      );
      const fkMap = new Map<string, ForeignKeyIR>();
      for (const row of fkRes.rows as Array<{
        name: string;
        column_name: string;
        ref_table: string;
        ref_column: string;
        on_delete: string;
        on_update: string;
      }>) {
        const existing = fkMap.get(row.name);
        if (existing) {
          existing.columns.push(row.column_name);
          existing.referencedColumns.push(row.ref_column);
        } else {
          fkMap.set(row.name, {
            name: row.name,
            columns: [row.column_name],
            referencedTable: row.ref_table,
            referencedColumns: [row.ref_column],
            onDelete: row.on_delete,
            onUpdate: row.on_update,
          });
        }
      }

      tables.push({
        name,
        columns,
        indexes,
        foreignKeys: [...fkMap.values()].map((fk) => ({
          ...fk,
          referencedTable: multi && !fk.referencedTable.includes('.')
            ? `${schema}.${fk.referencedTable}`
            : fk.referencedTable,
        })),
      });
      } // end table
    } // end schema

    return {
      source: 'postgres',
      label: schemas.join(', '),
      tables,
      notes: [
        `Connected via PostgreSQL URL (Neon / Supabase / self-hosted). Schemas: ${schemas.join(', ')}.`,
      ],
    };
  } finally {
    await client.end().catch(() => undefined);
  }
}
