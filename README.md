<img src="assets/icon.svg" alt="" width="96" align="right">

# Rhizomatics HQ

The product management app for the [Rhizomatics](https://github.com/rhizomatics) open source projects used by one human maintainer and a team of AI agent personas doing the routine work on a schedule, reusing and supplementing product skills.

HQ is an agentic product management tool for open source developers. It is organized around product lines and their products, and a set of Markdown documents, TOML files and companion components.

Reports, metrics and the maintainer's to-do list live in a private companion repo. 

## The HQ Stack

### TOML Configuration

- [products.toml](products.toml) — every product, its repos and where it's published; [hq.toml](hq.toml) the org, product lines and platforms; [community.toml](community.toml) projects built on ours

### Markdown Documents

- [processes/](processes/) — the recurring routines (daily to quarterly) and who runs them
- [.claude/skills/](.claude/skills/) and [.claude/agents/](.claude/agents/) — each process as a
  Claude Code skill, and the personas that run them ([team.md](team.md))
- [policies/](policies/) — cross-project policies, such as supported Python and Home Assistant versions, and how each [distribution](policies/distributions/) is published
- [reference/](reference/) — the standards every project should meet, and where users talk about the products
- [projects/](projects/) — work in progress and ideas
- [capabilities](capabilities/) - tools and environments an HQ can use: how to set each up, use it and remove it
- [strategies](strategies/) - product line and organization strategies

### Companion Components

- `hq-stats`
  A node packaged published to npmjs for collecting stats such as page and download analytics, plus quality scores
- `hq-ops`
  A package that abstracts the administrative scripting out of hq itself (Proposed)
- `hq-seed`
  A package that modularizes the skills of HQ and the platform specific policies and processes (Work In Progress)
- `hq-private`
  A separate GitHub repo for configuration or reports that should be private for security or privacy reasons

### Tooling

- `GitHub`
  - Source repo plus Issues and Pull Requests
- `Github Pages`
  - Web hosting
- `Github Actions`
  - Build, release and admin workflows
- `Claude`
  - Agentic tasks, other `skills.md` compatible agents may work too
- `GoatCounter`
  - Privacy preserving simple web analytics
- `npm`
  - Node package manager, other package managers (`bun`,`pnpm` etc) may also work
- `uv`
  - Python package manager, environment manager and build tool. Used for admin scripts
- `mise`
  - Environment definition, dotfile management, tool installation, admin tasks
- `fnox`
  - Credential vaults
- `uv`
  - Python package manager, environment manager and build tool



### Related

- [HQ site](https://hq.rhizomatics.org.uk/), with [usage stats](https://hq.rhizomatics.org.uk/usage/) for every component
- [NPM Stats](https://www.packfolio.dev/?q=%40rhizomatics)
- [Public Site](https://www.rhizomatics.org.uk)
