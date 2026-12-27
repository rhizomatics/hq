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

- Support the HA change to the new Contributors site by updating URLs that point to the old developer or data sites.
  The old addresses redirect (301) to their new pages (checked 2026-12-10), so nothing is broken: update them as files
  are next touched, and leave the links in released changelog entries as they are
- HACS moving into Home Assistant as Marketplace (project: `projects/done/ha_marketplace.md`)
  - https://github.com/home-assistant/home-assistant.io/blob/7896394058b9b9576692cf990cbb36dcfbef1c8a/source/_integrations/marketplace.markdown
- `pytest-homeassistant-custom-component` is deprecated in favour of HA's own `pytest-homeassistant` from HA 2026.11.
  No repo locks it or `homeassistant-stubs` any more (December 2026, hq-private#166): CI installs it only for the
  releases before 2026.11 that are still supported, through each repo's `tests/ha_testing.py` fallback. Drop the
  fallback, and those CI pins, once the oldest supported release reaches 2026.11 (from May 2027)
- `homeassistant.helpers.typing.UNDEFINED` and `UndefinedType` are deprecated in favour of `Undefined` (HA 2026.12,
  removed in 2027.12). homeassistant-repl uses `UNDEFINED`. `Undefined` only exists from 2026.12, so switch once the
  repo's oldest supported release reaches 2026.12, before 2027.12
- Config entry `async_setup_entry`, `async_unload_entry` and `async_migrate_entry` should return `None`, not a boolean
  (HA 2026.11). Custom integrations returning `True` are still accepted silently. `None` is only accepted from 2026.11,
  so switch once the oldest supported release reaches 2026.11 (from May 2027)
- Repair issues can be tied to their config entry (`config_entry_id` on `async_create_issue`), so they're deleted with
  the entry and can be refreshed ([post](https://contributors.home-assistant.io/blog/2026/10/28/issue-registry-refresh/),
  HA 2026.11). Every Home Assistant product raises repair issues. Adopt with the `None` returns above, once the oldest
  supported release reaches 2026.11 (from May 2027); a version gate before then isn't worth it
- 2027.1 drops support for MQTT v3
