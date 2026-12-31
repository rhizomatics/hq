"""Open pull requests from people outside the org that have had no product review yet, oldest first:
python3 scripts/outside_prs.py [--limit N] (or mise run outside-prs). Leaves out drafts, bots, and the maintainers' own
([org].maintainers in hq.toml), which are reviewed before they're opened, where they are. One is reviewed once an hq issue, open or
closed, has `<!-- hq:product-review <repo>#<n> -->` in its body. One line each: repo#number, area, age in days, author, URL.
Prints nothing when there are none; exits 1 if a repo couldn't be read."""
import argparse, datetime as D, json, os, re, subprocess, sys, tomllib
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
MARKER = re.compile(r'<!--\s*hq:product-review\s+(\S+#\d+)\s*-->')

ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
ap.add_argument('--limit', type=int, metavar='N', help='only the N oldest; the rest are counted on stderr')
a = ap.parse_args()

def config(name):
    with open(os.path.join(ROOT, name), 'rb') as f:
        return tomllib.load(f)

def fetch(path):
    out = subprocess.run(['gh', 'api', '--paginate', '--slurp', path], capture_output=True, text=True)
    if out.returncode:
        raise RuntimeError(out.stderr.strip())
    return [i for page in json.loads(out.stdout) for i in page]

org = config('hq.toml')['org']
maintainers = {m.lower() for m in org['maintainers']}
areas = {repo: p['line'] for slug, p in config('products.toml').items() if p.get('lifecycle') != 'archived'
         for repo in p.get('repos', [slug])}

# without this every pull request would look new, so a failure here stops the run
try:
    issues = fetch(f"repos/{org['github']}/{org['private_repo']}/issues?state=all&per_page=100")
except RuntimeError as e:
    sys.exit(f"{org['private_repo']}: {e}")
reviewed = {m.lower() for i in issues for m in MARKER.findall(i.get('body') or '')}

now = D.datetime.now(D.timezone.utc)
rows, failed = [], False
pool = ThreadPoolExecutor(8)
pulls = {repo: pool.submit(fetch, f"repos/{org['github']}/{repo}/pulls?state=open&per_page=100") for repo in areas}
for repo, area in areas.items():
    try:
        prs = pulls[repo].result()
    except RuntimeError as e:
        print(f'{repo}: {e}', file=sys.stderr)
        failed = True
        continue
    for p in prs:
        ref, user = f"{repo}#{p['number']}", p.get('user') or {}
        login = user.get('login', 'ghost')
        if p['draft'] or user.get('type') == 'Bot' or login.lower() in maintainers or ref.lower() in reviewed:
            continue
        age = (now - D.datetime.fromisoformat(p['created_at'])).total_seconds() / 86400
        rows.append((age, ref, area, login, p['html_url']))

rows.sort(reverse=True)
for age, ref, area, login, url in rows[:a.limit]:
    print(f'{ref}\t{area}\t{age:.0f}d\t{login}\t{url}')
if a.limit is not None and len(rows) > a.limit:
    print(f'{len(rows) - a.limit} more not listed', file=sys.stderr)
sys.exit(1 if failed else 0)
