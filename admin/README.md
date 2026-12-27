# Repo admin workflows

Shared GitHub admin automation for the org's repos. Moved here from the `.github` repo, which now holds only the main website and the org-wide profile and SECURITY.md.

| Caller (in each repo) | Reusable workflow (in `.github/workflows/`) | What it does |
|---|---|---|
| `admin-auto-assign-issues.yml` | `reusable-auto-assign-issues.yml` | Assigns new/reopened issues to the maintainer, with no access to pull requests |
| `admin-auto-assign-prs.yml` | `reusable-auto-assign-prs.yml` | Assigns new/reopened PRs (including fork PRs, not bots') to the maintainer; `pull_request_target` |
| `admin-labels.yml` | `reusable-labels.yml` | Weekly sync of [`labels.yml`](labels.yml) into the repo; repo-only labels are kept |
| `admin-dependency-review.yml` | `reusable-dependency-review.yml` | Flags known-vulnerable dependencies on PRs, commenting only when it fails |
| `admin-dependabot-automerge.yml` | `reusable-dependabot-automerge.yml` | Squash-merges Dependabot PRs touching only trusted deps (`TRUSTED` regex) once every other check passes |
| `admin-zizmor.yml` | `reusable-zizmor.yml` | Audits the repo's Actions workflows with [zizmor](https://docs.zizmor.sh) on push, PRs and weekly; findings go to code scanning (public repos) for `/security-escalation` |
| `admin-actionlint.yml` | none: a whole workflow | Lints the repo's workflows with [arbitre](https://arbitre.jdx.dev) (the maintained fork of actionlint) and shellcheck, from arbitre's image pinned by digest and called with `docker run` (`uses: docker://` is refused while GitHub is set to require actions pinned to a full commit SHA); a new version reaches repos with the next `sync-admin.sh`, no release needed |

The two auto-assign callers are separate files because the org's Actions policies match on the workflow file, so
each has a policy of its own: anyone may trigger `admin-auto-assign-issues.yml`, whose token has no access to pull
requests; `admin-auto-assign-prs.yml` runs on `pull_request_target`, which GitHub blocks in public repos unless a
policy allows it, limited to the actors that policy names.

Alongside the callers, `sync-admin.sh` keeps four more files in step
([policies/release_workflows.md](../policies/release_workflows.md) says how they're used):

| File (in each repo) | Template | Copied to |
|---|---|---|
| `.github/zizmor.yml` | `templates/zizmor.yml` | every repo; turns off zizmor's style-only `self-repository` audit |
| `.github/workflows/github-release.yml` | `templates/workflows-optional/` | repos that already have it; the release workflow calls it to publish the GitHub release with its notes and files |
| `.github/workflows/scorecard.yml` | `templates/workflows-optional/` | repos that already have it (Scorecard can't publish results from a reusable workflow) |
| `.github/workflows/ha-beta.yml` | `templates/workflows-optional/` | Home Assistant components that already have it; calls `reusable-ha-beta.yml` daily to test against the newest Home Assistant, beta included, ahead of `uv.lock` ([policies/hass-alignment.md](../policies/hass-alignment.md)) |

A new repo copies the optional workflows in once by hand; from then on `sync-admin.sh` updates them.

## Shared docs site files

Every repo with a `properdocs.yml` gets the files under `templates/properdocs/`, at the same paths: the hooks and
stylesheet for the child pills and external link icons that
[policies/docs.md](../policies/docs.md) asks of every docs site, a hook that keeps the link checker out of
`properdocs serve`, one that includes README.md and CHANGELOG.md with their links made right for the site, and its product line's policies page from
[`lines/`](../lines/) as `docs/developer/policies.md`. Change them here, never in a product repo.
The policies page shows in the Developer section as soon as it's there, but copying the hooks in doesn't switch
them on: each site adds them to its `properdocs.yml`
([policies/docs_toolchain.md](../policies/docs_toolchain.md) says how) as its docs are next edited.

Each repo lints, formats and type-checks them with its own settings, so they're written to pass every repo's checks
unchanged: no `properdocs` imports (type checkers in some repos can't see it; small Protocols stand in), formatted at
the org's 120 columns, docstrings on the hook functions. Before syncing a change, run
`prek run --files docs_hooks/*.py` in anpr2mqtt and supernotify, the strictest, and check the files come out unchanged.

Callers pin the reusable workflows to a release tag's commit SHA (`@<sha> # 1.0.0`), so a
change to a reusable workflow reaches a repo only when its pin moves. To release one, tag this
repo (immutable release), update the pins in `admin/templates/workflows/`, and run `sync-admin.sh`;
Dependabot also proposes the bump in each repo. `labels.yml` is still read from `main` at run
time, so label changes take effect everywhere on the next run.

## Adding or updating repos

Send what `sync-admin` changes out three repos at a time
([The same change in many repos](../policies/development.md#the-same-change-in-many-repos)).

```sh
mise run sync-admin -- --check   # list the org's repos under $HQ_WORKSPACE (default ~/Projects) that are out of date
mise run sync-admin              # copy callers in, remove the per-repo workflows they replace
```

Then commit in each repo. The task wraps `admin/sync-admin.sh`, which also runs without mise
(`admin/sync-admin.sh [--check] [root]`). `mise run checkout` clones any repo that's missing, and
`mise run repo-health` includes the `--check`.

A repo that shouldn't get a template lists its file name in `.github/admin-skip`, one per line (`#`
comments allowed); `sync-admin.sh` then leaves it out and removes it if present. Example: hq-private
skips `admin-dependency-review.yml` (a private repo without GitHub Advanced Security can't run it)
and `admin-dependabot-automerge.yml` (no Dependabot there).

## Shared agent instructions

Every product repo's `AGENTS.md` opens with its product line's block from [`lines/`](../lines/) (`lines/<line>/agents.md`,
written by `mise run line-pages`), between `<!-- hq:begin -->` and `<!-- hq:end -->`. `sync-admin.sh` replaces what's
between the markers, puts the block at the top of an `AGENTS.md` without them, and creates `AGENTS.md` where there's
none; it leaves the rest of the file alone. Inside the block go the standard commands of the repo's stack
(`lines/commands/python.md` or `node.md`, from [policies/development.md](../policies/development.md)), chosen by its
lock file like the shared tasks below. An `AGENTS.md` that's a link is reported, not changed: make it a file
first. `hq`, `hq-private` and `hq-seed` keep their own. What belongs below the block is in
[policies/agent_instructions.md](../policies/agent_instructions.md).

## Shared mise tasks

`sync-admin.sh` copies [mise file tasks](https://mise.jdx.dev/tasks/file-tasks.html) into each
repo's `.mise/tasks/`, replacing the old `refresh-deps.sh` (which it removes):

| Repos | Task | What it does |
|---|---|---|
| Python (`uv.lock`) | `mise run refresh` | Upgrades mise tools, pulls bot PRs, re-locks and syncs with `uv`, runs `prek autoupdate --cooldown-days 7` |
| Python (`uv.lock`) | `mise run clean` | Removes build, test and lint caches and recreates an empty `.venv` |
| Node (`package-lock.json`) | `mise run refresh` | Pulls bot PRs, runs `prek autoupdate --cooldown-days 7`, upgrades mise tools, runs `npm update` |
| Home Assistant components (`custom_components/*/manifest.json`) | `mise run coverage-modules` | Checks each integration module's coverage against the Quality Scale's 95% after the tests; CI runs it on the locked Home Assistant |
| Any with `package-lock.json`, Python ones too | `.npmrc` (not a task) | `min-release-age=7`, so `npm install`/`npm update` skip versions under 7 days old; `@rhizomatics/*` is exempt |

The Python `refresh` hides the user-level `~/.config/uv/uv.toml` from `uv` (`XDG_CONFIG_HOME=/dev/null`)
so personal settings never reach a committed `uv.lock`, while the project's own `[tool.uv]` still applies.

A file task shadows a `mise.toml` task of the same name, so a repo that needs its own version
(supernotify's `clean` also tears down its Docker preview) defines it in `mise.toml`, and
`sync-admin.sh` then leaves the shared one out.

## Standards

The rules these templates implement (cooldowns, the Dependabot shape, dependency floors, `prek`
over `pre-commit`) are kept in
[`policies/project_standards.md`](../policies/project_standards.md)
in `hq`. This file only covers how the shared files work.

`dependabot.yml` can't be shared, so each repo keeps its own (the Home Assistant starting point is
`templates/hass-github/dependabot.yml`). When you change one, keep its `astral` group in step with
`TRUSTED` in `reusable-dependabot-automerge.yml`.
