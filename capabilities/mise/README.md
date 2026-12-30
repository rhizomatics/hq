---
title: mise and the fnox vault
summary: One tool for pinned tools, tasks and dotfiles on every machine, with an encrypted vault that agents reach only through a lease
status: active
checked: 2026-12-30, vault and leases followed from scratch with fnox 1.54.0 and age 1.4.0 on Linux, with dummy secrets. The rest is from working machines and mise's docs
---

# mise and the fnox vault

[mise](https://mise.jdx.dev) installs the tools each repo pins, runs its tasks, and keeps dotfiles and machine set-up in step.
[fnox](https://fnox.jdx.dev), by the same author, is the vault: secrets encrypted on disk, and mise tasks that let an agent use
production ones only while a person has opened a lease.

**Choose mise when** you use HQ's repos: their tools and tasks are defined for it ([standards](../../policies/project_standards.md)).
**Add the vault when** agents need a secret on that machine. Otherwise leave it out: no vault is the safest vault.

- **Needs:** macOS or Linux. For leases, `bash` and `ps` (package `procps`, missing from some containers).
- **Data:** config in `~/.config/mise`, shared through a private dotfiles repo. The vault and its keys are in `~/.config/fnox`, on
  each machine separately and in no repo.
- **Rules:** [Secrets](../../policies/secrets.md). This is one way to meet them.
- **Next:** [setup](setup.md), [usage](usage.md), [remove](remove.md)
