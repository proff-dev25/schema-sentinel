import { renderShell } from '../chrome.js';

export function docsPage(): string {
  const body = `
<header class="hero">
  <h1>Schema<em>Sentinel</em> docs</h1>
  <p>CLI + Workspace UI in parity — every database your stack uses, plus packs, baselines, auto-detect, multi-schema Postgres, SARIF, and CI.</p>
  <nav class="docs-toc" aria-label="On this page">
    <a href="#why">Why</a>
    <a href="#sources">Sources</a>
    <a href="#start">Start</a>
    <a href="#ui">UI</a>
    <a href="#cli">CLI</a>
    <a href="#config">Config</a>
    <a href="#packs">Packs</a>
    <a href="#baseline">Baseline</a>
    <a href="#detect">Detect</a>
    <a href="#sarif">SARIF / CI</a>
    <a href="#rules">Rules</a>
    <a href="#gate">Gate</a>
  </nav>
</header>

<article class="docs">
<section class="panel" id="why">
  <div class="panel-h"><h2>1. Why this project?</h2></div>
  <div class="panel-b docs">
    <p><strong>SchemaSentinel</strong> answers one question before you ship: <em>is this database structure safe for production?</em></p>
    <p>Missing PKs, FKs without indexes, orphan relations, soft-delete full scans, polymorphic pairs, circular FKs, and Mongo unbounded arrays show up as latency after deploy — not in feature QA.</p>
    <div class="docs-callout"><strong>Goal:</strong> Point the same tool at any supported source → scored report, deploy gate, ordered fix plan — terminal or Workspace UI. Credentials are redacted in UI JSON/exports.</div>
  </div>
</section>

<section class="panel" id="sources">
  <div class="panel-h"><h2>2. Supported sources (projects with these DBs / ORMs)</h2></div>
  <div class="panel-b docs">
    <table>
      <thead><tr><th>Source</th><th>How</th><th>UI</th><th>CLI</th></tr></thead>
      <tbody>
        <tr><td><strong>SQLite</strong></td><td>Live <code>.db</code> via <code>sqlite3</code></td><td>SQLite file</td><td><code>--sqlite</code></td></tr>
        <tr><td><strong>MySQL / MariaDB</strong></td><td><code>INFORMATION_SCHEMA</code></td><td>MySQL URL</td><td><code>--mysql</code></td></tr>
        <tr><td><strong>PostgreSQL</strong></td><td>Catalog + multi-schema</td><td>Postgres URL + schemas</td><td><code>--postgres --schemas</code></td></tr>
        <tr><td><strong>Prisma</strong></td><td><code>schema.prisma</code> (offline)</td><td>Prisma schema</td><td><code>--prisma</code></td></tr>
        <tr><td><strong>Drizzle</strong></td><td>Static <code>pgTable</code> / <code>mysqlTable</code> / <code>sqliteTable</code></td><td>Drizzle schema</td><td><code>--drizzle</code></td></tr>
        <tr><td><strong>Laravel</strong></td><td>Migration PHP <code>Schema::create</code></td><td>Laravel migrations</td><td><code>--laravel</code></td></tr>
        <tr><td><strong>TypeORM</strong></td><td><code>@Entity</code> classes</td><td>TypeORM entities</td><td><code>--typeorm</code></td></tr>
        <tr><td><strong>MongoDB live</strong></td><td>Indexes + sample docs</td><td>Mongo URI</td><td><code>--mongo --db</code></td></tr>
        <tr><td><strong>Mongo dump</strong></td><td>Offline JSON</td><td>Mongo JSON dump</td><td><code>--mongo-dump</code></td></tr>
      </tbody>
    </table>
    <h3>Hosted providers</h3>
    <ul>
      <li><strong>Neon / Supabase / Railway Postgres</strong> — paste dashboard URL (<code>postgres://</code> or <code>postgresql://</code>, <code>?sslmode=require</code>). Pooler OK. Use <strong>schemas</strong> for multi-schema (e.g. <code>public,app</code>).</li>
      <li><strong>PlanetScale / Railway / Aiven MySQL</strong> — <code>mysql://…/dbname</code> (TLS auto for common hosts).</li>
      <li><strong>MongoDB Atlas</strong> — <code>mongodb+srv://…/dbname</code>.</li>
    </ul>
    <p><strong>Works for:</strong> any project using the databases / ORMs above (Laravel+MySQL/Postgres/SQLite, MERN+Mongo, Prisma/Drizzle/TypeORM apps). <strong>Not for:</strong> DynamoDB, Cassandra, Firestore, Redis-as-DB, SQL Server (yet).</p>
  </div>
</section>

<section class="panel" id="start">
  <div class="panel-h"><h2>3. Start here</h2></div>
  <div class="panel-b docs">
    <pre><code>cd schema-sentinel
npm install && npm run build && npm run fixtures:sqlite
npm test
npm run ui
# → http://127.0.0.1:8787/</code></pre>
    <p>Copy <code>schema-sentinel.example.json</code> → <code>schema-sentinel.json</code> in your app to set pack / ignore / severity / postgres schemas.</p>
  </div>
</section>

<section class="panel" id="ui">
  <div class="panel-h"><h2>4. Workspace UI (CLI parity)</h2></div>
  <div class="panel-b docs">
    <ul>
      <li><strong>Adapters</strong> — Prisma, Drizzle, Laravel, TypeORM, SQLite, MySQL, Postgres, Mongo, dump</li>
      <li><strong>Target</strong> — file path or connection URL (Neon/Supabase/Atlas/etc.)</li>
      <li><strong>Postgres schemas</strong> — optional; blank = current schema (usually <code>public</code>); e.g. <code>public,app</code></li>
      <li><strong>Rule pack</strong> — how strict scoring is (see <a href="#packs">§7</a>). New users: leave <strong>Default</strong>, or <strong>Prisma app</strong> for Prisma/Neon.</li>
      <li><strong>Baseline checkboxes</strong> — optional (see <a href="#baseline">§8</a>). Leave <strong>both unchecked</strong> unless you want to hide known debt.</li>
      <li><strong>Auto-detect</strong> — finds schema files or <code>DATABASE_URL</code> in the UI cwd (passwords never shown)</li>
      <li><strong>Run audit</strong> → deploy gate, score, findings, fix plan, inventory</li>
      <li><strong>Export MD / SARIF</strong> · Copy JSON (redacted) · session diff vs previous run</li>
      <li><strong>Creator</strong> — footer → About creator only (not navbar)</li>
    </ul>
  </div>
</section>

<section class="panel" id="cli">
  <div class="panel-h"><h2>5. CLI</h2></div>
  <div class="panel-b docs">
    <pre><code># Auto-detect project
node dist/cli.js detect
node dist/cli.js audit --detect --pack prisma-app

# Explicit sources
node dist/cli.js audit --prisma ./prisma/schema.prisma --pack prisma-app
node dist/cli.js audit --drizzle ./src/db/schema.ts
node dist/cli.js audit --laravel ./database/migrations
node dist/cli.js audit --typeorm ./src/entities
node dist/cli.js audit --postgres "$DATABASE_URL" --schemas public,app
node dist/cli.js audit --mysql "$DATABASE_URL"
node dist/cli.js audit --mongo "$MONGO_URL" --pack mongo

# Baseline + SARIF + fail gate
node dist/cli.js audit --prisma ./schema.prisma --baseline --update-baseline
node dist/cli.js audit --detect --format sarif --out report.sarif --fail

node dist/cli.js plan --detect
node dist/cli.js ui</code></pre>
  </div>
</section>

<section class="panel" id="config">
  <div class="panel-h"><h2>6. Config — <code>schema-sentinel.json</code></h2></div>
  <div class="panel-b docs">
    <p>Place next to your app (or pass <code>--config</code>). See <code>schema-sentinel.example.json</code>.</p>
    <ul>
      <li><code>pack</code> — rule pack id</li>
      <li><code>ignore.rules</code> / <code>ignore.findings</code> / <code>ignore.tables</code></li>
      <li><code>severity</code> — map rule id → <code>critical|high|medium|low|info</code></li>
      <li><code>postgres.schemas</code> — default schemas list</li>
      <li><code>baseline.path</code> — default baseline file</li>
    </ul>
  </div>
</section>

<section class="panel" id="packs">
  <div class="panel-h"><h2>7. Rule packs — why?</h2></div>
  <div class="panel-b docs">
    <p>The same rules hit different stacks differently. A Prisma app with <code>String @id @default(cuid())</code> looks like a “risky TEXT PK” under a strict SQL lens, but it’s normal for Prisma. Packs tune severity / which rules matter so the score matches your project type.</p>
    <table>
      <thead><tr><th>Pack</th><th>When to use</th></tr></thead>
      <tbody>
        <tr><td><code>default</code></td><td>Not sure? Start here (balanced SQL).</td></tr>
        <tr><td><code>strict</code></td><td>You want maximum noise before a big launch.</td></tr>
        <tr><td><code>prisma-app</code></td><td>Prisma / Neon apps with cuid/uuid string IDs.</td></tr>
        <tr><td><code>mongo</code></td><td>MongoDB — ignore SQL FK rules; focus indexes &amp; shape.</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="panel" id="baseline">
  <div class="panel-h"><h2>8. Baseline checkboxes — why two?</h2></div>
  <div class="panel-b docs">
    <p>Optional. Beginners can leave both <strong>unchecked</strong> and just read findings.</p>
    <ul>
      <li><strong>Hide findings already saved in baseline</strong> — read the allowlist file and don’t show those known issues (so only <em>new</em> debt fails the gate).</li>
      <li><strong>Save this run’s findings into the baseline file</strong> — write today’s findings into <code>.schema-sentinel-baseline.json</code> so you can hide them next time.</li>
    </ul>
    <p>Typical flow: fix what you can → check <strong>Save…</strong> once to remember the rest → later check <strong>Hide…</strong> on CI/UI so only regressions appear. CLI: <code>--baseline</code> · <code>--update-baseline</code>.</p>
  </div>
</section>

<section class="panel" id="detect">
  <div class="panel-h"><h2>9. Auto-detect</h2></div>
  <div class="panel-b docs">
    <p>Looks for (in order): <code>prisma/schema.prisma</code>, Drizzle schema paths, TypeORM entities dir, Laravel <code>database/migrations</code>, common SQLite files, then <code>DATABASE_URL</code> / <code>DIRECT_URL</code> / <code>MONGO_URL</code> from <code>.env</code>.</p>
    <p>UI <strong>Auto-detect</strong> never displays raw passwords — env URLs are audited server-side.</p>
  </div>
</section>

<section class="panel" id="sarif">
  <div class="panel-h"><h2>10. SARIF &amp; GitHub Action</h2></div>
  <div class="panel-b docs">
    <pre><code>node dist/cli.js audit --detect --format sarif --out schema-sentinel.sarif --fail

# Composite action (from this repo)
# uses: ./schema-sentinel/action
# with:
#   source: prisma
#   target: prisma/schema.prisma
#   pack: prisma-app
#   fail: true</code></pre>
    <p>Upload the SARIF artifact to GitHub Code Scanning. Prefer secrets for live <code>DATABASE_URL</code>.</p>
  </div>
</section>

<section class="panel" id="rules">
  <div class="panel-h"><h2>11. Rule catalog</h2></div>
  <div class="panel-b docs">
    <table>
      <thead><tr><th>Rule id</th><th>Typical severity</th></tr></thead>
      <tbody>
        <tr><td>missing-primary-key / orphan-relations</td><td>critical</td></tr>
        <tr><td>fk-without-index / circular-fk / polymorphic-columns / soft-delete-index</td><td>high</td></tr>
        <tr><td>mongo-array-heavy</td><td>high / medium</td></tr>
        <tr><td>wide-entities / naming-consistency / risky-primary-key</td><td>medium / low</td></tr>
        <tr><td>missing-timestamps / duplicate-indexes / prisma-relation-index</td><td>low / info</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="panel" id="gate">
  <div class="panel-h"><h2>12. Deploy gate &amp; score</h2></div>
  <div class="panel-b docs">
    <ul>
      <li><strong>BLOCK</strong> — critical/high findings, or score &lt; 50</li>
      <li><strong>CAUTION</strong> — medium debt or score &lt; 80</li>
      <li><strong>CLEAR</strong> — no critical/high blockers</li>
    </ul>
    <p>CLI <code>--fail</code> exits <code>1</code> when thresholds trip (defaults: max critical/high 0, min score 65).</p>
  </div>
</section>
</article>`;

  return renderShell('docs', 'Docs — SchemaSentinel', body);
}
