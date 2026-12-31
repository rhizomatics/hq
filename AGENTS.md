# HQ

Management and administration hub for an open source organisation: the GitHub org and its human
maintainers are set in `hq.toml` (`[org]`). Agents do routine work; the maintainers decide. No product
code here, apart from the public site that publishes it (`site/`).

This file is the canonical instruction file for every agent. Agent-specific notes live in thin files that
point here (`CLAUDE.md` for Claude Code).

## Names used in these docs

The docs name roles, not the org. Each resolves through `hq.toml` and `products.toml`:

- **the org**: `[org].github`, written `<org>` in commands and paths (`gh api repos/<org>/<repo>`).
- **the maintainer**: the first of `[org].maintainers`, written `<maintainer>` in commands. Issues
  and PRs opened by agents are assigned to them.
- **`hq`** and **`hq-private`**: the repos `[org].hq_repo` and `[org].private_repo`, checked out side by side
  (locally and in scheduled runs). Paths written `hq-private/...` in any hq doc mean that checkout.
- **the site**: the public HQ site at `[org].site_url`.
- **areas** and **labels**: the product line slugs (`[lines]` in `hq.toml`), and `[labels].sources`.

Three words for what surrounds a product, used only in these senses:

- **product**: one thing users install or visit, with one roadmap and one release cadence: a table in
  `products.toml`, keyed by its slug (usually its repo's name). Built in one or more **repos** (`repos`); each
  repo belongs to exactly one product. Counted as a product unless it's on an `org` line, `public = false`,
  `experimental` or archived (`policies/products.md`).
- **product line**: the heading products are listed under (`[lines]` in `hq.toml`): `homeassistant`, `signalk`,
  `picoware`, `mqtt`, `hq`, and `org` for the org's own sites and HQ itself (`kind = "org"`: page views only,
  never counted as products). A line's slug is also its hq issue area.
- **artefact**: how a product is delivered (`artefacts.<name>`): a package on a registry, a release asset, a
  website. Its distribution is one of `[distributions]` in `hq.toml`, published as
  `policies/distributions/<distribution>.md` says.
- **platform**: what a product is built *for* and runs inside, made by others: Home Assistant, SignalK, MQTT
  brokers, or as bare as Linux or an ESP32 (`[platforms]` in `hq.toml`). Set by `platform`: a line's default,
  overridden per product or artefact. Its releases and changes are watched by the platform review; its
  conventions are the `*-alignment` policies; its packages are in `security_watch`. Say "platform", never
  "ecosystem", for this.
- **community**: projects other people build *on* one of our products: plugins, cards, packages that depend on
  ours; also projects that support ours and are supported by them, and ones we recommend using with ours. Listed in
  `community.toml` with the product (`extends`) and how they relate to it (`relation`). Their stats are shown apart and never
  counted in the org's totals.

"Ecosystem" appears only as a package manager's own term (Dependabot's `package-ecosystem`, the advisory
API's `ecosystem = "npm"`).

HQ is those two repos:

- **`hq`** (this repo, public): the static docs — processes, skills, personas, policies, reference,
  projects, the repo registry and process reports (`reports/`). Anything here is published; never put private data
  in it: security findings, alert details, data from private repos, or anything personally identifying. (Traffic referrers and popular paths are
  public for this org: hq-stats publishes them, `[stats] traffic_sources` in `hq.toml`.)
- **`hq-private`** (`../hq-private`, private): only what is private data — the security report, private data
  snapshots (the last 30 days) and the workflow that collects them, private reference notes, the maintainer's own
  dev environment, and the
  **issues** that are the maintainer's to-do list. "hq issue" always means an issue in `<org>/hq-private`.

## Layout

- `hq.toml`, `products.toml`, `community.toml` — the registry: the org settings above, product lines, platforms and distributions (`hq.toml`); every product, its line, repos and artefacts (`products.toml`); community projects and blogs (`community.toml`). Read through hq-stats' `loadConfig`. Source of truth for all processes; update `products.toml` when a repo is added, renamed or starts publishing somewhere new.
- `projects/` — one folder per status: `active/` in progress, `ongoing/` background work done as products are touched, `blocked/` waiting on something (with `blocked:` saying why), `hold/` started but paused by choice, `ready/` drafted and waiting to start, `proposed/` ideas not started, `done/` finished, `shelved/` rejected or postponed indefinitely. Format, task tags (`@agent`/`@pair`/`@human`) in `projects/README.md`; the site's project list is generated from each file's folder and `summary:`.
- `processes/` — recurring routines, one file per cadence (`daily.md` … `quarterly.md`): when, persona, environment, output. The site's process list (the schedule) and each persona's **Runs** in `team.md` are generated from them.
- `team.md` — who owns what, character, handoffs between personas, disagreements.
- `admin/` — shared repo admin for every product repo: caller templates, `sync-admin.sh` (`mise run sync-admin`) and the shared
  `labels.yml` ([admin/README.md](admin/README.md)). The reusable workflows they call are in `.github/workflows/reusable-*.yml`;
  repos pin them to an hq release (`vX.Y.Z`). The `.github` repo holds only the main website and the org's profile and
  SECURITY.md.
- `.claude/agents/` — personas: `pm`, `project-assistant`, `architect`, `infra-lead`, `marketing`, `tech-writer`, `auditor`; plus `researcher`, a cheap fast model for farmed-out gathering. Each has a default model (`model:`), which a process may override (`processes/README.md`).
- `.claude/skills/` — one skill per process.
- `.opencode/` — generated for OpenCode and OpenChamber, which don't read `.claude/agents/`: each persona, and a `/<skill-name>` command that runs its process as that persona, on its model, in a session of its own. Never edit it: change the source and run `node site/scripts/build-opencode.mjs` (`mise run opencode`).
- `strategies/` — the maintainer's strategy for each product line, `<line>.md` named by its slug: long-term direction,
  including what won't be done. Published on the site and linked from the line's page, which opens with the line's
  `summary` from `hq.toml`. Still thin; more to come at org level.
- `policies/` — the maintainer's cross-project policies (e.g. supported Python versions), each with its scope and exceptions, including `project_standards.md` (the baseline every product repo should meet: tooling, cooldowns, shared admin workflows, Dependabot shape) and `distributions/` (how each kind of artefact is published, one policy per `[distributions]` entry). Processes check repos against them; format (including the `summary:` the site's policy list shows) in `policies/README.md`.
- `capabilities/` — tools and environments an HQ can use (HQ itself, Incus, mise with the fnox vault, step-ca, a development host, code-server, OpenChamber), one folder each: `README.md` (when to choose it), `setup.md` (first time), `usage.md` (everyday use, upgrades, traps) and `remove.md` (cleaning up). Read them before setting one up, changing, upgrading or removing it; generic only, with the owner's own values in `hq-private/reference/capabilities/`. Format in `capabilities/README.md`. HQ itself is one. `[assignments]` in `hq.toml` says which skill or service, of which capability, does each recurring job.
- `reference/` — lookup material for processes: `project_tooling.md`, how machine config is kept and synced (`dotfiles.md`), forums to watch (`*_discussion.md`) and per-product problem phrases (`topic_terms.md`). Home Assistant changes still to act on are a project, `projects/blocked/hass_platform_changes.md`.
- `.mise/tasks/` — the tasks (`mise run <name>`), one file each: thin wrappers of scripts that also run without mise. They're for people and for other scripts. Agents run the script itself (`python3 scripts/…`, `node site/scripts/…`), locally as well as in scheduled runs: mise installs tools first, and the cloud sandbox's network policy blocks some of their hosts.
  `checkout`, `repo-health` and `sync-admin` work on the maintainer's local checkouts of every repo, under
  `$HQ_WORKSPACE` (default `~/Projects`) in a folder per product line (`dir` in `hq.toml`); not for scheduled runs.
- `brand/` — the org's own icon and logo, shown on the site; `assets/` — HQ the product's, used where the org has none, and its badges (`policies/branding.md`).
- `site/` — the public HQ site (Astro Starlight), built by
  `.github/workflows/site.yml` when something it publishes has changed: the docs above, public reports, and a Usage section per component
  from the snapshots in `data/stats/` (the pages are [@rhizomatics/hq-stats](https://github.com/rhizomatics/hq-stats)'s, configured by `[stats]`). Org name, URLs and product line headings come from `hq.toml` and `products.toml` via
  `site/src/lib/hq-config.mjs`. `scripts/sync-content.mjs` publishes docs and reports and fails on
  anything that looks private;
  `scripts/build-design.mjs` gathers RFCs, roadmaps and design principles for the Design Process and RFCs pages;
  `scripts/build-community.mjs` reads the community blogs' feeds for the Community page (its projects and their figures come from hq-stats' `stats.json`);
  `scripts/build-releases.mjs` builds the Releases page from the last month's releases and the daily digest's summaries.
  the Operations › Deployments page reads each public repo's Actions state from hq-stats (`actions` in `stats.json`,
  workflow kinds in `hq.toml`'s `[stats.actions]`);
  `scripts/collect.mjs` runs the ones that call APIs, from `.github/workflows/collect.yml` (add a new one to its `JOBS`), and
  `scripts/fingerprint.mjs` decides whether there's anything to build. Run the site locally with
  `mise run preview-site`.
- `data/stats/` — daily usage snapshots, public data only, written by `hq-stats collect` from
  `.github/workflows/collect.yml` (committed; GitHub traffic is lost after 14 days otherwise). Besides usage, each
  holds the org's public repos (`org_repos`) and, per repo, open issues by type and the oldest of each, open
  discussions (who last spoke, as their association with the repo), top referrers and popular paths
  (`traffic_sources`), public security posture (`security`, never alerts) and the last month's releases
  (`releases`, what `/release-digest` works from); the format is
  hq-stats' `docs/data-format.md`.
- `data/releases/summaries.json`, `data/community/feeds.json` — written by `/release-digest`: its summary of each release, and
  saved copies of the community blogs' feeds, for the Releases and Community pages.
- `data/legacy/` — frozen history from before the snapshots held it: HACS downloads (used by the site) and GitHub
  traffic referrers and paths, 2026-10-14 to 2026-12-12 (`traffic-sources-history.json`).
- `scripts/` — HQ's scripts that aren't the site's (`adoption_diff.py`, `handoffs.py`, `outside_prs.py`, and two run weekly: `delete_merged_branches.py` by `branches.yml`, `resource_report.py` by `resources.yml`). Reusable code best shared goes in a public
  package instead: HQ Ops (Python) or hq-stats (Node only).
- `hq-private/commands/` — helper shell commands for the maintainer.
- `hq-private/reference/` — private reference notes (e.g. the real-world test environments).
- `hq-private/environments/` — `devenv.py` (disposable dev environments on Incus) and the maintainer's own site,
  `jeyrb/`.
- `reports/<area>/` — process outputs, public: `current.md` for a rolling report (daily and weekly routines), dated files for a snapshot (`YYYY-MM.md` monthly, `YYYY-Qn/` quarterly; daily and weekly ones from before 2026-11-26 too). Moved from `hq-private` on 2026-12-21.
- `hq-private/reports/<area>/` — the reports that are private data (security escalation's only).

## House values

- The maintainer's time is the scarcest resource. Bring decisions, not raw data; rank, and say what's needed from whom.
- Honest over impressive: say when data is thin, a guess is a guess, or a finding is a false positive.
- Small-org sized: prefer the cheapest change that removes the problem; no process for its own sake.
- Users first: people waiting on us, then contributors, then everything else.
- Voice in anything public: practical, understated, technically credible.
- Personas see things differently on purpose. Hand findings to the right role and surface disagreements (see `team.md`).

## Working rules for agents

- Read freely across `<org>/*` with `gh`.
- **Reports are an audit trail or an appendix.** A process's output is its PRs and hq issues. A report (`reports/`)
  is only an audit trail (that the process ran, what it found and handed over, for the next run to compare with) or an
  appendix to those PRs and issues (the evidence and drafts they link to). The `- **Report:**` line of its entry in
  `processes/` says whether a process keeps one; without one, don't write one.
- Reports are the detailed record for drill-down; assume nobody reads them. Anything the maintainer must do reaches them only through GitHub: an hq issue, or a PR when the action is reviewing a change (see "Issues and PRs"). Either one links back to the report section with the detail (drafts, evidence). A report item that needs the human and has no issue or PR link is a bug.
- **Report visibility.** Reports are public: they go in `hq` under `reports/<area>/` and the site publishes them.
  Write them for a public reader. A report goes in `hq-private/reports/<area>/` only when it is private data
  itself (data from private repos, security detail that public repos hide, anything personally identifying), and its
  process says so with the reason (`- **Report:** private (<reason>)`; see `processes/README.md`). A public report
  never holds private data, even in passing: put that detail in the hq issue, or the security report, and link to it.
  Public GitHub handles and threads are fine; real names, contact details, locations and anyone's own infrastructure
  aren't.
- **Rolling reports.** A process whose `- **Report:**` line says `rolling` keeps one file,
  `reports/<area>/current.md`, and rewrites it each run with `updated: YYYY-MM-DD` in its frontmatter.
  Git history is the archive and the audit trail: compare with the last version (`git show HEAD:<path>`, or
  `git log -p -- <path>` further back), never with a dated file. Commit and push the report before filing or
  commenting on issues, and link its sections at that commit
  (`https://github.com/<org>/hq/blob/<sha>/reports/<area>/current.md#<anchor>`; `hq-private` for a private report),
  since the next run
  rewrites them. When one run turns up more detail than belongs in the rolling report (a deep investigation, a
  long incident write-up), the persona may also write a one-off `reports/<area>/YYYY-MM-DD-<topic>.md`
  and link it from `current.md`: its own judgement, not a schedule. A `snapshot` report is a new dated file each run, kept for periodic audits and the monthly and
  quarterly reviews.
- Keep reports short and compare with the previous one (the last version of a rolling report); say what changed, not what's the same. **Daily reports**: a quiet day is one or two lines; otherwise a headline, the action items (each with its hq issue link) and then only the detail those items need. No lists of sources checked or unchanged tables unless something failed or changed; data gaps are one line each.
- **Check what's been decided first.** Before proposing or building a change to what a product does, read its design
  principles, roadmap (rejected items included) and any RFC for that area, and use the names its docs use. Where decisions
  are written down, and how, is "Decisions" in `policies/design.md`.
- **Strategies** guide judgement: where a product line has one (`strategies/<line>.md`), weigh priorities, roadmap
  items, project ideas and platform opportunities against it, and say so when a proposal runs against it. Treat it as
  direction, not a rule; only the maintainer changes it.
- Fix what an agent can fix (hq reference files, `products.toml`, docs) in the same run, or as a PR for product repos, instead of listing it as a to-do.
- **Scripts over agents** (`policies/scripts_over_agents.md`): never hand-edit a generated list; change its source. Run `node site/scripts/check-hq.mjs` after changing processes, skills, personas or projects. Mechanical work you find yourself repeating each run is a candidate for a script: say so in your report.
- Decisions, rules and how-tos go in the repo's docs, a policy or a capability guide, never only in an agent's memory
  (`policies/agent_instructions.md`).
- When working a project, update its **Log** and task checkboxes in the same session.
- Farm out bulk gathering (the same query across many repos, fetching many forum threads, release notes or search results) to the `researcher` subagent. Give it the exact sources, fields and date range; keep ranking, judgement and drafting in your own persona.
- Handoffs: when a finding belongs to another persona (see the table in `team.md`), hand it off the same way as
  any other handoff, immediately — file or comment on an hq issue per "Handing off to a persona" below, not just a
  mention in the report. Note it in the report ("Handed off: ... → hq-private#NNN") for the trail. At the start of
  each run, `python3 scripts/handoffs.py <persona>` lists the open handoffs naming you: carry them out first, and say in your
  report which you picked up.

## Data you can't fetch live

Some data needs credentials or APIs that scheduled runs don't have. A GitHub Actions job in hq-private
(`collect-github.yml`, running `hq-stats collect --private`) snapshots it to `hq-private/data/github/YYYY-MM-DD.json`:
security alerts (with the advisories they cite), advisories for `[[security_watch]]` packages, and the org's private
repos. Read the latest snapshot and say which
date you used. Everything public is in the latest `hq/data/stats/` snapshot, from hq-stats: the org's public repos
(`org_repos`), open discussions, security posture, traffic referrers and paths, and download stats.
If something you need is unavailable, say so in the report rather than guessing.

## Issues and PRs

**Issues in `<org>/hq-private` are the human to-do list.** Anything only the maintainer can do — decide, approve, merge, release, reply where agents can't post, change GitHub/cloud settings, dismiss alerts — becomes an issue there, assigned to the maintainer, linking the report section it came from. A "needs the maintainer" item that exists only in a report or project file doesn't count; file the issue in the same run and link it from the report. Where a skill says to file an issue but the fix is a change an agent can build, a PR is often the better vehicle: see below.

**PRs are how agents deliver changes.** Code, docs and config changes in product repos are built by an agent on a branch and opened as a PR. When reviewing and merging is all the maintainer has to do, the PR is the to-do: assign it to the maintainer (`gh pr create --assignee <maintainer>`), put the why and the report link in its description, and skip the hq issue. Add an hq issue only when there is also a decision or a non-PR step, and link the two. Before opening one that changes a policy, process, skill, guide or what a product does, have a fresh subagent review the branch ("Before opening one" in `policies/design.md`; on trial, in `hq` and Supernotify only). Keep each PR to one repo and one theme; the same change to many repos goes out three repos at a time ("The same change in many repos" in `policies/development.md`). Agents open PRs as the maintainer, and GitHub refuses a review request from a PR's own author, so never request one: assigning is what puts it on the maintainer's list (GitHub's "Assigned to you" pull requests). Agents merge a PR only once the maintainer has approved that in an hq issue; `/dependabot-sweep` has standing approval for Dependabot PRs.

**One issue per action, named so the notification says it all.** An issue is one specific thing the maintainer must do, and its title says what and, when it's time-sensitive, by when: `homeassistant: reply on WTH "Notifying people is hard" by 2026-11-24 (frontend wants mockup feedback)`, not `homeassistant: forum replies`. Never keep a standing issue for a routine (no `<area>: reply to waiting users`, `<area>: forum replies`, `<area>: review waiting PRs`): items added to one arrive as edits nobody is notified about, under a title that doesn't say what's new or urgent, and get missed. The body opens with one line on why it matters and why now, then links the thing to act on and its draft or report section. Group items in one issue only when they're the same action done in one sitting (the same dependency bump across repos, the alerts on one package, the settings commands from one review); never mix areas or projects, and split past ~8 checklist items.

**Before filing, search** open hq issues with the same labels; if one already covers the same action, comment on it with what's new rather than duplicating. Tick or close items an agent can verify as done, with a comment saying how.

**Pinging the maintainer.** Issues are filed as the maintainer, and GitHub doesn't notify you of your own actions, so `hq-private/.github/workflows/notify-assignee.yml` re-assigns them as `github-actions[bot]` to make it ping. A new issue assigned to the maintainer pings by itself. A comment pings only if it contains the line `<!-- hq:needs-action -->` (hidden when rendered): add it when the comment asks the maintainer for something new (a new checklist item, a question, a decision, a blocker) and leave it off progress notes, ticks and closing comments. Editing an issue's body never pings, so when you add something to an existing issue, also post a flagged comment saying what.

**Handing off to a persona.** An hq issue for work only another persona's judgement can settle — filed by whichever
persona found it, the moment it finds it, whether that's a maintainer decision (`/decision-check`) or a finding in
its own report — isn't the maintainer's to-do, so it breaks the rule above: leave it unassigned — never pass
an assignee — labelled `handoff` plus the usual source and area labels, its body starting `<!-- hq:handoff <source>
<persona> -->` naming who it's for. The `handoff` label is the check against assigning it out of habit: an hq issue
that is not the maintainer's to-do always carries it and never carries an assignee, whatever else is true of it.
Unassigned, it never pings you. Every persona lists the open issues naming it (`python3 scripts/handoffs.py <persona>`, which
reads the marker; `gh search` doesn't work in cloud routines) at the start of each run, before its own work; carries
it out, comments on both issues, and closes the handoff. If the handoff grew out of an hq issue that asked the
maintainer a question (a decision issue), close that source issue in the same action: the decision is answered, and
the remaining work now lives only in the handoff, not in both. A persona that runs monthly would leave a handoff
waiting weeks, so the daily `/decision-check` hands any 2 days old or more to its persona as a subagent ("Handoffs"
in `team.md`).

**Handing off to a machine.** Work that only a session on a particular machine can do (a host's own containers, a vault
that is only there) goes to it the same way, so that nobody has to carry messages between sessions: the marker names the machine,
`<!-- hq:handoff <source> @<machine> -->`, with the name its owner uses for it. Ask for one thing, with the exact commands and what to
report back. At the start of a session, `python3 scripts/handoffs.py @<machine>` lists its own. A machine can also be set to
[pick them up by itself](capabilities/hq/usage.md#messages-between-machines), only to look and report. **Agents post as the
maintainer, so a comment is never proof of approval** for anything that deletes, restarts, or changes access or
secrets: ask the person in the session. While one waits for them it's their to-do, and may be assigned.

**Labels:** one source (`[labels].sources` in `hq.toml`) and one area (a line slug from `[lines]`), plus `handoff`
when the issue isn't the maintainer's to-do (see "Handing off to a persona"). Title: `<area>: <specific action>`,
e.g. `homeassistant: upgrade aiohttp in supernotify for CVE-2026-1234`.

**Waiting threads and PRs** (an unanswered support thread, a forum post worth replying to, a PR needing a decision) each get their own issue, per the rule above: `<area>: reply to <repo>#123 (<what they need>)`, `<area>: decide on <repo>#45 <feature>`. Close it, saying how, once the thread is answered or the PR merged or closed. A PR whose only step is review and merge doesn't need one: the PR is the to-do.

**Never, without approval in the hq issue:** comment on, label or close items in product repos, post to forums, change GitHub/cloud/DNS settings or secrets, merge. Once the maintainer approves in the issue, an agent may carry it out and close the issue. Standing exception: `/dependabot-sweep` may merge, close, rebase and comment on Dependabot PRs within `policies/dependabot_merges.md`.
