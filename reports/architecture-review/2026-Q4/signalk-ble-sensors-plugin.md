# signalk-ble-sensors-plugin, architecture review 2026-Q4

Reviewed at `main` a93b473 (5 Nov), v1.0.1, against the SignalK window v2.26.0 to v2.35.1. This is the
first review, so there is no previous file to compare with.

**Headline:** the platform integration is clean. It's BLE Manager only, with a runtime `app.bleApi`
check, and `stop()` tidies up. The faults are in what it publishes:

- **Two decoders publish wrong temperatures.** Fixed in
  [signalk-ble-sensors-plugin#2](https://github.com/rhizomatics/signalk-ble-sensors-plugin/pull/2),
  which CI passes. Release 1.0.2 after merging.
- **Humidity goes to a deprecated path.** Changed in
  [#3](https://github.com/rhizomatics/signalk-ble-sensors-plugin/pull/3). This is a path rename, so it's
  the maintainer's call, as a 1.1.0 release.

Both PRs are assigned to jeyrb, with no hq issue.

## Platform conformance

| Finding | Tag | Where | Action |
|---|---|---|---|
| SwitchBot Meter Plus converts °F to °C when service-data byte 5 bit 7 is set. That bit is only the display unit, and the broadcast value is always Celsius: pySwitchbot `_sensor_th.decode_temp_humidity` reports it as `fahrenheit` and never converts. With a meter's display on °F, 22.7 °C is published as -5.2 °C. The test asserted the wrong behaviour | **non-conformant (wrong values)** | lib/decoders/switchbot-meter-plus.js:25-30; test :52-55 | #2 |
| Xiaomi ATC reads every 0x181A payload of 13 bytes or more as pvvx little-endian. pvvx `custom` is 15 bytes LE; `atc1441` is 13 bytes BE, in 0.1 °C and 1 % (ESPHome `atc_mithermometer` checks `size == 13`). So an atc1441 sensor at 23.4 °C reads -56.32 °C. It also accepts 0xFCD2, which is BTHome (TLV), so it misreads that too. The 13-byte LE test fixture matches no real firmware | **non-conformant (wrong values)** | lib/decoders/xiaomi-atc.js:12, :25, :31-34; test :10-14 | #2: layout chosen by length, BTHome dropped |
| Humidity goes to `environment.<zone>.humidity`. The spec marks `outside.humidity` "DEPRECATED: use relativeHumidity", and `zoneObject` (inside and inside zones) defines only `relativeHumidity`. Consumers that read the spec path get nothing | **non-conformant (paths)** | lib/path-mapper.js:15 | #3 (rename; maintainer decides) |
| Zone help and examples (`fridge`, `cabin`, `engine`) lead to top-level `environment.fridge.*`. The spec layout is `environment.inside.<zone>` plus `outside` | non-conformant (docs) | index.js:149-150; README.md:46 | #3 (text only, existing zones untouched) |
| The name field's help says it's the `$source`. The code uses `<pluginId>.<sensorType>` | cosmetic | index.js:143 vs lib/sensor-manager.js:174 | #3 (text fixed to match the code) |
| A registered sensor that is never heard after start never gets `reachable: false`. The watchdog only starts on the first advertisement | improvement (S) | lib/sensor-manager.js:149, :211 | next touch: arm a timer per configured MAC in `start()` |
| Meta is sent as a `meta` delta once per sensor per start. `app.setDefaultMetadata` (v2.30, below the 2.31 floor) is the platform's way to suggest plugin metadata. I didn't verify whether a meta delta overrides metadata the user edited (the docs page 404'd) | improvement (S, unverified) | lib/sensor-manager.js:177-183 | look at it with bluetti, which does the same (`buildMetaDelta`) |
| `signalk.screenshots` is missing, and `signalk-node-plugin` isn't an App Store keyword (harmless) | improvement (S, needs a real screenshot) | package.json | maintainer, low priority; no issue |

Checked and fine:
- **Window:** `engines.signalk-server >=2.31.0` is above the v2.26.0 floor. The policy allows that because
  the plugin needs `app.bleApi` (v2.31.0) and checks for it at runtime: index.js:22-27 sets a plugin
  error rather than crashing. `engines.node >=22.0.0` matches.
- **Lifecycle:** `onAdvertisement(pluginId, cb)` returns an unsubscribe function (server-api `bleapi.ts`).
  `stop()` calls it and clears every watchdog timer (sensor-manager.js:82-89). A start failure sets the
  plugin error and drops the manager. There's no async start, so there's no teltonika-style race.
- **Decoders:** RuuviTag DF5 offsets, scales and "not available" sentinels match the Ruuvi spec. The
  Govee H5074/H5075 packing and SI conversions (K, ratio, Pa, V) are correct. SwitchBot Meter ignores the
  °F bit, which is correct.
- **Paths:** `environment.outside.pressure` cross-publish has spec metadata. Battery zones
  (`alert` above `warn`) follow the spec's severity order.
- **Security:** there are no HTTP routes, PUT handlers or secrets, and logs carry MACs and raw
  payloads only at debug level.
- **App Store:** `displayName`, SVG `appIcon`, `signalk-category-hardware`, `author`, `CHANGELOG.md`, no
  runtime deps (pure JS, fine on a Pi or Cerbo). There's no build step, so `prepublishOnly` doesn't
  apply. CI is plugin-ci with no `enable-armv7`, and it's green on a93b473.
- **Upstream:** bt-sensors-plugin-sk#190 (BLE Manager support) is still open (last comment 28 Sep), so
  the reason this plugin exists, given in CLAUDE.md:163-167, still holds.

## Testing

`node --test` gives 97 pass on main and 103 on #2. #2's 8 new or changed cases fail on main.
Decoder coverage is 100%. I had no real captures of atc1441, BTHome or a Meter Plus on °F, so the
fixes follow the published formats and pySwitchbot. oxfmt and oxlint weren't run here because
npm doesn't resolve. #2's CI is green, which covers both, and #3 was laid out by hand to oxfmt's
output.

## For other roles

- **alignment-review:** `.pre-commit-config.yaml` pins oxlint v1.60.0 and oxfmt v0.74.0, but
  `package.json` has `^1.91.0`/`^0.76.0`. Its oxlint comment mentions `**/*.test.ts` in a JS repo,
  copied from einklabel. CLAUDE.md:157-158 still says bluetti's `useBleManagerApi` "defaults off",
  but bluetti made it the default in 2.2.0. That last one is a one-line docs fix next time someone
  touches it.
