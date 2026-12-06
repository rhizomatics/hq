---
title: Home dev environments on Incus
summary: Disposable, recreatable dev and test environments on the home Incus server, defined as code, for previews, end-to-end tests and agents' own exploration
lead: infra-lead
owner: jeyrb
productline: homeassistant, signalk, mqtt
programme: env-separation
labels: infra, testing
---

# Home dev environments on Incus

Phase 2 of [environment separation](../active/env-separation.md), on the home Incus dev server (devenv1, up since
2026-12-06). Everything on it is dev: it can be changed, broken, removed and recreated at will. The goal is that
nothing on it is precious, because every environment can be rebuilt from definitions kept in git, and config
can't drift because environments are rebuilt regularly.

## Goal

Three kinds of environment, all created and destroyed by one command each:

1. **Shared dev stack:** a connected Home Assistant, SignalK server and MQTT broker that run together, for
   product previews and end-to-end testing across them. Long-running, but thrown away and recreated on a
   schedule, so its config is always what the definitions say.
2. **Controlled test environments:** the same pieces at pinned versions and seeded state, created on demand for
   a test run or release check and destroyed after, so every run starts from the same place.
3. **Ephemeral environments:** for the maintainer or an agent to explore or diagnose something, with no
   approval needed, and cleaned up automatically if nobody does it by hand.

## Context

What's there now was made by hand on 2026-12-06 and is the starting point, not the design. Details are in
hq-private's `reference/diagnostics.md`:

- An EMQX broker in an app container, with its credentials in `dev-*` fnox profiles.
- The supernotify preview in a Debian system container, running the repo's own `preview/compose.sh` under podman.
- A few instances made by hand for other work, some of them connected to the home LAN.

The dev machine's Incus client certificate has full admin on devenv1, including those instances.

[AWS Environments](aws-environments.md) lists the same kinds of environment (sandboxes, clean test environments)
in AWS. Home first is cheaper and needs no AWS accounts; that project then decides what, if anything, moves or is
duplicated in AWS. [Platform beta builds](platform-beta-builds.md) could use a controlled environment pinned to a
platform beta.

## Questions to decide

Each with a recommendation; the maintainer decides.

- **Definition tooling.** Options: plain Incus YAML (profiles, instance and network config) applied by a script;
  OpenTofu with the Incus provider; cloud-init for what runs inside. Recommended: OpenTofu if
  [AWS Account Segregation](../active/aws-migration.md) picks it as its IaC tool (still open there), so both use one
  tool; otherwise Incus YAML and a script, the cheapest thing that recreates an environment.
- **Isolation unit.** Recommended: one Incus project per environment, with its own bridge network. Deleting the
  project removes everything in it, and Incus can trust a certificate for named projects only.
- **Where definitions live.** Recommended: hq-private `environments/` to start (they name the home network's
  shape, if not its addresses), with addresses and credentials in fnox as now.
- **Broker, HA and SignalK config.** EMQX config and users from its config file or data import, HA from a seed
  script like supernotify's `preview/seed.py`, SignalK from its settings files. Credentials generated at creation
  and written to the `dev-*` fnox profiles, which agents can write unattended.
- **Product previews.** Either each product repo keeps its own compose preview and points it at the shared stack's
  broker and SignalK, or the shared HA loads several products at once. Recommended: keep per-product previews
  (they test one checkout) and use the shared stack for cross-product end-to-end tests.
- **Agent rights.** Recommended: a restricted Incus certificate for agents, limited to the shared stack's project
  and the ephemeral and test projects, so agents can't touch the instances made by hand. The
  maintainer's certificate stays admin.
- **Rebuild cadence.** Recommended: weekly for the shared stack, plus on demand, with a smoke check after each.

## Plan

- [ ] @pair Decide the questions above (record each in **Decisions**)
- [ ] @agent List what each of devenv1's current instances is for, and which become part of the shared stack or
  can go (ask about any not made by an agent)
- [ ] @pair Define the shared stack (HA, SignalK, EMQX) as code: project, network, instances, broker listeners,
  users and ACL, HA seed, SignalK config; `create` and `destroy` commands
- [ ] @pair Create it from scratch, replace the hand-made broker with it, and update `reference/diagnostics.md` and
  the fnox profiles
- [ ] @pair Smoke check (HA API up, SignalK delta stream, MQTT publish/subscribe round trip) and a scheduled rebuild
- [ ] @pair Controlled test environment: pinned versions and seed, created and destroyed per run; first user the
  supernotify end-to-end tests
- [ ] @pair Ephemeral environment command, with an expiry label and a cleanup timer on devenv1
- [ ] @human Restricted Incus certificate for agents; keep the admin one for the maintainer
- [ ] @agent Move supernotify's preview to the chosen pattern, and write the reusable pattern for other HA repos
  (an open item in `reference/diagnostics.md`)

## Log

- 2026-12-06: proposed from the maintainer's outline, after devenv1 came up and the EMQX broker and the supernotify
  preview were set up on it by hand.
