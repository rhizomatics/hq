---
name: project-review
description: Weekly review of everything in projects/ — chasing stuck handoffs and branches without PRs, then progress, status and next steps for each project. Picking up the maintainer's decisions on hq issues is the daily /decision-check. The monthly refinement of the projects themselves is /project-refinement.
agent: project-assistant
---

# Project review

Runs every Monday. It tracks; it doesn't reshape. Whether a project is still the right goal, size and
priority is pm's monthly `/project-refinement`: hand anything you find on that to pm per "Handing off to a persona"
in `AGENTS.md`, rather than proposing it here.

Active projects are `projects/active/*.md`, background ones `projects/ongoing/`, stuck ones `projects/blocked/` (with `blocked:` and `blocked_by:` in frontmatter); drafted projects waiting to start are in `projects/ready/`, ideas not yet started in `projects/proposed/`. Project files
are the maintainer's own documents and vary in shape, from a one-line idea to the fuller template
in `projects/README.md`, whose "Reviews" section says how they're reviewed: read it first.

## First: chase stuck handoffs and branches

Every handoff is already an hq issue the moment a persona finds it (see "Handoffs" in `team.md`); this is the
backstop, not the mechanism, for the rare case a persona's own per-run check of its `handoff` issues was missed.

1. List open `handoff`-labelled issues (`gh api "repos/<org>/hq-private/issues?state=open&labels=handoff&per_page=100"`)
   and read each one's `<!-- hq:handoff <source> <persona> -->` marker for who it names.
2. Flag any more than 7 days old whose named persona has no scheduled run (per **Who:** and **When:** in
   `processes/`) in the next 14 days: comment on it naming the persona and noting why, and say so in the report.
   Items naming project-assistant are worked here directly, not just flagged. If an issue was already flagged this
   way last week and is still open, something's wrong with the handoff itself (not just timing): reassign it to the
   maintainer, drop the `handoff` label, and add `<!-- hq:needs-action -->` so it pings as a real hq issue.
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

## Weekly: roll up the week's reports

Read the other reports written since last Monday (`git log --since=<last run> -- reports/` in `hq`, and in `hq-private` for the security report). Anything
in them that needs the maintainer's attention but has no hq issue or PR link is a bug in that process ("Working rules
for agents" in `AGENTS.md`): file the hq issue now, labelled with that process's source and area, linking the report
section at its commit, and name the process in this report so its owner can fix the gap.

## Output

Rewrite `reports/projects/current.md` (see "Rolling reports" in `AGENTS.md`): a **Stuck handoffs** line
(issue links flagged or escalated this run, or "none"; no item detail, since handoffs can name private detail and
this report is public), one section per project (status, moved, next steps, flags), then **Rolled up** (issue links filed for other processes' reports, with the process, or "none"), then **Handed to pm**: issue links
filed this run for questions of goal, scope or priority for the next `/project-refinement` (or "none").

Every `@human` next step and flag (blocked on the maintainer, stalled) needing a decision
must be in an hq issue (label `project` + area, one per project, per "Issues and PRs" in
`AGENTS.md`) linking back to its section here; update the project's existing issue rather than
opening another.
