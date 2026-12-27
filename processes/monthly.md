# Monthly

## 4th — Support review — `/support-review`
- **Who:** pm
- **When:** 08:00 UTC
- **Routine:** `hq: pm - monthly`
- **Output:** `reports/support-review/YYYY-MM.md`
- **Report:** public; snapshot
- Recurring support themes and root-cause fixes in code, tests or docs.

## 4th — Project refinement — `/project-refinement`
- **Who:** pm
- **When:** 08:00 UTC, after the support review
- **Routine:** `hq: pm - monthly`
- **Output:** `reports/project-refinement/YYYY-MM.md`
- **Report:** public; snapshot
- Refines each project, building on the weekly project reviews: goal, scope, shape, whether it's still worth doing, and that it's in the folder for its status (`projects/README.md`); what should start next; ideas that should become projects.

## 10th — Alignment review — `/alignment-review`
- **Who:** architect
- **When:** 08:00 UTC
- **Routine:** `hq: architect - monthly`
- **Output:** `reports/alignment/YYYY-MM.md`
- **Report:** public; snapshot
- Improvements in one repo's tooling config, docs plugins or templates to spread to others, and each product's platform rating (quality scale, registry score) against policy: met, not slipped, rules up to date, cheap moves up.

## 10th — Platform review — `/platform-review`
- **Who:** architect
- **When:** 08:00 UTC, after the alignment review
- **Routine:** `hq: architect - monthly`
- **Output:** `reports/platform/YYYY-MM.md`
- **Report:** public; snapshot
- Home Assistant and SignalK releases and upcoming changes: threats and opportunities. The 10th is always after HA's release on the first Wednesday of the month.
- Recently merged PRs
  - https://github.com/home-assistant/core/pulls?q=is%3Apr+state%3Aclosed
  - https://github.com/SignalK/signalk-server/pulls?q=is%3Apr+state%3Aclosed
- Whether every Home Assistant component's `ha-beta` workflow ran against the month's beta, and each `ha-beta` issue it opened was fixed or raised before the release ([Platform betas](../policies/hass-alignment.md#platform-betas)).
- Other dependencies that are worth upgrading for feature, performance or security reasons and safe to do so

## 10th — Agent accessibility — `/agent-accessibility-review`
- **Who:** architect
- **When:** 08:00 UTC, after the platform review
- **Routine:** `hq: architect - monthly`
- **Output:** `reports/agent-accessibility/YYYY-MM.md`
- **Report:** public; snapshot

## 11th — GitHub review — `/github-review`
- **Who:** infra-lead
- **When:** 08:00 UTC
- **Model:** opus
- **Output:** `reports/github/YYYY-MM.md`
- **Report:** public; snapshot
- Workflow consistency per app type, settings drift, new GitHub features, root causes of recurring build failures.
- Release and build policies: release notes, immutable releases, container rescans, the HQ badge.
- Trends in what the org uses of GitHub's limits, and changes to those limits.

## 18th — Process audit — `/process-audit`
- **Who:** auditor
- **When:** 08:00 UTC
- **Output:** PRs on `hq`, assigned to the maintainer; decisions and routine changes only the maintainer can make in one hq issue (`alignment`, `org`)
- **Report:** none
- Policies, processes, skills and personas agree, and each rule is in the right place ([Skills policy](../policies/skills.md)); content moves out of skills into policies and processes a few skills at a time.
- Every process has a GitHub workflow or a Claude routine, and every workflow and routine has a process: none missing, disabled, duplicated or orphaned.
- Routines match the docs: name, schedule, persona, skills, model, environment, files named in the prompt, and attached repos exactly those of the non-archived products in `products.toml`, give or take `[routines].extra_repos` in `hq.toml`.

## 24th — Reputation review — `/reputation-review`
- **Who:** marketing
- **When:** 08:00 UTC
- **Model:** opus
- **Output:** `reports/reputation/YYYY-MM.md`
- **Report:** public; snapshot
- Mentions and sentiment trends, search visibility, listings, competitors. Files an hq issue for a manual check only when there's a specific reason to look.
- Reviews the org's main website (the `homepage` product in `products.toml`, source in `docs/` of the `.github` repo): products covered and
  current, positioning for newcomers, discoverability. Fixes as a PR on `.github`.
