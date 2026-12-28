---
group: general
summary: "Workflow patterns shared by every immutable release: tag-driven, hash-pinned, least privilege, scanned-clean."
---

# Release workflows

How the rules in [Build](./build.md) and [Release](./release.md) are applied in GitHub Actions, so every repo
releases the same way and passes `zizmor` (`admin-zizmor.yml`) without findings. What's
particular to one kind of artefact is in its [distribution policy](distributions/); a repo that releases more
than one kind follows each. Decided in hq-private#136 (2026-11), after zizmor's first findings.

## Releasing

1. Write the version's notes in `CHANGELOG.md`, in the Release Notes Format, and merge them with the release's
   other changes. The heading is the version: `# 1.2.3`, `# v1.2.3`, `## [1.2.3]` or `## 1.2.3 - 2026-11-22` all
   work. A pre-release can have its own heading (`# 1.2.3-beta1`) or use the one of the version it leads to.
   Set the same version in the repo's version files: `pyproject.toml` (unless its version is dynamic),
   `package.json`, and each `custom_components/*/manifest.json`. A pre-release may keep the version it leads to.
2. Tag and push: `git tag v1.2.3 && git push origin v1.2.3`. That's all.

The tag starts the release workflow(s). Each re-runs CI on the tag, builds and attests the artefacts, then
the shared `github-release.yml` creates a draft release with the notes (the CHANGELOG section followed by
GitHub's generated notes), attaches the files and publishes it, and finally the registry gets the same
files. A version with a suffix (`-beta1`, `-rc.1`) is published as a pre-release, goes to TestPyPI rather than
PyPI and to the matching npm dist-tag, and never moves the `latest` release or a floating image tag.

Releases are no longer drafted in the GitHub UI: a release published there is immutable at once, so nothing
can be attached to it. If a run fails, fix the cause and re-run the failed jobs; a draft left behind is picked
up and finished. A tag whose changelog section is missing, or whose version files hold another version, fails
before anything is created: fix it, move the tag (`git tag -f`, `git push -f origin <tag>`) and push again.
Without that check, homeassistant-repl's 1.0.1 and 1.0.2 tags built packages still numbered 1.0.0, which PyPI
refused (2026-12).

## Every workflow

| Rule | How | zizmor audit |
|---|---|---|
| No default token permissions | `permissions: {}` at the top; each job lists what it needs, with a comment for any `write` | `excessive-permissions` |
| Write access only where nothing untrusted runs | A job holding `contents: write`, `packages: write` or a publishing `id-token` runs no PR code and as few third-party actions as possible; building, testing and publishing are separate jobs | `excessive-permissions` |
| Every `uses:` pinned by commit hash | `owner/action@<40-char sha> # v1.2.3`, the comment naming the exact tag so Dependabot updates both. Includes reusable workflows (`SignalK/signalk-server/...plugin-ci.yml@<sha>`) and GitHub's own actions. An action with no releases (`hassfest`, `hacs/action`) is pinned with no comment rather than a branch name | `unpinned-uses`, `ref-version-mismatch` |
| No credentials left in the checkout | `actions/checkout` always with `persist-credentials: false`. A job that pushes gives the token to that one git command, as `GIT_CONFIG_*` environment variables (homeassistant-repl's `publish` job) | `artipacked` |
| No expressions in shell | Pass every `${{ }}` that isn't a literal written in the workflow (`inputs`, `github.event`, step outputs, `secrets`) into `run:` through `env:`, and quote it (`"$TAG"`). A `matrix` value listed in the workflow may stay inline | `template-injection` |
| No caches where artefacts are built for release | `enable-cache: false` (setup-uv), `package-manager-cache: false` (setup-node), no `cache:` (setup-python) in any job of a release workflow | `cache-poisoning` |
| Tools at exact versions | `npm install -g npm@11.21.2`, never `@latest`; bumped by hand under the usual cooldown. zizmor flags any global install, pinned or not, so the pinned line carries an inline ignore | `adhoc-packages` |
| No `pull_request_target` or `workflow_run` | Chain workflows with `workflow_call` within a run, or `gh workflow run` from a job holding only `actions: write`. The one exception is hq's `admin-auto-assign-prs.yml`, ignored inline | `dangerous-triggers` |

Exceptions are rare and go inline, on the flagged line, as `# zizmor: ignore[<audit>] <reason>`. The shared
`.github/zizmor.yml` (from `admin/templates/zizmor.yml`) only turns off `self-repository`, a style audit that
prefers GitHub's new `$/` syntax for local reusable workflows, until `$/` is confirmed to work for them.

CI workflows are read-only, so a release can call them. They test every supported version, the newest platform release on
the newest language version included, and are the only place tests run. Badges and docs that push to the repo are
published by a workflow of their own (updates2mqtt's and homeassistant-repl's `docs.yml`, the HACS repos' `deploy.yml`).
On `main` it calls the CI workflow on the same commit, and publishes docs from its results only if all of it passes
(badges may show a failure); so CI itself has no `push` trigger, or it would run twice. For a release, it relies on the CI run on the tag.

For Home Assistant components, CI includes HACS validation and hassfest, so both run on contributors' pull requests that change
code, tests, `hacs.json` or the manifest, and before every deploy and release.

## The release skeleton

Every release workflow has these jobs, in the order below, and workflows incorporate the distribution ID used by HQ:

```yaml
on:
  push:
    tags: ["v*"]

permissions: {}

jobs:
  ci:            # the repo's CI workflow, called with workflow_call: lint, format, type check, test
    uses: ./.github/workflows/ci.yml
    permissions:
      contents: read
  build:         # needs: ci. contents: read, id-token + attestations: write.
                 # Builds from the tag, attests build provenance, uploads the files as artifact `release`
  github-release:
    needs: build
    permissions:
      contents: write
    uses: ./.github/workflows/github-release.yml
    with:
      artifact: release
  publish:       # needs: github-release. The registry's trusted publishing (id-token: write) in an
                 # environment, from the files already attested and attached - never rebuilt
```

`github-release.yml` is the same in every repo (`admin/templates/workflows-optional/`, kept in step by
`sync-admin.sh`). It is a local reusable workflow, not one called from hq, so a release never depends on an hq
tag. CI is called rather than its result looked up, because the tag is usually pushed while main's own run is
still going.

Distributions such as PyPI, npm may name the workflow file and environment that may publish. Changing either is a registry setting only the maintainer can change, so existing file names stay as they are even where they don't match the `release-xxxx` naming in Build.

Scorecard is the shared `scorecard.yml` (also in
`workflows-optional`), as its results can only be published from a workflow in the repo itself.


## Distributions

The `build` and `publish` jobs for each kind of artefact, such as PyPI or the Home Assistant Marketplace, are in its
[distribution policy](distributions/).
