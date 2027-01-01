---
title: Standalone READMEs
summary: README.md as a short shop window for GitHub, npm and app stores that points at the docs site, with the site's home page written for the site
lead: tech-writer
owner: jeyrb
started: 2027-01-01
labels: docs
---

## Goal

On a product with a docs site, README.md is a standalone introduction. It has a brief summary, one enticing
screenshot, and links to the docs site. The site's home page, `docs/index.md`, is written for the site and no longer
includes README.md. Products without a site keep a full README.md, as `policies/docs.md` describes for basic sites.

## Why

Today README.md is also the site's home page (`policies/docs.md`, Site Structure). One file serves four audiences:

- GitHub;
- npm and PyPI;
- the SignalK App Store and HACS;
- the docs site.

Each wants different things:

- Links: relative `docs/...` links work on GitHub and on the site (`root_includes.py` rewrites them), but not on npm
  or in the App Store. In the Home Assistant Marketplace they open the raw Markdown on GitHub, where a section page can be no more than a
  `{{ child_pills }}` placeholder. So README links are now absolute, whatever happens to the rest of this project.
- Images: relative paths don't show off GitHub.
- Length: the site home page wants depth, while a store listing wants a pitch and a picture. READMEs grow towards
  the site (datalab's is 192 lines) and read poorly in the stores.

A standalone README uses absolute URLs throughout, so it reads the same everywhere. The home page is free to be a
proper landing page.

Cost: the summary is written twice, once in README and once on the home page. Keeping README short keeps that
duplication to a paragraph and a feature list.

## The change, per repo

**Opportunistic**: each product moves when its docs are next edited, as with
[docs-shared-elements](../done/docs-shared-elements.md).

1. Write `docs/index.md` as the home page, from the README's content, in place of the `--8<-- "README.md"` wrapper.
2. Cut README.md down to the policy's elements:
   - icon, `<name> - <strap line>` and shields;
   - a short summary and key features;
   - one captivating screenshot, by absolute URL ([Icons and screenshots](#icons-and-screenshots));
   - a prominent link to the site's Quick Start, then the docs home;
   - the related-products footer.

   Every link and image uses an absolute URL.
3. Move the rest of README into `docs/` pages, and redirect any old README anchors that releases' changelogs link to.
4. The site builds and its link check passes. README reads right on GitHub, and on npm or PyPI after the next release.

## Icons and screenshots

Every README has the product's icon and one captivating screenshot: the moment a user wants the product for, readable at
phone width, rather than a settings page or a table of data. It may be there already, be elsewhere in the docs, or need
retaking. As of 2027-01-01, a first judgement from the images in each repo, for the maintainer to overrule:

| Product | Icon on README | Screenshot |
|---|---|---|
| signalk-einklabel-plugin | no, only a temporary `icon_tmp.png` | **Use**: the photo of the tide label on README now |
| signalk-datalab-plugin | no, has `logo.svg` | **Use** `geospatial.png`, cropped to the chart, or `polar_diagram.png`; the gallery on README is mostly text |
| hq-stats | yes | **Use**: the downloads chart; the wide one in `docs/images/` is better than the phone one on README |
| homeassistant-repl | yes | **Use** `openchamber_bigpickle_query.png`, an agent answering from a live Home Assistant; none on README |
| updates2mqtt | yes | **Retake** the phone's list of updates: the right picture, but 297 pixels wide with a tap mark on it |
| appliance_autonotify | yes | **Retake** at full size: the dishwasher one is 640 pixels wide; the oven one is sharp, and stands in well |
| remote_logger | yes | **Retake** Home Assistant events in OpenObserve, closer in: too small to read now |
| signalk-einklabel-genai-plugin | no, only a temporary `icon_tmp.png` | **Retake** as a photo of a real label; the forecast image has a scroll button over it |
| signalk-ble-sensors-plugin | no, has `icon.svg` | **Retake** on a dashboard or instrument panel, not the data browser |
| signalk-bluetti-plugin | no, has `icon.svg` | **Retake** likewise, with the power bank in use |
| boat-tech-directory, its SignalK plugin's README | no, has `logo.jpg` | **Retake** a full section page; `blueprint.jpg` could be the banner |
| pico-ble-proxy | no, has none | **Retake** as a photo of the Pico, or Home Assistant's Bluetooth map; the four on README are set-up steps |
| supernotify | yes | **New**: one event arriving on several channels at once; those on README are a statistics card and a form |
| camera_autonotify | yes | **New**: a camera notification on a phone, with its picture; the docs have only settings |
| autoarm | yes | **New**: a phone notification of arming itself, or the alarm panel; `state_history.png` stands in |
| anpr2mqtt | yes | **New**: a plate read with its picture in Home Assistant; `ha_entities.png` in its docs shows updates2mqtt's entities |
| signalk-cli | no, has `logo.svg` | **New**: a terminal showing live boat data |
| signalk-delta-squelch-plugin | no, has `icon.png` | **New**: a before and after chart of a noisy path |
| signalk-teltonika-sms-plugin | no, has `icon.svg` | **New**: a boat alarm arriving as a text message |
| pico-ais-reporter | no, has none | **New**: a photo of the Pico aboard, or the boat on an AIS map |

Before one is published, check it for what shouldn't be public: faces, number plates, home and boat locations, network
names and addresses.

## Plan

- [x] @human Approve the policy change (2027-01-01)
- [x] @pair `policies/docs.md`, `policies/docs_toolchain.md`: README links are absolute URLs (2027-01-01)
- [x] @pair `policies/docs.md`: rewrite Common Elements › README.md and Site Structure's home page rule (2027-01-01)
- [x] @pair `policies/docs_toolchain.md`: Home Page and Changelog keeps the CHANGELOG wrapper; README included only
  until a product moves (2027-01-01)
- [ ] @agent repo-health notes sites whose `docs/index.md` still includes README.md
- [x] @pair updates2mqtt ([#301](https://github.com/rhizomatics/updates2mqtt/pull/301), merged 2027-01-01): absolute links in README.md and its translations now, without waiting for a docs edit, since
  some don't work on GitHub either
- [x] @pair appliance_autonotify ([#169](https://github.com/rhizomatics/appliance_autonotify/pull/169), merged 2027-01-01): a trial README, to settle the style before any other product's
- [ ] @human A complementary second strap line for each product; none written yet, and no README waits for one
- [ ] @human Phone shots and photos that need a real home or boat: appliance_autonotify and camera_autonotify first, the rest
  as each README comes up
- [ ] @agent Screenshots a development Home Assistant or SignalK can show, and terminal ones, as each README comes up
- [ ] @pair Icons for pico-ais-reporter and pico-ble-proxy, and final ones for the two eInk label plugins
  ([branding-overhaul](../proposed/branding-overhaul.md))
- [ ] @pair camera_autonotify ([#123](https://github.com/rhizomatics/camera_autonotify/pull/123)), without a screenshot until there's one of a
  real notification
- [ ] @pair signalk-datalab-plugin, alongside [starlight-shared-elements](../proposed/starlight-shared-elements.md)
- [ ] @pair Each properdocs and Starlight product site as its docs are next edited; move this project to `ongoing/`
  once the policy is changed

## Decisions

- 2027-01-01 — README.md uses absolute links: the maintainer checked Marketplace listings of products following the
  `docs/...` rule, and the links work but open raw Markdown on GitHub (hq-private#297).
- 2027-01-01 — The maintainer wants the larger change as a project: a much shorter, punchier README written for GitHub, the
  Marketplace and the SignalK App Store, no longer doubling as the site's `index.md`.
- 2027-01-01 — Started. Not a quick project: each README is its product's main advertising hoarding, and being concise is harder than
  being long-winded. Products other than those named in the Plan wait until their docs are next edited.
- 2027-01-01 — Every README needs the product's icon and a captivating screenshot, which may be there already or need retaking.
- 2027-01-01 — The maintainer approved the trial README's style, with the strap line in the title only: repeated as the first heading, the two
  were too close together.
- 2027-01-01 — A second strap line can be the first heading if it complements the title's. The maintainer adds them, as they think of something
  snappy for each product.
- 2027-01-01 — About 200 words for README.md on a product with a full site, and a screenshot readable at phone width: agreed by the maintainer.
- 2027-01-01 — For boat-tech-directory this covers the SignalK plugin's README (`signalk-webapp/README.md`), not the one at the root: the
  directory is a [publication](../../policies/products.md#publications), whose README.md is the list itself (hq-private#298).
  The plugin has no docs site, so its README keeps all its documentation: only the title, icon, screenshot, shields, footer and absolute links change.

## Log

- 2027-01-01 — Link rule changed ahead of the rest. READMEs with relative links to change, on their default branches:
  appliance_autonotify (11) and camera_autonotify (4, which don't resolve on GitHub either) are shown in the Marketplace, so
  they don't wait for the next edit (see Plan); then updates2mqtt (10, and 9 in each translation), anpr2mqtt (8), hq-stats (8), pico-ble-proxy (5),
  signalk-bluetti-plugin (2), signalk-datalab-plugin (2), and one each in signalk-ble-sensors-plugin,
  signalk-einklabel-plugin, signalk-einklabel-genai-plugin and boat-tech-directory. signalk-datalab-plugin's README is
  already down to 25 lines, though its site's home page still imports it.
