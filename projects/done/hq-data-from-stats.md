---
summary: HQ works only from hq-stats' captured data and its own docs; the stats-like scanning HQ still does moves into hq-stats
programme: hq-as-product
productline: hq
---

# HQ data from hq-stats

hq-stats does the scanning and collecting; HQ works only from what it captures, plus HQ's own docs and config
(decided 2026-11-25, with the platform ratings in [SignalK Platform Health](../done/hq-signalk-platform-health.md)).
That keeps one collector with one schedule and one history, and leaves the HQ site build reading files rather than
APIs, which is cheaper on the API allowance and what a seeded HQ would inherit.

## Slim down hq-private

`hq-private` has several scripts, which could move into `hq` since they mostly handle public data. This requires removing private repos as collection targets, and moving the results into `hq`. This includes cyber security data that is already openly available from GitHub.

End goal is no scripts, and only reports or data in `hq-private` which is exceptional, e.g. internal rhizomatics infra on the maintainer's own environments, cyber related info that genuinely should not be public for the sake of users.

hq-stats defines stats as private or public, using what's known of public access as a basis. A hq-stats collection can include/exclude private or be private only. This means *all* of the HQ collection logic can sit inside it, and hq can choose to persist the private data only in `hq-private`. An instance of HQ can choose where each private data set goes - for Rhizomatics traffic will be public and security scan results private (the reason for this is that the information is not available from public github, and exposing this without providing fixes increases exposure of users, plus much of it is noisy as HA and SignalK as platforms have giant dependencies.)

## Stats scope

`hq-stats` should not assume it's being run once per day. This entails a few things:

- re-runs always replace daily stats not incorrectly accumulate
- some stats are intended to be collected more often
- some stats are primarily daily and others are primarily current state ('issues open') with a daily total as a secondary benefit for trending

This means `hq-stats` could be run on an intraday mode and not waste time and API calls on daily stats.

JSON data should be one file per domain, e.g. traffic (multiple sites in one json), npmjs downloads. Checked
2026-12-17 and dropped (see Tasks): the split that matters is by visibility, not domain.

## What HQ still scans itself

| Script | What it gathers | Fits hq-stats? |
| --- | --- | --- |
| `site/scripts/build-issues.mjs` | open issues per repo, by type | **Yes**: counts, and history would show trends; hq-stats already snapshots `open_issues_and_prs`; **Done**: counts (0.5.1) and oldest per type (0.5.2) from hq-stats; the pages read `stats.json` and the script is gone ([hq#69](https://github.com/rhizomatics/hq/pull/69)) |
| `site/scripts/build-security.mjs` | public security settings, published advisories | **Done** in hq-stats 0.5.1 (with OpenSSF Scorecard); the Security page and catalogue read it, and the script goes, in the `site-security-from-stats` PR |
| `site/scripts/build-actions.mjs` | Actions state per workflow (failures, flapping) | **Done**: hq-stats 0.7.0's `collect --current` (RFC 0001), every Collect run; the Deployments page and catalogue read `actions` from `stats.json` and the script is gone ([hq#81](https://github.com/rhizomatics/hq/pull/81)) |
| `site/scripts/build-releases.mjs` | the last month's releases | **Done**: the list comes from hq-stats 0.6.0's `releases` in the daily snapshot; the script only joins HQ's summaries to it, with no API calls ([hq#79](https://github.com/rhizomatics/hq/pull/79)) |
| `site/scripts/build-design.mjs` | RFCs, roadmaps, design principles | **No**: documents, not stats (decided 2026-11-25) |
| `site/scripts/build-community.mjs` | blog feeds | **No**: content; community projects' stats are already hq-stats' (decided 2026-11-25) |
| `hq-private/scripts/collect_github.py` | security alerts, traffic referrers, org repo list, discussions | **Yes, split**: traffic, org repo list and discussions move in as public stats; security alerts move in private-flagged, persisted only in `hq-private` (decided 2026-12-11). Org repo list and discussions in hq-stats 0.5.1; referrers and paths opt-in in 0.5.2 (hq-stats#25); the script keeps only alerts and private repos ([hq-private#217](https://github.com/rhizomatics/hq-private/pull/217)) |

## Tasks

- [x] @agent hq-stats: open issues per repo by type into the snapshots
      ([hq-stats#21](https://github.com/rhizomatics/hq-stats/pull/21), merged 2026-12-12)
- [x] @agent hq-stats: oldest open issue per type, so the Support page keeps its Oldest columns
      ([hq-stats#24](https://github.com/rhizomatics/hq-stats/pull/24), merged)
- [x] @agent hq: the Support and Design pages and the catalogue read `issueTypes` and `issueOldest` from
      `stats.json`, and `build-issues.mjs` goes ([hq#69](https://github.com/rhizomatics/hq/pull/69))
- [x] @agent hq-stats: public security posture (private reporting, CodeQL, Dependabot, own policy, published
      advisories) and OpenSSF Scorecard score ([hq-stats#22](https://github.com/rhizomatics/hq-stats/pull/22), 0.5.1)
- [x] @agent hq: the Security page and catalogue read `security` from `stats.json`, `build-security.mjs` goes
      ([hq#65](https://github.com/rhizomatics/hq/pull/65))
- [x] @agent hq-stats: a lighter, more frequent `collect` mode for Actions state (failures, flapping per
      workflow), so the Deployments page keeps today's freshness; `build-actions.mjs` goes. RFC 0001
      ([hq-stats#30](https://github.com/rhizomatics/hq-stats/pull/30)), built in
      [hq-stats#31](https://github.com/rhizomatics/hq-stats/pull/31) (0.7.0), HQ's switch in
      [hq#81](https://github.com/rhizomatics/hq/pull/81)
- [x] @agent hq-stats: the release list and dates; `build-releases.mjs` shrinks to joining HQ's own one-line
      summaries to it ([hq-stats#29](https://github.com/rhizomatics/hq-stats/pull/29), [hq#79](https://github.com/rhizomatics/hq/pull/79))
- [x] @agent With each move, check the site build makes fewer API calls (measured 2026-11-25: ~410 per full build;
      2026-12-12, after the security move: 228 for the site's collect jobs, actions, issues and design; 2026-12-17,
      after the Actions and releases moves: design 142 a day, Actions ~37 counted a Collect run, ~360 a day in all
      against ~1,330 before them)
- [x] @agent hq-stats: take on `collect_github.py`'s org repo list and discussions (last commenter) as public
      stats ([hq-stats#23](https://github.com/rhizomatics/hq-stats/pull/23), 0.5.1)
- [x] @agent hq: the site's `publicRepos()` reads `org_repos` from `data/stats`; `AGENTS.md`/`CLAUDE.md` point
      routines at `data/stats` for public data ([hq#65](https://github.com/rhizomatics/hq/pull/65))
- [x] @agent hq: the support sweep, support review and registry check read discussions and public repos from
      `data/stats`; the site stops reading `hq-private/data/github` ([hq#71](https://github.com/rhizomatics/hq/pull/71))
- [x] @agent hq-private: drop the org repo list's public half and discussions from `collect_github.py` once
      the support sweep and registry check read `data/stats` (the registry check still needs private repos)
      ([hq-private#217](https://github.com/rhizomatics/hq-private/pull/217), merged after hq#71)
- [x] @agent hq-stats: security alerts private-flagged, persisted only in `hq-private`; waits on the
      public/private flag below. Then `collect_github.py` goes except what's genuinely exceptional.
      `hq-stats collect --private` in 0.8.0 ([hq-stats#32](https://github.com/rhizomatics/hq-stats/pull/32)), same
      format as the script; `collect-github.yml` runs it from 0.8.0 and `collect_github.py` is deleted (hq-private PR, hq PR for the docs)
- [x] @human Traffic referrers and popular paths: public for Rhizomatics (2026-12-12, see Decisions)
- [x] @agent hq: `[stats] traffic_sources = true` in `hq.toml`; `AGENTS.md` drops traffic referrers from what
      never goes public, and `sync-content.mjs` its referrer check ([hq#68](https://github.com/rhizomatics/hq/pull/68))
- [x] @agent hq-private: once a committed snapshot has `traffic_sources`, `collect_github.py` drops referrers
      and paths ([hq-private#217](https://github.com/rhizomatics/hq-private/pull/217))
- [x] @agent hq-stats: flag each stat public or private, and let a collection run include/exclude private or
      be private-only, so an instance can choose per data set where the private half is persisted. Done as two
      runs rather than a flag per stat: `collect` is public-only, `collect --private` private-only, into a directory
      of the caller's choice that can't be in or under the public one (RFC 0002, hq-stats#32)
- [x] @agent hq-stats: re-runs replace a day's stats rather than accumulating, and gain an intraday mode for
      stats that are primarily current-state (e.g. open issues) so they're not re-collected and billed against
      the API allowance only once a day. Re-runs always replaced the day's file (now tested, hq-stats#32); intraday
      mode is `collect --current` (RFC 0001, 0.7.0)
- [x] ~~@agent hq-stats: one JSON file per domain (e.g. traffic across sites, npm downloads) instead of one file
      per day covering every domain~~ Dropped 2026-12-17: not worth it. 64 snapshots are 6.6 MB on disk and
      0.3 MB packed in git; a day's file is ~200 KB; `build --offline` reads them all in 0.5 s. Intraday data
      already has its own files (`current/`), and private data its own directory. A split would break every reader
      of `data/stats` (6 skills, the site's scripts) for no gain at this size

## Decisions

- 2026-12-11 (jeyrb): Actions state gets a lighter, more frequent hq-stats `collect` mode rather than living
  with daily freshness or staying HQ's own script.
- 2026-12-11 (jeyrb): Releases — proceed: hq-stats owns the list and dates, HQ keeps and joins only its own
  one-line summaries.
- 2026-12-11 (jeyrb): `collect_github.py`'s org repo list and discussions move into hq-stats as public stats,
  alongside traffic (public); security alerts stay private-flagged, persisted only in `hq-private`.

- 2026-12-12 (jeyrb): Traffic referrers and popular paths are public for Rhizomatics; other users of HQ may
  choose differently, so hq-stats makes them opt-in (`[stats] traffic_sources`).

## Log

- 2026-11-25: Proposed, from the inventory in SignalK Platform Health. The three Nos agreed by the maintainer.
- 2026-12-04 — project-refinement: moved to `ready/`, approved in [hq-private#176](https://github.com/rhizomatics/hq-private/issues/176). Start after HQ Seed's
  formats task, or earlier as agent work.
- 2026-12-11: Scope widened — slimming `hq-private` down to scripts/data that are genuinely exceptional (not
  just "currently private"), and hq-stats taking on a public/private flag per stat, an intraday collection mode,
  and one JSON file per domain. Reopens the `collect_github.py` "No" above for the private-but-public-source data;
  genuinely private data (alerts, referrers) stays in `hq-private` only.
- 2026-12-11: Maintainer answered all three `@pair` gates (Actions state freshness, Releases, and the
  `collect_github.py` split) — see Decisions. Tasks and the table above updated to match; no `@pair` tasks
  remain in this project.
- 2026-12-11: Started on what's independent of hq-stats#19 and #20 (both open, both reshaping `stats.json` and
  the release/download pipeline — the Releases task, the public/private flag, and one-file-per-domain wait on
  them). Opened [hq-stats#21](https://github.com/rhizomatics/hq-stats/pull/21): `issue_types`/`issueTypes` per
  GitHub issue type, tested (45 passing), linted and documented. The hq-side half (retiring `build-issues.mjs`)
  is a follow-up once it's released.
- 2026-12-12: hq-stats#21 merged (0.5.1, unreleased). Opened [hq-stats#22](https://github.com/rhizomatics/hq-stats/pull/22)
  (security posture + Scorecard, per repo, org lines included; 51 tests) and
  [hq-stats#23](https://github.com/rhizomatics/hq-stats/pull/23) (discussions via GraphQL with no titles or
  logins, and the org's public repos; 58 tests), stacked, both adding to the 0.5.1 CHANGELOG rather than
  bumping the version. Both smoke-tested live. A trial merge shows neither adds a conflict for #19 or #20 beyond
  the CHANGELOG/version one they already have with `main`. Held back: Actions state (designed with intraday
  mode), security alerts (need the public/private flag), traffic referrers (rule conflict, see Tasks).
- 2026-12-12: 0.5.1 released with #21–#23. Opened and merged [hq-stats#24](https://github.com/rhizomatics/hq-stats/pull/24)
  (`issue_oldest`, so the Support page keeps its Oldest columns) and [#25](https://github.com/rhizomatics/hq-stats/pull/25)
  (referrers and popular paths, opt-in, only published while on); both in 0.5.2, not yet released. In `hq`: the
  Security page and catalogue read `security` from `stats.json` (adds a Scorecard column), `build-security.mjs`
  goes, and `publicRepos()` reads `org_repos` from `data/stats` (same 24 repos as the private snapshot gave).
  Waiting on 0.5.2: the Issues move and turning on traffic sources. #19 and #20 still unchanged since feedback.
- 2026-12-12: hq#65 merged; its project-file wording tripped the site's referrer check and failed the build, fixed in
  [hq#66](https://github.com/rhizomatics/hq/pull/66). hq-stats 0.5.2 released. Opened [hq#68](https://github.com/rhizomatics/hq/pull/68)
  (0.5.2, traffic sources on, referrers no longer private in the docs or the check) and, stacked on it, the issues
  move: Support, Design and catalogue read `issueTypes`/`issueOldest`, `build-issues.mjs` goes. Same 20 products
  and counts as `issues.json`; the Oldest columns fill from the first 0.5.2 snapshot (checked with a scratch collect).
- 2026-12-12: hq#68 and hq#69 merged; Site builds green. Of HQ's own scanning, only `build-actions.mjs` and
  `build-releases.mjs --fetch` are left, both waiting with hq-stats#19/#20. Next without them: trim
  `collect_github.py` once a committed snapshot has `traffic_sources` (from the 2026-12-13 collect).
- 2026-12-14 — project-review: moved from `ready/` to `active/`: work started 2026-12-11 and has merged hq-stats#21 to #25 and hq#65, #68 and #69. The remaining tasks wait on hq-stats#19 and #20 (changes requested 2026-12-11, no reply from the author, both now conflict with `main`) and on the 2026-12-13 snapshot's `traffic_sources` for trimming `collect_github.py`.
- 2026-12-14: The 2026-12-13 snapshot has `traffic_sources` and `issue_oldest` on all 24 repos, and the same open
  discussions as the private snapshot. [hq#71](https://github.com/rhizomatics/hq/pull/71) points the support sweep, support review and registry check at
  `data/stats` and takes `hq-private/data/github` out of the site's workflows (nothing there read it since hq#65).
  [hq-private#217](https://github.com/rhizomatics/hq-private/pull/217), to merge after it, trims `collect_github.py`
  to security alerts and private repos, which ends its GraphQL call. Trade-off: the sweep's discussions are now up
  to a day old instead of about 4 hours; the intraday mode would bring that back. All that's left waits on
  hq-stats#19 and #20.
- 2026-12-14: hq#71 and hq-private#217 merged, in that order; Site build green. `collect_github.py` now collects only
  security alerts and private repos. Everything left waits on hq-stats#19 and #20.
- 2026-12-17: Maintainer merged hq-stats#19 and #20 as they were. Main was merged into each branch to resolve the
  version/CHANGELOG conflicts (#19 → 0.5.3, #20 → 0.6.0, both unreleased). The review points are follow-up PRs:
  [hq-stats#27](https://github.com/rhizomatics/hq-stats/pull/27) (#20's: spike clamp, data-table order, caption
  rounding, plus a `tsconfig.json` so the oxlint hook passes on `usage.ts`) and
  [hq-stats#28](https://github.com/rhizomatics/hq-stats/pull/28) (#19's: `kpis.downloadsPending`, "–" and `*` in
  the Downloads table, org/community totals that say what's not counted, community test). Nothing waits on #19/#20
  now: next are `release_assets` (the Releases move) and the design of the intraday mode with Actions state.
- 2026-12-17: Commented on hq-stats#19/#20 pointing to #27/#28 (both merged). Releases move:
  [hq-stats#29](https://github.com/rhizomatics/hq-stats/pull/29) adds each repo's last 31 days of releases to the
  snapshot (`github.releases`) and `stats.json`, from the call `release_assets` already makes (no extra API calls).
  A live collect matched `recent.json` exactly (80 releases). The hq side, draft
  [hq#79](https://github.com/rhizomatics/hq/pull/79): `build-releases.mjs` reads the latest snapshot, and `--fetch`, `recent.json` and the
  intraday `releases` collect job go. Same output on the live snapshot (80 / 47 shown / 4 pending). The digest
  runs at 06:40 UTC, after the daily snapshot, so it loses no freshness. To merge after hq-stats 0.6.0 is
  released and a snapshot taken with it is committed.
- 2026-12-17: hq-stats 0.6.0 released; [hq#80](https://github.com/rhizomatics/hq/pull/80) moved the site onto it, so
  snapshots from 2026-12-18 carry `releases` and hq#79 can merge after the first one. Intraday mode designed with
  Actions state: [hq-stats#30](https://github.com/rhizomatics/hq-stats/pull/30) (RFC 0001), with three questions for
  the maintainer. Measured: `build-actions.mjs` makes 198 GitHub calls every 4 hours (~1,190 a day); collecting
  incrementally would make ~24 a run. Only Actions state needs refreshing more than daily: the support sweep and the
  release digest both run after the daily snapshot.
- 2026-12-17: Maintainer took all three RFC 0001 recommendations (Actions cache for `current/`, kinds in config,
  a failed run keeps the last good data), and asked that kinds not tie hq-stats to HQ: `[stats.actions]` is
  optional and the domain is opt-in (`[stats] current`). Built in
  [hq-stats#31](https://github.com/rhizomatics/hq-stats/pull/31), stacked on #30. Live against `build-actions.mjs`:
  same state for every repo and workflow, on both a first and an incremental run. 198 calls the first time, then
  ~37 counted (24 more were free 304s). A failed run that decides a state is read again in case it was re-run;
  only the link for a passing workflow changes (the week's last failure, not an older one). Next: release 0.7.0,
  then HQ's switch (`collect.mjs`, cache path, Deployments page and catalogue reading `stats.json`, kinds into
  `hq.toml`, `build-actions.mjs` goes).
- 2026-12-17: hq-stats#30/#31 merged and 0.7.0 released. [hq#81](https://github.com/rhizomatics/hq/pull/81): the
  Collect run's `actions` job is `hq-stats collect --current`, `current/` kept in the Actions cache, kinds in
  `hq.toml`, and the Deployments page and catalogue read `stats.json` through `lib/actions.mjs`; `build-actions.mjs`
  goes. The built Deployments page's text matched the live page's exactly. hq#79 came out of draft: the committed
  2026-12-17 snapshot lists releases for all 24 repos, and it gives the same Releases data as main (81 / 51 shown).
  #81 is rebased on #79, so merge #79 first. With both in, HQ's only GitHub scanning of its own is design documents.
- 2026-12-17: hq#79 and hq#81 merged (via #81, which included #79's commit). HQ's own scanning is now only design
  documents (142 calls a day), which stays in HQ (decided 2026-11-25). Left in this project: security alerts
  private-flagged into hq-stats (needs the public/private flag), re-runs replacing a day's stats, and one JSON file
  per domain.
- 2026-12-17: hq-stats#32 (0.8.0): `collect --private` replaces `collect_github.py`, matching its output for the org
  today except time and error wording, and paging past 100 (the script didn't). Re-runs tested and ticked. One file
  per domain dropped, with the numbers in Tasks. Left: release 0.8.0, then switch `collect-github.yml` and delete
  the script.
- 2026-12-17: hq-stats 0.8.0 published. The published package, run as the workflow will run it, wrote the same 26
  repos and 22 advisory texts as the script and refused a folder inside `data/stats`. hq-private: `collect-github.yml`
  runs it and `collect_github.py` is deleted; hq: site on ^0.8.0, `[stats] private_dir`, docs no longer name the
  script. With both merged and one scheduled run green, every task here is done.
- 2026-12-17: hq-private#223 and hq#82 merged. The first `collect-github.yml` run on hq-stats 0.8.0 passed and gave the
  same file as the script's run at 06:07, apart from the time, repos' `pushed_at`, the error wording and alerts raised
  in between. Done: HQ's only scanning of its own is now design documents, which stays in HQ (decided 2026-11-25).
