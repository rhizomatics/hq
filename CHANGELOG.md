---
title: What's New
---

# Unreleased

## Handoffs to a machine

- A `handoff` issue can name a machine (`@<machine>`), so sessions on different machines work together without a person carrying
  messages. Optionally, a timer there starts Claude for new ones, limited to commands its own config allows.

## Capabilities and assignments

- New [`capabilities/`](capabilities/README.md): tools, environments and packages of skills an HQ can use, each with guides to
  set it up, use it and remove it. Starts with HQ itself, Incus, mise with the fnox vault, step-ca, a development host, code-server and
  OpenChamber. The site has a page for each, linked from the home page.
- `[capabilities]` in `hq.toml` is now `[assignments]`: which skill or service does each recurring job. **To upgrade**, rename the
  tables; a third-party `skill` or `gh-aw` provider also names its `capability`. `check-hq` says if the old name is left.

## Policies

- [Documentation](policies/docs.md#links): every link and image in README.md is an absolute URL, as app stores and package
  registries show it too. It used to be `docs/...`.
- [Documentation](policies/docs.md#readmemd): on a product with a full site, README.md is a short advertisement with one captivating
  screenshot, and the site's home page has its own content. The first heading is an optional second strap line, no longer a repeat of the title's.
- [Development](policies/development.md#the-same-change-in-many-repos): the same change to many repos goes out three repos at a
  time, so it doesn't fill the org's 20 job slots.
- [Release Workflows](policies/release_workflows.md): CI tests every supported version, and is the only place tests run. The
  workflows that publish docs and badges call it, rather than testing again.

# 1.4.0

## Shared agent instructions

- `sync-admin.sh` puts HQ's block at the top of every product repo's `AGENTS.md` (`lines/<line>/agents.md`), creating
  the file where there's none ([Agent instructions](policies/agent_instructions.md)). The rules agents in product
  repos used to be told locally are HQ policies now: [Development](policies/development.md), and a Development
  section in each line's alignment policy.
- HQ's block also lists the standard commands of the repo's stack, so a contributor working in a fork has them.
- New shared task for Home Assistant components, `mise run coverage-modules`: the Quality Scale's per-module
  `test-coverage` check, which pytest's `--cov-fail-under` can't make.

## Shared admin workflows

- New `admin-actionlint.yml`, copied to every repo: lints its workflows with arbitre, the maintained fork
  of actionlint, and shellcheck, from arbitre's own image pinned by digest. A whole workflow, so it needs no release
  to reach a repo. The local hook is each repo's own: [Project Standards](policies/project_standards.md) has the one to use, and `sync-admin.sh --check`
  lists the repos still to change, replacing `actionlint` and the deprecated `actionlint-py` wrapper among them (#67).
- `reusable-labels.yml` uses ghaction-github-labeler 7.0.0, and `reusable-ha-beta.yml` setup-uv 10.4.2.
- `sync-admin.sh` also finds repos checked out as git worktrees.

## Shared docs site files

- `docs_hooks/child_pills.py`: the `{{ child_pills }}` marker never reaches `llms-full.txt`, so a site needs no
  preprocessing of its own to drop it. The marker must now be on a line of its own. Reaches each repo with the next
  `sync-admin.sh`.
- `mise run repo-health` lists the sites that don't use the shared docs elements as problems, not notes.

## Policies

- [Design](policies/design.md): each kind of product decision has one home in the product's docs, turned-down ideas included, and
  pull requests that change what users see are reviewed against them.
- New [Translations](policies/translations.md): where an app's translations live, keeping languages in step, and spell
  checking without flagging other languages.
- [Project Standards](policies/project_standards.md): Python repos take their lint and type tools from `mise.lock` and
  `uv.lock`, so hooks, CI and the local shell run the same version of each.
- [Home Assistant Alignment](policies/hass-alignment.md) and [SignalK Alignment](policies/signalk-alignment.md) hold the
  platform rating and app store rules, which were in the review skills.

## HQ

- New `/product-review`: whether a pull request fits the product's recorded decisions and scope, and what it changes for
  existing users. Runs daily on pull requests from outside the org; it drafts, and never posts.
- Handoffs between personas no longer wait for a monthly run: `scripts/handoffs.py` lists the open ones, each persona starts
  with its own, and the daily `/decision-check` sweeps any 2 days old or more.
- Reports are public, in `reports/`, unless they hold private data themselves. **If you run your own HQ**, move yours
  from the private repo.
- New weekly resource report (`resources.yml`, `scripts/resource_report.py`): what the org uses of GitHub's limits, by how long
  Actions jobs queue, minutes, caches and charges, with an hq issue when one is close. The limits are `[resources]` in
  `hq.toml`, and the monthly `/github-review` reads the trends. The collector, `collect_resources.py`, is in the private repo, as
  the figures include private repos.
- A weekly workflow deletes branches that are already merged (`branches.yml`).
- Agents assign pull requests to the maintainer instead of requesting a review, which GitHub refuses from a pull
  request's own author.
- New project status, `hold/`: started, then paused by choice.
- HQ Stats 0.9.0: the site reads Actions state and releases from its snapshots instead of its own scripts, and the GitHub
  and policy reviews read repo settings from them. Community projects can be ones that support yours and are supported
  by it, or ones you recommend.

# 1.3.0

## Shared admin workflows

- New `reusable-ha-beta.yml`, called by the optional `ha-beta.yml` template: daily, tests a Home Assistant
  component against the newest Home Assistant on PyPI, beta included, whenever it's newer than `uv.lock`'s. Kept out
  of CI, so a beta that breaks never fails a build or a release. A failure on `main` opens one `ha-beta` issue in the
  repo (unassigned), later failures comment on it, and the next green run closes it
  ([Platform betas](policies/hass-alignment.md#platform-betas)).
- New shared label `ha-beta`.
- `reusable-auto-assign.yml` is removed, as 1.2.0 said it would be: every repo calls
  `reusable-auto-assign-issues.yml` and `reusable-auto-assign-prs.yml` now.

## Shared docs site files

- `docs_hooks/translation_fallback.py`: a docstring in the imperative mood, for repos whose ruff checks it (D401,
  anpr2mqtt). Reaches each repo with the next `sync-admin.sh`.

# 1.2.0

## Shared admin workflows

- Auto assign is split in two, `reusable-auto-assign-issues.yml` and `reusable-auto-assign-prs.yml`, so each caller
  can have an Actions policy of its own: the issues one, which anyone can trigger, gets a token without pull request
  access; the pull request one keeps `pull_request_target` for limited actors. The callers move to them with the
  next `sync-admin.sh`. `reusable-auto-assign.yml` is deprecated, and goes in the release after.

# 1.1.1

## Shared admin workflows

- `admin-zizmor.yml` runs on a push to `main` only when workflows or `.github/zizmor.yml` change (still on every
  pull request and weekly): zizmor audits workflows only, and its online checks use the repo's API allowance.
- The reusable workflows are named "… (shared)", so a repo's Actions list tells them apart from its own callers
  of the same name. Check names are unchanged.
- Auto assign uses one REST call, retried up to four times, instead of gh issue edit/gh pr edit, whose GraphQL calls sometimes failed and left PRs unassigned. 
- Public repos need an Actions policy that allows pull_request_target for admin-auto-assign.yml (GitHub blocks it by default from 2026-12-02).

## HQ

- One Collect workflow runs every script that reads APIs, intraday or daily, by when each last succeeded; it replaces
  Collect stats and the site's own scheduled builds. The site build only reads files, and deploys only if
  something it publishes has changed.
- New `auditor` persona and monthly `/process-audit`: policies, processes, skills, workflows and Claude routines line up,
  and rules move out of skills into policies and processes (new Skills policy). Takes the skill and routine
  checks from `/policy-review`. `check-hq` now checks workflows against processes both ways.
- The release digest lists new releases from a file Collect commits, so it needs no GitHub token.
- The Deployments page's data reads each repo's recent runs in one or a few calls rather than one per workflow:
  about half the API calls, same result.
- Policies: one per distribution in `policies/distributions/`, split from Release workflows, listed under Distribution
  on the site. `check-hq` checks each is named for an entry in `[distributions]`, which can have a `group`.
- Products: a catalogue at `/products/` and a page per product. Projects: `ongoing`, `blocked` and `ready`
  statuses, dates per status, done and shelved folded away. Community projects can be recommended rather than
  built on.

# 1.1.0

## Products, product lines and artefacts

- `repos.toml` is replaced by three files: `hq.toml` (the org, product lines, platforms, distributions, labels,
  `security_watch`, capabilities), `products.toml` (one table per product: its line, repos, platform,
  significance, lifecycle and artefacts) and `community.toml`. Written with `hq-stats migrate`, then laid out as
  designed in the Product Catalogue project.
- Product lines replace families, and their slugs are the hq issue areas: `homeassistant`, `signalk`,
  `picoware`, `mqtt`, `hq` and `org`. `signalk-cli` and `boat-tech-directory` move under SignalK; `hq-stats`
  gets the HQ line; `.github` is the `homepage` product; `hq` and `hq-private` are one product.
- `upstream` becomes `platform`, set on the line and overridden per product (Picoware's `linux` and `esp32`).
- The site reads the registry through hq-stats 0.3's `loadConfig`, one model shared with the Usage pages, and
  groups the Deployments, Security, Support and Design pages by product line (`hq-stats` now appears on them).
- `mise run check-hq` also checks that every artefact's distribution and every platform is declared in
  `hq.toml`, and that community projects extend a product.
- Skills, personas, policies and the hq-private collectors (`collect_github.py`, `sync_sandbox.py`, whose
  profiles now map by platform) read the new files.

# 1.0.1

## Shared admin workflows

- New `reusable-zizmor.yml` and its caller template `admin-zizmor.yml`: [zizmor](https://docs.zizmor.sh/) audits
  each repo's GitHub Actions workflows and uploads its findings to code scanning (public repos).
- `reusable-dependency-review.yml` and `reusable-labels.yml` pin their actions by commit SHA, and the labels
  checkout no longer keeps its token.
- Caller templates grant no permissions by default; each job asks for only what it needs.
- `admin-auto-assign.yml` calls the reusable workflow in `hq` rather than `.github`.

## HQ

- Usage stats are collected by the new [`@rhizomatics/hq-stats`](https://github.com/rhizomatics/hq-stats) package
  and kept in `hq/data/stats/`. The site's Usage pages come from the same package.
- Page views include GitHub repo views, in the totals and per repo.
- Releases page: several releases of one product on the same day show as one entry.
- OpenSSF Scorecard runs on `hq`; scores feed the security and alignment reviews but stay internal.
- `[capabilities]` in `repos.toml` records who provides each recurring capability (HQ skill, gh-aw workflow,
  scanner or service), checked by `mise run check-hq`.
- `/security-escalation` merges and ranks findings across scanners before escalating.
- `reference/dotfiles.md` describes how machine config is kept with mise dotfiles: host roles, what is tracked,
  and one-way sync on production hosts, with one primary host where config is mastered.

# 1.0.0

Working package
