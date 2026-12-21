# signalk-einklabel-plugin, architecture review 2026-Q4

Reviewed at `main` bfae3e2 (1 Nov), v1.3.1, against the SignalK window v2.26.0 to v2.35.1. First
review, so there's no previous file.

**Headline:** in good shape for the platform. The ecosystem handoff ("uses BLE without the BLE
Manager API") is **out of date**: BLE Manager support shipped on 17 Sep (0a91131), with a runtime
check. The open question is making it the default, as bluetti did, and that needs a hardware test
first ([hq#67](https://github.com/rhizomatics/hq-private/issues/67)). No PRs this run.

## Platform conformance

| Finding | Tag | Where | Action |
|---|---|---|---|
| BLE Manager supported but **off by default** (`useBleApi: false`). The policy says it becomes the default as it matures; bluetti went default-on in 2.2.0. Zhsunyco uploads failed through BLE Manager on server 2.33 and earlier (`docs/bluetooth.md:67`, fixed by server #3088 in v2.34), so default-on needs a server-version gate or a 2.34 recommendation, as bluetti has | drift vs `policies/signalk-alignment.md` | src/config.ts:228 | hq#67 (decide after a paint test) |
| `stop()` is synchronous and doesn't wait for an in-flight repaint. The scheduler's `stop()` only clears timers and stream subscriptions, so a config save mid-paint leaves the old GATT session writing while the new `start()` connects. The server docs say to return a Promise from `stop` for this | improvement | src/plugin.ts:110-117, src/repaintScheduler.ts:636-640 | hq#67 (M) |
| Reaches its own server over unauthenticated HTTP (`fetch` with no token) for unit preferences, path metadata and provider-pinned resources. This is documented as a workaround in `resolveApiUrl.ts:3-9`. On a secured server without read-only access these calls would fail. That's plausible but unverified, and the docs don't mention it | improvement | src/httpJson.ts:26, src/pathMeta.ts:24-27, src/unitCategories.ts:4-6 | v2.34's `app.convertToDisplayUnits` replaces `unitCategories.ts` (pm already has it from ecosystem 2026-10); a docs note for tech-writer |
| Comments and schema say BLE Manager needs server ">= 2.32.0"; it shipped in v2.31.0 | cosmetic | src/plugin.ts:46, src/config.ts:577 | next touch |
| `engines.signalk-server >=2.25.0`, while the window floor is v2.26.0 | per hq#53 | package.json | decision pending |

Checked and fine:
- Lifecycle: every interval, timeout and stream subscription is pushed to `unsubscribes` and
  cleared (repaintScheduler.ts:578-640). The BLE Manager advertisement listener is returned and
  called in `stop` (plugin.ts:114). GATT claims are released on every failure path (bleBackend.ts:240-309).
- `schema()` and `uiSchema()` are typed with `Plugin`/`ServerAPI` from `@signalk/server-api`.
  `app.bleApi` is checked at runtime because the type claims it always exists (plugin.ts:46-49).
- Data lives under `app.getDataDirPath()` (discovered devices, repaint state). There is no
  regenerable cache, so `CACHEDIR.TAG` isn't needed.
- It doesn't emit deltas or register routes, PUT handlers or notifications, so route permission
  levels (v2.31.0) don't apply.
- App Store: `signalk-node-server-plugin` plus 2 category keywords, `displayName`, a 128x128
  `appIcon` (named `icon_tmp.png`, which suggests a placeholder), 4 screenshots of 26 to 204 KB,
  `recommends`, `CHANGELOG.md`, `author`, `prepublishOnly` build, reusable plugin-ci (Indicators).
- Native deps: `@naugehyde/node-ble` is pure JS over D-Bus, and resvg is WASM, so nothing breaks
  on a Pi or Cerbo.
- Security: no secrets in config defaults, and no HTTP routes to validate.

**Update 2026-11-01:** the maintainer reports BLE Manager failed on the boat last week on server 2.34; on-board debug session planned this week ([hq#67](https://github.com/rhizomatics/hq-private/issues/67)). Default stays off.
