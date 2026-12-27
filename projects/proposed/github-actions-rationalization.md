---
status: proposed
summary: Reduce inessential GitHub Actions usage
---
# GitHub Actions Rationalization

GitHub Actions minutes are hitting over 2k minutes half way through month, and while on free public repos, remains a risk, as is the large number of actions queueing for runners.

Concurrency control has already been added, however there's more scope to minimize:

- Running some jobs after a delay, e.g. PRs which result in errors when CI runs against deleted-after-merge branch
- Lighter weight images
- More use of [skip ci](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/skip-workflow-runs) type commit hints
- Tuning workflows to only run when relevant code changes, e.g. full CI skipped if only docs changed