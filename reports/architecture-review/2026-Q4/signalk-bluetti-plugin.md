# signalk-bluetti-plugin, architecture review 2026-Q4

Reviewed at `main` d18ffbb (1 Nov), v2.2.0, against the SignalK window v2.26.0 to v2.35.1. First
review, so there's no previous file.

**Headline:** a real unit bug. Battery time remaining is published in minutes on a path whose
unit is seconds, so it reads 60 times too low on 5 models. Fixed in
[signalk-bluetti-plugin#24](https://github.com/rhizomatics/signalk-bluetti-plugin/pull/24). About 20
published paths aren't in the spec and carry no unit metadata, and `stop()` doesn't wait for BLE
teardown ([hq#73](https://github.com/rhizomatics/hq-private/issues/73)).

## Platform conformance

| Finding | Tag | Where | Action |
|---|---|---|---|
| `time_remaining_minutes` (`unit: min`) passes through unconverted to `capacity.timeRemaining`, whose spec unit is `s`. Affects AC200P, AC50B, AC70, EL30V2 and Handsfree 1 | **non-conformant (bug)** | lib/path-mapper.js:22, :63; devices/{ac200p,ac50b,ac70,el30v2,handsfree1}.yaml | #24 |
| Paths outside the spec, with no `meta`: `solar.<n>.pv2.*`, `chargers.<n>.L1..L3.*`, `inverters.<n>.ac.L1..L3.*`, `inverters.<n>.smartMeter.*`, `solar.<n>.energyGeneratedTotal`, `batteries.<n>.controllerTemperature`. Clients get no units, so no display conversion | non-conformant | lib/path-mapper.js:64-126 | hq#73 (M; recommend `meta` deltas, which work on every server in the window) |
| `plugin.stop()` is synchronous; devices fire `disconnect()`/release without awaiting. A config save restarts the plugin while the old GATT session closes. The server docs say to return a Promise from `stop` | improvement | index.js:555-569, lib/ble-manager-device.js:62-71, lib/device.js:76-84 | hq#73, alongside einklabel's hq#67 |
| `engines.signalk-server >=2.25.0`; window floor v2.26.0 | per hq#53 | package.json | decision pending |
| `license: "APACHE-2.0"`; the SPDX id is `Apache-2.0` (einklabel has the same) | cosmetic | package.json | next touch, both repos |
| Hero screenshot 1700x502; App Store guidance is 1280x800 | improvement | docs/assets/screenshots/bluetti_data.png | low priority |

Checked and fine:
- BLE Manager is used by default when `app.bleApi` exists (runtime check, index.js:282), with
  direct BlueZ as the fallback for servers before v2.31.0. This matches `policies/signalk-alignment.md`.
- Every timer is cleared in `stop()`. All `lib/` modules are lazy-required in `start()`, so
  dependency failures surface as plugin errors.
- Deltas carry `source.label` and timestamps. Spec paths use SI (K, J, ratio, V, A, W, Hz).
- No HTTP routes, PUT handlers or notifications, so v2.31 route permissions don't apply.
- App Store: `signalk-node-server-plugin` and `signalk-category-hardware`, `displayName`, SVG
  `appIcon`, `recommends`, `CHANGELOG.md`, `author`, reusable plugin-ci. There's no build step, so
  `prepublishOnly` isn't needed.
- Native deps: `@naugehyde/node-ble` is pure JS over D-Bus.
- Security: the XOR key file is read, but only its path is logged (index.js:511). No secrets in
  config defaults.

Tests: `path-mapper.test.js` 24 of 24 with #24 (23 before). npm was unreachable in the sandbox,
so `yaml` was stubbed for that file and the rest of the suite, oxlint and oxfmt are left to CI.

**For infra-lead:** a top-level `workflows/` (`docs.yml`, `signalk-ci.yml`) came in with the
2026-07-28 merge from `jeyrb/signalk-bluetti-plugin`. GitHub never runs it, and it references
einklabel's `site/` and `npm run coverage`, plus a Codecov job. Delete it, or move the Codecov upload
into `.github/workflows/signalk-ci.yml` if the README badge needs it.
