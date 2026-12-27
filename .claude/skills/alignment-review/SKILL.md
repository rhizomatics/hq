---
name: alignment-review
description: Monthly cross-repo alignment review — find improvements or fixes made in one of the org's repos that should be applied to others (pyproject rules, pre-commit, docs plugins, tooling config, templates; CI workflows are covered by /github-review), and check each product's platform rating (HA quality scale, SignalK registry score) against policy.
context: fork
agent: architect
---

# Monthly alignment review

## 1. What changed this month

For each repo in `products.toml`, list commits on the default branch in the last ~35 days that touched
shared-convention files, e.g.:
`gh api "repos/<org>/<repo>/commits?since=<date>&per_page=100"` then inspect the diffs of
commits touching: `pyproject.toml`, `.pre-commit-config.yaml`, `mise.toml`, `properdocs.yml`,
`zensical.toml`, `docs_hooks/`, `docgen/`, `.github/ISSUE_TEMPLATE`,
`package.json` scripts, `tsconfig.json`, `.oxlintrc.json`, `.oxfmtrc.json`,
`SECURITY.md`, `CLAUDE.md`/`AGENTS.md`, `.mise/tasks/`.

Shallow-clone into the scratchpad when diffing many files is easier than the API.

Also take each open item in `projects/ongoing/hass_platform_changes.md` (kept by the platform review) as a change
to spread to the Home Assistant repos that haven't made it yet.

## 2. Snapshot the current state per platform

The baseline every repo should meet is `policies/project_standards.md` plus the policies in
`policies/` (within each policy's scope, allowing its listed exceptions); report each repo's gaps
against them, as well as differences between repos.

Include OpenSSF Scorecard: list public repos with no `.github/workflows/scorecard.yml` (a gap, as for any
baseline file), and for the rest the lowest checks from
`https://api.securityscorecards.dev/projects/github.com/<org>/<repo>` (WebFetch; if the host is blocked, say so in one line). Recommend only fixes
that are cheap and one pattern across repos (pinning actions, workflow `permissions:`), not score-chasing, and
skip the checks `policies/project_standards.md` lists as accepted. Name the fixes, not the scores: the report is public.

Read the inline zizmor ignores (`# zizmor: ignore[...] <reason>`) in the repos' workflows, and challenge a reason that
doesn't hold (the daily security run takes them as given).

Within each platform (a product's `platform`, usually its line's), compare the current versions of those files side by side: ruff/mypy/pytest
config, Python version, hook versions, docs plugins and theme, lint/format tooling. Note who is ahead and who is behind.

Check the Python repos against [Python Versions](../../../policies/python_versions.md), not only against each other
(its rules; don't restate them here), with its Home Assistant scope and exceptions:

- PyPI packages: `requires-python` and the classifiers in `pyproject.toml` span 2 or 3 versions, the ones the policy
  names for today's date.
- Docker images: the `python` base image in each `Dockerfile` is on the newest version whose `x.y.1` is out, and on
  its latest point release.
- CI: the `ci` workflow's Python matrix tests every version in the package's range, each at its latest point release.

## 2a. Platform ratings

How each product rates on its platform's own measure, against [Quality Scale rating](../../../policies/hass-alignment.md#quality-scale-rating)
and [Registry score](../../../policies/signalk-alignment.md#registry-score): policy met, not slipped, platform rules
kept up with, cheap moves up. Read the rules there; don't restate them here.

Data: `health` on each product in the latest `hq/data/stats/` snapshot (collected daily by hq-stats:
`homeassistant` has `declared`, `assessed`, `next`; `signalk` has `score`, `badges`, `test_status`, `plugin_ci`,
`version`), and the snapshot from about 35 days earlier to compare with. A product with no `health`, or `{ error }`,
is a one-line data gap. A product's version is the registry's `version` for SignalK, its latest release
(`gh api repos/<org>/<repo>/releases/latest`) for Home Assistant.

- Home Assistant rules: hassfest's rule list is
  `https://raw.githubusercontent.com/home-assistant/core/HEAD/script/hassfest/quality_scale.py`; compare each
  integration's `quality_scale.yaml` with it. Note rule changes to hassfest in the month; hand substantive ones to
  the architecture review.
- SignalK rules: the registry's README changes in the month
  (`gh api "repos/SignalK/signalk-plugin-registry/commits?path=README.md&since=<date>"`), and which plugins they'll
  hit before they're rescored.
- Cheap moves: list them only when the effort is S.

Findings go in the recommendations like any other, theme "Platform ratings". Build the agent-ready ones as PRs:
rule lists brought up to date, a status that is really `exempt`, the plugin-ci caller.

## 3. Recommend

For each improvement: source repo + commit link, why it's better, target repos, the concrete change,
effort S/M/L. Also flag divergence that looks accidental, and fixes in one repo (a CI bug, a docs
build workaround) whose bug likely exists elsewhere. Where 3+ repos need the same thing, propose
a reusable workflow in hq (`.github/workflows/reusable-*.yml`, with its caller in `admin/templates/`) or a shared template there instead.

Check the previous report in `reports/alignment/` and record which recommendations were adopted.

## Output

`reports/alignment/YYYY-MM.md` grouped by theme (Python tooling, TS tooling, docs, repo hygiene, platform ratings), each with a table `Change | From | Apply to | Effort`. End with a short "proposed
issues" list, then file them as hq issues and build agent-ready changes as PRs, per "Issues and PRs" in
`AGENTS.md`.
