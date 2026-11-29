# Weekly

## Monday

### Adoption report — `/adoption-report`
- **Who:** marketing
- **When:** 07:00 UTC
- **Output:** `hq-private/reports/adoption/current.md`
- **Report:** private; rolling
- Download, install and clone trends from `data/stats/`.

### Lingering PRs — `/pr-report`
- **Who:** pm
- **When:** 07:20 UTC
- **Routine:** `hq: pm - weekly`
- **Output:** `hq-private/reports/prs/current.md`
- **Report:** private; rolling

### Registry check — `/registry-check`
- **Who:** pm
- **When:** 07:20 UTC, after the PR report
- **Routine:** `hq: pm - weekly`
- **Output:** section in `hq-private/reports/prs/current.md`; clear-cut fixes committed to `products.toml`
- **Report:** private (a section of the PR report); rolling
- New, removed, renamed or archived repos in the org; new publishing channels.

### Project review — `/project-review`
- **Who:** pm
- **When:** 07:20 UTC, after the registry check
- **Routine:** `hq: pm - weekly`
- **Output:** `hq-private/reports/projects/current.md`; factual updates to `projects/`
- **Report:** public; rolling
- First acts on the maintainer's decisions left as comments on hq issues (approvals, choices), and posts a follow-up comment on each. Ask in a session for anything more urgent than a week.
- Progress and next steps for every project, mark work that's done.
- Check open RFCs and their status and template usage, flag up drafts open for more than 2 weeks and `ready for review` ones have a GitHub discussion open. Identify where work can be identified to move them to closed.
- Ensure responsibility either clear or status is unscheduled.
- On the last Monday of the month this becomes the monthly project review (see [monthly.md](monthly.md)).

## Any day (human)

### Review reports and approve proposals
- **Who:** maintainer
- Tick or annotate items in the week's reports; turn approved proposals into project tasks or issues.

### Review current betas
- **Who:** maintainer
- Check open betas, look for log issues, decide if time to issue another beta or move to production release