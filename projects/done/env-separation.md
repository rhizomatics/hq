---
title: Provision fully segregated development and test environments
summary: Keep development and test apart from personal production machines, against supply chain attacks
status: done
lead: infra-lead
labels: security, infra
owner: jeyrb
started: 2026-11-23
---
# Environment Separation

## Summary

Increasing supply chain attacks make it essential to keep development and production environments separate, especially personal prod environments such as laptops that have access to mail, passwords, financial and health details etc.

## Projects

- Phase 1, secrets: [Environment Vaults](../done/vaults.md), done
- Phase 2, home dev environments: [Home dev environments on Incus](home-dev-environments.md), active
- Environments in AWS, and AWS Secrets Manager: [AWS Environments](../proposed/aws-environments.md), which depends on
  [AWS Account Segregation](../active/aws-migration.md)

## Environments

### Production

Scope
- Developer's personal main laptop
- Self-hosted home servers
- Home network appliances
- Other home appliances and devices
- LAN and associated Wifi networks

Activities
- Raising issues on GitHub and approving PRs
  - Issues are preferred feedback for beta and own env problems, using built-in diagnostics where available, to dogfood the user experience
- Approving `npmjs` staged builds
  - These will use a passkey or h/w token

### Development

Scope
- Developer laptop, physical or virtual
  - Virtual MacOS environment on laptop can't be fully segregated since only one Wifi supported at a time
- Dedicated development Linux server
- Dedicated LAN and Wifi
- Longer running "dirty" servers for things like Home Assistant or SignalK
- In AWS, in [AWS Environments](../proposed/aws-environments.md): on-demand ephemeral sandboxes, pre-defined clean
  environments for integration testing HA/SignalK plugins or UI review, and UAT type clones of production
  environments with external secrets redacted


### Credentials

No unencrypted secrets in any environment.
- [fnox](https://fnox.jdx.dev) through mise used to access them
"Break Glass" access for limited access to production environments
- Manual intervention to enable agent access
- Read only accounts
- Use for debugging Home Assistant or SignalK issues, via UI, API or tools like ha-repl / signalk-cli

## Phases

### Phase 1: Secrets

Delivered by [Environment Vaults](../done/vaults.md), with fnox; done 2026-12-04.

Goals:
- Replace all `.env` files holding secrets or private info, like URLs, with encrypted stores, and likewise for config files
- Support a 'break-glass' process for access to home production for debugging and beta analysis
  - Needs a step only a human can do: fnox runs as the same user as the agent, so it can't be the boundary
- All secrets are encrypted, encryption key is either a manual secret or keychain protected
  - None of the secrets should end up in public repos, however it is not a serious risk if they are
- Minimal overhead per repo
  - Small number of profiles supporting all the products that might want HA, OpenObserve, MQTT, AWS, SignalK etc
  - Segregate by risk, anything involving ability to run up costs (misuse of AWS keys) or access to personal info (iCloud access is critical level)
- Generic parts become an [HQ Seed](../active/hq-seed.md) module (`secrets`) once proven

This phase keeps secrets off disk in plaintext, but the laptop is still in both Production and
Development. A malicious dependency running as the maintainer can still ask the unlocked Keychain.
The next phases, dev on separate machines, close that gap.

### Phase 2: self-hosted development environments

Remained of project carried forward as `hq-devenv` project

All of this 
!!! info
    Details of self-hosted environments is restricted to `hq-private` repo

The dev server runs Incus, up since 2026-12-06. Its environments (a shared HA, SignalK and MQTT
stack, controlled test environments, ephemeral ones for exploring) are
[Self hosted dev environments on Incus](selfhosted-dev-environments.md). The dedicated dev network isn't planned
yet. Tasks so far, from [Environment Vaults](../done/vaults.md) (2026-12-04):

- [ ] @pair `preview-*` tasks and the home dev SignalK select the `dev` environment through
  `MISE_ENV`, so dev/test needs no extra setup
- [ ] @pair Non-secret per-environment settings (hosts, ports, URLs) in mise env files instead of
  the secret files
- [ ] @agent Add "environments through mise" to `policies/project_standards.md` once it works in
  two repos

### In AWS

Sandboxes, clean test environments, production clones and AWS Secrets Manager are
[AWS Environments](../proposed/aws-environments.md), which waits on the AWS migration.

## Decisions

- 2026-11-23 jeyrb: fnox over envforge for secrets; Phase 1 is run as the
  [Environment Vaults](../done/vaults.md) project.
- 2026-12-04 jeyrb: the AWS parts, with AWS Vaults, become one project, AWS Environments ([hq-private#176](https://github.com/rhizomatics/hq-private/issues/176)).

## Log

- 2026-11-23: reviewed the project and drafted a Phase 1 plan. The maintainer chose fnox and dropped
  envforge. The plan moved into mise environments, now active. The output becomes an HQ Seed module
  once proven.
- 2026-11-30 — project-review: Phase 1 is all in [mise environments](../done/vaults.md) and the later phases wait on the AWS migration, so nothing here moves by itself. Proposed (monthly review issue): move to `blocked/`, `blocked_by: aws-migration`.
- 2026-12-04: agents in repos with no memory of the lease couldn't find it (supernotify). Now every dev-host
  session gets it from `~/.claude/CLAUDE.md` and the private `diagnostics` plugin, and product repos' agent
  instructions stay generic (`policies/project_standards.md`, "Agent instructions").
- 2026-12-04 — project-refinement: moved to `blocked/` (`blocked_by: aws-migration`), as approved in
  [hq-private#153](https://github.com/rhizomatics/hq-private/issues/153).
- 2026-12-04: Phase 1 done (vaults closed). Its "Environments (later)" tasks moved here as Phase 2, and the
  AWS-hosted environments moved out to [AWS Environments](../proposed/aws-environments.md) with AWS Vaults, as the
  maintainer asked in [hq-private#176](https://github.com/rhizomatics/hq-private/issues/176). Left here: the laptop, the home dev server and network, and the mise
  environment tasks. Whether those still wait on the AWS migration is asked in the same issue.
- 2026-12-04: moved to `active/` by the maintainer
  ([hq-private#176](https://github.com/rhizomatics/hq-private/issues/176)): with the AWS parts in AWS Environments,
  what's left doesn't wait on the AWS migration. Next: Phase 2's `MISE_ENV` tasks.
- 2026-12-06: Incus dev server, build and available (VMs, OCI and LXC containers, on demand or
  long-running). Its address is in fnox (`dev-incus`, `INCUS_HOST`), the first `dev-*` profile; recorded in
  hq-private's `reference/diagnostics.md`. It unblocks the work that was waiting for a Linux dev machine
  (the supernotify preview, a home dev SignalK). Still to do: an `incus` client and trust on virtdevmac.
- 2026-12-06: the maintainer outlined the me environments; proposed as
  [Self hosted dev environments on Incus](selfhosted-dev-environments.md).
