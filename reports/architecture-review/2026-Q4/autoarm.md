# autoarm, architecture review 2026-Q4

Reviewed at `main` d8f9f4e (1 Nov), v2.1.0, on HA 2026.10.4 (421 tests pass, 96.09% coverage,
mypy clean). First review, so there's no previous file.

**Headline:** autoarm **meets Silver** but declares Bronze. Two Bronze docs rules were missing
from the file, and both are exempt. [autoarm#140](https://github.com/rhizomatics/autoarm/pull/140)
records them and raises the manifest to `silver`, so merging it is the decision. Same 2027.1
condition change as supernotify (copied code), in [hq#72](https://github.com/rhizomatics/hq-private/issues/72).

## Platform conformance

| Finding | Tag | Where | Action |
|---|---|---|---|
| Conditions called as functions; the callable form ends in HA 2027.1 | **breaking soon** (2027.1) | hass_api.py:76, :97 | hq#72 (S, after the 2026.5.0 floor) |
| Transition conditions are never `async_unload`ed on shutdown or rebuild | improvement | autoarming.py:1096, :1135 | with the above |
| `hacs.json`/`pyproject` floor 2026.4.0, and `async_check` needs 2026.5.0 | drift | hacs.json:3, pyproject.toml:9 | hq#72 |
| `quality_scale.yaml` was missing `docs-triggers` and `docs-conditions` (Bronze), and used `in progress`, which isn't a valid status | non-conformant (file) | quality_scale.yaml | #140 |
| Coverage floor 90%, while Silver needs above 95% | drift | pyproject.toml:171 | #140 raises it to 95 (margin is 1%) |
| `ConfigEntryNotReady` messages untranslated | improvement (Gold) | autoarming.py:385, :392 | Gold list |
| CI oldest/newest labels `2026.4`/`2026.10` | drift | .github/workflows/ci.yml:68-71 | infra-lead (batch 1 handoff) |

Checked and fine: actions registered in `async_setup` with a translated "not loaded" error (the
pattern supernotify should copy); the update listener with no `async_update_reload_and_abort`;
`PARALLEL_UPDATES = 0` in both platforms; unique IDs from `entry_id`; `shutdown()` releases every
listener; the panel code is Fernet-obfuscated in options and redacted in diagnostics; no blocking
I/O; no `alarm_control_panel` changes in the window.

## Quality Scale

| Rule | Tier | Recorded | Actual | Change needed |
|---|---|---|---|---|
| docs-triggers | Bronze | (missing) | exempt | added in #140 |
| docs-conditions | Bronze | (missing) | exempt | added in #140 |
| test-coverage | Silver | done (">90%") | done (96.09%) | floor to 95 (#140) |
| exception-translations | Gold | todo | todo | translate `ConfigEntryNotReady` and the reload/enquire errors (S) |
| icon-translations | Gold | todo | todo | `icons.json` (S) |
| reconfiguration-flow | Gold | todo | todo | `async_step_reconfigure` (S to M) |
| strict-typing | Platinum | in progress | todo | mypy strict mode |

Every other recorded status was checked against the code and holds.

## Level

**Raise from bronze to silver** (#140). Gold is three small items away (above), about a day in total.

## Proposed `quality_scale.yaml`

[autoarm#140](https://github.com/rhizomatics/autoarm/pull/140): header in supernotify's format, the 2
missing rules, valid statuses, and an updated coverage comment.
