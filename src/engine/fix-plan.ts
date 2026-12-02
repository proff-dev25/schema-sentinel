import type { AuditResult, Finding, Severity } from '../ir/types.js';

export interface FixStep {
  order: number;
  severity: Severity;
  title: string;
  why: string;
  action: string;
  table?: string;
  snippet?: string;
  findingId: string;
}

export interface DeployGate {
  status: 'CLEAR' | 'CAUTION' | 'BLOCK';
  summary: string;
  blockers: string[];
  cautions: string[];
}

const ORDER: Record<Severity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4,
};

export function buildFixPlan(findings: Finding[]): FixStep[] {
  const sorted = [...findings].sort((a, b) => ORDER[a.severity] - ORDER[b.severity]);
  return sorted.map((f, i) => ({
    order: i + 1,
    severity: f.severity,
    title: f.title,
    why: f.detail,
    action: f.hint || 'Review and remediate before production.',
    table: f.table,
    snippet: f.fixSnippet,
    findingId: f.id,
  }));
}

export function buildDeployGate(result: AuditResult): DeployGate {
  const blockers = result.findings
    .filter((f) => f.severity === 'critical' || f.severity === 'high')
    .map((f) => `${f.title}${f.table ? ` (${f.table})` : ''}`);
  const cautions = result.findings
    .filter((f) => f.severity === 'medium')
    .map((f) => `${f.title}${f.table ? ` (${f.table})` : ''}`);

  if (result.counts.critical > 0 || result.counts.high > 0 || result.score.points < 50) {
    return {
      status: 'BLOCK',
      summary: 'Do not deploy to production until critical/high structural issues are fixed.',
      blockers,
      cautions,
    };
  }
  if (result.counts.medium > 0 || result.score.points < 80) {
    return {
      status: 'CAUTION',
      summary: 'Deploy only with awareness — medium design debt remains.',
      blockers: [],
      cautions,
    };
  }
  return {
    status: 'CLEAR',
    summary: 'No critical/high structural blockers. Still review low findings before large launches.',
    blockers: [],
    cautions: [],
  };
}

export function renderFixPlanMarkdown(steps: FixStep[], gate: DeployGate): string {
  const lines = [
    '# SchemaSentinel fix plan',
    '',
    `**Deploy gate:** ${gate.status} — ${gate.summary}`,
    '',
  ];
  if (gate.blockers.length) {
    lines.push('## Blockers', ...gate.blockers.map((b) => `- ${b}`), '');
  }
  lines.push('## Ordered steps', '');
  for (const s of steps) {
    lines.push(`### ${s.order}. [${s.severity}] ${s.title}`);
    if (s.table) lines.push(`- Table: \`${s.table}\``);
    lines.push(`- Why: ${s.why}`);
    lines.push(`- Action: ${s.action}`);
    if (s.snippet) {
      lines.push('', '```', s.snippet, '```');
    }
    lines.push('');
  }
  return lines.join('\n');
}
