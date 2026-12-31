---
title: OpenChamber
summary: A web and phone workspace for running agents across every repo, with parallel sessions, schedules and notifications
status: trial
requires: dev-host
checked: 2026-12-31, upgraded from 2.12.0 to 2.12.1 on Incus, and HQ's configuration tested. The commands that create the container, and all those for Docker and Podman, are from the docs and an inspected container, not run
---

# OpenChamber

[OpenChamber](https://docs.openchamber.dev) runs agents on a server and shows them in a browser or a phone app. It is built
on OpenCode, and can run Claude through a Claude subscription.

**Choose it when** most of the work is done by agents, you follow it from several devices, or many sessions run at once.
**Choose [code-server](../code-server/README.md) instead** for editing by hand.

- **Needs:** somewhere to run a container (Incus, Docker or Podman); its container is then made a
  [development host](../dev-host/README.md), with that guide's scripts:
  one command on Incus, [by hand](../dev-host/setup.md#with-docker-or-podman) on Docker or Podman.
  HTTPS to reach it from other machines.
- **Agents:** reads HQ's `AGENTS.md` and `.claude/skills/`, but not `.claude/agents/`. HQ generates `.opencode/` for it
  (`mise run opencode`).
- **Data:** under `/home/openchamber`; [setup](setup.md#1-volumes) lists what must be a volume. Anything else is lost when the
  container is replaced, which is how it's upgraded.
- **Leaving:** nothing of HQ's is kept only here. [Remove](remove.md) lists what to clean up.
- **Next:** [setup](setup.md), [usage](usage.md), [remove](remove.md)
