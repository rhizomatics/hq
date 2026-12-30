---
title: Development host
summary: A Linux container on your own Incus server that holds the checkouts, tools and agents, reached from a browser or SSH
status: active
checked: 2026-12-30, moved from a procedure written from a working host; not followed again from scratch
---

# Development host

The machine under [code-server](../code-server/README.md): repos, language tools, tests and agents live in a container on a
server you own, and the laptop or phone in front of you needs only a browser. Nothing from a repo runs on it.

**Choose it when** you want the same workspace from several devices, or don't want repo code running on a laptop.
**Don't** when one machine does everything: work on it directly.

[OpenChamber](../openchamber/README.md) doesn't need this one, since it comes as an image that is its own host. The
sections on [`/tmp`](setup.md#gotchas-worth-knowing-before-you-hit-them), [mise](setup.md#2-mise-for-consistent-tooling)
and [a headless browser](setup.md#3-a-headless-browser-for-an-agent-to-drive) apply to both.

- **Needs:** an [Incus](https://linuxcontainers.org/incus/) server, and a host name that resolves to it.
- **Data:** the checkouts and the home directory, in the container's root disk unless given volumes of their own.
- **Next:** [setup](setup.md), [usage](usage.md), [remove](remove.md)
