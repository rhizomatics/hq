---
title: Homes for the vaults
summary: One primary home and a backup for each of the dev and production vaults, so no secret depends on a container and production secrets stay on production machines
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
| Primary | one encrypted file in a private repo on the self-hosted Forgejo, which runs on a production machine | the always-on production machine |
| Backup | each checkout, and a copy pulled by the second production machine | a second production machine |
| Dev machines | import the file; each has its own key, never in the repo | store nothing; secrets are forwarded during a lease |

**Dev**

- Each machine's own `config.toml` imports the shared file and names its own key file. The shared file lists every machine's public key.
- Each machine reaches Forgejo with a key of its own, limited to that one repo.
- New secrets are written to the shared file (`-c <shared file>`). Written through a machine's own config, they stay on that machine.
- Removing a machine means removing its key, re-encrypting, **and changing the secrets it could read**: git history keeps the old versions.
- Full control of the dev server (`dev-incus`) stays out of the shared file.
- Production machines back the repo up, but never import the file: dev machines can change it.

**Production**

- `fnox forward serve` runs on the production machine and answers only for the secrets it lists. The production machine opens the SSH
  connection, so dev never connects into production for this.
- The owner types the passphrase on the production machine. The time limit, the scope, `lease-end` and the log must all still hold
  ([Secrets](../../policies/secrets.md), rule 4).
- **A vault service** runs it: a small container on the production primary that holds the vault, forwards, and does nothing else. No agent
  and no other tool runs there, so none can read the key or watch the passphrase being typed.
- It never goes in Forgejo. Git would keep every old version, with only the passphrase protecting them.

### Is forwarding needed?

Not strictly. The options, best protected first:

| Production vault for agents | For | Against |
|---|---|---|
| Vault service on the production primary | a dev machine only ever holds the listed secrets, during a lease | needs an SSH connection from production to dev, and a way to pass its socket into the agent's container |
| The same service on the dev server | no connection between the two networks | whoever has full control of that server can enter it, and today that includes a container agents work in |
| A copy in each dev container, as now | works today, nothing to build | the passphrase is typed where agents run: anything that captured it there would have every production secret, not only the leased ones |

Proposed: the first. The copy in the development container stays until it works.

### Network

| From | To | State | Needed |
|---|---|---|---|
| Dev machines | Forgejo's SSH port, for the dev vault | open since 2026-12-30, that port only | nothing more |
| Production primary | dev server, SSH, to forward secrets | not tested | nothing new, if production may already connect to dev |
| Dev machines | production services, to use the secrets | none | the limited return route in [hq-devenv](../proposed/hq-devenv.md#design): off by default, only the leased services, closed with the lease |

A production secret is of no use from dev without the last one, so it comes before any forwarding work.

## Plan

### Network

- [x] @human Allow dev machines to reach Forgejo's SSH port, and nothing else on that machine (2026-12-30)
- [ ] @pair Design the return route to production services: WireGuard or a router rule, per-service limits, what opens and closes it with
  the lease, a time limit that holds if a session dies, and a log
- [ ] @human Approve that design before anything is opened

### Production

- [x] @agent Test `fnox forward` with dummy secrets on one machine: see the Log (2026-12-30)
- [ ] @pair Test it over SSH from a production machine to a dev container, still with dummy secrets, including reconnecting after a drop
- [ ] @pair Compare the production vaults on every machine, by profile and key name only, and bring the primary up to date
- [ ] @pair Back up the primary's `config.toml` and `prod-key.age` to the second machine on a schedule, and test a restore there
- [ ] @pair Build the vault service, and find a safe way to pass its socket into the agent's container
- [ ] @pair Lease tasks for forwarding, so that agents still use `prod-run` and don't need to know where a secret comes from. They must stop
  `forward serve` themselves after an hour, and `lease-end` must stop it too: fnox's own time limits don't
- [ ] @human Approve removing the production profiles and key from the dev machines, once a real task has worked by forwarding

### Dev

- [x] @agent Test a shared file with two machines' keys: both read it, and a removed key can't read it once re-encrypted (2026-12-30)
- [x] @human Create the private Forgejo repo (2026-12-30)
- [x] @human Add an access key for the OpenChamber container, for that repo only (2026-12-30)
- [x] @pair Fill the shared file from the existing dev profiles, without `dev-incus` (2026-12-30)
- [x] @pair Move the OpenChamber container to importing it, checking every secret (2026-12-30)
- [ ] @pair Move code-server to it, while it's still in use: its public key, an access key, then drop its own copies except `dev-incus`
- [ ] @agent Tasks to add a dev secret and to add or remove a machine, so nobody edits the file by hand
- [ ] @pair Back up Forgejo itself to the second production machine, and test a restore

### Afterwards

- [ ] @pair Change the [Secrets](../../policies/secrets.md) policy's implementation: it keeps the vault outside every repo
- [ ] @agent Update the [mise and vault guide](../../capabilities/mise/README.md): a shared dev vault, forwarding, backups

## Decisions

- 2026-12-30 jeyrb: Forgejo's host, an always-on production machine, is the production primary, with the other one as its backup.
  No development container is a primary home.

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
