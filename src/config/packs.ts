import type { Severity } from '../ir/types.js';
import type { RulePackId, SentinelConfig } from './types.js';

export interface PackPreset {
  id: RulePackId;
  label: string;
  description: string;
  /** Rules disabled by this pack */
  ignoreRules: string[];
  /** Default severity overrides */
  severity: Record<string, Severity>;
}

export const PACKS: Record<RulePackId, PackPreset> = {
  default: {
    id: 'default',
    label: 'Default',
    description: 'Balanced rules for mixed SQL projects.',
    ignoreRules: [],
    severity: {},
  },
  strict: {
    id: 'strict',
    label: 'Strict',
    description: 'Maximum scrutiny — every structural smell counts.',
    ignoreRules: [],
    severity: {
      'missing-timestamps': 'medium',
      'naming-consistency': 'medium',
      'risky-primary-key': 'high',
    },
  },
  'prisma-app': {
    id: 'prisma-app',
    label: 'Prisma app',
    description: 'Softer on cuid/uuid TEXT PKs and Prisma migration tables.',
    ignoreRules: [],
    severity: {
      'risky-primary-key': 'low',
      'missing-timestamps': 'info',
    },
  },
  mongo: {
    id: 'mongo',
    label: 'Mongo',
    description: 'Emphasize indexes & array shape; skip SQL-only FK rules noise.',
    ignoreRules: ['fk-without-index', 'circular-fk', 'orphan-relations', 'prisma-relation-index'],
    severity: {
      'mongo-array-heavy': 'high',
      'missing-timestamps': 'low',
    },
  },
};

export function mergePack(config: SentinelConfig): SentinelConfig {
  const packId = config.pack || 'default';
  const pack = PACKS[packId] || PACKS.default;
  return {
    ...config,
    pack: packId,
    ignore: {
      rules: [...new Set([...(pack.ignoreRules || []), ...(config.ignore?.rules || [])])],
      findings: [...(config.ignore?.findings || [])],
      tables: [...new Set(['_prisma_migrations', ...(config.ignore?.tables || [])])],
    },
    severity: { ...pack.severity, ...(config.severity || {}) },
  };
}
