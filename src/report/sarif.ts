import type { AuditResult, Finding, Severity } from '../ir/types.js';
import { redactSecret } from './redact.js';

const LEVEL: Record<Severity, 'error' | 'warning' | 'note' | 'none'> = {
  critical: 'error',
  high: 'error',
  medium: 'warning',
  low: 'note',
  info: 'note',
};

/** GitHub Code Scanning–compatible SARIF 2.1.0 */
export function renderSarif(result: AuditResult): string {
  const rules = new Map<string, Finding>();
  for (const f of result.findings) {
    if (!rules.has(f.rule)) rules.set(f.rule, f);
  }

  const sarif = {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: 'SchemaSentinel',
            informationUri: 'https://github.com/search?q=schema-sentinel',
            version: '0.1.0',
            rules: [...rules.entries()].map(([id, sample]) => ({
              id,
              shortDescription: { text: sample.title },
              fullDescription: { text: sample.detail },
              defaultConfiguration: { level: LEVEL[sample.severity] },
              help: sample.hint ? { text: sample.hint } : undefined,
            })),
          },
        },
        results: result.findings.map((f) => ({
          ruleId: f.rule,
          level: LEVEL[f.severity],
          message: {
            text: redactSecret(
              `[${f.severity}] ${f.title}${f.table ? ` · ${f.table}` : ''}: ${f.detail}`,
            ),
          },
          locations: f.table
            ? [
                {
                  physicalLocation: {
                    artifactLocation: { uri: `schema://${result.schema.source}/${f.table}` },
                    region: { startLine: 1 },
                  },
                },
              ]
            : undefined,
          properties: {
            findingId: f.id,
            table: f.table,
            column: f.column,
            score: result.score,
            deployGate: result.deployGate?.status,
          },
        })),
        properties: {
          deployGate: result.deployGate,
          score: result.score,
          source: result.schema.source,
          label: redactSecret(result.schema.label),
          auditedAt: result.auditedAt,
        },
      },
    ],
  };

  return JSON.stringify(sarif, null, 2);
}
