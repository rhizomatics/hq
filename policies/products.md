---
group: general
summary: "What every product gets: a products.toml entry, GitHub features enabled, `Apache-2.0` licence, the HQ badge."
---

# Products

Products will follow all the other HQ policies except where an exception listed.

## Product Lines

Each product is part of a *Product Line*, including internal and catch-all lines where a specific line isn't worthwhile.

## Publications

A publication is something to read, rather than software to run. The [Boat Tech Directory](https://boat-tech-directory.rhizomatics.org.uk)
is the only one so far, until a blog is added. It follows the rules for products, its repo and website included, with these exceptions:

- README.md, for the directory, is the publication itself: an awesome list, in the format awesome-lint enforces. So the
  [README.md rules](./docs.md#readmemd) don't apply, apart from absolute links and the 'managed by hq' badge.
- Its site has the publication's own sections, not those in [Site Structure](./docs.md#site-structure), and no child pills.
- Links to other sites need no icon, as almost every link is one.
- It's published on every merge, with no versions or CHANGELOG.md. The directory has What's New and an RSS feed instead.
- Its licence is CC BY-SA 4.0, not Apache-2.0.

A product that bundles a publication is a regular product, and follows every rule for one. The directory's SignalK plugin (`signalk-webapp/`)
has one exception: its licence is CC BY-SA 4.0 too, as it's mostly the directory's content.

## Git Repositories

Each product will be listed in HQ in `products.toml`, under its product line, with the repos it's built in.
Products marked `lifecycle = "experimental"` there aren't shown publicly, and nor is anything on the `org` line
(the org's own sites and HQ itself) counted as a product. All others are shown on the public HQ site and listed under the appropriate category at https://www.rhizomatics.org.uk (the `.github` project).

## GitHub

- Product repos will all have Actions, Issues, Pull Requests and Discussions enabled
  - Wiki and Projects will be disabled
  - This covers every counted product, `hq-stats` included. The `org` line (`.github`, `hq`, `agent-plugins`) is exempt, and so is any `experimental` product
- Releases are immutable (the repo's immutable releases setting is on)
- Auto-delete of head branches on merge is on in every repo (a weekly workflow in `hq` also deletes branches already merged into the default branch)
- All available, free of charge, code quality and security tooling will be enabled
- Social Preview will be enabled for all products, using Rhizomatics branding customized for the product

## Licence

All projects will be Apache-2.0 licensed, with a licence file at the root of the repo. [Publications](#publications) are the exception.

## Documentation

README.md will have the 'managed by hq' badge linking back to https://hq.rhizomatics.org.uk (exact markdown in `project_standards.md`).