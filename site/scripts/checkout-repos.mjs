#!/usr/bin/env node
// Clone every repo in products.toml (archived products left out) into its product line's folder under the
// workspace root, and install its prek hooks. Never moves or changes an existing checkout: one found somewhere
// else under the root is reported and left there. Also reports org checkouts that products.toml doesn't list.
// Layout in scripts/lib/workspace.mjs.
//
//   mise run checkout [-- --check] [-- <root>]
//
// --check lists what's missing or misplaced, cloning nothing. Exits non-zero when any repo isn't in place.

import { execFile } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { ORG } from '../src/lib/hq-config.mjs';
import { expectedRepos, findCheckouts, workspaceRoot } from './lib/workspace.mjs';

const run = promisify(execFile);
const args = process.argv.slice(2);
const check = args.includes('--check');
const root = workspaceRoot(args.find((a) => !a.startsWith('--')));

const expected = expectedRepos(root);
const found = await findCheckouts(root);
const rel = (p) => path.relative(root, p);

let ok = 0;
let wrong = 0;
for (const r of expected) {
  const here = found.filter((c) => c.repo === r.name);
  if (here.some((c) => c.path === r.path)) {
    ok += 1;
    continue;
  }
  if (here.length) {
    wrong += 1;
    console.log(`${r.name}: checked out at ${here.map((c) => rel(c.path)).join(', ')}, expected ${rel(r.path)} (left in place)`);
    continue;
  }
  if (existsSync(r.path)) {
    wrong += 1;
    console.log(`${r.name}: ${rel(r.path)} exists but isn't a checkout of ${ORG.github}/${r.name}`);
    continue;
  }
  if (check) {
    wrong += 1;
    console.log(`${r.name}: not checked out (would clone to ${rel(r.path)})`);
    continue;
  }
  mkdirSync(path.dirname(r.path), { recursive: true });
  try {
    await run('gh', ['repo', 'clone', `${ORG.github}/${r.name}`, r.path, '--', '--quiet']);
  } catch (err) {
    wrong += 1;
    console.log(`${r.name}: clone failed: ${err.stderr?.trim() || err.message}`);
    continue;
  }
  ok += 1;
  let hooks = '';
  if (existsSync(path.join(r.path, '.pre-commit-config.yaml'))) {
    try {
      await run('prek', ['install'], { cwd: r.path });
      hooks = ', prek hooks installed';
    } catch (err) {
      hooks = `, prek install failed: ${err.stderr?.trim() || err.message}`;
    }
  }
  console.log(`${r.name}: cloned to ${rel(r.path)}${hooks}`);
}

const known = new Set(expected.map((r) => r.name));
for (const c of found) {
  if (c.repo && !known.has(c.repo)) console.log(`${rel(c.path)}: ${ORG.github}/${c.repo} isn't in products.toml, or its product is archived`);
}

console.log(`${ok} of ${expected.length} repos in place under ${root}`);
process.exit(wrong ? 1 : 0);
