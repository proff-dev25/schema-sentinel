#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Command } from 'commander';
import { loadSchema, type LoadOptions } from './adapters/index.js';
import { resolveConfig, DEFAULT_BASELINE } from './config/load.js';
import type { RulePackId } from './config/types.js';
import { auditSchema, shouldFail } from './engine/audit.js';
import { detectSchemaSource } from './engine/detect.js';
import { renderFixPlanMarkdown } from './engine/fix-plan.js';
import { renderHtml } from './report/html.js';
import { renderMarkdown } from './report/markdown.js';
import { redactDeep } from './report/redact.js';
import { renderSarif } from './report/sarif.js';
import { renderTerminal } from './report/terminal.js';
import { serveWorkspace } from './serve/ui-server.js';
import type { AuditResult } from './ir/types.js';

const program = new Command();

program
  .name('schema-sentinel')
  .description('Pre-production database design auditor (SQL, Prisma, Mongo, Drizzle, Laravel, TypeORM)')
  .version('0.1.0');

function sourceOpts(cmd: Command): LoadOptions & { detect?: boolean } {
  const o = cmd.opts();
  return {
    sqlite: o.sqlite as string | undefined,
    mysql: o.mysql as string | undefined,
    postgres: o.postgres as string | undefined,
    prisma: o.prisma as string | undefined,
    mongo: o.mongo as string | undefined,
    mongoDb: o.db as string | undefined,
    mongoDump: o.mongoDump as string | undefined,
    drizzle: o.drizzle as string | undefined,
    laravel: o.laravel as string | undefined,
    typeorm: o.typeorm as string | undefined,
    postgresSchemas: o.schemas
      ? String(o.schemas)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined,
    detect: Boolean(o.detect),
  };
}

function addSourceFlags(cmd: Command): Command {
  return cmd
    .option('--sqlite <path>', 'SQLite database file')
    .option('--mysql <url>', 'MySQL connection URL')
    .option('--postgres <url>', 'PostgreSQL connection URL')
    .option('--prisma <path>', 'Prisma schema file')
    .option('--mongo <url>', 'MongoDB connection URI')
    .option('--mongo-dump <path>', 'Offline Mongo JSON dump')
    .option('--drizzle <path>', 'Drizzle schema TypeScript file')
    .option('--laravel <path>', 'Laravel migrations dir or file')
    .option('--typeorm <path>', 'TypeORM entities dir or file')
    .option('--db <name>', 'MongoDB database name (optional if in URI)')
    .option('--schemas <list>', 'Postgres schemas (comma-separated), e.g. public,app')
    .option('--detect', 'Auto-detect Prisma/Drizzle/Laravel/TypeORM/SQLite/.env DATABASE_URL', false)
    .option('--config <path>', 'schema-sentinel.json path')
    .option('--pack <id>', 'Rule pack: default | strict | prisma-app | mongo')
    .option('--baseline [path]', `Apply baseline allowlist (default ${DEFAULT_BASELINE})`)
    .option('--update-baseline', 'Write/refresh baseline from this run', false);
}

async function resolveLoadOptions(
  raw: ReturnType<typeof sourceOpts>,
  cwd: string,
): Promise<{ opts: LoadOptions; detectLabel?: string }> {
  const { detect, ...flags } = raw;
  const hasExplicit = Object.entries(flags).some(([k, v]) => {
    if (k === 'postgresSchemas') return false;
    if (typeof v === 'string') return v.length > 0;
    if (Array.isArray(v)) return v.length > 0;
    return v != null;
  });
  if (hasExplicit) {
    return { opts: flags };
  }
  if (detect || !hasExplicit) {
    const found = detectSchemaSource(cwd);
    if (!found) {
      throw new Error(
        'No schema source detected. Pass --prisma / --postgres / --mysql / --sqlite / --mongo / --drizzle / --laravel / --typeorm, or --detect in a project with schema files / DATABASE_URL.',
      );
    }
    return {
      opts: { ...found.opts, postgresSchemas: flags.postgresSchemas },
      detectLabel: `${found.label}: ${found.detail}`,
    };
  }
  return { opts: flags };
}

function auditOptsFromCmd(cmd: Command, cwd: string) {
  const o = cmd.opts();
  const { config, configPath } = resolveConfig(cwd, {
    configPath: o.config as string | undefined,
    pack: o.pack as RulePackId | undefined,
    postgresSchemas: o.schemas
      ? String(o.schemas)
          .split(',')
          .map((s: string) => s.trim())
          .filter(Boolean)
      : undefined,
  });

  let baselinePath: string | null | undefined;
  if (o.baseline !== undefined) {
    baselinePath = o.baseline === true ? DEFAULT_BASELINE : String(o.baseline);
  }

  return {
    cwd,
    config,
    configPath,
    pack: config.pack,
    baselinePath,
    updateBaseline: Boolean(o.updateBaseline),
    postgresSchemas: config.postgres?.schemas,
  };
}

addSourceFlags(
  program
    .command('audit')
    .description('Audit schema structure and print findings')
    .option('--format <fmt>', 'terminal | json | md | html | sarif', 'terminal')
    .option('--out <path>', 'Write report to file')
    .option('--fail', 'Exit 1 when fail thresholds are breached', false)
    .option('--max-critical <n>', 'Fail if critical findings exceed N', '0')
    .option('--max-high <n>', 'Fail if high findings exceed N', '0')
    .option('--min-score <n>', 'Fail if score points below N', '65')
    .option('--no-color', 'Disable ANSI colors')
    .action(async (opts, cmd) => {
      try {
        const cwd = process.cwd();
        const raw = sourceOpts(cmd);
        const ao = auditOptsFromCmd(cmd, cwd);
        const { opts: loadOpts, detectLabel } = await resolveLoadOptions(raw, cwd);
        if (detectLabel) console.error(`detect → ${detectLabel}`);
        if (loadOpts.postgres && ao.postgresSchemas) {
          loadOpts.postgresSchemas = ao.postgresSchemas;
        }
        const schema = await loadSchema(loadOpts);
        const result = auditSchema(schema, ao);
        await emit(result, opts);
        if (
          opts.fail &&
          shouldFail(result, {
            maxCritical: Number(opts.maxCritical),
            maxHigh: Number(opts.maxHigh),
            minScore: Number(opts.minScore),
          })
        ) {
          console.error('Fail gate tripped — fix critical/high findings or lower thresholds.');
          process.exitCode = 1;
        }
      } catch (err) {
        console.error(err instanceof Error ? err.message : err);
        process.exitCode = 2;
      }
    }),
);

addSourceFlags(
  program
    .command('report')
    .description('Alias of audit focused on file output')
    .option('--format <fmt>', 'json | md | html | sarif', 'md')
    .requiredOption('--out <path>', 'Output path')
    .action(async (opts, cmd) => {
      try {
        const cwd = process.cwd();
        const { opts: loadOpts } = await resolveLoadOptions(sourceOpts(cmd), cwd);
        const ao = auditOptsFromCmd(cmd, cwd);
        if (loadOpts.postgres && ao.postgresSchemas) loadOpts.postgresSchemas = ao.postgresSchemas;
        const result = auditSchema(await loadSchema(loadOpts), ao);
        await emit(result, { ...opts, format: opts.format });
        console.log(`Wrote ${opts.format} → ${resolve(opts.out)}`);
      } catch (err) {
        console.error(err instanceof Error ? err.message : err);
        process.exitCode = 2;
      }
    }),
);

addSourceFlags(
  program
    .command('plan')
    .description('Print ordered fix plan + deploy gate (UI parity)')
    .option('--out <path>', 'Write Markdown fix plan')
    .action(async (opts, cmd) => {
      try {
        const cwd = process.cwd();
        const { opts: loadOpts } = await resolveLoadOptions(sourceOpts(cmd), cwd);
        const ao = auditOptsFromCmd(cmd, cwd);
        if (loadOpts.postgres && ao.postgresSchemas) loadOpts.postgresSchemas = ao.postgresSchemas;
        const result = auditSchema(await loadSchema(loadOpts), ao);
        const gate = result.deployGate!;
        const md = renderFixPlanMarkdown(result.fixPlan || [], gate);
        if (opts.out) {
          writeFileSync(resolve(opts.out), md, 'utf8');
          console.log(`Wrote fix plan → ${resolve(opts.out)}`);
        } else {
          console.log('');
          console.log(`Deploy gate: ${gate.status} — ${gate.summary}`);
          console.log('─'.repeat(56));
          for (const step of result.fixPlan || []) {
            console.log(
              `${step.order}. [${step.severity}] ${step.title}${step.table ? ` · ${step.table}` : ''}`,
            );
            console.log(`   ${step.action}`);
            if (step.snippet) console.log(`   ${step.snippet}`);
          }
          console.log('');
        }
      } catch (err) {
        console.error(err instanceof Error ? err.message : err);
        process.exitCode = 2;
      }
    }),
);

program
  .command('detect')
  .description('Show auto-detected schema source for this directory')
  .action(() => {
    const found = detectSchemaSource(process.cwd());
    if (!found) {
      console.log('No source detected.');
      process.exitCode = 1;
      return;
    }
    console.log(`${found.label}: ${found.detail}`);
  });

program
  .command('ui')
  .description('Open Workspace + Docs + Creator UI (http://127.0.0.1:8787)')
  .option('--port <n>', 'Port', '8787')
  .action(async (opts) => {
    try {
      const { url } = await serveWorkspace(Number(opts.port), process.cwd());
      console.log('');
      console.log('SchemaSentinel UI');
      console.log(`  Workspace  ${url}`);
      console.log(`  Docs       ${url}docs`);
      console.log('  Creator is linked from the footer only (About creator).');
      console.log('  Press Ctrl+C to stop.');
      console.log('');
    } catch (err) {
      console.error(err instanceof Error ? err.message : err);
      process.exitCode = 2;
    }
  });

program
  .command('doctor')
  .description('Environment / dependency check')
  .action(async () => {
    console.log('SchemaSentinel doctor');
    console.log(`  node: ${process.versions.node}`);
    for (const mod of ['mysql2', 'pg', 'mongodb', 'commander'] as const) {
      try {
        await import(mod);
        console.log(`  ${mod}: ok`);
      } catch {
        console.log(`  ${mod}: missing (npm install)`);
      }
    }
    try {
      const { execFileSync } = await import('node:child_process');
      const ver = execFileSync('sqlite3', ['-version'], { encoding: 'utf8' }).trim();
      console.log(`  sqlite3 CLI: ok (${ver.split(' ')[0]})`);
    } catch {
      console.log('  sqlite3 CLI: missing (required for --sqlite)');
    }
    const found = detectSchemaSource(process.cwd());
    console.log(
      `  detect: ${found ? `${found.label} (${found.detail})` : 'nothing in cwd'}`,
    );
    console.log(
      '  adapters: sqlite | mysql | postgres | prisma | mongodb | mongo-dump | drizzle | laravel | typeorm',
    );
  });

async function emit(
  result: AuditResult,
  opts: { format?: string; out?: string; color?: boolean },
): Promise<void> {
  const format = (opts.format || 'terminal').toLowerCase();
  // Always redact credentials in exported bodies (JSON / MD / HTML / SARIF / terminal).
  const safe = redactDeep(result);
  let body = '';
  if (format === 'json') body = JSON.stringify(safe, null, 2);
  else if (format === 'md' || format === 'markdown') body = renderMarkdown(safe);
  else if (format === 'html') body = renderHtml(safe);
  else if (format === 'sarif') body = renderSarif(safe);
  else body = renderTerminal(safe, opts.color !== false);

  if (opts.out) {
    writeFileSync(resolve(opts.out), body, 'utf8');
    if (format === 'terminal') console.log(body);
    else console.log(`Wrote ${format} → ${resolve(opts.out)}`);
    return;
  }
  console.log(body);
}

program.parseAsync(process.argv);
