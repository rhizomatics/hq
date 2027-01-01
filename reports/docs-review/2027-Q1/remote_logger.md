---
title: remote_logger, docs review 2027-Q1
date: 2027-01-01
---

# remote_logger, docs review 2027-Q1

Reviewed at `main` 661d7a4 (31 Dec), v2.15.0, with the published site at remote-logger.rhizomatics.org.uk (it's current:
it shows the 2.15.0 Hostname setting). This is the first review, so there's no earlier file to compare with. Support
load is light: the one recent user issue (#187, hostname and newlines over Syslog) already has its own troubleshooting
section.

**Headline:** the English configuration reference matches the code closely. Every connection setting, its default and
its range is right. The gaps were elsewhere: all ten translated READMEs said a YAML change is required when it isn't,
the event group lists were incomplete, and the actions and one sensor were undocumented. The fixes are in
[remote_logger#195](https://github.com/rhizomatics/remote_logger/pull/195). What's left is mostly translations written
from an older README, and UI help text in the integration's strings.

## Fidelity

- **wrong** (fixed in #195): all ten `README.*.md` said `system_log: fire_event: true` is required (e.g.
  `README.de.md:38`). It's only needed with *Use System Log events in place of Python root logger* on, which is off by
  default (`custom_components/remote_logger/config_flow.py:72`). The sentence now says so in each language, using that
  language's UI label.
- **wrong** (fixed): `docs/configuration/events.md:14` sent readers to
  [Installation](https://remote-logger.rhizomatics.org.uk/configuration/quick_start/#installation) for the
  `fire_event` change, but it's under *Event Based Logging*. The link now points there.
- **missing** (fixed): the event settings table (`docs/configuration/events.md:26-28`) named only some of the events
  each group subscribes to. Lifecycle leaves out close and final write (`const.py:57-63`). Core changes leaves out
  reloads and the area, category, floor, label and repair registries (`const.py:66-89`). Core activity leaves out
  persistent notification and mobile app notification events (`const.py:95-101`).
- **missing** (fixed): the minimum Home Assistant version wasn't in the docs. `hacs.json` says 2026.7.0, and the
  Quick Start now says it too.
- **missing** (fixed): the actions `send_log` (`event`, `message`, `level` default `INFO`, `attributes`), `flush` and
  `last_log` (`config_entry_id`) had no field reference or example (`remote_logger.py:59-74`, `services.yaml`). Only
  the security page named them. `docs/help/diagnostics.md` now has a table and a copyable YAML example.
- **missing** (fixed): the **Formatting Errors** sensor (`sensor.py:37-48`) and every sensor's attributes were
  undocumented. `docs/help/diagnostics.md` now has a sensor table.
- **wrong** (UI strings, not in #195 because it's a change to the integration): the OTLP and reconfigure forms'
  *Token type* help explains only Bearer and Basic (`translations/en.json`,
  `config.step.otel.data_description.token_type`). The form offers `raw_basic` and `api_key` too
  (`otel/const.py:68-72`). The reauth form's text already covers all four, so copy it:
  "Authentication scheme: Bearer sends the token as-is; Basic base64-encodes it as 'username:password'. Raw Basic sends
  as configured. ApiKey sends with 'ApiKey' prefix."
- **wrong** (UI strings): the help for *Home Assistant lifecycle events* lists 3 of the 5 events, and *core change
  events* lists 11 of 22 (`translations/en.json`, `sections.ha_standard_events.data_description`). Either list them
  all, or write "such as …" so the text stays true as the lists grow.
- **polish**: `docs/assets/images/openobserve_configflow.png` shows old help text ("one per line") for Additional
  headers. Retake it when the screenshots are next refreshed.

## Readability

- **polish**: the translated READMEs follow the README as it was before the docs were reorganised: 148 lines against
  the English 55. They still have full OTEL, Syslog, events, diagnostics and removal sections. They say Syslog is "TCP
  or UDP" with no TLS, and there's no Hostname setting. They promise "four" event bundles and then list five. Their
  footer lacks Appliance AutoNotify, Camera AutoNotify and Home Assistant REPL. Nothing else in them is a factual error
  now that #195 is merged. This needs a decision (below).
- **polish**: the Quick Start has no numbered first setup. Suggested replacement for *End Points*: "1. Go to
  **Settings** > **Devices & services** > **Add integration** and choose **Remote Logger**. 2. Choose
  **OpenTelemetry (OTLP)** or **Syslog (RFC 5424)**. 3. Enter the collector's host and port; a test record is sent
  before the settings are saved. 4. Choose which Home Assistant events to send, or leave the defaults. 5. Within two
  minutes, logs appear in your log store."
- **polish**: `docs/usage/how_it_works.md:65`, "OTel is always `tcp`", should be "OTLP is sent over HTTP, so always
  over TCP."
- **polish**: `docs/usage/events.md:18` says automation executions cover "automations, scripts and scenes". Scenes are
  only in core changes (`scene_reloaded`), so drop "and scenes". At `:23`, "once you submit the main configure logging
  hub configuration" should be "after the connection settings".
- **polish**: `docs/configuration/otel.md:8-16` mixes "Open Telemetry (OTEL)" and "OpenTelemetry (OTLP)", and `:16`
  is an unfinished sentence. Use "OpenTelemetry" throughout, and end `:16` with "and sent in batches; see
  [Sending Logs](../usage/how_it_works.md#sending-logs)."
- **polish**: the FAQ has one question. Seed it from the troubleshooting page's commonest items (no logs arriving,
  logs from apps, DEBUG logs) once there's support evidence for them.

## Accessibility

- **missing** (fixed): the OpenObserve port, path, header and token type were only in screenshots
  (`docs/usage/logging_services.md:60`). They're now also in a table.
- **wrong** (fixed): `docs/help/diagnostics.md` had no H1 and started at H2.
- **polish**: `docs/configuration/otel.md` and `syslog.md` start at H2. On the published Syslog page the heading
  appears twice (the generated title, then `## Syslog`). Give each an H1 (`# OpenTelemetry (OTLP)`, `# Syslog`) and
  make the existing first H2 the page's introduction or remove it.

## Policy

- **polish**: the README title isn't `<product name> - <strap line>`, and there's no H2 strap line (`README.md:4`,
  `policies/docs.md` "Title", "Body"). Suggested: `# Remote Logger - Home Assistant logs to Syslog or
  OpenTelemetry`, then `## Home Assistant logs to Syslog or OpenTelemetry` before the first paragraph.
- **polish**: the README badges and the Ruff badge link still use the old repo name, `ha_remote_logger`
  (`README.md:10-15`). They work through GitHub's redirect, but should say `remote_logger`. The Ruff badge should link
  to Ruff, not to the repo.
- **polish**: the README links to site pages by absolute URL (`README.md:29,31`). `policies/docs_toolchain.md`
  ("Home Page and Changelog") asks for `docs/...` links. But this README is also shown in the Home Assistant
  Marketplace (`hacs.json` `render_readme`, and the `ha-marketplace:exclude` markers), where relative links may not
  resolve. This needs a decision (below). #195's new Quick Start link uses the absolute form, like the README's other
  links.
- **polish**: `not_in_nav` in `properdocs.yml` lists `zh-Hans/`, which doesn't exist (the site uses `zh/`). It's
  harmless, and can be removed.

## Needs the maintainer

- **Translated READMEs:** retranslate them from the current 55-line README, or keep the longer translations and only
  correct facts. They are the old structure with sections the English README moved to the site. Retranslating is an
  agent job once chosen.
- **README links vs the Marketplace:** is the policy's relative `docs/...` link form right for READMEs the Marketplace
  renders? If not, the policy should say absolute URLs for Home Assistant integrations.
- **UI help text** (the two strings findings under Fidelity): a small change to the integration's translations. It
  goes in the next code PR, not a docs PR.

PR: [remote_logger#195](https://github.com/rhizomatics/remote_logger/pull/195), assigned to the maintainer.

**Handed over:** decisions in [hq#296](https://github.com/rhizomatics/hq-private/issues/296); README link style in [hq#297](https://github.com/rhizomatics/hq-private/issues/297).
