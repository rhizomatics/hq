#!/usr/bin/env node
// Compares the Claude routines with the cadence entries in processes/, for the process audit (/process-audit).
//
//   node scripts/audit-routines.mjs <file>...
//
// Each file is a saved response from the routines API (RemoteTrigger `list` or `get`); anything before the JSON is
// skipped. Nothing is fetched or changed. Prints one line per problem, and names only: prompts aren't printed.
// Exits 1 if there are problems, a listing was cut short or routines came without job_config, so a partial view
// never looks clean.
//
// Checks enabled `hq:` routines against processes/README.md ("Scheduling") and their entries: name, persona, skills,
// schedule, model, environment, attached repos, last run, and files the prompt names. Then that each entry has
// one enabled routine, and lists disabled ones that may be orphans. Only routines named `hq:` are HQ's; the account's
// other routines aren't looked at (processes/README.md, "Scheduling").

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { CONFIG, ORG, REPOS } from '../src/lib/hq-config.mjs';
import { MODELS, ON_EVENT, personas, processes, processModel, routineName } from './lib/hq-docs.mjs';
import { hqRoot, privateRoot } from './lib/github.mjs';

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function load(files) {
  const routines = new Map();
  let complete = true;
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    const body = JSON.parse(text.slice(text.indexOf('{')));
    if (body.has_more) complete = false;
    for (const r of body.data ?? [body.trigger ?? body]) {
      if (!r.id || !r.name) throw new Error(`${f}: not a routine or a list of them`);
      routines.set(r.id, r);
    }
  }
  return { routines: [...routines.values()], complete };
}

// The cron an entry's heading and **When:** describe; null where they don't give one day (e.g. "Last Monday", which
// the weekly routine covers).
function expectedCron(e) {
  const time = e.fields.when?.match(/(\d{2}):(\d{2}) UTC/);
  if (!time) return null;
  const at = `${+time[2]} ${+time[1]}`;
  const day = e.day?.toLowerCase() ?? '';
  if (e.cadence === 'daily') return `${at} * * *`;
  if (e.cadence === 'weekly') return DAYS.includes(day) ? `${at} * * ${DAYS.indexOf(day)}` : null;
  if (e.cadence === 'monthly') return /^\d+/.test(day) ? `${at} ${parseInt(day, 10)} * *` : null;
  if (e.cadence !== 'quarterly') return null;
  const months = day.split('/').map((m) => MONTHS.indexOf(m.trim().slice(0, 3)) + 1);
  const range = e.fields.when.match(/(\d+)(?:st|nd|rd|th)(?:[–-](\d+)(?:st|nd|rd|th))?/);
  return range && months.every(Boolean) ? `${at} ${range[2] ? `${range[1]}-${range[2]}` : range[1]} ${months.join()} *` : null;
}

// Repos that may be attached though no product's (hq.toml [routines]).
const allowedRepos = CONFIG.settings.routines?.extra_repos ?? [];

const promptOf = (r) => r.derived_state?.prompt ?? '';
const skillsOf = (r) => [...new Set([...promptOf(r).matchAll(/\.claude\/skills\/([\w-]+)\/SKILL\.md/g)].map((m) => m[1]))];
const reposOf = (r) => (r.job_config?.ccr?.session_context?.sources ?? []).map((s) => s.git_repository?.url.replace(/\.git$/, '').replace(/^https:\/\/github\.com\//, '')).filter(Boolean);
const label = (r) => `"${r.name}" (${r.id})`;

function checkRoutine(r, entries, expectedRepos, environment, models) {
  const out = [];
  const [, persona, period] = r.name.match(/^hq: ([\w-]+) - (\w+)$/) ?? [];
  if (!persona) out.push('not named hq: <role> - <period>');

  const skills = skillsOf(r);
  if (!skills.length) out.push('its prompt names no skill');
  for (const s of skills) {
    const mine = entries.filter((e) => e.skill === s);
    if (!mine.length) out.push(`runs /${s}, which isn't a process`);
    else if (persona && !mine.some((e) => (e.fields.routine?.replace(/`/g, '') ?? routineName(e)) === r.name)) out.push(`runs /${s}, whose process says ${mine[0].fields.routine ?? routineName(mine[0])}`);
  }
  // London is accepted: the web app sets it and can't change it (processes/README.md).
  const tz = r.cron_expression?.match(/^CRON_TZ=(\S+)\s+/)?.[1];
  if (tz && !['UTC', 'Europe/London'].includes(tz)) out.push(`scheduled in ${tz}; the docs' times are UTC`);
  const cron = r.cron_expression?.replace(/^CRON_TZ=\S+\s+/, '');
  for (const e of entries.filter((x) => skills.includes(x.skill) && (!period || x.cadence === period))) {
    const want = expectedCron(e);
    if (want && cron !== want) out.push(`/${e.skill}: cron is "${cron}", the process says "${want}"`);
  }
  for (const a of new Set([...promptOf(r).matchAll(/\.claude\/agents\/([\w-]+)\.md/g)].map((m) => m[1]))) {
    if (persona && a !== persona) out.push(`its prompt uses the ${a} persona`);
  }
  // A routine runs on its processes' model: a **Model:** override, else the persona's default (processes/README.md).
  // check-hq makes a shared routine's processes agree. Effort isn't in the routine's config, so only the model is checked.
  // The Claude_Code_Remote connector lists routines without job_config: the model is in derived_state, and the
  // environment and attached repos aren't shown at all, so they're counted as not seen rather than as problems.
  const model = r.job_config?.ccr?.session_context?.model ?? r.derived_state?.model ?? '';
  const own = entries.filter((e) => skills.includes(e.skill) && (e.fields.routine?.replace(/`/g, '') ?? routineName(e)) === r.name);
  const want = own.length ? processModel(own[0], models).model : models[persona]?.model;
  if (persona && !(persona in models)) out.push(`${persona} isn't a persona in .claude/agents/`);
  else if (want && !MODELS.includes(want)) out.push(`its processes run on ${want}, which isn't a Claude routine's model`);
  else if (want && !model.includes(want)) out.push(`model is ${model || 'not set'}; its processes run on ${want}`);
  if (!r.job_config) return finish(r, out);
  if (r.job_config?.ccr?.environment_id !== environment) out.push('a different environment from most routines');

  const repos = reposOf(r);
  const missing = expectedRepos.filter((x) => !repos.includes(x));
  const extra = repos.filter((x) => !expectedRepos.includes(x) && !allowedRepos.includes(x));
  if (missing.length) out.push(`repos not attached: ${missing.join(', ')}`);
  if (extra.length) out.push(`repos attached that aren't a current product's: ${extra.join(', ')}`);

  return finish(r, out);
}

function finish(r, out) {
  for (const [, file] of promptOf(r).matchAll(/`?((?:\.\.\/)?[\w./-]+\.(?:md|toml))\b/g)) {
    if (file === 'SKILL.md') continue; // "read its SKILL.md"
    const at = file.replace(/^(\.\.\/)?hq-private\//, '');
    if (!existsSync(path.join(hqRoot, file)) && !existsSync(path.join(privateRoot, at))) out.push(`its prompt names ${file}, which doesn't exist`);
  }
  if (r.suspension_reason) out.push(`suspended: ${r.suspension_reason}`);
  const status = r.last_run?.status ?? '';
  if (/FAIL|ERROR/.test(status)) out.push(`its last run failed (${r.last_run.fired_at?.slice(0, 10)})`);
  return [...new Set(out)];
}

async function main() {
  const files = process.argv.slice(2);
  if (!files.length) throw new Error('usage: audit-routines.mjs <saved routines response>...');
  const { routines, complete } = load(files);
  const entries = await processes(hqRoot);
  const models = await personas(hqRoot);
  const expectedRepos = [...new Set(REPOS.filter((r) => !r.archived).map((r) => r.name).concat([ORG.hqRepo, ORG.privateRepo].filter(Boolean)).map((name) => `${ORG.github}/${name}`))];
  const hq = routines.filter((r) => r.name.startsWith('hq:'));
  const active = hq.filter((r) => r.enabled);
  const byEnv = Object.groupBy(active.filter((r) => r.job_config), (r) => r.job_config.ccr?.environment_id ?? '');
  const environment = Object.entries(byEnv).sort((a, b) => b[1].length - a[1].length)[0]?.[0];

  const problems = [];
  for (const r of active) problems.push(...checkRoutine(r, entries, expectedRepos, environment, models).map((p) => `${label(r)}: ${p}`));

  for (const skill of new Set(entries.map((e) => e.skill))) {
    const running = active.filter((r) => skillsOf(r).includes(skill));
    const off = hq.filter((r) => !r.enabled && skillsOf(r).includes(skill));
    if (running.length > 1) problems.push(`/${skill}: run by ${running.length} routines: ${running.map(label).join(', ')}`);
    if (running.length) continue;
    // A process run on an event is run by hand until its entry names a routine (processes/external_events.md).
    if (!off.length && entries.filter((e) => e.skill === skill).every((e) => e.cadence === ON_EVENT && !e.fields.routine)) continue;
    if (off.length) problems.push(`/${skill}: its only routine ${complete ? '' : 'seen '}is disabled: ${off.map(label).join(', ')}`);
    else problems.push(`/${skill}: ${complete ? 'no routine' : 'no routine seen (the listing is incomplete)'}`);
  }
  const notes = hq.filter((r) => !r.enabled).map((r) => `${label(r)}: disabled${r.ended_reason ? ` (${r.ended_reason})` : ''}`);

  for (const p of problems) console.log(p);
  if (notes.length) console.log(`\nDisabled hq: routines, possible orphans to delete:\n${notes.map((n) => `  ${n}`).join('\n')}`);
  const blind = active.filter((r) => !r.job_config).length;
  if (blind) console.log(`\nNot seen: environment and attached repos of ${blind} routine(s) listed without job_config (the Claude_Code_Remote connector doesn't return it)`);
  console.log(`\n${active.length} enabled hq: routines of ${hq.length} seen, ${new Set(entries.map((e) => e.skill)).size} skills in processes, ${problems.length} problem(s)`);
  if (!complete) console.log('INCOMPLETE: the listing was cut short, so routines may exist that were not checked');
  process.exit(problems.length || !complete || blind ? 1 : 0);
}

await main();
