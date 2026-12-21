# signalk-einklabel-genai-plugin, architecture review 2026-Q4

Reviewed at `main` 16cb005, v0.3.1, against the SignalK window v2.26.0 to v2.35.1. This is the first
review, so there's no previous file.

**Headline:** a disabled plugin keeps making paid LLM calls. The template provider is registered when
the server constructs the plugin (enabled or not), the core plugin can't unregister it, and `stop()`
was empty. Once it had run, every scheduled repaint of a `(GenAI)` device still called the LLM with
the last config. Fixed in
[signalk-einklabel-genai-plugin#28](https://github.com/rhizomatics/signalk-einklabel-genai-plugin/pull/28)
(merged 9 Nov, before CI could pass because of hq#89). Release 0.3.2 is still to do.

## Platform conformance

| Finding | Tag | Where | Action |
|---|---|---|---|
| `esl.registerTemplateProvider` runs in `createPlugin`, not `start()` (the core's documented contract, `templateProviders.ts:28`). `stop()` was `{}`, so `render()` kept calling the LLM after a disable | **non-conformant** | src/plugin.ts:42, :124; src/templateProvider.ts:74-95 | #28: `render()` rejects while stopped; core shows its fallback warning |
| Every render of a template wrote the same `.genai-cache/<hex>.svg`, and core repaints a device's targets in parallel (core `repaintScheduler.ts:612`). The core renderer reads the file after an `await`, so one target can rasterize another's SVG | improvement (narrow race) | src/templateProvider.ts:101-105 | #28: one file per render, removed afterwards |
| The core has no `unregisterTemplateProvider`. Any extension registering at construction has the same exposure; the cleaner fix is register in `start()`, unregister in `stop()` | improvement (S, core) | einklabel src/render/templateProviders.ts:65-69 | next core touch, only if a second provider appears |
| Prompts and the cache live under `homedir()/.signalk`, not the server's config dir. Wrong on a server started with `-c` (Docker images, Cerbo `/data/conf/signalk`). Mirrors core `resolveTemplatesDir` (config.ts:220); bluetti uses `app.config.configPath` | improvement (shared with core) | src/config.ts:56-57 | alignment handoff below |
| Depends on core `^1.0.0` as a regular dependency, by the core's convention. A core 2.0 would install a nested 1.x copy and the provider would register into the wrong module, silently | improvement | package.json | bump the range with any core major |
| `engines.signalk-server >=2.25.0`; window floor v2.26.0. Only long-standing plugin APIs are used | per hq#53 | package.json | none |

Checked and fine:
- Lifecycle: no timers, subscriptions or routes. LLM calls carry an `AbortController` timeout
  (llmGateway.ts:188-202), and the connection test clears its one-shot flag via `savePluginOptions`.
- Optional provider packages are `require()`d lazily, so a failed optional install can't stop the plugin
  loading. Note that npm (and the App Store) installs `optionalDependencies` by default, so all 8 provider
  SDKs normally land on disk; the comment at llmGateway.ts:12-22 reads as if only one would.
- Security: the API key uses the password widget and isn't logged (debug logs model and token usage
  only). No HTTP routes. LLM output is only rasterized; `<image>` assets resolve through the core's
  asset lookup, and nothing is fetched over the network.
- App Store: `signalk-node-server-plugin` plus 2 category keywords, `displayName`, 128x128 `appIcon`
  (named `icon_tmp.png`, as in einklabel), one 1252x730 screenshot of 155 KB, `requires` the core,
  `author`, `CHANGELOG.md`, `prepublishOnly`, plugin-ci, trusted-publishing `release.yml`. No native deps.
- The bundled forecast prompt asks the model for a weather outlook from position alone; without web
  access the model guesses. The README says so (README.md:31, :35), so no action.

Tests: not run. `npm ci` timed out after 45 s (registry unreachable, as in earlier batches), so build,
tests, lint and format run only in CI on #28.

## CI update (same day)

#28 and `main` both fail **Build (Node 24)**: SignalK's shared `plugin-ci.yml@master` now rejects
another App Store plugin in `dependencies`, which is the extension convention einklabel's docs
prescribe (regular dependency plus `signalk.requires`). It's a **breaking soon** platform change for
any einklabel extension. The decision (drop the dependency, ask upstream for an opt-out, or pin
plugin-ci) is in [hq#89](https://github.com/rhizomatics/hq-private/issues/89). pre-commit.ci is red
on `main` too, likely the oxlint pin (`v1.60.0` vs `^1.74.0`), the same drift as delta-squelch.

## For other roles

- **alignment-review:** prompts/templates resolved from `homedir()/.signalk` in einklabel (config.ts:220)
  and einklabel-genai (config.ts:56) vs `app.config.configPath` in bluetti. Converge on the server's
  config path; the CLI needs a fallback since it has no `app`.
