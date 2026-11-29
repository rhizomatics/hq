#!/usr/bin/env node
// Releases page data: the last WINDOW_DAYS days of releases across the public products, with the
// summaries the daily release digest (/release-digest) writes.
//
//   node scripts/build-releases.mjs --fetch    reads the releases from GitHub into hq/data/releases/recent.json
//                                              (run by scripts/collect.mjs; needs GITHUB_TOKEN or GH_TOKEN)
//   node scripts/build-releases.mjs            writes src/data/releases.json for the Releases page
//                                              (same-day releases of a product rolled up into one entry)
//   node scripts/build-releases.mjs --pending  lists releases in the window that have no summary yet, as JSON
//                                              (what the digest works from; nothing is written)
//
// Only --fetch calls GitHub. The other two read files, so the digest's cloud routine needs no token.
//
// Sources, all read-only:
//   - products.toml + hq-private/data/github/<latest>   --fetch: which repos are public products (lib/github.mjs)
//   - GitHub REST API                                --fetch: each product's releases (drafts and pre-releases left
//                                                    out: flagged on GitHub, or tagged like -beta4, b1, rc2)
//   - hq/data/releases/recent.json                   the releases fetched, newest first; committed when they change
//   - hq-private/data/releases/summaries.json        the digest's judgement per release, keyed "<repo>@<tag>":
//       { "include": bool, "kind": "enhancement" | "critical-fix" | "maintenance", "summary": "..." }

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { gh, hqRoot, inBatches, privateRoot, publicRepos, readCollected, siteRoot, token, writeJson } from './lib/github.mjs';

const WINDOW_DAYS = 31;
const outPath = path.join(siteRoot, 'src', 'data', 'releases.json');
const recentPath = path.join(hqRoot, 'data', 'releases', 'recent.json');
const summariesPath = path.join(privateRoot, 'data', 'releases', 'summaries.json');

async function readSummaries() {
  try {
    return JSON.parse(await readFile(summariesPath, 'utf8'));
  } catch {
    return {};
  }
}

// Pre-releases never appear, not even rolled up under a final release: GitHub's flag isn't always set, so the tag counts too.
const PRERELEASE_TAG = /\d[-.]?(?:alpha|beta|a|b|rc|dev|pre)\.?\d*$/i;
const isPrerelease = (rel) => rel.prerelease || PRERELEASE_TAG.test(rel.tag_name);

async function recentReleases(org, repos, since) {
  const lists = await inBatches(repos, async (r) => {
    const items = (await gh(`repos/${org}/${r.name}/releases?per_page=50`)) ?? [];
    return items
      .filter((rel) => !rel.draft && !isPrerelease(rel) && rel.published_at >= since)
      .map((rel) => ({
        key: `${r.name}@${rel.tag_name}`,
        repo: r.name,
        line: r.line,
        tag: rel.tag_name,
        name: rel.name || rel.tag_name,
        date: rel.published_at,
        url: rel.html_url,
        repoUrl: `https://github.com/${org}/${r.name}`,
      }));
  });
  return lists.flat().sort((a, b) => b.date.localeCompare(a.date));
}

// Several releases of one product on the same (UTC) day make one entry, rolled up to the latest of them: its tag,
// link and date, with the summaries of the ones worth listing, oldest first. A day with nothing worth listing is
// left out, and an important fix in any of them marks the entry. `releases` is newest first.
function rollUpByDay(releases, summaries) {
  const groups = new Map();
  for (const r of releases) {
    const id = `${r.repo}|${r.date.slice(0, 10)}`;
    groups.set(id, [...(groups.get(id) ?? []), r]);
  }
  return [...groups.values()].flatMap((group) => {
    const listed = group.filter((r) => summaries[r.key]?.include).reverse();
    if (!listed.length) return [];
    const latest = group[0];
    return [{
      ...latest,
      kind: listed.some((r) => summaries[r.key].kind === 'critical-fix') ? 'critical-fix' : 'enhancement',
      summary: listed.map((r) => summaries[r.key].summary.trim()).join(' '),
      rolledUp: group.slice(1).reverse().map((r) => r.tag),
    }];
  });
}

async function readRecent() {
  try {
    return JSON.parse(await readFile(recentPath, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

async function fetchReleases(since) {
  if (!token) throw new Error('--fetch needs GITHUB_TOKEN (or GH_TOKEN)');
  const { org, repos } = await publicRepos();
  const releases = await recentReleases(org, repos.filter((r) => r.product), since);
  await writeJson(recentPath, releases, 1);
  console.log(`releases: ${releases.length} in ${WINDOW_DAYS} days fetched`);
}

async function main() {
  const since = new Date(Date.now() - WINDOW_DAYS * 86_400_000).toISOString();
  if (process.argv.includes('--fetch')) return fetchReleases(since);

  const recent = await readRecent();
  const releases = (recent ?? []).filter((r) => r.date >= since);
  const summaries = await readSummaries();

  if (process.argv.includes('--pending')) {
    if (!recent) throw new Error(`no ${recentPath}; run the Collect workflow`);
    const pending = releases.filter((r) => !summaries[r.key]).map(({ key, repo, tag, date, url }) => ({ key, repo, tag, date, url }));
    console.log(JSON.stringify(pending, null, 1));
    return;
  }

  if (!recent) console.warn('releases: no data/releases/recent.json; writing an empty list');
  const shown = rollUpByDay(releases, summaries);
  const leftOut = releases.filter((r) => summaries[r.key] && !summaries[r.key].include).length;
  const pending = releases.filter((r) => !summaries[r.key]).length;
  const generatedAt = (await readCollected()).releases ?? new Date().toISOString();
  await writeJson(outPath, { generatedAt, available: Boolean(recent), windowDays: WINDOW_DAYS, total: releases.length, leftOut, pending, releases: shown });
  console.log(`releases: ${releases.length} in ${WINDOW_DAYS} days, ${shown.length} shown, ${leftOut} maintenance only, ${pending} not yet summarised`);
}

await main();
