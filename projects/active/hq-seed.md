---
title: HQ Seed
summary: The repo anyone seeds their own HQ from, and keeps taking improvements from without losing their changes
status: active
lead: architect
owner: jeyrb
programme: hq-as-product
started: 2026-11-23
---

## Goal

A public repo, `<org>/hq-seed`, that someone starts their own HQ from in one sitting, and that keeps improving
after they've started. Each HQ records which seed version it came from, so its own agents can take later seed
releases, keep the local changes that matter and offer good ones back. Rhizomatics' own `hq` is an instance of
it like any other.

This is the delivery vehicle for [HQ as a product](hq-as-product.md): that project holds the wider design (providers,
community, agent neutrality) and the launch; this one builds the seed and the update path.

## Context

- **Why now (2026-11-23):** [HQ Stats](../done/hq-stats.md) has known outside users, the low-friction way in has worked,
  and they're the first people to offer a full HQ to.
- **What a seed holds** (from the HQ as a product design): the core (project and process model, issue and PR
  conventions, personas, the core skills and policies, `check-hq`, the site with HQ Stats), the `homeassistant` and
  `signalk` modules, and an optional private-repo skeleton (`collect_github.py`, `notify-assignee.yml`). It holds no
  Rhizomatics content: no projects, reports, data, or products in `products.toml`.
- **Coupling is light** (2026-11-15 count): org name and maintainer are already config (`hq.toml` `[org]`);
  four skills are platform-specific and become module content. Platform names in core files are the main
  extraction work.
- **Products and product lines** ([Product Catalogue](../done/hq-product-catalog.md)): the seed's config skeleton
  (`hq.toml`, `products.toml`; was `repos.toml` until hq 1.1.0) is the schema every HQ inherits, so how it defines a product and a product line should be settled before the
  seed's first release; changing it afterwards means a migration in every instance. Today `family` does three jobs:
  the product line heading on the site, the hq issue area, and in effect the platform. Modules are chosen by
  platform and technology (`upstream`, a `pyproject.toml`), not by family, so the seed needs those kept apart.
- **Provenance, not a template copy:** a template drifts from day one. The seed records per file whether it is
  `upstream` (unchanged), `modified` or `local`, against the seed version it came from (`hq.lock`), so an update
  is a three-way comparison rather than guesswork.

## Design

### Shape (decided 2026-11-23)

**A plain git repo with semver release tags**: no package, and nothing specific to one agent in the seed itself.

- **Why not npm, like HQ Stats:** skills, team roles and policies are meant to be edited in place by the user's
  agents, which a package hides in `node_modules`. Code that runs unchanged (the site scripts, `check-hq`) can move
  into a package later if it proves worth it.
- **Why not a Claude plugin:** ties the seed to one agent. A plugin listing can point at the seed later.

### Layout (decided 2026-11-23)

- `AGENTS.md`: the one instruction file. It says where the team and skills are, so any agent that reads
  `AGENTS.md` can run the HQ.
- `team/<role>.md`: one file per role, including the human **maintainer** role (what only they decide, approve or
  do, and how agents reach them), and `team/README.md` for how the roles fit together (today's `team.md`).
- `skills/<name>/SKILL.md`: the open skill format. Frontmatter: `name`, `description`, a neutral `role:` naming the
  team member who runs it, and Claude Code's `agent:` (the same role) and `context: fork`, which other agents
  ignore (decided 2026-11-23). `check-hq` checks `agent:` matches `role:`.
- `processes/`: cadence entries say **when** and **who**, never how they're scheduled.
- `modules/`: see below.

### Agents (decided 2026-11-23)

No adapters in the seed. **Claude Code 2.1.277 or later** is required: it reads `AGENTS.md` itself, and the README
says so. Older versions aren't catered for (decided 2026-11-23). An instance that adds a `CLAUDE.md` of its own
should know Claude Code then follows `CLAUDE.md` rather than `AGENTS.md`.

**Tested 2026-11-23 on Claude Code 2.1.327** (headless, fresh repo; the 2.1.277 minimum wasn't tested):

- `AGENTS.md` is loaded as project instructions with no `CLAUDE.md`.
- Skills are discovered only in `.claude/skills/`, roles only in `.claude/agents/`. `skills/`, `.agents/skills/`
  and `team/` are ignored, even with `AGENTS.md` pointing at them: Claude then reads a skill as a file when told
  to, but `/skill-name`, automatic use by description and running a role as a subagent (with its own model, as
  the researcher does) are lost.
- Symlinks fix it: `.claude/skills -> ../skills` and one link per AI role, `.claude/agents/<role>.md ->
  ../../team/<role>.md` (per file, so `team/maintainer.md` and `team/README.md` don't become agent types). Both are
  then discovered. Symlinks survive git, so cloud routines see them too.
- Instance set-up therefore makes those links (`/hq-init`, recorded as `local` in `hq.lock`); the seed holds no
  `.claude/`. A check in `check-hq` can confirm each AI role has its link when `.claude/` exists.
- Testing note: neither `CLAUDE.md` nor `AGENTS.md` was loaded in a repo under the system temp directory; the same
  repo under the home directory loaded both. Test seeds outside temp directories.
Other agents that read `AGENTS.md` work the same way; one is called supported only once it has run an HQ end to end.

How processes get run is the instance's own choice and stays out of the seed's process files: Claude Code
routines, GitHub Actions cron, plain cron. The seed's scheduling docs list the options, with this note on GitHub
Actions cron:

> GitHub's scheduled workflows are best effort. Runs start late under load (often minutes, sometimes an hour or
> more, worst at the top of the hour), can be skipped altogether, run only from the default branch, and are
> disabled automatically in a public repo after 60 days with no activity in it. Schedule off the hour, make each
> process cover the time since its last successful run rather than a fixed window, and have anything that must
> happen daily notice a missed day.

### Mise (decided 2026-11-30)

Mise tasks are part of what HQ offers, as the GitHub workflows are, and mise is its recommended tool for installing tools
and running tasks.

- One file per task in `.mise/tasks/`, not `[tasks]` in `mise.toml`: `hq.lock` and the seed review can then follow each on its
  own, and an instance adds or changes one without touching the rest. `mise.toml` is the instance's: its tools and settings.
- Recommended, not required: a task is a thin wrapper of a script or npm command that runs without mise, and nothing in
  Actions depends on it. The exception is the `check-hq` commit hook, which an instance without mise points at the script.
- Modules bring their own (`python` and `node`: `refresh`, `clean`), through `admin/templates/`.

### Modules (decided 2026-11-23)

Two types of 'module'
 - common capabalities, such as GitHub Actions, Python, NodeJS
 - wide ranging platform capabilities, which includes processes, policies and default strategies - homeassistant and signalk

Platforms are defined in their own repos, with a directory structure matching hq.

The seed is a core plus **modules**, one per technology or platform: `python`, `node`, `github-actions`,
`homeassistant`, `signalk` to start (candidates found in the inventory: `docs`, `containers`; planned: `secrets`, from
[Environment Vaults](../done/vaults.md)). This supersedes
"platform packs" and the earlier "no language modules" in the HQ as a product design. Each module holds:

- its default policies (e.g. `python`: the Python stack and versions; `homeassistant`: platform alignment and
  the HA-tied Python versions);
- whatever it adds to processes and skills: whole skills and cadence entries (e.g. `homeassistant`'s
  architecture review against the quality scale), and sections for core skills (e.g. its forum sources for forum
  watch, its inherited dependencies for the Dependabot sweep, its advisories for security escalation);
- reference material (forums to watch, platform changes) and admin templates (e.g. `homeassistant`'s
  Dependabot config);
- a `module.toml`: description, version, and what makes it relevant (a `pyproject.toml` in a repo, a
  `platform` in `products.toml`), so an agent can choose.

**Set-up:** the owner picks the modules, or more likely their agent does from the org's repos, and `/hq-init`
builds them into the new HQ: policies and reference copied in, skills and cadence entries added, sections inserted
into core skills between `<!-- module:<name> -->` markers so a later update can replace a module's section
without touching local text. `hq.lock` records the seed version, the modules chosen and their versions.

**Policy front matter** says how each copied-in policy follows the seed, as `seed:`:

- `review` (the default): changes in the seed are proposed by the seed review and decided by the owner;
- `auto`: changes in the seed are taken as they come (still as a PR, never pushed straight to `main`);
- `diverged`: permanently the instance's own; the seed review skips it.

### Seed review (decided 2026-11-23)

A default **fortnightly** process in every HQ, replacing the `/hq-update` of the first plan. It compares the
instance with the latest seed release and recommends what to adopt:

- changes to the core and to the modules in use, per file a three-way comparison against `hq.lock` (base, new
  seed, local copy), following each policy's `seed:` setting;
- new modules, or modules not yet chosen that have become relevant (a repo that now has a `pyproject.toml`);
- local changes worth offering back, as a draft PR on `hq-seed`.

Likely fits arrive as **PRs** (one per module or theme); anything uncertain, contested or a judgement call as an
**issue** for the owner. Nothing is merged by the review.

### Where changes are made

Once `hq` consumes the seed, a change that belongs in every HQ is made in `hq-seed` first and reaches `hq` through
the seed review, the same path as everyone else's. Changes only Rhizomatics needs stay in `hq` as `local`, or as
`diverged` policies. Until then, `hq` stays the place work happens and the seed is extracted from it.

### Contents

| Part | From | Notes |
| --- | --- | --- |
| `AGENTS.md`, `team/` (with the maintainer role), `processes/`, `projects/README.md`, core `policies/` | `hq` | names roles, never the org; platform names out |
| Core skills (`skills/`) | `hq` (`.claude/skills`) | neutral frontmatter, module markers |
| `hq.toml` and `products.toml` skeleton, `check-hq`, site with HQ Stats | `hq` | the site's home page becomes a placeholder; its brand is the owner's `brand/`, or HQ's |
| Shared admin workflows (`admin/`, `reusable-*.yml`) | `hq` | callers point at the instance's own `hq`, not Rhizomatics' |
| Mise tasks: `.mise/tasks/`, one file each, and the shared ones `admin/` gives each repo | `hq` | [recommended, not required](#mise-decided-2026-11-30); `mise.toml` is a skeleton the instance owns |
| `modules/<name>/` | `hq` | policies, skills and sections, reference, templates; per-file sorting in the [inventory](../../reference/hq_seed_inventory.md) |
| Private skeleton: `private/` | `hq-private` | optional; omitted for an all-public HQ |

## Contents

Like other products, the HQ should have a roadmap, design principles and RFCs.

The design principles should fold in the original design as amended since initiation of HQ, some of which is recorded in lessons learned, and others in the HQ projects done

## Plan

### Phase 1: shape

- [x] @agent Inventory every file in `hq` and `hq-private`: core, module, instance-only or private skeleton, and what
      each needs before it can be seeded (2026-11-23, [HQ Seed inventory](../../reference/hq_seed_inventory.md))
- [x] @pair Decide the shape and update mechanism (2026-11-23: plain git repo, tags, `hq.lock`; no package, no agent specifics)
- [x] @pair Decide the questions the inventory raised (2026-11-23: `team/` and `skills/`, `AGENTS.md` only, scheduling
      out of the seed, modules with `seed:` policy settings and a fortnightly seed review)
- [x] @agent Check what Claude Code picks up from a neutral layout (2026-11-23, on 2.1.327: `AGENTS.md` yes;
      `skills/` and `team/` only through symlinks from `.claude/`; see [Agents](#agents-decided-2026-11-23))
- [x] @pair Skill frontmatter (2026-11-23: keep `agent:` and `context: fork` beside `role:`)
- [x] @pair Config schema for products and product lines, settled with the [Product Catalogue](../done/hq-product-catalog.md)
      (`hq.toml` / `products.toml`, hq 1.1.0; skeleton in [hq-seed#1](https://github.com/rhizomatics/hq-seed/pull/1))
      project: product line, issue area and platform as separate fields, `[families]` migrated
- [ ] @pair Formats: `hq.lock`, `module.toml`, the module markers in skills, the `seed:` policy setting; `check-hq` validates them
- [x] @human Create the public `<org>/hq-seed` repo (2026-11-25)

### Phase 2: build

- [ ] @pair Move `hq` to the neutral layout first (`team/`, `skills/`, the maintainer role, `AGENTS.md` without
      `.claude/` paths, `CLAUDE.md` kept only as hq's own Claude notes, importing `AGENTS.md`); `hq` runs unchanged
- [ ] @pair Split skills, policies and reference into core and modules (`python`, `node`, `github-actions`,
      `homeassistant`, `signalk`); done when core files name no platform (moved from HQ as a product, Phase 2)
- [ ] @pair Extract core and modules into `hq-seed`, with placeholders where Rhizomatics content was; `check-hq`
      passes on the bare seed and on a seed with every module
- [ ] @pair Move [`capabilities/`](../../capabilities/README.md) into the seed: written there to be generic, each folder a "common
      capability" module, its frontmatter becoming `module.toml` once that format is settled
- [ ] @pair Skills for tools, in every repo an HQ manages (maintainer, 2026-12-31): a module names the skill sources that go with it, as
  `homeassistant` would `ha-repl`'s, and `/hq-init` sets them up for the agents in use: OpenCode's `skills` list by web address, Claude Code's
  plugin marketplace. They're taken from `agent-plugins`, never copied into the seed
- [ ] @pair Private-repo skeleton, optional at seed time
- [ ] @pair `/hq-init`: picks modules from the org's repos (owner confirms), builds them in, drafts `hq.toml` and `products.toml`,
      writes `hq.lock`
- [ ] @pair Brand set-up at seed time: `brand/` is empty in the seed, and an agent skill (its own, or a step of `/hq-init`) helps the
      owner fill it to [branding](../../policies/branding.md) (`site/scripts/build-brand.mjs` makes the images), or leaves it to default to HQ's
- [ ] @pair `secrets` module: the generic parts of [Environment Vaults](../done/vaults.md) (`policies/secrets.md`, how agents load
      a secret, the break-glass lease tasks, the pinned fnox install). Its `module.toml` says when it applies (a repo with
      `.env.example`, or an HQ with production diagnostics). Needs the module formats (Phase 1)
- [ ] @pair Seed review: fortnightly process and skill, in the core; PRs for likely fits, issues for the rest,
      draft PRs upstream
- [ ] @pair Scheduling docs: the options per agent and runner, with the GitHub Actions cron note
- [ ] @pair Release process for the seed: semver tags, changelog with upgrade notes per module

### Phase 3: dogfood and first users

- [ ] @pair Rhizomatics `hq` records `hq.lock` against the first seed release; first seed review run on it
- [ ] @agent Seed a throwaway org end to end from the README; fix whatever needed hand edits
- [ ] @pair Once `hq` is a seeded instance: HQ improvement projects in `hq` (open ones, and the design choices in
      done ones such as [HQ Improvements](../done/hq-improvements.md)) become `hq-seed`'s roadmap items and RFCs
      (moved from HQ Improvements, 2026-11-26)
- [ ] @human Offer it to one HQ Stats user; they seed an HQ and take one update

## Success test

Rhizomatics `hq` and at least one outside HQ both take a seed release through the seed review without hand edits
beyond the judgement calls it raises, within 3 months of the first release.

## Decisions

Decided:

- 2026-11-23 — Started by the maintainer as its own project, `hq-seed`: the seed for anyone wanting their own HQ,
  and the ongoing improved seed they choose to update from. Takes over Phase 3 of HQ as a product (product repo,
  seed skill, instance alignment review, throwaway seed) and the core/pack split from its Phase 2.

- 2026-11-23 — Shape: a plain git repo with release tags, no package, and no agent specifics in the seed. Why:
  users' agents edit the files in place, and the seed must work for any agent. Agent-specific files (Claude's
  `.claude/`, `CLAUDE.md`, routines) are not seed content.

- 2026-11-23 — The inventory's questions, by the maintainer:
  1. Layout: `team/` (not "personas"), including the human maintainer's role, and `skills/` at the root.
  2. Agents: `AGENTS.md` only, noting Claude Code 2.1.277 or later is needed. Older versions aren't catered
     for: no `CLAUDE.md` pointer, not even as a documented workaround.
  3. Scheduling: when and who in the process files, how in the instance's own set-up; the docs carry a note on
     GitHub Actions cron reliability.
  4. Modules (`python`, `node`, `signalk`, `github-actions`, `homeassistant`, ...), each with default policies and
     whatever it adds to processes and skills, chosen at set-up (usually by the owner's agent) and built in. A
     default fortnightly seed review recommends changes and new modules: PRs when likely to fit, issues when
     uncertain. Each copied-in policy's front matter says `diverged`, `auto` or (default) `review`.

- 2026-11-23 — Skill frontmatter: skills keep Claude Code's `agent: <role>` and `context: fork` beside the neutral
  `role:`. Why: Claude Code runs a skill as its role, with the role's model, only through those keys; other agents
  ignore keys they don't know. The cheapest option, and no local edits for seed updates to merge around.

- 2026-12-30 — `[capabilities]` in `hq.toml` is now `[assignments]`: who does each recurring job. A capability is what the
  provider belongs to: a tool, an environment or a package of skills, HQ itself included ([Capabilities](../../capabilities/README.md#assignments)).
  Done before the seed's first release, so no other HQ has to migrate.

Open:

_None._

## Log

- 2026-11-23 — Created. HQ Stats has known outside users, so HQ as a product moves on to the seed. Plan drawn
  from HQ as a product's Phases 2 and 3; first task is the file inventory.
- 2026-11-23 — Shape decided by the maintainer: plain git repo, no package, no agent specifics. Inventory done
  ([HQ Seed inventory](../../reference/hq_seed_inventory.md)). Org names are cheap to template; platform names are the
  bulk of the core edits (about 20 files, plus four skills to split into a core frame and per-pack sections).
  Agent specifics go deeper than expected: the `.claude/` layout is wired into `check-hq`, `AGENTS.md` and the
  process docs, every skill has Claude Code frontmatter, and scheduling is written as Claude routines. That needs
  four decisions before extraction starts (Open, above).
- 2026-11-23 — The maintainer settled the four questions (Decisions). Design rewritten around them: `team/` with
  a maintainer role, `skills/`, `AGENTS.md` only, scheduling out of the seed with a GitHub cron note, modules in
  place of packs, `seed:` on policies, and a fortnightly seed review in place of `/hq-update`. Next: check what
  Claude Code 2.1.277 finds in the neutral layout, then the formats.
- 2026-11-23 — Tested Claude Code 2.1.327 on a neutral-layout repo: `AGENTS.md` loads; skills and roles are found
  only under `.claude/`, and symlinks from there to `skills/` and `team/` work. Instances get the links at set-up.
  One question opened: whether skills keep `agent:`/`context: fork` beside `role:`.
- 2026-11-23 — Skill frontmatter decided: option (a), `agent:` and `context: fork` kept beside `role:`. Phase 1 is
  left with the formats (`hq.lock`, `module.toml`, module markers, `seed:`) and the repo itself.
- 2026-11-23 — Linked to the new [Product Catalogue](../done/hq-product-catalog.md) project: the seed's `repos.toml`
  schema needs its definitions of product and product line, so that's a Phase 1 task here, ahead of the first release.
- 2026-11-25 — `hq-seed` repo created. Config schema settled by the Product Catalogue (hq 1.1.0: `hq.toml`,
  `products.toml`, `community.toml` in place of `repos.toml`); `module.toml` relevance now reads `platform` from
  `products.toml`. First content, the config skeleton, in hq-seed#1.
- 2026-11-26: took over HQ Improvements' last item (its projects becoming the seed's roadmap and RFCs), as a Phase 3 task.
- 2026-11-30: maintainer: a new HQ has an empty `brand/` and an agent skill to fill it with the owner's brand, or defaults to HQ's, so
  there's always a brand. Added as a Phase 2 task.
- 2026-11-30: maintainer: mise tasks are part of the HQ offering, like the workflows, with mise as a recommended tool, so `hq`'s tasks
  moved from `mise.toml` to `.mise/tasks/`, one file each.
- 2026-12-04 — project-refinement: took over the `secrets` module task from Environment Vaults, now done
  ([hq-private#176](https://github.com/rhizomatics/hq-private/issues/176)).
- 2026-12-30 — maintainer: a directory of capabilities, each with all an agent needs for first-time set-up, ongoing use and
  cleaning up when it's no longer used, to live in the seed eventually. Started in `hq` as `capabilities/`, with the development host, code-server and OpenChamber.
- 2026-12-30 — `[assignments]` in place of `[capabilities]` in `hq` and the seed's skeleton; HQ added as a capability of its own.
- 2026-12-31 — maintainer: people who seed an HQ should have the tools' skills too, `ha-repl` first. `agent-plugins` now holds copies that OpenCode and
  OpenChamber can use as well as Claude Code (agent-plugins#15); how the seed sets them up is a task above.
