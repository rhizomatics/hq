---
group: general
summary: "One AGENTS.md at each repo's root: HQ's block, then only what is particular to the repo. No CLAUDE.md, symlinks or copied agents."
---

# Agent instructions

Scope: every repo in `products.toml` apart from `hq` and `hq-private`, which hold HQ's own (`AGENTS.md` there).

HQ is where agents working on a product find the org's rules: its policies, and [Development](./development.md) above
all. A repo's own instructions add only what is particular to it, so they stay short, true for any contributor, and
don't drift from HQ.

## The file

- One `AGENTS.md` at the repo's root, a real file rather than a link. Claude Code reads it when there's no `CLAUDE.md`
  (2.1.277 or later; checked on 2.1.340 on 2026-12-26), and so do most other agents.
- No `CLAUDE.md`: Claude Code follows it in place of `AGENTS.md` where both exist. Only something that applies to
  Claude Code alone justifies one, and then it holds `@AGENTS.md` and that.
- A folder with rules of its own gets an `AGENTS.md` of its own. Agents load it when they work there.
- A file the product itself hands to an agent is part of the product, not agent instructions, and is left as it
  is: signalk-datalab-plugin's `notebooks/CLAUDE.md`, which its in-browser assistant reads, and `agent/CLAUDE.md`.

## HQ's block

`AGENTS.md` opens with a block between `<!-- hq:begin -->` and `<!-- hq:end -->`: generated in `hq` for each product
line (`lines/<line>/agents.md`, by `mise run line-pages`), and copied in by `sync-admin`, which creates `AGENTS.md`
where a repo has none. It says the repo is run from HQ and links the policies that apply. Change it in `hq`, never in
the repo.

## What goes below it

Only what is particular to the repo, and that an agent couldn't soon work out from its code and config:

- What the product is, in a sentence or two, where its name doesn't say.
- Promises and boundaries the code must keep, with the test that guards each: signalk-cli's "no pyarrow dependency",
  updates2mqtt's separable `oci/` package.
- Test traps: what a test needs that isn't obvious, such as a binary from `mise install`, a Docker daemon, or a flag.
- How to check it against a running instance: which development instance, how to start it, and the names its `.ha-repl`
  plugin adds ([Development](./development.md#checking-against-a-running-instance)).
- Commands that differ from the [standard ones](./development.md#standard-commands), and generated files with their
  source ("the site is built from `README.md`: edit that, not `site/src/`").
- Where the repo's own knowledge lives and when to update it, such as appliance_autonotify's record of what each
  integration really reports.
- Product terms an agent would get wrong, such as supernotify's config words that stay English in Italian.

## What doesn't

- Generic advice on how to think, plan, code or ask: current models don't need it, and it costs every session context.
  It was taken out of autoarm, remote_logger and supernotify in December 2026.
- Lists of the standard tools and commands, or any rule an HQ policy already makes. Where one needs pointing out, link
  the policy.
- Walkthroughs of modules and data flow that the code shows. Why the code is the way it is goes in the developer docs,
  where people read it too ([Design](./design.md#decisions)), and `AGENTS.md` links it.
- Numbers that live in config, such as coverage floors and supported versions.
- A title, or a sentence saying what the file is for.
- The maintainer's own environments: no hosts, accounts, tokens, leases or vault commands. How the maintainer's agents
  reach production is private, and lives in `hq-private` (`reference/diagnostics.md` and its `diagnostics` plugin).

## Not in an agent's memory

Decisions, rules and how-tos never live only in an agent's own memory (Claude Code's, OpenChamber's or any other): nobody
reviews it, and agents on other machines and other tools never see it. Put them where the next agent will read them, by pull request:

- true of one repo: its `AGENTS.md`, or its developer docs
- true of a product line or every product: an HQ policy
- how to use a tool or environment: its guide in `capabilities/`, with the owner's own values in `hq-private`

When the maintainer corrects an agent, fix the guidance that misled it. Memory is only for a person's own preferences about how
an agent works with them.

A rule found in one repo that's true of its whole line, or of every product, moves to an HQ policy, and leaves the repo.

## Claude Code settings

- `.claude/settings.local.json` is gitignored. Accumulated "always allow" permissions go there and
  stay on the maintainer's machine.
- `.claude/settings.json` is committed only for deliberate, project-wide items: hooks, and
  optionally the repo's own dev commands (`npm run *`, `uv run pytest *`, ...). No local paths,
  one-off commands or broad rules like `git add *`, `pip install *` or `python3 -c *`; project
  permissions apply to every contributor who opens Claude Code in a clone.
- Don't gitignore all of `.claude/`: that also blocks shared settings and skills.
- No committed agent memory (`.claude/agent-memory/`), and no copies of shared agents or skills. One that more than
  one repo would use goes in the org's agent plugin marketplace (`<org>/agent-plugins`), from the repo it belongs to.
  The
  marketplace also holds generated copies of its skills, for agents that can't follow it to the tools' repos. HQ's reviews
  ([processes](../processes/)) cover what a per-repo reviewer would.
