# Platform changes, 2026-Q4

First architecture review, so there is no previous `_platform-changes.md`. The baseline is the
supported windows as of 1 Nov 2026, built on the 2026-10 ecosystem report (which covered HA 2026.10,
the 2026.11 beta and SignalK v2.32 to v2.35.1, so those aren't repeated).

- **HA window:** 2026.5.0 to 2026.11.x (2026.11.0 ships Wed 4 Nov). `reference/project_standards.md`
  updated to match. Python is 3.14 throughout (`requires-python >=3.14.2` at 2026.5.0 and on `dev`),
  so there's no Python change inside the window.
- **SignalK window:** starts 2026-05-01, so the floor is **v2.26.0** (25 Apr), up to v2.35.1.
  Plugins still declare `>=2.25.0`, and the cadence is decided in hq#53. Node stays `>=22`.
- **Docs moved:** developers.home-assistant.io, the data portal and the design site are now
  contributors.home-assistant.io (16 Oct). Old URLs redirect, with no end date given. The
  architecture-review skill and `policies/hass-alignment.md` links are updated in hq.

## Home Assistant

### Quality Scale

The checklist at contributors.home-assistant.io/core/quality-scale/rules/ has **54 rules, identical to
the set supernotify verified on 2026-08-06** (HA 2026.7): Bronze 20 (corrected 11-04 from 21, which didn't add up to 54; including `brands`,
`docs-triggers`, `docs-conditions`), Silver 10, Gold 21, Platinum 3. Nothing has been added, removed,
renamed or moved between tiers since. The hassfest `quality_scale.py` commits from 28 Sep to 28 Oct
are per-integration level changes, the Marketplace and debug-console additions and the URL move.
None change a rule. Older history wasn't paged.

### Deprecations and breaks that touch our code (dev blog, May to Oct)

| Change | Breaks | Affects | Status |
|---|---|---|---|
| Update listener plus `async_update_reload_and_abort` or `_abort_if_unique_id_configured` reload ([post](https://contributors.home-assistant.io/blog/2026/05/07/config-entry-listener-together-with-reloading-methods/)). HA source: `report_usage(... breaks_in_ha_version="2026.12.0")` | **2026.12** | remote_logger reauth (config_flow.py:197 with remote_logger.py:108) | **Breaking soon.** Fixed in [remote_logger#101](https://github.com/rhizomatics/remote_logger/pull/101). supernotify already compliant (config_flow.py:252). autoarm and appliance not affected (no `updates=` reload; appliance uses `OptionsFlowWithReload` with no listener) |
| Devices limited to one config entry and one subentry (2026.8); `DeviceEntry.config_entries`, `via_device`, `async_get_device()` warn, removed 2027.8; `default_*` removed 2027.9 | 2027.8 to 2027.9 | supernotify `hass_api.py:887-891` | Handled: reads `config_entry_id` with a pre-2026.8 fallback. Drop the fallback when the floor passes 2026.8 (Feb 2027) |
| Condition objects as callables deprecated; scripts need `async_unload` ([post](https://contributors.home-assistant.io/blog/2026/05/13/condition-script-api-changes/)) | 2027.1 | supernotify (hass_api.py:745, :758, :781) and autoarm (hass_api.py:76, :97) call `ConditionsChecker` objects. `async_check`/`async_unload` are in 2026.5.0 but **not 2026.4.0**, their current floor | **Breaking soon.** [hq#72](https://github.com/rhizomatics/hq-private/issues/72): floor to 2026.5.0, then switch (batch 2) |
| `show_advanced_options` deprecated, always True | 2027.6 | none found (grep across all 5 HA repos) | — |
| MQTT `publish`/`async_publish` no longer accept `qos=None`/`retain=None` | 2027.6 | supernotify MQTT transport goes through the `mqtt.publish` action, not the Python API | — |
| `home_assistant_start` flag of `async_initialize_triggers` | 2027.8 | none found | — |
| Entity lifecycle: `async_entity_id_changed` (2026.11). Entities overriding `async_added_to_hass` keep remove-and-re-add on rename until 2027.11 | 2027.11 | all HA repos with entities | Improvement, no action yet |
| `UpdateEntity.has_update` (2026.11) | — | updates2mqtt only if the MQTT platform exposes it (it doesn't today) | Watch |
| Config entry functions return None, `step_id` required, `DeviceInfo` dataclass, `RestoreStateData.last_states` | — | — | Covered in ecosystem 2026-10: no changes needed |

### Release notes 2026.5 to 2026.9 (2026.10 and 2026.11 are in ecosystem 2026-10)

- **2026.5:** mobile app notifications are now **notify entities** (supernotify's mobile_push
  transport: check in its review). MQTT gains date/time platforms. Update conditions added.
- **2026.6:** Advanced mode removed from user profiles. MQTT message expiry interval option.
- **2026.7:** trigger `update.update_became_available` renamed `update.became_available`
  (updates2mqtt users' automations; its docs don't use either). SMTP gains notify entities
  (supernotify email transport: check in its review).
- **2026.8:** devices limited to one config entry (above). MQTT sets `via_device_id`.
- **2026.9:** **installing, skipping or clearing an update needs an admin user** (updates2mqtt:
  docs note, [hq#68](https://github.com/rhizomatics/hq-private/issues/68)). A persistent
  notification update now fires `update_type: updated` (supernotify, if it listens). Probatio
  replaces voluptuous.

Nothing in the window touches `alarm_control_panel` (autoarm), `logger`/`system_log` (remote_logger)
or the MQTT update platform's discovery schema.

### MQTT discovery (for mqtt-service products)

The current docs ([mqtt](https://www.home-assistant.io/integrations/mqtt/),
[update.mqtt](https://www.home-assistant.io/integrations/update.mqtt/)) make `origin` mandatory for
device-based discovery and recommend it otherwise. They call publishing availability "best
practice". `default_entity_id` is the way to set entity IDs. Unknown keys in a discovery payload
are dropped silently (`REMOVE_EXTRA`). `release_summary` is documented as max 255 characters,
and HA cuts it to that in `UpdateEntity.state_attributes`.

## SignalK

Server releases v2.26.0 to v2.31.1 (since the window floor), as they affect plugins:

| Release | Change | Affects |
|---|---|---|
| v2.27.0 | ack/silence cleared when a notification returns to normal | teltonika-sms |
| v2.28.0 | Notification API release 2 (raise, update, clear). Redesigned App Store with detail pages, indicators tab and CI matrix | teltonika-sms; all (App Store) |
| v2.30.0 | `setDefaultMetadata` for plugin-suggested metadata | plugins emitting their own paths (bluetti, datalab) |
| v2.31.0 | **Plugin routes admin-only by default**; `router.access('readonly'/'readwrite')` to open them. `registerWebSocket`. **BLE Provider API (`app.bleApi`)** | any plugin with HTTP routes used by non-admins; BLE plugins (bluetti, einklabel, ble-sensors) |
| v2.31.1 | server-managed Bluetooth connections default off | BLE plugins |
| v2.32 to v2.35.1 | BLE fixes, `convertToDisplayUnits`, plugins stopped on server stop, plugin-ci changes | see ecosystem 2026-10 |

Plugin docs (`docs/develop/plugins/`): `stop()` may return a Promise so `start()` waits for it. Put
regenerable downloads under `getDataDirPath()/cache/` with a `CACHEDIR.TAG` (#3198). Use the
Resources/Course APIs rather than ad-hoc routes. App Store publishing (`publishing.md`) wants
`signalk.displayName`, `appIcon` (128px or larger, square), `screenshots` (first is the hero, under
about 500 KB, 1280x800), a top-level `author`, `CHANGELOG.md`, the reusable plugin-ci for the
Indicators tab, and `prepublishOnly` (install scripts don't run). New category keywords:
`plotter-extensions`, `database`.

`SignalK/specification`: GNSS lever-arm correction schema (May to Jul), autopilot target wind angles
aligned with `environment.wind` and `sensors.fromCenter` sign fixed (Aug), 1.8.4 (Oct). None
of our plugins emit those paths.

Since the BLE Manager API (v2.31.0) is newer than the v2.26.0 floor, BLE plugins must check
`app.bleApi` at runtime. bluetti and einklabel both do. einklabel's comments and schema text say
">= 2.32.0", while the API shipped in 2.31.0 (bluetti says 2.31.0). This is cosmetic.

## Data gaps

- The dev blog was read from post titles plus 10 posts that touch our APIs. Frontend and
  dashboard posts weren't read (no custom cards in our repos).
- `SignalK/signalk-server` and `home-assistant/core` aren't reachable by `gh api` in this session.
  I used WebFetch, and HA source was checked from installed wheels (2026.4.0 and 2026.10.3).

## Run notes

- **2026-11-01, batch 1 of 5:** remote_logger, signalk-einklabel-plugin and updates2mqtt (14 products
  in scope, batch size 3). There was no previous quarter to rank by gap, so I picked the 3 major
  products with known gaps, one per family. Done: 11 remain (5 HA, 5 SignalK, anpr2mqtt).
  `signalk-ble-sensors-plugin` is in the org but not in `repos.toml` (the registry check has it),
  so it's out of scope until it's registered.
- **Handoffs picked up:** ecosystem 2026-10 to architect (einklabel and BLE Manager): the premise
  is out of date, and the real gap is the default (hq#67). alignment 2026-11 (missing
  `quality_scale.yaml`): remote_logger done (#102); appliance and homeassistant-repl in later batches.
- **Outputs:** PRs [remote_logger#101](https://github.com/rhizomatics/remote_logger/pull/101)
  (2026.12 break; merge before about 2 Dec) and [#102](https://github.com/rhizomatics/remote_logger/pull/102).
  Issues [hq#66](https://github.com/rhizomatics/hq-private/issues/66),
  [hq#67](https://github.com/rhizomatics/hq-private/issues/67) and
  [hq#68](https://github.com/rhizomatics/hq-private/issues/68).

- **2026-11-02, batch 2 of 5:** supernotify, autoarm, signalk-bluetti-plugin. `signalk-ble-sensors-plugin`
  is now in `repos.toml`, so 15 are in scope: 12 remained, batch size 3. There was still no previous
  quarter to rank by, so I took the products with open checks from batch 1 (supernotify, autoarm)
  and the remaining major SignalK BLE plugin. 9 remain: appliance, camera, homeassistant-repl,
  datalab, einklabel-genai, teltonika-sms, delta-squelch, ble-sensors, anpr2mqtt.
  - Outputs: PRs [supernotify#310](https://github.com/rhizomatics/supernotify/pull/310),
    [autoarm#140](https://github.com/rhizomatics/autoarm/pull/140) (raises to Silver) and
    [signalk-bluetti-plugin#24](https://github.com/rhizomatics/signalk-bluetti-plugin/pull/24) (time
    remaining 60 times too low). Issues [hq#72](https://github.com/rhizomatics/hq-private/issues/72)
    and [hq#73](https://github.com/rhizomatics/hq-private/issues/73).
  - Picked up: the batch 1 "next batches" notes (mobile_push, SMTP and the condition API, all
    checked in supernotify.md). alignment 2026-11's `quality_scale.yaml` handoff: appliance and
    homeassistant-repl remain for later batches.
  - Review requests can't target `jeyrb` (they're the PR author), so the PRs are assigned instead,
    as in batch 1.
  - Gaps: the PyPI mirror here stops at HA 2026.2.3, so HA source was read from
    github.com tags (2026.4.0, 2026.5.0, 2026.10.3). The npm registry was unreachable, so bluetti's
    suite was only partly run (see its file).

- **2026-11-03, batch 3 of 5:** appliance_autonotify, signalk-datalab-plugin. 9 remained, so the
  batch size was 2. There was no previous quarter to rank by, so I took the HA integration with the
  open alignment handoff and the remaining major SignalK plugin. 7 remain: camera_autonotify,
  homeassistant-repl, einklabel-genai, teltonika-sms, delta-squelch, ble-sensors, anpr2mqtt.
  - Outputs: PR [appliance_autonotify#34](https://github.com/rhizomatics/appliance_autonotify/pull/34)
    adds `quality_scale.yaml`, Silver, removal docs and floor 2026.5.0, and is assigned to jeyrb.
    Issue [hq#75](https://github.com/rhizomatics/hq-private/issues/75) covers datalab cross-origin isolation.
  - Picked up: the alignment 2026-11 `quality_scale.yaml` handoff. appliance is done, and
    homeassistant-repl remains.
  - camera_autonotify and signalk-ble-sensors-plugin are in `repos.toml` but weren't attached to
    this session, so they need `add_repo` when their turn comes. The appliance repo is now
    `appliance_autonotify` on GitHub, and the attached `appliances_autonotify` clone only reads.
    The fresh clone was attached with `add_repo` to open the PR.
  - Gaps: SignalK server source (how webapps are served) wasn't readable. Raw GitHub returned a 404,
    and GitHub code search needs a login. Local `uv` is older than the lock format, so
    appliance's `uv.lock` was edited by hand (specifier only), and CI will confirm it.

- **2026-11-04, batch 4 of 5:** homeassistant-repl, signalk-teltonika-sms-plugin. 7 remained, so the
  batch size was 2. There was no previous quarter to rank by, so I took the HA integration with the
  open alignment handoff (no `quality_scale.yaml`) and the SignalK plugin most exposed to the
  v2.27/v2.28 notification changes. 5 remain: camera_autonotify, einklabel-genai, delta-squelch,
  ble-sensors, anpr2mqtt (batch size 1 from here).
  - Outputs: PRs [homeassistant-repl#17](https://github.com/rhizomatics/homeassistant-repl/pull/17)
    (**v0.14.0 can't load on its 2026.8 floor**: imports probatio, reproduced; release 0.14.1 after
    merging), [homeassistant-repl#18](https://github.com/rhizomatics/homeassistant-repl/pull/18)
    (`quality_scale.yaml`) and [signalk-teltonika-sms-plugin#27](https://github.com/rhizomatics/signalk-teltonika-sms-plugin/pull/27)
    (keeps texting after a disable that comes mid-start; fails on servers before 2.28.0), all assigned
    to jeyrb. Plus [homeassistant-repl#19](https://github.com/rhizomatics/homeassistant-repl/pull/19):
    every PR there, including #17 and #18, fails CI on the docs publish step. Merge it first. No hq
    issue: the PRs are the to-dos.
  - Picked up: alignment 2026-11's `quality_scale.yaml` handoff, now complete (homeassistant-repl was
    the last). hq#53: the maintainer approved the policy amendment on 10-29, but it hadn't been
    applied. It's now in `policies/signalk_versions.md` in hq, and the issue is closed.
  - Lesson for the remaining batches: both bugs are APIs used above the declared floor, which CI
    never runs (HA: locked release only; SignalK: plugin-ci's integration job is off). Check every
    platform API a product calls against the floor release, not only the release notes.
  - Gaps: npm's registry doesn't resolve here (ENOTFOUND) and unpkg is blocked, so teltonika#27
    wasn't compiled or tested locally. Server-api types were read on github.com. HA 2026.8.0 was
    installed from PyPI, which now works here.

- **2026-11-05, batch 5:** anpr2mqtt. 5 remained, so the batch size was 1. There was no previous
  quarter to rank by, so I took the product with the most users of the five (1,229 GHCR pulls), which
  had also just shipped v1.2.0 and is the last mqtt-service. 4 remain: camera_autonotify,
  einklabel-genai, delta-squelch, ble-sensors. camera_autonotify and ble-sensors still need `add_repo`.
  - Outputs: PR [anpr2mqtt#162](https://github.com/rhizomatics/anpr2mqtt/pull/162), assigned to
    jeyrb: target sensors got a new `unique_id` each restart (`hash()`), and the discovery republish
    blocked the MQTT thread. Release 1.2.1 after merging. No hq issue.
  - Picked up: nothing new was addressed to architect in the latest reports. The alignment 2026-11
    `AGENTS.md` item is for agent-accessibility.
  - Lesson for the remaining batches: grep for `hash(` wherever an ID must survive a restart.
    `hash()` of `str` is per-process. The same applies to any long sleep inside a paho or SignalK
    callback.
  - Gaps: `codespell` isn't in anpr2mqtt's dev group (pre-commit only), so it wasn't run. The 2
    `anprtools ocr_file` tests need `tesseract`, which isn't installed here; they're green in CI.

- **2026-11-06, batch 6:** camera_autonotify. 4 remained, so the batch size was 1. There was no
  previous quarter to rank by, and none of the 4 has install numbers (camera has no HA analytics yet,
  and ble-sensors isn't on npm). So I took the last HA integration, the one most likely to have the
  largest gap, as appliance's sibling with no `quality_scale.yaml`. 3 remain: einklabel-genai,
  delta-squelch, ble-sensors.
  - Outputs: PR [camera_autonotify#9](https://github.com/rhizomatics/camera_autonotify/pull/9),
    assigned to jeyrb. It adds `quality_scale.yaml`, Silver and removal docs, and brings `hacs.json`
    and the README up to the 2026.5 floor that `pyproject.toml` and CI moved to on 5 Nov. No hq issue.
  - Access: `add_repo` attaches camera_autonotify with push access, and the clone is at
    `/home/user/camera_autonotify`. `signalk-ble-sensors-plugin` is public and readable by anonymous
    clone. It needs `add_repo` with `access: "push"` for the API and a PR when its turn comes.
  - Picked up: nothing new is addressed to architect in the latest reports.
  - Gaps: the local uv only offers Python 3.14.6, and the lock wants 3.14.10 or later. So the suite ran
    unlocked in a 3.14.6 venv against HA 2026.5.4, and CI covers the locked run.

- **2026-11-07, batch 7:** signalk-ble-sensors-plugin. 3 remained, so the batch size was 1. There was
  no previous quarter to rank by, so I took the one with the most users: its first npm week was 434
  downloads, against 184 for einklabel-genai and 133 for delta-squelch over the month. It's also the
  third BLE Manager plugin. 2 remain: einklabel-genai and delta-squelch.
  - Outputs: PRs
    [signalk-ble-sensors-plugin#2](https://github.com/rhizomatics/signalk-ble-sensors-plugin/pull/2)
    and [#3](https://github.com/rhizomatics/signalk-ble-sensors-plugin/pull/3), both assigned to
    jeyrb and green in CI. No hq issue.
    - #2: Meter Plus °F and Xiaomi atc1441 temperatures were wrong. Release 1.0.2 after merging.
    - #3: humidity moves to the spec `relativeHumidity` path. It's a rename, so it's the maintainer's
      decision, as 1.1.0. Merge #2 first; #3 then needs a CHANGELOG rebase.
  - Picked up: nothing new is addressed to architect in the latest reports.
  - Lesson for the remaining batches: test fixtures built from the decoder's own reading of a format
    can't catch a misread format. Check byte layouts against the vendor spec or a reference parser
    (pySwitchbot, ESPHome), not against the tests.
  - Gaps: npm doesn't resolve, so oxfmt and oxlint ran only in CI. There were no real captures for
    the fixed formats. I couldn't read the server's `setDefaultMetadata` docs (404), so that row is
    unverified.

- **2026-11-08, batch 8:** signalk-delta-squelch-plugin. 2 remained, so the batch size was 1. With no
  previous quarter to rank by gap, I took the plugin that rewrites every delta first. 1 remains:
  einklabel-genai. No new handoffs were addressed to architect. Batch 7's alignment handoff (oxlint pin drift)
  is confirmed here too, see the product file.
  - Outputs: PR [signalk-delta-squelch-plugin#19](https://github.com/rhizomatics/signalk-delta-squelch-plugin/pull/19)
    (docs). Issue [hq#82](https://github.com/rhizomatics/hq-private/issues/82) (heartbeat vs source
    priorities, and pruning).

- **2026-11-09, batch 9 (last):** signalk-einklabel-genai-plugin, the only one left. All 15 products
  in scope are now reviewed for 2026-Q4.
  - Outputs: PR [signalk-einklabel-genai-plugin#28](https://github.com/rhizomatics/signalk-einklabel-genai-plugin/pull/28),
    assigned to jeyrb: a disabled plugin kept calling the LLM, plus a cache-file race. Release 0.3.2
    after merging. CI on #28 and `main` is red from a new SignalK plugin-ci check that rejects the
    core plugin as a dependency: decision in [hq#89](https://github.com/rhizomatics/hq-private/issues/89).
  - Picked up: nothing new addressed to architect. One alignment handoff (config path) in the product file.
  - Gaps: npm unreachable, so #28 wasn't built or tested locally; CI covers it. `git merge` of the local
    `main` in hq-private refused (unrelated histories), so this run worked from a detached `origin/main`.

## For other roles

- **infra-lead (github-review):** supernotify, autoarm and appliance each carry their own copy of
  the oldest/newest HA test matrix, with release labels hard-coded to `2026.4`/`2026.10`.
  remote_logger and homeassistant-repl have none. The labels have to move every month in 5 repos.
  That's the threshold for a reusable workflow in `rhizomatics/.github` taking `ha-oldest` as an input.
  The pin step is identical in supernotify and appliance `ci.yml`.
- **tech-writer:** updates2mqtt admin-only install note (hq#68). einklabel: whether the plugin
  works on a secured server without read-only access (its self-HTTP calls send no token). Check
  before documenting.
- **pm (roadmap):** einklabel `convertToDisplayUnits` (already handed over in ecosystem 2026-10)
  would also remove one of the unauthenticated self-HTTP calls.
- **Next batches:** check supernotify's mobile_push transport against 2026.5 notify entities and
  its email transport against 2026.7 SMTP notify entities. Check supernotify and autoarm for
  condition/script objects (2027.1 deprecation).
- **infra-lead (batch 2):** signalk-bluetti-plugin has a stray top-level `workflows/` directory
  (copied from einklabel, never run). Details in `signalk-bluetti-plugin.md`. The HA CI label
  handoff above still applies: supernotify and autoarm both still test `2026.4`/`2026.10`.
- **tech-writer (batch 2):** supernotify's Gold docs gaps: docs-data-update, docs-supported-functions,
  docs-troubleshooting (symptoms and fixes, not only tools) and docs-examples (blueprints). See
  `supernotify.md`.
- **infra-lead (batch 4), HA oldest-release CI:** homeassistant-repl shows the cost of the missing
  oldest-release job. v0.14.0 shipped unable to load on 2026.8 (fixed in homeassistant-repl#17). Its
  `python-package.yml` tests only the locked HA. That makes 6 HA repos for the reusable
  workflow proposed above, with repl's own floor (`2026.8.0`) as the `ha-oldest` input.
- **infra-lead (batch 4), homeassistant-repl CI (fixed, for information):** `Github Deploy` has
  failed on every PR since at least 1 Nov, Dependabot's included, because ProperDocs' `git pull`
  fails on the merge ref, so `ci-ok` is red. The badge step was force-pushing PR coverage to
  `badges`. [homeassistant-repl#19](https://github.com/rhizomatics/homeassistant-repl/pull/19)
  limits both steps to `push`. dependabot-sweep: repl's bump PRs will stay red until #19 is merged and they're rebased.
- **infra-lead (batch 4), SignalK plugin-ci:** `enable-armv7` is now "Deprecated and ignored"
  upstream, so drop it from every plugin's `signalk-ci.yml`. Consider `enable-signalk-integration: true`
  with `signalk-server-versions: '["<window floor>", "latest"]'`. The amended policy now says the
  window applies to the CI matrix. It's unverified whether the integration job would have caught
  teltonika's pre-2.28 failure (it only installs and starts the plugin).
- **alignment-review (batch 5), anpr2mqtt mypy config:** `pyproject.toml:106` has a `[mypy]` table
  (`plugins = "pydantic.mypy"`) that mypy never reads, since pyproject needs `[tool.mypy]` (line 200
  already exists). So the pydantic plugin is off, and settings.py is the core of the app. mypy runs
  only through the `mirrors-mypy` pre-commit hook, which has no `additional_dependencies`. So moving
  the plugin into `[tool.mypy]` also needs `pydantic` added there, or pre-commit.ci breaks. A local
  `uv run mypy src` shows 2 `import-untyped` errors that the isolated hook doesn't. No other
  Python repo has the stray table.
- **infra-lead (batch 6), HA floor drift:** camera_autonotify moved `pyproject.toml` and its CI
  oldest label to 2026.5 on 5 Nov but left `hacs.json` (what HACS enforces) on 2026.4.0. That's the
  same drift appliance had before #34. Camera is the 4th HA repo with its own hand-edited matrix
  (with supernotify, autoarm and appliance), and all 6 are candidates for the reusable workflow. Add a
  check to the proposed reusable workflow (`rhizomatics/.github`) that fails when the `hacs.json`
  `homeassistant`, the `homeassistant>=` in `pyproject.toml` and the `ha-oldest` input disagree. It's a
  few lines of Python and catches this every time.
- **agent-accessibility (batch 6):** camera_autonotify has no `CLAUDE.md` or `AGENTS.md`. Every
  other HA repo has `.claude/CLAUDE.md`. appliance's is the closest model, since the two share layout,
  discovery and the Supernotify/no-Supernotify split.
- **alignment-review (batch 7):** signalk-ble-sensors-plugin pins pre-commit oxlint/oxfmt (v1.60.0/v0.74.0)
  well behind its `package.json` (^1.91.0/^0.76.0), and keeps einklabel's `*.test.ts` comment in a JS
  repo. Check the other JS plugins (bluetti, delta-squelch) for the same pin drift.
