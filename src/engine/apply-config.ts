import type { SentinelConfig } from '../config/types.js';
import type { Finding, NormalizedSchema } from '../ir/types.js';

/** Drop ignored tables from schema before rules (cleaner inventory too). */
export function filterSchemaTables(schema: NormalizedSchema, config: SentinelConfig): NormalizedSchema {
  const tables = new Set((config.ignore?.tables || []).map((t) => t.toLowerCase()));
  if (!tables.size) return schema;
  return {
    ...schema,
    tables: schema.tables.filter((t) => !tables.has(t.name.toLowerCase())),
  };
}

/** Apply ignore lists + severity overrides after rules run. */
export function applyFindingConfig(findings: Finding[], config: SentinelConfig): Finding[] {
  const ignoreRules = new Set((config.ignore?.rules || []).map((r) => r.toLowerCase()));
  const ignoreIds = new Set((config.ignore?.findings || []).map((r) => r.toLowerCase()));
  const ignoreTables = new Set((config.ignore?.tables || []).map((t) => t.toLowerCase()));
  const severityMap = config.severity || {};

  return findings
    .filter((f) => {
      if (ignoreRules.has(f.rule.toLowerCase())) return false;
      if (ignoreIds.has(f.id.toLowerCase())) return false;
      if (f.table && ignoreTables.has(f.table.toLowerCase())) return false;
      return true;
    })
    .map((f) => {
      const override = severityMap[f.rule];
      if (!override || override === f.severity) return f;
      return { ...f, severity: override };
    });
}
