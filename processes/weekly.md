# Weekly

## Monday

### Adoption report — `/adoption-report`
- **Who:** marketing
- **When:** 07:00 UTC
- **Output:** `hq-private/reports/adoption/current.md`
- **Report:** private; rolling
- Download, install and clone trends from `data/stats/`.

### Lingering PRs — `/pr-report`
- **Who:** project-assistant
- **When:** 07:20 UTC
- **Routine:** `hq: project-assistant - weekly`
- **Output:** `hq-private/reports/prs/current.md`
- **Report:** private; rolling

### Registry check — `/registry-check`
- **Who:** project-assistant
- **When:** 07:20 UTC, after the PR report
- **Routine:** `hq: project-assistant - weekly`
- **Output:** section in `hq-private/reports/prs/current.md`; clear-cut fixes committed to `products.toml`
- **Report:** private (a section of the PR report); rolling
- New, removed, renamed or archived repos in the org; new publishing channels.

### Project review — `/project-review`
- **Who:** project-assistant
- **When:** 07:20 UTC, after the registry check
- **Routine:** `hq: project-assistant - weekly`
- **Output:** `hq-private/reports/projects/current.md`; factual updates to `projects/`
- **Report:** public; rolling
- First acts on the maintainer's decisions left as comments on hq issues (approvals, choices), and posts a follow-up comment on each. Ask in a session for anything more urgent than a week.
- Progress and next steps for every project, mark work that's done; challenges stalled and long-blocked ones ([Reviews](../projects/README.md#reviews)).
- Chases handoffs nobody has picked up ([Handoffs](../team.md#handoffs)) and branches without a PR ([Branches](../policies/project_standards.md#branches)).
- Check open RFCs and their status and template usage, flag up drafts open for more than 2 weeks and `ready for review` ones have a GitHub discussion open. Identify where work can be identified to move them to closed.
- Ensure responsibility either clear or status is unscheduled.
- Whether projects are still the right shape and priority is pm's monthly project refinement (see [monthly.md](monthly.md)); this review hands it questions under **For other roles**.
- Roll up anything in other reports produced that week which didn't generate an issue or PR but should have attention of maintainer

## Any day (human)

### Review reports and approve proposals
- **Who:** maintainer
- Tick or annotate items in the week's reports; turn approved proposals into project tasks or issues.

### Review current betas
- **Who:** maintainer
- Check open betas, look for log issues, decide if time to issue another beta or move to production release