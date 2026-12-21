---
updated: 2026-12-21
---
# Project review - 2026-12-21

**Decisions picked up:** none new (that's the daily `/decision-check`). **Stuck handoffs:** none flagged. 11 `handoff` issues are open, 10 to 11 days old ([#198](https://github.com/rhizomatics/hq-private/issues/198), [#199](https://github.com/rhizomatics/hq-private/issues/199), [#202](https://github.com/rhizomatics/hq-private/issues/202) to [#206](https://github.com/rhizomatics/hq-private/issues/206), [#209](https://github.com/rhizomatics/hq-private/issues/209) to [#212](https://github.com/rhizomatics/hq-private/issues/212)). None names project-assistant. pm's next run is the 4th, within 14 days. architect has a daily run (Home Assistant beta check), so the rule doesn't flag them. Even so, the three architect ones (#198, #199, #211) have sat untouched since 12-10/11 with no comment; if that's still true on 12-28, something is wrong with the handoff itself.

## For you
1. [hq-private#33](https://github.com/rhizomatics/hq-private/issues/33) is still open (asked 11-13, nothing since 11-27). aws-migration is now in `projects/hold/`, so it may just need closing or a reply saying so.

## Per project
- **hq-data-from-stats**: finished and moved to `done/` on 12-17 (hq-stats#19 and #20 merged, then 0.6.0 to 0.8.0 and hq#80 to #82). Nothing left.
- **aws-migration** (hold): no movement since 11-09. No `@agent` work possible.
- **selfhost-dev-environments** (active): last Log entries 12-14 (stack HA security bump closed out, ten problems captured). Next `@pair`: run the Mosquitto path; weekly rebuild with smoke check; on-demand beta image. Not unattended.
- **env-separation** (active): no entry since 12-06; it moves with selfhost-dev-environments. Next `@pair`: `preview-*` tasks select the `dev` environment. The `@agent` policy task waits on that.
- **hass-beta-builds** (active, started 12-14): nothing runs for real until the 2027.1 beta. Next `@agent`: after the merge, dispatch `ha-beta` on supernotify against 2026.12.0b7 (could be done next run, if the PR is merged; not checked).
- **hq-as-product** (active): the maintainer's own commits this week (12-17 "proj update", process-audit PRs #83 to #85) didn't tick tasks. Next `@agent`: inventory `hq-private` file by file, then move public reports and data to `hq` (the hq-data-from-stats unblock landed). Could be done next run.
- **hq-seed** (active): no commits in hq-seed this week (the only ones are screenshots). Next `@pair`: formats (`hq.lock`, `module.toml`).
- **github-actions-rationalization** (active): ideas list only, no tasks and no movement; with pm for refinement.
- **ha-rules** (ready): waiting on your start.
- **Ongoing / proposed:** unchanged except 12-17 additions to proposed (Starlight shared elements, standalone READMEs).

## RFCs
Not re-read in full this week. Carried from 12-14: supernotify RFC 0005 (tracked notifications) is now overtaken by the pending-notifications RFC merged as draft in [supernotify#418](https://github.com/rhizomatics/supernotify/pull/418) with discussion #417, so 0005's draft status is worth a look; statuses outside `policies/design.md`'s set remain (with pm).

## Branches
Same four as 12-14, all under 4 weeks old, so not challenged yet: boat-tech-directory `whats-new-and-signalk-trends` and `whats-new-plugins-and-hero`, updates2mqtt `feat/pinned-releases`, hq-private `homeassistant-prod-ha-repl-102`. Recheck from 2026-12-28.

## Rolled up
none: the reports written since 12-14 (alignment, agent-accessibility, platform, roadmaps, project-refinement, GitHub review) link to hq issues or PRs.

## Handed to pm
None new. Carried: RFC 0005 overlap with the pending-notifications RFC (supernotify#418), for the 12-04 style refinement on 2027-01-04.

## Changes made
None to `hq` this run.
