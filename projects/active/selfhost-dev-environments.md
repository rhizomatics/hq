---
title: Self hosted dev environments on Incus
summary: Disposable dev and test environments on a self-hosted Incus server, defined as code - a shared stack started on demand, and ephemeral environments built to spec or for exploring
lead: infra-lead
owner: jeyrb
started: 2026-12-06
productline: homeassistant, signalk, mqtt
programme: env-separation
labels: infra, testing
---

# Self-hosted dev environments on Incus

Phase 2 of [environment separation](env-separation.md), on Incus dev server. Everything on it is dev: it can be changed, broken, removed and recreated at will. The goal is that nothing on it is precious, because every environment can be rebuilt from definitions kept in git, and config can't drift because environments are rebuilt regularly.

**Acceptance test:** devenv1 itself is disposable. If it had to be wiped (a cyber incident) or replaced with a
devenv2, every environment it hosts comes back from what's in git and fnox, with nothing lost but uptime. Not
proven yet; not ready to try it either, but the gaps below are mostly what's in the way.

## Goal

Three kinds of environment, each created and destroyed by one command:

1. **Shared stack:** End to end environment, started on demand and kept between uses, although still disposed and recreated regularly (how often: see **Questions**), so its config is always what the definitions say. Emulates a user environment using any or all of the products, including cross-platform usage like SignalK->Home Assistant.
2. **Ephemeral environments:** created for one purpose and disposed of after, in two flavours:
   - **Controlled:** built exactly to a spec (pinned versions, seeded state, a given branch) for both the container or VM and the application, so every run starts from the same place. For automated test suites, and previews of an app for visual feedback.
   - **Exploratory:** made by the maintainer or an agent to diagnose an issue or research a new feature, with no approval needed, and cleaned up automatically if nobody does it by hand.
3. **Services:** long running services the other two kinds depend on or sit beside, not themselves disposable — `codeserver`, `homer` — kept in their own `services` Incus project.

## Context

The dev machine's Incus client certificate has full admin rights, including those instances.

[AWS Environments](../proposed/aws-environments.md) lists similar environments in AWS. Self hosted is simpler, cheaper and
needs no AWS accounts; that project then decides what, if anything, moves or is duplicated in AWS.
[Home Assistant beta builds](hass-beta-builds.md) could use a controlled environment pinned to a
platform beta.

## Design

As decided on 2026-12-06 (see **Decisions**); how it's built is hq-private `environments/README.md`:

- **Definitions:** Incus YAML (project, network, profiles, instances) and a script that applies them, in
  hq-private `environments/`, one folder per environment kind. Addresses and credentials stay in fnox:
  credentials are generated when an environment is created and written to its `dev-*` profile.
- **Isolation:** one Incus project per environment, with its own bridge network. Deleting the project removes
  everything in it.
- **incus-compose complicates the one-project rule above.** It creates its own Incus project per compose
  project (named from the compose directory, unless `name:` or `--project-name` is set explicitly), plus two
  projects of its own shared by every invocation on the host regardless of target: a locks/sidecars project
  and an OCI image-cache project. Neither fits a row of [hq-devenv's Projects table](../proposed/hq-devenv.md#projects)
  on its own. Anything run through incus-compose on a dev host should pin its project name to one of the
  already-approved projects rather than take the directory-name default, so it doesn't silently create a new,
  unaccounted-for project; a restricted certificate also needs incus-compose's own two global projects added to
  its allow-list before incus-compose will work for that identity at all. Found evaluating incus-compose as a
  simpler update path for an existing `services` instance, 2026-12-29 — not yet applied to any real service.
- **Proposed change, 2026-12-30:** a fixed list of projects with one owner each, a single `agents` project,
  `stack` owned by the control plane, and no incus-compose in dev: see
  [hq-devenv's Projects](../proposed/hq-devenv.md#projects). It replaces the next point, the incus-compose note above and **Agent rights** below.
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
  suites), which are rebuilt per run anyway; the shared stack stays non-ephemeral,
  since it runs on demand and has to survive being stopped between uses.
- **Agent rights:** a restricted Incus certificate for agents, limited to the environments' projects, so agents
  can't touch the instances made by hand. The maintainer's certificate stays admin. If that certificate's
  allow-list needs to cover "everything except `services` and `experiments`" (the two hand-made projects), it
  has to enumerate the rest by name — Incus's restricted-certificate projects list is an allow-list, not a
  deny-list, so a project created later isn't covered until the certificate is updated to add it; see the
  incus-compose note above for its own two global projects, which belong on the same list.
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
- **Rebuilds:** the shared stack weekly (in doubt since it runs on demand: see **Questions**) and on demand, each followed by a smoke check (HA API up, SignalK delta
  stream, MQTT publish/subscribe round trip). Image versions pinned in a definition (`stack.toml`, a preview's
  own compose file) are meant to track the latest public release, not just the version first typed in; the
  weekly rebuild is where that bump should happen, same cooldown as everywhere else (2 days for Home Assistant,
  `policies/project_standards.md`), not a separate by-hand edit.
- **Beta:** an on-demand environment pinned to the latest HA beta/rc container tag, for the rare case a
  container-level check is actually needed (most beta breakage is caught by [HA beta
  builds](hass-beta-builds.md)'s package-level CI). Not part of the regular rebuild cadence.
- **Ephmeral Containers:**
  - Platforms
    - Home Assistant
    - SignalK
  - Infra
    - MQTT Broker
    - Log Server
- **Stack**
  - SignalK
  - Home Assistant OS
    - Running Mosquitto MQTT broker as app
    - NOTE: HA's new installer ([home-assistant/installer](https://github.com/home-assistant/installer)) was looked at and
  doesn't fit: it's a desktop app that writes HAOS to hardware or makes Proxmox or UTM VMs, and its mock backend
  stands in for those to test the installer itself, not to give a running Home Assistant.

## Outcomes
- Build guide - [development host](../../capabilities/dev-host/README.md) (was `procedures/development-server-build.md`)

## Questions

For the maintainer to decide; the notes are trade-offs, not answers.

- **Does the shared stack still need a weekly rebuild?** It was agreed on 2026-12-06, when the stack was to be kept running. Since
  2026-12-31 it's normally stopped (see **Decisions**), so a scheduled rebuild would have to start it, on a server without room to
  keep it up, and stop it again. The other way is to rebuild it when it's next needed and its images are out of date, which makes
  that check slower to start.
- **HAOS VM as well as the HA container?** (carried over from 2026-12-07) A VM would run the real Home
  Assistant OS rather than the `home-assistant/home-assistant` container; more faithful to a user's install,
  heavier to launch. HA's own installer doesn't fit Incus (it targets hardware, Proxmox or UTM). Decide once
  a controlled environment actually needs OS-level fidelity (e.g. add-ons, supervisor behaviour) rather than
  just the core container. Note it wouldn't fit the "pull to latest on rebuild" pattern above the same way:
  HAOS updates its own OS, supervisor and core from inside itself, on its own schedule, rather than being
  pinned to an externally-chosen version like the container's image tag — so a VM flavour needs its own
  answer for version control (let it self-update and accept drift between rebuilds, or hold it back some other
  way) before it fits the regular rebuild cadence. 
    - `stacks` holds the HAOS VM, automated testing and previews uses ephemeral LXC or OCI containers
- **Does the tech detail of self-hosted envs belong in `hq`/`hq-private` at all?** Partly answered 2026-12-21:
  the tool is a dev environment capability HQ offers any developer, and each developer's set-up is their own
  named site, outside HQ (see **Decisions**). Still open below: whether the capability needs its own repo. HQ's job is product
  management; this project and hq-private's `environments/` are infrastructure build detail one level down
  from that. Keep it here (it's small, and `infra-lead` already owns it), or split it into its own repo once
  it grows past "a script and some TOML"? Affects where points 2–5 below get solved.
    - Solving in `hq-env`
- **Devcontainers instead of (or on top of) bespoke Incus YAML + script?** `devenv.py` currently conflates
  two layers in one script: standing up the Incus instance (OS-level: image, resources, network) and
  installing/configuring the platform inside it (Home Assistant, SignalK, add-ons). A devcontainer spec
  (`devcontainer.json` + a Dockerfile/Compose) is a standard way to describe the second layer and is well
  supported by tooling (VS Code, `devcontainer` CLI, Coder, DevPod); worth adopting for the config layer, or
  for the controlled/exploratory environments specifically, rather than growing `devenv.py`'s own config
  handling further. The shared stack's own multi-service wiring (broker users, HA↔MQTT↔SignalK) may still need
  bespoke code either way.
    - Presumption against devcontainers as no on-laptop development anticipated. The devcontainers manifest may have a use for ephemeral containers
- **Does fnox fit ephemeral environments at all?** Point 4/7 below: hand-managing fnox already feels
  unsustainable, and every ephemeral environment creating and deleting its own `dev-*` profile makes that
  worse, not better, while gaining little (nobody needs those credentials once the environment is gone).
  Options: keep fnox only for the shared stack and anything longer-lived (`services`), and give ephemeral
  environments disposable credentials that never touch fnox (e.g. written only to the instance, or to a
  short-lived local file); or invest in fnox tooling that makes profile churn safe and visible. Either way,
  fnox itself needs a clearer lifecycle story before more is piled onto it by hand.
    - Short lived environments don't need vaults. Headless ones managed entirely by one agent. Only need for ephemeral is a login for preview envs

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
- [x] @pair Decide whether controlled environments may be a Home Assistant OS VM as well as the HA container (see
  **Questions**)
- [ ] @pair One command each to upgrade OpenChamber and code-server in place, led by an agent on the dev server itself: OpenChamber first
- [ ] @pair Once it's decided whether it's still wanted (see **Questions**): scheduled weekly rebuild with the smoke check, pulling `stack` and preview images up to the latest
  public release on each run (2-day cooldown), not just redeploying the version already pinned
- [ ] @pair On-demand environment pinned to the latest HA beta/rc image, for the occasional container-level
  check; infrequent by design, so not on the weekly schedule (see [HA beta builds](hass-beta-builds.md), which
  already covers the regular package-level beta testing)
- [ ] @pair Controlled ephemeral environment: built to a spec, created and destroyed per run; first users the
  supernotify preview (move it from its hand-made container) and the supernotify end-to-end tests
- [ ] @pair Exploratory ephemeral environment command, with an expiry label and a cleanup timer on dev servers
- [x] @human Restricted Incus certificate for agents, in the OpenChamber container: a project of their own, `agents`, rather than a list of every
  other one (2026-12-30)
- [ ] @pair Have `devenv.py inventory` name each project's owner, and report projects that aren't in the list
- [x] @pair Remove what the incus-compose trial left on the dev server: its two projects and its certificates, after checking nothing uses them (2026-12-30)
- [ ] @pair Move code-server's agents to the `agents` project with a restricted certificate, or stop using it for agents
- [x] @pair Set up the [preview slots](../proposed/hq-devenv.md#preview-slots) on the dev server (2026-12-30)
- [x] @agent Write the launch task: pick a server and a free slot, label the instance, print its address, and tidy up after a failed claim
- [x] @pair Delete `previews`, and move supernotify, signalk-bluetti-plugin and remote_logger to slots, a PR each (2026-12-30)
- [ ] @agent Update the ownership rule in the global agent instructions and `reference/diagnostics.md`
- [ ] @agent Give the other HA and SignalK repos that would gain from one a preview, copying `preview/` and the `preview-*` tasks
  from supernotify or signalk-bluetti-plugin
- [ ] @pair Standalone SignalK and Home Assistant environment definitions (controlled and exploratory), not
  just as part of `stack`: each platform alone has no constructor today outside the shared stack
- [ ] @agent Document the OS-level/config-layer split `devenv.py` already straddles (instance creation vs.
  platform install and app config), so it's clear where a change belongs before deciding on devcontainers
  (see **Questions**)
- [ ] @pair A human-facing index of running environments: clickable URL and login info per environment,
  without reading fnox by hand. `homer`, already running in `services`, is the obvious place; check whether
  `devenv.py inventory`/`status` can feed it directly
- [ ] @pair Decide fnox's role for ephemeral environments (see **Questions**), then bring environment
  lifecycle and fnox profile lifecycle into line so a new or destroyed environment can't leave a stale profile
- [ ] @pair General housekeeping beyond per-environment `ephemeral`: a garbage collector for instances that
  accumulate on devenv1 regardless of project (memory is tight), and a documented, tested procedure for
  rebuilding the whole stack end to end — the basis for the acceptance test above
- [ ] @agent Before building more bespoke tooling, check for standard OSS with good Incus synergy for each
  gap above (devcontainers/DevPod/Coder for the config layer and ephemeral workspaces, an idle/GC tool for
  housekeeping, anything `homer` already does for the environment index) and say what fits, in this project
- [x] @agent Generalize the `/tmp`-on-tmpfs fix and cleanup-job pattern (applied to `codeserver` 2026-12-14,
  `reference/diagnostics.md`) into `procedures/development-server-build.md`'s Gotchas, so any new instance
  gets it from the start (2026-12-14). Still open: sweeping it onto other existing instances agents already
  build inside
- [x] @agent Separate the maintainer's own set-up from the tool: a named site, hq-private `environments/jeyrb/`
  (`site.toml`: server, fnox profile, protected projects, credential paths; `stack.toml`; its README), which
  `devenv.py` reads (`--site`, `DEVENV_SITE`, else the only site). Commands unchanged (2026-12-21)
- [ ] @agent Take out what's still the maintainer's in `devenv.py` and the generic README: defaults that assume
  devenv1's fnox profile names (`dev-*`), the `stack` definition's place as the one shared stack, and the
  remaining devenv1 wording in docstrings and messages, so a second site needs no code change
- [ ] @pair Move the capability out of hq-private once the site interface has settled: `devenv.py` and the
  generic README to `hq` (scripts) or [HQ DevEnv](../proposed/hq-devenv.md) if it proves reusable as it is, with an
  example site; `jeyrb/` stays the maintainer's own, outside HQ
- [ ] @pair Move the rest of the maintainer's own environment into the site or out of hq-private: `sandbox/`
  profiles and `sync_sandbox.py`, `reference/test_environments.md`, and the dev parts of
  `reference/diagnostics.md` (the global agent instructions name its path, so change both together)
- [ ] @pair Fix mise bootstrap on a new dev host: rendering `~/.config/ha-repl/config.toml`'s `prod` entry
  needs `prod-hass`'s `HASS_URL`, which needs a lease, which bootstrap can't open — so a brand-new host fails
  with "no fnox lease open, and no url in the file yet" instead of finishing setup. The dev/`stack` server
  entry doesn't have this problem (its profile needs no lease); the `prod` entry should degrade the same way
  (write what it can, leave the rest for the first `lease-start`) rather than blocking the rest of bootstrap

## Decisions

- 2026-12-31 jeyrb: the shared stack runs on demand, only for checks that need its platforms working together, as devenv1 hasn't room to
  keep it up. Most checks need only a controlled environment of their own
  ([Development](../../policies/development.md#checking-against-a-running-instance)).
- 2026-12-31 jeyrb: OpenChamber and code-server are upgraded in place, by one command each, not rebuilt from scratch as a routine: setting up code-server afresh
  took an evening. The lead agent for work on the dev server's own services runs on that server, not in one of its containers.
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
- 2026-12-21 jeyrb: separate the maintainer's dev environment from an HQ dev environment capability; for now
  hq-private handles it as a named environment, `environments/jeyrb/`, not embedded in the tool.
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
- 2026-12-14: the maintainer reviewed a week's use of the dev environments and raised nine problems. One
  confirms a design choice rather than changing it: the Incus-project-per-environment split (replacing the old
  `keep` profile) is working — services are now clearly separated. The rest became the **Questions** above
  (tech-detail scope, HAOS VM, devcontainers, fnox for ephemeral environments) and new **Plan** tasks: a
  standalone SignalK/HA constructor outside the stack, documenting the OS/config layering `devenv.py` already
  straddles, a human-facing index of environments and their logins (likely via `homer`), bringing fnox
  lifecycle in line with environment lifecycle, a general instance garbage collector plus a tested full-rebuild
  procedure (the basis of the acceptance test added above), a check for standard OSS tooling before building
  more bespoke scripts, and generalizing the `/tmp`-on-tmpfs fix already applied to `codeserver` (it, not
  code-server's own resource use, was ~95% of the performance problem seen when agents built dev environments
  on it). A tenth, found right after: a brand-new dev host's mise bootstrap fails writing
  `~/.config/ha-repl/config.toml`'s `prod` entry, since that needs a lease open to read `HASS_URL` and
  bootstrap can't open one; added to **Plan** as its own fix (bootstrap should degrade, not block, when no
  lease is open yet).
- 2026-12-14: the maintainer asked for regular image pulls so `stack` and previews track the latest public
  Home Assistant, plus a separate, infrequent on-demand environment pinned to the latest beta. Folded the
  first into the existing weekly-rebuild task (pull to latest at the same cooldown as everywhere else, not a
  separate manual version bump) and added the beta environment as its own task, cross-referenced with [HA
  beta builds](hass-beta-builds.md), which already covers the regular package-level beta testing this doesn't
  need to duplicate.
- 2026-12-14: the maintainer flagged `stack`'s Home Assistant as running an unsafe version and asked for an
  immediate upgrade. Confirmed with direct `incus` access: still `2026.12.0`, pinned image bumped to
  `2026.12.2` (hq-private `environments/stack.toml`) and the running instance stopped as an immediate
  mitigation (not deleted: non-ephemeral, so nothing is lost). Two things stopped a full recreate in this
  session: `launch()` never swaps an existing instance's image, only its config (confirms the weekly-rebuild
  task above needs to actually delete-and-recreate, not just re-run `create`), and this session's fnox config
  had no `dev-*` profiles or `dev` provider at all — only `prod-*` — even though a dev key existed on the host,
  outside fnox's expected config location. The maintainer fixed the fnox config the same day; with `dev-*`
  profiles then present, `homeassistant` was deleted and `environments/devenv.py create stack` re-ran: it
  reused the existing `stack-admin` credentials from fnox (no onboarding mismatch), rebuilt on `2026.12.2`,
  and the full smoke check passed.
- 2026-12-21: started separating the maintainer's set-up from the tool. `stack.toml` moved to hq-private
  `environments/jeyrb/` with a new `site.toml` (devenv1, `dev-incus`, the `services` and `experiments`
  projects, fnox and local credential paths) and a README of what's particular to devenv1 and devtop;
  `devenv.py` reads the site instead of constants, and the generic README no longer names devenv1. Checked
  read-only on devenv1: `status stack` and `inventory` work as before (the `stack` instances are all stopped).
- 2026-12-29: the maintainer asked about using incus-compose for `services` instances, to replace bespoke
  delete/recreate scripts with `pull`/`up`. Live-tested it on devenv1 (throwaway test stacks, cleaned up
  after): confirmed external volumes, `ports:`, and no post-`up` hook (provisioning stays a wrapper script
  around `exec`/`cp`), then found the project-model complication now in **Design** above, and a separate
  generic one moved to `procedures/development-server-build.md`'s Gotchas (a restricted or tool-driven Incus
  client needs an HTTPS endpoint matching the daemon cert's actual SAN, not a bare IP). Not yet applied to any
  real service; the maintainer asked to hold off on the openchamber conversion and fix this project's docs
  first.
- 2026-12-30: previews now run in slots in the `agents` project, launched by `preview-slot` with a restricted certificate: supernotify#470,
  signalk-bluetti-plugin#64 and remote_logger#190. Each repo creates its preview when there isn't one, and deletes it to stop it. Measured:
  SignalK about 360 MiB, Home Assistant with OpenObserve beside it about 1.25 GiB with caches. The old `previews` project and what incus-compose left
  are gone. Expired previews are deleted by a daily scheduled check, with no agent unless it fails.
- 2026-12-31: code-server is rebuilt from scripts, on separate volumes. It took a person and agents in three places, mostly because none of them could see the whole
  job: lessons are in the dev-host, code-server, OpenChamber, Incus, mise and dotfiles guides. `incus rebuild`, tested on a throwaway container, kept its volumes and settings.
- 2026-12-31: `capabilities/dev-host` has scripts for the part every development host shares, after OpenChamber was found without its system
  packages: its build skipped them, since its user has no sudo and root has no mise. code-server and OpenChamber both build on it now. Tested on
  throwaway containers of each, and through an OpenChamber upgrade, which showed that mise would have published the lost home files as deleted.
- 2026-12-31: OpenChamber upgraded with one command, and code-server has one too, tested on a throwaway container, going back included. Their snapshots
  expire after three days by Incus's own `--expiry`, so that part of housekeeping needs no script.
- 2026-12-31: a non-Claude model with the `ha-repl` skill had no Home Assistant to use, as the container recipe gives no login, token or
  `ha_repl_server`. `ha-repl scratch` (homeassistant-repl#146, for 1.7.0) starts one on the agent's own machine with all three, and no Incus, so
  it's now the first choice for components without a preview.
