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

JSON data should be one file per domain, e.g. traffic (multiple sites in one json), npmjs downloads.

## What HQ still scans itself

| Script | What it gathers | Fits hq-stats? |
| --- | --- | --- |
| `site/scripts/build-issues.mjs` | open issues per repo, by type | **Yes**: counts, and history would show trends; hq-stats already snapshots `open_issues_and_prs`; by type from hq-stats 0.5.1 ([hq-stats#21](https://github.com/rhizomatics/hq-stats/pull/21), merged, not yet released) |
| `site/scripts/build-security.mjs` | public security settings, published advisories | **Yes**, with OpenSSF Scorecard: [hq-stats#22](https://github.com/rhizomatics/hq-stats/pull/22), open |
| `site/scripts/build-actions.mjs` | Actions state per workflow (failures, flapping) | **Yes**: hq-stats gains a lighter, more frequent `collect` for it, so the Deployments page keeps today's freshness (decided 2026-12-11) |
| `site/scripts/build-releases.mjs` | the last month's releases | **Partly**: the release list and dates move into hq-stats (`release_assets`); HQ's script shrinks to joining its own one-line summaries (decided 2026-12-11) |
| `site/scripts/build-design.mjs` | RFCs, roadmaps, design principles | **No**: documents, not stats (decided 2026-11-25) |
| `site/scripts/build-community.mjs` | blog feeds | **No**: content; community projects' stats are already hq-stats' (decided 2026-11-25) |
| `hq-private/scripts/collect_github.py` | security alerts, traffic referrers, org repo list, discussions | **Yes, split**: traffic, org repo list and discussions move in as public stats; security alerts move in private-flagged, persisted only in `hq-private` (decided 2026-12-11). Org repo list and discussions: [hq-stats#23](https://github.com/rhizomatics/hq-stats/pull/23), open |

## Tasks

- [x] @agent hq-stats: open issues per repo by type into the snapshots
      ([hq-stats#21](https://github.com/rhizomatics/hq-stats/pull/21), merged 2026-12-12)
- [ ] @agent hq: once hq-stats 0.5.1 is released, the Support and Design pages read `issueTypes` from
      `stats.json` and `build-issues.mjs` goes
- [ ] @agent hq-stats: public security posture (private reporting, CodeQL, Dependabot, own policy, published
      advisories) and OpenSSF Scorecard score — [hq-stats#22](https://github.com/rhizomatics/hq-stats/pull/22);
      then the Security page reads `security` from `stats.json` and `build-security.mjs` goes
- [ ] @agent hq-stats: a lighter, more frequent `collect` mode for Actions state (failures, flapping per
      workflow), so the Deployments page keeps today's freshness; `build-actions.mjs` goes. Waits with the
      intraday-mode task below: it's that mode's first user, so design them together
- [ ] @agent hq-stats: the release list and dates (`release_assets`); `build-releases.mjs` shrinks to joining
      HQ's own one-line summaries to it
- [ ] @agent With each move, check the site build makes fewer API calls (measured 2026-11-25: ~410 per full build)
- [ ] @agent hq-stats: take on `collect_github.py`'s org repo list and discussions (last commenter) as public
      stats — [hq-stats#23](https://github.com/rhizomatics/hq-stats/pull/23), stacked on #22; then HQ's
      `publicRepos()` and the support sweep read them from hq-stats
- [ ] @agent hq-stats: security alerts private-flagged, persisted only in `hq-private`; waits on the
      public/private flag below. Then `collect_github.py` goes except what's genuinely exceptional
- [ ] @human Traffic referrers and popular paths: the 2026-12-11 decision makes traffic public, but `AGENTS.md`
      still lists referrers as never-public in `hq`. Confirm referrers are included, and the rule gets updated,
      before they move
- [ ] @agent hq-stats: flag each stat public or private, and let a collection run include/exclude private or
      be private-only, so an instance can choose per data set where the private half is persisted
- [ ] @agent hq-stats: re-runs replace a day's stats rather than accumulating, and gain an intraday mode for
      stats that are primarily current-state (e.g. open issues) so they're not re-collected and billed against
      the API allowance only once a day
- [ ] @agent hq-stats: one JSON file per domain (e.g. traffic across sites, npm downloads) instead of one file
      per day covering every domain

## Decisions

- 2026-12-11 (jeyrb): Actions state gets a lighter, more frequent hq-stats `collect` mode rather than living
  with daily freshness or staying HQ's own script.
- 2026-12-11 (jeyrb): Releases — proceed: hq-stats owns the list and dates, HQ keeps and joins only its own
  one-line summaries.
- 2026-12-11 (jeyrb): `collect_github.py`'s org repo list and discussions move into hq-stats as public stats,
  alongside traffic (public); security alerts stay private-flagged, persisted only in `hq-private`.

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
