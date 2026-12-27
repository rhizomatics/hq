---
title: HQ Resource Monitoring
summary: Track what the org uses of GitHub's limits, and be warned before one is hit
lead: infra-lead
owner: jeyrb
started: 2026-12-27
productline: hq
labels: ci
---

# HQ Resource Monitoring

## Goal

Pick up on trends in resource consumption before they hit limits, and be able to assess quickly any platform change
impact.

- Pull together stats weekly on resource consumption
- Identify trends
- Check on platform policy changes, e.g. loosening or tightening quantities, new ways to be efficient etc

GitHub comes first, as its Actions limits have been hit. Other services can follow once that works. Token spend
belongs to [HQ Budgets](../proposed/hq-budgets.md), and making workflows use less to
[GitHub Actions Rationalization](../proposed/github-actions-rationalization.md), which uses the measurements made here.

## Limits

The org is on GitHub's Free plan ([Actions limits](https://docs.github.com/en/actions/reference/limits), read 2026-12-27).

| Resource | Limit | Baseline, 2026-12-27 |
| --- | --- | --- |
| Concurrent jobs, whole org | 20, of which 5 macOS | **Reached**: peak of 20 in the week to 2026-12-27 |
| Actions cache | 10 GB a repo, then the oldest are evicted | **Reached**: appliance_autonotify 10.1 GB; next supernotify 5.5 GB |
| Actions minutes, public repos | None | 35,065 for the org on 1-27 December; 27,237 in all of November |
| Actions minutes, private repos | $12 a month, about 2,000 Linux minutes | Well inside |
| Code Quality AI credits | Charged from the first | $0.27 in December, the only charge |

**Queueing** (6,456 jobs, week to 2026-12-27): half started within 7 seconds, but 1,317 (20%) waited over a minute and
323 (5%) over five; the longest was 14 minutes. All but one of those 1,317 waited while 18 or more jobs were
running, so the concurrent job limit is the cause. They come in bursts: 1,126 were on 2026-12-26, when 71 PRs were
opened, many of them the same change to each repo.

**Most minutes, 1-27 December:** supernotify 6,912 (20% of the org's), updates2mqtt 3,249, appliance_autonotify 2,915,
homeassistant-repl 2,762, hq 2,411.

## Plan

- [x] @agent Find where the figures come from, and take a baseline (2026-12-27)
- [ ] @pair Collect minutes, caches and cost in hq-private's GitHub snapshot job
  ([hq-private#250](https://github.com/rhizomatics/hq-private/pull/250))
- [ ] @agent After merge, check the first run could read billing; if not, file an hq issue for the `STATS_TOKEN` permission
- [ ] @pair Add job waits and peak concurrency to the collector
- [ ] @pair Weekly script: a rolling public report without private repos' figures, and an hq issue when a threshold is
  crossed; its entry in `processes/weekly.md`
- [ ] @pair `/github-review` reads the trends each month, and checks GitHub's changelog for changes to limits and prices

## Decisions

- 2026-12-27 jeyrb: a script does the weekly check, with no agent, and raises an hq issue only when a threshold is
  crossed. Trends are interpreted in infra-lead's monthly `/github-review`.
- 2026-12-27 jeyrb: GitHub Actions Rationalization stays a separate project, and is next.
- Thresholds to start with: 70% of a hard limit, or a repo's weekly minutes up 50% on its four-week average.

## Notes

- Billing comes from `GET /organizations/{org}/settings/billing/usage`. Ask for one month at a time: the whole-year
  report puts each runner type's total under a single repo's name. It keeps 24 months.
- A job's wait is its `created_at` to `started_at`. Reading a week takes a request per run, about 3,500.

## Log

- 2026-12-27: started. Took the baseline, and built the collector (hq-private#250), which matches GitHub's own billing
  report for November and December. The limit that hurts is concurrent jobs, not minutes.
