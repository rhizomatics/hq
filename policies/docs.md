---
group: general
summary: Documentation standards and conventions
---

# Documentation

!!! note
    This policy is independent of tooling used - see [Docs Toolchain](./docs_toolchain.md) for those.

## Site Types

Basic sites, for new or minor products, will have a single `README.md` and `CHANGELOG.md`, plus `LICENSE`.

All other sites will have a full searchable documentation website, while retaining the same files as basic site for use in a GitHub repo browsing context.

## Full Sites

### Section Pages

Each section's index page lists the pages in it as child pills, one per page with its icon, title and description,
so a reader sees what's in a section before opening anything. So every page in a section has an `icon` and a
`description` in its front matter. The description is one sentence on what the reader finds there, not the title
again.

Exception: the [Boat Tech Directory](https://boat-tech-directory.rhizomatics.org.uk), whose sections are the directory itself, not docs about a
product.

### External Links

A link that leaves the site has an icon before it, so a reader knows before clicking that they're going elsewhere.
Links to the site itself have none, even when written as an absolute URL: README.md links to the docs site that way
so its links work on GitHub too, and on the site they stay on it. A link around an image only, such as a shield,
has none either.

Exception: the [Boat Tech Directory](https://boat-tech-directory.rhizomatics.org.uk), as almost every link in it leaves the site.

## Common Elements

### README.md

Exception: the [Boat Tech Directory](https://github.com/rhizomatics/boat-tech-directory)'s README.md is the directory itself, an awesome list
in the format awesome-lint enforces. So the rules below for its title, shields, body and footer don't apply. Those for its
[icon](#product-icon), [screenshot](#screenshot) and [links](#links) do.

#### Product Icon

The product icon will be at the top left of the page - where the product has no icon, the Rhizomatics logo will be used instead.

#### Title

First level heading will be in format `<product name> - <strap line>`.

A second strap line may follow as the first H2 heading, where it complements the one in the title rather than repeating it. The maintainer
writes these: leave it out until there is one.

#### Shields

- Rhizomatics Open Source
  - Link to https://www.rhizomatics.org.uk
- Managed by HQ standard shield
- The distribution - npmjs, pypi, Marketplace etc
- Language quality score
- Security score, default CodeQL and Dependabot
- Test coverage and passing
- CI health

Product lines will have their own additional shields, such as platform quality markers.

#### Body

README.md is the product's main advertisement, on GitHub and in the app stores and package registries that show it. On a product with a
full site it's short, about 200 words: what the product does for the reader, one screenshot, a few key features, a featured link to the
separate 'Quick Start' page, and links to the rest of the site. Detail belongs on the site. A basic site's README.md holds all
its documentation, after the same title, summary and screenshot.

[Appliance AutoNotify's](https://github.com/rhizomatics/appliance_autonotify/blob/main/README.md) is the example to follow.

#### Screenshot

One captivating screenshot or photo, near the top: the moment a user wants the product for, not a settings page or a table of data. It's readable
at phone width, has alt text saying what it shows, and gives away nothing private, such as faces, number plates, locations or
network names.

#### Links

Every link and image in README.md, translated ones included, is an absolute URL. The Home Assistant Marketplace, the SignalK App Store, npm and
PyPI show README.md too, and there a relative link fails or opens the Markdown source on GitHub, where a page that
the site fills in, such as a section's list of pages, is only a placeholder.

- A page on the docs site is linked by its site URL, never as `docs/...`.
- A file that isn't on a site is linked on GitHub, and an image by its site or `raw.githubusercontent.com` URL.
- A translated README links to the page in its own language where there is one, otherwise to the English page. The site
  can't choose between them for an absolute link, so change the link when that page is translated.
- Links to a heading in README.md itself stay as `#heading`.

Existing relative links are changed when the README is next edited, or sooner where
[Standalone READMEs](../projects/active/standalone-readmes.md) says so.

#### Footer

This will be used to highlight related Rhizomatics products.

### CHANGELOG.md

Changes will be organized into the following sections, in this order. Sections omitted if no content. Where there are many changes with a common theme, a 3rd level header will be added to group them.

The version numbers are the first level headings

```markdown
## 🏆 <Achievement>
## 🚨 Breaking changes
## ⚠️ Deprecated
## ✨ Enhancements
## 🐞 Bug Fixes
## 🔒 Security
## 📚 Documentation
## 📝 Other changes
## 🚧 Work in Progress
## 🔬 Preview features
## 🧪 Experimental
## 🤝 Contributors
```

A `hero` type entry to announce relevant Rhizomatics news may be added to the top of the changelog with

```markdown
## 🔥 New
```

Major features may be broken out to the top of the version entry in a quoted block.

## Site Structure

!!! note
    This doesn't apply to new or minor products that have only the basic markdown files as above, or to the
    [Boat Tech Directory](https://boat-tech-directory.rhizomatics.org.uk), whose site is the directory itself, mostly made from the sections of its README.md.

The home page, `docs/index.md`, is written for the site, with its own content rather than README.md's. Products move to this, and to
a short README.md, as their docs are next edited ([Standalone READMEs](../projects/active/standalone-readmes.md)); until then the home
page includes README.md, as [Documentation Toolchain](./docs_toolchain.md#home-page-and-changelog) describes.

- `help`
  - `troubleshooting`
  - `faq`
  - `roadmap`
- `usage`
- `configuration`
  - `quick_start`
- `developer`
  - `design_principles`
  - `rfcs`
  - `policies`
  - `coverage`
- `What's New`
  - CHANGELOG.md content included, as [Documentation Toolchain](./docs_toolchain.md#home-page-and-changelog) describes

Where possible, `help` should also include specific guidance on using AI and agents to diagnose issues or produce config, and how agents themselves can use the product.

The roadmap is for anyone, users included, so it sits under Help so people can find out if something that's missing or they'd like is planned.

Design principles and RFCs sit directly in `developer`, with no `design` level between ([Design](./design.md)).

`developer` also has a Policies and Standards page linking the HQ policies the product follows, its product line's
first. Every product on a line has the same page: it's generated in hq as `lines/<line>/policies.md` from the policies
themselves and copied in, never written by hand.


