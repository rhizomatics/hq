---
updated: 2026-12-28
---
# Project review - 2026-12-28

**Stuck handoffs:** [hq-private#198](https://github.com/rhizomatics/hq-private/issues/198) (architect, 18 days; blocked on `mise lock` not running in cloud runs and on [#232](https://github.com/rhizomatics/hq-private/issues/232) being unanswered): handoff label dropped and a flagged comment added so it pings as a real issue. No handoff names project-assistant.

## For you
1. [hq-private#198](https://github.com/rhizomatics/hq-private/issues/198): needs a local session for the Python `mise.lock` PRs, or an answer on #232 to let the npm half proceed in cloud.
2. [hq-private#33](https://github.com/rhizomatics/hq-private/issues/33) (AWS migration): still open with no movement since 2026-11-27; aws-migration is in `projects/hold/`, so it may just need a reply or closing.
3. [hq-private#256](https://github.com/rhizomatics/hq-private/issues/256): reply to the external contributor on supernotify#416 (from the PR report).

## Per project
- **hass-beta-builds** (active): the end-to-end proof is done. `ha-beta` ran on a schedule on supernotify's `main` 12-25 to 12-27, all green; ticked and logged. Next `@agent`: check the first real beta run in each repo once 2027.1.0b0 lands (~12-30); doable unattended next run.
- **hq-resource-monitoring** (active): the Monday 2026-12-28 scheduled report hasn't run yet (latest `reports/resources/current.md` is 12-27; its workflow runs so far were manual dispatches). Next `@agent`: check it next run; the report already shows queueing (21% of jobs over a minute, peaking 12-26) and appliance_autonotify's cache at 9.8 of 10 GB.
- **github-actions-rationalization** (active): moved 12-27/28 (ci PRs in supernotify #455 to #459: lock tested once on main, docs-only skip, HACS and hassfest in CI). Next `@agent`: read the effect in the resource report (task line 38); `@pair` the `paths-ignore` item looks done in supernotify, so worth ticking when the maintainer confirms the other repos.
- **selfhost-dev-environments** (active): Log last touched 12-27. Next `@pair`: run the Mosquitto path; weekly rebuild with smoke check; on-demand beta image. Not unattended.
- **hq-as-product** (active): no ticks. Next `@agent`: inventory `hq-private` file by file; could run unattended.
- **hq-seed** (active): updated 12-27; all open tasks are `@pair`. Nothing unattended.
- **product-decisions** (active): `@human` decision on `/product-review` alone, both or neither is open; waits on five feature PRs to compare. No new PRs to compare this week.
- **hass_platform_changes** (blocked): unchanged; blocked tasks are `@pair`.
- **Ongoing / proposed / hold:** unchanged.

## RFCs
Not re-read in full this week. Carried: supernotify RFC 0005 overlaps the pending-notifications RFC (supernotify#418), with pm.

## Decisions left in threads
Not run this week (time and data budget); the weekly sweep of maintainer comments since 12-21 is still to do next run.

## Branches
Four branches that were flagged (boat-tech-directory `whats-new-and-signalk-trends` and `whats-new-plugins-and-hero`, updates2mqtt `feat/pinned-releases`, hq-private `homeassistant-prod-ha-repl-102`) each have a PR already, so they are not branches without PRs; they're leftovers for `delete_merged_branches.py`. Eleven `agent/*` and `claude/*` branches in hq-private were not examined.

## Rolled up
none: the reports written since 12-21 (adoption, forums, support, decisions, dependabot, resources) were not read in full; their issue links are not checked this run.

## Handed to pm
None new. Carried: RFC 0005 overlap, for `/project-refinement` on 2027-01-04.

## Data gaps
`node site/scripts/check-hq.mjs` failed (`@rhizomatics/hq-stats` not installed in this sandbox), so project `summary:` fields weren't validated.

## Changes made
`projects/active/hass-beta-builds.md`: ticked the dispatch task and added a Log entry.
