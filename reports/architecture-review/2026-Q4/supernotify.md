# supernotify, architecture review 2026-Q4

Reviewed at `main` a5c74a65 (1 Nov), v2.16.2, on HA 2026.10.4 (2760 tests pass, 97% coverage, mypy
clean). First review, so there's no previous file.

**Headline:** architecturally the most mature of the HA repos, but the Quality Scale file has
drifted both ways. One Bronze rule recorded `done` isn't met (`action-setup`), and four `todo`
rules are now met. The file update is [supernotify#310](https://github.com/rhizomatics/supernotify/pull/310).
Before HA 2027.1 (early January), condition objects must stop being called as functions. That
needs the HA floor raised to 2026.5.0 first ([hq#72](https://github.com/rhizomatics/hq-private/issues/72)).

## Platform conformance

| Finding | Tag | Where | Action |
|---|---|---|---|
| Conditions from `async_conditions_from_config` are called as functions. The callable form ends in HA 2027.1 ([dev blog](https://contributors.home-assistant.io/blog/2026/05/13/condition-script-api-changes/)); use `.async_check(variables=...)`. In 2026.10.3, `ConditionsChecker.__call__` still delegates silently, with no warning yet | **breaking soon** (2027.1) | hass_api.py:745, :758, :781 | hq#72 (S, after the floor) |
| `async_check`/`async_unload` don't exist in 2026.4.0 (checked in core source at the tag), and `hacs.json`/`pyproject` floor is 2026.4.0 | drift (blocks the fix above) | hacs.json:3, pyproject.toml:8 | hq#72: raise to 2026.5.0, which the window already says |
| Conditions are never `async_unload`ed when scenarios or deliveries are rebuilt or the engine shuts down. `for:` state listeners stay until GC (`__del__` fallback) | improvement | engine.py:190, scenario.py:320, delivery.py:241 | with the 2027.1 change |
| `supernotify.*` engine actions are registered in `async_setup_entry` and removed on unload. While the entry isn't loaded they don't exist, and automations using them fail validation | non-conformant (`action-setup`, Bronze) | actions.py:236, __init__.py:180 | hq#72 (M) |
| `PARALLEL_UPDATES` set only in `notify.py`. The rule wants it in every platform | non-conformant (`parallel-updates`, Silver) | binary_sensor.py, sensor.py, switch.py, button.py | fixed in #310 |
| CI oldest/newest labels are `2026.4`/`2026.10`. For November they should be `2026.5`/`2026.11` | drift | .github/workflows/ci.yml:68-73 | infra-lead (shared workflow, batch 1 handoff) |

Platform-change checks handed over from batch 1:
- **2026.5 mobile app notify entities:** the `notify.mobile_app_*` actions that mobile_push calls
  (transports/mobile_push.py:461-560) aren't deprecated. The release adds entities "on top of the
  existing notify actions". The `notify_entity` transport only targets `notify.*` entities that are
  given explicitly, so there's no double delivery. No change.
- **2026.7 SMTP notify entities:** the email transport uses `smtp.send_message` or its own SMTP
  client (transports/email.py:293, :448-458). Not affected.
- **2026.9 persistent notification `update_type`:** supernotify doesn't listen for persistent
  notification updates. Not affected.
- **Devices limited to one config entry (2026.8):** handled, with a fallback to drop once the floor
  passes 2026.8 (see `_platform-changes.md`).

Checked and fine: `runtime_data` typed entry; `async_step_reconfigure` uses `async_update_and_abort`
alongside the update listener (the 2026.12 break doesn't apply); translated `ConfigEntryNotReady`;
diagnostics redact person identifiers; `has_entity_name` and translation keys everywhere, with
`icons.json`; single device with service entry type; HTML title fetch parses off the loop
(transports/mobile_push.py:306).

## Quality Scale

Rule set unchanged since the file's 2026-08-06 update (54 rules). Rows where the recorded status
was wrong, or the rule isn't done:

| Rule | Tier | Recorded | Actual | Change needed |
|---|---|---|---|---|
| action-setup | Bronze | done | **todo** | register in `async_setup`, resolve the loaded entry (M, hq#72) |
| parallel-updates | Silver | done | todo, done in #310 | 4 one-line constants (#310) |
| exception-translations | Gold | todo | **done** | — |
| reconfiguration-flow | Gold | todo | **done** | — |
| repair-issues | Gold | todo | **done** | the rule asks for actionable, not fixable |
| entity-disabled-by-default | Gold | todo | **done** (judgement) | the deprecated binary_sensors are off by default |
| docs-data-update | Gold | todo | todo | say entities update on events, not polling (S, tech-writer) |
| docs-examples | Gold | todo | todo | blueprints from `docs/recipes/` (M) |
| docs-supported-functions | Gold | todo | todo | one reference page (S) |
| docs-troubleshooting | Gold | todo | todo | symptoms, causes and fixes, not only tools (S) |
| strict-typing | Platinum | todo | todo | mypy strict mode; 14 `type: ignore` |

## Level

The manifest says **silver**. Strictly, `action-setup` (Bronze) isn't met, so no tier is fully
held. **Recommend keeping `silver` and fixing `action-setup`** (M, hq#72) rather than relabelling
for a few weeks. With that done, Silver is complete. Gold then needs the 4 docs items above (about
a day of tech-writer work plus blueprints).

## Proposed `quality_scale.yaml`

[supernotify#310](https://github.com/rhizomatics/supernotify/pull/310): the statuses above, refreshed
comments, and a header with the contributors.home-assistant.io checklist URL and HA 2026.10.4.
