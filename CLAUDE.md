@AGENTS.md

# Claude Code notes

Everything above is shared with other agents, and `AGENTS.md` is where new instructions go. This file only points to it
and holds what applies to Claude alone.

- Each persona's default model is `model:` in its `.claude/agents/` file (`researcher` is Haiku); a process's `**Model:**` overrides it, and its routine uses that.
- Personas are in `.claude/agents/`, skills in `.claude/skills/`; run a process by hand with `/<skill-name>`.

## Running as a cloud routine

Scheduled routines run in a cloud sandbox with every repo of the org attached, each cloned under
`/home/user/<repo>` (so `hq` and `hq-private` are siblings). Commit and push reports, docs, projects and
the registry (`hq.toml`, `products.toml`, `community.toml`) to `hq`, and private data and private reports (security
escalation) to `hq-private`, each on `main`.
A process whose output is a PR on `hq` (policy review, process audit) opens the PR instead of pushing to `main`. What works there:

- `gh api` REST calls scoped to a repo of the org: issues, comments, PRs, check runs, commits,
  releases, Actions runs, private security advisories, contents. Also `hq` issues.
- WebFetch and WebSearch, including github.com pages (e.g. discussions of any repo).

What doesn't, and what to use instead:

- **GraphQL** (`gh pr list`, `gh issue list`, `gh search`, discussions API) → use `gh api repos/...` REST.
- **Org's public repos, open discussions, security posture, traffic referrers/paths** → the latest
  `hq/data/stats/` snapshot (hq-stats).
- **Security alerts, private repos** → the daily private snapshot (see "Data you can't fetch live" in `AGENTS.md`).
- **Repos outside the org** (upstream platforms, other projects) → WebFetch their github.com pages.
- **Direct downloads** (`curl` to package registries, forums) → WebFetch the URL; download stats are already in `hq/data/stats/`.

If something you need is unavailable, say so in the report rather than guessing.
