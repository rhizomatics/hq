---
title: Create hq-devenv
summary: Segregate the devenv config, design and scripts from hq
status: proposed
lead: infra-lead
labels: infra
owner: jeyrb
started: 2026-11-26
dependencies: env-separation, selfhost-dev-environment
---
# hq-devenv


## Sources

Combine material from:

- hq
- `devenv1` repo at local forgejo server
- `SERVER.md` from devenv1 server

## Goals

- Declutter hq
- Create a potentially reusable dev environment pattern for other open source devs
- Minimize the environment specific data that can be managed in a non-hq repo to smallest config possible
- Make it easier to review and improve the devenv1 as a result of being more productized
- Repeatable disposable development environments
- Make it easier to reuse HQ for anyone who has their own dev env and doesn't want to reuse this one

## Design

- Incus based infra
  - HQ can be used without Incus, hq-devenv needs it
- Mise based tooling
  - Tool provision, including agents, `uv` etc
  - Dot files
  - fnox vault for secrets plus URLs, IPs, ports etc
- Incus Profiles used to define VMs and LXC containers
  - Profiles as YAML
  - Layered when practical to make more manageable
  - Optional 'sell by data' label for cleaning up experiments
- LXC Container by default
- incus-compose where OCI / Docker Compose required
- Declarative config for everything where possible
  - Minimize shell scripts, agent skills, documentary verbiage
- Separate VLAN
  - Internet access
  - Limited access to LANs, see #open-questions

## Projects

| Project    | Type        | Ownership |  Usage |
| `default`  | Platform    | Incus     | Nothing runs on this, used only for Incus mandatory use, e.g. common networks |
| `services` | Permanent   | Platform  | Long running, though disposable and recreatable, services |
| `stack`    | Permanent   | Platform  | Long running, though disposable and recreatable, target platforms and brokers |
| `previews` | Ephemeral   | Project Agents | On demand environments for UI previews / human acceptance testing |
| `experiments` | Undefined | Maintainer | Trials, one-offs and other experimental services |
| `testing`  | Ephemeral   | Project Agents | On demand automated test environments |


### Services
- IDE-first environment (`code-server`), Prompt-first environment (`openchamber`
- Home Page, `homer` (To Be Reviewed, possibly replaced with a SSG)
- Certificate Authority, `stepca`
- Shared `projects` volume for source code, mounted by `code-server` and `openchamber`

## Open Questions

- Access to 'test in prod'
  - Maintainer uses own boat to trial SignalK plugins, or home server for Home Assistant integrations
- mise bootstrap issues
  - Mise provides github client, needs github access for dotfiles repo
- Dotfiles location
  - `devenv` defined vs purely maintainer pref