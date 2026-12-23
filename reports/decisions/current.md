---
updated: 2026-12-23
---
# Decision check 2026-12-23
None new: no open maintainer-assigned hq issue has a maintainer comment without an agent follow-up (hq-private#233 was closed 12-22 once the secret was renamed to `BRANCHES_TOKEN`; the 12-21 and 12-22 branches runs succeeded).

Handoffs swept (`scripts/handoffs.py --older-than 2`; `mise` isn't installed in the cloud run):
- [hq-private#212](https://github.com/rhizomatics/hq-private/issues/212) (pm, 12d): skills now read `github.settings` from the snapshot (hq@0ded038). Left open: no snapshot has `settings` yet (first one after hq-stats 0.9.0 is due 12-23), and Discussions is still off on hq-stats, which #187 agreed to turn on.
- [hq-private#198](https://github.com/rhizomatics/hq-private/issues/198) (architect, 13d): not re-run; still waiting on the maintainer's answers in #231 (`mise lock` network access) and #232 (npm hooks).
