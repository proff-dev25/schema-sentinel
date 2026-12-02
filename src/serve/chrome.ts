import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export type PageId = 'workspace' | 'docs' | 'creator';

export function loadCreator(): Record<string, unknown> {
  try {
    const path = resolve(dirname(fileURLToPath(import.meta.url)), '../../creator.json');
    return JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
  } catch {
    return { name: 'Anik Paul', title: 'Full-Stack Software Developer' };
  }
}

export function sharedCss(): string {
  return `
:root {
  --ink:#0a0c0f; --panel:#12161c; --panel-2:#181e27; --line:#2a3340;
  --muted:#8b97a8; --text:#e8edf4; --brand:#f0a35a; --brand-2:#5ee0c4;
  --crit:#ff5c5c; --high:#ff8a4c; --med:#38bdf8; --ok:#4ade80;
  --font-d:"Syne",sans-serif; --font-m:"IBM Plex Mono",ui-monospace,monospace;
}
*{box-sizing:border-box}
html,body{min-height:100%}
body{
  margin:0;color:var(--text);font-family:var(--font-m);font-size:15px;line-height:1.55;
  background:
    radial-gradient(900px 480px at 8% -8%,rgba(240,163,90,.16),transparent 55%),
    radial-gradient(700px 420px at 92% 0%,rgba(94,224,196,.1),transparent 50%),
    linear-gradient(180deg,#0a0c0f 0%,#0e1218 45%,#0a0c0f 100%);
}
a{color:var(--brand-2);text-decoration:none}
a:hover{text-decoration:underline;text-underline-offset:3px}
.shell{width:100%;max-width:1120px;margin:0 auto;padding:1.5rem clamp(1rem,3.5vw,2.25rem) 3.25rem}
.nav{display:flex;align-items:center;justify-content:space-between;gap:1rem;margin-bottom:1.25rem;flex-wrap:wrap}
.brand{font-family:var(--font-d);font-weight:800;font-size:1.2rem;letter-spacing:-.02em;color:var(--text);text-decoration:none}
.brand:hover,.brand:focus{color:var(--text);text-decoration:none}
.brand span{color:var(--brand)}
.nav-links{display:flex;align-items:center;gap:.35rem;flex-wrap:wrap;font-size:.78rem}
.nav-links a{color:var(--muted);padding:.4rem .65rem;border:1px solid transparent;border-radius:2px;text-decoration:none}
.nav-links a:hover,.nav-links a:focus{color:var(--text);border-color:var(--line);text-decoration:none}
.nav-links a.active{
  color:var(--brand);
  border-color:color-mix(in oklab,var(--brand) 45%,var(--line));
  background:rgba(240,163,90,.08);
}
.hero{
  position:relative;overflow:hidden;border:1px solid var(--line);border-radius:4px;
  background:linear-gradient(135deg,rgba(240,163,90,.08),transparent 42%),linear-gradient(180deg,var(--panel),var(--panel-2));
  padding:clamp(1.5rem,3.5vw,2.4rem);margin-bottom:1.15rem;
}
.hero h1{font-family:var(--font-d);font-size:clamp(1.7rem,3.2vw,2.25rem);margin:0 0 .45rem;letter-spacing:-.02em;color:#fff;font-weight:800}
.hero h1 em{font-style:normal;color:var(--brand)}
.hero p{margin:0;color:#e0e7ef;max-width:44rem;font-size:1.05rem;line-height:1.7}
.panel{border:1px solid var(--line);border-radius:4px;background:rgba(18,22,28,.94);overflow:hidden;margin-bottom:1rem}
.panel-h{display:flex;justify-content:space-between;align-items:center;gap:.5rem;padding:.8rem 1.05rem;border-bottom:1px solid var(--line);background:rgba(0,0,0,.22);flex-wrap:wrap}
.panel-h h2{margin:0;font-family:var(--font-d);font-size:1.05rem;color:#fff;font-weight:700}
.panel-b{padding:1.15rem 1.2rem 1.3rem}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:.35rem;border:1px solid var(--line);border-radius:3px;padding:.5rem .85rem;font:inherit;font-size:.78rem;cursor:pointer;background:transparent;color:var(--text);text-decoration:none}
.btn:hover{text-decoration:none}
.btn-primary{background:var(--brand);color:#1a1208;border-color:var(--brand);font-weight:600}
.btn-primary:hover{filter:brightness(1.05)}
.btn-ghost:hover{border-color:#3a4656}
.btn:disabled{opacity:.5;cursor:not-allowed}
.btn-row{display:flex;flex-wrap:wrap;gap:.45rem}

/* Footer — match TelemetryForge / Phantasm */
.site-footer{
  margin-top:2.75rem;padding-top:1.5rem;border-top:1px solid var(--line);
  color:var(--muted);font-size:.75rem;
}
.site-footer-inner{display:flex;flex-direction:column;gap:1.1rem}
@media(min-width:640px){
  .site-footer-inner{flex-direction:row;align-items:flex-start;justify-content:space-between}
}
.site-footer-copy{max-width:40rem;display:grid;gap:.55rem}
.site-footer-copy p{margin:0;line-height:1.5;color:var(--muted);font-size:.75rem}
.site-footer-links{display:flex;flex-wrap:wrap;gap:.65rem 1rem;padding-top:.15rem}
.site-footer-links a{color:var(--muted);text-decoration:none;font-size:.75rem}
.site-footer-links a:hover{color:var(--brand)}
.accent-link{color:var(--brand)!important;text-decoration:none}
.accent-link:hover{text-decoration:underline}
.site-footer-meta{font-family:var(--font-m);flex-shrink:0;margin:0;color:var(--muted);font-size:.75rem}

/* Reading column — Docs + Creator (Phantasm-like structure, SchemaSentinel palette) */
.page-doc{
  max-width:48rem;width:100%;margin-inline:auto;display:grid;gap:1.75rem;padding-inline:.25rem;
}
.page-doc h2,.page-doc .creator-section > h2{
  margin:0;font-family:var(--font-d);font-size:1.35rem;font-weight:700;color:#f8fafc;
}
.page-doc h3{
  margin:0;font-family:var(--font-d);font-size:1.08rem;font-weight:700;color:#f3f6fa;
}
.page-hero{display:grid;gap:.65rem}
.page-hero h1{
  font-family:var(--font-d);font-size:clamp(1.7rem,3.2vw,2.25rem);margin:0;
  letter-spacing:-.02em;color:#fff;font-weight:800;
}
.page-hero h1 em{font-style:normal;color:var(--brand)}
.page-doc .lede{margin:0;color:#d7e0eb;max-width:44rem;font-size:1.05rem;line-height:1.7}
.body-text{color:#d7e0eb;max-width:44rem;font-size:1.02rem;line-height:1.7}
.body-text p{margin:0 0 .75rem;color:#d7e0eb}
.doc-step{
  display:grid;gap:.65rem;grid-template-columns:2.5rem 1fr;align-items:start;
}
.doc-step-n{
  font-family:var(--font-d);font-size:1.5rem;font-weight:700;color:var(--brand);line-height:1.2;
}
.doc-list{
  margin:0;padding-left:1.2rem;color:#dbe3ee;font-size:1.02rem;display:grid;gap:.5rem;
}
.doc-list li{margin:0}
.doc-list strong{color:#fff;font-weight:600}

/* Docs */
.docs{color:#e8edf4;font-size:1.05rem;line-height:1.75}
.docs p{margin:0 0 1rem;color:#d7e0eb}
.docs h2{font-family:var(--font-d);font-size:1.35rem;color:#f8fafc;margin:0}
.docs h3{font-family:var(--font-d);font-size:1.08rem;color:#f3f6fa;margin:0}
.docs ul,.docs ol{margin:0 0 1.1rem;padding-left:1.25rem;display:grid;gap:.55rem;color:#dbe3ee}
.docs strong{color:#fff;font-weight:600}
.docs code,.page-doc code{
  background:#0b0e13;border:1px solid var(--line);border-radius:3px;
  padding:.18rem .42rem;color:#f0c34a;font-size:.92em;
}
.docs pre,.page-doc pre{
  background:#0b0e13;border:1px solid var(--line);border-radius:3px;
  padding:1rem 1.1rem;overflow:auto;margin:0 0 1.1rem;line-height:1.55;
}
.docs pre code,.page-doc pre code{border:0;padding:0;background:transparent;color:#dce5f0;font-size:.95rem}
.docs table,.page-doc table{width:100%;border-collapse:collapse;margin:.5rem 0 1.15rem;font-size:1rem}
.docs th,.docs td,.page-doc th,.page-doc td{
  border:1px solid var(--line);padding:.75rem .85rem;vertical-align:top;line-height:1.55;
}
.docs th,.page-doc th{background:rgba(240,163,90,.1);color:#f2c9a0;text-align:left;font-weight:600}
.docs td,.page-doc td{color:#dbe3ee;background:rgba(0,0,0,.18)}
.docs-table-wrap{overflow:auto;width:100%}
.docs-toc{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.35rem}
.docs-toc a{
  border:1px solid var(--line);padding:.48rem .75rem;font-size:.82rem;color:#c8d3e0;
  text-decoration:none;border-radius:2px;background:rgba(0,0,0,.22);
}
.docs-toc a:hover{border-color:var(--brand);color:var(--brand);background:rgba(240,163,90,.1);text-decoration:none}
.docs-callout{
  margin:1rem 0 0;padding:1rem 1.1rem;border-left:3px solid var(--brand);
  background:rgba(240,163,90,.09);color:#f4e8da;line-height:1.7;border-radius:0 3px 3px 0;
}

/* Creator */
.creator{max-width:48rem;margin:0 auto;display:grid;gap:1.75rem}
.eyebrow{margin:0;font-size:.7rem;letter-spacing:.2em;text-transform:uppercase;color:var(--brand-2)}
.creator-name{
  margin:0;font-family:var(--font-d);font-weight:800;
  font-size:clamp(2.2rem,6vw,3.2rem);letter-spacing:-.03em;line-height:1;color:var(--text);
}
.creator-title{margin:0;color:var(--brand);font-size:.95rem}
.creator-summary{margin:0;color:var(--muted);font-size:.86rem;line-height:1.6}
.creator-grid{display:grid;gap:.85rem}
@media(min-width:640px){.creator-grid{grid-template-columns:1fr 1fr}}
.creator-card{
  border:1px solid var(--line);background:color-mix(in oklab,var(--panel) 92%,transparent);
  border-radius:3px;padding:1.1rem 1.2rem;display:grid;gap:.35rem;
}
.creator-card h2,.creator-section h2,.creator-about h2{
  margin:0;font-family:var(--font-d);font-size:1.05rem;font-weight:700;color:var(--text);
}
.page-doc.creator .creator-section > h2{font-size:1.25rem}
.creator-card p{margin:0;font-size:.84rem;color:var(--text)}
.creator-section{display:grid;gap:.75rem}
.creator-links{list-style:none;margin:0;padding:0;display:grid;gap:.65rem}
@media(min-width:640px){.creator-links{grid-template-columns:1fr 1fr}}
.creator-lab-tools{list-style:none}
.creator-links a{
  display:grid;gap:.2rem;padding:.95rem 1.05rem;border:1px solid var(--line);
  border-radius:3px;background:color-mix(in oklab,var(--panel) 92%,transparent);
  text-decoration:none;color:var(--text);transition:border-color .15s ease;
}
.creator-links a:hover{border-color:var(--brand);text-decoration:none}
.creator-links .tiny,.tiny{font-size:.65rem;color:var(--brand-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.chip-row{display:flex;flex-wrap:wrap;gap:.45rem}
.chip{
  border:1px solid var(--line);padding:.4rem .7rem;font-size:.72rem;color:var(--muted);
  text-decoration:none;border-radius:2px;
}
.chip:hover{border-color:var(--brand);color:var(--brand);text-decoration:none}
.chip-static{background:var(--ink);cursor:default;color:var(--muted)}
.creator-about{display:grid;gap:.75rem}
.muted{color:var(--muted)}
.hidden{display:none!important}
`;
}

export function renderShell(page: PageId, title: string, body: string): string {
  const c = loadCreator();
  const links = (c.links || {}) as Record<string, string>;
  const githubAccounts = (c.githubAccounts || []) as Array<{ handle?: string; href?: string }>;
  const primaryGithub = githubAccounts.find((a) => a.href)?.href || links.github;
  const nav = (id: Exclude<PageId, 'creator'>, href: string, label: string) =>
    `<a href="${href}" class="${page === id ? 'active' : ''}">${label}</a>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Syne:wght@600;700;800&display=swap" rel="stylesheet" />
  <style>${sharedCss()}</style>
</head>
<body>
  <div class="shell">
    <nav class="nav">
      <a class="brand" href="/">Schema<span>Sentinel</span></a>
      <div class="nav-links">
        ${nav('workspace', '/', 'Workspace')}
        ${nav('docs', '/docs', 'Docs')}
      </div>
    </nav>

    ${body}

    <footer class="site-footer">
      <div class="site-footer-inner">
        <div class="site-footer-copy">
          <p>Pre-production database design auditor for MySQL, SQLite, PostgreSQL, Prisma, and MongoDB — CLI and UI share the same engine.</p>
          <p>
            Created by
            <a href="/creator" class="accent-link">${escapeHtml(String(c.name || 'Anik Paul'))}</a>
            — ${escapeHtml(String(c.title || ''))}
          </p>
          <div class="site-footer-links">
            <a href="/creator">About creator</a>
            <a href="/docs">Docs</a>
            ${links.portfolio ? `<a href="${escapeHtml(links.portfolio)}" target="_blank" rel="noreferrer">Portfolio</a>` : ''}
            ${primaryGithub ? `<a href="${escapeHtml(primaryGithub)}" target="_blank" rel="noreferrer">GitHub</a>` : ''}
            ${links.linkedin ? `<a href="${escapeHtml(links.linkedin)}" target="_blank" rel="noreferrer">LinkedIn</a>` : ''}
            ${links.blog ? `<a href="${escapeHtml(links.blog)}" target="_blank" rel="noreferrer">Blog</a>` : ''}
            ${c.resumePath ? `<a href="${escapeHtml(String(c.resumePath))}" target="_blank" rel="noreferrer">Resume</a>` : ''}
          </div>
        </div>
        <p class="site-footer-meta">v0.1.0 · MIT · SchemaSentinel</p>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

export function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
