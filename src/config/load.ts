import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { SentinelConfig } from './types.js';
import { mergePack } from './packs.js';

export const CONFIG_NAMES = ['schema-sentinel.json', '.schema-sentinel.json'] as const;
export const DEFAULT_BASELINE = '.schema-sentinel-baseline.json';

export function findConfigPath(cwd = process.cwd()): string | null {
  for (const name of CONFIG_NAMES) {
    const p = resolve(cwd, name);
    if (existsSync(p)) return p;
  }
  return null;
}

export function loadConfigFile(path: string): SentinelConfig {
  const raw = readFileSync(path, 'utf8');
  try {
    return JSON.parse(raw) as SentinelConfig;
  } catch (err) {
    throw new Error(`Invalid config JSON at ${path}: ${err instanceof Error ? err.message : err}`);
  }
}

/** Load + merge pack defaults. Missing file → pack-only defaults. */
export function resolveConfig(
  cwd = process.cwd(),
  opts: { configPath?: string; pack?: SentinelConfig['pack']; postgresSchemas?: string[] } = {},
): { config: SentinelConfig; configPath: string | null } {
  const configPath = opts.configPath
    ? resolve(cwd, opts.configPath)
    : findConfigPath(cwd);

  let base: SentinelConfig = {};
  if (configPath && existsSync(configPath)) {
    base = loadConfigFile(configPath);
  }

  if (opts.pack) base.pack = opts.pack;
  if (opts.postgresSchemas?.length) {
    base.postgres = { ...(base.postgres || {}), schemas: opts.postgresSchemas };
  }

  return { config: mergePack(base), configPath };
}
