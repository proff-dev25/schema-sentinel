import type { AuditResult } from '../ir/types.js';

const SEV_COLOR: Record<string, string> = {
  critical: '\x1b[31m',
  high: '\x1b[33m',
  medium: '\x1b[36m',
  low: '\x1b[90m',
  info: '\x1b[90m',
};
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';

export function renderTerminal(result: AuditResult, color = true): string {
  const c = (sev: string, text: string) =>
    color ? `${SEV_COLOR[sev] || ''}${text}${RESET}` : text;
  const bold = (text: string) => (color ? `${BOLD}${text}${RESET}` : text);

  const lines: string[] = [];
  lines.push('');
  lines.push(bold('SchemaSentinel'));
  lines.push(
    `${result.schema.source} · ${result.schema.label} · ${result.schema.tables.length} tables/collections`,
  );
  lines.push(
    `Score ${result.score.grade} (${result.score.points}/100) — ${result.score.label}`,
  );
  if (result.deployGate) {
    lines.push(`Deploy gate: ${result.deployGate.status} — ${result.deployGate.summary}`);
  }
  lines.push(
    `Findings  critical=${result.counts.critical}  high=${result.counts.high}  medium=${result.counts.medium}  low=${result.counts.low}`,
  );
  lines.push('─'.repeat(64));

  if (!result.findings.length) {
    lines.push('No structural findings.');
  } else {
    for (const f of result.findings) {
      lines.push(
        c(f.severity, `[${f.severity.toUpperCase()}]`) +
          ` ${f.title}` +
          (f.table ? ` · ${f.table}` : ''),
      );
      lines.push(`  ${f.detail}`);
      if (f.hint) lines.push(`  hint: ${f.hint}`);
      lines.push('');
    }
  }

  if (result.schema.notes?.length) {
    lines.push('Notes:');
    for (const n of result.schema.notes) lines.push(`  · ${n}`);
  }
  lines.push('');
  return lines.join('\n');
}
