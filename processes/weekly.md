# Weekly

## Sunday

### Merged branch cleanup
- **Who:** GitHub Actions (`.github/workflows/branches.yml`, running `scripts/delete_merged_branches.py`)
- **When:** 05:41 UTC
- **Output:** branches deleted; the run's log lists them
- **Report:** none (the Actions log)
- Deletes branches in the org's public repos whose head is a merged pull request's or already in the default branch
  ([GitHub](../policies/products.md#github)). Every other branch is left to Monday's project review
  ([Branches](../policies/project_standards.md#branches)).

## Monday

### Adoption report — `/adoption-report`
- **Who:** marketing
- **When:** 07:00 UTC
- **Output:** `reports/adoption/current.md`
- **Report:** public; rolling
- Download, install and clone trends from `data/stats/`.

### Lingering PRs — `/pr-report`
- **Who:** project-assistant
- **When:** 07:20 UTC
- **Routine:** `hq: project-assistant - weekly`
- **Output:** `reports/prs/current.md`
- **Report:** public; rolling

### Registry check — `/registry-check`
- **Who:** project-assistant
- **When:** 07:20 UTC, after the PR report
- **Routine:** `hq: project-assistant - weekly`
- **Output:** section in `reports/prs/current.md`; clear-cut fixes committed to `products.toml`
- **Report:** public (a section of the PR report); rolling
- New, removed, renamed or archived repos in the org; new publishing channels.

### Project review — `/project-review`
- **Who:** project-assistant
- **When:** 07:20 UTC, after the registry check
- **Routine:** `hq: project-assistant - weekly`
- **Output:** `reports/projects/current.md`; factual updates to `projects/`
- **Report:** public; rolling
- Progress and next steps for every project, mark work that's done; challenges stalled and long-blocked ones ([Reviews](../projects/README.md#reviews)).
- Escalates to the maintainer any handoff the daily sweep has left open more than 7 days ([Handoffs](../team.md#handoffs)) and branches without a PR ([Branches](../policies/project_standards.md#branches)).
- Check open RFCs and their status and template usage, flag up drafts open for more than 2 weeks, RFCs with no status, and statuses outside the policy's set; `Ready for Review` ones need a GitHub discussion only where one would help. Identify where work can be identified to move them to closed.
- Find decisions the maintainer made in the week's product threads that aren't in the docs yet, and raise a PR for each product ([Decisions](../policies/design.md#decisions)).
- Ensure responsibility is clear for all `active` and ``ongoing` projects.
- Whether projects are still the right shape and priority is pm's monthly project refinement (see [monthly.md](monthly.md)); this review hands it questions as an hq issue, per [Handing off to a persona](../AGENTS.md#issues-and-prs).
- Roll up anything in other reports produced that week which didn't generate an issue or PR but should have attention of maintainer

## Any day (human)

### Review reports and approve proposals
- **Who:** maintainer
- Tick or annotate items in the week's reports; turn approved proposals into project tasks or issues.

### Review current betas
- **Who:** maintainer
- Check open betas, look for log issues, decide if time to issue another beta or move to production release