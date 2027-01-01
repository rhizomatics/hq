---
group: general
summary: properdocs with the `materialx` theme for Python projects; Astro Starlight for the rest.
---

# Documentation Toolchain

Projects may use Static Site Generators to build efficient web sites on Github Pages.

## Simple Projects

A Markdown formatted `README.md` and `CHANGELOG.md` may be sufficient.

## Python Projects

- Documentation uses `properdocs` with the `materialx` theme. No `mkdocs.yml`.
- New projects with simple needs may use `zensical` as a trailblazer, until it supports the plugins the other projects rely on.
- Docs images are compressed once, when committed, by the `optimize-png` prek hook (`docgen/optimize_png.py`,
  as in camera_autonotify), not by the `optimize` plugin on every build. No docs build installs `pngquant`:
  the hook gets prebuilt binaries from `pngquant-cli`, so a build doesn't fail when the Ubuntu package mirrors
  are down. The plugin also crashes the build now and then when its cache is warm (a race between its worker and the
  build, which broke signalk-cli's docs deploy on 2026-12-07), so no site uses it.

### Shared Site Elements

The child pills and external link icons that [Documentation](./docs.md) asks of every full site have one
implementation for all properdocs sites, kept in hq's `admin/templates/properdocs/` and copied into each repo by
`sync-admin` ([admin/README.md](../admin/README.md)). Change them there, never in a product repo.

| File | What it does |
|---|---|
| `docs_hooks/child_pills.py` | Replaces `{{ child_pills }}` with a pill per page in the section |
| `docs_hooks/external_links.py` | Marks links that leave `site_url`, apart from those around an image only |
| `docs_hooks/serve_link_check.py` | Turns `htmlproofer` off for `properdocs serve`, so checking external links on every save doesn't get it throttled and the next `build` failing |
| `docs_hooks/root_includes.py` | Puts `README.md` or `CHANGELOG.md` in place of its `--8<--` snippet line, with its `docs/` links made relative to the page |
| `docs_hooks/translation_fallback.py` | On a site with translations (`extra.alternate`), points a translated page's link to a page that isn't translated yet at the English page; for sites with translations only |
| `docs/assets/stylesheets/shared.css` | Styles for both; a site's own styles stay in `extra.css` |

A site uses them by listing the hooks under `hooks:` and `assets/stylesheets/shared.css` under `extra_css:` in
`properdocs.yml`, then putting `{{ child_pills }}` on a line of its own on each section's `index.md`. The marker never
reaches `llms-full.txt`: the hook swaps it for an empty element before the `llmstxt` plugin reads the page, and fills
in the pills afterwards. An index of RFCs or of examples nested in a section may use `{{ pagetree(siblings) }}`
instead. `mise run repo-health` says which sites don't follow this.

`sync-admin` also copies the product line's policies page, `lines/<line>/policies.md` in hq, to
`docs/developer/policies.md`. `mise run line-pages` regenerates it from the policies, and `mise run check-hq` says when
that's due.

### Home Page and Changelog

The home page, `docs/index.md`, is an ordinary page with its own content. The changelog, `docs/changelog.md`, is a wrapper holding
the page's front matter around one snippet line, `--8<-- "CHANGELOG.md"`. CHANGELOG.md has no front matter of its own, which
GitHub would show as a table. `root_includes.py` puts the file in, before `pymdownx.snippets` would. List it under
`watch:` in `properdocs.yml`, so `serve` rebuilds when it changes.

A product that hasn't moved to a [short README.md](./docs.md#site-structure) yet has a home page that wraps `--8<-- "README.md"` the same
way, with README.md under `watch:` too. No site uses `mkdocs-homepage-copier`: the page it
makes is gitignored, so its *Edit this page* link goes nowhere, and its front matter has to live in the README.

README.md's links are absolute URLs ([Documentation](./docs.md#links)). Neither the site's link check nor
`translation_fallback.py` covers those, so check them by hand when a page moves or is translated. CHANGELOG.md links to other pages as from the repository root,
`docs/usage/index.md`, so the links work on GitHub too; `root_includes.py` makes them relative to the page, and the link
check covers them.

Moved pages keep their old addresses with an entry in the `redirects` plugin, since earlier releases' READMEs and
changelogs link to them.

## JavaScript Projects

- Use `astro` with `starlight`, to avoid adding dependencies.

## Other Projects

`astro` or `properdocs` may be used, with preference for `astro` to minimize dependency chain.

## References

Background: the migration project is in `projects/done/mkdocs_decom.md`.
