---
updated: 2026-12-28
---
# Lingering PRs (run 2026-12-28)

**1 open PR across the products' repos, external and waiting on the maintainer's reply.** Changed since the 2026-12-21 version: the contributor of [supernotify#416](https://github.com/rhizomatics/supernotify/pull/416) answered the maintainer's 2026-12-25 RFC notes on 2026-12-28 and disagrees with three of the four points, so the hold is no longer "nothing waiting".

Buckets 2 (dependency bumps), 3 (maintainer's own) and 4 (waiting on the author): empty.

## External contributions (bucket 1)

| Repo | PR | Author | Age | Idle | CI | Suggested action |
|---|---|---|---|---|---|---|
| supernotify | [#416](https://github.com/rhizomatics/supernotify/pull/416) pending notifications, acknowledgments, private Assist reads | orrious (external) | 10d | 0d | conflicts with `main`; lint and build fail (unchanged, PR kept as reference) | Needs a reply: the contributor [pushed back](https://github.com/rhizomatics/supernotify/pull/416#issuecomment) on shared notification IDs, admin-only sending (suggests a service account or on-behalf-of auth) and why reading messages needs AI. See the hq issue linked below. Still on hold; close once the first split PR lands. |

## Registry

Run 2026-12-28, snapshot `data/stats/2026-12-28.json` (27 public org repos) and `data/github/2026-12-28.json`.

- No drift: every org repo is in `products.toml` or is a contribution fork left out on purpose (`awesome-mqtt`, `hacs-downloads`, `signalk-server`, [hq-private#88](https://github.com/rhizomatics/hq-private/issues/88)). The private snapshot lists only `hq-private`, which is in the `hq` product. New publishing channels not checked beyond the repo list.
- Data gap: `homepage` (`.github`) is not attached to this session (REST 403), so its PRs weren't read.
