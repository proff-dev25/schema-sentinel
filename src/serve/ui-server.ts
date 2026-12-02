import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { resolve } from 'node:path';
import { loadSchema, type LoadOptions } from '../adapters/index.js';
import { resolveConfig, DEFAULT_BASELINE } from '../config/load.js';
import type { RulePackId } from '../config/types.js';
import { auditSchema } from '../engine/audit.js';
import { detectSchemaSource } from '../engine/detect.js';
import { renderFixPlanMarkdown } from '../engine/fix-plan.js';
import type { AuditResult } from '../ir/types.js';
import { renderMarkdown } from '../report/markdown.js';
import { redactDeep, redactSecret } from '../report/redact.js';
import { renderSarif } from '../report/sarif.js';
import { creatorPage } from './pages/creator.js';
import { docsPage } from './pages/docs.js';
import { workspacePage } from './pages/workspace.js';

let lastResult: AuditResult | null = null;

export function serveWorkspace(port = 8787, cwd = process.cwd()): Promise<{ url: string; close: () => void }> {
  const server = createServer(async (req, res) => {
    try {
      await handle(req, res, cwd);
    } catch (err) {
      json(res, 500, { error: redactSecret(err instanceof Error ? err.message : String(err)) });
    }
  });

  return new Promise((resolvePromise, reject) => {
    server.listen(port, '127.0.0.1', () => {
      resolvePromise({
        url: `http://127.0.0.1:${port}/`,
        close: () => server.close(),
      });
    });
    server.on('error', reject);
  });
}

export async function serveReport(result: AuditResult, port = 8787): Promise<{ url: string; close: () => void }> {
  lastResult = result;
  return serveWorkspace(port);
}

async function handle(req: IncomingMessage, res: ServerResponse, cwd: string): Promise<void> {
  const url = new URL(req.url || '/', 'http://127.0.0.1');
  const path = url.pathname;

  if (req.method === 'GET' && (path === '/' || path === '/index.html' || path === '/workspace')) {
    html(res, workspacePage());
    return;
  }
  if (req.method === 'GET' && path === '/docs') {
    html(res, docsPage());
    return;
  }
  if (req.method === 'GET' && path === '/creator') {
    html(res, creatorPage());
    return;
  }

  if (req.method === 'GET' && path === '/api/health') {
    json(res, 200, { ok: true, name: 'schema-sentinel', last: Boolean(lastResult) });
    return;
  }

  if (req.method === 'GET' && path === '/api/detect') {
    const found = detectSchemaSource(cwd);
    if (!found) {
      json(res, 404, { error: 'Nothing detected in working directory (schema files / .env).' });
      return;
    }
    const o = found.opts;
    const raw =
      o.prisma || o.sqlite || o.drizzle || o.laravel || o.typeorm || o.mongoDump ||
      o.postgres || o.mysql || o.mongo || '';
    const isUrl = /^(mysql2?|postgres(ql)?|mongodb(\+srv)?):\/\//i.test(String(raw));
    json(res, 200, {
      label: found.label,
      detail: found.detail,
      adapter: mapDetectAdapter(found.label),
      // File paths are safe to fill; URLs stay on the server (use source=detect on audit).
      target: isUrl ? redactSecret(String(raw)) : String(raw),
      useServerDetect: isUrl,
      db: found.opts.mongoDb || null,
    });
    return;
  }

  if (req.method === 'GET' && path === '/api/result') {
    if (!lastResult) {
      json(res, 404, { error: 'No audit yet. Run one from the Workspace.' });
      return;
    }
    json(res, 200, redactDeep(lastResult));
    return;
  }

  if (req.method === 'GET' && path === '/api/export.md') {
    if (!lastResult) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('No audit yet.');
      return;
    }
    const body = renderMarkdown(redactDeep(lastResult));
    res.writeHead(200, {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': 'attachment; filename="schema-sentinel-report.md"',
    });
    res.end(body);
    return;
  }

  if (req.method === 'GET' && path === '/api/export.sarif') {
    if (!lastResult) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('No audit yet.');
      return;
    }
    const body = renderSarif(redactDeep(lastResult));
    res.writeHead(200, {
      'Content-Type': 'application/sarif+json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="schema-sentinel.sarif"',
    });
    res.end(body);
    return;
  }

  if (req.method === 'GET' && path === '/api/export.plan.md') {
    if (!lastResult?.fixPlan || !lastResult.deployGate) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('No fix plan yet.');
      return;
    }
    const safe = redactDeep(lastResult);
    const body = renderFixPlanMarkdown(safe.fixPlan || [], safe.deployGate!);
    res.writeHead(200, {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': 'attachment; filename="schema-sentinel-fix-plan.md"',
    });
    res.end(body);
    return;
  }

  if (req.method === 'POST' && path === '/api/audit') {
    const body = await readJson(req);
    const { opts, auditOptions } = toOptions(body, cwd);
    const schema = await loadSchema(opts);
    lastResult = auditSchema(schema, auditOptions);
    json(res, 200, redactDeep(lastResult));
    return;
  }

  json(res, 404, { error: 'Not found' });
}

function mapDetectAdapter(label: string): string {
  if (label === 'mongo') return 'mongo';
  return label;
}

function toOptions(
  body: Record<string, unknown>,
  cwd: string,
): { opts: LoadOptions; auditOptions: Parameters<typeof auditSchema>[1] } {
  const source = String(body.source || '');
  const target = String(body.target || '').trim();
  const pack = (body.pack as RulePackId) || undefined;
  const schemasRaw = String(body.schemas || '').trim();
  const schemas = schemasRaw
    ? schemasRaw.split(',').map((s) => s.trim()).filter(Boolean)
    : undefined;

  const { config, configPath } = resolveConfig(cwd, {
    configPath: body.configPath ? String(body.configPath) : undefined,
    pack,
    postgresSchemas: schemas,
  });

  const useBaseline = Boolean(body.useBaseline);
  const updateBaseline = Boolean(body.updateBaseline);
  const baselinePath = useBaseline
    ? String(body.baselinePath || DEFAULT_BASELINE)
    : undefined;

  if (source === 'detect' || body.detect) {
    const found = detectSchemaSource(cwd);
    if (!found) throw new Error('Auto-detect found no schema source in the UI working directory.');
    return {
      opts: { ...found.opts, postgresSchemas: config.postgres?.schemas },
      auditOptions: {
        cwd,
        config,
        configPath,
        baselinePath: useBaseline ? baselinePath : undefined,
        updateBaseline,
      },
    };
  }

  if (!target) throw new Error('Target path or URL is required.');

  const absOrUrl = /^(mysql2?|postgres(ql)?|mongodb(\+srv)?):\/\//i.test(target)
    ? target
    : resolve(cwd, target);

  let opts: LoadOptions;
  switch (source) {
    case 'sqlite':
      opts = { sqlite: absOrUrl };
      break;
    case 'mysql':
      opts = { mysql: target };
      break;
    case 'postgres':
      opts = { postgres: target, postgresSchemas: config.postgres?.schemas };
      break;
    case 'prisma':
      opts = { prisma: absOrUrl };
      break;
    case 'mongo':
      opts = { mongo: target, mongoDb: body.db ? String(body.db) : undefined };
      break;
    case 'mongoDump':
      opts = { mongoDump: absOrUrl };
      break;
    case 'drizzle':
      opts = { drizzle: absOrUrl };
      break;
    case 'laravel':
      opts = { laravel: absOrUrl };
      break;
    case 'typeorm':
      opts = { typeorm: absOrUrl };
      break;
    default:
      throw new Error(`Unknown source: ${source}`);
  }

  return {
    opts,
    auditOptions: {
      cwd,
      config,
      configPath,
      baselinePath: useBaseline ? baselinePath : undefined,
      updateBaseline,
    },
  };
}

function html(res: ServerResponse, body: string): void {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

function json(res: ServerResponse, status: number, data: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolvePromise, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
    req.on('end', () => {
      try {
        resolvePromise(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as Record<string, unknown>);
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}
