---
title: Starlight sites on the shared elements
summary: One way to build every Astro Starlight docs site, sharing docs/ layout, child pills, link icons and the policies page with the properdocs sites
lead: tech-writer
owner: jeyrb
productline: signalk
labels: docs
---

## Goal

Every Astro Starlight site meets the full-site parts of `policies/docs.md` the way the properdocs sites do
([docs-shared-elements](../ongoing/docs-shared-elements.md)), with one implementation kept in hq. A product's `docs/`
folder, README.md and CHANGELOG.md are written the same whichever toolchain builds the site. Moving a product from
one toolchain to the other then touches only the site config, not its pages.

Starlight is used as designed: an Astro content loader brings the pages in, Markdown plugins handle the
GitHub-isms, and a Starlight plugin supplies the shared config. Nothing patches Starlight's components or routes.

## Context

There are three Starlight product sites (boat-tech-directory, the fourth, is out of scope), each built a different way:

| Site | How pages get in |
|---|---|
| signalk-datalab-plugin | `docs/` read in place by a custom loader in `site/src/content.config.ts`; README imported by `index.mdx`; sidebar built from README headings plus `docs/` folders |
| signalk-einklabel-plugin | `sync-docs.mjs` copies README and `docs/` into a gitignored `site/src/content/docs/`, with a dev watcher |
| signalk-delta-squelch-plugin | `sync-docs.mjs` makes one page from README |

The datalab site (2026-12-17) showed what reading `docs/` takes in Starlight:

- **Pages from outside the site:** one Astro `glob` loader over `docs/` and `site/src/content/docs/`, with ids
  generated the way Starlight's own loader would.
- **Titles:** taken from `# Heading` when there's no `title:` in front matter, and that heading hidden.
- **Links:** relative `.md` links rewritten to site URLs, and links to repo files outside `docs/` sent to GitHub.
- **Sidebar:** Starlight's `autogenerate` only finds files under `site/src/content/docs/`, so groups are built from
  the folders instead.
- **Macros:** MkDocs macros (`{{ child_pills }}`, `{{ pagetree }}`) rendered by a Markdown plugin.

## Proposal

### Content: the same as a properdocs site

- `docs/` at the repo root, with the section tree from `policies/docs.md`: `usage/`, `configuration/` (with
  `quick_start`), `help/` (`troubleshooting`, `faqs`, `roadmap`, `ai_help`), `developer/` (`design_principles`,
  `rfcs/`, `policies`). A section has an `index.md` only when it has something to say beyond listing its pages (see
  Child pills).
- `docs/changelog.md` as the same wrapper properdocs uses: front matter around `--8<-- "CHANGELOG.md"`.
- `docs/index.md` as the home page. This replaces `site/src/content/docs/index.mdx`. For now it is a wrapper around
  `--8<-- "README.md"`, as on properdocs (see README below).
- Front matter as properdocs: `title` (optional; the `# Heading` stands in), `description`, `icon: material/<name>`,
  `tags`. `sync-docs.mjs` and its gitignored copies go.
- `site/` holds only the config, `404.md`, and anything a site really adds.

### Shared code: `admin/templates/starlight/`, copied by sync-admin

This works the same way as `templates/properdocs/`: copied into every repo with a `site/astro.config.mjs`, never
edited in the product repo, and written to pass each repo's oxlint and oxfmt unchanged. It lives in one folder,
`site/rhizomatics/`, so it could later become an npm package (`@rhizomatics/starlight-docs`) without changing the
sites:

| File | What it does | Properdocs counterpart |
|---|---|---|
| `loader.mjs` | `docs/` and `site/src/content/docs/` as one collection, with ids, titles from `# Heading`, and the `--8<--` README/CHANGELOG includes with their `docs/` links made right | `root_includes.py` |
| `markdown.mjs` | Sätteri plugins: GitHub alerts as asides, `.md` links to site URLs, `{{ child_pills }}`, external link marks | `child_pills.py`, `external_links.py` |
| `sidebar.mjs` | Home, then the sections in the policy's order (Usage, Configuration, Help, Developer, What's New), labelled with the standard names, with a section's `index.md`, where it has one, as Overview | `navigation.indexes`, `nav:` |
| `plugin.mjs` | Starlight plugin: shared CSS, `docsSchema` extended with `icon` and `tags`, `llms.txt`, GoatCounter from `products.toml`, logo, GitHub social link, edit links | `properdocs.yml` boilerplate |
| `shared.css` | Pills, external link icon, hidden duplicate `# Heading` | `shared.css` |

A site's config then reduces to roughly this:

```js
import { rhizomaticsDocs } from "./rhizomatics/plugin.mjs";
const docs = rhizomaticsDocs({ title: "SignalK Data Lab Plugin", site: "https://signalk-datalab.rhizomatics.org.uk" });
export default defineConfig({ site: docs.site, base: docs.base, markdown: docs.markdown,
  integrations: [starlight({ ...docs.starlight, sidebar: docs.sidebar() })] });
```

`content.config.ts` becomes `docs: defineCollection({ loader: docsLoader(), schema: docsSchema() })`, with both
imported from `./rhizomatics/`.

### Child pills

This is where Starlight differs from properdocs. Starlight's sidebar already lists a section's pages, so an `index.md`
holding only a heading and `{{ child_pills }}` is an empty "Overview" page (datalab dropped its usage and developer
ones, 2026-12-17). On a Starlight site a section has no `index.md` unless it has content of its own, as datalab's
`help/index.md` does. That page, and any other page, can still carry `{{ child_pills }}`, rendered as one pill per page with its icon, title
and description, in the same markup and classes (`child-pills`, `child-pill`) so `shared.css` is shared too, with only
the colour variables mapped to Starlight's. Icons come from the same `material/<name>` front matter, as the SVG
from `@mdi/svg`: materialx's `material/` set is Pictogrammers' Material Design Icons, so names match. That is one
build-time dependency of the docs site, not of the product. `{{ pagetree(...) }}` is retired in favour of pills.

### Policies page

`sync-admin` copies `lines/<line>/policies.md` to `docs/developer/policies.md` for Starlight repos too (today only
where there's a `properdocs.yml`). The page already has `title`, `icon` and `description`, so it needs no change.

### README

Out of scope here: README.md becomes a standalone introduction pointing at the docs site, in its own project,
[standalone-readmes](standalone-readmes.md), for properdocs and Starlight sites alike. Until a product gets there,
its `docs/index.md` stays a wrapper around `--8<-- "README.md"`, and the loader keeps handling that include, as it
must for CHANGELOG.md anyway.

## Decisions

- 2026-12-17: README links and content are settled by [standalone-readmes](standalone-readmes.md), not here.
- 2026-12-17: Shared code is copied in by sync-admin, as the properdocs files are, not published as an npm package.
  It stays in one folder (`site/rhizomatics/`), so it could become a package later without changing the sites.
- 2026-12-17: boat-tech-directory is out of scope: it is the product itself, not a site about one.

## Plan

- [ ] @pair Build `templates/starlight/` from the datalab site's current code, and move datalab onto it as the
  reference site
- [ ] @agent sync-admin: copy `templates/starlight/` and the policies page where there's a `site/astro.config.mjs`;
  repo-health notes sites not yet moved
- [ ] @agent `policies/docs_toolchain.md`: a "JavaScript Projects" section like the properdocs one
- [ ] @agent Give every Starlight site the root `docs:*` scripts and `DOCS_ALLOWED_HOSTS` from
  [starlight-dev-server](../../procedures/starlight-dev-server.md), with `proxy-base.mjs` in `templates/starlight/`,
  and have `plugin.mjs` set `allowedHosts`
- [ ] @pair signalk-einklabel-plugin: drop `sync-docs.mjs`, move onto the shared loader
- [ ] @pair signalk-delta-squelch-plugin: same, then decide whether it's a basic site (README only) or needs `docs/`
- [ ] @human Tick the Starlight item in [docs-shared-elements](../ongoing/docs-shared-elements.md)

## Risks

- The loader wraps Astro's `glob` loader to fill in titles before validation. This relies on `glob` passing
  `filePath` to `parseData`, which isn't promised. Fallback: a small loader of our own using the loader API's
  `renderMarkdown`. That is a supported API, but image handling needs checking first.
- Starlight's edit links come from each entry's `filePath`. Pages from `../docs/` need checking to see that the
  link lands on `docs/...` in the repo.
- Astro's dev server doesn't handle a base it's given by a proxy. Datalab's `site/proxy-base.mjs` works around
  it with Vite middleware, which depends on Astro's middleware order and could break on an Astro upgrade
  ([starlight-dev-server](../../procedures/starlight-dev-server.md)).
