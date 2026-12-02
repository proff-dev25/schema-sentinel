import type { AuditScore, Finding, Severity } from '../ir/types.js';

const WEIGHT: Record<Severity, number> = {
  critical: 25,
  high: 12,
  medium: 5,
  low: 2,
  info: 0,
};

export function scoreFindings(findings: Finding[]): AuditScore {
  let points = 100;
  for (const f of findings) {
    points -= WEIGHT[f.severity];
  }
  points = Math.max(0, Math.min(100, points));
  const grade =
    points >= 90 ? 'A' : points >= 80 ? 'B' : points >= 65 ? 'C' : points >= 50 ? 'D' : 'F';
  const label =
    grade === 'A'
      ? 'Production-ready structure'
      : grade === 'B'
        ? 'Minor design debt'
        : grade === 'C'
          ? 'Needs attention before deploy'
          : grade === 'D'
            ? 'Significant structural risk'
            : 'Do not deploy without fixes';
  return { grade, points, label };
}

export function countBySeverity(findings: Finding[]): Record<Severity, number> {
  const counts: Record<Severity, number> = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
    info: 0,
  };
  for (const f of findings) counts[f.severity] += 1;
  return counts;
}
