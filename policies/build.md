---
group: general
summary: "GitHub Actions for build and release: ci and ci-ok gates, pinned actions, release workflows, image scanning."
---

# Build

## Automated Build

- All projects will use GitHub Actions for automated build and release
  - A `ci` workflow that runs on every push and PR
    - Workflow will lint, auto-format and test the code
  - A `ci-ok` step that is used to gate deployment workflows
  - All actions MUST be pinned by commit hash (see [GitHub Actions Workflows](#github-actions-workflows))
  - A `release` workflow (`release.yml`) that builds and publishes the artefact
    - Only where a project releases more than one kind of artefact (e.g. a Docker image and a
      PyPI library) use one `release-xxxx` workflow per artefact, where `xxxx` refers to the type
      of artefact


- GitHub security will be used for code scanning and dependency analysis
- All container image builds will be scanned weekly
  - If there are critical or high CVEs resolved by either an updated base image, or `apt` dependencies layered on the image then a new image will be built and released. Manual action is required if the updated dependencies both resolve and introduce vulnerabilities

## Github Actions Workflows

- All actions will be pinned by hash, even Github owned ones
- All workflows will be audited automatically
  - Current preferred tool is `zizmor`, run by the shared `admin-zizmor.yml`, with no findings left open
    - Audit rules at https://docs.zizmor.sh/audits/
    - An accepted finding is ignored inline with its reason (`# zizmor: ignore[<audit>] <reason>`)
- Write permissions will be set at job level only (the finest GitHub allows), never at workflow level, which
  is `permissions: {}`
- How these rules are applied: [Release workflows](./release_workflows.md), and for each kind of artefact its
  [distribution policy](distributions/)
- Platform standard CI workflows will be used where available
  - For SignalK, this is `SignalK/signalk-server/.github/workflows/plugin-ci.yml` 