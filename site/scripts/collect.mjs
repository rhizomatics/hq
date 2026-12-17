#!/usr/bin/env node
// Runs the scripts that gather data from APIs, so the site build only reads files. Used by
// .github/workflows/collect.yml.
//
//   node scripts/collect.mjs                   runs what's due (the scheduled runs)
//   node scripts/collect.mjs all               runs everything
//   node scripts/collect.mjs daily design      runs a cadence, named jobs, or both
//   node scripts/collect.mjs site              runs the jobs whose data isn't in git (Actions state, design), for local
//                                              builds
//   node scripts/collect.mjs missing           runs the ones of those with no data yet, or with data written by an
//                                              older version of their script (the site build's fallback)
//
// "Due" goes by when a job last succeeded, not by the clock, because GitHub starts scheduled runs hours late and
// drops some. A failed or missed job is picked up by the next run:
//   intraday  every run
//   daily     not yet run today (UTC), or today's run left gaps (notes in its data)
//   weekly    not yet run this ISO week (none at present)
// A job whose script has changed since its data was written is due whatever its cadence, so a page never reads
// data in an older format from the cache.
//
// Each job's last success is kept in src/data/collected.json, which travels with its data in the Actions cache.
// Exits 1 if any job failed, after running the others.
//
// Tokens: GITHUB_TOKEN (or GH_TOKEN) for the public data; STATS_TOKEN and GOATCOUNTER_TOKEN go to the stats
// snapshot only. Without STATS_TOKEN the snapshot uses GITHUB_TOKEN, and records traffic as errors.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { hqRoot, readCollected, recordCollected, siteRoot } from './lib/github.mjs';

const script = (name, ...args) => [process.execPath, [path.join('scripts', name), ...args]];

const JOBS = {
  // hq-stats' Actions state (`[stats] current` in hq.toml): only what's new since the last run, from the file the
  // Actions cache keeps between runs.
  actions: {
    every: 'intraday',
    run: ['npx', ['--no-install', 'hq-stats', 'collect', '--current', '--config', '..']],
    out: 'data/stats/current/actions.json',
  },
  design: { every: 'daily', run: script('build-design.mjs'), out: 'site/src/data/design.json' },
  stats: {
    every: 'daily',
    notBefore: 4, // UTC hour: registries publish yesterday's figures overnight
    run: ['npx', ['--no-install', 'hq-stats', 'collect', '--config', '..']],
    done: (today) => existsSync(path.join(hqRoot, 'data', 'stats', `${today}.json`)),
  },
};
const CADENCES = ['intraday', 'daily', 'weekly'];

const day = (d) => d.toISOString().slice(0, 10);
const monday = (d) => day(new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 86_400_000));

const outFile = (name) => path.join(hqRoot, JOBS[name].out);

// The hash of the script that writes a job's data, for the jobs run from scripts/.
function scriptHash(name) {
  const [cmd, args] = JOBS[name].run;
  if (cmd !== process.execPath) return null;
  return createHash('sha256').update(readFileSync(path.join(siteRoot, args[0]))).digest('hex').slice(0, 16);
}
const stale = (name, collected) => Boolean(JOBS[name].out && scriptHash(name) && collected.scripts?.[name] !== scriptHash(name));

function hasGaps(name) {
  return JOBS[name].out ? !existsSync(outFile(name)) || JSON.parse(readFileSync(outFile(name), 'utf8')).notes?.length > 0 : false;
}

function isDue(name, now, collected) {
  const job = JOBS[name];
  if (job.notBefore && now.getUTCHours() < job.notBefore) return false;
  if (job.done) return !job.done(day(now));
  if (job.every === 'intraday' || !collected[name] || hasGaps(name) || stale(name, collected)) return true;
  const last = new Date(collected[name]);
  return job.every === 'weekly' ? monday(last) !== monday(now) : day(last) !== day(now);
}

function select(args, now, collected) {
  const names = Object.keys(JOBS);
  if (!args.length) return names.filter((n) => isDue(n, now, collected));
  const chosen = new Set();
  for (const a of args) {
    if (a === 'all') names.forEach((n) => chosen.add(n));
    else if (a === 'site') names.filter((n) => JOBS[n].out).forEach((n) => chosen.add(n));
    else if (a === 'missing') names.filter((n) => JOBS[n].out && (!existsSync(outFile(n)) || stale(n, collected))).forEach((n) => chosen.add(n));
    else if (CADENCES.includes(a)) names.filter((n) => JOBS[n].every === a).forEach((n) => chosen.add(n));
    else if (JOBS[a]) chosen.add(a);
    else throw new Error(`unknown job "${a}" (all, site, missing, ${[...CADENCES, ...names].join(', ')})`);
  }
  return names.filter((n) => chosen.has(n));
}

function envFor(name) {
  const { STATS_TOKEN, GOATCOUNTER_TOKEN, ...env } = process.env;
  if (name !== 'stats') return env;
  return { ...env, ...(STATS_TOKEN && { GITHUB_TOKEN: STATS_TOKEN }), ...(GOATCOUNTER_TOKEN && { GOATCOUNTER_TOKEN }) };
}

async function main() {
  const jobs = select(process.argv.slice(2), new Date(), await readCollected());
  console.log(`collect: ${jobs.join(', ') || 'nothing due'}`);
  if (!jobs.length) return;
  if (!process.env.GITHUB_TOKEN && !process.env.GH_TOKEN) throw new Error('needs GITHUB_TOKEN (or GH_TOKEN)');
  const failed = [];
  for (const name of jobs) {
    const [cmd, args] = JOBS[name].run;
    const res = spawnSync(cmd, args, { cwd: siteRoot, env: envFor(name), stdio: 'inherit' });
    if (res.status === 0) await recordCollected(name, scriptHash(name));
    else failed.push(name);
  }
  if (failed.length) {
    console.error(`collect: failed: ${failed.join(', ')}`);
    process.exit(1);
  }
}

await main();
