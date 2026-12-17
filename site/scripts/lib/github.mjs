// Shared helpers for the build scripts that read GitHub: the REST client and the list of repos to cover.

import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ORG, REPOS, USER_AGENT } from '../../src/lib/hq-config.mjs';

export const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const hqRoot = path.resolve(siteRoot, '..');
export const privateRoot = path.resolve(process.env.HQ_PRIVATE ?? path.join(hqRoot, '..', 'hq-private'));
export const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;

// Write a build script's output as JSON, creating its folder. Every script writes through here, so the code
// scanning alert for network data written to a file (js/http-to-file-access) has one location, dismissed as by
// design: fetching GitHub data and saving it for the site to render is what these scripts are for.
export async function writeJson(file, data, indent) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(data, null, indent)}\n`);
}

// When each collection job (scripts/collect.mjs) last succeeded, as { job: ISO time }, and under `scripts` a hash
// of the script that wrote its data, as { job: hash }.
const collectedPath = path.join(siteRoot, 'src', 'data', 'collected.json');

export async function readCollected() {
  try {
    return JSON.parse(await readFile(collectedPath, 'utf8'));
  } catch {
    return {};
  }
}

export async function recordCollected(job, scriptHash) {
  const collected = await readCollected();
  const scripts = { ...collected.scripts, ...(scriptHash && { [job]: scriptHash }) };
  await writeJson(collectedPath, { ...collected, [job]: new Date().toISOString(), scripts });
}

export async function gh(route) {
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
    if (res.status === 404) return null;
    if ((res.status < 500 && res.status !== 429) || attempt >= 3) throw new Error(`HTTP ${res.status}`);
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
}

// Every page of a list endpoint (route without per_page/page).
export async function ghAll(route) {
  const out = [];
  for (let page = 1; ; page += 1) {
    const sep = route.includes('?') ? '&' : '?';
    const items = (await gh(`${route}${sep}per_page=100&page=${page}`)) ?? [];
    out.push(...items);
    if (items.length < 100) return out;
  }
}

export const statsDir = path.join(hqRoot, 'data', 'stats');

// The newest daily snapshot in data/stats for which `has(snapshot)` is true, as { date, snapshot }, or null.
export async function latestSnapshot(has) {
  for (const file of (await readdir(statsDir)).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().reverse()) {
    const snapshot = JSON.parse(await readFile(path.join(statsDir, file), 'utf8'));
    if (has(snapshot)) return { date: file.slice(0, 10), snapshot };
  }
  return null;
}

// Public, unarchived repos from products.toml; visibility and archive state come from the org's public repos as
// hq-stats lists them (`org_repos` in the latest daily snapshot that has the list). Each has its product's `line`,
// and `product` per policies/products.md (hq-config's isProduct).
export async function publicRepos() {
  const found = await latestSnapshot((s) => Array.isArray(s.org_repos));
  if (!found) throw new Error(`no snapshot in ${statsDir} lists the org's repos (org_repos, from hq-stats 0.5.1)`);
  const orgRepos = Object.fromEntries(found.snapshot.org_repos.map((r) => [r.name, r]));
  return {
    org: ORG.github,
    repos: REPOS.filter((r) => !r.archived && orgRepos[r.name] && !orgRepos[r.name].archived).map(
      ({ name, line, product, productId }) => ({ name, line, product, productId }),
    ),
  };
}

// Run `fn` over items a few at a time, which keeps well inside the API's secondary rate limits.
export async function inBatches(items, fn, size = 4) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(...(await Promise.all(items.slice(i, i + size).map(fn))));
  return out;
}
