---
updated: 2026-12-24
---
# Decision check 2026-12-24
None new: no open maintainer-assigned hq issue has a maintainer comment without an agent follow-up. No handoffs name project-assistant.

Handoffs swept (`scripts/handoffs.py --older-than 2`; `mise` isn't installed in the cloud run, and #212 run as a pm subagent, #198 only checked):
- [hq-private#212](https://github.com/rhizomatics/hq-private/issues/212) (pm, 13d): done and closed by the pm subagent. `github.settings` is in the 2026-12-24 public snapshot; the one null (`delete_branch_on_merge`) is on in every repo when read live. Left for the maintainer: [hq-private#243](https://github.com/rhizomatics/hq-private/issues/243) (Discussions on, Projects off in hq-stats).
- [hq-private#198](https://github.com/rhizomatics/hq-private/issues/198) (architect, 14d): still open, waiting on the maintainer's answers in [#231](https://github.com/rhizomatics/hq-private/issues/231) and [#232](https://github.com/rhizomatics/hq-private/issues/232) (both unanswered). Nine uv repos still need the Python PRs.
