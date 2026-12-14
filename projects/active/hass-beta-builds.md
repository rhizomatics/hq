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

- [ ] @pair Reusable workflow in hq, `.github/workflows/reusable-ha-beta.yml`: find the newest HA pre-release on
  PyPI newer than the latest stable; if none, exit green. Otherwise install `homeassistant` and
  `pytest-homeassistant` at that version over the locked environment and run the repo's tests. Inputs for the
  test command and any extra system packages (supernotify needs `libturbojpeg0`)
- [ ] @pair Caller template in `admin/templates/workflows-optional/ha-beta.yml`: daily cron plus
  `workflow_dispatch`, pinned to an hq release like the other admin workflows; synced by `sync-admin`
- [ ] @human Decide how a failing beta run surfaces (see **Questions**)
- [ ] @pair Add it to supernotify first and run it by hand against 2026.12.0b7 to prove the workflow, then the
  other five products (one PR per repo)
- [ ] @human Merge the PRs before the 2027.1 beta

After it's running:

- [ ] @pair The daily check picks up failing beta runs and files the issue or opens the fix PR
- [ ] @pair `policies/hass-alignment.md`: products are tested against each beta, breakage fixed before release
  (extends "New HA Features ... supported within the month")
- [ ] @agent `/platform-review` and `/alignment-review` check the beta runs ran for the month's beta and their
  failures were followed up
- [ ] @pair Lookahead from merged HA PRs, beta release notes and approved architecture decisions: a process
  between daily and monthly (scope item above)
- [ ] @pair Optional: keep running against the new release for a post-release cooldown
- [ ] @pair Optional: end-to-end run on the HA `beta` container in a controlled devenv1 environment

## Questions

- **Where does a beta failure go?** Options: (a) the existing daily `/support-sweep` or `/security-escalation`
  routine reads each repo's latest beta run and files an hq issue; (b) the workflow itself opens or updates one
  issue in the product repo, labelled `ha-beta`, closed by the next green run. (b) needs no agent to notice and
  keeps the trail with the code; (a) keeps the product repos' issue lists for users. Proposed: (b) for the
  failure, plus the daily check turning it into a fix PR where the cause is clear.
- **Which daily process owns it?** Support sweep is about users waiting; a platform break is closer to the
  architect's platform review. Proposed: a short daily step under the architect, or an extra check in
  `/dependabot-sweep`, which already reads CI state across the repos.

## Log

- 2026-12-02: proposed for Home Assistant and SignalK together.
- 2026-12-14: moved to `active/` for Home Assistant, aiming to run for the 2027.1 beta; SignalK split out to
  `proposed/signalk-beta-builds.md`. Checked PyPI: `homeassistant` and `pytest-homeassistant` both publish every
  beta at matching versions.
