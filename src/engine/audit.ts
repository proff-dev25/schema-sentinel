import { DEFAULT_BASELINE } from '../config/load.js';
import { mergePack } from '../config/packs.js';
import type { AuditOptions } from '../config/types.js';
import { normalizeSchema } from '../ir/normalize.js';
import { runRules } from '../rules/registry.js';
import type { AuditResult, Finding, NormalizedSchema } from '../ir/types.js';
import { applyFindingConfig, filterSchemaTables } from './apply-config.js';
import {
  applyBaseline,
  loadBaseline,
  resolveBaselinePath,
  saveBaseline,
} from './baseline.js';
import { buildDeployGate, buildFixPlan } from './fix-plan.js';
import { countBySeverity, scoreFindings } from './score.js';

export function auditSchema(raw: NormalizedSchema, options: AuditOptions = {}): AuditResult {
  const cwd = options.cwd || process.cwd();
  const config = mergePack({
    ...(options.config || {}),
    ...(options.pack ? { pack: options.pack } : {}),
    ...(options.postgresSchemas?.length
      ? { postgres: { ...(options.config?.postgres || {}), schemas: options.postgresSchemas } }
      : {}),
  });
  let schema = normalizeSchema(raw);
  schema = filterSchemaTables(schema, config);

  let findings = applyFindingConfig(runRules(schema), config);
  const findingsForBaseline = [...findings];

  let baselined: Finding[] = [];
  let usedBaselinePath: string | null = null;

  const explicitBaseline =
    options.baselinePath !== undefined && options.baselinePath !== null
      ? resolveBaselinePath(cwd, options.baselinePath || DEFAULT_BASELINE)
      : null;

  if (explicitBaseline) {
    usedBaselinePath = explicitBaseline;
    const split = applyBaseline(findings, loadBaseline(explicitBaseline));
    findings = split.active;
    baselined = split.baselined;
  }

  if (options.updateBaseline) {
    const path =
      explicitBaseline ||
      resolveBaselinePath(cwd, config.baseline?.path || DEFAULT_BASELINE);
    saveBaseline(path, findingsForBaseline);
    usedBaselinePath = path;
  }

  const score = scoreFindings(findings);
  const counts = countBySeverity(findings);
  const partial: AuditResult = {
    schema,
    findings,
    score,
    counts,
    auditedAt: new Date().toISOString(),
    inventory: schema.tables.map((t) => ({
      name: t.name,
      columns: t.columns.length,
      indexes: t.indexes.length,
      relations: t.foreignKeys.length,
    })),
    pack: config.pack || 'default',
    configPath: options.configPath ?? null,
    baselined,
    baselinePath: usedBaselinePath,
  };
  partial.fixPlan = buildFixPlan(findings);
  partial.deployGate = buildDeployGate(partial);
  return partial;
}

export function shouldFail(
  result: AuditResult,
  opts: { maxCritical?: number; maxHigh?: number; minScore?: number } = {},
): boolean {
  const maxCritical = opts.maxCritical ?? 0;
  const maxHigh = opts.maxHigh ?? 0;
  const minScore = opts.minScore ?? 65;
  if (result.counts.critical > maxCritical) return true;
  if (result.counts.high > maxHigh) return true;
  if (result.score.points < minScore) return true;
  return false;
}
