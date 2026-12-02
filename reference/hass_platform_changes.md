# Home Assistant platform changes to act on

Moved from `policies/hass-alignment.md` (policy review, hq-private#110): these are work to do, not policy.
The platform review adds to this list and the alignment review spreads the fixes; remove an item once every
repo has caught up.

- Support the HA change to the new Contributors site by updating URLs that point to the old developer or data sites
- HACS moving into Home Assistant as Marketplace (project: `projects/done/ha_marketplace.md`)
  - https://github.com/home-assistant/home-assistant.io/blob/7896394058b9b9576692cf990cbb36dcfbef1c8a/source/_integrations/marketplace.markdown
- `homeassistant-stubs` is deprecated, since HA now ships its own types (still used by supernotify, autoarm and
  remote_logger in November 2026)
- `pytest-homeassistant-custom-component` is deprecated in favour of HA's own `pytest-homeassistant` from HA 2026.11
  (still used by supernotify and remote_logger in December 2026). Its last release pins HA 2026.10.4, so their lock
  files can't move past that until they switch
- `homeassistant.helpers.typing.UNDEFINED` and `UndefinedType` are deprecated in favour of `Undefined` (HA 2026.12,
  removed in 2027.12). homeassistant-repl uses `UNDEFINED`. `Undefined` only exists from 2026.12, so switch once the
  repo's oldest supported release reaches 2026.12, before 2027.12
- Config entry `async_setup_entry`, `async_unload_entry` and `async_migrate_entry` should return `None`, not a boolean
  (HA 2026.11). Custom integrations returning `True` are still accepted silently. `None` is only accepted from 2026.11,
  so switch once the oldest supported release reaches 2026.11 (from May 2027)
