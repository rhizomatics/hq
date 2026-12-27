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
- [x] @pair Collect minutes, caches and cost in hq-private's GitHub snapshot job
  ([hq-private#250](https://github.com/rhizomatics/hq-private/pull/250), 2026-12-27)
- [x] @agent Check the first run could read billing (2026-12-27: it couldn't)
- [x] @human Give hq-private's `STATS_TOKEN` the organisation permission "Administration" (read)
  ([hq-private#251](https://github.com/rhizomatics/hq-private/issues/251))
- [x] @pair Add job waits and peak concurrency to the collector
  ([hq-private#252](https://github.com/rhizomatics/hq-private/pull/252), 2026-12-27)
- [x] @pair Weekly script: a rolling public report without private repos' figures, and an hq issue when a threshold is
  crossed; its entry in `processes/weekly.md` ([hq#100](https://github.com/rhizomatics/hq/pull/100),
  [hq-private#253](https://github.com/rhizomatics/hq-private/pull/253), 2026-12-27)
- [ ] @agent Check the first scheduled report (Monday 2026-12-28) and the first `/github-review` to read it (2027-01-11)
- [x] @pair `/github-review` reads the trends each month, and checks GitHub's changelog for changes to limits and prices

## Decisions

- 2026-12-27 jeyrb: a script does the weekly check, with no agent, and raises an hq issue only when a threshold is
  crossed. Trends are interpreted in infra-lead's monthly `/github-review`.
- 2026-12-27 jeyrb: GitHub Actions Rationalization stays a separate project, and is next.
- Thresholds are `[resources]` in `hq.toml`. Proposed first as 70% of a hard limit, or a repo's weekly minutes up 50% on
  its four-week average; the second is only shown in the report, as it would have raised an issue in every one of the
  last eight weeks, for minutes that are free.

## Notes

- Billing comes from `GET /organizations/{org}/settings/billing/usage`. Ask for one month at a time: the whole-year
  report puts each runner type's total under a single repo's name. It keeps 24 months.
- A job's wait is its `created_at` to `started_at`. Reading them takes a request per workflow run, about 3,500 a
  week, from the 5,000 an hour that all of one person's tokens share: the collector reads at most two days a run.

## Log

- 2026-12-27: started. Took the baseline, and built the collector (hq-private#250), which matches GitHub's own billing
  report for November and December. The limit that hurts is concurrent jobs, not minutes.
- 2026-12-27: hq-private#250 merged. Its first run was refused billing and caches (403): hq-private's `STATS_TOKEN` is a
  different token from hq's, and needs its own permission (hq-private#251). Job waits built (hq-private#252).
- 2026-12-27: the token has the permission, and every part is collected. Weekly report and limit issues merged and run
  once by hand. Released in hq 1.4.0.
