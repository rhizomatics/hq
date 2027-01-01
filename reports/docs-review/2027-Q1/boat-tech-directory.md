---
title: boat-tech-directory, docs review 2027-Q1
date: 2027-01-01
---

# boat-tech-directory, docs review 2027-Q1

Reviewed at `main` 48ef7e2 (31 Dec), plus the published site at boat-tech-directory.rhizomatics.org.uk. This is the
first review, so there's no earlier file to compare with.

**Headline:** the path for suggesting a listing works on the site. #70, which added the Suggest a Listing form, merged on
4 Dec, and `contributing.md` links to it. On GitHub it was broken: README's Make Changes link pointed at a file that
doesn't exist, and the line format in both `contributing.md` and the form used `*`, where the list uses `-`. These and
five other wrong or missing items are fixed in
[boat-tech-directory#104](https://github.com/rhizomatics/boat-tech-directory/pull/104) (review and merge).

## Fidelity

- **wrong** (fixed in #104): `README.md:34` links `[Making Changes](making_changes.md)`, which has no file at the root,
  so the link is dead on GitHub. It isn't on the site, where the line sits outside any `--8<--` marker. Fix: link to the
  [Suggest a Listing form](https://github.com/rhizomatics/boat-tech-directory/issues/new?template=suggest-a-listing.yml)
  and to `contributing.md`.
- **wrong** (fixed in #104): `contributing.md:21` says to use the line format `* [name](url) - Description.`, and so do
  the form's help text and placeholder (`.github/ISSUE_TEMPLATE/suggest-a-listing.yml:32-33`). All 404 entries in
  README use `-`, and awesome-lint's list-marker rule would fail a `*` among them in CI (`publish.yml:41`). Fix:
  `- [name](url) - Description.`
- **wrong** (fixed in #104): `README.md:1` begins `ce<!--lint disable…`, so GitHub shows a stray "ce" above the
  title.
- **wrong** (fixed in #104): `BUILD.md:8`, `BUILD.md:42` and `site/.gitignore:7` name `making_changes.md` as the source
  of the Making Changes page. `site/scripts/sync-readme.mjs:183` reads `contributing.md`. The code comments at
  `sync-readme.mjs:49,182` say the same and were left alone, as code.
- **wrong** (fixed in #104): `BUILD.md:148` says a new spreadsheet page needs "a sidebar entry to `astro.config.mjs`".
  The sidebar is generated from `site/sections.mjs` (`astro.config.mjs:196`, and `BUILD.md:72` itself). Fix: "an entry
  under Downloads in `site/sections.mjs`".
- **wrong** (fixed in #104): `signalk-webapp/README.md:33`, the Appstore page, says "Links are automatically validated
  as part of the build". Only internal links are checked (`signalk-webapp/test/webapp.test.mjs:98`). External links
  are checked by lychee, which only runs when started by hand (`.pre-commit-config.yaml:23`, `BUILD.md:124`), and
  awesome-lint has no dead-link rule. Fix: "Links within the directory are checked on every release; links to other
  sites are checked from time to time, so tell us if you find a broken one."
- **wrong** (fixed in #104): `AGENTS.md:24-31` (the shared hq block) lists `npm ci`, `npm test`, `npm run lint` and
  `npm run fmt` at the root. There's no root `package.json` (`package-lock.json` is an empty stub), and neither
  `site/package.json` nor `signalk-webapp/package.json` has lint, fmt or coverage scripts. It says "below, this file
  lists any that differ", but nothing follows. Fix: a "Commands in this repo" section after `<!-- hq:end -->`, covering
  npm in `site/` and `signalk-webapp/`, `npx awesome-lint README.md`, `mise run site-preview` and the lychee stage.
- **polish**: `docs/making_changes.md` is a properdocs-style wrapper (`--8<-- "contributing.md"`) that nothing reads.
  The Astro build goes to `contributing.md` directly. Delete it, or leave a comment saying it's unused.
- **polish**: `BUILD.md:23` lists the mise tools as "node, npm, uv, prek, lychee". `mise.toml` also has arbitre and
  shellcheck, plus a `site-preview` task that BUILD.md doesn't mention.
- **polish**: `BUILD.md:112-116` lists the publish steps without `npm test`, which `publish.yml:44` runs (and
  `BUILD.md:59` mentions).
- **polish**: `BUILD.md:69`, "The RSS feed has the latest 50 entries and site news, without plugins; the feed the
  latest 50 items." The second clause repeats the first. Fix: "The RSS feed has the latest 50 entries and site news,
  without plugins."
- **polish**: `signalk-webapp/BUILD.md:1` titles the package `signalk-boat-tech-dir-plugin`. Its name is
  `@rhizomatics/signalk-boat-tech-directory-plugin`.

## Readability

- **missing** (fixed in #104): the webapp README didn't say that the offline copy goes stale, or how to refresh it. A
  new version is released monthly (`release-monthly.yml:19`), and the build date is on its home page
  (`PluginBuildNote.astro`). Added an **Updating** section.
- **polish**: `contributing.md:17` says "You can do this with by forking"; cut "with". `contributing.md:19` says "your
  change be live within hours". Change it to "and your change will be live soon after it's merged", since a PR waits
  for review.
- **polish**: `signalk-webapp/README.md:29` sends people to the Making Changes page. A direct link to the Suggest a
  Listing form would save a step for someone on the boat.
- **polish**: `README.md:32` puts `### Make Changes` under `## Contents`, where it reads as part of the table of
  contents. Move it to its own `## Make Changes` section after Contents, if awesome-lint's TOC rule allows.

## Accessibility

- **polish**: the leaderboard shows the weekly-downloads trend by colour only for sighted readers. Screen readers get
  text (`site/src/signalk-format.mjs:241-247`), but colour-blind readers get nothing. Add a visible ▲/▼ next to the
  count. This is a code change, so it isn't in the PR.
- **polish**: `signalk-webapp/README.md:17`, the install code block, has no language. Mark it `bash`.
- **polish**: the HTML badge snippet's alt text is "boat tech: directory" (`contributing.md:43`), where the Markdown one
  says "boat tech directory". Make them the same.

## Policy

This is a directory, and README is the list itself, kept in the awesome-list format that awesome-lint enforces. So most
of the README rules in `policies/docs.md` don't fit, and the product is a reasonable exception to them: the
`<product> - <strap line>` title, the shield set, a repeated strap line as the first H2, a Quick Start link and a footer
of related products. The same goes for the full-site structure (`help/`, `usage/`, `configuration/`) and for external
link icons, since almost every link leaves the site. The toolchain matches `policies/docs_toolchain.md`: JavaScript,
Astro Starlight. Better to record that exception in `policies/docs.md` than to flag it each review.

What still applies and isn't met:

- **missing**: `signalk-webapp/CHANGELOG.md` uses `# [v1.3.5]` headings with flat bullets, not the policy's emoji
  sections. `release-monthly.yml` writes it, so the fix is in the workflow, not the docs. It needs the maintainer's call
  on whether the policy applies to an auto-written changelog.
- **polish**: `signalk-webapp/README.md` has npm version and downloads shields, but not the Rhizomatics or Managed by HQ
  ones.
- **not docs**: `signalk-webapp/package.json` has `engines.node ">=18"`, while the SignalK policies say Node `>=22`.
  That's for the architecture or alignment review.
- **decision**: RFC 0001 (`docs/developer/rfcs/0001-newsletter_and_score_badges.md:5`) is still "Ready for Review",
  with no Closed or Implementation entries, though the work shipped in aefa108. Only the maintainer can mark it
  accepted.

**Handed over:** decisions in [hq#298](https://github.com/rhizomatics/hq-private/issues/298); Node engines drift handed off to architect in [hq#299](https://github.com/rhizomatics/hq-private/issues/299).
