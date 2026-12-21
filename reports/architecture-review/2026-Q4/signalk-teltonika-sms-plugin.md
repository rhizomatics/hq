# signalk-teltonika-sms-plugin, architecture review 2026-Q4

Reviewed at `main` 39489c2 (1 Nov), v0.3.0, against the SignalK window v2.26.0 to v2.35.1. First
review, so there's no previous file.

**Headline:** two lifecycle bugs and one floor bug, all in `src/plugin.ts`, fixed in
[signalk-teltonika-sms-plugin#27](https://github.com/rhizomatics/signalk-teltonika-sms-plugin/pull/27)
(assigned to jeyrb):
- **A plugin disabled while it waits on the router keeps sending SMS.** It stops only when the
  server restarts.
- **It silently does nothing on servers 2.25 to 2.27**, which `engines` allows: `app.notifications`
  arrived in v2.28.0.
- Start-up errors are lost.

The PR couldn't be compiled here because npm was unreachable, so CI is its first check.

## Platform conformance

| Finding | Tag | Where | Action |
|---|---|---|---|
| `start()` fires `beginRelay()`, which awaits `resolveModemId()` (router fetch, no timeout, so undici's 10 s connect / 300 s headers). A `stop()` in that gap is followed by `getSelfBus(...).onValue` subscribing, and nothing unsubscribes it | **non-conformant (lifecycle)** | plugin.ts:56-57, :86, :141, :144-150 | #27: generation counter |
| `app.notifications.list()` is the Notifications API wrapper from v2.28.0 ([signalk-server#2560](https://github.com/SignalK/signalk-server/pull/2560)). `engines` is `>=2.25.0`, and the window floor is v2.26.0. The throw happens inside the async `beginRelay()`, so on 2.26 and 2.27 the plugin never subscribes and shows no error | **non-conformant (window)** | plugin.ts:80; package.json engines | #27: `app.notifications?.list() ?? {}` (runtime check, per policy) |
| `void beginRelay(...)` drops rejections, so failures show no status | non-conformant | plugin.ts:141 | #27: `setPluginError` |
| `modem-status.json` is a regenerable cache in the data dir root. The plugin docs now want `getDataDirPath()/cache/` with `CACHEDIR.TAG` (#3198) | improvement (S) | modemCache.ts:13 | next touch. It survives backups otherwise, and that's harmless |
| `priorityRank()` throws on a state outside the six `ALARM_STATE`s. A malformed notification from another plugin would throw inside the stream handler | improvement (S) | filter.ts:13-19, called from plugin.ts:90 | next touch: skip unknown states |
| `signalk.screenshots: []`. The redesigned App Store (v2.28) uses the first screenshot as the detail-page hero | improvement (S, needs a real screenshot) | package.json | maintainer, low priority; no issue |
| CI passes `enable-armv7: false`. plugin-ci now documents it as "Deprecated and ignored" | cosmetic | .github/workflows/signalk-ci.yml:15 | infra-lead (every SignalK plugin) |

Checked and fine:
- Notifications: the plugin watches `notifications.*` deltas through `streambundle`, which every
  release in the window has. Notification API release 2 still pushes those deltas. The v2.27
  "ack/silence cleared on return to normal" change doesn't matter, because the plugin texts on
  state transitions and doesn't read ack/silence.
- No HTTP routes, PUT handlers or emitted deltas, so the v2.31 admin-only route change, paths, units
  and meta don't apply.
- Security: `password` uses the `password` UI widget, is only sent in the RutOS login body
  (client.ts:119) and is never logged. `allowSelfSignedCert` uses a dedicated undici Agent rather
  than turning off TLS checks process-wide. Patterns in `includePatterns`/`excludePatterns` are
  admin-supplied regexes.
- App Store: `signalk-node-server-plugin`, `signalk-category-notifications`, `displayName`, SVG
  `appIcon`, top-level `author`, `CHANGELOG.md`, `prepublishOnly` build and the reusable plugin-ci.
  Runtime deps `undici` and `commander` are pure JS.
- CI is green on 39489c2: Node 22/24 and arm64. plugin-ci's `Integration / signalk-server` job is
  skipped because `enable-signalk-integration` isn't set.

Tests weren't run here: npm's registry doesn't resolve in this session.
