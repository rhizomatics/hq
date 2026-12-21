# camera_autonotify, architecture review 2026-Q4

Reviewed at `main` 73c0f53 (5 Nov), v0.3.1 (pre-release line, first published 22 Oct), against the HA
window 2026.5.0 to 2026.11. This is the first review, so there's no previous file.

**Headline:** a young, clean integration in the same mould as appliance_autonotify. It had no
`quality_scale.yaml` and no declared level, but every Bronze and Silver rule except removal docs
already held. [camera_autonotify#9](https://github.com/rhizomatics/camera_autonotify/pull/9) adds
the file, the docs and `silver`. It also finishes yesterday's floor move: `pyproject.toml` and CI went
to 2026.5, but `hacs.json` and the README stayed on 2026.4. #9 is assigned to jeyrb. There's no hq
issue, because the PR is the to-do.

## Platform conformance

| Finding | Tag | Where | Action |
|---|---|---|---|
| Floors disagree. `hacs.json` and README say 2026.4, but `pyproject.toml` and the CI matrix say 2026.5 (commit 5e35e4a, 5 Nov). The no-Supernotify path sends to `mobile_app` notify entities, which only exist from 2026.5. On 2026.4 that path finds no targets and only logs a warning | non-conformant | hacs.json:3; README.md:18; notifier.py:129-135 | #9 |
| README says every camera gets a linked device. That's only true from 2026.8 (`compat.LINKED_DEVICES`) | docs | README.md:57; compat.py:25; device.py:23 | #9 |
| Each entry keeps the Frigate entry ID it was found under. If Frigate is deleted, or removed and added again, `frigate_config()` returns None for that ID forever. The old entries then sit in "retrying setup" for good, next to the new set that discovery creates. Fix: in setup, raise a repair or `ConfigEntryError` when `hass.config_entries.async_get_entry(source_entry_id)` is None, or remove the entries when their Frigate entry is removed | improvement (Gold: stale-devices, repair-issues) | `__init__.py`:39-41; discovery.py:116 | in the yaml as todo, M |
| `ConfigEntryNotReady` messages are literal strings | improvement (Gold) | `__init__.py`:41, :43 | in the yaml as todo, S |
| "Nothing to notify" is only logged. It's a repair-issue candidate | improvement (Gold) | notifier.py:135 | in the yaml as todo |

Checked and fine:
- **Floor.** 101 tests pass against HA 2026.5.4 (local Python 3.14.6 venv, 98.5% coverage), and CI is
  green on 73c0f53 for oldest (2026.5) and latest (2026.11). The lesson from batch 4 was to check every
  platform API a product calls against the floor release. The APIs here are `OptionsFlowWithReload`,
  `section`, `notify.send_message`, `entry.async_create_background_task`,
  `mqtt.async_wait_for_mqtt_client` and `discovery_flow`. All of them are in 2026.5, and the suite
  exercises them there. `async_get_device_by_identifier` is feature-detected in compat.py.
- **Release notes in the window.** It uses no condition objects (2027.1), no `show_advanced_options`
  and no `DeviceEntry.config_entries`. It has no update listener alongside reload helpers (the 2026.12
  break). It handles probatio through `compat.vol` and the 2026.8 single-entry devices through
  `compat.LINKED_DEVICES`. There's no `hash()` used for IDs, and nothing sleeps in the MQTT callback.
- **Unload and async.** `runtime_data` is typed. The shared MQTT subscription per topic prefix is
  reference-counted and released through `entry.async_on_unload` (hub.py:111-139), along with the
  watcher's timers. Notifications run as entry background tasks, so they're cancelled on unload. There's
  no blocking I/O and there are no requirements. tracker.py is pure, with no HA in the decision logic.
- **Discovery.** Auto-discovered cameras use `SOURCE_IMPORT`, and offered ones use
  `integration_discovery`. Both are keyed by the Frigate device ID. A deleted camera comes back on the
  next discovery pass, which the README documents ("disable rather than delete"), and #9's removal
  steps cover it by deleting *Automatic discovery* first.
- **Diagnostics** redact the notify targets.

## Quality Scale

There was no file. The table lists the rules that aren't done or exempt, plus those that change with
#9. The other 45 are done or exempt as recorded in the file.

| Rule | Tier | Recorded | Actual | Change needed |
|---|---|---|---|---|
| docs-removal-instructions | Bronze | — | todo | README "Removing" (#9) |
| docs-data-update | Gold | — | todo | a paragraph under "What Gets Sent" (#9) |
| docs-troubleshooting | Gold | — | todo | nothing sent (no targets, MQTT broker mismatch, notification proxy off), entry not ready (S) |
| exception-translations | Gold | — | todo | translate the two `ConfigEntryNotReady` messages (S) |
| repair-issues | Gold | — | todo | issues for no targets and a deleted Frigate entry (M, shared with stale-devices) |
| stale-devices | Gold | — | todo | handle entries whose Frigate entry is gone (M) |
| strict-typing | Platinum | — | todo | `strict = true` in mypy config (M, unknown fallout) |

Unlike appliance, `diagnostics` is already done.

## Level

Nothing was declared before. With #9 it's **Silver**. For Gold, the 4 Gold todos above block it,
about 1 to 2 days in all. The stale-entry fix is the only one that changes what users see. It's
worth doing before the README drops "Pre-release", since removing and re-adding Frigate is a common
troubleshooting step.

Proposed `quality_scale.yaml`: in #9, `custom_components/camera_autonotify/quality_scale.yaml`.
