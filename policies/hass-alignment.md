---
group: homeassistant
summary: "Home Assistant components as exemplary citizens: Quality Scale, UI configuration, new features within the month."
---

# Home Assistant Alignment

Home Assistant custom components will be exemplary citizens of the community. 

Components will be regularly checked against the [Quality Scale](https://www.home-assistant.io/docs/quality_scale/), and the results checked in. They will aspire towards the highest level, 'Platinum', with 'Silver' as the minimum for all `v1.0.0` products. The potential will be kept open for possible migration from Marketplace to Core (remains feasible even after Dec 2026 announcement about integrations no longer going into Core HA, since some products are not really integrations ).

Each component's assessment is `custom_components/<domain>/quality_scale.yaml`, in supernotify's format: a header
with the date, Home Assistant version and checklist URL it was verified against, plus a changelog of rule changes.

Branding and image use will follow [Integration brands and images](https://contributors.home-assistant.io/core/integrations/brands/) guidance.

This extends to documentation standards.

## Quality Scale rating

Checked monthly by the alignment review, from the level hq-stats collects for each component.

- The declared level (`quality_scale` in `manifest.json`) matches the component's own assessment
  (`quality_scale.yaml`): a declared level above its assessment is a claim the assessment doesn't back, and one
  below undersells the work.
- Neither level slips, below v1.0.0 too: a drop is a finding, with its cause (a rule marked `todo`, a new hassfest
  rule, a failing test run).
- A rule marked `done` is one the tooling enforces wherever it can: a `test-coverage` marked done with a floor under
  95% is a finding.
- `quality_scale.yaml` keeps up with hassfest's rule list: a rule missing from it is added with a status, and one
  hassfest no longer has is removed.
- A cheap move up is taken when found: short of the next level by three `todo` rules or fewer, each small (docs
  rules, translations, a rule that's really `exempt`). Bigger gaps go to the project or roadmap that owns them.

## No YAML configuration

Everything configurable is UI-driven (config flow). YAML is kept only for power-user content that is naturally text and round-trips with the UI. 

Exceptions: Supernotify scenarios/deliveries; AutoArm rules engine.

## New HA Features

New features and other changes introduced in monthly Home Assistant releases will be supported within the month, without prejudicing ongoing support for older versions.

## Platform betas

Breakage from the next Home Assistant release is found and fixed before that release reaches users.

- Every component runs the shared `ha-beta` workflow (`admin/templates/workflows-optional/ha-beta.yml`): daily, it
  tests against the newest Home Assistant on PyPI, beta included, whenever that is newer than the one in `uv.lock`.
  It's kept out of CI, so a beta that breaks never fails a build or a release, and the HQ site's Deployments page
  shows it apart from the build state.
- A failing run opens one issue labelled `ha-beta` in the product repo, or comments on the open one with the count
  of red runs; the next green run closes it. The issue is left unassigned.
- One-off guard: a beta failure is acted on once its issue has had more than two red runs, so a flaky test or a
  beta fixed the next day costs nobody anything. Then the cause is fixed in a PR to the product repo when it's
  clear and the fix keeps working on the supported Home Assistant versions; otherwise it goes to the maintainer
  as an hq issue (a breaking change, a decision, a platform bug to report upstream).
- Aim: no open `ha-beta` issue on the day of the release (the first Wednesday of the month).

## Development

How [Development](./development.md) applies to Home Assistant components:

- Dependencies stay consistent with Home Assistant's production dependencies: a component needs nothing that clashes
  with a version Home Assistant pins.
- Tests need no running Home Assistant: they use Home Assistant's own `pytest-homeassistant`. Components that CI tests
  on releases before 2026.11 reach it through `tests/ha_testing.py`, which falls back to
  `pytest-homeassistant-custom-component` there.
- Tooling follows the Quality Scale. Where a rule sets a level that automated tooling can check, the repo's tooling
  (pytest, hassfest, type checkers, CI) enforces the scale's level, not a looser one of its own, so a rule marked
  `done` stays done.
  - Coverage is the `test-coverage` rule: above 95% for every module of the integration. `--cov-fail-under=95` checks
    the total, and `mise run coverage-modules` (shared by `sync-admin`) checks each module of `custom_components/`
    after the tests. CI runs it once, on the locked Home Assistant, which is what the scale assesses: code for older
    releases is covered by their own runs. homeassistant-repl's client is outside the rule, so the check leaves it out.
- Behaviour is checked on a running Home Assistant with `ha-repl`. Its skill is in the `homeassistant-repl` plugin of
  the org's agent marketplace (`<org>/agent-plugins`), whose README says how to add it to Claude Code, OpenChamber, OpenCode and others. Use a development Home Assistant with `ha_repl_server` installed:
  the repo's preview environment (`mise run preview-start`) or devcontainer where it has one, and otherwise
  [a throwaway one](./development.md#checking-against-a-running-instance). A repo's `.ha-repl`
  plugin adds names to the prompt once `ha-repl trust` has been run, and `docs/developer/ha_repl.md` says how to set
  it up where the repo has one.

## Translations

Custom components don't use `strings.json`: it's for core integrations only
([translations](https://contributors.home-assistant.io/core/integrations/translations/)).
Their source is `translations/en.json`. Keeping languages in step and spell checking are in
[Translations](./translations.md).

## Platform changes

Platform changes still to act on (deprecations, the Contributors site, the old test package) are tracked in `projects/blocked/hass_platform_changes.md`, picked up by the platform and alignment reviews.

## Marketplace Confidence

Use whatever measures available to reassure Marketplace users of the robustness, quality and safety of the products.

For example,

- Meeting the Home Assistant Quality Scale
- Shields on the readme for code coverage, security scanning, quality scale etc
- Clean reports from security checks like HA Security Sandbox, Marketplace Guard and HA Barkley

## Other Marketplace projects

When weighing another Marketplace card or integration to support, such as a card for a generated dashboard, judge how
widely it's used by its GitHub stars, and how alive it is by its last release or push. Never by download counts: the
Marketplace resets them with every new version (maintainer, 2026-12-18). Support only what's likely to be installed;
popularity is the first filter, and the product's own docs may set more.

## References

- [Quality Scale](https://www.home-assistant.io/docs/quality_scale/)
