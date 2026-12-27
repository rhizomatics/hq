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
- `denenv1` repo at ssh://git@10.111.10.100:3022/barrsofcloak/devenv1.git
- `SERVER.md` from devenv1 server

## Goals

- Declutter hq
- Create a potentially reusable dev environment pattern for other open source devs
- Minimize the environment specific data that can be managed in a non-hq repo to smallest config possible
- Make it easier to review and improve the devenv1 as a result of being more productized
- Repeatable disposable development environments
- Make it easier to reuse HQ for anyone who has their own dev env and doesn't want to reuse this one


