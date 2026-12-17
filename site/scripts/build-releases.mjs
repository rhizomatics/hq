#!/usr/bin/env node
// Releases page data: the last WINDOW_DAYS days of releases across the public products, with the
// summaries the daily release digest (/release-digest) writes.
//
//   node scripts/build-releases.mjs            writes src/data/releases.json for the Releases page
//                                              (same-day releases of a product rolled up into one entry)
//   node scripts/build-releases.mjs --pending  lists releases in the window that have no summary yet, as JSON
//                                              (what the digest works from; nothing is written)
//
// Both read committed files only, so neither needs a token.
//
// Sources, all read-only:
//   - products.toml + data/stats/<latest>            which repos are public products (lib/github.mjs), and each repo's
//                                                    releases since 31 days before the snapshot (`github.releases`,
//                                                    from hq-stats 0.6.0's daily collect; no drafts). Pre-releases are
//                                                    left out here: flagged on GitHub, or tagged like -beta4, b1, rc2
//   - hq/data/releases/summaries.json                the digest's judgement per release, keyed "<repo>@<tag>":
//       { "include": bool, "kind": "enhancement" | "critical-fix" | "maintenance", "summary": "..." }

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { hqRoot, latestSnapshot, publicRepos, siteRoot, writeJson } from './lib/github.mjs';

const WINDOW_DAYS = 31;
const outPath = path.join(siteRoot, 'src', 'data', 'releases.json');
const summariesPath = path.join(hqRoot, 'data', 'releases', 'summaries.json');

async function readSummaries() {
  try {
    return JSON.parse(await readFile(summariesPath, 'utf8'));
  } catch {
    return {};
  }
}

// Pre-releases never appear, not even rolled up under a final release: GitHub's flag isn't always set, so the tag counts too.
const PRERELEASE_TAG = /\d[-.]?(?:alpha|beta|a|b|rc|dev|pre)\.?\d*$/i;
const isPrerelease = (rel) => rel.prerelease || PRERELEASE_TAG.test(rel.tag);

// The public products' releases since `since`, newest first, from the latest snapshot that lists releases; null when
// none does (a snapshot from before hq-stats 0.6.0).
async function recentReleases(since) {
  const found = await latestSnapshot((s) => Object.values(s.repos ?? {}).some((e) => Array.isArray(e?.github?.releases)));
  if (!found) return null;
  const { org, repos } = await publicRepos();
  const releases = repos
    .filter((r) => r.product)
    .flatMap((r) => {
      const list = found.snapshot.repos[r.name]?.github?.releases;
      if (!Array.isArray(list)) {
        console.warn(`releases: no list for ${r.name} in the ${found.date} snapshot`);
        return [];
      }
      return list
        .filter((rel) => !isPrerelease(rel) && rel.date >= since)
        .map((rel) => ({
          key: `${r.name}@${rel.tag}`,
          repo: r.name,
          line: r.line,
          tag: rel.tag,
          name: rel.name || rel.tag,
          date: rel.date,
          url: rel.url,
          repoUrl: `https://github.com/${org}/${r.name}`,
        }));
    })
    .sort((a, b) => b.date.localeCompare(a.date));
  return { releases, collectedAt: found.snapshot.collected_at ?? `${found.date}T00:00:00Z` };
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

async function main() {
  const since = new Date(Date.now() - WINDOW_DAYS * 86_400_000).toISOString();
  const recent = await recentReleases(since);
  const releases = recent?.releases ?? [];
  const summaries = await readSummaries();

  if (process.argv.includes('--pending')) {
    if (!recent) throw new Error('no snapshot in data/stats lists releases (github.releases, from hq-stats 0.6.0)');
    const pending = releases.filter((r) => !summaries[r.key]).map(({ key, repo, tag, date, url }) => ({ key, repo, tag, date, url }));
    console.log(JSON.stringify(pending, null, 1));
    return;
  }

  if (!recent) console.warn('releases: no snapshot in data/stats lists releases; writing an empty list');
  const shown = rollUpByDay(releases, summaries);
  const leftOut = releases.filter((r) => summaries[r.key] && !summaries[r.key].include).length;
  const pending = releases.filter((r) => !summaries[r.key]).length;
  const generatedAt = recent?.collectedAt ?? new Date().toISOString();
  await writeJson(outPath, { generatedAt, available: Boolean(recent), windowDays: WINDOW_DAYS, total: releases.length, leftOut, pending, releases: shown });
  console.log(`releases: ${releases.length} in ${WINDOW_DAYS} days, ${shown.length} shown, ${leftOut} maintenance only, ${pending} not yet summarised`);
}

await main();
