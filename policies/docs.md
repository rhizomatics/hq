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

## Common Elements

### README.md

#### Product Icon

The product icon will be at the top left of the page - where the product has no icon, the Rhizomatics logo will be used instead.

#### Title

First level heading will be in format `<product name> - <strap line>`

#### Shields

- Rhizomatics Open Source
  - Link to https://www.rhizomatics.org.uk
- Managed by HQ standard shield
- The distribution - npmjs, pypi, Marketplace etc
- Language quality score
- Security score, default CodeQL and Depenabot
- Test coverage and passing
- CI health

Product lines will have their own additional shields, such as platform quality markers.

#### Body

The first H2 heading will be a repeat of the strap line.

README.md will focus on brief summary of what the app is and key features. The link to a separate 'Quick Start' page will be featured.

#### Footer

This will be used to highlight related Rhizomatics products.

### CHANGELOG.md

Changes will be organized into the following sections, in this order. Sections omitted if no content. Where there are many changes with a common theme, a 3rd level header will be added to group them.

The version numbers are the first level headings

```markdown
## 🚨 Breaking changes
## ⚠️ Deprecated
## ✨ Enhancements
## 🐛 Bug fixes
## 📚 Documentation
## 📝 Other changes
```

A `hero` type entry to announce relevant Rhizomatics news may be added to the top of the changelog with

```markdown
## 🔥 New
```

Major features may be broken out to the top of the version entry in a quoted block.