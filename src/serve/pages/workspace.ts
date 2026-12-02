import { renderShell } from '../chrome.js';

export function workspacePage(): string {
  const body = `
<style>
.grid{display:grid;grid-template-columns:minmax(280px,360px) 1fr;gap:1rem}
@media(max-width:860px){.grid{grid-template-columns:1fr}}
label.field{display:grid;gap:.35rem;margin-bottom:.85rem;font-size:.7rem;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
select,input[type=text],input[type=url]{width:100%;appearance:none;background:#0b0e13;color:var(--text);border:1px solid var(--line);border-radius:3px;padding:.55rem .65rem;font:inherit;font-size:.82rem}
.hint{color:var(--muted);font-size:.78rem;text-transform:none;letter-spacing:0;margin:-.3rem 0 .7rem;line-height:1.5}
.check{display:flex;align-items:center;gap:.45rem;margin:.35rem 0 .55rem;font-size:.8rem;color:var(--muted);text-transform:none;letter-spacing:0}
.check input{width:auto;accent-color:var(--brand)}
.stats{display:flex;flex-wrap:wrap;gap:.45rem;margin-bottom:1rem}
.stat{border:1px solid var(--line);border-radius:3px;padding:.5rem .75rem;min-width:5.5rem;background:rgba(0,0,0,.25)}
.stat .k{font-size:.65rem;color:var(--muted);text-transform:uppercase;letter-spacing:.05em}
.stat .v{font-size:1.05rem;font-weight:600;margin-top:.1rem;color:#fff}
.stat.crit .v{color:var(--crit)}.stat.high .v{color:var(--high)}.stat.ok .v{color:var(--ok)}
.gate{padding:.85rem 1rem;border:1px solid var(--line);border-radius:3px;margin-bottom:.9rem;font-size:.92rem;line-height:1.55}
.gate.BLOCK{border-color:color-mix(in oklab,var(--crit) 50%,var(--line));background:rgba(255,92,92,.08);color:#ffc9c9}
.gate.CAUTION{border-color:color-mix(in oklab,var(--high) 50%,var(--line));background:rgba(255,138,76,.08);color:#ffd0b0}
.gate.CLEAR{border-color:color-mix(in oklab,var(--ok) 45%,var(--line));background:rgba(74,222,128,.08);color:#b7f0c8}
.score-banner{padding:.8rem 1rem;border:1px solid var(--line);border-radius:3px;margin-bottom:.9rem;background:rgba(0,0,0,.22);font-size:.95rem;line-height:1.55;color:#e8edf4}
.score-banner strong{font-family:var(--font-d);color:var(--brand);font-size:1.1rem}
.finding{border:1px solid var(--line);border-left-width:3px;border-radius:3px;padding:.85rem .95rem;margin-bottom:.6rem;background:rgba(0,0,0,.18)}
.finding.critical{border-left-color:var(--crit)}.finding.high{border-left-color:var(--high)}
.finding.medium{border-left-color:var(--med)}.finding.low,.finding.info{border-left-color:var(--line)}
.finding header{display:flex;gap:.55rem;align-items:center;margin-bottom:.35rem;flex-wrap:wrap}
.finding h3{margin:0;font-size:.95rem;font-weight:600;color:#fff}
.sev{text-transform:uppercase;font-size:.65rem;letter-spacing:.06em;padding:.14rem .4rem;border:1px solid var(--line);border-radius:2px;color:var(--muted)}
.meta{color:var(--muted);font-size:.8rem;margin:0 0 .35rem}
.detail{color:#e2eaf2;font-size:.92rem;margin:0;line-height:1.6}
.hint-line{color:#b7f0c8;font-size:.85rem;margin:.4rem 0 0;line-height:1.5}
.snippet{margin:.55rem 0 0;padding:.55rem .65rem;border:1px solid var(--line);border-radius:2px;background:#0b0e13;color:#f0c34a;font-size:.78rem;overflow:auto;white-space:pre-wrap}
.empty{color:#c5d0dc;font-size:.95rem;line-height:1.7}
.empty code{color:var(--brand)}
.err{border:1px solid color-mix(in oklab,var(--crit) 45%,var(--line));background:rgba(255,92,92,.08);color:#ffb4b4;padding:.75rem .9rem;border-radius:3px;margin-bottom:.85rem;font-size:.88rem;line-height:1.5}
.filters{display:flex;flex-wrap:wrap;gap:.35rem;margin-bottom:.75rem}
.chip{border:1px solid var(--line);background:transparent;color:var(--muted);border-radius:2px;padding:.3rem .55rem;font:inherit;font-size:.72rem;cursor:pointer}
.chip.active{color:var(--brand);border-color:color-mix(in oklab,var(--brand) 45%,var(--line));background:rgba(240,163,90,.08)}
.section-label{font-family:var(--font-d);font-size:1.05rem;margin:1.2rem 0 .55rem;color:#fff}
table{width:100%;border-collapse:collapse;font-size:.82rem;margin-top:.35rem}
th,td{border:1px solid var(--line);padding:.5rem .6rem;text-align:left;vertical-align:top;color:#e2eaf2}
th{color:var(--muted);font-weight:500;background:rgba(0,0,0,.22)}
.step{border:1px solid var(--line);border-radius:3px;padding:.75rem .85rem;margin-bottom:.5rem;background:rgba(0,0,0,.16)}
.step .n{color:var(--brand);font-weight:600;margin-right:.35rem}
.diff{font-size:.88rem;color:#dce4ee;line-height:1.55}
.toast{position:fixed;bottom:1.25rem;right:1.25rem;background:var(--panel-2);border:1px solid var(--brand-2);color:#fff;padding:.55rem .85rem;border-radius:3px;font-size:.8rem;opacity:0;pointer-events:none;transition:opacity .2s}
.toast.show{opacity:1}
.subh{font-size:.72rem;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin:1rem 0 .5rem}
</style>

<header class="hero">
  <h1>Schema<em>Sentinel</em></h1>
  <p>Audit MySQL, SQLite, PostgreSQL, Prisma, MongoDB, Drizzle, Laravel migrations, and TypeORM — deploy gate, fix plan, baselines, packs, SARIF. Same engine as the CLI. Credentials are redacted in UI output.</p>
</header>

<div class="grid">
  <aside class="panel">
    <div class="panel-h"><h2>Source</h2></div>
    <div class="panel-b">
      <label class="field">Adapter
        <select id="source">
          <option value="prisma">Prisma schema</option>
          <option value="drizzle">Drizzle schema</option>
          <option value="laravel">Laravel migrations</option>
          <option value="typeorm">TypeORM entities</option>
          <option value="sqlite">SQLite file</option>
          <option value="mysql">MySQL URL</option>
          <option value="postgres">PostgreSQL URL</option>
          <option value="mongo">MongoDB URI</option>
          <option value="mongoDump">Mongo JSON dump</option>
        </select>
      </label>
      <p class="hint" id="source-hint">Path to schema.prisma — no live database required.</p>
      <label class="field">Target
        <input id="target" type="text" placeholder="./prisma/schema.prisma" autocomplete="off" />
      </label>
      <label class="field hidden" id="db-wrap">Mongo database name
        <input id="db" type="text" placeholder="optional if in URI" autocomplete="off" />
      </label>
      <label class="field hidden" id="schemas-wrap">Postgres schemas
        <input id="schemas" type="text" placeholder="public (or public,app)" autocomplete="off" />
      </label>

      <p class="subh">Policy (optional)</p>
      <label class="field">Rule pack — how strict the scoring is
        <select id="pack">
          <option value="default">Default — balanced for mixed SQL</option>
          <option value="strict">Strict — louder on timestamps / naming / PKs</option>
          <option value="prisma-app">Prisma app — softer on cuid/uuid TEXT PKs</option>
          <option value="mongo">Mongo — skip SQL FK noise; focus indexes/shape</option>
        </select>
      </label>
      <p class="hint">Leave on <strong>Default</strong> unless you know your stack. Prisma apps often use <strong>Prisma app</strong> so normal String @id UUIDs don’t tank the score.</p>
      <label class="check"><input type="checkbox" id="use-baseline" /> Hide findings already saved in baseline (don’t fail on known debt)</label>
      <label class="check"><input type="checkbox" id="update-baseline" /> Save this run’s findings into the baseline file</label>
      <p class="hint">Baselines are optional. Use them when you accept some findings for now and only want <em>new</em> issues to show. File: <code>.schema-sentinel-baseline.json</code>. Beginners can leave both unchecked.</p>

      <div class="btn-row">
        <button type="button" class="btn btn-primary" id="run">Run audit</button>
        <button type="button" class="btn btn-ghost" id="btn-detect">Auto-detect</button>
      </div>
      <div class="btn-row" style="margin-top:.45rem">
        <button type="button" class="btn btn-ghost" id="demo-prisma">Demo Prisma</button>
        <button type="button" class="btn btn-ghost" id="demo-sqlite">Demo SQLite</button>
        <button type="button" class="btn btn-ghost" id="demo-mongo">Demo Mongo dump</button>
      </div>
      <p class="hint" style="margin-top:.9rem" id="cli-hint">CLI twin: <code>node dist/cli.js audit --prisma ./prisma/schema.prisma</code></p>
      <p class="hint" id="detect-note" hidden></p>
    </div>
  </aside>

  <section class="panel">
    <div class="panel-h">
      <h2>Findings</h2>
      <div class="btn-row">
        <button type="button" class="btn btn-ghost" id="copy-json" disabled>Copy JSON</button>
        <button type="button" class="btn btn-ghost" id="copy-plan" disabled>Copy fix plan</button>
        <button type="button" class="btn btn-ghost" id="copy-findings" disabled>Copy findings</button>
        <a class="btn btn-ghost" id="dl-md" href="#" hidden>Export MD</a>
        <a class="btn btn-ghost" id="dl-sarif" href="#" hidden>Export SARIF</a>
      </div>
    </div>
    <div class="panel-b">
      <div id="error" class="err" hidden></div>
      <div id="empty" class="empty">
        Choose a database / schema source, or <strong>Auto-detect</strong> from this folder’s Prisma/Drizzle/Laravel/TypeORM/SQLite/<code>.env</code>.
        Results match the CLI — packs, baselines, multi-schema Postgres, and SARIF included. Passwords are redacted in UI JSON.
      </div>
      <div id="result" hidden>
        <div class="gate" id="gate"></div>
        <div class="score-banner" id="score"></div>
        <div class="stats" id="stats"></div>
        <div id="diff" class="diff" hidden></div>
        <div class="filters" id="filters"></div>
        <div id="findings"></div>
        <h3 class="section-label">Fix plan</h3>
        <div id="plan"></div>
        <h3 class="section-label">Inventory</h3>
        <div style="overflow:auto">
          <table>
            <thead><tr><th>Name</th><th>Cols/fields</th><th>Indexes</th><th>Relations</th></tr></thead>
            <tbody id="entities"></tbody>
          </table>
        </div>
      </div>
    </div>
  </section>
</div>
<div class="toast" id="toast">Copied</div>

<script>
(() => {
  const sourceEl = document.getElementById('source');
  const targetEl = document.getElementById('target');
  const dbEl = document.getElementById('db');
  const dbWrap = document.getElementById('db-wrap');
  const schemasEl = document.getElementById('schemas');
  const schemasWrap = document.getElementById('schemas-wrap');
  const packEl = document.getElementById('pack');
  const useBaselineEl = document.getElementById('use-baseline');
  const updateBaselineEl = document.getElementById('update-baseline');
  const hintEl = document.getElementById('source-hint');
  const detectNote = document.getElementById('detect-note');
  const runBtn = document.getElementById('run');
  const errorEl = document.getElementById('error');
  const emptyEl = document.getElementById('empty');
  const resultEl = document.getElementById('result');
  const findingsEl = document.getElementById('findings');
  const planEl = document.getElementById('plan');
  const entitiesEl = document.getElementById('entities');
  const scoreEl = document.getElementById('score');
  const statsEl = document.getElementById('stats');
  const gateEl = document.getElementById('gate');
  const diffEl = document.getElementById('diff');
  const filtersEl = document.getElementById('filters');
  const copyJson = document.getElementById('copy-json');
  const copyPlan = document.getElementById('copy-plan');
  const copyFindings = document.getElementById('copy-findings');
  const dlMd = document.getElementById('dl-md');
  const dlSarif = document.getElementById('dl-sarif');
  const toast = document.getElementById('toast');
  const cliHint = document.getElementById('cli-hint');

  let lastResult = null;
  let prevResult = null;
  let sevFilter = 'ALL';
  let useServerDetect = false;

  const HINTS = {
    prisma: 'Path to schema.prisma — no live database required.',
    drizzle: 'Path to Drizzle schema.ts (pgTable / mysqlTable / sqliteTable).',
    laravel: 'Path to database/migrations (or a single migration PHP file).',
    typeorm: 'Path to entities directory or a single entity .ts file.',
    sqlite: 'Path to a .db / .sqlite file (requires sqlite3 CLI on PATH).',
    mysql: 'Paste any MySQL URL (PlanetScale, Railway, Aiven, local…). Include /dbname.',
    postgres: 'Paste any Postgres URL (Neon, Supabase, Railway…). Optional schemas field for multi-schema.',
    mongo: 'MongoDB / Atlas URI. Database name in URI path or field below.',
    mongoDump: 'Offline dump JSON (indexes + sample docs). See fixtures/mongo/sample-dump.json.',
  };
  const PLACEHOLDERS = {
    prisma: './prisma/schema.prisma',
    drizzle: './src/db/schema.ts',
    laravel: './database/migrations',
    typeorm: './src/entities',
    sqlite: './database.sqlite',
    mysql: 'mysql://user:pass@host:3306/dbname',
    postgres: 'postgresql://user:pass@host/dbname?sslmode=require',
    mongo: 'mongodb+srv://user:pass@cluster/dbname',
    mongoDump: './dump.json',
  };
  const CLI = {
    prisma: 'node dist/cli.js audit --prisma ./prisma/schema.prisma --pack prisma-app',
    drizzle: 'node dist/cli.js audit --drizzle ./src/db/schema.ts',
    laravel: 'node dist/cli.js audit --laravel ./database/migrations',
    typeorm: 'node dist/cli.js audit --typeorm ./src/entities',
    sqlite: 'node dist/cli.js audit --sqlite ./database.sqlite',
    mysql: 'node dist/cli.js audit --mysql "$DATABASE_URL"',
    postgres: 'node dist/cli.js audit --postgres "$DATABASE_URL" --schemas public',
    mongo: 'node dist/cli.js audit --mongo "$MONGO_URL" --pack mongo',
    mongoDump: 'node dist/cli.js audit --mongo-dump ./dump.json --pack mongo',
  };

  function syncSource() {
    const s = sourceEl.value;
    hintEl.textContent = HINTS[s] || '';
    targetEl.placeholder = PLACEHOLDERS[s] || '';
    dbWrap.classList.toggle('hidden', s !== 'mongo');
    schemasWrap.classList.toggle('hidden', s !== 'postgres');
    if (cliHint) cliHint.innerHTML = 'CLI twin: <code>' + (CLI[s] || '') + '</code>';
    useServerDetect = false;
    detectNote.hidden = true;
  }
  sourceEl.addEventListener('change', syncSource);
  syncSource();

  document.getElementById('demo-prisma').onclick = () => {
    sourceEl.value = 'prisma'; packEl.value = 'prisma-app'; syncSource();
    targetEl.value = 'fixtures/prisma/schema.prisma'; runAudit();
  };
  document.getElementById('demo-sqlite').onclick = () => {
    sourceEl.value = 'sqlite'; syncSource();
    targetEl.value = 'fixtures/sqlite/bad.db'; runAudit();
  };
  document.getElementById('demo-mongo').onclick = () => {
    sourceEl.value = 'mongoDump'; packEl.value = 'mongo'; syncSource();
    targetEl.value = 'fixtures/mongo/sample-dump.json'; runAudit();
  };

  document.getElementById('btn-detect').onclick = async () => {
    errorEl.hidden = true;
    try {
      const res = await fetch('/api/detect');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || res.statusText);
      sourceEl.value = data.adapter;
      syncSource();
      targetEl.value = data.target || '';
      if (data.db) dbEl.value = data.db;
      useServerDetect = Boolean(data.useServerDetect);
      detectNote.hidden = false;
      detectNote.textContent = data.detail + (useServerDetect
        ? ' — URL stays on the server (password not shown). Run audit to use it.'
        : ' — filled from project files.');
      if (data.adapter === 'prisma') packEl.value = 'prisma-app';
      if (data.adapter === 'mongo' || data.adapter === 'mongoDump') packEl.value = 'mongo';
    } catch (e) {
      errorEl.hidden = false;
      errorEl.textContent = e.message || String(e);
    }
  };

  runBtn.addEventListener('click', () => runAudit());
  copyJson.addEventListener('click', () => copy(JSON.stringify(lastResult, null, 2)));
  copyPlan.addEventListener('click', () => copy(planText(lastResult)));
  copyFindings.addEventListener('click', () => copy(findingsText(lastResult)));

  async function runAudit() {
    errorEl.hidden = true;
    runBtn.disabled = true;
    runBtn.textContent = 'Auditing…';
    const body = useServerDetect
      ? {
          source: 'detect',
          detect: true,
          pack: packEl.value,
          schemas: schemasEl.value.trim() || undefined,
          useBaseline: useBaselineEl.checked,
          updateBaseline: updateBaselineEl.checked,
        }
      : {
          source: sourceEl.value,
          target: targetEl.value.trim(),
          db: dbEl.value.trim() || undefined,
          pack: packEl.value,
          schemas: schemasEl.value.trim() || undefined,
          useBaseline: useBaselineEl.checked,
          updateBaseline: updateBaselineEl.checked,
        };
    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || res.statusText);
      if (lastResult) prevResult = lastResult;
      lastResult = data;
      render(data);
    } catch (e) {
      emptyEl.hidden = false;
      resultEl.hidden = true;
      setCopyEnabled(false);
      errorEl.hidden = false;
      errorEl.textContent = e.message || String(e);
    } finally {
      runBtn.disabled = false;
      runBtn.textContent = 'Run audit';
    }
  }

  function setCopyEnabled(on) {
    copyJson.disabled = !on;
    copyPlan.disabled = !on;
    copyFindings.disabled = !on;
    dlMd.hidden = !on;
    dlSarif.hidden = !on;
  }

  function render(data) {
    emptyEl.hidden = true;
    resultEl.hidden = false;
    setCopyEnabled(true);
    dlMd.href = '/api/export.md';
    dlSarif.href = '/api/export.sarif';

    const gate = data.deployGate || {};
    gateEl.className = 'gate ' + (gate.status || '');
    gateEl.innerHTML = '<strong>Deploy gate: ' + esc(gate.status || '—') + '</strong> — ' + esc(gate.summary || '');

    const score = data.score || {};
    const baseN = (data.baselined || []).length;
    scoreEl.innerHTML = '<strong>Score ' + esc(score.grade) + '</strong> · ' + esc(score.points) + '/100 — ' + esc(score.label) +
      ' <span class="meta">· ' + esc(data.schema?.source) + ' · ' + esc(data.schema?.label) +
      ' · pack ' + esc(data.pack || 'default') +
      (baseN ? ' · baselined ' + baseN : '') + '</span>';

    const c = data.counts || {};
    statsEl.innerHTML = [
      ['Critical', c.critical, 'crit'],
      ['High', c.high, 'high'],
      ['Medium', c.medium, ''],
      ['Low', c.low, ''],
      ['Entities', (data.inventory || data.schema?.tables || []).length, 'ok'],
    ].map(([k,v,cls]) => '<div class="stat ' + cls + '"><div class="k">' + k + '</div><div class="v">' + v + '</div></div>').join('');

    if (prevResult) {
      const dQ = (data.findings?.length || 0) - (prevResult.findings?.length || 0);
      const dS = (data.score?.points || 0) - (prevResult.score?.points || 0);
      diffEl.hidden = false;
      diffEl.innerHTML = '<strong>vs previous run:</strong> findings ' + signed(dQ) + ' · score points ' + signed(dS) +
        ' · was ' + esc(prevResult.score?.grade) + ' (' + esc(prevResult.score?.points) + ')' +
        (data.baselinePath ? ' · baseline <code>' + esc(data.baselinePath) + '</code>' : '');
    } else {
      diffEl.hidden = true;
    }

    const sevs = ['ALL', 'critical', 'high', 'medium', 'low', 'info'];
    filtersEl.innerHTML = sevs.map((s) =>
      '<button type="button" class="chip' + (sevFilter === s ? ' active' : '') + '" data-sev="' + s + '">' + s + '</button>'
    ).join('');
    filtersEl.querySelectorAll('.chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        sevFilter = btn.dataset.sev;
        renderFindings(data);
        filtersEl.querySelectorAll('.chip').forEach((b) => b.classList.toggle('active', b.dataset.sev === sevFilter));
      });
    });

    renderFindings(data);
    renderPlan(data);
    const inv = data.inventory || (data.schema?.tables || []).map((t) => ({
      name: t.name, columns: t.columns.length, indexes: t.indexes.length, relations: t.foreignKeys.length,
    }));
    entitiesEl.innerHTML = inv.map((t) =>
      '<tr><td><code>' + esc(t.name) + '</code></td><td>' + t.columns + '</td><td>' + t.indexes + '</td><td>' + t.relations + '</td></tr>'
    ).join('') || '<tr><td colspan="4">None</td></tr>';
  }

  function renderFindings(data) {
    const list = (data.findings || []).filter((f) => sevFilter === 'ALL' || f.severity === sevFilter);
    if (!list.length) {
      findingsEl.innerHTML = '<p class="empty">No findings for this filter.' +
        ((data.baselined || []).length ? ' (' + data.baselined.length + ' hidden by baseline.)' : '') + '</p>';
      return;
    }
    findingsEl.innerHTML = list.map((f, i) =>
      '<article class="finding ' + esc(f.severity) + '">' +
      '<header><span class="sev">' + esc(f.severity) + '</span><h3>' + esc(f.title) + '</h3>' +
      '<button type="button" class="btn btn-ghost copy-one" data-i="' + i + '">Copy</button></header>' +
      (f.table ? '<p class="meta"><code>' + esc(f.table) + '</code>' + (f.column ? ' · <code>' + esc(f.column) + '</code>' : '') +
        ' · <code>' + esc(f.rule) + '</code></p>' : '<p class="meta"><code>' + esc(f.rule) + '</code></p>') +
      '<p class="detail">' + esc(f.detail) + '</p>' +
      (f.hint ? '<p class="hint-line">' + esc(f.hint) + '</p>' : '') +
      (f.fixSnippet ? '<pre class="snippet">' + esc(f.fixSnippet) + '</pre><button type="button" class="btn btn-ghost copy-snip" data-i="' + i + '" style="margin-top:.4rem">Copy snippet</button>' : '') +
      '</article>'
    ).join('');

    const visible = list;
    findingsEl.querySelectorAll('.copy-one').forEach((btn) => {
      btn.addEventListener('click', () => {
        const f = visible[Number(btn.dataset.i)];
        copy([f.severity.toUpperCase(), f.title, f.table, f.detail, f.hint, f.fixSnippet].filter(Boolean).join('\\n'));
      });
    });
    findingsEl.querySelectorAll('.copy-snip').forEach((btn) => {
      btn.addEventListener('click', () => copy(visible[Number(btn.dataset.i)].fixSnippet || ''));
    });
  }

  function renderPlan(data) {
    const steps = data.fixPlan || [];
    if (!steps.length) {
      planEl.innerHTML = '<p class="empty">No remediation steps.</p>';
      return;
    }
    planEl.innerHTML = steps.slice(0, 40).map((s) =>
      '<div class="step"><span class="n">' + s.order + '.</span><strong>[' + esc(s.severity) + ']</strong> ' + esc(s.title) +
      (s.table ? ' · <code>' + esc(s.table) + '</code>' : '') +
      '<p class="detail" style="margin-top:.35rem">' + esc(s.action) + '</p>' +
      (s.snippet ? '<pre class="snippet">' + esc(s.snippet) + '</pre>' : '') +
      '</div>'
    ).join('');
  }

  function planText(data) {
    if (!data) return '';
    const g = data.deployGate || {};
    const lines = ['Deploy gate: ' + (g.status || '') + ' — ' + (g.summary || ''), ''];
    for (const s of data.fixPlan || []) {
      lines.push(s.order + '. [' + s.severity + '] ' + s.title + (s.table ? ' (' + s.table + ')' : ''));
      lines.push('   ' + s.action);
      if (s.snippet) lines.push('   ' + s.snippet);
    }
    return lines.join('\\n');
  }

  function findingsText(data) {
    return (data?.findings || []).map((f) =>
      '[' + f.severity + '] ' + f.title + (f.table ? ' · ' + f.table : '') + '\\n' + f.detail + (f.hint ? '\\n→ ' + f.hint : '')
    ).join('\\n\\n');
  }

  function signed(n) { return (n > 0 ? '+' : '') + n; }
  function esc(s) {
    return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function copy(text) {
    navigator.clipboard.writeText(text).then(() => {
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 1200);
    });
  }
})();
</script>`;

  return renderShell('workspace', 'Workspace — SchemaSentinel', body);
}
