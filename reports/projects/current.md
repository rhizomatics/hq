---
updated: 2026-12-14
---
# Project review - 2026-12-14

**Decisions picked up:** none new; [#33](https://github.com/rhizomatics/hq-private/issues/33) is still unanswered. **Stuck handoffs:** none. The 14 open `handoff` issues were filed 12-10 and 12-11 (3 to 4 days old, none naming project-assistant), so none is past 7 days yet.

## For you
1. AWS Phase 0 / park it: [#33](https://github.com/rhizomatics/hq-private/issues/33) (asked 11-13, 11-27; 35 days with no movement).
2. [hq-stats#19](https://github.com/rhizomatics/hq-stats/pull/19) and [#20](https://github.com/rhizomatics/hq-stats/pull/20) are waiting on their author (changes asked 12-11), and they hold up the rest of hq-data-from-stats. Nothing for you to do yet; see the PR report.

## Per project
- **aws-migration** (active): stalled, nothing since 11-09. `@human` reply in #33. No `@agent` work possible. Log entry added.
- **hq-data-from-stats** (was `ready/`, moved to `active/` as work began 12-11): hq-stats#21 to #25 and hq#65, #68 and #69 merged; 0.5.2 released. Left: Actions state and the intraday collect mode (`@agent`, designed together, not unattended-ready until the design is settled), trimming `collect_github.py` once a committed snapshot has `traffic_sources` (`@agent`, the 12-13 collect should have it; could be done next run), and the Releases, public/private flag and one-file-per-domain tasks that wait on hq-stats#19 and #20.
- **selfhost-dev-environments** (active): 12-12 the maintainer moved `codeserver`, `homer` and `homer-tls` into a `services` Incus project and made `experiments`; agent work moved the previews into `previews` and updated `devenv.py` and the docs. Next: `@pair` Mosquitto path, `@pair` weekly rebuild with smoke check, `@human` restricted Incus certificate; the reusable preview pattern is `@agent` and could be done next run.
- **env-separation** (active): no entry since 12-06; it moves with selfhost-dev-environments. Next `@pair`: `preview-*` tasks select the `dev` environment.
- **hq-as-product** (active): no project change; the hq-data-from-stats work above is its programme's. Next: `@agent` inventory `hq-private` file by file (unattended OK), then `@agent` move public reports and data to `hq`.
- **hq-seed** (active): no commits in hq-seed since 12-04 (0 since 12-07). Next `@pair`: formats (`hq.lock`, `module.toml`).
- **ha-rules** (ready, new 12-11): design and scenario tiering written; waiting on your start. Not active, so no next steps.
- **Ongoing**: docs-shared-elements busy (12-09 shared hooks, translation_fallback, README/CHANGELOG include); deyamlification unchanged.
- **Proposed**: unchanged.

## RFCs
Read the headers of 45 RFCs in 5 repos (supernotify, camera_autonotify, appliance_autonotify, homeassistant-repl, updates2mqtt); the other repos have none. Flags:
- **Drafts open over 2 weeks:** supernotify 0005 (tracked notifications, raised 10-07), 0010 (sensor_autonotify, 11-07), 0012 (prompted notifications, 11-08), 0013 (rules, 11-08; discussion #354 open); camera_autonotify 0008 (visits); updates2mqtt 0003 (configuration). supernotify 0007 and 0008 stay `Ready for Review` since 10-06 (no discussion for 0008).
- **Statuses outside the policy's set** (`Idea`, `Draft`, `Ready for Review`, `Implemented`, `Partially Implemented`, `Shelved`, `Withdrawn`): most of them, e.g. "Complete" (supernotify 0002, 0003, 0004, 0006, 0009; camera_autonotify 0001, 0002), "Proposed" (appliance_autonotify 0001), "Closed: implemented in 0.11.0" (homeassistant-repl 0001, 0002) and free text such as "Phases 2 and 3 built" (camera_autonotify 0003, 0004). Left alone: RFCs read by the site's RFCs page as drafts need fixing in each repo.
- **No parseable status in the header:** supernotify 0014 to 0018 (a different header layout; not read further).
- **Close candidates** where the status already says built: camera_autonotify 0011 to 0015 ("Implemented, but for ..."), homeassistant-repl 0003 (Partially Implemented), updates2mqtt 0002 (phases 0 and 1 in 1.18.0), supernotify 0001 and 0011 (partially complete).
- **Responsibility:** the RFCs all name Jey Burrows; no other owner.

## Branches
No open PRs elsewhere, so every non-`main`/`gh-pages`/`badges`/Dependabot/agent branch counts. Four found, all under 4 weeks old, so none challenged yet (recheck 2026-12-28 onwards):
- boat-tech-directory `whats-new-and-signalk-trends` (2 ahead, 25 behind) and `whats-new-plugins-and-hero` (2 ahead, 22 behind), last commits 12-12.
- updates2mqtt `feat/pinned-releases` (1 ahead, 7 behind), 12-09.
- hq-private `homeassistant-prod-ha-repl-102` (1 ahead, 107 behind), 12-04.
The 26 merged leftovers and 5 `ha-floor-2026.6` branches from last week are gone ([#178](https://github.com/rhizomatics/hq-private/issues/178) closed).

## For other roles
- pm: aws-migration stalled 35 days with the 11-27 `blocked/` proposal unanswered (carried from last week; for the December refinement).
- pm: ~20 RFC statuses sit outside `policies/design.md`'s set, and "Complete" is the commonest. Either the policy gains a synonym or each repo's RFCs get fixed; a policy question, not mine to settle.

## Handed to pm
None new filed this run: the two items above are carried in this report and the existing handoff issues ([#202](https://github.com/rhizomatics/hq-private/issues/202) to [#212](https://github.com/rhizomatics/hq-private/issues/212)) already cover roadmap and policy decisions.

## Changes made
hq `main`: moved `projects/ready/hq-data-from-stats.md` to `active/` with a Log entry; Log entry on aws-migration. `mise` isn't available here, so `mise run check-hq` wasn't run.
