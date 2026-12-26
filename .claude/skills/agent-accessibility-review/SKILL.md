---
name: agent-accessibility-review
description: Monthly review of how well the org's repos and docs work for AI agents — both agents developing the code and agents helping end users install and configure it — with suggested improvements.
context: fork
agent: architect
---

# Monthly agent accessibility review

Two audiences: **contributor agents** (an agent working in the repo) and **user agents** (an agent
helping someone install, configure or troubleshoot the project from its docs).

## Checklist per repo in `products.toml`

Contributor agents:
- `AGENTS.md` as `policies/agent_instructions.md` asks: a file at the root, HQ's block current
  (`sync-admin.sh --check`), no `CLAUDE.md` or links, and below the block only what's particular to the repo and
  still true of it (commands that differ from the standard ones really differ, paths exist). Anything the policy
  says doesn't belong there is a finding; a rule true of the whole line is a handoff to move it into HQ.
- One-command dev setup and test run; tests runnable without real hardware/services (fixtures,
  devcontainer, `ha-repl` for HA repos), as `policies/development.md` says.
- `.claude/` holds only what that policy allows; no stale or contradictory instructions.
- For a Home Assistant or SignalK repo, the development instance to check behaviour against is named, and
  nothing private is (`policies/agent_instructions.md`).

User agents:
- Docs site publishes `llms.txt` (and ideally `llms-full.txt`) — check `https://<CNAME>/llms.txt`.
- Configuration documented as complete, copyable examples (YAML/JSON) with every option, types and
  defaults; error messages in docs match the code.
- Project listed in the org's agent plugin marketplace (`<org>/agent-plugins`, if it has one) where a skill/plugin makes sense (e.g. a config-helper skill for supernotify, a SignalK plugin skill), and the listing is current. Include opportunities for new plugins in this marketplace
- Machine-readable metadata accurate: repo description/topics, `hacs.json`, `package.json`
  `signalk` keywords, pyproject classifiers/URLs.

Score each repo per item ✅ / ⚠️ / ❌ and keep the scoring consistent with last month's report
in `reports/agent-accessibility/` so progress is visible.

## Output

`reports/agent-accessibility/YYYY-MM.md`: a matrix (repos × checklist), changes since last month,
then the top 5 improvements ranked by value/effort with concrete content (e.g. a drafted AGENTS.md
section, an `llms.txt` docs plugin config to copy from the repo that already has one). Build the
improvements as PRs and file anything needing a decision as an hq issue, per "Issues and PRs" in
`AGENTS.md`.
