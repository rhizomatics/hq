# updates2mqtt, architecture review 2026-Q4

Reviewed at `main` 7d8bdc7 (1 Nov) against Home Assistant MQTT discovery (current docs, and HA
2026.10.3 `mqtt/update.py` source). First review, so there's no previous file.

**Headline:** discovery is solid: origin, `unique_id`, `default_entity_id`, device block,
retained config, stale-topic cleanup. The real gap is **no availability**: when the service is down,
Home Assistant shows stale retained states as live. That's a behaviour change, so it's a decision:
[hq#68](https://github.com/rhizomatics/hq-private/issues/68). No PRs this run.

## Platform conformance

| Finding | Tag | Where | Action |
|---|---|---|---|
| No `will_set`/LWT, no `availability_topic` in discovery, no online/offline publishing. HA's docs call availability best practice. Today, stopping updates2mqtt (including when it updates its own container) leaves every entity showing its last retained state | non-conformant | src/updates2mqtt/mqtt.py (client setup about :60-95), hass_formatter.py:31-43 | hq#68 (M) |
| `release_summary` default cap is 6144 characters, but the MQTT update docs say max 255, and HA cuts it to 255 in `UpdateEntity.state_attributes`. Anything past 255 is sent and retained but never shown, and the "truncated to 6144" warning misleads. The general (non-HA) topic shares the same setting | improvement | config.py:200, hass_formatter.py:67-78, mqtt.py:474 | Optional: cap only the HA state at 255 at a clean line break, and leave the general topic alone (S) |
| `supported_features` in the discovery payload isn't an MQTT update key. HA drops it silently (`REMOVE_EXTRA`), so `RELEASE_NOTES` is never advertised; HA derives `INSTALL` from `command_topic` | improvement | hass_formatter.py:36, model.py:185-193 | Remove the key, or document it as informational (S) |
| HA 2026.9: installing an update needs an admin user, so a non-admin dashboard button gets Unauthorized. Not in the docs | docs | docs/home_assistant.md | hq#68 (tech-writer) |
| HA 2026.7 renamed trigger `update.update_became_available` to `update.became_available` | — | — | docs use neither; nothing to do |

Checked and fine:
- Topic `<prefix>/update/<node>_<source>_<name>/update/config` (mqtt.py:418-420) is a valid
  node_id/object_id form.
- `origin` has name, `sw_version` and `support_url`. The device has identifiers per node, name,
  manufacturer, `sw_version` and optional `suggested_area`. `default_entity_id` is used rather than
  the deprecated `object_id`.
- Discovery and state are published retained at QoS 1 (mqtt.py:524).
- Removal: `clean_topics` empties retained config, state and general topics for containers that are
  gone, and clears lingering `in_progress` and incomplete states (mqtt.py:159-240).
- JSON state uses only documented keys (`HASS_UPDATE_SCHEMA`), including `in_progress` and
  `update_percentage`.

**Device-based discovery (`cmps`): not recommended.** Entities come and go one container at a
time. With device discovery, removing one component takes two messages, and every change rewrites
the whole device payload. Single-component discovery suits this product.
