---
title: Policies and Standards
icon: material/scale-balance
description: >-
  The policies and standards this product is built to, consistent with the product line and
  Rhizomatics, administered by HQ.
---

<!-- Generated in rhizomatics/hq from its policies (lines/hq/policies.md)
     and copied in by sync-admin: change the policies there, never this page. -->

# Policies and Standards

Every Rhizomatics product is built to the policies kept at [Rhizomatics HQ][policies], where each is explained in full.
These are the ones that apply to HQ products.

## HQ

- [Scripts over agents][1]: Work that needs no judgement is done by a script, not an agent.
- [Skills][2]: Policies and processes say what is done and why; skills only add what an agent needs to carry them out.

## Every product

- [Agent instructions][3]: One AGENTS.md at each repo's root: HQ's block, then only what is particular to the repo. No
  CLAUDE.md, symlinks or copied agents.
- [Branding][4]: The org's brand and HQ's kept apart, logo names and sizes from Home Assistant's, and what every website
  must have.
- [Build][5]: GitHub Actions for build and release: ci and ci-ok gates, pinned actions, release workflows, image
  scanning.
- [Dependabot merges][6]: Which Dependabot PRs an agent merges or closes without review, and which wait for the
  maintainer.
- [Design][7]: RFCs, design principles and roadmaps in each product repo's `docs/`, where decisions are written down,
  and pull requests checked against them.
- [Development][8]: How a change to a product is made and checked: recorded decisions first, tests, a running instance,
  the standard commands.
- [Documentation][9]: Documentation standards and conventions
- [Documentation Toolchain][10]: properdocs with the `materialx` theme for Python projects; Astro Starlight for the
  rest.
- [Products][11]: What every product gets: a products.toml entry, GitHub features enabled, `Apache-2.0` licence, the HQ
  badge.
- [Project Standards][12]: The baseline every repo should meet: tooling, cooldowns, shared admin workflows, Dependabot
  shape.
- [Release][13]: Immutable, semantically versioned releases with notes in a standard format.
- [Release workflows][14]: Workflow patterns shared by every immutable release: tag-driven, hash-pinned, least
  privilege, scanned-clean.
- [Secrets][15]: No plaintext secrets; agents reach production only from a production machine, through a short lease a
  human opens.
- [Security escalation][16]: Which security alerts reach the maintainer, and which are the platform's to fix.
- [Translations][17]: Where an app's translations live, keeping languages in step, and spell checking without flagging
  other languages.

## How it is delivered

- [npm][18]: Node packages in the org's npm namespace, staged by CI and approved by hand on npmjs.com.

[policies]: https://hq.rhizomatics.org.uk/policies/
[1]: https://hq.rhizomatics.org.uk/policies/scripts_over_agents/
[2]: https://hq.rhizomatics.org.uk/policies/skills/
[3]: https://hq.rhizomatics.org.uk/policies/agent_instructions/
[4]: https://hq.rhizomatics.org.uk/policies/branding/
[5]: https://hq.rhizomatics.org.uk/policies/build/
[6]: https://hq.rhizomatics.org.uk/policies/dependabot_merges/
[7]: https://hq.rhizomatics.org.uk/policies/design/
[8]: https://hq.rhizomatics.org.uk/policies/development/
[9]: https://hq.rhizomatics.org.uk/policies/docs/
[10]: https://hq.rhizomatics.org.uk/policies/docs_toolchain/
[11]: https://hq.rhizomatics.org.uk/policies/products/
[12]: https://hq.rhizomatics.org.uk/policies/project_standards/
[13]: https://hq.rhizomatics.org.uk/policies/release/
[14]: https://hq.rhizomatics.org.uk/policies/release_workflows/
[15]: https://hq.rhizomatics.org.uk/policies/secrets/
[16]: https://hq.rhizomatics.org.uk/policies/security_escalation/
[17]: https://hq.rhizomatics.org.uk/policies/translations/
[18]: https://hq.rhizomatics.org.uk/policies/distributions/npm/
