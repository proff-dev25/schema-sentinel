import type { Finding, NormalizedSchema } from '../ir/types.js';
import { missingPrimaryKey } from './missing-primary-key.js';
import { fkWithoutIndex } from './fk-without-index.js';
import { orphanRelations } from './orphan-relations.js';
import { namingConsistency } from './naming-consistency.js';
import { wideEntities } from './wide-entities.js';
import { missingTimestamps } from './missing-timestamps.js';
import { softDeleteIndex } from './soft-delete-index.js';
import { duplicateIndexes } from './duplicate-indexes.js';
import { mongoArrayHeavy } from './mongo-array-heavy.js';
import { prismaRelationIndex } from './prisma-relation-index.js';
import { circularFk } from './circular-fk.js';
import { polymorphicColumns } from './polymorphic-columns.js';
import { riskyPrimaryKey } from './risky-primary-key.js';

export type RuleFn = (schema: NormalizedSchema) => Finding[];

export const RULES: RuleFn[] = [
  missingPrimaryKey,
  fkWithoutIndex,
  orphanRelations,
  circularFk,
  polymorphicColumns,
  namingConsistency,
  wideEntities,
  missingTimestamps,
  softDeleteIndex,
  duplicateIndexes,
  riskyPrimaryKey,
  mongoArrayHeavy,
  prismaRelationIndex,
];

export function runRules(schema: NormalizedSchema): Finding[] {
  const findings: Finding[] = [];
  for (const rule of RULES) {
    findings.push(...rule(schema));
  }
  return findings.sort((a, b) => severityRank(a.severity) - severityRank(b.severity));
}

function severityRank(s: Finding['severity']): number {
  return { critical: 0, high: 1, medium: 2, low: 3, info: 4 }[s];
}
