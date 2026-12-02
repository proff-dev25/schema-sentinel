import type { AuditResult } from '../ir/types.js';

export function renderMarkdown(result: AuditResult): string {
  const lines: string[] = [];
  lines.push('# SchemaSentinel report');
  lines.push('');
  lines.push(`- **Source:** \`${result.schema.source}\``);
  lines.push(`- **Target:** \`${result.schema.label}\``);
  lines.push(`- **Entities:** ${result.schema.tables.length}`);
  lines.push(
    `- **Score:** ${result.score.grade} (${result.score.points}/100) — ${result.score.label}`,
  );
  if (result.deployGate) {
    lines.push(`- **Deploy gate:** ${result.deployGate.status} — ${result.deployGate.summary}`);
  }
  lines.push(`- **Audited:** ${result.auditedAt}`);
  lines.push('');
  lines.push('## Counts');
  lines.push('');
  lines.push('| Severity | Count |');
  lines.push('| --- | ---: |');
  for (const sev of ['critical', 'high', 'medium', 'low', 'info'] as const) {
    lines.push(`| ${sev} | ${result.counts[sev]} |`);
  }
  lines.push('');
  lines.push('## Findings');
  lines.push('');
  if (!result.findings.length) {
    lines.push('_No structural findings._');
  } else {
    for (const f of result.findings) {
      lines.push(`### [${f.severity}] ${f.title}`);
      lines.push('');
      if (f.table) lines.push(`- **Table/collection:** \`${f.table}\``);
      if (f.column) lines.push(`- **Column/field:** \`${f.column}\``);
      lines.push(`- **Rule:** \`${f.rule}\``);
      lines.push(`- **Detail:** ${f.detail}`);
      if (f.hint) lines.push(`- **Hint:** ${f.hint}`);
      if (f.fixSnippet) {
        lines.push('', '```', f.fixSnippet, '```');
      }
      lines.push('');
    }
  }
  lines.push('## Entities');
  lines.push('');
  for (const t of result.schema.tables) {
    lines.push(
      `- \`${t.name}\` — ${t.columns.length} cols, ${t.indexes.length} indexes, ${t.foreignKeys.length} relations`,
    );
  }
  lines.push('');
  return lines.join('\n');
}
