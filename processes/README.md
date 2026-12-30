# Processes

Recurring routines, one file per cadence:

- [daily.md](daily.md)
- [weekly.md](weekly.md)
- [fortnightly.md](fortnightly.md)
- [monthly.md](monthly.md)
- [quarterly.md](quarterly.md)
- [external_events.md](external_events.md): run when something happens, not on a schedule

Each agent process is a Claude Code skill in `.claude/skills/<name>/SKILL.md` (runnable by hand as
`/<name>`) that runs as a persona from `.claude/agents/`. The cadence files say *when* and *who*; the skill says *how*.

Process outputs are focused on *actionable results* rather than reports. The primary outputs are PRs for changes an agent can build, and hq issues (in `hq-private`) for decisions and anything else only the maintainer can do, as "Issues and PRs" in `AGENTS.md` says. A report is only an audit trail (that the process ran and what it found, for the next run to compare with) or an appendix to those PRs and issues, and the entry's **Report:** line says whether there is one (see "Reports are an audit trail or an appendix" in `AGENTS.md`).

## Report Accessibility

> This applies only where a report has to be created, see the above section on Actionable Results.

Each process also declares who can read its report (`- **Report:**`):

- **public**: in `hq`, under `reports/<area>/`, and published in the Reports section of the HQ site. The default.
- **private (<reason>)**: in `hq-private/reports/<area>/`, only when the report itself is private data: data from
  private repos, security detail that public repos hide (alerts, unfixed findings), or anything personally
  identifying. The reason says which. Security escalation is the one today.

A public report never holds private data, even in passing: put such detail in the hq issue (or the security report)
and link to it. Public GitHub handles and threads are fine; real names, contact details, locations and anyone's
own infrastructure aren't.

And whether it's **rolling** or a **snapshot**, after a `;` on the same line (`- **Report:** public; rolling`):

- **rolling**: one file, `reports/<area>/current.md`, rewritten each run, with `updated:` in its frontmatter; git history keeps every version. Daily and weekly routines. A run may add a one-off dated report beside it when the detail would clutter it, linked from `current.md`.
- **snapshot**: a new dated file each run. Monthly and longer reviews, and periodic audits.

The site build fails if a report looks private (IP or email addresses, tokens): fix the report, since it's public in `hq` already.

Data gathering that needs no judgement (download counts, traffic) is a plain script on a GitHub Actions cron so it is cheap, reliable and builds history; the agent routines only interpret.

Monthly and quarterly work is spread across the calendar so it doesn't all land at once. Forum and topic sources are in `reference/`.

## Scheduling

Every agent process runs in a Claude Code cloud routine (manage at https://claude.ai/code/routines), with all the org's repos attached. Every routine is named `hq: <role> - <period>` (`hq: project-assistant - weekly`), the role being its persona; the `hq:` prefix is what makes a routine HQ's, and the account's other routines are none of HQ's business. Processes run by the same persona at the same time share one routine, which runs them in order, each with its own skill, report and issues; one failing doesn't stop the next. That saves each routine's start-up (cloning every repo, reading the house rules). Where a role has routines on different days of a period, they share a name and are told apart by their schedule. An entry's **Routine:** line names a shared routine.
Some routines run on London time, which the web app doesn't show or let you change, so in summer they run an hour before the UTC time given here; nothing depends on that hour.
Each process's cadence entry is the one place its time (**When:**, UTC) and persona (**Who:**) are set; daily agent routines read the latest stats and GitHub snapshots from Actions, which can be the day before's: GitHub starts scheduled runs late. On the site, the [list of processes](./) is generated from those entries.

Models: each persona has a default model, like a grade in a real office: `model:` (and optionally `effort:`, the
thinking level) in `.claude/agents/<persona>.md`. Opus for the personas whose work is mostly judgement (pm, architect,
auditor, tech-writer), Sonnet for those whose runs are mostly routine sweeps (project-assistant, infra-lead,
marketing), Haiku for the `researcher` subagent they farm gathering out to. It's there so it's easy to remember who
runs on what, not as a rule: a process that needs more or less overrides it with
`- **Model:** <model>[, <effort> effort]` in its entry (`opus`, `sonnet, high effort`; another provider's model as
`<name> (<provider>)`), rather than adding a senior persona for one task. A body of routine work that's all on a
cheaper model is a different matter: that's a persona of its own (the project-assistant does pm's routine sweeps).
Processes sharing a routine run on the same model. The schedule shows each process's model; `node site/scripts/check-hq.mjs`
checks the overrides. What cloud routines can and can't reach is in
`CLAUDE.md` ("Running as a cloud routine"); the probe behind it is `reference/cloud-access-probe.md`.
Run any process by hand with `/<skill-name>`, in Claude Code or OpenChamber (`.opencode/`, generated by `mise run opencode`); `hq-private/commands/collect-stats.sh` triggers the stats and GitHub snapshots.

Environment: every routine runs in **HQ Web Research**, which allowlists the sites they read (forums, platform
docs and blogs, github.com pages) but isn't meant for package installs. An entry that ever needs another one
says so with an **Environment:** line. When changing a routine's environment through the API, send the whole `job_config`; a partial one replaces it and drops the prompt and repos.

When adding a repo to the org, attach it to the routines too (the registry check will remind you).

## Event-driven workflows

These respond to events rather than a schedule, so they have no cadence entry. The shared admin workflows are in
[admin/](../admin/README.md).

- `hq-private/.github/workflows/notify-assignee.yml`: notifies the maintainer of hq issues ("Pinging the maintainer" in `AGENTS.md`).

## Adding a process

1. Write `.claude/skills/<name>/SKILL.md` with `agent: <persona>` and its outputs: PRs, hq issues, and a report path only if it needs an audit trail or an appendix.
2. Add a section to the cadence file with **Who:**, **When:** (UTC; the event, in `external_events.md`), **Output:** and **Report:**.
   One that another process starts, as a subagent in its routine, names it in **Started by:**.
   `node site/scripts/check-hq.mjs` says if anything is missing or disagrees with the skill.
3. Run it by hand twice and tune before scheduling it as a routine like the others.
