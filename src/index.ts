export {
  loadSchema,
  loadSqlite,
  loadMysql,
  loadPostgres,
  loadPrisma,
  loadMongo,
  loadMongoDump,
  loadDrizzle,
  loadLaravel,
  loadTypeorm,
} from './adapters/index.js';
export { auditSchema, shouldFail } from './engine/audit.js';
export { detectSchemaSource } from './engine/detect.js';
export { scoreFindings, countBySeverity } from './engine/score.js';
export { buildFixPlan, buildDeployGate, renderFixPlanMarkdown } from './engine/fix-plan.js';
export { resolveConfig, findConfigPath } from './config/load.js';
export { PACKS, mergePack } from './config/packs.js';
export { renderTerminal } from './report/terminal.js';
export { renderMarkdown } from './report/markdown.js';
export { renderHtml } from './report/html.js';
export { renderSarif } from './report/sarif.js';
export { redactSecret, redactDeep } from './report/redact.js';
export type {
  NormalizedSchema,
  AuditResult,
  Finding,
  SchemaSource,
  TableIR,
  ColumnIR,
} from './ir/types.js';
export type { SentinelConfig, RulePackId, AuditOptions } from './config/types.js';
