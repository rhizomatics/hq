#!/usr/bin/env node
// Health of the local checkouts of every repo in products.toml: git state, prek hooks, and the rules in
// policies/project_standards.md that a script can check without judgement (policies/scripts_over_agents.md).
// Fetches each repo first (only remote-tracking refs change), unless --offline.
//
//   mise run repo-health [-- --offline] [-- --fix] [-- <root>]
//
// --fix makes the safe local fixes: installs missing prek hooks (replacing legacy pre-commit ones),
// fast-forwards a clean branch that's only behind its upstream, prunes records of worktrees whose folder is gone,
// removes clean worktrees left idle on merged work (see checkWorktrees), and deletes branches whose remote branch is
// gone once they're provably merged (see isMerged). Everything else is reported, never changed.
// ✗ is a problem (exit 1); · is a note on work in progress, which doesn't fail the run.
// The admin files sync-admin keeps in step are checked by `mise run sync-admin -- --check`, which the
// repo-health task runs too.

import { execFile } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { ORG } from '../src/lib/hq-config.mjs';
import { expectedRepos, findCheckouts, git, pool, workspaceRoot } from './lib/workspace.mjs';

const run = promisify(execFile);
const args = process.argv.slice(2);
const offline = args.includes('--offline');
const fix = args.includes('--fix');
const root = workspaceRoot(args.find((a) => !a.startsWith('--')));

const read = (file) => {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return null;
  }
};
const lines = (s) => (s ? s.split('\n').filter(Boolean) : []);

// Hook ids every repo's .pre-commit-config.yaml has (policies/project_standards.md, "All Projects").
const REQUIRED_HOOKS = ['fix-spaces', 'gitleaks', 'check-yaml', 'codespell'];
const hasHook = (config, id) => new RegExp(`^\\s*-?\\s*id:\\s*['"]?${id}['"]?\\s*(#.*)?$`, 'm').test(config);

// The hook types prek installs: default_install_hook_types in the config, as a flow or block list.
function hookTypes(config) {
  const flow = config.match(/^default_install_hook_types:\s*\[([^\]]*)\]/m);
  if (flow) return flow[1].split(',').map((s) => s.trim().replace(/['"]/g, '')).filter(Boolean);
  const block = config.match(/^default_install_hook_types:\s*\n((?:\s+-\s*.+\n?)+)/m);
  if (block) return [...block[1].matchAll(/-\s*['"]?([\w-]+)/g)].map((m) => m[1]);
  return ['pre-commit'];
}

async function checkGit(dir, repo, out) {
  const gitDir = await git(dir, 'rev-parse', '--absolute-git-dir');
  const inProgress = {
    MERGE_HEAD: 'merge',
    'rebase-merge': 'rebase',
    'rebase-apply': 'rebase or am',
    CHERRY_PICK_HEAD: 'cherry-pick',
    REVERT_HEAD: 'revert',
    BISECT_LOG: 'bisect',
  };
  for (const [f, what] of Object.entries(inProgress)) if (existsSync(path.join(gitDir, f))) out.problem(`${what} in progress`);
  const conflicts = lines(await git(dir, 'diff', '--name-only', '--diff-filter=U'));
  if (conflicts.length) out.problem(`unresolved conflicts: ${conflicts.join(', ')}`);

  if (!offline && (await git(dir, 'fetch', '--quiet', '--prune', 'origin')) === null) out.problem('git fetch failed');

  const dirty = lines(await git(dir, 'status', '--porcelain'));
  if (dirty.length) out.note(`${dirty.length} uncommitted change(s)`);
  const stashes = lines(await git(dir, 'stash', 'list'));
  if (stashes.length) out.note(`${stashes.length} stash(es)`);

  const branch = await git(dir, 'symbolic-ref', '--quiet', '--short', 'HEAD');
  const defaultRef = (await git(dir, 'symbolic-ref', '--short', 'refs/remotes/origin/HEAD')) ?? 'origin/main';
  const defaultBranch = defaultRef.replace(/^origin\//, '');
  if (!branch) out.problem('detached HEAD');
  else {
    if (branch !== defaultBranch) out.note(`on branch ${branch}`);
    const counts = await git(dir, 'rev-list', '--left-right', '--count', 'HEAD...@{u}');
    if (counts === null) out.note(`${branch} has no upstream (never pushed?)`);
    else {
      const [ahead, behind] = counts.split(/\s+/).map(Number);
      if (ahead && behind) out.problem(`${branch} has diverged from its upstream: ${ahead} ahead, ${behind} behind`);
      else if (ahead) out.note(`${branch} has ${ahead} unpushed commit(s)`);
      else if (behind) {
        if (fix && !dirty.length && (await git(dir, 'merge', '--ff-only', '--quiet', '@{u}')) !== null)
          out.fixed(`fast-forwarded ${branch} by ${behind} commit(s)`);
        else out.problem(`${branch} is ${behind} commit(s) behind its upstream${dirty.length ? '' : ' (--fix fast-forwards)'}`);
      }
    }
  }
  if (branch && branch !== defaultBranch && (await git(dir, 'rev-parse', '--verify', '--quiet', defaultBranch)) !== null) {
    const stale = Number(await git(dir, 'rev-list', '--count', `${defaultBranch}..${defaultRef}`));
    if (stale) out.note(`local ${defaultBranch} is ${stale} commit(s) behind ${defaultRef}`);
  }

  // Before the gone branches: git won't delete a branch a worktree still has checked out.
  await checkWorktrees(dir, repo, defaultRef, out);

  const gone = lines(await git(dir, 'for-each-ref', '--format=%(refname:short) %(upstream:track)', 'refs/heads'))
    .filter((l) => l.endsWith('[gone]'))
    .map((l) => l.split(' ')[0]);
  const deleted = [];
  if (fix) {
    for (const b of gone) {
      if (b !== branch && (await isMerged(dir, repo, b, defaultRef)) && (await git(dir, 'branch', '-D', b)) !== null) deleted.push(b);
    }
    if (deleted.length) out.fixed(`deleted merged branch(es) whose remote branch is gone: ${deleted.join(', ')}`);
  }
  const left = gone.filter((b) => !deleted.includes(b));
  if (left.length)
    out.problem(
      `branch(es) whose remote branch is gone: ${left.join(', ')}${fix ? ' (not provably merged: check, then git branch -D)' : ' (--fix deletes the merged ones)'}`,
    );
}

// Linked worktrees (agent sessions leave them behind, in .claude/worktrees or a temp folder). A record whose folder
// is gone is pruned. A worktree idle for WORKTREE_IDLE_DAYS is dead when nothing in it would be lost: no uncommitted
// or untracked files, and HEAD provably merged (isMerged); --fix removes it (git refuses if it has changed since).
// One idle that long with work in it is a note. Idle is since the last commit, checkout, reflog entry or index write
// in it, so a worktree a session is still using is left alone. Locked worktrees are skipped.
const WORKTREE_IDLE_DAYS = 7;

async function checkWorktrees(dir, repo, defaultRef, out) {
  const entries = ((await git(dir, 'worktree', 'list', '--porcelain')) ?? '')
    .split(/\n\n+/)
    .slice(1) // the main worktree
    .map((block) => Object.fromEntries(lines(block).map((l) => [l.split(' ')[0], l.slice(l.indexOf(' ') + 1)])));
  const show = (wt) => {
    const rel = path.relative(dir, wt.worktree);
    const where = rel.startsWith('..') ? wt.worktree.replace(os.homedir(), '~') : rel;
    return `${where} (${wt.branch ? wt.branch.replace('refs/heads/', '') : `detached at ${wt.HEAD.slice(0, 7)}`})`;
  };

  const prunable = entries.filter((wt) => 'prunable' in wt && !('locked' in wt));
  if (prunable.length) {
    if (fix && (await git(dir, 'worktree', 'prune')) !== null)
      out.fixed(`pruned ${prunable.length} worktree record(s) whose folder is gone`);
    else out.problem(`${prunable.length} worktree record(s) whose folder is gone: ${prunable.map(show).join(', ')} (--fix prunes)`);
  }

  const dead = [];
  const idle = [];
  for (const wt of entries.filter((e) => !('prunable' in e) && !('locked' in e) && !('bare' in e))) {
    const wtGit = await git(wt.worktree, 'rev-parse', '--absolute-git-dir');
    const touched = ['HEAD', 'index', 'logs/HEAD'].map((f) => {
      try {
        return statSync(path.join(wtGit, f)).mtimeMs;
      } catch {
        return 0;
      }
    });
    const committed = Number(await git(wt.worktree, 'log', '-1', '--format=%ct')) * 1000 || 0;
    const days = Math.floor((Date.now() - Math.max(committed, ...touched)) / 86_400_000);
    if (days < WORKTREE_IDLE_DAYS) continue;
    const clean = (await git(wt.worktree, '--no-optional-locks', 'status', '--porcelain')) === ''; // no index refresh, which would reset its idle time
    const merged = clean && (await isMerged(dir, repo, wt.branch?.replace('refs/heads/', '') ?? wt.HEAD, defaultRef));
    (merged ? dead : idle).push({ wt, days });
  }

  const removed = [];
  if (fix) for (const { wt } of dead) if ((await git(dir, 'worktree', 'remove', wt.worktree)) !== null) removed.push(wt);
  if (removed.length) out.fixed(`removed merged worktree(s) idle ${WORKTREE_IDLE_DAYS}+ days: ${removed.map(show).join(', ')}`);
  const left = dead.filter(({ wt }) => !removed.includes(wt));
  if (left.length)
    out.problem(
      `dead worktree(s), clean and merged: ${left.map(({ wt, days }) => `${show(wt)} idle ${days}d`).join(', ')}${fix ? ' (git worktree remove failed)' : ' (--fix removes)'}`,
    );
  if (idle.length)
    out.note(
      `worktree(s) idle ${WORKTREE_IDLE_DAYS}+ days with unmerged or uncommitted work: ${idle.map(({ wt, days }) => `${show(wt)} idle ${days}d`).join(', ')}`,
    );
}

// A branch is safe to delete when its tip is in the default branch, or in the final head of a merged PR from it
// (a squash merge leaves no ancestry to check against main, and the PR often gained commits after the last local
// push; GitHub keeps that head as pull/<n>/head), or when merging it into the default branch would change nothing
// (its work landed some other way, and nothing of it is left to lose; merge-tree works in memory). Anything else
// may hold work that was never merged.
async function isMerged(dir, repo, b, defaultRef) {
  const tip = await git(dir, 'rev-parse', b);
  if ((await git(dir, 'merge-base', '--is-ancestor', tip, defaultRef)) !== null) return true;
  const mergedTree = await git(dir, 'merge-tree', '--write-tree', defaultRef, tip); // null on a conflict
  if (mergedTree && mergedTree === (await git(dir, 'rev-parse', `${defaultRef}^{tree}`))) return true;
  // The files it changed were, at some commit on the default branch, exactly as the branch has them: it landed,
  // and the default branch has moved on since (a later rewrite would make a merge re-add the old version).
  const base = await git(dir, 'merge-base', tip, defaultRef);
  const changed = base ? lines(await git(dir, 'diff', '--name-only', base, tip)) : [];
  if (changed.length) {
    for (const c of lines(await git(dir, 'rev-list', '--first-parent', '--max-count=500', `${base}..${defaultRef}`)))
      if ((await git(dir, 'diff', '--quiet', tip, c, '--', ...changed)) !== null) return true;
  }
  let merged;
  try {
    const { stdout } = await run('gh', [
      'api',
      `repos/${ORG.github}/${repo}/pulls?state=closed&head=${ORG.github}:${encodeURIComponent(b)}&per_page=100`,
      '--jq',
      '[.[] | select(.merged_at != null) | {number, sha: .head.sha}]',
    ]);
    merged = JSON.parse(stdout);
  } catch {
    return false;
  }
  for (const { number, sha } of merged) {
    if (sha === tip) return true;
    if ((await git(dir, 'cat-file', '-e', `${sha}^{commit}`)) === null && (await git(dir, 'fetch', '--quiet', 'origin', `pull/${number}/head`)) === null)
      continue;
    if ((await git(dir, 'merge-base', '--is-ancestor', tip, sha)) !== null) return true;
  }
  return false;
}

async function checkHooks(dir, config, out) {
  if (config === null) return; // reported under policy
  const hooksPath = await git(dir, 'config', '--get', 'core.hooksPath');
  if (hooksPath) {
    out.problem(`core.hooksPath is ${hooksPath}, so prek's hooks in .git/hooks don't run (git config --unset core.hooksPath)`);
    return;
  }
  const hooksDir = path.join(await git(dir, 'rev-parse', '--path-format=absolute', '--git-common-dir'), 'hooks');
  const missing = [];
  const legacy = [];
  const custom = [];
  for (const type of hookTypes(config)) {
    const text = read(path.join(hooksDir, type));
    if (text === null) missing.push(type);
    else if (/generated by prek/i.test(text)) continue;
    else if (/generated by pre-commit/i.test(text)) legacy.push(type);
    else custom.push(type);
  }
  const leftovers = (existsSync(hooksDir) ? readdirSync(hooksDir) : []).filter((f) => f.endsWith('.legacy'));
  if (custom.length) out.problem(`hook(s) not installed by prek: ${custom.join(', ')} (check, then prek install -f)`);
  if (leftovers.length) out.problem(`hooks left over from a migration in .git/hooks: ${leftovers.join(', ')}`);
  if (!missing.length && !legacy.length) return;
  const what = [
    missing.length && `prek hook(s) not installed: ${missing.join(', ')}`,
    legacy.length && `legacy pre-commit hook(s): ${legacy.join(', ')}`,
  ].filter(Boolean).join('; ');
  if (fix && !custom.length) {
    try {
      await run('prek', ['install', '--force'], { cwd: dir });
      out.fixed(`${what}: prek install --force`);
      return;
    } catch (err) {
      out.problem(`${what}; prek install failed: ${err.stderr?.trim() || err.message}`);
      return;
    }
  }
  out.problem(`${what}${custom.length ? '' : ' (--fix installs)'}`);
}

async function checkPolicy(r, dir, config, out) {
  const has = (f) => existsSync(path.join(dir, f));
  const python = has('pyproject.toml');
  const pythonCode = lines(await git(dir, 'ls-files', '*.py')).length > 0; // bandit has nothing to scan without it

  if (config === null) out.problem('no .pre-commit-config.yaml (prek configured, local hooks installed)');
  else {
    const want = [...REQUIRED_HOOKS, ...(pythonCode ? ['bandit'] : [])];
    const lacking = want.filter((id) => !hasHook(config, id));
    if (lacking.length) out.problem(`.pre-commit-config.yaml lacks hook(s): ${lacking.join(', ')}`);
    if (has('properdocs.yml') && !hasHook(config, 'optimize-png'))
      out.problem('no optimize-png hook to compress docs PNGs (policies/docs_toolchain.md)');
  }

  const mise = read(path.join(dir, 'mise.toml'));
  if (mise === null) out.problem('no mise.toml (tooling managed by mise)');
  else if (!/^\s*minimum_release_age\s*=/m.test(mise)) out.problem('mise.toml has no minimum_release_age cooldown');

  if (python) {
    if (!has('uv.lock')) out.problem('pyproject.toml without uv.lock');
    const pyproject = read(path.join(dir, 'pyproject.toml'));
    if (!/^\s*exclude-newer\s*=/m.test(pyproject) && !/^\s*exclude-newer\s*=/m.test(read(path.join(dir, 'uv.toml')) ?? ''))
      out.problem('no uv cooldown: exclude-newer in [tool.uv]');
    if (pythonCode && !/^\s*line-length\s*=\s*120\s*$/m.test(pyproject))
      out.problem('ruff line-length isn\'t 120 (policies/project_standards.md)');
  }
  if (has('package.json') && !has('package-lock.json')) out.problem('package.json without package-lock.json');
  if (has('mkdocs.yml')) out.problem('mkdocs.yml present (properdocs.yml only, policies/docs_toolchain.md)');
  if (/^\s*-\s*optimize\s*$/m.test(read(path.join(dir, 'properdocs.yml')) ?? ''))
    out.problem('properdocs.yml uses the optimize plugin (PNGs are compressed at commit, policies/docs_toolchain.md)');
  const properdocs = read(path.join(dir, 'properdocs.yml'));
  if (properdocs !== null) {
    const policy = 'policies/docs_toolchain.md';
    const shared = [
      'docs_hooks/child_pills.py', 'docs_hooks/external_links.py', 'docs_hooks/root_includes.py',
      'docs_hooks/serve_link_check.py', 'assets/stylesheets/shared.css',
    ];
    const unused = shared.filter((f) => !properdocs.includes(f));
    // sync-admin copies these files in but never edits properdocs.yml, so running it again won't clear this.
    if (unused.length)
      out.problem(`properdocs.yml doesn't use the shared ${unused.join(', ')}: list it under hooks:/extra_css: (sync-admin copies the files, never wires them in; ${policy})`);
    if (has('docs/developer/design')) out.problem('docs/developer/design/ still there (policies/design.md)');
    if (/homepage-copier/.test(properdocs)) out.problem(`properdocs.yml uses mkdocs-homepage-copier (${policy})`);
    const wrappers = ['docs/index.md', 'docs/changelog.md'].filter((f) => !has(f));
    if (wrappers.length) out.problem(`no ${wrappers.join(' or ')} (${policy})`);
    // Top level sections only: deeper ones, such as RFCs, may list their pages another way.
    const unlisted = lines(await git(dir, 'ls-files', 'docs/*/index.md'))
      .filter((f) => f.split('/').length === 3 && /\{\{\s*pagetree/.test(read(path.join(dir, f)) ?? ''));
    if (unlisted.length) out.problem(`pagetree rather than child_pills on ${unlisted.join(', ')} (policies/docs.md)`);
  }

  const skip = read(path.join(dir, '.github', 'admin-skip')) ?? '';
  const dependabot = read(path.join(dir, '.github', 'dependabot.yml'));
  if (dependabot === null) {
    if (!/admin-dependabot-automerge\.yml/.test(skip)) out.problem('no .github/dependabot.yml');
  } else {
    for (const block of dependabot.split(/^(?=[ \t]*-[ \t]*package-ecosystem:)/m).slice(1)) {
      const dirName = block.match(/director(?:y|ies):\s*['"]?([^'"\n]+)/)?.[1].trim();
      const eco = block.match(/package-ecosystem:\s*['"]?([\w-]+)/)[1];
      const label = `${eco}${dirName && dirName !== '/' ? ` (${dirName})` : ''}`;
      if (!/^\s*cooldown:/m.test(block)) out.problem(`dependabot ${label}: no cooldown`);
      if (['pip', 'uv', 'npm'].includes(eco) && !/versioning-strategy:\s*increase-if-necessary/.test(block))
        out.problem(`dependabot ${label}: versioning-strategy isn't increase-if-necessary (floors stay put)`);
    }
  }

  const badgeExempt = [ORG.hqRepo, '.github', ORG.privateRepo].includes(r.name) || !r.product.public;
  if (!badgeExempt && !/badge-managed-by-hq\.svg/.test(read(path.join(dir, 'README.md')) ?? ''))
    out.problem('README has no "managed by hq" badge');

  if (r.product.significance === 'major' && r.name === r.product.repos[0]) {
    // Anywhere under docs/, as the site's Design Process page finds them (scripts/build-design.mjs).
    const docs = lines(await git(dir, 'ls-files', 'docs')).map((f) => path.basename(f));
    const design = ['design_principles.md', 'roadmap.md'].filter((f) => !docs.includes(f));
    if (design.length) out.problem(`major product without ${design.join(' or ')} under docs/ (policies/design.md)`);
  }

  if (has('.claude')) {
    if (has('.claude/settings.local.json') && (await git(dir, 'check-ignore', '-q', '.claude/settings.local.json')) === null)
      out.problem('.claude/settings.local.json isn\'t gitignored');
    if ((await git(dir, 'check-ignore', '-q', '--no-index', '.claude/settings.json')) !== null)
      out.problem('all of .claude/ is gitignored (ignore only settings.local.json)');
  }
}

const expected = expectedRepos(root);
const found = await findCheckouts(root);
const targets = expected.flatMap((r) => found.filter((c) => c.repo === r.name).map((c) => ({ ...r, dir: c.path })));
const missing = expected.filter((r) => !found.some((c) => c.repo === r.name));

const results = await pool(targets, 8, async (r) => {
  const items = [];
  const out = {
    problem: (m) => items.push(['✗', m]),
    note: (m) => items.push(['·', m]),
    fixed: (m) => items.push(['✓', m]),
  };
  const config = read(path.join(r.dir, '.pre-commit-config.yaml'));
  await checkGit(r.dir, r.name, out);
  await checkHooks(r.dir, config, out);
  await checkPolicy(r, r.dir, config, out);
  return { r, items };
});

let failing = 0;
let clean = 0;
for (const { r, items } of results) {
  if (!items.length) {
    clean += 1;
    continue;
  }
  if (items.some(([k]) => k === '✗')) failing += 1;
  console.log(path.relative(root, r.dir));
  for (const [k, m] of items) console.log(`  ${k} ${m}`);
}
if (missing.length) console.log(`not checked out (mise run checkout): ${missing.map((r) => r.name).join(', ')}`);
console.log(`${targets.length} checkouts: ${failing} with problems, ${clean} clean${offline ? ' (not fetched)' : ''}`);
process.exit(failing ? 1 : 0);
