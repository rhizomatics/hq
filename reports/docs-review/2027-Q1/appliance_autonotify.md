---
title: Docs review, appliance_autonotify, 2027-Q1
date: 2027-01-01
---

# appliance_autonotify, docs review 2027-Q1

Reviewed at `main` 7209c90 (v1.7.1) against `custom_components/appliance_autonotify/`, and the published site
(current with `main`). This is the first review, so there's no earlier file to compare with.

**Headline:** the docs match the code closely. Every default checked is right, and so is the minimum Home Assistant version (2026.7, same as `hacs.json`). The gap is in the discovery support traffic. The Quick Start said every appliance is set up straight away, but appliances whose support is new (LG ThinQ dishwashers, Miele, Home Connect Local appliances other than dishwashers) are only offered as *Discovered*. The FAQ on an appliance not found skipped that and went straight to diagnostics. This is fixed, along with the other `wrong` and `missing` findings, in
[appliance_autonotify#168](https://github.com/rhizomatics/appliance_autonotify/pull/168). One UI string needs a code PR (F8).

## Fidelity

- **F1 wrong** (fixed in #168): `docs/configuration/quick_start.md:31` said "Every appliance with a cycle Home Assistant reports is set up straight away". Appliances whose support is new are only ever offered (`discovery.py:306-312`, `platforms.py:87-88`: `beta_for`). So are power monitors found by their name. Added: "The exceptions are appliances whose support is still new, such as an LG ThinQ dishwasher or any Miele appliance, and power monitors found by their name. These are never set up by themselves: they're offered as *Discovered* …"
- **F2 missing** (fixed): `quick_start.md:14`, under *What You Need*, named only Home Connect, SmartThings and LocalThings. The code also discovers Home Connect Local, LG ThinQ and Miele (`platforms.py:160-250`, `manifest.json` `after_dependencies`). The new text lists all six.
- **F3 missing** (fixed): `docs/help/faqs.md:14`, *Why is my appliance not found?*, went straight to diagnostics. It now starts with three checks taken from the code. First, offered but not set up (as F1). Second, ignored earlier: *Add appliance* lists appliances found and not added, ignored ones too (`config_flow.py:394-400`). Third, a disabled status sensor: disabled cycle-state entities are skipped (`discovery.py:69`), and Miele also needs *Program phase* (`platforms.py:243` `cycle_needs`). The diagnostics only list enabled entities (`diagnostics.py:132`), so a device whose only cycle sensor is disabled may not show there at all.
- **F4 wrong** (fixed): `docs/usage/power_monitors.md:10` said "choose *Add service*". Since 1.7.0 the button is *Add appliance* (`translations/en.json` `config.initiate_flow.user`), followed by the *Power monitored appliance* choice (`config_flow.py:424`).
- **F5 missing** (fixed): the *Switch Off button* setting, on by default (`config_flow.py:343`), wasn't in the power monitor table. Row added.
- **F6 missing** (fixed): `docs/configuration/settings.md` didn't list *Track maintenance* (`config_flow.py:188`), *Reminder*/*Reminder repeats* (`:243-250`, default 3), *Goes back part way through* or *Wait on the dock* (`:255-261`, default 600 s, `const.py:755`). They're explained on other pages, but the llms.txt entry presents this page as "every appliance setting". Bullets added, each linked to the page that explains it. *Notify phases* now says it's offered only for an oven that reports its temperatures (`watcher.py:1739-1740`).
- **F7 missing** (fixed): the placeholder table in `docs/usage/notifications.md:30` left out `{name}` and `{program}` (`const.py:111`), which the FAQ and Settings pages use. Rows added.
- **F8 wrong, needs a code PR**: the first setup screen (`translations/en.json` `config.step.user.description`, and the other 8 languages) still says "Home Connect (Bosch, Siemens, Neff) appliances are discovered automatically". It should name every integration, or say "Appliances of supported integrations are discovered automatically", with a link to the Quick Start. It's left out of #168 because it changes integration strings in 9 languages.
- **F9 polish**: the *Capabilities* example in `settings.md:11` reads "Over 5 min after it's back on its dock", while the default wait is 10 min (`const.py:755`). Change it to "Over 10 min" so the example shows the default.
- **F10 polish**: `docs/help/troubleshooting.md` (Known Limitations) recommends Supernotify v2.14.0 as the minimum. The default Live Activity path needs v2.21.0 (`supernotify_api.py:24`) and `source` needs v2.22.0 (`:14`). Suggest "Supernotify v2.22.0 or later recommended; Live Activities through live actions need v2.21.0".
- **F11 polish**: `docs/usage/robot_vacuums.md:31` doesn't mention the 6-hour cap on a cleaning held open by a *Cleaning* sensor (`const.py:775` `VACUUM_HELD_SETTLE`). Add: "…the same cleaning, for up to 6 hours on the dock."

## Readability

- **R1 missing** (fixed): the two diagnostics bundles weren't told apart. `troubleshooting.md:38` named one bundle "from the integration page". It now describes the appliance's own bundle and *Automatic discovery*'s, and when to use each. The Quick Start and FAQ already pointed to *Automatic discovery*'s, and stay findable from the README's Help list.
- **R2 polish**: the site nav is alphabetical (no `nav:` in `properdocs.yml`): *What's New* comes second, *Developer* before *Help*, and *Usage* last. An explicit order would put a newcomer's path first: Home, Configuration, Usage, Help, Developer, What's New. This is a restructure, so it's proposed here and not in the PR.
- **R3 polish**: `docs/developer/rfcs/rfc0002_simplify_ui.md` is published as a stub (a status line, one heading and a screenshot), with no `description` or `icon`, so its child pill is empty. Either fill it in or add a description and mark it Draft in the pill.

## Accessibility

- **A1 polish**: alt text names images without describing them. In the README, `![Pizza Time]` could read "Live Activity for an oven: Oven · Pizza setting, Pre-heating, 164 of 200°C, 82%". `![Example Dishwasher Progress]` could read "Live Activity for a dishwasher at 30% with 2:06:03 left". The same applies to `![Quirks]` in `troubleshooting.md:17` and `![Switch on Maintenance]` in `maintenance.md:10`.
- Headings, link text and code-block languages were all fine.

## Policy

- **P1 polish** (`policies/docs.md`, README): the title is `# Appliance AutoNotify` with no strap line, and the first H2 is *Supported Appliances*, where policy wants the strap line repeated. The icon comes after the shields rather than top left. Suggested title: `# Appliance AutoNotify - Automatic notifications for household appliances`, with `## Automatic notifications for household appliances` as the first H2. There's no CodeQL/security shield.
- **P2 polish** (`policies/docs.md`, CHANGELOG): 1.7.x uses `## 🔧 Changes` and `## 🐛 Fixes`. Policy has `## 📝 Other changes` and `## 🐞 Bug Fixes`, in its fixed order. Use those from the next release; don't rewrite old entries.
- **P3 polish** (`policies/docs.md`, section pages): the section `index.md` pages and `docs/index.md` have no `icon`. Policy asks for one only on pages *in* a section, so this is optional.
- The toolchain matches `policies/docs_toolchain.md`: properdocs with materialx, the shared hooks and `shared.css`, the README/CHANGELOG wrappers, redirects, and no `optimize` plugin.

## Needs the maintainer

- F8: whether to fix the setup screen's discovery text in a code PR (it touches 9 translation files).
- R2 and P1: whether to add an explicit nav order and retitle the README per policy. Both change the site's structure or look, so they need the maintainer's agreement.

**Handed over:** decisions in [hq#295](https://github.com/rhizomatics/hq-private/issues/295).
