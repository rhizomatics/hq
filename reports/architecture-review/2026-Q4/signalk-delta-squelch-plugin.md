# signalk-delta-squelch-plugin, architecture review 2026-Q4

Reviewed at `main` 6dd92a0 (1 Nov), v0.4.6, against the SignalK window v2.26.0 to v2.35.1. This is
the first review, so there's no previous file to compare with.

**Headline:** the plugin uses the right hook (`registerDeltaInputHandler`), but it runs before the server's
source priorities. Its 60 s default heartbeat is longer than the 15 s priority fallback, so on a boat
with two GNSS sources and priorities set, a steady preferred source can lose `navigation.position` to
the backup between heartbeats. The position then hops between the two sources, which is the noise the
plugin exists to remove. Docs fix:
[signalk-delta-squelch-plugin#19](https://github.com/rhizomatics/signalk-delta-squelch-plugin/pull/19).
Code fix: decision in [hq#82](https://github.com/rhizomatics/hq-private/issues/82).

## Platform conformance

| Finding | Tag | Where | Action |
|---|---|---|---|
| Server order: `handleMessage` → `deltachain.process` (this plugin) → `dispatchDelta` → `toPreferredDelta`. A lower-ranked source wins once `millis - latest.timestamp > holdTimeout` (ranked fallback is 15 s, `unknownSourceTimeout` is 10 s). Squelched values never reach the priority check, so a steady winner looks silent for up to `heartbeatSeconds` (60 s) | **non-conformant (interaction)** | index.js:25, :155-189; lib/filter.js:72, :237 | #19 documents it; hq#82 to choose the code fix |
| Squelch state (`lastAccepted`, `unchangingCount`, `pendingSpike`) is keyed `context:path:source` and never pruned. Every AIS target seen adds entries until restart | improvement (S/M) | lib/filter.js:90-92, :143 | hq#82 (prune keys idle for N heartbeats) |
| README and the schema say notification paths are squelched as text. Notification values are objects, so they pass through untouched (correct behaviour, wrong docs) | docs | README.md:43, :77; index.js:11, :32 | #19 |
| Comment says the server can't unregister delta input handlers. It does: the plugin copy pushes the handler's unregister function onto `onStopHandlers`, which run on stop | cosmetic | index.js:156-158 | #19 |
| Heartbeat and spike speeds use wall-clock `Date.now()`, not `update.timestamp`. Replaying a log faster than real time gives wrong implied speeds | improvement | lib/filter.js:70, :265 | next touch, only if playback matters |
| Category detection is by keyword: `course` matches `navigation.course.calcValues.distance`/`timeToGo` (m, s), which get rounded to 0.01745. That's harmless at that step size, but the units are wrong | cosmetic | lib/categorize.js:27 | none |
| `engines.signalk-server >=2.25.0`; the window floor is v2.26.0. Only core plugin API is used, so there's no runtime risk | per hq#53 | package.json | decision pending |
| No `signalk.screenshots`, which the App Store's detail-page hero uses | improvement (S, needs a real screenshot) | package.json | low priority, no issue |

Checked and fine:
- The server defaults `context` to self and sets `$source` before the chain, so `isSelf` (index.js:161)
  and the per-source key are reliable. The `source.label` fallback is never used.
- Lifecycle: the hourly stats timer is cleared and `unref`'d. The server removes the handler on stop.
  The delta is dropped by not calling `next`, which the API documents. `meta`-only updates are kept.
- Values that aren't finite numbers, `null` and objects pass through unchanged. No new paths, units
  or meta are emitted.
- App Store: `signalk-node-server-plugin` and `signalk-category-utility` keywords, `displayName`,
  128x128 PNG `appIcon`, `author`, `CHANGELOG.md`, the reusable plugin-ci. Pure JS with no runtime
  dependencies, so it's fine on Pi and Cerbo.
- Security: no routes, secrets or I/O.

Tests: `node --test` gave 46/46 passing on the PR branch. `npm ci` timed out after 60 s
(npm unreachable), so lint and format weren't run here. CI on 6dd92a0 is green.

## For other roles

- **infra-lead:** `Deploy Docs` (`.github/workflows/docs.yml`) builds `site/`, which doesn't exist,
  and Pages is off (`has_pages: false`). The last 4 runs failed (4 to 15 Oct), and it fails on every README or
  docs push. Delete the workflow or add a site. The repo also has no `release.yml` (the npm policy in
  `policies/signalk-alignment.md`), and BUILD.md still says to run `npm publish` by hand.
- **alignment-review:** the pre-commit oxlint pin drift from batch 7 is here too: `v1.60.0` against
  `package.json` `^1.87.0`. oxfmt `v0.74.0` matches. `pre-commit.ci - push` has been red on `main` for at least the last 3 commits, and it's red on #19 too. The log wasn't readable here, so the cause is unconfirmed, and the pin drift is the first suspect. The plugin is JavaScript, which goes against the
  policy's "Plugins will be in typescript" (bluetti and ble-sensors are JS too).
