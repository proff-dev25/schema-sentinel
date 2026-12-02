import type { Severity } from '../ir/types.js';

export type RulePackId = 'strict' | 'prisma-app' | 'mongo' | 'default';

export interface SentinelConfig {
  /** Rule pack presets */
  pack?: RulePackId;
  /** Path relative notes */
  ignore?: {
    /** Rule ids e.g. risky-primary-key */
    rules?: string[];
    /** Finding ids e.g. fk-no-index:User:orgId */
    findings?: string[];
    /** Table / collection names */
    tables?: string[];
  };
  /** Override severity per rule id */
  severity?: Record<string, Severity>;
  postgres?: {
    /** Schemas to introspect (default: current_schema only) */
    schemas?: string[];
  };
  baseline?: {
    path?: string;
  };
}

export interface AuditOptions {
  cwd?: string;
  config?: SentinelConfig;
  configPath?: string | null;
  /**
   * Apply baseline allowlist from this path.
   * Pass "" or DEFAULT to use `.schema-sentinel-baseline.json`.
   * Omit to skip baseline filtering.
   */
  baselinePath?: string | null;
  /** Write/refresh baseline from this run's findings (pre-allowlist) */
  updateBaseline?: boolean;
  /** Rule pack override (CLI/UI) */
  pack?: RulePackId;
  /** Postgres schemas override */
  postgresSchemas?: string[];
}
