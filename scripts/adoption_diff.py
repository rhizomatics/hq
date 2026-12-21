"""Weekly adoption diff: python3 scripts/adoption_diff.py (or mise run adoption-diff). Compares the latest stats
snapshot in data/stats (written by @rhizomatics/hq-stats) with 7 days earlier. Moved from hq-private 2026-12-21."""
import json,glob,os,datetime as D
fs=sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','stats','*.json')))
S={f[-15:-5]:json.load(open(f)) for f in fs}
L=max(S);d=D.date.fromisoformat(L);P=lambda n:(d-D.timedelta(n)).isoformat()
new,old=S[L],S[P(7)]
def tr(repo,kind):
    m={}
    for s in S.values():
        g=s['repos'].get(repo,{}).get('github',{})
        for e in g.get(kind,[]) or []: m[e['timestamp'][:10]]=(e['count'],e['uniques'])
    return m
def win(m,a,b):
    return sum(v[0] for k,v in m.items() if a<=k<=b),sum(v[1] for k,v in m.items() if a<=k<=b)
def hz(r,s):
    if 'github' not in s['repos'].get(r,{}): return 0
    ra=s['repos'][r]['github'].get('release_assets',{})
    return sum(n for a in ra.values() for k,n in a.items() if k.endswith('.zip'))
for r,v in new['repos'].items():
    o=old['repos'].get(r,{});g=v['github']
    if 'error' in g: continue
    row=[r,'stars',g['stars'],g['stars']-o.get('github',{}).get('stars',g['stars']),'forks',g['forks']]
    for k in('ha_installs','ghcr','pypi','npm'):
        if k in v:
            nv=v[k];ov=o.get(k)
            if isinstance(nv,dict):
                kk='total' if k=='ghcr' else 'last_week'
                row+=[k,nv.get(kk),(nv.get(kk) or 0)-(ov or {}).get(kk,0), 'month',nv.get('last_month')]
            else: row+=[k,nv,None if ov is None or nv is None else nv-ov]
    if hz(r,new) or hz(r,old) if 'github' in o else 0: row+=['hacs',hz(r,new),hz(r,new)-hz(r,old)]
    c=tr(r,'clones');vw=tr(r,'views')
    row+=['clones this/prev',win(c,P(6),P(1)),win(c,P(13),P(7)),'views',win(vw,P(6),P(1)),win(vw,P(13),P(7))]
    print(*row)
