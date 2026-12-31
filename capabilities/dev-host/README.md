---
title: Development host
summary: A Linux container on your own Incus server that holds the checkouts, tools and agents, reached from a browser or SSH
status: active
requires: incus, mise
checked: 2026-12-31, the scripts, on new Debian 13 and OpenChamber 2.12 containers and after an image upgrade, with mise 2026.12.18. The rest is from a working host
---

# Development host

The base that [code-server](../code-server/README.md) and [OpenChamber](../openchamber/README.md) are built on: repos, language tools, tests and agents live in a container on a
server you own, and the laptop or phone in front of you needs only a browser. Nothing from a repo runs on it.

**Choose it when** you want the same workspace from several devices, or don't want repo code running on a laptop.
**Don't** when one machine does everything: work on it directly.

Three scripts here do the common part, for a plain Linux container or an app image such as OpenChamber's: system packages, mise,
the GitHub login, dotfiles, tools and a commit signing key. What an app adds is in its own guide. Run them through
[`provision.sh`](setup.md#2-packages-mise-dotfiles-and-tools), again after anything that replaces the root disk.

- **Needs:** an [Incus](../incus/README.md) server (for an app image on Docker or Podman, [run the scripts by hand](setup.md#with-docker-or-podman)), and a host name that resolves to it.
- **Data:** the checkouts and the home directory, in the container's root disk unless given volumes of their own.
- **Next:** [setup](setup.md), [usage](usage.md), [remove](remove.md)
