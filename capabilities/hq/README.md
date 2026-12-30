---
title: HQ
summary: The management repo itself - policies, processes, personas and skills that run an org's products, with most of its assignments
status: active
requires: mise
checked: 2026-12-30, written from this HQ's files; not yet set up a second time, nor removed
---

# HQ

This repo, and the private one beside it. HQ is a capability like any other: something an org chooses to use, sets up, and
could stop using. Its skills hold most of the [assignments](../README.md#assignments), and any of them can go to another
capability that does the job better.

**Choose it when** one or a few people maintain several products and want agents to do the routine work to written policies.
**Don't** for a single repo: its own `AGENTS.md` and a few skills are enough.

- **Needs:** a GitHub org or user, and an agent that can run skills on a schedule.
- **Data:** all in git, and in the private repo's issues. Usage snapshots (`data/stats/`) can't be collected again, since
  GitHub keeps traffic for 14 days.
- **Next:** [setup](setup.md), [usage](usage.md), [remove](remove.md)
