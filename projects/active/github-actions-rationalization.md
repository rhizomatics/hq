---
summary: Reduce inessential GitHub Actions usage
lead: infra-lead
owner: jeyrb
started: 2026-12-27
productline: hq
labels: ci
---
# GitHub Actions Rationalization

GitHub Actions minutes are hitting over 2k minutes half way through month, and while on free public repos, remains a risk, as is the large number of actions queueing for runners.

Measured since, by [HQ Resource Monitoring](hq-resource-monitoring.md) (2026-12-27), which this project follows:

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

## Plan

First three:

- [x] @pair Space out changes made to every repo: a rule in [Development](../../policies/development.md#the-same-change-in-many-repos)
- [x] @pair appliance_autonotify's cache: save it only outside pull requests, and once rather than for two Pythons
- [x] @pair supernotify's tests on older Home Assistant releases: a short name for a 100,000 character test value

Then:

- [ ] @agent Check what each saved, in the resource report and the next runs. If the cache change works, move the other repos
  to it with their next change (camera_autonotify, supernotify, autoarm and updates2mqtt are each at 5 GB or more)
- [ ] @pair Skip CI for pull requests that change only docs or repo settings, with `paths-ignore` in `ci.yml`: 39 of the 71 pull
  requests opened on 2026-12-26 touched no product code or tests. Tests that read the docs move beside the docs build in `deploy.yml`,
  which always runs. In supernotify; once a docs-only pull request there has shown it, the repos with no required check. Not
  camera_autonotify (requires `hacs`) or remote_logger (`ci-ok`): a skipped workflow never reports a required check
- [x] @pair Run the tests once on `main`, not in both `ci.yml` and `deploy.yml` (or `docs.yml`): the publishing workflow calls CI and
  uses its results ([Release Workflows](../../policies/release_workflows.md)). appliance_autonotify, supernotify and updates2mqtt first, then
  camera_autonotify, homeassistant-repl, signalk-cli, autoarm and remote_logger
- [x] @agent Run the project's own ruff in anpr2mqtt too, not `ruff-action`, which downloads it each run and failed twice on 2026-12-27
- [x] @pair Remove "Free Disk Space" (`housekeeping.yaml`), daily where it exists: each job gets a new runner, so it frees
  nothing that's used again

## Notes

- **supernotify**: pytest reports about 65 seconds on every release, but the step took 203 on 2026.10 and 262 on 2026.8, against 77
  on 2026.12. The older pytest puts a long parameter's whole value in the test's name, so each mention of it is a 100 KB log line.
- **Trimming uv's cache** (`prune-cache` in setup-uv) isn't worth it: `uv cache prune --ci` took appliance_autonotify's from 893 MB
  to 750 MB. The size comes from saving one per lock file, for each of two Python versions, again in each pull request.

## Log

- 2026-12-27: started with the first three, chosen from the resource report's figures.
- 2026-12-27: first three merged ([hq#104](https://github.com/rhizomatics/hq/pull/104),
  [supernotify#455](https://github.com/rhizomatics/supernotify/pull/455),
  [appliance_autonotify#155](https://github.com/rhizomatics/appliance_autonotify/pull/155)). On supernotify's `main`, the pytest step
  went from 203 to 72 seconds on 2026.10 and from 262 to 74 on 2026.8, level with 2026.12. appliance_autonotify's pull
  request saved no cache, and its CI and Deploy workflows now restore the same one; the ones already there still have to expire, so its total is to be checked again.
- 2026-12-27: decided by the maintainer: CI itself tests every version, the mainline platform on the mainline language included, and
  docs and deploys rely on a CI run of the same commit or tag. This replaces a first version, merged in three repos the same day, which
  left the mainline version to `deploy.yml` on `main`. The daily "Free Disk Space" job is gone from appliance_autonotify and updates2mqtt;
  camera_autonotify, homeassistant-repl and signalk-cli still have it.
- 2026-12-27: tests run only in CI in all eight repos, each seen publishing its badges and docs from `main`, and no repo has the "Free
  Disk Space" job. Also: homeassistant-repl no longer tests 2026.12 twice in one run, and CI runs the project's own ruff in
  updates2mqtt, homeassistant-repl, signalk-cli and remote_logger. HACS validation failed once in appliance_autonotify, calling an unchanged
  `hacs.json` invalid, and passed when rerun; it holds up the docs when it does.
- 2026-12-28: supernotify skips CI for docs-only pull requests (23 of its last 70 would have been), and anpr2mqtt runs its own ruff.
- 2026-12-28: HACS validation runs on pull requests again, forks included, in the six Home Assistant component repos, as the maintainer
  asked, and with hassfest before every deploy and release. It was off since hq#30, thought unable to load a pull request; the failures
  were of branches merged and deleted while the job was queued, so it's now given the commit (`REPOSITORY_REF`, which HACS doesn't document).
