# appliance_autonotify, architecture review 2026-Q4

Reviewed at `main` 51355a6 (3 Nov), v0.13.0, against the HA window 2026.5.0 to 2026.11. First
review, so there's no previous file. The GitHub repo is now `rhizomatics/appliance_autonotify`;
the session's attached `appliances_autonotify` checkout still works for reading.

**Headline:** no `quality_scale.yaml` and no declared level, but every Bronze and Silver rule
except removal docs already held. [appliance_autonotify#34](https://github.com/rhizomatics/appliance_autonotify/pull/34)
adds the file, the docs and `silver`, and moves the floor to 2026.5.0. That PR has one question
for the maintainer (README said 2026.7). No hq issue: the PR is the to-do.

## Platform conformance

| Finding | Tag | Where | Action |
|---|---|---|---|
| Three different floors: `hacs.json`/`pyproject.toml` say 2026.4.0 (and CI tests 2026.4), but README says "2026.7 or later". Without Supernotify it notifies `mobile_app` notify entities, which only exist from 2026.5. On 2026.4 that path finds no targets and only logs a warning | non-conformant | hacs.json; pyproject.toml:8; README.md:21; watcher.py:674-682 | #34: floor 2026.5.0 everywhere, matching hq#72's approved decision |
| README says every appliance gets a linked device; only true from 2026.8 (`compat.LINKED_DEVICES`) | docs | README.md:99-104; compat.py:24; device.py:39 | #34 |
| `ConfigEntryNotReady` messages are literal strings | improvement (Gold) | watcher.py:734, :1221 | in the yaml as todo |
| "Nothing to notify" and a removed source device are only logged; both are repair-issue candidates | improvement (Gold) | watcher.py:682 | in the yaml as todo |

Checked and fine:
- 2026.5 to 2026.11 release notes: nothing else touches it. It doesn't use condition objects (2027.1),
  `show_advanced_options` or `DeviceEntry.config_entries`. It handles the 2026.8 single-entry
  device change through `compat.LINKED_DEVICES` and the 2026.10 probatio switch through `compat.vol`.
- `runtime_data` is typed. Every listener and timer goes through `entry.async_on_unload`, and
  `async_remove_entry` deletes the stored cycle. No blocking I/O: translations are loaded with
  `async_get_translations`. No HTTP calls and no requirements.
- Discovery uses `integration_discovery` flows with unique IDs, and the options flow is
  `OptionsFlowWithReload` with no update listener, so the 2026.12 reload break doesn't apply.
- CI is green on 51355a6 for HACS, hassfest, lint/mypy, and tests on oldest and latest with
  `--cov-fail-under=90`.

## Quality Scale

There was no file. The table lists rules that aren't done or exempt, plus those that change
with #34. The other 41 are done or exempt as recorded in the file.

| Rule | Tier | Recorded | Actual | Change needed |
|---|---|---|---|---|
| docs-removal-instructions | Bronze | — | todo | README "Removing" (#34) |
| docs-data-update | Gold | — | todo | one paragraph under "What Gets Sent" (#34) |
| diagnostics | Gold | — | todo | add entry diagnostics (S) |
| docs-troubleshooting | Gold | — | todo | what to do about the two warnings and not-ready (S) |
| exception-translations | Gold | — | todo | translate the two `ConfigEntryNotReady` messages (S) |
| repair-issues | Gold | — | todo | issues for no targets and a removed source (M) |
| stale-devices | Gold | — | not verified | check what happens when the source device is removed (S) |
| strict-typing | Platinum | — | todo | `strict = true` in mypy config (M, unknown fallout) |

## Level

Nothing declared before. **Silver** with #34. For Gold, the five Gold todos above are blocking,
about 1 to 2 days in total. None of them is urgent: as a service integration with no entities,
it gets little from Gold.

Proposed `quality_scale.yaml`: in #34, `custom_components/appliance_autonotify/quality_scale.yaml`.
