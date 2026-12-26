---
group: signalk
summary: "SignalK plugins as exemplary citizens: TypeScript, npm release conventions, tested across six months of releases."
---

# SignalK Alignment

Plugins will be exemplary citizens of the `npm` and `SignalK` ecosystems. Once at v1.0.0, they should have reached and maintain a Registry Score of 100, as computed by the SignalK plugin registry.

New plugins will be in TypeScript. Existing JavaScript plugins (`signalk-bluetti-plugin`, `signalk-delta-squelch-plugin`, `signalk-ble-sensors-plugin`, which have no build step by design) stay as they are unless rewritten; there's no conversion project.

Plugins will be automatically tested across a 6 month rolling version range (see `signalk_versions.md`).

## Registry score

Checked monthly by the alignment review, from the score and badges hq-stats collects for each plugin.

- The score doesn't slip and no badge is lost, below v1.0.0 too: a drop is a finding, with its cause (a new
  registry penalty, a failing test run).
- New registry checks or penalties are noted as they're announced, with the plugins they'll hit before they're
  rescored.
- A cheap move up is taken when found: a missing badge with a known small fix (screenshots, the plugin-ci
  workflow, a runnable test suite). Bigger gaps go to the project or roadmap that owns them.

## npm Releases

Scope: All SignalK plugins (products on the `signalk` line in `products.toml` with an `npm` artefact)

Plugins are released as the [npm distribution policy](distributions/npm.md) says, with these SignalK points:

- The policy's dist-tags are the ones the SignalK server and its plugins use, so keep to them.
- The release's `build` job runs its own lint, format check and tests in place of calling `signalk-ci.yml`, whose
  upstream matrix is slow and needs no release-time repeat.

Reference implementation: `signalk-ble-sensors-plugin` `.github/workflows/release.yml`.

## Development

How [Development](./development.md) applies to SignalK plugins:

- Tests need no SignalK server or Bluetooth adapter. Modules that only connect the plugin to the server's API or to
  hardware (BLE glue, a live subscription) are left out of the coverage thresholds in `test:coverage` or `coverage`,
  and checked on a running server instead.
- Behaviour is checked on a running SignalK server, by linking the checkout into the server's `node_modules`, under
  the package's name:
  `cd ~/.signalk/node_modules && ln -s /path/to/<repo> <package name>`. TypeScript plugins load `dist/`, so run
  `npm run build` first. Use a development server, never one aboard, unless the person you're working for asks.

## Bluetooth Low Energy (BLE) Usage

- All plugins that use Bluetooth will support the SignalK BLE API and Manager
- All BLE using plugins will be able to use and test BLE Manager.
- As BLE Manager improves, it will be the default for all BLE interaction
- Eventually, perhaps, non-BLE Manager access will be removed.

## App store

Plugins are ready for the SignalK app store: `package.json` `keywords` (`signalk-node-server-plugin`,
`signalk-webapp`, category keywords), `signalk.displayName` and `appIcon`, a server version range, and no native
dependencies that break on a Raspberry Pi or Victron Cerbo.
