#!/usr/bin/env node
// Builds src/data/design.json for the Design Process page (per product: roadmap, design principles,
// RFCs, GitHub discussions and issues, and the logo the product pages show) and the RFCs page (open and recently closed RFCs). Platform ratings
// (quality scale, registry score) come from hq-stats, not from here.
//
// Products are the public repos of products in products.toml, less those on an org line, non-public,
// experimental or archived (policies/products.md). Roadmap and design principles are found by file name (`roadmap.md`,
// `design_principles.md`) anywhere under `docs/` (policies/design.md).
//
// Sources, all read-only:
//   - products.toml                     which repos to cover (archived products are left out)
//   - data/stats/<latest>               the org's public repos and their archive state (lib/github.mjs)
//   - GitHub REST API                   each public repo's settings, tree, RFC files and their last commit
//
// An RFC is any Markdown file in a directory named `rfcs` (policies/design.md), apart from index,
// README and template files. Its facts come from the key-facts table it opens with (policies/design.md):
//   | Raised | Status | Closed | Implementation |
// or, in RFCs not yet moved onto it, a status line in any of the older forms:
//   `Status: x`, `**Status**: x`, `· Status: x` (byline) or a `| Status | x |` table row.
// The status is read into the policy's set, by stage:
//   draft   Idea, Draft (and an RFC with no status)
//   open    Ready for Review, Partially Implemented
//   closed  Implemented, Shelved, Withdrawn
// Older wordings are mapped onto the set (done, complete, built → Implemented; cancelled, rejected, superseded →
// Withdrawn; phases or in progress → Partially Implemented ...). A status that maps to none is kept as written,
// counted as open and listed in `nonstandard`, for the weekly project review to PR onto the set.
// "Recently closed" means closed (the table's Closed date, else the file's last commit) within RECENT_DAYS. Created
// is the earliest of the table's Raised date, a date in the header (`Created:`, `Date:` or the byline) and the
// file's first commit; changed is its last commit.
// Needs GITHUB_TOKEN (or GH_TOKEN).

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ORG, USER_AGENT } from '../src/lib/hq-config.mjs';
import { publicRepos, writeJson } from './lib/github.mjs';

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outPath = path.join(siteRoot, 'src', 'data', 'design.json');
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
const DAY = 86_400_000;
const RECENT_DAYS = 60;

async function gh(route) {
  for (let attempt = 1; ; attempt += 1) {
    const res = await fetch(`https://api.github.com/${route}`, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(30_000),
    });
    if (res.ok) return res.json();
    if ((res.status < 500 && res.status !== 429) || attempt >= 3) throw new Error(`HTTP ${res.status}`);
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
}

const isRfc = (p) => /(^|\/)rfcs\/[^/]+\.md$/i.test(p) && !/\/(index|readme|[^/]*template[^/]*)\.md$/i.test(p);
const plain = (s) => s.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').trim();

const clean = (cell) => plain(cell ?? '').replace(/^[-–—]$/, '');

// The key-facts table: a header row naming Status (and Raised, Closed, Implementation), then its separator and one
// row of values.
export function readFacts(text) {
  const lines = text.split('\n').slice(0, 40);
  const cells = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
  for (let i = 0; i + 2 < lines.length; i += 1) {
    if (!/^\s*\|/.test(lines[i]) || !/^\s*\|[\s:|-]+\|?\s*$/.test(lines[i + 1])) continue;
    const head = cells(lines[i]).map((h) => plain(h).toLowerCase());
    const col = head.indexOf('status');
    if (col < 0) continue;
    const row = cells(lines[i + 2]);
    const at = (name) => {
      const j = head.indexOf(name);
      return j < 0 ? null : clean(row[j]) || null;
    };
    return { status: at('status'), raised: at('raised'), closed: at('closed'), implementation: at('implementation') };
  }
  return null;
}

export function readStatus(text) {
  const facts = readFacts(text);
  if (facts?.status) return facts.status;
  const lines = text.split('\n').slice(0, 40);
  for (const line of lines) {
    const m = line.match(/(?:^|·|\|)\s*\**status\**\s*(?:\||:)\s*\**\s*(.+)$/i);
    if (!m) continue;
    let s = plain(m[1].replace(/\|\s*$/, ''));
    // Keep the first sentence of a long status line.
    const stop = s.search(/\.\s/);
    if (stop > 0) s = s.slice(0, stop);
    if (s.length > 140) s = `${s.slice(0, 137).trimEnd()}…`;
    if (s) return s;
  }
  return null;
}

// policies/design.md's statuses, and the stage each is listed under.
export const STATUSES = {
  Idea: 'draft',
  Draft: 'draft',
  'Ready for Review': 'open',
  'Partially Implemented': 'open',
  Implemented: 'closed',
  Shelved: 'closed',
  Withdrawn: 'closed',
};

// The policy's status for a status as written, or null when it maps to none of them.
export function normalStatus(status) {
  if (!status) return null;
  const s = status.toLowerCase().replace(/not yet \w+/g, '');
  const exact = Object.keys(STATUSES).find((k) => k.toLowerCase() === s.trim());
  if (exact) return exact;
  if (/^idea\b/.test(s)) return 'Idea';
  if (/^draft\b/.test(s)) return 'Draft';
  if (/\b(cancel+ed|rejected|withdrawn|superseded|abandoned|obsolete)\b/.test(s)) return 'Withdrawn';
  if (/\b(shelved|postponed|deferred|on hold|parked|archived)\b/.test(s)) return 'Shelved';
  if (/\b(partial|partially|partly|phases?|in progress)\b/.test(s)) return 'Partially Implemented';
  if (/^ready\b/.test(s)) return 'Ready for Review';
  if (/\b(ready for review|under review|in review|proposed|agreed|accepted|approved)\b/.test(s)) return 'Ready for Review';
  if (/\b(done|complete|completed|implemented|built|released|shipped)\b/.test(s)) return 'Implemented';
  return null;
}

export function stage(status) {
  if (!status) return 'draft';
  const normal = normalStatus(status);
  return normal ? STATUSES[normal] : 'open';
}

const isoDate = (s) => s?.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? null;

function readTitle(text, file) {
  const heading = text.split('\n').find((l) => /^#\s/.test(l));
  const raw = heading ? plain(heading.replace(/^#\s+/, '')) : file.replace(/\.md$/, '');
  const m = raw.match(/^RFC[\s-]*(\d+[a-z]?)\s*[:\-–—]?\s*(.*)$/i);
  const fromFile = file.match(/(\d+[a-z]?)/)?.[1];
  return m ? { number: m[1], title: m[2] || raw } : { number: fromFile ?? null, title: raw };
}

// Header dates: `Created: 2026-10-07`, `| Date | 2026-10-28, updated ... |`, `2026-10-07 · Author · Status: x`.
function headerDate(text) {
  for (const line of text.split('\n').slice(0, 40)) {
    const m = line.match(/\b(?:created|date)\b\**\s*(?:\||:)\s*\**\s*(\d{4}-\d{2}-\d{2})/i) ?? line.match(/^(\d{4}-\d{2}-\d{2})\s*·/);
    if (m) return m[1];
  }
  return null;
}

const discussionRe = new RegExp(`https://github\\.com/${ORG.github}/[\\w.-]+/discussions/\\d+`);
const discussionOf = (text) => text.match(discussionRe)?.[0] ?? null;

// The product's own logo, for the top of its catalogue page (policies/branding.md). A Home Assistant component's
// `brand/icon.png` (its `logo.png` there is the org's); otherwise the first icon.svg, icon.png, logo.svg or logo.png
// in the repo, docs/ first; failing those, the file package.json's `signalk.appIcon` names, then the docs site's
// `site/public/favicon.svg`. With the `dark_` and `@2x` files beside it, when there are. Raw URLs on the default
// branch, so a new logo shows at the next daily build.
const LOGO_NAMES = ['icon.svg', 'icon.png', 'logo.svg', 'logo.png'];
const NOT_LOGO = /(^|\/)(node_modules|site|tests?|\.[^/]+)\//;

export function findLogo(repo, blobs, appIcon = null) {
  const have = new Set(blobs);
  const raw = (p) => `https://raw.githubusercontent.com/${repo}/HEAD/${p}`;
  const at = (p) => {
    const dir = path.posix.dirname(p);
    const base = path.posix.basename(p);
    const beside = (name) => {
      const q = dir === '.' ? name : `${dir}/${name}`;
      return have.has(q) ? raw(q) : null;
    };
    const hi = (name) => (name.endsWith('.png') ? beside(name.replace(/\.png$/, '@2x.png')) : null);
    const dark = beside(`dark_${base}`);
    return { light: raw(p), light2x: hi(base), dark, dark2x: dark ? hi(`dark_${base}`) : null };
  };
  const brand = blobs.find((p) => /^custom_components\/[^/]+\/brand\/icon\.png$/.test(p));
  if (brand) return at(brand);
  const docsFirst = (a, b) => Number(!a.startsWith('docs/')) - Number(!b.startsWith('docs/')) || a.length - b.length;
  for (const name of LOGO_NAMES) {
    const found = blobs.filter((p) => path.posix.basename(p) === name && !NOT_LOGO.test(p)).sort(docsFirst);
    if (found.length) return at(found[0]);
  }
  // SignalK serves a package's public/ folder, so an appIcon may be relative to that instead of the package.
  const icon = typeof appIcon === 'string' ? path.posix.normalize(appIcon).replace(/^\//, '') : null;
  const fallback = [icon, icon && `public/${icon}`, 'site/public/favicon.svg'].find((p) => p && have.has(p));
  return fallback ? at(fallback) : null;
}

// `signalk.appIcon` from the repo's package.json, or null.
async function readAppIcon(repo, tree) {
  const file = tree.find((t) => t.type === 'blob' && t.path === 'package.json');
  if (!file) return null;
  const blob = await gh(`repos/${repo}/git/blobs/${file.sha}`);
  try {
    return JSON.parse(Buffer.from(blob.content, 'base64').toString('utf8')).signalk?.appIcon ?? null;
  } catch {
    return null;
  }
}

const docLink = (repo, paths, file) => {
  const p = paths.find((x) => x.toLowerCase().startsWith('docs/') && path.basename(x).toLowerCase() === file);
  return p ? `https://github.com/${repo}/blob/HEAD/${p}` : null;
};

async function repoDesign(org, name) {
  const repo = `${org}/${name}`;
  const [{ tree, truncated }, settings] = await Promise.all([gh(`repos/${repo}/git/trees/HEAD?recursive=1`), gh(`repos/${repo}`)]);
  const blobs = tree.filter((t) => t.type === 'blob').map((t) => t.path);
  const files = tree.filter((t) => t.type === 'blob' && isRfc(t.path));
  const rfcDir = files.length ? path.dirname(files[0].path) : null;
  const product = {
    id: name,
    url: `https://github.com/${repo}`,
    description: settings.description ?? null,
    homepage: settings.homepage || null,
    logo: findLogo(repo, blobs, await readAppIcon(repo, tree)),
    roadmap: docLink(repo, blobs, 'roadmap.md'),
    principles: docLink(repo, blobs, 'design_principles.md'),
    rfcs: rfcDir ? `https://github.com/${repo}/tree/HEAD/${rfcDir}` : null,
    rfcCount: files.length,
    discussions: settings.has_discussions ? `https://github.com/${repo}/discussions` : null,
    issues: settings.has_issues ? `https://github.com/${repo}/issues` : null,
  };
  const out = await Promise.all(
    files.map(async (f) => {
      const [blob, commits] = await Promise.all([
        gh(`repos/${repo}/git/blobs/${f.sha}`),
        gh(`repos/${repo}/commits?path=${encodeURIComponent(f.path)}&per_page=100`),
      ]);
      const text = Buffer.from(blob.content, 'base64').toString('utf8');
      const facts = readFacts(text);
      const written = readStatus(text);
      const status = normalStatus(written) ?? written;
      const firstCommit = commits.at(-1)?.commit.committer.date?.slice(0, 10);
      return {
        repo: name,
        ...readTitle(text, path.basename(f.path)),
        status,
        standard: !written || Boolean(normalStatus(written)),
        stage: stage(written),
        created: [isoDate(facts?.raised), headerDate(text), firstCommit].filter(Boolean).sort()[0] ?? null,
        closed: isoDate(facts?.closed),
        implementation: facts?.implementation ?? null,
        table: Boolean(facts),
        updated: commits[0]?.commit.committer.date ?? null,
        url: `https://github.com/${repo}/blob/HEAD/${f.path}`,
        discussion: discussionOf(text),
      };
    }),
  );
  return { rfcs: out, product, truncated };
}

async function main() {
  const { org, repos: covered } = await publicRepos();
  const names = covered.map((r) => r.name);
  const repoOf = Object.fromEntries(covered.map((r) => [r.name, r]));
  const now = Date.now();
  const notes = [];
  const all = [];
  const products = [];
  if (!token) {
    notes.push('No GitHub token at build time, so design documents were not fetched.');
    console.warn('design: no GITHUB_TOKEN; writing empty pages');
  } else {
    for (let i = 0; i < names.length; i += 4) {
      const batch = names.slice(i, i + 4);
      const results = await Promise.all(
        batch.map(async (name) => {
          try {
            const { rfcs, product, truncated } = await repoDesign(org, name);
            if (repoOf[name].product) products.push({ ...product, line: repoOf[name].line });
            if (truncated) notes.push(`${name}: file list was truncated, so some RFCs may be missing.`);
            return rfcs;
          } catch (err) {
            notes.push(`${name}: design documents unavailable (${err.message}).`);
            return [];
          }
        }),
      );
      all.push(...results.flat());
    }
  }

  const byUpdated = (a, b) => (b.updated ?? '').localeCompare(a.updated ?? '') || a.repo.localeCompare(b.repo);
  const open = all.filter((r) => r.stage === 'open').sort(byUpdated);
  const closedOn = (r) => r.closed ?? r.updated;
  const closed = all.filter((r) => r.stage === 'closed' && closedOn(r) && Date.parse(closedOn(r)) >= now - RECENT_DAYS * DAY).sort(byUpdated);
  const drafts = all.filter((r) => r.stage === 'draft').sort(byUpdated);
  // RFCs not yet on the policy's statuses or key-facts table, for the weekly project review.
  const nonstandard = all.filter((r) => !r.status || !r.standard || !r.table).map((r) => ({ repo: r.repo, number: r.number, url: r.url, status: r.status, table: r.table }));

  await writeJson(outPath, { generatedAt: new Date(now).toISOString(), available: Boolean(token), recentDays: RECENT_DAYS, total: all.length, notes, drafts, products, open, closed, nonstandard });
  console.log(`design: ${products.length} products, ${all.length} RFCs, ${open.length} open, ${closed.length} recently closed, ${drafts.length} drafts, ${nonstandard.length} not on the policy's form${notes.length ? `; ${notes.length} gaps` : ''}`);
  for (const n of notes) console.warn(`  ${n}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
