---
title: Homes for the vaults
summary: One home and a backup for each of the dev and production vaults, with production secrets only ever on production machines
lead: infra-lead
owner: jeyrb
programme: env-separation
started: 2026-12-30
labels: [security, infra]
---

# Homes for the vaults

## Goal

Each vault has one primary home and one backup. Losing any one machine or container loses no secret, and dev machines store no
production secrets, even encrypted.

## Context

[Environment Vaults](../done/vaults.md) gave each machine its own fnox vault, set up by hand. Copies have since drifted apart, nothing
says which is right, and a development container became the main copy by accident, production profiles included.
[hq-devenv](../proposed/hq-devenv.md#secrets) already sketches the answer: two vaults, with production never leaving production.
Machine names are in `hq-private/reference/diagnostics.md`.

## Design

| | Dev vault | Production vault |
|---|---|---|
| Primary | one encrypted file in a private repo on the self-hosted Forgejo, which runs on a production machine | the same, in a separate repo that only production machines can reach |
| Backup | each checkout, and a copy pulled by the second production machine | each production machine's checkout |
| Used on | dev machines, by agents, unattended | a VM on the owner's production laptop, by an agent, during a lease the owner opens |
| Dev machines | import the file; each has its own key, never in the repo | **store nothing, and are lent nothing** |

**Dev**

- Each machine's own `config.toml` imports the shared file and names its own key file. The shared file lists every machine's public key.
- Each machine reaches Forgejo with a key of its own, limited to that one repo.
- New secrets are written to the shared file (`-c <shared file>`). Written through a machine's own config, they stay on that machine.
- Removing a machine means removing its key, re-encrypting, **and changing the secrets it could read**: git history keeps the old versions.
- Full control of the dev server (`dev-incus`) stays out of the shared file.
- Production machines back the repo up, but never import the file: dev machines can change it.

**Production**

Agents need production for two things, and neither needs a way in from dev:

| Need | How |
|---|---|
| Debug the owner's own network and services | an agent on that VM, with the [lease tasks](../../capabilities/mise/usage.md) there |
| Develop against a real platform | dev environments: the shared stack, or a disposable one, through `ha-repl` or the platform's own API |
| See how a product behaved in the owner's home | a [brief](../../policies/secrets.md#asking-about-production) from the dev agent, worked through on that VM, with only the answer sent back |

The third is slower than direct access. In return there's no route, key, listener or lease on dev to guard.

## Plan

### Production

- [x] @human Decide whether dev needs a way into production: no (2026-12-30)
- [x] @human Combine the production vaults into one master in its own repo, with a script that compares them and prints names only
- [x] @pair Move the production primary and the laptop to importing it, checking a lease on each (2026-12-31)
- [ ] @human Delete their old copies, `config.toml.before-master`, after a week or two
- [ ] @human Clone the repo on the second production machine, which turned out to have no vault, as the backup
- [ ] @pair Keep the checkouts up to date on a schedule, and test a restore with Forgejo down
- [ ] @human Remove the production profiles and `prod-key.age` from the old code-server container, with its snapshots
- [x] @human Remove the router rule from the production primary to the dev server's SSH (2026-12-30)
- [x] @human Set up the VM, with its own vault key and only the agent profiles
- [ ] @pair Work through a first brief on it, and note what was missing

### Dev

- [x] @human Allow dev machines to reach Forgejo's SSH port, and nothing else on that machine (2026-12-30)
- [x] @agent Test a shared file with two machines' keys: both read it, and a removed key can't read it once re-encrypted (2026-12-30)
- [x] @human Create the private Forgejo repo (2026-12-30)
- [x] @human Add an access key for the OpenChamber container, for that repo only (2026-12-30)
- [x] @pair Fill the shared file from the existing dev profiles, without `dev-incus` (2026-12-30)
- [x] @pair Move the OpenChamber container to importing it, checking every secret (2026-12-30)
- [x] @pair Give the rebuilt code-server its own key and access to it, and no production profiles
- [ ] @agent Tasks to add a dev secret and to add or remove a machine, so nobody edits the file by hand
- [ ] @pair Back up Forgejo itself to the second production machine, and test a restore

### Afterwards

- [ ] @pair Change the [Secrets](../../policies/secrets.md) policy's implementation: it keeps the vault outside every repo
- [ ] @agent Update the [mise and vault guide](../../capabilities/mise/README.md): a shared dev vault, backups

## Decisions

- 2026-12-30 jeyrb: Forgejo's host, an always-on production machine, is the production primary, with the other one as its backup.
  No development container is a primary home.
- 2026-12-30 jeyrb: approved a route to production services by merging hq#130, starting with Home Assistant's
  non-admin account and logs. The router rule it needs, from the production primary to the dev server's SSH, is in place.
- 2026-12-30 jeyrb: reconsidered, and replaced the decision above. Dev gets no access to production, not even through a lease: production work is done by an
  agent on the production laptop, and dev agents send it a brief. A little slower, much simpler, and fewer gaps to worry about.
- 2026-12-30 jeyrb: wants one master of the production vault, since the copies had drifted: the laptop's lacked two secrets, and held three that the
  primary didn't. It's a shared encrypted file like the dev one, with a key for each production machine.
- 2026-12-30 jeyrb: that work is done in a Debian VM on the laptop, not on the laptop itself, which is to run no code that agents install.

## Log

- 2026-12-30: written up. Tested with fnox 1.54.0 and dummy secrets: the shared file works through `import`, and a secret set through
  a machine's own config goes into that config, not the shared file. If the shared file is missing, fnox stops with an error.
- 2026-12-30: tested `fnox forward` 1.54.0 with a passphrase-protected dummy key, through a local socket rather than SSH. The passphrase
  was asked for only on the serving side; a secret it didn't list was refused; reads were logged by name there; and access ended when
  `forward serve` stopped. **Its time limits don't hold:** the process keeps the unlocked key, so reads carried on past
  `max_cache_ttl` with no new passphrase, with `use_daemon` on or off. The lease tasks have to set the limit by stopping it.
- 2026-12-30: the maintainer asked whether forwarding is needed, and suggested a standalone vault service: options compared above. Dev
  can't reach Forgejo or production services yet, so **Network** was added and comes first.
- 2026-12-30: the dev vault is live, with six profiles, and the OpenChamber container reads all 19 secrets from it. The provider block is in the
  shared file too, so a machine's own config only needs the `import`. The firewall rule first allowed return traffic only, which blocks new
  connections. The standalone vault service on the production primary is agreed (#121).
- 2026-12-30: tested the route to production services between two throwaway containers on the dev server, one standing in for each side, with
  OpenSSH 10.0 and fnox 1.54.0. Results are in the controls table. Traps: an unprivileged `sshd` needs the full path to its config, or it drops every
  connection; it needs `StreamLocalBindUnlink yes`, or the second lease fails; and the dev side's fnox config must list the secrets under
  `[forward]` too, each with a placeholder `value`, or it uses its own value without a warning.
- 2026-12-30: built the vault service and the dev side, and tested them together with a dummy vault behind a real passphrase: from a locked-down Docker container,
  through a jump host with a pass-through key, to the real development container. Simpler than designed: nothing runs on the production machine between
  leases. The process that serves the secrets has only the leased ones, though the one that unlocked them stays beside it until the lease ends. Ending worked by
  time limit, from either side, and with the owner's terminal killed. Unlocking the key needs 256 MB, so the container has 512 MB.
- 2026-12-30: the remote lease was installed on the dev side only, never used, and removed the same day, before any production secret was leased. Its code and
  guide are in git history, in hq#133, and the route's design and tests in hq#130.
- 2026-12-31: the production vaults are one master: 40 secrets, 37 from the primary and 3 that only the laptop had. The one value that differed was an
  address. Both machines import it, and a lease opens on each.
- 2026-12-31: code-server is rebuilt from scripts, with its own key to the dev vault and nothing from production.
