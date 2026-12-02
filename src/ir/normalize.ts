import type { ForeignKeyIR, IndexIR, NormalizedSchema, TableIR } from './types.js';

/** Coerce driver/file quirks into real string[] so rules never call .join on a string. */
export function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).filter((s) => s.length > 0);
  if (value == null) return [];
  if (typeof value === 'string') {
    const raw = value.trim();
    if (!raw || raw === '{}') return [];
    // Postgres array literal: {a,b} or "{a,b}"
    if (raw.startsWith('{') && raw.endsWith('}')) {
      const inner = raw.slice(1, -1);
      if (!inner) return [];
      const out: string[] = [];
      let cur = '';
      let inQuotes = false;
      for (let i = 0; i < inner.length; i++) {
        const ch = inner[i]!;
        if (ch === '"') {
          inQuotes = !inQuotes;
          continue;
        }
        if (ch === ',' && !inQuotes) {
          if (cur) out.push(cur);
          cur = '';
          continue;
        }
        cur += ch;
      }
      if (cur) out.push(cur);
      return out;
    }
    return raw.split(',').map((s) => s.trim()).filter(Boolean);
  }
  if (typeof value === 'object') {
    return Object.keys(value as Record<string, unknown>);
  }
  return [];
}

function normalizeIndex(idx: IndexIR): IndexIR {
  return {
    ...idx,
    name: String(idx.name || 'idx'),
    columns: asStringArray(idx.columns),
    unique: Boolean(idx.unique),
    primary: Boolean(idx.primary),
  };
}

function normalizeFk(fk: ForeignKeyIR): ForeignKeyIR {
  return {
    ...fk,
    name: String(fk.name || 'fk'),
    columns: asStringArray(fk.columns),
    referencedTable: String(fk.referencedTable || ''),
    referencedColumns: asStringArray(fk.referencedColumns),
  };
}

function normalizeTable(table: TableIR): TableIR {
  return {
    ...table,
    name: String(table.name || ''),
    columns: (table.columns || []).map((c) => ({
      ...c,
      name: String(c.name || ''),
      type: String(c.type || 'UNKNOWN'),
      nullable: Boolean(c.nullable),
    })),
    indexes: (table.indexes || []).map(normalizeIndex),
    foreignKeys: (table.foreignKeys || []).map(normalizeFk),
  };
}

/** Final IR pass after every adapter — invariant for CLI + UI. */
export function normalizeSchema(schema: NormalizedSchema): NormalizedSchema {
  return {
    ...schema,
    source: schema.source,
    label: String(schema.label || schema.source),
    tables: (schema.tables || []).map(normalizeTable),
    notes: schema.notes ? [...schema.notes] : undefined,
  };
}

/** Throws if IR is still unsafe (tests / doctor). */
export function assertSchemaIr(schema: NormalizedSchema): void {
  if (!schema.tables) throw new Error('Schema IR missing tables[]');
  for (const t of schema.tables) {
    if (!Array.isArray(t.columns)) throw new Error(`${t.name}: columns must be an array`);
    if (!Array.isArray(t.indexes)) throw new Error(`${t.name}: indexes must be an array`);
    if (!Array.isArray(t.foreignKeys)) throw new Error(`${t.name}: foreignKeys must be an array`);
    for (const idx of t.indexes) {
      if (!Array.isArray(idx.columns)) {
        throw new Error(`${t.name}.${idx.name}: index.columns must be string[]`);
      }
    }
    for (const fk of t.foreignKeys) {
      if (!Array.isArray(fk.columns) || !Array.isArray(fk.referencedColumns)) {
        throw new Error(`${t.name}.${fk.name}: FK columns must be string[]`);
      }
    }
  }
}
