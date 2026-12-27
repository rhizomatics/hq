---
status: proposed
summary: Reduce inessential GitHub Actions usage
---
# GitHub Actions Rationalization

GitHub Actions minutes are hitting over 2k minutes half way through month, and while on free public repos, remains a risk, as is the large number of actions queueing for runners.

Measured since, by [HQ Resource Monitoring](../active/hq-resource-monitoring.md) (2026-12-27), which this project follows:

- The 2,000 minute allowance applies only to private repos, which are well inside it. Public repos' minutes have no limit.
- Queueing is the real limit: the org can run 20 jobs at once, and reaches it when the same change goes to every repo.
  On 2026-12-26, 1,126 of 2,402 jobs waited over a minute.
- To look at first: appliance_autonotify's Actions cache, at its 10 GB limit; supernotify's CI, 20% of the org's minutes,
  most of it tests against older Home Assistant releases; and spacing out changes made to every repo.

Concurrency control has already been added, however there's more scope to minimize:

- Running some jobs after a delay, e.g. PRs which result in errors when CI runs against deleted-after-merge branch
- Lighter weight images
- More use of [skip ci](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/skip-workflow-runs) type commit hints
- Tuning workflows to only run when relevant code changes, e.g. full CI skipped if only docs changed
