#!/usr/bin/env node
// Decides whether the site needs building: hashes everything the build reads and compares it with the fingerprint
// of the site that is live now (<site_url>/build.json).
//
//   node scripts/fingerprint.mjs --check   prints (and puts in $GITHUB_OUTPUT) changed=true|false
//   node scripts/fingerprint.mjs --write   writes dist/build.json, after a build
//
// Run after the data steps (sync, stats, community, releases), since the pages and data they generate are hashed
// as generated, so a change that doesn't alter what's published changes nothing. Comparing with the live site rather
// than the last run means a failed or cancelled deploy is simply tried again. If build.json can't be read, build.
//
// Data is hashed without what changes on every run but says nothing new: when it was fetched, and the details of
// passing workflows (the Deployments page only counts them). So an unchanged page keeps its older "as of" time.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFile, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { hqRoot, siteRoot, writeJson } from './lib/github.mjs';
import { ORG } from '../src/lib/hq-config.mjs';

// Tracked files the build reads; the docs it publishes are hashed as generated, below.
const TRACKED = ['site', 'hq.toml', 'products.toml', 'community.toml', 'assets', ORG.brandDir];
const GENERATED = ['src/content/docs', 'src/data'];
const VOLATILE = new Set(['generatedAt', 'fetchedAt', 'asOf', 'collectedAt']);

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const out = [];
  for (const e of entries) out.push(...(e.isDirectory() ? await walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
  return out;
}

// A stable form of the data: volatile keys dropped, keys and list items sorted (some lists are in fetch order).
function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).sort().join()}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).filter((k) => !VOLATILE.has(k)).sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join()}}`;
  }
  return JSON.stringify(value);
}

function dataContent(file, text) {
  const data = JSON.parse(text);
  // A passing workflow's last run changes with every run; only a change of state is worth a rebuild.
  if (path.basename(file) === 'stats.json' && data.actions) {
    for (const r of Object.values(data.actions.repos ?? {})) {
      r.workflows = r.workflows.map((w) => (w.state === 'green' ? { state: w.state, kind: w.kind } : w));
    }
  }
  return canonical(data);
}

async function fingerprint() {
  const hash = createHash('sha256');
  const add = (name, content) => hash.update(`${name}\0`).update(content).update('\0');
  const tracked = execFileSync('git', ['ls-files', '-z', '--', ...TRACKED], { cwd: hqRoot, encoding: 'utf8' }).split('\0').filter(Boolean).sort();
  for (const f of tracked) add(f, await readFile(path.join(hqRoot, f)).catch(() => ''));
  const generated = (await Promise.all(GENERATED.map((d) => walk(path.join(siteRoot, d))))).flat().sort();
  for (const f of generated) {
    if (path.basename(f) === 'collected.json') continue;
    const text = await readFile(f);
    add(path.relative(siteRoot, f), f.endsWith('.json') ? dataContent(f, text.toString()) : text);
  }
  return hash.digest('hex');
}

// What's live now; null if it can't be read. The query string gets past the Pages CDN's 10 minute cache.
async function live() {
  try {
    const res = await fetch(`${ORG.siteUrl}/build.json?${Date.now()}`, { signal: AbortSignal.timeout(20_000) });
    return res.ok ? (await res.json()).fingerprint ?? null : null;
  } catch {
    return null;
  }
}

const current = await fingerprint();
if (process.argv.includes('--write')) {
  await writeJson(path.join(siteRoot, 'dist', 'build.json'), { fingerprint: current, builtAt: new Date().toISOString() });
} else {
  const deployed = await live();
  const changed = process.env.FORCE === 'true' || current !== deployed;
  console.log(`site: ${current.slice(0, 12)}, live ${deployed?.slice(0, 12) ?? 'unknown'}: ${changed ? 'build' : 'nothing to build'}`);
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
}
