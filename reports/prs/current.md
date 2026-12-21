---
updated: 2026-12-14
---
# Lingering PRs (run 2026-12-14)

**2 open PRs across the 25 products' repos, both external and both waiting on the author, neither lingering yet.** Changed since the 2026-12-08 version: [hq-stats#19](https://github.com/rhizomatics/hq-stats/pull/19) and [hq-stats#20](https://github.com/rhizomatics/hq-stats/pull/20) are new (opened 2026-12-10). No hq issues needed; no open `prs` hq issues to close.

Bucket 1 (external, awaiting us): empty. Bucket 2 (dependency bumps): empty. Bucket 3 (maintainer's own): empty.

## Waiting on the author (bucket 4)

| Repo | PR | Author | Age | Idle | CI | Suggested action |
|---|---|---|---|---|---|---|
| hq-stats | [#19](https://github.com/rhizomatics/hq-stats/pull/19) downloads 7/30 days "–" | marcelrv (contributor) | 4d | 3d | green, but conflicts with `main` (`dirty`) | Maintainer asked for changes on 2026-12-11. Nothing to do until 2026-12-25 (14 days idle), then consider a nudge. |
| hq-stats | [#20](https://github.com/rhizomatics/hq-stats/pull/20) release downloads by file | marcelrv (contributor) | 4d | 3d | green, but conflicts with `main` (`dirty`) | As #19; the maintainer offered to pick up the `collect.js` clamp. |

Both PRs touch the Usage pages, so the second to merge will probably need a rebase whichever goes first.

## Registry

Run 2026-12-14, snapshot `data/github/2026-12-14.json` (28 org repos).

- No drift: every org repo is in `products.toml` or is a contribution fork left out on purpose (`awesome-mqtt`, `hacs-downloads`, `signalk-server`, [hq-private#88](https://github.com/rhizomatics/hq-private/issues/88)). Nothing new, renamed, archived or deleted since 2026-12-08, and no new publishing channels spotted.
- Data gap: `.github` (the `homepage` product) isn't readable from this routine (REST 403 "not enabled for this session"), so its PRs and workflows weren't checked.
