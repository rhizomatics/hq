---
updated: 2026-12-21
---
# Lingering PRs (run 2026-12-21)

**1 open PR across the products' repos, external and on hold at the maintainer's request.** Changed since the 2026-12-14 version: [hq-stats#19](https://github.com/rhizomatics/hq-stats/pull/19) and [#20](https://github.com/rhizomatics/hq-stats/pull/20) were both merged on 2026-12-17; [supernotify#416](https://github.com/rhizomatics/supernotify/pull/416) is new. No hq issues needed; no open `prs` hq issues to close.

Buckets 2 (dependency bumps), 3 (maintainer's own) and 4 (waiting on the author): empty.

## External contributions (bucket 1)

| Repo | PR | Author | Age | Idle | CI | Suggested action |
|---|---|---|---|---|---|---|
| supernotify | [#416](https://github.com/rhizomatics/supernotify/pull/416) pending notifications, acknowledgments, private Assist reads | orrious (external) | 3d | 1d | conflicts with `main`; lint and build fail | None. The maintainer put it on hold on 2026-12-19: the RFC was merged as a draft in #418 with a discussion in #417, and the code will return as smaller PRs. The contributor agreed to the split on 2026-12-20 and is leaving #416 as a reference. No decision is waiting; consider closing it once the first split PR lands. |

## Registry

Run 2026-12-21, snapshot `data/stats/2026-12-21.json` (27 public org repos) and `data/github/2026-12-21.json`.

- No drift: every org repo is in `products.toml` or is a contribution fork left out on purpose (`awesome-mqtt`, `hacs-downloads`, `signalk-server`, [hq-private#88](https://github.com/rhizomatics/hq-private/issues/88)). Nothing new, renamed or deleted since 2026-12-14, and no new publishing channels checked for beyond the repo list.
- Data gap: the private snapshot lists only 1 org repo, so private repos weren't compared; `.github` wasn't checked (REST 403 last week, not retried).
