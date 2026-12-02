import mysql from 'mysql2/promise';
import type { ColumnIR, ForeignKeyIR, IndexIR, NormalizedSchema, TableIR } from '../ir/types.js';
import { asStringArray } from '../ir/normalize.js';
import { friendlyConnectionError, normalizeMysqlUrl } from './url.js';

export async function loadMysql(url: string): Promise<NormalizedSchema> {
  const connectionUrl = normalizeMysqlUrl(url);
  let conn: mysql.Connection;
  try {
    // Hosted MySQL (PlanetScale, Railway, Aiven, …) often requires TLS.
    const needsSsl = /ssl[=-]?mode=required|ssl=true|planetscale|aiven|railway/i.test(connectionUrl);
    conn = needsSsl
      ? await mysql.createConnection({ uri: connectionUrl, ssl: { rejectUnauthorized: false } })
      : await mysql.createConnection(connectionUrl);
  } catch (err) {
    throw friendlyConnectionError('MySQL', err);
  }

  try {
    const dbName = (await conn.query('SELECT DATABASE() AS db')) as [
      Array<{ db: string | null }>,
      unknown,
    ];
    const schema = dbName[0][0]?.db;
    if (!schema) {
      throw new Error(
        'MySQL connection has no default database. Include it in the URL path (mysql://user:pass@host:3306/dbname).',
      );
    }

    const [tableRows] = (await conn.query(
      `SELECT TABLE_NAME AS name
       FROM INFORMATION_SCHEMA.TABLES
       WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = 'BASE TABLE'
       ORDER BY TABLE_NAME`,
      [schema],
    )) as [Array<{ name: string }>, unknown];

    const tables: TableIR[] = [];
    for (const { name } of tableRows) {
      if (name === '_prisma_migrations') continue;

      const [cols] = (await conn.query(
        `SELECT COLUMN_NAME AS name, DATA_TYPE AS type, IS_NULLABLE AS nullable,
                COLUMN_KEY AS column_key, COLUMN_DEFAULT AS dflt
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?
         ORDER BY ORDINAL_POSITION`,
        [schema, name],
      )) as [
        Array<{ name: string; type: string; nullable: string; column_key: string; dflt: string | null }>,
        unknown,
      ];

      const columns: ColumnIR[] = cols.map((c) => ({
        name: c.name,
        type: String(c.type).toUpperCase(),
        nullable: c.nullable === 'YES',
        primaryKey: c.column_key === 'PRI',
        unique: c.column_key === 'UNI' || c.column_key === 'PRI',
        defaultValue: c.dflt,
      }));

      const [idxRows] = (await conn.query(
        `SELECT INDEX_NAME AS name, NON_UNIQUE AS non_unique, COLUMN_NAME AS column_name, SEQ_IN_INDEX AS seq
         FROM INFORMATION_SCHEMA.STATISTICS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?
         ORDER BY INDEX_NAME, SEQ_IN_INDEX`,
        [schema, name],
      )) as [
        Array<{ name: string; non_unique: number; column_name: string; seq: number }>,
        unknown,
      ];
      const indexMap = new Map<string, IndexIR>();
      for (const row of idxRows) {
        const existing = indexMap.get(row.name);
        if (existing) {
          existing.columns.push(String(row.column_name));
        } else {
          indexMap.set(row.name, {
            name: row.name,
            columns: asStringArray([row.column_name]),
            unique: Number(row.non_unique) === 0,
            primary: row.name === 'PRIMARY',
          });
        }
      }

      const [fkRows] = (await conn.query(
        `SELECT CONSTRAINT_NAME AS name, COLUMN_NAME AS column_name,
                REFERENCED_TABLE_NAME AS ref_table, REFERENCED_COLUMN_NAME AS ref_column
         FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND REFERENCED_TABLE_NAME IS NOT NULL
         ORDER BY CONSTRAINT_NAME, ORDINAL_POSITION`,
        [schema, name],
      )) as [
        Array<{ name: string; column_name: string; ref_table: string; ref_column: string }>,
        unknown,
      ];
      const fkMap = new Map<string, ForeignKeyIR>();
      for (const row of fkRows) {
        const existing = fkMap.get(row.name);
        if (existing) {
          existing.columns.push(String(row.column_name));
          existing.referencedColumns.push(String(row.ref_column));
        } else {
          fkMap.set(row.name, {
            name: row.name,
            columns: [String(row.column_name)],
            referencedTable: row.ref_table,
            referencedColumns: [String(row.ref_column)],
          });
        }
      }

      tables.push({
        name,
        columns,
        indexes: [...indexMap.values()],
        foreignKeys: [...fkMap.values()],
      });
    }

    return {
      source: 'mysql',
      label: schema,
      tables,
      notes: ['Connected via MySQL URL (PlanetScale / Railway / self-hosted compatible).'],
    };
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('MySQL connection')) throw err;
    throw friendlyConnectionError('MySQL', err);
  } finally {
    await conn.end().catch(() => undefined);
  }
}
