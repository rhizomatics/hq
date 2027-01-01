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
   - the strap line as the first `##`;
   - a short summary and key features;
   - one screenshot, by absolute URL;
   - a prominent link to the site's Quick Start, then the docs home;
   - the related-products footer.

   Every link and image uses an absolute URL.
3. Move the rest of README into `docs/` pages, and redirect any old README anchors that releases' changelogs link to.
4. The site builds and its link check passes. README reads right on GitHub, and on npm or PyPI after the next release.

## Plan

- [x] @human Approve the policy change (2027-01-01)
- [x] @pair `policies/docs.md`, `policies/docs_toolchain.md`: README links are absolute URLs (2027-01-01)
- [ ] @pair `policies/docs.md`: rewrite Common Elements › README.md and Site Structure's home page rule
- [ ] @pair `policies/docs_toolchain.md`: Home Page and Changelog keeps the CHANGELOG wrapper; README included only
  until a product moves
- [ ] @agent repo-health notes sites whose `docs/index.md` still includes README.md
- [x] @pair updates2mqtt ([#301](https://github.com/rhizomatics/updates2mqtt/pull/301), merged 2027-01-01): absolute links in README.md and its translations now, without waiting for a docs edit, since
  some don't work on GitHub either
- [ ] @pair appliance_autonotify ([#169](https://github.com/rhizomatics/appliance_autonotify/pull/169), draft): a trial README, to settle the style before any other product's
- [ ] @pair camera_autonotify next, once the trial's style is agreed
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

## Log

- 2027-01-01 — Link rule changed ahead of the rest. READMEs with relative links to change, on their default branches:
  appliance_autonotify (11) and camera_autonotify (4, which don't resolve on GitHub either) are shown in the Marketplace, so
  they don't wait for the next edit (see Plan); then updates2mqtt (10, and 9 in each translation), anpr2mqtt (8), hq-stats (8), pico-ble-proxy (5),
  signalk-bluetti-plugin (2), signalk-datalab-plugin (2), and one each in signalk-ble-sensors-plugin,
  signalk-einklabel-plugin, signalk-einklabel-genai-plugin and boat-tech-directory. signalk-datalab-plugin's README is
  already down to 25 lines, though its site's home page still imports it.
