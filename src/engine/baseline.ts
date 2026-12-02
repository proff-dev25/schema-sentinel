import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Finding } from '../ir/types.js';
import { DEFAULT_BASELINE } from '../config/load.js';

export interface BaselineFile {
  version: 1;
  updatedAt: string;
  /** Finding fingerprints (id preferred) */
  findings: string[];
}

export function findingKey(f: Finding): string {
  return f.id || `${f.rule}:${f.table || ''}:${f.column || ''}:${f.title}`;
}

export function loadBaseline(path: string): BaselineFile | null {
  const abs = resolve(path);
  if (!existsSync(abs)) return null;
  try {
    const data = JSON.parse(readFileSync(abs, 'utf8')) as BaselineFile;
    if (!data || !Array.isArray(data.findings)) return null;
    return data;
  } catch {
    return null;
  }
}

export function saveBaseline(path: string, findings: Finding[]): BaselineFile {
  const file: BaselineFile = {
    version: 1,
    updatedAt: new Date().toISOString(),
    findings: [...new Set(findings.map(findingKey))].sort(),
  };
  writeFileSync(resolve(path), JSON.stringify(file, null, 2) + '\n', 'utf8');
  return file;
}

export function applyBaseline(
  findings: Finding[],
  baseline: BaselineFile | null,
): { active: Finding[]; baselined: Finding[] } {
  if (!baseline?.findings?.length) return { active: findings, baselined: [] };
  const allow = new Set(baseline.findings);
  const active: Finding[] = [];
  const baselined: Finding[] = [];
  for (const f of findings) {
    if (allow.has(findingKey(f))) baselined.push(f);
    else active.push(f);
  }
  return { active, baselined };
}

export function resolveBaselinePath(cwd: string, explicit?: string): string {
  return resolve(cwd, explicit || DEFAULT_BASELINE);
}
