# homeassistant-repl, architecture review 2026-Q4

Reviewed at `main` 8e2c91e (2 Nov), v0.14.0, domain `ha_repl_server`. The window is HA 2026.8.0
to 2026.11, a policy exception (`policies/python_versions.md:31`: expert developers, 2026.8 and
later only). First review, so there's no previous file.

**Headline:** **v0.14.0 doesn't load on HA 2026.8.x**, its declared floor. `websocket_api.py`
imports `probatio`, which HA only ships from 2026.9. I reproduced this in a clean 2026.8.0 venv,
and [homeassistant-repl#17](https://github.com/rhizomatics/homeassistant-repl/pull/17) fixes it
(then release 0.14.1). CI only tests the locked HA (2026.10.4), so nothing caught it. There was
no `quality_scale.yaml`. [#18](https://github.com/rhizomatics/homeassistant-repl/pull/18) adds
one, and fixes three one-line gaps on the way. Both PRs are assigned to jeyrb, so there's no hq issue. Every PR in this repo fails `ci-ok` on the docs publish step, so merge [#19](https://github.com/rhizomatics/homeassistant-repl/pull/19) first, then rebase.

## Platform conformance

| Finding | Tag | Where | Action |
|---|---|---|---|
| `import probatio as vol` at runtime. 2026.8.0 depends on `voluptuous==0.15.2` with no probatio (probatio arrives in 2026.9.0). `__init__.py:24` imports `websocket_api`, so the whole integration fails with `ModuleNotFoundError`. Came in with a959c54 (12 Oct) and shipped in v0.14.0 (29 Oct), the same day the floor moved to 2026.8 | **broken on the floor** | websocket_api.py:21 | #17: voluptuous at runtime, probatio under `TYPE_CHECKING` (appliance's `compat.py` pattern). Checked: imports on 2026.8.0 and resolves to probatio's shim on 2026.10.4 |
| CI tests only the locked HA release, with no oldest-release job | non-conformant (standards: "CI tests the oldest and newest") | .github/workflows/python-package.yml:43-57 | infra-lead, below |
| `SessionManager` kept in `hass.data[DOMAIN]` | non-conformant (Bronze runtime-data) | __init__.py:123; button.py:39; websocket_api.py:64 | todo in the yaml (S) |
| Integration coverage 81% against Silver's 95%. `fail-under=45` covers both packages | non-conformant (Silver test-coverage) | pyproject.toml:135 | todo (M). `complete.py` is a test-enforced copy of the client's, so most of its 59% is an artefact |
| `codeowners: []` | non-conformant (Silver) | manifest.json:7 | #18 |
| No `PARALLEL_UPDATES` on the button platform | non-conformant (Silver) | button.py | #18 |
| No removal instructions (including taking `ha_repl_server:` out of YAML first, or the entry is re-imported) | non-conformant (Bronze) | docs/configuration/server_install.md | #18 |

Checked and fine:
- 2026.8 to 2026.11 release notes: nothing else touches it. No condition or script objects (2027.1),
  no `show_advanced_options`, no `DeviceEntry.config_entries`. The service device has a single entry.
- Websocket commands are registered once in `async_setup`, are all `require_admin`, and report
  `not_loaded` while there's no entry. `OptionsFlowWithReload` with no update listener, so the
  2026.12 reload break doesn't apply. Time limits use `async_track_point_in_utc_time` with
  `entry.async_on_unload`.
- Blocking I/O: the `sql` module import runs in the executor (__init__.py:148), and queries run in the
  recorder's executor (sql.py:459). User code runs on the event loop by design, and the docs say so.
- The core debug console (2026.11) overlap is covered by README.md:85 and
  `docs/developer/design/debug_console.md`. The positioning decision is with pm in hq#51.

## Quality Scale

There was no file. #18 adds one with all 54 rules: 23 done, 24 exempt, 7 todo. Most exemptions are
because it's a service integration with no external device, connection or actions. The table
lists what isn't done or exempt, plus what #18 changes.

| Rule | Tier | Recorded | Actual | Change needed |
|---|---|---|---|---|
| runtime-data | Bronze | — | todo | `entry.runtime_data`, lookups through `async_loaded_entries` (S) |
| docs-removal-instructions | Bronze | — | todo | #18 |
| integration-owner | Silver | — | todo | #18 |
| parallel-updates | Silver | — | todo | #18 |
| test-coverage | Silver | — | todo (81%) | tests for websocket_api, objtree, button; count `complete.py` once (M) |
| diagnostics | Gold | — | todo | options, features, why sql is unavailable, session names (S) |
| docs-known-limitations | Gold | — | todo | only in developer/design/roadmap.md (S) |
| docs-troubleshooting | Gold | — | todo | not_loaded, client/server version mismatch, blocking code (S) |
| repair-issues | Gold | — | todo | sql unavailable, and possibly "REPL enabled" (S to M) |
| strict-typing | Platinum | — | todo | `strict = true`, `py.typed` (M) |

## Level

No `quality_scale` is declared in `manifest.json`. **Keep it undeclared until runtime-data is
done (S), then declare `bronze`.** Silver then needs only test-coverage (M). Gold is low value
for a developer tool, apart from diagnostics and troubleshooting docs, which would help the
support it gets.

Proposed `quality_scale.yaml`: in #18, `custom_components/ha_repl_server/quality_scale.yaml`.
