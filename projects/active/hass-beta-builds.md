---
title: Home Assistant beta builds
summary: Test every Home Assistant product against each HA beta as it lands, so breakage is found and fixed before the monthly release reaches users.
lead: architect
owner: jeyrb
started: 2026-12-14
productline: homeassistant
labels: ci, testing
---

# Home Assistant beta builds

## Goal

Each Home Assistant product is built and tested against the latest public HA beta, triggered when a new beta is
published, and anything that breaks becomes an issue or PR before the monthly release. Target: running for the
2027.1 beta, expected around Wednesday 2026-12-30 (betas land the Wednesday before the first-Wednesday release:
2026.12.0b0 on 2026-11-25, 2026.12.0 on 2026-12-02), released around 2027-01-06. The holidays may move both.

SignalK is split out to [SignalK beta builds](../proposed/signalk-beta-builds.md), since it has no tagged beta
or release candidate to build against.

## Scope

As first proposed (2026-12-02):

- A build and test that runs off latest public beta, and triggered when a new beta version is available
  - The normal release build shouldn't break for unreleased platform changes
- Monitor this in the daily support checks and raise issues or PRs depending on the type/complexity/certainty of change

The regular platform alignment reviews should take these into account, ensuring the builds are being executed and
issues followed up.

Further lookahead is possible from merged PRs, and beta release notes - together with approved architecture
decision records, should also be incorporated into regular review (process to be determined, since a monthly or
quarterly review not appropriate for a stream of merged PRs ).

Possibly extend the parallel build into a post-release cooldown of the published release, so that issues can still
be detected and users who move early supported, without additional exposure.

## Context

- Both `homeassistant` and `pytest-homeassistant` are published to PyPI for every beta (`2026.12.0b0` … `b7`),
  at matching versions, so a beta can be tested exactly the way CI already tests older releases.
- supernotify's `ci.yml` already pins a matrix row to another HA release: `uv pip install --no-config
  "homeassistant==…" "pytest-homeassistant==…"` and `uv run --no-sync pytest`. A beta build is the same step with
  the beta's version, in its own workflow so its failures never touch `ci-ok` or a release.
- Lock files hold stable releases only (`prerelease = "disallow"`, `policies/project_standards.md`): the beta is
  installed over the lock in the beta workflow, never locked.
- The HA container image has `beta` and `rc` tags, for an end-to-end run in a controlled environment on devenv1
  ([Self hosted dev environments](selfhost-dev-environments.md)). Not needed for the first beta; unit tests
  against the beta package catch most breakage.
- Products: supernotify, autoarm, remote_logger, appliance_autonotify, camera_autonotify and homeassistant-repl's
  `ha_repl_server` integration.

## Plan

Before the 2027.1 beta (~2026-12-30):

- [x] @pair Reusable workflow in hq, `.github/workflows/reusable-ha-beta.yml`: tests against the newest
  `homeassistant` on PyPI, beta included, when it's newer than `uv.lock`'s, installing it and the matching
  `pytest-homeassistant` over the locked environment; opens, comments on and closes the repo's `ha-beta` issue
  (2026-12-14, on the hq branch `ha-beta-builds`). Tried locally: the version picker in all three cases, and
  supernotify's suite on 2026.12.0b7 (3137 passed)
- [x] @pair Caller template `admin/templates/workflows-optional/ha-beta.yml`: daily at 07:23 UTC plus
  `workflow_dispatch` with an optional version; `ha-beta` in the shared `labels.yml` (2026-12-14)
- [x] @human Decide how a failing beta run surfaces (2026-12-14, see **Decisions**)
- [x] @pair Deployments page: beta runs in a section of their own, never counted in a repo's build state; a
  separate platform beta line on product pages (2026-12-14)
- [x] @pair Policy (`policies/hass-alignment.md`, Platform betas), daily process `/ha-beta-check` (architect), and
  the monthly platform review's check that the runs happened and their issues were followed up (2026-12-14)
- [x] @human Review and merge the hq PR, then tag the hq release that includes `reusable-ha-beta.yml` (hq#73, v1.3.0, 2026-12-14)
- [x] @agent Move the template pins to that release (2026-12-14)
- [x] @pair Add `ha-beta.yml` to the six products, one PR each (2026-12-14): supernotify#390, autoarm#178,
  remote_logger#174, appliance_autonotify#103, camera_autonotify#77, homeassistant-repl#101. Each suite passed
  locally against 2026.12.0b7 with the workflow's own steps
- [X] @human Merge the product PRs before the 2027.1 beta
- [x] @agent After merge, dispatch `ha-beta` on supernotify against 2026.12.0b7 to prove it end to end on GitHub (its scheduled runs on `main` passed 2026-12-25 to 2026-12-27)
- [X] @human Create the `hq: architect - daily` cloud routine for `/ha-beta-check`, 08:40 UTC (claude.ai/code/routines)
- [] @agent Check the first real beta run in each repo (2027.1.0b0, ~2026-12-30)

Later:

- [ ] @pair Lookahead from merged HA PRs, beta release notes and approved architecture decisions: a process
  between daily and monthly (scope item above)
- [ ] @pair Optional: end-to-end run on the HA `beta` container in a controlled devenv1 environment

The post-release cooldown came for free: the workflow tests the newest release whether beta or stable, so a new
stable release is tested until the lock catches up with it.

## Decisions

- 2026-12-14 jeyrb: a failing beta run opens one `ha-beta` issue in the product repo, opened by the workflow
  itself and closed by its next green run.
- 2026-12-14 jeyrb: the daily follow-up is the architect's, with a one-off guard: act only once an issue has had
  more than two red runs.
- 2026-12-14 jeyrb: beta runs are shown apart from builds on the HQ site, as they can be expected to break
  sometimes and don't mean anything is wrong with the current product.

## Log

- 2026-12-02: proposed for Home Assistant and SignalK together.
- 2026-12-14: moved to `active/` for Home Assistant, aiming to run for the 2027.1 beta; SignalK split out to
  `proposed/signalk-beta-builds.md`. Checked PyPI: `homeassistant` and `pytest-homeassistant` both publish every
  beta at matching versions.
- 2026-12-14: built the workflow, caller template, site split, policy and the `/ha-beta-check` process on the hq
  branch `ha-beta-builds`. Issues opened by the workflow's token don't trigger the auto-assign workflow, so a one-off
  pings nobody; runs dispatched on a branch (to prove a fix) never touch the issue.
- 2026-12-14: hq v1.3.0 tagged with the workflow (hq#73), templates pinned to it (hq#74), and PRs opened in all six
  Home Assistant repos. Every suite passes on 2026.12.0b7. Nothing runs for real until the 2027.1 beta, as every lock
  already has the newest release.
- 2026-12-28: project review: `ha-beta` has run on a schedule on supernotify's `main` three days running (12-25 to 12-27), all green, so the end-to-end proof is done. Next: the first real beta run, 2027.1.0b0 (~12-30).
