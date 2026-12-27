---
title: Home Assistant platform changes requiring action
summary: Recent changes to be addressed by product
lead: architect
owner: jeyrb
started: 2026-11-01
---

# Home Assistant platform changes to act on

Moved from `policies/hass-alignment.md` (policy review, hq-private#110): these are work to do, not policy.
The platform review adds to this list and the alignment review spreads the fixes; remove an item once every
repo has caught up.

## Now: Home Assistant 2027.1 (6 January 2027)

- Constants of the entity platforms (`ATTR_*`, `SERVICE_*` from `homeassistant.components.*`) are deprecated in favour of
  enums, logging a warning until removed in 2028.2
  ([post](https://contributors.home-assistant.io/blog/2026/12/18/platform-constants/)). Those in `homeassistant.const` aren't.
  Only these three repos import any:
  - [ ] @pair [supernotify#451](https://github.com/rhizomatics/supernotify/pull/451), with constants of its own, since the
    notify and tts enums only exist from 2026.11
  - [ ] @pair [autoarm#195](https://github.com/rhizomatics/autoarm/pull/195)
  - [ ] @pair [appliance_autonotify#152](https://github.com/rhizomatics/appliance_autonotify/pull/152)
- `async_send_message` of notify entities takes `**kwargs`
  ([post](https://contributors.home-assistant.io/blog/2026/12/18/notify-entity-kwargs/)). Only supernotify has notify
  entities: in the same PR, supernotify#451
- Home Assistant connects to its MQTT broker only with MQTT 5
  ([core#195316](https://github.com/home-assistant/core/pull/195316)). No code to change: updates2mqtt and anpr2mqtt have
  their own connection, and their 3.1.1 default works with any broker that accepts both
  - [ ] @pair Say in the updates2mqtt and anpr2mqtt docs that the broker must support MQTT 5 for Home Assistant 2027.1

## Once the oldest supported release is 2026.11 (from May 2027)

One PR per repo for all of these. A version gate before then isn't worth it.

- [ ] @pair Drop the `tests/ha_testing.py` fallback, and the CI pins of `pytest-homeassistant-custom-component`, which is
  deprecated in favour of Home Assistant's own `pytest-homeassistant`. No repo locks it, or `homeassistant-stubs`, any more
  (hq-private#166)
- [ ] @pair Tie repair issues to their config entry (`config_entry_id` on `async_create_issue`), so they're deleted with
  the entry and can be refreshed ([post](https://contributors.home-assistant.io/blog/2026/10/28/issue-registry-refresh/)).
  All six components raise repair issues
- [ ] @pair Return `None`, not a boolean, from `async_setup_entry`, `async_unload_entry` and `async_migrate_entry`.
  Returning `True` is still accepted silently, so not worth a PR alone

## As files are touched

- Links to the old developer and data sites, now the [Contributors site](https://contributors.home-assistant.io/). They
  redirect (301), so nothing is broken. Leave the links in released changelog entries as they are
  - [ ] @pair homeassistant-repl has 53 of the 65 or so left (December 2026), mostly `doc_urls.yaml`, which it shows to
    users: one scripted PR

## Log

- 2026-12-27: Reviewed against the repos. Removed as done: HACS becoming the Marketplace (`projects/done/ha_marketplace.md`)
  and `UNDEFINED` (homeassistant-repl imports neither name since v1.1.0). Added the platform constants and notify entity
  arguments, with PRs open.
