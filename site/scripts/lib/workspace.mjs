// The maintainer's local workspace: where each repo in products.toml is checked out, and which checkouts are
// actually there. Used by `mise run checkout` and `mise run repo-health`.
//
// A repo's place is <root>/<line dir>/<repo>: the root is $HQ_WORKSPACE (default ~/Projects), the line dir is its
// line's `dir` in hq.toml (default the line's slug), and a repo named with a leading dot (.github) is checked out
// as dot_<rest> so it isn't hidden.

import { execFile } from 'node:child_process';
import { readdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { CONFIG, ORG, PRODUCTS } from '../../src/lib/hq-config.mjs';

const run = promisify(execFile);

// Folders under the root that hold forks, retired or throwaway checkouts, never the org's maintained repos
// (the same list as admin/sync-admin.sh).
const SKIP_DIRS = new Set(['clones', 'archive', 'experiments', 'node_modules', '.venv']);

export const workspaceRoot = (arg) => path.resolve(arg || process.env.HQ_WORKSPACE || path.join(os.homedir(), 'Projects'));

export const localName = (repo) => repo.replace(/^\./, 'dot_');

// Every repo of a non-archived product, with where it belongs.
export function expectedRepos(root) {
  const lineDir = new Map(CONFIG.lines.map((l) => [l.id, l.dir ?? l.id]));
  return PRODUCTS.filter((p) => p.lifecycle !== 'archived').flatMap((p) =>
    p.repos.map((name) => ({
      name,
      product: p,
      line: p.line,
      path: path.join(root, lineDir.get(p.line) ?? p.line ?? '', localName(name)),
    })),
  );
}

// `git` in a repo; resolves to trimmed stdout, or null when git fails.
export async function git(dir, ...args) {
  try {
    const { stdout } = await run('git', ['-C', dir, ...args], { maxBuffer: 16 * 1024 * 1024 });
    return stdout.trim();
  } catch {
    return null;
  }
}

// The org repo a remote URL points at, or null.
export function orgRepoOf(url) {
  const m = url?.match(/github\.com[:/]([^/]+)\/(.+?)(?:\.git)?\/?$/);
  return m && m[1].toLowerCase() === ORG.github.toLowerCase() ? m[2] : null;
}

// Git checkouts under the root (not descending into a checkout, nor into SKIP_DIRS), as [{ path, repo }] where
// repo is the org repo its origin points at, or null for anything else. Linked worktrees aren't checkouts:
// repo-health checks them from their main checkout.
export async function findCheckouts(root, maxDepth = 4) {
  const dirs = [];
  const walk = (dir, depth) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    const dotGit = entries.find((e) => e.name === '.git');
    if (dotGit) {
      if (dotGit.isDirectory()) dirs.push(dir); // a .git file is a linked worktree (or submodule), checked from its repo
      return;
    }
    if (depth >= maxDepth) return;
    for (const e of entries) if (e.isDirectory() && !SKIP_DIRS.has(e.name)) walk(path.join(dir, e.name), depth + 1);
  };
  walk(root, 0);
  return Promise.all(dirs.map(async (dir) => ({ path: dir, repo: orgRepoOf(await git(dir, 'remote', 'get-url', 'origin')) })));
}

// Run fn over items, at most `limit` at a time, keeping order.
export async function pool(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i], i);
      }
    }),
  );
  return out;
}
