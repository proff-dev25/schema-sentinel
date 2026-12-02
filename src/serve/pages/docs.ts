import { renderShell } from '../chrome.js';

export function docsPage(): string {
  const body = `
<article class="page-doc docs">
  <header class="page-hero">
    <p class="eyebrow">Guide</p>
    <h1>Schema<em>Sentinel</em> — what it is and what to do</h1>
    <p class="lede">
      SchemaSentinel is an open-source <strong>pre-production database design auditor</strong> with
      <strong>CLI ↔ Workspace UI parity</strong>. Point it at MySQL, SQLite, PostgreSQL, Prisma, Drizzle,
      Laravel, TypeORM, or MongoDB — get a scored report, deploy gate, ordered fix plan, packs, baselines,
      auto-detect, multi-schema Postgres, SARIF, and CI.
    </p>
    <nav class="docs-toc" aria-label="On this page">
      <a href="#why">Why</a>
      <a href="#open">Open</a>
      <a href="#menu">Menu</a>
      <a href="#steps">Steps</a>
      <a href="#sources">Sources</a>
      <a href="#config">Config</a>
      <a href="#packs">Packs</a>
      <a href="#baseline">Baseline</a>
      <a href="#detect">Detect</a>
      <a href="#sarif">SARIF / CI</a>
      <a href="#rules">Rules</a>
      <a href="#gate">Gate</a>
    </nav>
  </header>

  <section class="creator-section" id="why">
    <h2>Why this project exists</h2>
    <ul class="doc-list">
      <li>
        <strong>Is this database structure safe for production?</strong> —
        SchemaSentinel answers that before you ship.
      </li>
      <li>
        Missing PKs, FKs without indexes, orphan relations, soft-delete full scans, polymorphic pairs,
        circular FKs, and Mongo unbounded arrays show up as latency after deploy — not in feature QA.
      </li>
      <li>
        <strong>Goal:</strong> Point the same tool at any supported source → scored report, deploy gate,
        ordered fix plan — terminal or Workspace UI. Credentials are redacted in UI JSON/exports.
      </li>
    </ul>
  </section>

  <section class="creator-section" id="open">
    <h2>Where to open the app</h2>
    <div class="body-text">
      <p>
        While developing, use the Workspace UI here:
        <a href="http://127.0.0.1:8787/">http://127.0.0.1:8787/</a>
      </p>
      <p>
        Start with <code>npm run ui</code> (or <code>node dist/cli.js ui</code>) from the
        <code>schema-sentinel</code> repo. Docs live at <code>/docs</code>; creator at <code>/creator</code>.
      </p>
    </div>
  </section>

  <section class="creator-section" id="menu">
    <h2>Menu explained</h2>
    <div class="docs-table-wrap">
      <table>
        <thead>
          <tr>
            <th>Menu</th>
            <th>What it does</th>
            <th>What you enter</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Workspace</td>
            <td>Run audits with the same options as the CLI</td>
            <td>Adapter, target path/URL, pack, baseline, Postgres schemas</td>
          </tr>
          <tr>
            <td>Docs</td>
            <td>This guide</td>
            <td>Read only</td>
          </tr>
          <tr>
            <td>Creator</td>
            <td>About the open-source author (footer → About creator)</td>
            <td>Links &amp; contact</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>

  <section class="creator-section" id="steps">
    <h2>What to do — step by step</h2>

    <div class="creator-card doc-step" id="start">
      <div class="doc-step-n">1</div>
      <div class="creator-section">
        <h3>Install &amp; verify</h3>
        <pre><code>cd schema-sentinel
npm install && npm run build && npm run fixtures:sqlite
npm test
npm run ui
# → http://127.0.0.1:8787/</code></pre>
        <p>Copy <code>schema-sentinel.example.json</code> → <code>schema-sentinel.json</code> in your app to set pack / ignore / severity / postgres schemas.</p>
      </div>
    </div>

    <div class="creator-card doc-step" id="ui">
      <div class="doc-step-n">2</div>
      <div class="creator-section">
        <h3>Workspace UI (CLI parity)</h3>
        <ul class="doc-list">
          <li><strong>Adapters</strong> — Prisma, Drizzle, Laravel, TypeORM, SQLite, MySQL, Postgres, Mongo, dump</li>
          <li><strong>Target</strong> — file path or connection URL (Neon/Supabase/Atlas/etc.)</li>
          <li><strong>Postgres schemas</strong> — optional; blank = current schema (usually <code>public</code>); e.g. <code>public,app</code></li>
          <li><strong>Rule pack</strong> — how strict scoring is (see <a href="#packs">Packs</a>). New users: leave <strong>Default</strong>, or <strong>Prisma app</strong> for Prisma/Neon.</li>
          <li><strong>Baseline checkboxes</strong> — optional (see <a href="#baseline">Baseline</a>). Leave <strong>both unchecked</strong> unless you want to hide known debt.</li>
          <li><strong>Auto-detect</strong> — finds schema files or <code>DATABASE_URL</code> in the UI cwd (passwords never shown)</li>
          <li><strong>Run audit</strong> → deploy gate, score, findings, fix plan, inventory</li>
          <li><strong>Export MD / SARIF</strong> · Copy JSON (redacted) · session diff vs previous run</li>
          <li><strong>Creator</strong> — footer → About creator only (not navbar)</li>
        </ul>
      </div>
    </div>

    <div class="creator-card doc-step" id="cli">
      <div class="doc-step-n">3</div>
      <div class="creator-section">
        <h3>CLI</h3>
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
    </div>
  </section>

  <section class="creator-section" id="sources">
    <h2>Supported sources (projects with these DBs / ORMs)</h2>
    <div class="docs-table-wrap">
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
    </div>
    <h3>Hosted providers</h3>
    <ul class="doc-list">
      <li><strong>Neon / Supabase / Railway Postgres</strong> — paste dashboard URL (<code>postgres://</code> or <code>postgresql://</code>, <code>?sslmode=require</code>). Pooler OK. Use <strong>schemas</strong> for multi-schema (e.g. <code>public,app</code>).</li>
      <li><strong>PlanetScale / Railway / Aiven MySQL</strong> — <code>mysql://…/dbname</code> (TLS auto for common hosts).</li>
      <li><strong>MongoDB Atlas</strong> — <code>mongodb+srv://…/dbname</code>.</li>
    </ul>
    <p><strong>Works for:</strong> any project using the databases / ORMs above (Laravel+MySQL/Postgres/SQLite, MERN+Mongo, Prisma/Drizzle/TypeORM apps). <strong>Not for:</strong> DynamoDB, Cassandra, Firestore, Redis-as-DB, SQL Server (yet).</p>
  </section>

  <section class="creator-section" id="config">
    <h2>Config — <code>schema-sentinel.json</code></h2>
    <p>Place next to your app (or pass <code>--config</code>). See <code>schema-sentinel.example.json</code>.</p>
    <ul class="doc-list">
      <li><code>pack</code> — rule pack id</li>
      <li><code>ignore.rules</code> / <code>ignore.findings</code> / <code>ignore.tables</code></li>
      <li><code>severity</code> — map rule id → <code>critical|high|medium|low|info</code></li>
      <li><code>postgres.schemas</code> — default schemas list</li>
      <li><code>baseline.path</code> — default baseline file</li>
    </ul>
  </section>

  <section class="creator-section" id="packs">
    <h2>Rule packs — why?</h2>
    <p>The same rules hit different stacks differently. A Prisma app with <code>String @id @default(cuid())</code> looks like a “risky TEXT PK” under a strict SQL lens, but it’s normal for Prisma. Packs tune severity / which rules matter so the score matches your project type.</p>
    <div class="docs-table-wrap">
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

  <section class="creator-section" id="baseline">
    <h2>Baseline checkboxes — why two?</h2>
    <p>Optional. Beginners can leave both <strong>unchecked</strong> and just read findings.</p>
    <ul class="doc-list">
      <li><strong>Hide findings already saved in baseline</strong> — read the allowlist file and don’t show those known issues (so only <em>new</em> debt fails the gate).</li>
      <li><strong>Save this run’s findings into the baseline file</strong> — write today’s findings into <code>.schema-sentinel-baseline.json</code> so you can hide them next time.</li>
    </ul>
    <p>Typical flow: fix what you can → check <strong>Save…</strong> once to remember the rest → later check <strong>Hide…</strong> on CI/UI so only regressions appear. CLI: <code>--baseline</code> · <code>--update-baseline</code>.</p>
  </section>

  <section class="creator-section" id="detect">
    <h2>Auto-detect</h2>
    <p>Looks for (in order): <code>prisma/schema.prisma</code>, Drizzle schema paths, TypeORM entities dir, Laravel <code>database/migrations</code>, common SQLite files, then <code>DATABASE_URL</code> / <code>DIRECT_URL</code> / <code>MONGO_URL</code> from <code>.env</code>.</p>
    <p>UI <strong>Auto-detect</strong> never displays raw passwords — env URLs are audited server-side.</p>
  </section>

  <section class="creator-section" id="sarif">
    <h2>SARIF &amp; GitHub Action</h2>
    <pre><code>node dist/cli.js audit --detect --format sarif --out schema-sentinel.sarif --fail

# Composite action (from this repo)
# uses: ./schema-sentinel/action
# with:
#   source: prisma
#   target: prisma/schema.prisma
#   pack: prisma-app
#   fail: true</code></pre>
    <p>Upload the SARIF artifact to GitHub Code Scanning. Prefer secrets for live <code>DATABASE_URL</code>.</p>
  </section>

  <section class="creator-section" id="rules">
    <h2>Rule catalog</h2>
    <div class="docs-table-wrap">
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

  <section class="creator-section" id="gate">
    <h2>Deploy gate &amp; score</h2>
    <ul class="doc-list">
      <li><strong>BLOCK</strong> — critical/high findings, or score &lt; 50</li>
      <li><strong>CAUTION</strong> — medium debt or score &lt; 80</li>
      <li><strong>CLEAR</strong> — no critical/high blockers</li>
    </ul>
    <p>CLI <code>--fail</code> exits <code>1</code> when thresholds trip (defaults: max critical/high 0, min score 65).</p>
  </section>

  <div class="btn-row">
    <a class="btn btn-primary" href="/">Run an audit</a>
    <a class="btn btn-ghost" href="/creator">About creator</a>
  </div>
</article>`;

  return renderShell('docs', 'Docs — SchemaSentinel', body);
}
