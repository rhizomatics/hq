---
title: Home Assistant platform changes requiring action
summary: Recent changes to be addressed by product
lead: architect
owner: jeyrb
started: 2026-11-01
blocked: waiting for Home Assistant 2027.5 (May 2027), when 2026.11 becomes our oldest supported release
---

# Home Assistant platform changes to act on

Moved from `policies/hass-alignment.md` (policy review, hq-private#110): these are work to do, not policy.
The platform review adds to this list and the alignment review spreads the fixes; remove an item once every
repo has caught up.

## As files are touched

Links to the old developer and data sites, now the [Contributors site](https://contributors.home-assistant.io/): about a dozen
left (December 2026). They redirect (301), so nothing is broken. Leave those in released changelog entries as they are.

## Blocked: once the oldest supported release is 2026.11 (from May 2027)

One PR per repo for all of these. A version gate before then isn't worth it.

- [ ] @pair Drop the `tests/ha_testing.py` fallback, and the CI pins of `pytest-homeassistant-custom-component`, which is
  deprecated in favour of Home Assistant's own `pytest-homeassistant`. No repo locks it, or `homeassistant-stubs`, any more
  (hq-private#166)
- [ ] @pair Tie repair issues to their config entry (`config_entry_id` on `async_create_issue`), so they're deleted with
  the entry and can be refreshed ([post](https://contributors.home-assistant.io/blog/2026/10/28/issue-registry-refresh/)).
  All six components raise repair issues
- [ ] @pair Return `None`, not a boolean, from `async_setup_entry`, `async_unload_entry` and `async_migrate_entry`.
  Returning `True` is still accepted silently, so not worth a PR alone

## Log

- 2026-12-27: Reviewed against the repos. Removed as done: HACS becoming the Marketplace (`projects/done/ha_marketplace.md`)
  and `UNDEFINED` (homeassistant-repl imports neither name since v1.1.0). Added the platform constants and notify entity
  arguments, with PRs open.
- 2026-12-27: The 2027.1 deprecations are merged: platform constants in supernotify#451, autoarm#195 and
  appliance_autonotify#152, and notify entity arguments in supernotify#451. Moved to blocked, as the rest of the work waits
  for Home Assistant 2027.5, apart from two small to-dos.
- 2026-12-27: Both to-dos merged: the MQTT 5 broker requirement of Home Assistant 2027.1 in the docs (updates2mqtt#279,
  anpr2mqtt#209), and homeassistant-repl's Contributors site links (homeassistant-repl#113). Only the blocked work is left.
