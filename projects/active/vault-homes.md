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
| Production primary | dev server, SSH, for the lease connection | not tested | nothing new, if production may already connect to dev |
| Dev machines | production services, to use the secrets | none | **no new route**: the lease connection carries them ([below](#route-to-production-services)) |

A production secret is of no use from dev without a way to reach its service, so the two are opened together.

### Route to production services

**Proposed 2026-12-30, for the maintainer's approval. Nothing is built or open.**

Forwarding secrets already needs an SSH connection from production to dev. The same connection can carry the leased services, so nothing
new is opened into production: no VPN, no firewall rule, no listening port.

```text
production                                            dev
owner types the passphrase
   |
vault service --- one SSH connection, 1 hour at most ---> agent's container
   |                                                      127.0.0.1:<port>  one for each leased service
   +--> leased services only                              socket            the leased secrets
```

1. An agent that needs production asks the owner, with the exact command and the reason.
2. The owner runs it on the vault service, over SSH from their own device, naming the services: `lease-start hass openobserve`. They type the
   passphrase there. An agent can't: dev has no route to that machine.
3. The vault service opens the connection. In the agent's container each leased service appears on a local port, and its secrets through
   `prod-run`, as now.
4. Closing the connection ends both. That happens after an hour, on `lease-end`, or if the link drops. A new lease needs the
   passphrase again.

| Control | How | Enforced in | Tested |
|---|---|---|---|
| Only the leased services | the vault service lists each one's address and port, and starts every forward itself | production | yes: another port wasn't reachable |
| Only the leased secrets | `[forward] secrets`, for the named services only | production | yes: an unlisted one was refused, and logged |
| One hour at most | `timeout` around the whole lease | production | yes: it cut off a connection still in use, and nothing was left running |
| Ends if a session or link dies | SSH keepalives, and no automatic reconnection | both sides | yes: closed on both sides within 25 seconds |
| Dev can't use the connection to go elsewhere | dev is the SSH server, so it can't start forwards | production | no: it's how SSH works, but worth trying before relying on it |
| Production's key is no use for anything else on dev | the key allows forwarding only: no shell, only the listed local ports | dev | yes: each was refused |
| House addresses stay in production | the forwarded URL is the local one, `http://127.0.0.1:<port>` | production | yes |
| Read-only | the service's own agent account. **Not enough for Home Assistant**: see below | the service | no |
| Log | the secrets read, by name; the services log the agent account's requests | production | the secrets, yes |

**What it doesn't protect against.** During a lease, anything running in the agent's container can use the leased services and read their secrets,
and so can whoever controls the dev server. A secret read during a lease can be kept, though it's no use without a route. That's why the
accounts stay read-only, and why the list starts short.

**Home Assistant isn't read-only yet** (found 2026-12-30, in its [source](https://github.com/home-assistant/core/blob/dev/homeassistant/auth/permissions/system_policies.py)).
An ordinary, non-admin user can control every entity, so an agent with a lease could work switches, including any that change the router's rules. Home
Assistant is leased only once production allows reading alone: a filter in the vault service that passes `GET` requests and refuses the rest. Logs come first.

**Which services**

| Start with | Add later, each a decision | Never |
|---|---|---|
| Logs; Home Assistant's non-admin account, once it can only be read | MQTT; ha-repl's admin account; network monitoring | cameras; router administration; anything that sends messages |

**Compared with**

| Option | Why not |
|---|---|
| Dev as a peer on the production router's WireGuard, as [hq-devenv](../proposed/hq-devenv.md#design) first had it | a second thing to open and close with each lease, needing router admin rights to do it; a peer key kept in dev; no time limit of its own |
| A firewall rule from the dev server to each service | everything on the dev server shares its address, so every preview would get through; no time limit |
| The [credential proxy](https://fnox.jdx.dev/guide/remote-proxy), `fnox proxy ssh` | **the best later step for web services:** the token never leaves production, and rules can allow reading only. It needs a newer fnox than the pinned 1.54.0, and HTTPS on port 443. It doesn't cover MQTT |

**Still to settle when building**

- The way in to the agent's container: a jump through the dev server's SSH, with a key that can only reach that one container and port, needs no
  new open port. Not tested.
- The container runs a small SSH server as its ordinary user, for this connection only. An agent could change its settings, which could share a
  lease with other dev containers, but could not widen it in production. Its host key is pinned on the vault service.
- Services with HTTPS need their real name to match the certificate: a hosts entry in the agent's container. Not tested.
- The vault service's own network should reach only the listed services and the dev server.
- [Secrets](../../policies/secrets.md) rule 6 asks for two gates, a lease and a network grant. Here one act gives both, for the services named.
  The policy should say that's enough, or keep the agent sandbox as the second gate.

## Plan

### Network

- [x] @human Allow dev machines to reach Forgejo's SSH port, and nothing else on that machine (2026-12-30)
- [x] @pair Design the [route to production services](#route-to-production-services), and test it with dummy services and secrets (2026-12-30)
- [x] @human Approve that design, and the services to start with, before anything is opened (2026-12-30, by merging hq#130)
- [x] @human Check that the production primary can reach the dev server's SSH (2026-12-30)

### Production

- [x] @agent Test `fnox forward` with dummy secrets on one machine: see the Log (2026-12-30)
- [x] @agent Test it over SSH between two containers, with dummy secrets, including a dropped link: see the Log (2026-12-30)
- [ ] @pair Test it from the production primary to the agent's container, still with dummy secrets
- [ ] @pair Compare the production vaults on every machine, by profile and key name only, and bring the primary up to date
- [ ] @pair Back up the primary's `config.toml` and `prod-key.age` to the second machine on a schedule, and test a restore there
- [x] @agent Build the [vault service](../../capabilities/mise/setup.md#a-dev-machine-with-no-production-vault), and the SSH server for the agent's container (2026-12-30)
- [ ] @agent Add a read-only filter to it, for Home Assistant
- [x] @agent Install the dev side in the OpenChamber container (2026-12-30)
- [ ] @human Install the vault service on the production primary, and the pass-through key on the dev server
- [x] @agent Lease tasks for forwarding (2026-12-30), so that agents still use `prod-run` and don't need to know where a secret comes from. They must stop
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
- 2026-12-30 jeyrb: approved the [route to production services](#route-to-production-services) by merging hq#130, starting with Home Assistant's
  non-admin account and logs. The router rule it needs, from the production primary to the dev server's SSH, is in place.
- 2026-12-30 jeyrb: the OpenChamber container gets production secrets through the remote lease, not from a vault or key of its own.
  `ha-repl`'s admin account can be leased too, and Home Assistant before there's a read-only filter: agents can already change the router
  in production, so it adds no new risk.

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
- 2026-12-30: installed the dev side in the OpenChamber container, and tested it with a throwaway key over the local network interface: a forwarded port
  answered, and a shell was refused. It waits for the production side's public key.
