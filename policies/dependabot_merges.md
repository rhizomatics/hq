---
group: general
summary: Which Dependabot PRs an agent merges or closes without review, and which wait for the maintainer.
---

# Dependabot merges

Scope: Dependabot PRs in every repo in `products.toml`. How Dependabot is set up is in
[Project Standards](./project_standards.md#dependabot).

The maintainer has given `/dependabot-sweep` standing approval to merge and close the Dependabot PRs described below.
Anything outside these rules is left open for the weekly PR report. The shared auto-merge workflow
([admin/](../admin/README.md)) merges only its own `TRUSTED` list.

## Classes of dependency

**Trusted** (merge):
- GitHub-owned actions: `actions/*`.
- Home Assistant validation actions: `home-assistant/actions/hassfest`, `hacs/action`.
- SignalK CI workflow: `SignalK/signalk-server/.github/workflows/plugin-ci.yml`
- Shared admin workflows from `<org>/hq` (`uses: <org>/hq/.github/workflows/reusable-...`); before
  2026-11-15 they came from `<org>/.github`, so bumps of either are trusted.
- Astral: `uv`, `uv_build`, `ruff`, `ty` and `astral-sh/*` actions.
- oxc: `oxlint`, `oxfmt`, `oxlint-tsgolint`.

**Inherited** (close without merging), only in repos whose product's platform in `products.toml` (usually from its line) is that platform:
- `homeassistant`: `homeassistant`, `pytest-homeassistant`, `pytest-homeassistant-custom-component`, and any package Home
  Assistant or the test harness pins: `homeassistant/package_constraints.txt` and `pyproject.toml`
  `dependencies` in `home-assistant/core` at the latest release, and `requirements_test.txt` in
  `MatthewFlamm/pytest-homeassistant-custom-component`. Examples:
  `zeroconf`, `aiohttp`, `pytest`.
- `signalk`: `signalk-server`, `@signalk/*`, and anything in the plugin's `peerDependencies`.

**Raises a support floor** (close without merging, whatever the dependency): the PR raises
`requires-python`, a `homeassistant` minimum (in `pyproject.toml`, `hacs.json` or `manifest.json`),
or, in a package published to PyPI or npm, the lower bound of a runtime dependency. Floors are set
deliberately (see [Dependency floors](./project_standards.md#dependency-floors)).

**Other**: everything else. If any dependency in a PR is Other, or a PR mixes trusted and
inherited, leave it open for `/pr-report`.

## Merging

**Merge** a PR when every dependency in it is trusted and:
- it changes only dependency files (`.github/workflows/*`, `pyproject.toml`, `uv.lock`,
  `package.json`, `package-lock.json`, `.pre-commit-config.yaml`, `requirements*.txt`);
- every check run and status on the head commit has completed as success, skipped or neutral,
  and there is at least one (still pending → left for the next day);
- no dependency in it is a major version bump (`1.x` → `2.x`, `v4` → `v5`, or for `0.x`
  versions a minor bump such as `0.16` → `0.17`, which semver treats as breaking).

**Never merge major version bumps**, trusted or not. They can break things CI doesn't exercise
(workflows that only run on release or tag), and in a published library raising a dependency's
lower bound to a new major (e.g. `polars` 1 → 2) breaks people who import it. Majors are left
open, and the maintainer decides on each dependency in an hq issue.

A PR that is behind or conflicting is rebased (`@dependabot rebase`) and left for the next day. Never use admin bypass.

## Closing

Close a PR whose dependencies are all inherited, or that raises a support floor, with a comment saying why. An inherited
dependency is then added to `ignore` in the repo's `.github/dependabot.yml`, by PR, so Dependabot stops raising it.
