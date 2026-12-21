# remote_logger, architecture review 2026-Q4

Reviewed at `main` 3341043 (1 Nov), on HA 2026.10.3 (locked) with the 2026.4.0 floor checked from
the wheel. First review, so there's no previous file. Tests: 262 pass, 91.7% coverage.

**Headline:** reauth breaks on HA 2026.12 (about 2 Dec). That's fixed in
[#101](https://github.com/rhizomatics/remote_logger/pull/101), which also fixes a reauth bug and a
blocking call. remote_logger meets no Quality Scale tier. The first `quality_scale.yaml` is
[#102](https://github.com/rhizomatics/remote_logger/pull/102), and the Bronze plan is
[hq#66](https://github.com/rhizomatics/hq-private/issues/66).

## Platform conformance

| Finding | Tag | Where | Action |
|---|---|---|---|
| Reauth uses `async_update_reload_and_abort` while setup registers an update listener. HA 2026.10.3 logs `report_usage` with `breaks_in_ha_version="2026.12.0"`, so reauth fails from 2026.12 | **breaking soon** | config_flow.py:197, remote_logger.py:108 | #101 |
| Reauth writes the token to `data`, but once the options flow has been saved, `options` holds a token that wins (`{**data, **options}`). Reauth then "succeeds" and the old token stays in use, so it loops on 401 | non-conformant (bug) | config_flow.py:197-203, otel/exporter.py:302 | #101 |
| `ssl.create_default_context()` in the event loop on every syslog TLS connect, and `ssl=True` in validate. HA's detector flags `load_default_certs` | non-conformant | syslog/exporter.py:264, :306 | #101 (`util.ssl.client_context()`) |
| Connection settings (host, port, TLS, token, headers) edited in the options flow and stored in `options`, overriding `data`. This is the root of the token bug | non-conformant (`config-flow`) | config_flow.py:281-364 | hq#66: reconfigure step, as in supernotify |
| Unique IDs built from the entry title, which users can rename. Rename plus restart orphans all 4 sensors | non-conformant (`entity-unique-id`) | sensor.py:96, otel/exporter.py:292 | hq#66 |
| Actions registered in `async_setup_entry` | non-conformant (`action-setup`) | remote_logger.py:172-190 | hq#66 |
| CI tests only the locked HA 2026.10.3, not the window's oldest release. supernotify, autoarm and appliance test oldest and newest | drift | .github/workflows/ci.yml | hq#66 plus infra-lead handoff |
| `hacs.json` and `pyproject` floor 2026.4.0, while the November window starts at 2026.5.0 | drift (harmless: it supports more) | hacs.json:4 | hq#66 (floors are a maintainer decision) |
| Flush loop started with bare `asyncio.create_task`, so HA doesn't track it; `entry.async_create_background_task` is the HA pattern | improvement | remote_logger.py:163 | next PR touching setup |
| Unload uses a hard-coded `["sensor"]` and ignores the result | improvement | remote_logger.py:233 | same |
| No `diagnostics`, `icons.json` or exception translations | improvement (Gold) | — | after Bronze |

Checked and fine: `runtime_data` typed entry; `has_entity_name` with translated sensor names (11
languages, no `strings.json`); `async_get_clientsession`; brand assets shipped; the log handler
crosses threads safely (`hass.create_task` is thread-safe and list appends are atomic); config
`VERSION = 2` since the initial commit, so no unmigrated v1 entries exist; no deprecated APIs from the
window besides the reauth one.

## Quality Scale

25 done, 8 exempt, 21 todo. The full per-rule detail is in #102's `quality_scale.yaml`. Rules that
aren't done:

| Rule | Tier | Recorded | Actual | Change needed |
|---|---|---|---|---|
| action-setup | Bronze | (none) | todo | register in `async_setup` (S) |
| config-flow | Bronze | (none) | todo | connection settings to data, via reconfigure (M) |
| docs-removal-instructions | Bronze | (none) | todo | README section (S) |
| entity-unique-id | Bronze | (none) | todo | `entry_id` plus registry migration (S) |
| test-before-setup | Bronze | (none) | todo | `ConfigEntryNotReady`/`AuthFailed` (S) |
| action-exceptions | Silver | (none) | todo | `ServiceValidationError` (S) |
| docs-configuration-parameters, docs-installation-parameters | Silver | (none) | todo | text for each field, not only screenshots (S) |
| log-when-unavailable | Silver | (none) | todo | log once down and once back (S) |
| parallel-updates | Silver | (none) | todo | `PARALLEL_UPDATES = 0` (S) |
| test-coverage | Silver | (none) | todo | 91.7% now, needs above 95% (M) |
| diagnostics, docs-data-update, docs-known-limitations, docs-troubleshooting, entity-disabled-by-default, exception-translations, icon-translations, reconfiguration-flow, repair-issues | Gold | (none) | todo | after Silver |
| strict-typing | Platinum | (none) | todo | 14 mypy errors on main (hq#64) |

## Level

There's no `quality_scale` in `manifest.json`, and that's correct: **keep it unset**. Bronze blockers
are 4 S items plus the M reconfigure change (hq#66), about a day in total. Silver then needs the 6
items above, most of them S, with coverage being the biggest.

## Proposed `quality_scale.yaml`

See [remote_logger#102](https://github.com/rhizomatics/remote_logger/pull/102). It's a new file in
supernotify's format, headed with the checklist URL and the HA version it was verified against.
