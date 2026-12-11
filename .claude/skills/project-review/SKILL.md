---
name: project-review
description: Weekly review of everything in projects/ — chasing stale handoffs and branches without PRs, then progress, status and next steps for each project. Picking up the maintainer's decisions on hq issues is the daily /decision-check. The monthly refinement of the projects themselves is /project-refinement.
agent: project-assistant
---

# Project review

Runs every Monday. It tracks; it doesn't reshape. Whether a project is still the right goal, size and
priority is pm's monthly `/project-refinement`: put anything you find on that under **For other roles** in the report, for pm,
rather than proposing it here.

Active projects are `projects/active/*.md`, background ones `projects/ongoing/`, stuck ones `projects/blocked/` (with `blocked:` and `blocked_by:` in frontmatter); drafted projects waiting to start are in `projects/ready/`, ideas not yet started in `projects/proposed/`. Project files
are the maintainer's own documents and vary in shape, from a one-line idea to the fuller template
in `projects/README.md`, whose "Reviews" section says how they're reviewed: read it first.

## First: chase stale handoffs and branches

Make sure no handoff (**For other roles** in a report, see "Handoffs" in `team.md`) just waits.
Decisions the maintainer has already left as comments on hq issues are the daily `/decision-check`'s
job, not this review's.

1. Read the **For other roles** sections of reports in `hq-private/reports/` written in the last
   six weeks: the dated snapshots, and for rolling reports their `current.md` history
   (`git log -p --since=<6 weeks ago> -- reports/*/current.md`).
2. File an hq issue for each item that "Handoffs" in `team.md` says needs one. One issue per
   item, unassigned, labelled `handoff` plus the persona's area, its body linking the report section (at the commit
   that added it) and starting with `<!-- hq:handoff <report path> <persona> -->`. Search open and closed issues for
   that marker first and don't file twice. Items addressed to project-assistant are worked here, not filed.
3. Look for branches without PRs and apply "Branches" in `policies/project_standards.md`.

## Weekly: RFCs

Read the RFCs in each product's repos (where `policies/design.md` puts them, or any `rfcs/` folder under `docs/` in a
repo not moved yet; the site's RFCs page lists the open ones)
against `policies/design.md` ("RFC Process") and what this process's entry in `processes/weekly.md` says to check and
flag. Findings are flags in the report; PRs and issues as for a project.

## Weekly, per blocked project

- Has the block cleared? Check what `blocked_by:` names: the project it waits on is done, the issue closed,
  the PR merged. If so, propose moving it back to `projects/active/` (or `ready/`) in the project's hq issue.
- Is `blocked:` still the real reason? If it waits on the maintainer, say so plainly and make sure an hq issue
  asks for exactly that.
- Blocked long enough to challenge (`projects/README.md`)? Put the question in the project's hq issue.

## Weekly, per active project

- What moved this week: ticked tasks, Log entries, related commits/issues/PRs in the product repos
  (`gh api 'repos/<org>/<repo>/issues?state=all&since=<date>'` per repo, which lists PRs too; `gh search` doesn't work
  in cloud routines), relevant process reports
  (e.g. an alignment proposal that belongs to a project).
- Status check: is its folder still true? Blocked, and on whom (propose `projects/blocked/` with the reason)?
- Challenge progress: is it stalled (`projects/README.md`)?
- **Next steps**: the 1–3 concrete next tasks, each tagged `@agent` / `@pair` / `@human`. For
  `@agent` tasks, say whether you could do them next run unattended.

Apply clear factual updates directly (tick tasks evidenced as done, add a dated Log entry). The
project tables are generated from each file's folder and `summary:`, so there's no index to edit:
moving a file between folders is the whole change. Add a `summary:` to any project missing one
(`mise run check-hq` lists them).

## Output

Rewrite `hq-private/reports/projects/current.md` (see "Rolling reports" in `AGENTS.md`): a **Handoffs chased** line (issue links filed this run, or "none"; no item detail, since
handoffs can come from private reports), one section per project (status, moved, next steps, flags), then **For other roles**: for pm, questions of goal, scope or
priority for the next `/project-refinement`, each with its evidence (or "none").

Every `@human` next step and flag (blocked on the maintainer, stalled) needing a decision
must be in an hq issue (label `project` + area, one per project, per "Issues and PRs" in
`AGENTS.md`) linking back to its section here; update the project's existing issue rather than
opening another.
