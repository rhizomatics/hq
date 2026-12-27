---
title: Docs sites on the shared elements
summary: Child pills, external link icons and the new developer and roadmap layout on every properdocs site
lead: tech-writer
owner: jeyrb
labels: docs
started: 2026-12-07
---

## Goal

Every properdocs site follows the full-site parts of `policies/docs.md`: child pills on each section's index page,
an icon before links that leave the site, the site structure it lists, and the design pages where
`policies/design.md` puts them. All sites use one implementation of the pills and link icons, kept in hq's
`admin/templates/properdocs/` and copied in by `sync-admin` (`policies/docs_toolchain.md`).

Finished on every site in one push (2026-12-27), rather than as each was next edited. `mise run repo-health` reports a
site that slips.

## The change, per repo

1. `mise run sync-admin` in hq copies the shared hooks and stylesheet in; commit them with the rest. [DONE]
2. In `properdocs.yml`, add `docs_hooks/child_pills.py`, `docs_hooks/external_links.py` and
   `docs_hooks/serve_link_check.py` under `hooks:` and
   `assets/stylesheets/shared.css` under `extra_css:` (before `extra.css`, so the site's own styles win). Remove any
   copy of the pill styles from `extra.css`. [DONE]
3. Put `{{ child_pills }}` on each section's `index.md`, and give every page in a section `icon` and `description`
   front matter. The hook keeps the marker out of `llms-full.txt`.
4. Move `docs/developer/design/roadmap.md` (or `docs/developer/roadmap.md`) to `docs/help/roadmap.md`, and
   `design_principles.md` and `rfcs/` up from `docs/developer/design/` to `docs/developer/`. Add a `redirects` entry
   for each old address, and fix links to them, including README's absolute ones and `llmstxt` sections. [DONE]
5. Check the policies page sync-admin copied to `docs/developer/policies.md` shows under Developer (a site with an
   explicit `nav:`, such as signalk-cli, lists it there). [DONE]
6. Home page and changelog as `docs/index.md` and `docs/changelog.md` wrappers around `--8<-- "README.md"` and
   `--8<-- "CHANGELOG.md"`, with `docs_hooks/root_includes.py` under `hooks:` and both files under `watch:`. Move any
   front matter out of README.md and CHANGELOG.md into the wrappers, drop `mkdocs-homepage-copier` and its gitignore
   entries, and write README's links to other pages as `docs/...`.
7. `properdocs build` passes, `htmlproofer` included; check a page with external links and a section page.
8. Drop `pngquant-cli` (or `pngquant`) from `mise.toml` and its bootstrap packages: the `optimize-png` prek hook brings
   its own, and the docs build no longer optimises images (DONE).

## Plan

- [x] @agent Shared hooks and stylesheet in `admin/templates/properdocs/`, copied by `sync-admin`; repo-health notes
  sites still to move (2026-12-07)
- [x] @pair remote_logger (2026-12-07)
- [x] @agent anpr2mqtt (2026-12-27)
- [x] @agent appliance_autonotify (2026-12-27)
- [x] @agent autoarm (2026-12-27)
- [x] @agent camera_autonotify (2026-12-27)
- [x] @agent homeassistant-repl (2026-12-27)
- [x] @agent supernotify (2026-12-27)
- [x] @agent updates2mqtt (2026-12-27)
- [x] @agent signalk-cli (2026-12-27)
- [x] @human Review and merge the PRs (2026-12-27)
- [x] @agent When they're merged, check the old addresses on the live sites, then move this project to `done/`
  (2026-12-27)

## Decisions

- 2026-12-27 jeyrb: finish every site now, with PRs for this alone. The Astro Starlight sites leave this project:
  [starlight-shared-elements](../proposed/starlight-shared-elements.md) covers them.
- 2026-12-07 jeyrb: remote_logger's child pills are the standard for every properdocs site, with one shared
  implementation; links that leave the site get an icon, absolute links to the site itself don't; design principles
  and RFCs sit directly under Developer. The roadmap is for anyone, so it goes under Help: someone missing a feature
  goes from there to a feature request, as from troubleshooting or the FAQ to a bug report. Opportunistic, as each
  site's docs are next edited.
- 2026-12-08 jeyrb: home page and changelog by include, not `mkdocs-homepage-copier`: the front matter stays out of
  README.md and CHANGELOG.md, and the README links to pages as `docs/...` so they work on GitHub and the site alike,
  `root_includes.py` making them right for the site.
- 2026-12-07 jeyrb: the Astro Starlight sites wait until the maintainer has restructured them; until then the policies
  page and shared elements are for properdocs sites only.

## Log

- 2026-12-07: started from remote_logger's docs upgrade. Shared files taken from remote_logger's
  `docs_hooks/child_pills.py` and pill styles, plus a new `external_links.py`. Survey of local checkouts: only
  remote_logger uses pills; seven sites still have `docs/developer/design/` (anpr2mqtt, appliance_autonotify,
  autoarm, camera_autonotify, homeassistant-repl, supernotify, updates2mqtt).
- 2026-12-07: every product's docs get a Policies and Standards page under Developer, the same for each product on a
  line: generated in hq as `lines/<line>/policies.md` from the policies' `group:` and `summary:`, copied in by
  sync-admin. `hass-alignment` moved to a new `homeassistant` group so a line's own policies are its group.
- 2026-12-07: steps 1–2 done for all eight remaining properdocs sites: the shared hooks and stylesheet are listed in
  each `properdocs.yml`, every build is clean with no new warnings, every external link is marked and none back to
  its own site. Pills (step 3) and the design pages' move (step 4) are still for each site's next docs edit, so their
  checkboxes stay open.
- 2026-12-07: a third shared hook, `docs_hooks/serve_link_check.py`, turns `htmlproofer` off for `properdocs serve`.
  Checking external links on every save got it throttled (HTTP 429 from GitHub), and then the real build failed.
  Started in appliance_autonotify; the other sites take it with step 2 as their docs are next edited.
- 2026-12-08: a fourth shared hook, `docs_hooks/root_includes.py`, includes README.md and CHANGELOG.md with their
  `docs/` links made relative to the page (step 6). The include and the copier were split about evenly: the copier in
  appliance_autonotify, camera_autonotify, homeassistant-repl and signalk-cli, the include in the other five. Only
  appliance_autonotify had any rewriting of the README's links, in a hook of its own. Started in appliance_autonotify.
- 2026-12-09: a fifth shared hook, `docs_hooks/translation_fallback.py`, for sites with translations only: a link from a
  translated page to a page with no translation goes to the English page, so a translated README can link as the
  English one does. Started in updates2mqtt, where every translated home page linked to English pages that resolved
  inside its own folder; supernotify lists it too, with nothing to rewrite yet. Not in repo-health's list, which every
  site is expected to use.
- 2026-12-10 (alignment review): step 8 added. appliance_autonotify, autoarm, camera_autonotify and remote_logger still
  install pngquant from mise after moving to the `optimize-png` hook; it rides along with each site's next docs edit
  rather than a PR of its own.
- 2026-12-27: review found step 4 not done as marked: pages had moved, but six sites had no redirect for some or all of
  their old addresses, which were 404s. All nine sites finished on branches named `docs/shared-elements`: redirects for
  every page moved since 2026-11-15, pills on every section, wrappers in place of the copier, `root_includes.py` and
  `watch:` everywhere. `child_pills.py` now keeps its own marker out of `llms-full.txt`, where anpr2mqtt's had been
  showing. supernotify's coverage report was written to an address its Developer section didn't link to. README links
  were left as they are, since [standalone-readmes](../proposed/standalone-readmes.md) would make them absolute.
  repo-health now reports sites that slip, as problems rather than notes.
- 2026-12-27: all merged and deployed. Every moved page's old address works on the live sites, and every section shows its
  pills. supernotify's `/latest` gets both at its next release; until then two old addresses there, the roadmap's and a
  renamed RFC's, are still 404s. Not done here: updates2mqtt keeps Installation, Home Assistant and Local Builds as top
  level pages, with no Usage section.
- 2026-12-27: the maintainer looked over the live pages and is happy with them. Project finished.
