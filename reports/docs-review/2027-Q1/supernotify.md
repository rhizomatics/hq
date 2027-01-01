---
title: supernotify, docs review 2027-Q1
date: 2027-01-01
---

# supernotify, docs review 2027-Q1

Reviewed at `main` 84d317f (31 Dec), v2.22.2, against the code in `custom_components/supernotify/`, with the published site
at supernotify.rhizomatics.org.uk. This is the first review, so there's no earlier file to compare with. Line numbers are
at 84d317f. The docs are large: 22 transport pages, 33 recipes and 10 translations of the quick start. This review
covered the quick start, configuration, usage, help and README in depth, checked each transport page only for its default
inclusion, and checked recipes only for deprecated keys.

**Headline:** the reference pages are close to the code, and the defaults tables (dupe detection, archive, tracking) are
all right. The errors were in examples: four would fail validation or be ignored without a warning, and some lists of
defaults were stale. Recipes and the quick start teach keys that no longer exist or are deprecated. All of these are fixed
in [supernotify#482](https://github.com/rhizomatics/supernotify/pull/482), with a new troubleshooting entry for the
fallback confusion in supernotify#311 and #235. The wording fixed for that in `advanced_concepts.md:28-31` is correct, but
a reader still has to find it. Two items need the maintainer: the `links` key, and whether README links follow the
`docs/...` policy.

## Fidelity

- **wrong** (fixed in #482): `docs/configuration/deliveries.md:430`: `selection_rank: last`. The schema only accepts
  `FIRST`, `ANY` or `LAST` (`schema.py:384-388`, `vol.In` over the `SelectionRank` StrEnum, which is case-sensitive), so
  this example fails validation. Changed to `LAST`, and the comment now names the three values.
- **wrong** (fixed): `deliveries.md:393`: `unique_targets: true` under `options`. That option was removed (roadmap,
  `help/roadmap.md:270`), and it's in neither `options.py` nor the code. `options` is an unchecked `dict`
  (`schema.py:369`), so the option is ignored without a warning. Removed.
- **wrong** (fixed): `deliveries.md:400-404`: `entity_id:` and `person_id:` had their values on lines below with no `-`.
  YAML reads that as one string, `"switch.hall_light switch.garage_buzzer"`. Changed to lists.
- **wrong** (fixed): `people.md:270` and `:297`: `target: slack_channel:A20H2AN55DX`. A `category:value` prefix is only
  parsed for the built-in categories (`target.py:136`, `TARGET_CATEGORY_VALUES` in `const.py:373`). A made-up category
  like `slack_channel` needs the mapping form. Otherwise the whole string becomes an unknown custom target, which the
  Slack delivery's `target_categories: slack_channel` never matches. Both examples now use `target: {slack_channel: ...}`,
  with a sentence on why. `usage/targets.md:125` now says the same.
- **wrong** (fixed): `deliveries.md:24` and `:282` listed `ntfy` and `lametric` as always `explicit`. Both now declare
  `unique_target_categories` for their integration's notify entities (`transports/ntfy.py:146`,
  `transports/lametric.py:161`), so `default_inclusion()` makes them `default` (`transport.py:69-75`). `:282` also left
  out LG webOS TV (`transports/webostv.py:55`). Both lists are corrected.
- **wrong** (fixed): `deliveries.md:169`: the `fallback` inclusion row said "only if no other delivery was selected". The
  code adds it when nothing was delivered, nothing failed and it wasn't a dupe (`notification.py:927-935`). The row now
  says "only if nothing else was delivered and nothing failed". This is the distinction users got wrong in #235.
- **wrong** (fixed): `scenarios.md:229-236`: the "Overriding Content" example used `title_template` with
  `{{notification_message}}`, on a delivery called `alexa`. No such delivery exists: the standard ones are
  `alexa_devices`, `alexa_devices_speak_all` and `alexa_devices_announce_all` (`transports/alexa_devices.py:49-50`). The
  text is about changing what Alexa says, which is `message_template`. `title_template` gets `notification_title`
  (`envelope.py:411`, `:467`). The example is now `message_template` on `alexa_devices_speak_all`, with a line on which
  variable each template gets.
- **wrong** (fixed): `scenarios.md:304`: "If a delivery declares `apply_scenarios`". Deliveries have no such key
  (`schema.py:424-438`). It's a notification field. Reworded.
- **wrong** (fixed): `scenarios.md:74-76` said the scenario makes delivery selection `implicit`. `delivery_selection` on a
  scenario is deprecated and does nothing (`schema.py:547`). Reworded to say what happens: a scenario adds to the
  notification's deliveries.
- **wrong** (fixed): `configuration/yaml.md:10` lists `links` as a YAML key and leaves out `scenario_control`. The
  top-level schema has `delivery`, `action_groups`, `recipients`, `scenarios`, `transports`, `cameras`, `snooze` and
  `scenario_control`, with no `links` (`schema.py:654-671`). `yaml.md:43` said the migration repair writes
  `transports` and `links`. It writes `delivery`, `scenarios`, `cameras`, `action_groups` and `snooze`
  (`repairs.py:102-108`). Both are corrected. See the decision below on `links`.
- **wrong** (fixed): `usage/entities.md:14-15`: "they all belong to a single SuperNotify device". Transport and delivery
  switches are on each transport's own service device, and recipient switches and notify entities are in the
  recipient's subentry (`switch.py:90-115`, `people.py:730`). `deliveries.md:299` already said so. Reworded to match.
- **wrong** (fixed): `quick_start/next_steps.md:72` listed giving people an e-mail or phone number under "Go Further with
  YAML". Recipients are set up in the integration, not YAML (`people.md:39`, `schema.py:717-730`). Moved to "Tune the
  Settings", with a link to the recipient form.
- **wrong** (fixed): `quick_start/first_notification.md:48`: "pick from it, and only those are used". A list of
  deliveries makes selection `explicit`, and scenarios still add theirs (`notification.py:263-267`, `:655`). Added "plus
  any that a scenario switches on". `:29`: "for everyone in the house" suggests occupancy, but the default is everyone,
  home or not. Reworded.
- **wrong** (fixed): deprecated `condition:` as a scenario key at `scenarios.md:324` and
  `recipes/alexa_alternative_integration.md:48`, and "a `condition` block" at `deliveries.md:35`. It's migrated without
  a warning (`schema.py:401-407`), but the docs should teach `conditions:`.
- **wrong** (fixed): README.md:50 and all ten translated READMEs called HACS the "Home Assistant Community Shop". It's
  the Community **Store**.
- **missing** (fixed): `usage/actions.md:22-46` leaves out `enquire_recipients` (registered at `actions.py:630`). The
  admin-only note leaves out `live_status`, which is registered with `async_register_admin_service` (`actions.py:681`).
  Both added.
- **missing** (fixed): the minimum Home Assistant version was only in the README's Known Limitations. It's now at the top
  of `quick_start/installation.md`: 2026.8 (`hacs.json`). The ten translated installation pages don't have it yet (see
  Readability).
- **missing** (fixed): no troubleshooting entry for "my fallback wasn't used" or "my fallback fires every time", the two
  support threads above. Added *A delivery's fallback isn't used* to `help/troubleshooting.md`. It says that deliveries
  are chosen by target, not content. It says when `fallback:` is tried and when `inclusion: fallback` applies, and links
  the *Send Buttons Only Where They Work* recipe.

Checked and right: every action in `services.yaml` other than those two; the `supernotify.notify` fields; the
`target_usage`, `target_required`, `inclusion`, `occupancy` and priority values; dupe detection, archive, housekeeping,
snooze and tracking defaults; suppression reasons in troubleshooting (`model.py:462-475`); condition variables
(`model.py:445-459`); delivery selection rules in `usage/notifying.md:184-234`.

## Readability

- **polish**: `quick_start/advanced_concepts.md:28`: "picked off the list by the best integration" mixes up integration
  and transport, which is what #311 tripped on. Suggested: "Each target goes to the delivery whose transport best matches
  that kind of target." The bullets below it (`:29-31`) are now clear.
- **polish**: all ten translated READMEs (130 lines against the English 159) are from an older README. They have a "BIG
  CHANGE v2" section and no "Migrating from pre-v2.0.0" section, and their Known Limitations don't give the Home
  Assistant 2026.8 minimum (e.g. `README.de.md`). The translated quick start pages are also behind on the installation
  note above. These need retranslating from the current English, not spot fixes.
- **polish**: `README.md:52-56`: the Transports, Notifying, Recipes and Tags links have no `/latest/`, so each one goes
  through a redirect. The two that went through two redirects (`getting_started`, `concepts`) are fixed in #482.
- **polish**: `advanced_concepts.md:78`: "Supernotify has its own e-mail integration". It's a transport that can send by
  SMTP directly (`schema.py:440-448`), not an integration. Suggested: "Supernotify's e-mail transport…".
- **polish**: `README.md:102-106`: "**Home Assistant App**" is the heading for Supernotify Cards and Assist, neither of
  which is an app. Suggested: "**Dashboard cards and Assist**".

## Accessibility

- **polish**: thin alt text on quick start screenshots, where a newcomer most needs it: `first_notification.md:17`
  ("Tools ... Actions ... Notify"), `:21` ("Tools Action"), `:50` ("Delivery Selection"). Suggested, in order: "Developer
  Tools Actions tab with supernotify.notify chosen", "The supernotify.notify action form with a message filled in",
  "Delivery picker listing the deliveries Supernotify found". The README stats card alt had a typo, fixed in #482.
- **polish**: `developer/ha_repl.md:94`, `:102` and `:114` have code fences with no language. Developer pages only.

Otherwise fine: no empty alt text, no "click here" links, headings in order, code blocks in user pages marked with a
language. `scenarios.md:171` had a broken `[Wildcard Deliveries]` reference, which showed as literal brackets on the
site. It's fixed in #482.

## Policy

- **polish**: `policies/docs.md` ("Body"): the first H2 should repeat the strap line. `README.md:26` has it as bold text,
  `**Unified Notifications for Home Assistant**`, not `## Unified Notifications for Home Assistant`.
- **polish**: `policies/docs.md` ("Shields"): the Rhizomatics Open Source shield links to `github.com/rhizomatics`, not
  https://www.rhizomatics.org.uk (`README.md:5`).
- **polish**: `policies/docs.md` ("Section Pages"): `recipes/` and `quick_start/` pages have no `icon` in their front
  matter, and neither index uses `{{ child_pills }}`. Recipes uses the tag-filtered index (`docgen/tagged_index.py`), and
  the quick start a numbered list, which suits a sequence. Both look like deliberate choices. Worth writing down as
  exceptions, or adding icons so pills can follow.
- **decision**: `policies/docs_toolchain.md` ("Home Page and Changelog") says README links to pages as `docs/...`. This
  README uses absolute site URLs throughout, and it's also shown in the Home Assistant Marketplace
  (`ha-marketplace:exclude` markers), where relative links may not resolve. See below.
- Toolchain: properdocs with materialx, the shared hooks and `shared.css`, `index.md`/`changelog.md` wrappers with
  `watch:`, and no `optimize` plugin. All as `policies/docs_toolchain.md` says.

## Needs the maintainer

1. **`links` key.** `README.md:135` says "Links can be configured but not currently used". `LINK_SCHEMA`
   (`schema.py:344`) is defined but not used anywhere, and `links` isn't in the YAML schema. It's accepted only because
   the schema allows extra keys. Decide: remove the limitation line and `LINK_SCHEMA`, or keep `links` as planned (then
   it belongs on the roadmap, not in Known Limitations).
2. **README link style.** Switch README links to `docs/...` as `docs_toolchain.md` asks, or record an exception for
   READMEs shown in the Marketplace, if relative links break there.
3. **Translations.** The translated READMEs and quick start pages need retranslating from the current English. Decide
   whether that's an agent job (like remote_logger#195) or waits for the next release.

PR: [supernotify#482](https://github.com/rhizomatics/supernotify/pull/482), assigned to the maintainer. Not built
locally. The docs build's `htmlproofer` and anchor checks will check the new links.

**Handed over:** decisions in [hq#294](https://github.com/rhizomatics/hq-private/issues/294); README link style in [hq#297](https://github.com/rhizomatics/hq-private/issues/297).
