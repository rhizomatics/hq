# Daily

## Data collection
- **When:** every 4 hours from 00:23 UTC; each run does what's due (GitHub often starts runs hours late, so the next one catches up)
- **Who:** GitHub Actions (`.github/workflows/collect.yml`, running `site/scripts/collect.mjs`)
- **Output:** every run: Actions state. Daily: design documents, and the usage snapshot
  `data/stats/YYYY-MM-DD.json` (after 04:00 UTC; it also holds issue counts, public security settings and recent
  releases), by
  `hq-stats collect` from [@rhizomatics/hq-stats](https://github.com/rhizomatics/hq-stats). Public data only; what isn't
  committed is kept in the Actions cache
- **Report:** public (raw data)
- The usage snapshot must stay daily: GitHub traffic data is only kept for 14 days.

## GitHub snapshot
- **When:** every 4 hours from 00:23 UTC; each run refreshes the day's file (GitHub often starts runs hours late or drops them, so early routines may still read the day before's)
- **Who:** GitHub Actions (`hq-private/.github/workflows/collect-github.yml`, running `hq-stats collect --private`, `scripts/collect_alerts.py` and `scripts/collect_resources.py`)
- **Output:** `hq-private/data/github/YYYY-MM-DD.json`: security alerts, watched advisories and the org's private repos;
  `hq-private/data/alerts.json`: what the Google Alerts found; `hq-private/data/resources.json`: Actions minutes, queueing,
  caches and charges, for the weekly [resource report](weekly.md#resource-report)
- **Report:** private (raw data)

## Site build
- **When:** after each data collection, and on any push that changes docs, data or `site/`; it builds and deploys only if something it publishes has changed
- **Who:** GitHub Actions (`.github/workflows/site.yml`)
- **Output:** the HQ site (`[org].site_url` in `hq.toml`) — docs, public reports and per-component usage
- **Report:** public (it is the site)

## Dependabot sweep — `/dependabot-sweep`
- **Who:** infra-lead
- **When:** 05:40 UTC
- **Routine:** `hq: infra-lead - daily`
- **Output:** `reports/dependabot/current.md`
- **Report:** public; rolling
- Merges trusted bumps (GitHub-owned, hassfest/HACS and `<org>/hq` shared admin workflows; Astral and
  oxc tooling) once CI is green, never major versions; closes bumps of dependencies inherited from Home Assistant or
  SignalK. Standing approval from the maintainer, within [Dependabot merges](../policies/dependabot_merges.md); everything
  else waits for the PR report.

## Decision check — `/decision-check`
- **Who:** project-assistant
- **When:** 06:00 UTC
- **Routine:** `hq: project-assistant - daily`
- **Output:** `reports/decisions/current.md`
- **Report:** public; rolling
- Acts on the maintainer's decisions left as comments on hq issues (approvals, choices) — directly
  within `AGENTS.md`'s rules, or handed straight to the persona whose label owns the issue, per
  "Handoffs" in `team.md`. Ask in a session for anything more urgent than a day.
- Then sweeps handoffs 2 days old or more (`python3 scripts/handoffs.py`), running each as a subagent of the persona it
  names, so a handoff to a persona that runs monthly doesn't wait for that run.

## Support sweep — `/support-sweep`
- **Who:** project-assistant
- **When:** 06:00 UTC, after the decision check
- **Routine:** `hq: project-assistant - daily`
- **Output:** `reports/support-sweep/current.md`
- **Report:** public; rolling
- Issues and discussions waiting on a maintainer reply, ranked, with draft replies.
- Then has new pull requests from outside the org reviewed by pm: [Product review](external_events.md#product-review--product-review).

## Security escalation — `/security-escalation`
- **Who:** infra-lead
- **When:** 05:40 UTC, after the Dependabot sweep
- **Routine:** `hq: infra-lead - daily`
- **Output:** `hq-private/reports/security/current.md`
- **Report:** private (unfixed security findings and alert detail that public repos hide); rolling
- **Escalates:** issue labelled `security-escalation` in `<org>/hq-private`
- What is escalated, and what is the platform's to fix: [Security escalation](../policies/security_escalation.md). Excludes purely
  transitive vulnerabilities from Home Assistant / SignalK.

## Home Assistant beta check — `/ha-beta-check`
- **Who:** architect
- **When:** 08:40 UTC, after the product repos' daily `ha-beta` runs (07:23 UTC)
- **Routine:** `hq: architect - daily`
- **Output:** fix PRs in product repos; hq issues for what only the maintainer can decide
- **Report:** none (its output is PRs and hq issues; the red-run count is kept on each repo's `ha-beta` issue)
- Acts on the Home Assistant components' `ha-beta` issues once they've had more than two red runs, per
  [Platform betas](../policies/hass-alignment.md#platform-betas); a one-off failure is left alone. Silence is the
  expected outcome most days.

## Forum watch — `/forum-watch`
- **Who:** marketing
- **When:** 06:40 UTC
- **Routine:** `hq: marketing - daily`
- **Output:** `reports/forums/current.md`
- **Report:** public; rolling
- Runs daily but only checks sources due by their own cadence (see `reference/*_discussion.md`), and what the Google Alerts found.
  Files one hq issue per thread worth replying to, never a standing one.

## Release digest — `/release-digest`
- **Who:** marketing
- **When:** 06:40 UTC, after forum watch
- **Routine:** `hq: marketing - daily`
- **Output:** summaries in `data/releases/summaries.json`, shown on the site's Releases page; the community blogs'
  saved feeds in `data/community/feeds.json`, for the Community page
- **Report:** public (it is the site's Releases page)
- Judges each new release of a product as an enhancement, a critical fix or maintenance, and summarises what's
  significant. Scripts in the data collection list the releases and build the page; most days there's nothing new.
