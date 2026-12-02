import { escapeHtml, loadCreator, renderShell } from '../chrome.js';

type LinkMap = Record<string, string>;
type GhAccount = { handle?: string; href?: string; blurb?: string };
type NamedBlurb = { name?: string; blurb?: string };
type DevtoolsLab = {
  name?: string;
  hub?: string;
  note?: string;
  tools?: NamedBlurb[];
};

export function creatorPage(): string {
  const c = loadCreator();
  const links = (c.links || {}) as LinkMap;
  const skills = (c.skills || []) as string[];
  const edu = (c.education || {}) as Record<string, string>;
  const githubAccounts = (c.githubAccounts || []) as GhAccount[];
  const ossProjects = (c.ossProjects || []) as NamedBlurb[];
  const lab = (c.devtoolsLab || {}) as DevtoolsLab;
  const philosophy = String(c.philosophy || '');
  const resumePath = String(c.resumePath || '');
  const strip = (url: string) => url.replace(/^https?:\/\//, '');

  const linkItem = (href: string | undefined, label: string, desc: string) =>
    href
      ? `<li>
          <a href="${escapeHtml(href)}" target="_blank" rel="noreferrer">
            <span class="accent-link">${label}</span>
            <span class="muted">${desc}</span>
            <span class="tiny">${escapeHtml(strip(href))}</span>
          </a>
        </li>`
      : '';

  const philosophyHtml = philosophy
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p class="creator-summary">${escapeHtml(p)}</p>`)
    .join('');

  const githubHtml = githubAccounts
    .filter((a) => a.href && a.handle)
    .map(
      (a) => `<li>
          <a href="${escapeHtml(String(a.href))}" target="_blank" rel="noreferrer">
            <span class="accent-link">${escapeHtml(String(a.handle))}</span>
            <span class="muted">${escapeHtml(String(a.blurb || ''))}</span>
            <span class="tiny">${escapeHtml(strip(String(a.href)))}</span>
          </a>
        </li>`,
    )
    .join('');

  const ossHtml = ossProjects
    .filter((p) => p.name)
    .map(
      (p) => `<div class="creator-card">
        <h2>${escapeHtml(String(p.name))}</h2>
        <p class="muted">${escapeHtml(String(p.blurb || ''))}</p>
      </div>`,
    )
    .join('');

  const labToolsHtml = (lab.tools || [])
    .filter((t) => t.name)
    .map(
      (t) => `<li>
          <div class="creator-card">
            <p><span class="accent-link">${escapeHtml(String(t.name))}</span></p>
            <p class="muted">${escapeHtml(String(t.blurb || ''))}</p>
          </div>
        </li>`,
    )
    .join('');

  const body = `
<article class="creator">
  <p class="eyebrow">Open-source creator</p>
  <h1 class="creator-name">${escapeHtml(String(c.name || 'Anik Paul'))}</h1>
  <p class="creator-title">${escapeHtml(String(c.title || ''))}</p>
  <p class="muted">${escapeHtml(String(c.location || ''))}</p>
  <p class="creator-summary">${escapeHtml(String(c.summary || ''))}</p>

  ${
    philosophyHtml
      ? `<section class="creator-section creator-card">
    <h2>Engineering philosophy</h2>
    ${philosophyHtml}
  </section>`
      : ''
  }

  ${
    githubHtml
      ? `<section class="creator-section">
    <h2>GitHub</h2>
    <p class="muted">Projects live across two personal accounts:</p>
    <ul class="creator-links">${githubHtml}</ul>
  </section>`
      : ''
  }

  <section class="creator-section">
    <h2>Links</h2>
    <ul class="creator-links">
      ${linkItem(links.portfolio, 'Portfolio', 'Projects & work')}
      ${linkItem(links.blog, 'Personal blog', 'Notes & writing')}
      ${resumePath ? linkItem(resumePath, 'Resume', 'flowcv.com') : ''}
      ${linkItem(links.linkedin, 'LinkedIn', 'Professional profile')}
      ${linkItem(links.x, 'X / Twitter', 'Updates')}
    </ul>
  </section>

  ${
    edu.degree || edu.school
      ? `<section class="creator-section">
    <div class="creator-card">
      <h2>Education</h2>
      <p>${escapeHtml(edu.degree || '')}</p>
      <p class="muted">${escapeHtml(edu.school || '')}${edu.period ? ` · ${escapeHtml(edu.period)}` : ''}</p>
    </div>
  </section>`
      : ''
  }

  <section class="creator-section">
    <h2>How to reach me</h2>
    <div class="chip-row">
      ${c.email ? `<a class="chip" href="mailto:${escapeHtml(String(c.email))}">${escapeHtml(String(c.email))}</a>` : ''}
      ${c.emailAlt ? `<a class="chip" href="mailto:${escapeHtml(String(c.emailAlt))}">${escapeHtml(String(c.emailAlt))}</a>` : ''}
      ${links.orcid ? `<a class="chip" href="${escapeHtml(links.orcid)}" target="_blank" rel="noreferrer">ORCID</a>` : ''}
      ${links.huggingface ? `<a class="chip" href="${escapeHtml(links.huggingface)}" target="_blank" rel="noreferrer">Hugging Face</a>` : ''}
      ${links.stackoverflow ? `<a class="chip" href="${escapeHtml(links.stackoverflow)}" target="_blank" rel="noreferrer">Stack Overflow</a>` : ''}
      ${links.credly ? `<a class="chip" href="${escapeHtml(links.credly)}" target="_blank" rel="noreferrer">Credly</a>` : ''}
    </div>
  </section>

  <section class="creator-section">
    <h2>Skills</h2>
    <div class="chip-row">
      ${skills.map((s) => `<span class="chip chip-static">${escapeHtml(s)}</span>`).join('')}
    </div>
  </section>

  ${
    ossHtml
      ? `<section class="creator-section">
    <h2>Open-source tools</h2>
    <p class="muted">Audits, mocks, docs, commits — developer tooling for real stacks.</p>
    <div class="creator-grid">${ossHtml}</div>
  </section>`
      : ''
  }

  ${
    lab.name
      ? `<section class="creator-section">
    <h2>${escapeHtml(String(lab.name))}</h2>
    <p class="muted">${escapeHtml(String(lab.note || ''))}</p>
    ${
      lab.hub
        ? `<a class="tiny accent-link" href="${escapeHtml(lab.hub)}" target="_blank" rel="noreferrer">${escapeHtml(strip(lab.hub))}</a>`
        : ''
    }
    <ul class="creator-links" style="grid-template-columns:1fr">${labToolsHtml}</ul>
  </section>`
      : ''
  }

  <section class="creator-section creator-about">
    <h2>About SchemaSentinel</h2>
    <p class="creator-summary">
      SchemaSentinel is an open-source project by ${escapeHtml(String(c.name || 'Anik Paul'))} —
      a TypeScript CLI and local Workspace that audits MySQL, SQLite, PostgreSQL, Prisma, Drizzle,
      Laravel, TypeORM, and MongoDB structure before production, with a deploy gate, fix plan,
      baselines, packs, and SARIF export.
    </p>
    <div class="btn-row">
      ${c.email ? `<a class="btn btn-ghost" href="mailto:${escapeHtml(String(c.email))}">${escapeHtml(String(c.email))}</a>` : ''}
      <a class="btn btn-ghost" href="/docs">Project docs</a>
    </div>
  </section>
</article>`;

  return renderShell('creator', `Creator — ${String(c.name || 'Anik Paul')}`, body);
}
