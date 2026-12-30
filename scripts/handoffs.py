"""Open handoff issues in hq-private, oldest first: python3 scripts/handoffs.py [persona] [--older-than DAYS]
(or mise run handoffs). Reads the `<!-- hq:handoff <source> <persona> -->` marker ("Handing off to a persona" in
AGENTS.md) from every open issue, labelled `handoff` or not, so a missing label doesn't hide one. Handoffs
to a machine (`@<machine>`) are left out unless it's named or --all is given: only a session there can do them. One line each:
number, age in days, persona, title, URL. Prints nothing when there are none."""
import argparse, datetime as D, json, os, re, subprocess, sys, tomllib

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
MARKER = re.compile(r'<!--\s*hq:handoff\s+(\S+)\s+(\S+)\s*-->')

ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
ap.add_argument('persona', nargs='?', help='only handoffs naming this persona')
ap.add_argument('--older-than', type=float, default=0, metavar='DAYS', help='only handoffs at least this old')
ap.add_argument('--all', action='store_true', help='with handoffs to machines (@<machine>) too')
a = ap.parse_args()

org = tomllib.load(open(os.path.join(ROOT, 'hq.toml'), 'rb'))['org']
out = subprocess.run(['gh', 'api', '--paginate', '--slurp',
                      f"repos/{org['github']}/{org['private_repo']}/issues?state=open&per_page=100"],
                     capture_output=True, text=True)
if out.returncode:
    sys.exit(f'gh api failed: {out.stderr.strip()}')
now = D.datetime.now(D.timezone.utc)
rows = []
for i in (i for page in json.loads(out.stdout) for i in page):
    m = MARKER.search(i.get('body') or '')
    if 'pull_request' in i or not m or (a.persona and m[2] != a.persona):
        continue
    if m[2].startswith('@') and not (a.persona or a.all):
        continue
    age = (now - D.datetime.fromisoformat(i['created_at'])).total_seconds() / 86400
    if age >= a.older_than:
        rows.append((age, i['number'], m[2], i['title'], i['html_url']))
for age, n, persona, title, url in sorted(rows, reverse=True):
    print(f'#{n}\t{age:.0f}d\t{persona}\t{title}\t{url}')
