export type SchemaSource =
  | 'sqlite'
  | 'mysql'
  | 'postgres'
  | 'prisma'
  | 'mongodb'
  | 'drizzle'
  | 'laravel'
  | 'typeorm';

export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export interface ColumnIR {
  name: string;
  type: string;
  nullable: boolean;
  primaryKey?: boolean;
  unique?: boolean;
  defaultValue?: string | null;
}

export interface IndexIR {
  name: string;
  columns: string[];
  unique: boolean;
  primary?: boolean;
}

export interface ForeignKeyIR {
  name: string;
  columns: string[];
  referencedTable: string;
  referencedColumns: string[];
  onDelete?: string | null;
  onUpdate?: string | null;
}

export interface TableIR {
  name: string;
  columns: ColumnIR[];
  indexes: IndexIR[];
  foreignKeys: ForeignKeyIR[];
  /** Approximate row / doc count when available */
  approxRows?: number | null;
  /** Extra metadata (engine, prisma @@map, etc.) */
  meta?: Record<string, unknown>;
}

export interface NormalizedSchema {
  source: SchemaSource;
  label: string;
  tables: TableIR[];
  /** Free-form notes from the adapter */
  notes?: string[];
}

export interface Finding {
  id: string;
  rule: string;
  severity: Severity;
  title: string;
  detail: string;
  table?: string;
  column?: string;
  hint?: string;
  /** Copy-paste SQL / Prisma / Mongo index hint */
  fixSnippet?: string;
}

export interface AuditScore {
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  points: number;
  label: string;
}

export interface AuditResult {
  schema: NormalizedSchema;
  findings: Finding[];
  score: AuditScore;
  counts: Record<Severity, number>;
  auditedAt: string;
  /** Prioritized remediation steps */
  fixPlan?: import('../engine/fix-plan.js').FixStep[];
  /** Production readiness gate */
  deployGate?: import('../engine/fix-plan.js').DeployGate;
  /** Compact entity inventory */
  inventory?: Array<{ name: string; columns: number; indexes: number; relations: number }>;
  /** Config / pack applied */
  pack?: string;
  configPath?: string | null;
  /** Findings hidden by baseline allowlist */
  baselined?: Finding[];
  baselinePath?: string | null;
}
