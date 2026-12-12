---
title: Self hosted dev environments on Incus
summary: Disposable dev and test environments on a self-hosted Incus server, defined as code - a shared stack rebuilt on a schedule, and ephemeral environments built to spec or for exploring
lead: infra-lead
owner: jeyrb
started: 2026-12-06
productline: homeassistant, signalk, mqtt
programme: env-separation
labels: infra, testing
---

# Self-hosted dev environments on Incus

Phase 2 of [environment separation](env-separation.md), on Incus dev server. Everything on it is dev: it can be changed, broken, removed and recreated at will. The goal is that nothing on it is precious, because every environment can be rebuilt from definitions kept in git, and config can't drift because environments are rebuilt regularly.

## Goal

Three kinds of environment, each created and destroyed by one command:

1. **Shared stack:** a connected Home Assistant, SignalK server and MQTT broker that run together, for previews and end-to-end testing across products. Long-running, but thrown away and recreated on a schedule, so its config is always what the definitions say.
2. **Ephemeral environments:** created for one purpose and disposed of after, in two flavours:
   - **Controlled:** built exactly to a spec (pinned versions, seeded state, a given branch), so every run starts from the same place. For automated test suites, and previews of an app for visual feedback.
   - **Exploratory:** made by the maintainer or an agent to diagnose an issue or research a new feature, with no approval needed, and cleaned up automatically if nobody does it by hand.
3. **Infra:** long running services the other two kinds depend on or sit beside, not themselves disposable — `codeserver`, `homer` — kept in their own `services` Incus project.

## Context

What's there now was made by hand on 2026-12-06 and is the starting point, not the design. Details are in
hq-private's `reference/diagnostics.md`:

- An EMQX broker in an app container, with its credentials in `dev-*` fnox profiles.
- The supernotify preview in a Debian system container, running the repo's own `preview/compose.sh` under podman.
- A few instances made by hand for other work, some of them connected to the home LAN.

The dev machine's Incus client certificate has full admin rights, including those instances.

[AWS Environments](../proposed/aws-environments.md) lists similar environments in AWS. Self hosted is simpler, cheaper and
needs no AWS accounts; that project then decides what, if anything, moves or is duplicated in AWS.
[Platform beta builds](../proposed/platform-beta-builds.md) could use a controlled environment pinned to a
platform beta.

## Design

As decided on 2026-12-06 (see **Decisions**); how it's built is hq-private `environments/README.md`:

- **Definitions:** Incus YAML (project, network, profiles, instances) and a script that applies them, in
  hq-private `environments/`, one folder per environment kind. Addresses and credentials stay in fnox:
  credentials are generated when an environment is created and written to its `dev-*` profile.
- **Isolation:** one Incus project per environment, with its own bridge network. Deleting the project removes
  everything in it.
- **Who may touch what:** two Incus projects are the maintainer's: `services` (long running infra —
  `codeserver`, `homer`) and `experiments` (one-off, hand-made instances that don't fit a standardized
  pattern). Neither is touched by `devenv.py` or agents. Everything else, including Incus's own `default`
  project, is dev: product agents may change it and HQ may clean it up or rebuild it. Replaces the earlier
  `keep` profile, which needed marking instances one at a time; a project boundary needs no per-instance
  bookkeeping, and each environment's project is named for what it is (a product line, an environment type,
  or both — `previews` for the standardized preview pattern once it's built). The rule is in the
  maintainer's global agent instructions, so every repo's agents see it.
- **Ephemeral:** devenv1 has 16GB and an N100, so a stopped instance sitting on disk costs real headroom. A
  definition can set `ephemeral = true`; `devenv.py` then launches every instance ephemeral, so Incus
  deletes it the moment it stops. The default for controlled environments (previews, integration test
  suites), which are rebuilt per run anyway; the shared stack stays non-ephemeral since it's long running.
- **Agent rights:** a restricted Incus certificate for agents, limited to the environments' projects, so agents
  can't touch the instances made by hand. The maintainer's certificate stays admin.
- **Previews** are controlled ephemeral environments: each runs the product's own preview definition (e.g.
  supernotify's `preview/compose.sh`) from a given branch, and can use the shared stack's broker and SignalK.
- **Brokers:** EMQX or Mosquitto, chosen per environment. Mosquitto is simpler, and it's what most Home Assistant
  users run, so it suits controlled environments that should look like a typical install; the shared stack runs EMQX.
- **Accounts:** everything the tooling creates is named `<environment>-<role>` (`stack-agent`, `stack-admin`), so
  where an account came from is plain. Accounts go with the environment; each create removes broker users the
  definition doesn't name; destroying an ephemeral environment removes its credentials from fnox, while the shared
  stack keeps them across rebuilds so its clients keep working.
- **ha-repl:** every environment with Home Assistant runs ha-repl's server component, so agents can work inside it
  with no lease, from the environment's `dev-*` fnox profile.
- **Rebuilds:** the shared stack weekly and on demand, each followed by a smoke check (HA API up, SignalK delta
  stream, MQTT publish/subscribe round trip).

## Outcomes
- Build procedure - [development-server-build](../../procedures/development-server-build.md)

## Questions

- **A Home Assistant OS flavour?** Environments run HA as its container image: quick to build, and what HA's own
  container install is. Most users run Home Assistant OS, with the Supervisor and add-ons (the Mosquitto add-on is
  the broker most of them have), and Incus runs the HAOS image as a VM. Proposed: let a controlled environment choose `haos` or `container`, so a preview or test can look like a
  typical user's install when that matters, at the cost of a slower build and onboarding through the Supervisor.
  HA's new installer ([home-assistant/installer](https://github.com/home-assistant/installer)) was looked at and
  doesn't fit: it's a desktop app that writes HAOS to hardware or makes Proxmox or UTM VMs, and its mock backend
  stands in for those to test the installer itself, not to give a running Home Assistant.

## Plan

- [x] @pair Decide definition tooling, isolation, agent rights, previews and rebuild cadence (2026-12-06)
- [x] @agent List what each of current dev env instances is for, and which become part of the shared stack or
  can go (2026-12-06, in hq-private `reference/diagnostics.md`; all are disposable)
- [x] @pair Define the shared stack (HA, SignalK, EMQX) as code: project, network, instances, broker listeners and
  users, HA onboarding and MQTT integration, SignalK admin and sample data; `create`, `destroy`, `smoke` and
  `status` commands (2026-12-06, hq-private `environments/`)
- [x] @pair Create it from scratch, move the hand-made broker's users across (updates2mqtt uses it), cut over, and
  update `reference/diagnostics.md` and the fnox profiles (2026-12-06)
- [ ] @pair Run the Mosquitto broker path (written, not yet run), in a controlled environment first
- [x] @agent Delete the hand-made `emqx` and `updates2mqtt` the stack replaced (2026-12-06)
- [x] @pair ha-repl in every environment's Home Assistant without a lease: its server component at a pinned version,
  `HASS_SERVER` and `HASS_TOKEN` in the environment's dev profile (2026-12-07). No change to homeassistant-repl was
  needed, since it already works from those two variables, ephemeral environments included
- [ ] @pair Decide whether controlled environments may be a Home Assistant OS VM as well as the HA container (see
  **Questions**)
- [ ] @pair Scheduled weekly rebuild with the smoke check
- [ ] @pair Controlled ephemeral environment: built to a spec, created and destroyed per run; first users the
  supernotify preview (move it from its hand-made container) and the supernotify end-to-end tests
- [ ] @pair Exploratory ephemeral environment command, with an expiry label and a cleanup timer on dev servers
- [ ] @human Restricted Incus certificate for agents; keep the admin one for the maintainer
- [ ] @agent Write the reusable preview pattern for other HA repos (an open item in `reference/diagnostics.md`)

## Decisions

- 2026-12-06 jeyrb: two kinds of environment: the shared stack, and ephemeral ones, either controlled (built to
  spec, for automated tests or previews for visual feedback) or exploratory (diagnosing an issue, researching a
  new feature). Agreed the proposed isolation (Incus project per environment), restricted agent certificate,
  weekly rebuild with a smoke check, and definitions in hq-private with credentials in fnox.
- 2026-12-06 jeyrb: Mosquitto as well as EMQX, where something simpler is needed and as the broker most Home
  Assistant users have.
- 2026-12-06 jeyrb: accounts created by the tooling follow a pattern showing which environment they came from,
  and are cleaned up with it.
- 2026-12-06 jeyrb: everything on dev servers is disposable, including the instances made by hand.
- 2026-12-06 jeyrb: instances the maintainer wants left alone are marked; everything else is fair game for product
  agents and HQ. Existing names could be changed to fit the account pattern, as nothing there needed preserving.
- 2026-12-07 jeyrb: Home Assistant dev environments get ha-repl, with no lease, so agents can poke about from
  the inside; homeassistant-repl may change if ephemeral environments need it.
- 2026-12-06: definition tooling is Incus YAML and a script for now, the cheaper of the two options, since
  [AWS Account Segregation](aws-migration.md) hasn't chosen its IaC tool yet. Revisit if it picks OpenTofu, which
  has an Incus provider.
- 2026-12-12 jeyrb: replaced the `keep` profile with two Incus projects, `services` and `experiments`, made by
  hand; simpler than marking instances one at a time, and needs no per-instance bookkeeping. Projects besides
  those two line up with product line and environment type and are fair game to tear down and rebuild; a
  standardized pattern (previews, integration tests) gets its own project, not `experiments`, which is only for
  one-off hand-made instances. `ephemeral` instances (Incus deletes on stop) are the default to use once
  controlled (preview, integration test) environments are built, given devenv1's 16GB/N100 headroom.

## Log

- 2026-12-06: proposed from the maintainer's outline, after first dev server came up and the EMQX broker and the supernotify
  preview were set up on it by hand.
- 2026-12-06: the maintainer split the ephemeral environments into controlled and exploratory, agreed the design
  and moved the project to `active/`.
- 2026-12-06: built the shared stack: hq-private `environments/devenv.py` and `stack.toml` make Incus project `stack`
  with EMQX 6.3.3, Home Assistant 2026.12.0 and SignalK 2.38.0, connected, and smoke check it (HA's MQTT integration
  loaded, SignalK sample data streaming, MQTT round trip). Destroyed and recreated once to test both ways. Cut over
  from the hand-made EMQX, keeping updates2mqtt's user, and updates2mqtt reconnected. In practice the "Incus YAML"
  is JSON the script builds from the TOML definition and hands to `incus`.
- 2026-12-06: added the `keep` profile and `devenv.py inventory`, and put the rule in the maintainer's global agent
  instructions. updates2mqtt became a client in the stack definition (`stack-updates2mqtt`), so every broker
  account now follows the pattern; the hand-made `emqx` and `updates2mqtt` were deleted.
- 2026-12-07: ha-repl in the stack's Home Assistant: `devenv.py` installs `ha_repl_server` at the definition's
  version (1.0.3) and writes `HASS_SERVER` beside `HASS_TOKEN`. Checked three ways without a lease (`devenv.py
  ha-repl`, `fnox exec`, `mise run ha-repl --server stack`), and the smoke check now runs an ha-repl exec. Rebuilt
  the stack from scratch to prove it, after fixing three traps found on the way (in hq-private
  `environments/README.md`).
- 2026-12-07: the maintainer suggested HA's new installer as closer to how HA test. Looked at: it installs HAOS on
  hardware, Proxmox or UTM from a desktop app, so it doesn't fit Incus; proposed a HAOS VM flavour instead
  (**Questions**).
- 2026-12-12: the maintainer moved `codeserver`, `homer` and `homer-tls` by hand into a new `services` Incus
  project, and made an `experiments` project for one-off instances. Agent work: dropped the `keep` profile from
  `devenv.py`'s `inventory` and `destroy` in favour of a project-name check (`services`/`experiments` are
  refused outright), added an `ephemeral` definition field, and moved the leftover hand-made instances in
  `default` (`openobserve`, `remote-logger-preview`, `signalk-preview`, `supernotify-preview`) out of it: the
  standardized preview trio into a new `previews` project, and the one-off `openobserve` trial into
  `experiments`. `default` now holds no instances. Updated hq-private `environments/README.md`, `devenv.py` and
  `reference/diagnostics.md`, and this file's Design, to match.
