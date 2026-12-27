"""The weekly report on what the org uses of GitHub's limits, and an hq issue when one is close:
python3 scripts/resource_report.py [--data FILE] [--issues [--dry-run]]

Reads hq-private's data/resources.json (its scripts/collect_resources.py) and the limits in [resources] of hq.toml.
Without options, writes reports/resources/current.md. The report is public, so only repos in the latest data/stats snapshot,
which holds public ones only, are named or counted; the rest get one line that says whether they're inside their allowance.
With --issues, files an issue in the private repo for each limit reached instead, once: not while one is open for it, nor for
28 days after it's closed, nor when `accepted` in [resources] lists it. --dry-run prints them."""
import argparse, datetime as D, glob, json, os, re, subprocess, sys, tomllib

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
MARKER = re.compile(r'<!--\s*hq:resource\s+(\S+)\s*-->')
GB = 1024 ** 3
STALE_DAYS = 3
QUIET_DAYS = 28

def load(name):
    with open(os.path.join(ROOT, name), 'rb') as f:
        return tomllib.load(f)

def public_repos():
    with open(sorted(glob.glob(os.path.join(ROOT, 'data', 'stats', '20*.json')))[-1], encoding='utf-8') as f:
        return {r['name'] for r in json.load(f)['org_repos']}

def minutes(repos, wanted):
    return {r: sum(skus.values()) for r, skus in repos.items() if wanted(r)}

def whole_weeks(data, today):
    """The weeks that are over, oldest first"""
    y, w, _ = today.isocalendar()
    return [k for k in sorted(data['weeks']) if k < f'{y}-W{w:02d}']

def queue(data, today):
    """The last 7 days read, and what share of their jobs waited over a minute"""
    since = (today - D.timedelta(days=7)).isoformat()
    days = {d: j for d, j in data.get('jobs', {}).items() if d >= since}
    jobs = sum(j['jobs'] for j in days.values())
    return days, jobs, sum(j.get('waited_1m', 0) for j in days.values()) / jobs if jobs else 0

def gaps(data, now):
    out = []
    for part in ('usage', 'caches', 'jobs'):
        last, error = data['collected'].get(part), data['errors'].get(part)
        old = not last or now - D.datetime.fromisoformat(last.replace('Z', '+00:00')) > D.timedelta(days=STALE_DAYS)
        if old:
            out.append((part, f"{part}: {'last read ' + last[:10] if last else 'never read'}{f' ({error})' if error else ''}"))
    return out

def reached(data, limits, public, now):
    """Each limit that's close or reached: key, issue title, what it means"""
    today, month, warn = now.date(), now.strftime('%Y-%m'), limits['warn_at']
    out = []
    _, jobs, share = queue(data, today)
    if share >= limits['queued_share']:
        out.append(('queue', f'Actions jobs are queueing ({share:.0%} waited over a minute)',
                    f"{share:.0%} of the last week's {jobs:,} jobs waited over a minute for a runner. The org can run "
                    f"{limits['concurrent_jobs']} at once."))
    for repo, size in data['caches'].items():
        if size >= warn * limits['cache_gb'] * GB:
            out.append((f'cache:{repo}', f"{repo}'s Actions cache is at {size / GB:.1f} GB of {limits['cache_gb']} GB",
                        'GitHub removes the oldest caches above the limit, so builds that relied on them get slower.'))
    used = sum(minutes(data['months'].get(month, {}), lambda r: r not in public).values())
    if used >= warn * limits['private_minutes']:
        out.append(('private-minutes', f"private repos have used {used:,} of {limits['private_minutes']:,} Actions minutes this month",
                    'Once the allowance is gone, their workflows stop until next month, or are charged for.'))
    cost = sum(data['cost'].get(month, {}).values())
    if cost >= limits['monthly_cost']:
        out.append(('cost', f'GitHub has charged ${cost:.2f} this month',
                    f"By product: {', '.join(f'{p} ${v:.2f}' for p, v in data['cost'][month].items())}."))
    for part, text in gaps(data, now):
        out.append((f'data:{part}', f'resource figures are out of date ({part})',
                    f"{text}. The GitHub snapshot workflow's log says why."))
    return out

def report(data, limits, public, now):
    today, month = now.date(), now.strftime('%Y-%m')
    weeks = whole_weeks(data, today)
    is_public = lambda r: r in public
    days, jobs, share = queue(data, today)
    known = set(limits.get('accepted', []))
    lines = ['---', f'updated: {today}', '---', '# GitHub resource use', '']
    found = [(k, t) for k, t, _ in reached(data, limits, public, now) if k != 'private-minutes' and
             (not k.startswith('cache:') or k[6:] in public)]
    lines += [f"- **{t}**{' (known)' if k in known else ''}" for k, t in found] or ['Nothing is close to a limit.']
    private = sum(minutes(data['months'].get(month, {}), lambda r: not is_public(r)).values())
    inside = private < limits['warn_at'] * limits['private_minutes']
    lines += ['', '## Queueing', '']
    if days:
        lines += [f"{share:.0%} of {jobs:,} jobs waited over a minute. The org can run {limits['concurrent_jobs']} jobs at once.", '',
                  '| Day | Jobs | Most at once | Half waited under | 90% waited under | Longest | Over 1 minute | Over 5 |',
                  '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |']
        for d, j in sorted(days.items()):
            lines.append(f"| {d} | {j['jobs']:,} | " + (f"{j['peak_running']} | {j['median_wait']}s | {j['p90_wait']}s | "
                         f"{j['longest_wait']}s | {j['waited_1m']:,} | {j['waited_5m']:,} |" if j['jobs'] else '| | | | | |'))
    else:
        lines.append('No figures yet.')
    lines += ['', '## Actions minutes', '', 'Free for public repos, so a rise costs nothing by itself, but busy repos fill the job queue.', '']
    if weeks:
        last, before = weeks[-1], weeks[-5:-1]
        now_, past = minutes(data['weeks'][last], is_public), [minutes(data['weeks'][w], is_public) for w in before]
        mean = lambda r: sum(p.get(r, 0) for p in past) / len(past) if past else 0
        total, total_mean = sum(now_.values()), sum(sum(p.values()) for p in past) / len(past) if past else 0
        lines += [f'| Repo | {last} | Average of the {len(past)} weeks before | Change |', '| --- | ---: | ---: | ---: |']
        change = lambda n, m: f'{n / m - 1:+.0%}' if m else 'new'
        lines.append(f'| **All public repos** | {total:,} | {total_mean:,.0f} | {change(total, total_mean)} |')
        for r, n in sorted(now_.items(), key=lambda x: -x[1])[:10]:
            lines.append(f'| {r} | {n:,} | {mean(r):,.0f} | {change(n, mean(r))} |')
    lines += ['', f"Private repos are {'well inside' if inside else 'close to or over'} their monthly allowance."]
    lines += ['', '## Caches', '', f"The largest, of {limits['cache_gb']} GB a repo:", '', '| Repo | GB |', '| --- | ---: |']
    caches = sorted(((s, r) for r, s in data['caches'].items() if is_public(r)), reverse=True)
    lines += [f'| {r} | {s / GB:.1f} |' for s, r in caches[:5]]
    cost = data['cost'].get(month, {})
    lines += ['', '## Charges', '', f"{month}: " + (', '.join(f'{p} ${v:.2f}' for p, v in cost.items()) or 'none') + '.']
    late = gaps(data, now)
    if late:
        lines += ['', '## Gaps', ''] + [f'- {t}' for _, t in late]
    return '\n'.join(lines) + '\n'

def gh(*args):
    out = subprocess.run(['gh', *args], capture_output=True, text=True)
    if out.returncode:
        sys.exit(out.stderr.strip())
    return out.stdout

def file_issues(found, org, now, dry_run):
    repo = f"{org['github']}/{org['private_repo']}"
    issues = [i for page in json.loads(gh('api', '--paginate', '--slurp', f'repos/{repo}/issues?state=all&labels=github&per_page=100'))
              for i in page]
    recent = (now - D.timedelta(days=QUIET_DAYS)).isoformat()
    raised = {k for i in issues if i['state'] == 'open' or i['closed_at'] >= recent for k in MARKER.findall(i.get('body') or '')}
    for key, title, why in found:
        if key in raised:
            continue
        body = (f"<!-- hq:resource {key} -->\n{why}\n\nFigures: [GitHub resource use]({org['site_url']}/reports/resources/current/), "
                "weekly. If this is known and being dealt with, add "
                f"`{key}` to `accepted` in `[resources]` in hq's `hq.toml`, and it won't be raised again.\n")
        print(('would file: ' if dry_run else 'filed: ') + title)
        if not dry_run:
            gh('issue', 'create', '-R', repo, '--title', f'org: {title}', '--body', body, '--label', 'github,org',
               '--assignee', org['maintainers'][0])

def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    config = load('hq.toml')
    org, limits = config['org'], config['resources']
    ap.add_argument('--data', default=os.path.join(ROOT, '..', org['private_repo'], 'data', 'resources.json'))
    ap.add_argument('--issues', action='store_true')
    ap.add_argument('--dry-run', action='store_true')
    a = ap.parse_args()
    with open(a.data, encoding='utf-8') as f:
        data = json.load(f)
    now, public = D.datetime.now(D.timezone.utc), public_repos()
    if a.issues:
        known = set(limits.get('accepted', []))
        file_issues([r for r in reached(data, limits, public, now) if r[0] not in known], org, now, a.dry_run)
        return
    out = os.path.join(ROOT, 'reports', 'resources', 'current.md')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8') as f:
        f.write(report(data, limits, public, now))

if __name__ == '__main__':
    main()
