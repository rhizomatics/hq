# anpr2mqtt, architecture review 2026-Q4

Reviewed at `main` 9922d0b (4 Nov, v1.2.0) against Home Assistant MQTT discovery (the current docs,
plus HA 2026.11.0 `mqtt/entity.py` source). This is the first review, so there's no previous file.

**Headline:** two Home Assistant discovery bugs, both now fixed in
[anpr2mqtt#162](https://github.com/rhizomatics/anpr2mqtt/pull/162) (merge, then release 1.2.1).
**Target sensors get a new `unique_id` on every restart**, so Home Assistant collects `_2`/`_3`
duplicates. **The discovery republish after a Home Assistant restart blocks the MQTT thread** for
about 30 to 90 s. Availability, new in 1.2.0, was ported from updates2mqtt#195 and works as intended.
No hq issue: the PR is the to-do.

## Platform conformance

| Finding | Tag | Where | Action |
|---|---|---|---|
| Target sensor `unique_id` = `f"{target_type}_{hash(':'.join(ids))}"`. `str` hashes are randomised per process (checked: 3 runs give 3 values, and the Dockerfile sets no PYTHONHASHSEED). HA reads `unique_id` only in `MqttEntity.__init__` (entity.py:1760, 2026.11.0), so the next HA restart after an anpr2mqtt restart registers a new entity as `sensor.<id>_2` and orphans the old one. Every user with a target or group `entity_id` is affected | non-conformant | src/anpr2mqtt/hass.py:193 | Fixed in #162: keyed by `entity_id`, like the discovery topic (S). Users clean up the leftovers once, as the CHANGELOG explains |
| `republish_discovery` sleeps 1 to 10 s per topic inside paho's `on_message`, which runs on the `loop_start()` network thread. While it runs, Frigate events wait and no keepalive goes out. Defaults are 3 topics per event, plus the target sensors. Past 90 s (1.5 × keepalive 60), the broker drops the client, so the will marks everything unavailable | non-conformant | hass.py:87, :100; app.py:113-115 | Fixed in #162: own daemon thread, jitter unchanged (S) |
| Discovery for an event, camera or target removed from config stays retained forever, so its entity lingers as unavailable. updates2mqtt clears stale topics (`clean_topics`, mqtt.py:159-240 there). HA's "delete entity" now clears a retained discovery topic, so users have a manual way out | improvement | app.py:134-199 (no clean-up path) | Not now. Reconsider if a support thread asks; it's M, because it needs a record of what was published |
| `client_id="anpr2mqtt"` is hard-coded. Two instances on one broker would keep taking each other's session, and each takeover publishes the other's `offline` will. updates2mqtt uses `updates2mqtt_<node>` (mqtt.py:73 there). The docs imply several instances ("one topic per ANPR2MQTT instance"), but none is known | improvement | app.py:104 | Only if someone runs two: `anpr2mqtt_<topic_root>` (S). `anprtools` doesn't use MQTT, so it's not a source of clashes |
| Target discovery topic `sensor/<entity_id>/config` is published once per event, each time with that event's state topic `…/<event>/targets/<entity_id>/state`. With two events of different names that share a target, the last one wins | check | app.py:177-187, hass.py:204 | Unverified whether anyone configures this. Note only |
| Discovery is published at QoS 0 (hass.py:127, :154, :181, :206); updates2mqtt uses QoS 1. It's retained, sent right after CONNECT on a fresh socket, and republished on HA birth | cosmetic | — | none |

Checked and fine:
- `origin` (`o`: name, `sw`, `url`) is on every discovery payload. The per-camera device has
  identifiers, name, manufacturer, `sw_version` and optional `suggested_area`. `default_entity_id`
  is used rather than `object_id`.
- Availability (new in 1.2.0, app.py:47-49, :109, :257-265; hass.py:221-224): retained
  `online`/`offline` at QoS 1, the LWT is set before connect, online is published on every
  (re)connect, and offline goes out with a confirmed publish on clean shutdown. A Docker stop
  (SIGTERM skips the `finally`) still ends in offline through the will. The behaviour change is
  documented (docs/homeassistant.md:97-115).
- Subscriptions are renewed on reconnect (clean session; handler_common.py:17-27, app.py:50-54).
  Frigate uses `message_callback_add`, so the HA status `on_message` isn't overwritten.
- Topic forms `<prefix>/<component>/<node>/<object>/config` are valid. Unique IDs are distinct
  within each platform.
- HA releases 2026.5 to 2026.11: nothing touches the MQTT sensor, image or camera discovery
  schemas. The 2026.8 `via_device_id` change doesn't apply (no `via_device`).
- Python: `requires-python >=3.13`, CI runs 3.13, 3.14 and 3.15, and the image runs 3.14. That fits.

**Device-based discovery (`cmps`): not recommended**, for the same reason as updates2mqtt. Target
sensors come and go independently of cameras, and each change would rewrite the whole device payload.

**Alignment note:** availability was spread from updates2mqtt (hq#68, updates2mqtt#195) within three
days. That's the pattern working. The per-node client ID and stale-topic clean-up didn't come with
it. Both are listed above as low priority, not drift worth a PR today.
