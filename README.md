<img src="assets/icon.svg" alt="" width="96" align="right">

# Rhizomatics HQ

How the [Rhizomatics](https://github.com/rhizomatics) open source projects are run: one human maintainer, a team of AI agent personas doing the routine work on a schedule, reusing and supplementing product skills.

- [processes/](processes/) — the recurring routines (daily to quarterly) and who runs them
- [.claude/skills/](.claude/skills/) and [.claude/agents/](.claude/agents/) — each process as a
  Claude Code skill, and the personas that run them ([team.md](team.md))
- [policies/](policies/) — cross-project policies, such as supported Python and Home Assistant versions, and how each [distribution](policies/distributions/) is published
- [reference/](reference/) — the standards every project should meet, and where users talk about the products
- [projects/](projects/) — work in progress and ideas
- [products.toml](products.toml) — every product, its repos and where it's published; [hq.toml](hq.toml) the org, product lines and platforms; [community.toml](community.toml) projects built on ours
- [strategies](strategies/) - product line and organization strategies

Reports, metrics and the maintainer's to-do list live in a private companion repo. Analytics are supplied by https://rhizomatics.goatcounter.com

## Stack

HQ prefers use of these tools:

- `mise`
  - Environment definition, dotfile management, tool installation
- `fnox`
  - Credential vaults
- `uv`
  - Python package manager, environment manager and build tool
- `npm`
  - Node package manager, other package managers (`bun`,`pnpm` etc) may also work
- `GitHub`
  - Source repo plus Issues and Pull Requests
- `Github Pages`
  - Web hosting
- `Github Actions`
  - Build, release and admin workflows
- `Claude`
  - Agentic tasks, other `skills.md` compatible agents may work too

## Related

- [HQ site](https://hq.rhizomatics.org.uk/), with [usage stats](https://hq.rhizomatics.org.uk/usage/) for every component
- [NPM Stats](https://www.packfolio.dev/?q=%40rhizomatics)
- [Public Site](https://www.rhizomatics.org.uk)
