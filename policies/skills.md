---
group: hq
summary: Policies and processes say what is done and why; skills only add what an agent needs to carry them out.
---

# Skills

Scope: HQ's policies, processes, skills, personas and the workflows and routines that run them.

## Policy

Each kind of content has one home. People read the policies and processes; a rule that exists only in a skill
is one nobody but the agent sees, and one a different agent or person wouldn't follow.

| Content | Home |
|---|---|
| A rule, standard or threshold, and its exceptions | `policies/` |
| What a process is for, its scope, when, who, output, report | its cadence entry in `processes/` |
| A rule every process follows (issues, PRs, reports, approvals) | `AGENTS.md` |
| How a persona thinks | `.claude/agents/<persona>.md` |
| Lists of sources, terms, platform changes | `reference/` |
| Setting up, using and removing a tool or environment | `capabilities/<name>/` |
| Which skill or service does each recurring job | `[assignments]` in `hq.toml` |
| Settings that code reads | `hq.toml`, `products.toml`, `community.toml` |
| Mechanical steps | a script ([Scripts over agents](scripts_over_agents.md)) |
| What only the agent doing it needs: commands, API quirks, order of work, output templates, traps met before | the skill |

- A skill reads as "carry out this process and check these policies", linking to them rather than restating them.
- The test for a line in a skill: would someone doing this by hand, or deciding whether it's right, need to know
  it? Then it belongs in a policy or the process entry. If it only helps an agent do it, it stays.
- Copying a rule so a skill stands alone is duplication: link to it, and say which part applies.
- When a skill and its policy or process entry disagree, the policy or entry is right, unless the skill was
  changed later and on purpose. Where it isn't clear, the maintainer decides.
- **Nothing runs without a process.** Every Claude routine, and every workflow in `hq` and `hq-private` apart from
  the shared admin ones, belongs to an entry in `processes/`. Every process has a workflow or a routine, or
  says it runs by hand.

## Exceptions

- Approval limits (what an agent may merge, post or change) may be repeated in a skill, since missing one is costly. The
  policy or `AGENTS.md` is still the source.
- Moving text isn't worth it for a line or two that nobody would look for elsewhere.
