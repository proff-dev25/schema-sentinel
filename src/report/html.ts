import type { AuditResult } from '../ir/types.js';

export function renderHtml(result: AuditResult): string {
  const findings = result.findings
    .map(
      (f) => `
    <article class="finding sev-${f.severity}">
      <header><span class="sev">${escape(f.severity)}</span><h3>${escape(f.title)}</h3></header>
      ${f.table ? `<p class="meta"><code>${escape(f.table)}</code>${f.column ? ` · <code>${escape(f.column)}</code>` : ''}</p>` : ''}
      <p>${escape(f.detail)}</p>
      ${f.hint ? `<p class="hint">${escape(f.hint)}</p>` : ''}
    </article>`,
    )
    .join('\n');

  const entities = result.schema.tables
    .map(
      (t) =>
        `<tr><td><code>${escape(t.name)}</code></td><td>${t.columns.length}</td><td>${t.indexes.length}</td><td>${t.foreignKeys.length}</td></tr>`,
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>SchemaSentinel — ${escape(result.schema.label)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Syne:wght@600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #0a0c0f; --panel: #12161c; --line: #2a3340; --text: #e8edf4; --muted: #8b97a8;
      --brand: #f0a35a; --ok: #4ade80; --crit: #ff5c5c; --high: #ff8a4c; --med: #38bdf8;
      --font-d: "Syne", sans-serif; --font-m: "IBM Plex Mono", ui-monospace, monospace;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0; color: var(--text); font-family: var(--font-m); font-size: 14px; line-height: 1.55;
      background:
        radial-gradient(900px 480px at 8% -8%, rgba(240,163,90,.16), transparent 55%),
        linear-gradient(180deg, #0a0c0f, #0e1218 50%, #0a0c0f);
      min-height: 100vh;
    }
    .shell { max-width: 960px; margin: 0 auto; padding: 2rem 1.25rem 3rem; }
    h1 { font-family: var(--font-d); font-size: 2rem; margin: 0 0 .35rem; letter-spacing: -.02em; }
    h1 span { color: var(--brand); }
    .lead { color: #d7e0eb; max-width: 42rem; margin: 0 0 1.25rem; }
    .score {
      display: inline-flex; gap: .75rem; align-items: baseline; padding: .75rem 1rem;
      border: 1px solid var(--line); border-radius: 4px; background: var(--panel); margin-bottom: 1.25rem;
    }
    .score strong { font-family: var(--font-d); font-size: 1.4rem; color: var(--brand); }
    .stats { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: 1.5rem; }
    .stat {
      border: 1px solid var(--line); border-radius: 3px; padding: .45rem .7rem; background: rgba(0,0,0,.25);
      font-size: .75rem; color: var(--muted);
    }
    .stat b { color: var(--text); margin-left: .35rem; }
    h2 { font-family: var(--font-d); font-size: 1.15rem; margin: 1.5rem 0 .75rem; }
    .finding {
      border: 1px solid var(--line); border-left-width: 3px; border-radius: 3px;
      padding: .85rem 1rem; margin-bottom: .65rem; background: rgba(0,0,0,.22);
    }
    .finding.sev-critical { border-left-color: var(--crit); }
    .finding.sev-high { border-left-color: var(--high); }
    .finding.sev-medium { border-left-color: var(--med); }
    .finding.sev-low, .finding.sev-info { border-left-color: var(--line); }
    .finding header { display: flex; gap: .65rem; align-items: center; margin-bottom: .35rem; }
    .finding h3 { margin: 0; font-size: .95rem; font-weight: 600; }
    .sev {
      text-transform: uppercase; font-size: .65rem; letter-spacing: .06em;
      padding: .15rem .4rem; border: 1px solid var(--line); border-radius: 2px; color: var(--muted);
    }
    .meta { color: var(--muted); font-size: .8rem; margin: 0 0 .35rem; }
    .hint { color: #b7f0c8; font-size: .82rem; margin: .4rem 0 0; }
    table { width: 100%; border-collapse: collapse; font-size: .8rem; }
    th, td { border: 1px solid var(--line); padding: .5rem .65rem; text-align: left; }
    th { color: var(--muted); font-weight: 500; background: rgba(0,0,0,.25); }
    code { color: #f0c34a; }
    footer { margin-top: 2rem; color: var(--muted); font-size: .75rem; }
  </style>
</head>
<body>
  <div class="shell">
    <h1>Schema<span>Sentinel</span></h1>
    <p class="lead">Structural audit for <code>${escape(result.schema.source)}</code> · <code>${escape(result.schema.label)}</code></p>
    <div class="score">
      <strong>${escape(result.score.grade)}</strong>
      <span>${result.score.points}/100 — ${escape(result.score.label)}</span>
    </div>
    <div class="stats">
      <div class="stat">critical<b>${result.counts.critical}</b></div>
      <div class="stat">high<b>${result.counts.high}</b></div>
      <div class="stat">medium<b>${result.counts.medium}</b></div>
      <div class="stat">low<b>${result.counts.low}</b></div>
      <div class="stat">entities<b>${result.schema.tables.length}</b></div>
    </div>
    <h2>Findings</h2>
    ${findings || '<p class="meta">No structural findings.</p>'}
    <h2>Entities</h2>
    <table>
      <thead><tr><th>Name</th><th>Columns/fields</th><th>Indexes</th><th>Relations</th></tr></thead>
      <tbody>${entities}</tbody>
    </table>
    <footer>Audited ${escape(result.auditedAt)} · SchemaSentinel</footer>
  </div>
</body>
</html>`;
}

function escape(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
