# Monthly

## 1st — Alignment review — `/alignment-review`
- **Who:** architect
- **When:** 08:00 UTC
- **Output:** `hq-private/reports/alignment/YYYY-MM.md`
- **Report:** public; snapshot
- Improvements in one repo's tooling config, docs plugins or templates to spread to others, and each product's platform rating (quality scale, registry score) against policy: met, not slipped, rules up to date, cheap moves up.

## 4th — Support review — `/support-review`
- **Who:** pm
- **When:** 08:00 UTC
- **Output:** `hq-private/reports/support-review/YYYY-MM.md`
- **Report:** private; snapshot
- Recurring support themes and root-cause fixes in code, tests or docs.

## 10th — Platform review — `/platform-review`
- **Who:** architect
- **When:** 08:00 UTC
- **Routine:** `hq: architect - monthly`
- **Output:** `hq-private/reports/platform/YYYY-MM.md`
- **Report:** public; snapshot
- Home Assistant and SignalK releases and upcoming changes: threats and opportunities. The 10th is always after HA's release on the first Wednesday of the month.
- Other dependencies that are worth upgrading for feature, performance or security reasons and safe to do so

## 10th — Agent accessibility — `/agent-accessibility-review`
- **Who:** architect
- **When:** 08:00 UTC, after the platform review
- **Routine:** `hq: architect - monthly`
- **Output:** `hq-private/reports/agent-accessibility/YYYY-MM.md`
- **Report:** public; snapshot

## 11th — GitHub review — `/github-review`
- **Who:** infra-lead
- **When:** 08:00 UTC
- **Output:** `hq-private/reports/github/YYYY-MM.md`
- **Report:** private by exception; snapshot
- Workflow consistency per app type, settings drift, new GitHub features, root causes of recurring build failures.

## 24th — Reputation review — `/reputation-review`
- **Who:** marketing
- **When:** 08:00 UTC
- **Output:** `hq-private/reports/reputation/YYYY-MM.md`
- **Report:** private; snapshot
- Mentions and sentiment trends, search visibility, listings, competitors. Files an hq issue for a manual check only when there's a specific reason to look.
- Reviews the main site, www.rhizomatics.org.uk (source in `docs/` of the `.github` repo): products covered and
  current, positioning for newcomers, discoverability. Fixes as a PR on `.github`.

## Last Monday — Project review (monthly) — `/project-review`
- **Who:** pm
- **When:** 07:20 UTC, as the weekly project review
- **Routine:** `hq: pm - weekly`
- **Output:** `hq-private/reports/projects/current.md`
- **Report:** public; rolling
- The weekly review plus refining each project: goal, scope, shape, whether it's still worth doing and ensuring its categorized correctly, so all proposed projects in their right directory and all in progress in main directory.
