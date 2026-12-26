---
group: general
summary: "How a change to a product is made and checked: recorded decisions first, tests, a running instance, the standard commands."
---

# Development

Scope: every product repo, for anyone changing one, person or agent. The product line's alignment policy adds its own
points ([Home Assistant](./hass-alignment.md#development), [SignalK](./signalk-alignment.md#development)), and a repo's
`AGENTS.md` adds what is particular to that repo ([Agent instructions](./agent_instructions.md)).

## Before changing what a product does

Read the decisions already made for that area, and use the names the product's docs use: [Design](./design.md#decisions)
says where they're written down. A change that settles something new about the product records it there, in the same
pull request.

## Tests

- A bug fix comes with a regression test that fails without the fix and passes with it. A test that passes either way
  proves nothing about the bug.
- A new feature comes with tests of its own.
- Tests run without hardware, a running platform, an MQTT broker or the network: those are mocked, or replaced by
  fixtures. Code that only connects the product to hardware or a live server is left out of the coverage measure,
  rather than mocked, and checked on a running instance instead.
- Each repo sets its coverage floor in its test configuration (`--cov-fail-under` or `fail_under` for pytest, the
  `--test-coverage-*` thresholds for `node --test`), so the test run fails below it. The number lives there only, not in
  docs or `AGENTS.md`, where it would drift. It's raised as coverage grows, and never lowered to get a change through.
  Where the platform sets a level, the floor is that level: for Home Assistant components, the Quality Scale's
  ([Home Assistant Alignment](./hass-alignment.md#development)).

## Checking against a running instance

Check how a product really behaves on a running instance rather than guessing from its source, wherever its line has
the tooling for it ([Home Assistant](./hass-alignment.md#development), [SignalK](./signalk-alignment.md#development)).

- Use a development instance: the repo's preview environment or devcontainer where it has one.
- Use any other instance only when the person you're working for asks, and read-only unless they say otherwise.
- How the maintainer's agents reach production is private, and never goes in a product repo ([Secrets](./secrets.md)).

## Standard commands

Repos of one stack use the same commands for the same job, from the standard tools in
[Project Standards](./project_standards.md). HQ's block in each repo's `AGENTS.md` lists its stack's, from these
tables, so a contributor working in a fork has them without reaching HQ; the rest of the file lists only the ones
that differ. `mise install` sets up the tools first, everywhere.

### Python, with uv

| Job | Command |
|---|---|
| Install, as CI does | `uv sync --all-extras --dev` |
| Run the tests | `uv run pytest` |
| Lint and fix | `uv run ruff check --fix` |
| Format | `uv run ruff format` |
| Type check | `uv run mypy <package>`, `uv run ty check` |
| Spell check | `uv run codespell` |
| Every pre-commit hook on staged files | `prek run` |
| Build the docs without a server | `uv run --group docs properdocs build` |
| Check each integration module's coverage, after the tests (Home Assistant components) | `mise run coverage-modules` |
| Refresh dependencies and tools | `mise run refresh` |

### Node, with npm

| Job | Command |
|---|---|
| Install, as CI does | `npm ci` |
| Run the tests | `npm test` |
| Tests with the coverage floor | `npm run test:coverage`, or `npm run coverage` in the TypeScript plugins |
| Build (TypeScript plugins only) | `npm run build` |
| Lint | `npm run lint` |
| Format, or check it | `npm run fmt`, `npm run fmt:check` |
| Every pre-commit hook on staged files | `prek run` |
| Refresh dependencies and tools | `mise run refresh` |
