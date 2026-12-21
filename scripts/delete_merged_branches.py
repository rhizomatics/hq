"""Delete branches already merged, across the org's public repos: python3 scripts/delete_merged_branches.py [--dry-run]
[repo ...] (or mise run delete-merged-branches). Run weekly by .github/workflows/branches.yml.

A branch goes when nothing is lost by deleting it (policies/products.md, "GitHub"; scripts_over_agents.md):
  - its head is the head of a merged pull request (squash and rebase merges included), or
  - its head is already in the default branch (the compare shows it 0 commits ahead).
Every other branch is left to the weekly project review (policies/project_standards.md, "Branches"): the default
branch, protected branches, branches with an open pull request, branches whose head is the default branch's tip (just
cut, about to get commits), KEEP below, and anything the API can't compare.

Needs `gh` and a token that may delete branches (GH_TOKEN): Contents read and write on the org's repos. Public repos
only, so the workflow's public log never names a private repo's branch. Prints one line per branch deleted, then a
summary."""
import argparse, json, os, subprocess, sys, tomllib
from urllib.parse import quote

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
KEEP = {'gh-pages', 'badges'}  # working branches that workflows publish to

ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
ap.add_argument('repos', nargs='*', help='only these repos (default: every public, unarchived repo of the org)')
ap.add_argument('--dry-run', action='store_true', help="say what would go, and delete nothing")
a = ap.parse_args()
org = tomllib.load(open(os.path.join(ROOT, 'hq.toml'), 'rb'))['org']['github']


def gh(route, method='GET', paginate=False):
    cmd = ['gh', 'api', '-X', method, route] + (['--paginate', '--slurp'] if paginate else [])
    out = subprocess.run(cmd, capture_output=True, text=True)
    if out.returncode:
        raise RuntimeError(out.stderr.strip() or f'gh api {route} failed')
    if not out.stdout.strip():
        return None
    data = json.loads(out.stdout)
    return [x for page in data for x in page] if paginate else data


repos = a.repos or [r['name'] for r in gh(f'orgs/{org}/repos?type=public&per_page=100', paginate=True)
                    if not r['archived'] and not r['fork']]
deleted, kept, failed = 0, 0, []
for name in sorted(repos):
    try:
        repo = gh(f'repos/{org}/{name}')
        default = repo['default_branch']
        branches = gh(f'repos/{org}/{name}/branches?per_page=100', paginate=True)
        if len(branches) <= 1:
            continue
        pulls = gh(f'repos/{org}/{name}/pulls?state=all&per_page=100', paginate=True)
        own = [p for p in pulls if (p['head'].get('repo') or {}).get('full_name') == f'{org}/{name}']
        open_heads = {p['head']['ref'] for p in own if p['state'] == 'open'}
        merged = {p['head']['sha']: p['number'] for p in own if p.get('merged_at')}
        tip = next((b['commit']['sha'] for b in branches if b['name'] == default), None)
    except RuntimeError as err:
        failed.append(f'{name}: {err}')
        continue
    for b in branches:
        ref, sha = b['name'], b['commit']['sha']
        if ref == default or b.get('protected') or ref in KEEP or ref in open_heads or sha == tip:
            kept += 1
            continue
        if sha in merged:
            why = f'merged in #{merged[sha]}'
        else:
            try:
                cmp = gh(f'repos/{org}/{name}/compare/{quote(default, safe="")}...{quote(ref, safe="")}')
            except RuntimeError:
                kept += 1  # e.g. no common history
                continue
            if cmp['ahead_by']:
                kept += 1
                continue
            why = f'already in {default}'
        if not a.dry_run:
            try:
                gh(f'repos/{org}/{name}/git/refs/heads/{quote(ref, safe="/")}', method='DELETE')
            except RuntimeError as err:
                failed.append(f'{name}: {ref}: {err}')
                continue
        deleted += 1
        print(f"{name}: {'would delete' if a.dry_run else 'deleted'} {ref} ({why})")

print(f"{'would delete' if a.dry_run else 'deleted'} {deleted} branches, left {kept} in {len(repos)} repos"
      + (f'; {len(failed)} failed' if failed else ''))
for f in failed:
    print(f'  {f}', file=sys.stderr)
sys.exit(1 if failed else 0)
