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

- Control plane on a small always-on board on the dev VLAN (see [Control plane](#control-plane), [Secrets](#secrets) and [Packaging](#packaging)). Only a control plane: no client traffic goes through it, it routes nothing between networks, and dev stays reachable while it's down
  - Config with github org etc
  - Provisions IncusOS dev servers, using PXE and cloud init
  - Manages certs
  - Dotfile source
  - Possible GitHub proxy or similar to reduce permissions on dev envs, eg commit and push PRs only, and to public repos only
  - Can recreate dev on schedule, plus shutdown and wake (WoL)
  - Independent incus hosts not a cluster
  - Option of isolating each dev host
- Dev and Prod separated by Wireguard
  - Into dev: WireGuard terminates on each dev host (see [Dev access](#dev-access)), not on the prod router and not in the control plane. A dev tunnel never puts a client in the prod router's VPN zone, so it can't become a route into the prod LAN
  - The prod router (UniFi or similar) only provides the dev VLAN, its firewall zone, a port forward to each dev host's WireGuard, and one narrow LAN → dev host rule for clients at home. Tailscale an alternative
  - Out of dev: reverse access as break glass to prod-test services like own HA or SK to debug, limited to those services, and opened only through a lease. No route of its own: proposed 2026-12-30, the SSH connection that forwards a lease's secrets from a prod machine carries the services too ([design](../active/vault-homes.md#route-to-production-services)), replacing a peer on the prod router's WireGuard
- Static site generator for hone page
  - Links to each provisioned service
- Incus based infra
  - HQ can be used without Incus, hq-devenv needs it
  - Immutable dev servers, no moving parts on physical host other than incus and wireguard
- Mise based tooling
  - Tool provision, including agents, `uv` etc
  - Dot files
  - fnox vault for secrets plus URLs, IPs, ports etc
  - Rex for ssh / local cli
- Incus Profiles used to define VMs and LXC containers
  - Profiles as YAML
  - Layered when practical to make more manageable
  - Optional 'sell by data' label for cleaning up experiments
- LXC Container by default
- Docker or podman inside an LXC container where Docker Compose is required, see [Docker and Compose](#docker-and-compose)
- Declarative config for everything where possible using Incus profiles
  - Minimize shell scripts, agent skills, documentary verbiage
- Separate VLAN
  - Internet access
  - Limited access to LANs, see #open-questions

## Dev access

Laptops and phones connect over WireGuard to the dev host itself, which matches "no moving parts on
physical host other than incus and wireguard". Access doesn't depend on the control plane, so a prod
laptop can still reach a dev server while the control plane is down.

- **Per-peer limits** are nftables rules on the dev host (e.g. a phone gets only the agent UI, a dev
  laptop gets everything). Tunnel traffic is masqueraded onto the host's bridge. Routing the tunnel subnet
  through the prod router instead fights the router's own zone rules.
- **One tunnel per client.** The iOS and macOS WireGuard apps run one tunnel at a time, so a client that
  needs prod and dev at once uses one tunnel with two peers: the prod router for the prod subnets, the dev
  host for the dev subnet. Both servers know the same public key, and the client keeps one tunnel address.
  Away from home that's both peers; at home only the dev peer.
- **More than one dev host:** each has its own WireGuard endpoint and port forward. A client adds a peer
  per host, or uses one host as its way in.

### Router rules or WireGuard

**Postponed to the control plane's detailed design (maintainer, 2026-12-30).** Until then, the router rules stay, with switches in Home Assistant to turn
them on and off. Those switches are part of the boundary: whatever can work them can open dev's way into production, so no account that dev or an agent
uses may control them. An ordinary, non-admin Home Assistant user can.

The analysis so far: every new use of the dev server has so far needed another router rule, made by hand. WireGuard
should replace the rules for people's devices, but not the one for the production machine.

| Connection | Today | Proposed |
|---|---|---|
| Laptops and phones to dev | the production VPN, then a router rule open to any port on dev | WireGuard to the dev host, with limits for each device |
| Production machine to dev, SSH, for a [lease](../active/vault-homes.md#route-to-production-services) | one router rule: one machine, one port | keep it |
| Dev to the Forgejo server, for the dev vault | one router rule: one port, **started from dev** | remove it, by moving where the dev vault is kept |
| Dev to anything else in production | blocked | blocked |

That leaves the router with two rules and a port forward, none needing a change for a new service or preview: WireGuard's port to the dev host
(from the LAN, and forwarded from the internet), and SSH from the one production machine.

- **The router still keeps the networks apart.** WireGuard decides who gets into dev. It doesn't stop dev reaching production, so the rule that blocks
  that stays, whatever else changes.
- **Why not the production machine too.** SSH already encrypts the lease, and checks both ends. A tunnel would also give that machine an address on the
  dev side, through which dev could try to connect back, and ports that Docker publishes there are easily left open to it by mistake. If a tunnel is ever
  needed, it goes inside the vault service's own container, not on the machine.
- **Why not through the control plane.** Dev would be out of reach whenever it was down, and it would have to route traffic, which it's designed not
  to. It can hold the list of devices, their public keys and limits, and apply them to each dev host.
- **The dev vault** is the only reason dev starts connections into production. It holds nothing but dev secrets, so its repo can live on the dev side,
  with production pulling a backup. Until there's a control plane, it could be a bare Git repo over SSH in the `services` project. Losing the dev server would
  then mean restoring it from that backup.

**Order**, each step tested before the old rule goes:

1. WireGuard on the dev host, with one laptop as its first device. Keep the VPN rule.
2. The other devices, then limits for each: a phone gets the web pages, a laptop gets SSH and Incus as well.
3. Remove the rule from the production VPN to dev.
4. Move the dev vault, change each machine's Git remote, and remove the Forgejo rule.

**To check first:** that each device's existing tunnel accepts a second peer (see "One tunnel per client" above), and what IncusOS allows, in
[Open Questions](#open-questions). On a plain Debian host this can start now.

## Control plane

A small, low-power, always-on board on the dev VLAN, separate from the dev hosts. Every device stays on
one network: the control plane is a dev device, not a box straddling prod and dev.

- **Prod reaches its web UI** through one router rule (prod → control plane, on the UI port, connections
  started from prod only). Nothing in the control plane starts connections into prod.
- **Internet egress** from the dev VLAN, to fetch server images and packages.
- **Dev management** of the dev hosts (Incus API, SSH) directly on the VLAN, or over each host's WireGuard
  if a host exposes management only there.
- **Routes nothing.** IP forwarding off, nftables forward chain dropping everything, no masquerading.
  Prod, internet and dev traffic all end at the control plane.
- **Wake-on-LAN.** It sends magic packets on the VLAN. Prod (an always-on prod machine, or the maintainer)
  wakes a host through the web UI or one narrow command, e.g. `wake <host>`. Because the board never
  sleeps, it can wake every dev host. Dev hosts must be wired, with WoL enabled in firmware and kept on the
  NIC by the OS.
- **PXE.** The router stays the VLAN's DHCP server. dnsmasq on the board runs as proxy-DHCP plus TFTP,
  answers only PXE requests, picks BIOS or UEFI from the client's architecture, and chains iPXE to an HTTP
  menu (IncusOS or Debian installers, with cloud-init or preseed). Router-side "network boot" options
  usually take one filename and can't tell BIOS from UEFI. Needs DHCP guard off on the VLAN, a check that
  switch DHCP snooping lets proxy-DHCP replies through, and either a signed shim or Secure Boot off.
- **Hardware.** A board like a Raspberry Pi 3B is enough: services run natively, or in one lightweight
  container, not as a full Incus host. Boot it from USB storage rather than an SD card. A 100 Mbit NIC makes
  PXE installs take minutes, which is fine for occasional rebuilds.
- **Availability.** While it's down, running dev hosts stay reachable; only waking, provisioning and the
  other control-plane jobs stop.

Considered and dropped: one container with a NIC on each network and forwarding off. Its host would have to
carry both prod and dev networks, and a compromise of that container would sit on both.

### Alternative: a network KVM

Instead of the board, attach a KVM-over-IP device to the dev host's HDMI and USB, on the dev VLAN. It has its
own WireGuard, sends the Wake-on-LAN packets, and presents a boot image to the host as a USB drive or CD-ROM.

| Job | Board | Network KVM |
|---|---|---|
| Wake | Magic packet to any host on the VLAN | Same |
| Install | proxy-DHCP, TFTP, iPXE and an HTTP menu to build and maintain; DHCP guard and snooping checks | Mount an image. No DHCP, TFTP or router changes |
| Secure Boot | Signed shim, or off | IncusOS boots from its own signed media, once its keys are enrolled |
| Firmware setup, hung or unbootable host | Needs a screen and keyboard | Remote |
| Force power off | No | With power-button wiring or an add-on, where the device has one |
| Several dev hosts | One board for all | Wakes them all, but installs only the host it's plugged into |
| Certificates, dotfile source, dev vault, GitHub proxy, schedules | Yes | No: these need another home |

- **IncusOS doesn't need netboot.xyz.** Its image carries an install seed (client certificate, network, target
  disk), so the KVM mounts that image directly. netboot.xyz is still useful for rescue systems and a plain Debian.
- **Rebuild on demand** becomes a few API calls: mount the seeded image, wake or power cycle, boot from it,
  unmount. A reinstall over an existing IncusOS needs `force_install` and its confirmation value in the seed.
  Keep private keys (the host's WireGuard key) out of the seed: it's stored unencrypted.
- **The tunnel reaches the KVM only.** It isn't a way into the VLAN, so it keeps the "routes nothing" rule, and
  access to the dev host stays as in [Dev access](#dev-access).
- **Trust.** Control of the KVM is equal to being at the machine. It should accept connections only through
  WireGuard, not from the VLAN, where anything running on a dev host could reach it. Its API token is a prod-side
  secret.
- **Its WireGuard peer can't be the dev host**, which is off when the KVM is needed most. Either the KVM listens
  itself, behind its own port forward like a dev host, or it dials the prod router, limited there to answering
  connections. The first keeps dev devices out of the prod router's VPN zone.
- **Power.** It must stay on while the host is off: use its own supply or PoE, not only the host's USB port.

**Device: an ESP32 one** (maintainer's preference, 2026-12-29), for lower power use and a smaller attack surface: one
firmware image, with no Linux, shell or packages to patch. It has to be an ESP32-P4, which has the camera input and
fast USB that HDMI capture and boot media need. Checked 2026-12-29 from docs and source, not on hardware:

| | JetKVM Mini, own firmware | ESP-KVM firmware |
|---|---|---|
| Hardware | Finished 42 mm box, wired model. 5 V, 500 mA. Second USB-C port for its own supply | The same Mini, or a P4 board plus an HDMI capture board, some with PoE |
| WireGuard | Merged 2026-12-16; in the 0.5.27 pre-release, not in stable 0.5.26 | In stable releases, client to one hub only |
| Refuse connections from the VLAN | Yes, a setting | Only with Tailscale. With WireGuard the console stays open on the VLAN, so a switch or router rule must block it |
| Boot media | microSD or URL, as disk or CD-ROM | The same, plus netboot.xyz kept in its flash |
| Automation | HTTP API with per-role tokens | REST and Redfish APIs, on-device schedules and screen-reading runbooks |
| Force power off | Not yet: the ATX and DC add-ons don't support the Mini | Yes, wired to the power button |
| Updates | Stable releases are signature-checked by the device | Checksums signed, but the device doesn't check them |
| Maintainer | A company; MIT | Mostly one person, since July 2026, about 155 releases; Apache-2.0 |

Neither firmware uses the chip's secure boot, so physical access to the KVM is access to the host. ESP-KVM says it
has had no outside security audit. The Linux-based JetKVM is the fallback if an ESP32 one proves unreliable: it has
PoE and power add-ons, and its WireGuard is also still in pre-release.

Leaning: **KVM first, no board**, while there is one dev host, using a **wired JetKVM Mini on its own firmware**.
Its VLAN lock and signed updates serve the attack surface goal better than ESP-KVM's extra features, and ESP-KVM can
be flashed onto the same device if it falls short. The KVM removes the PXE work and adds recovery the board can't
give. The jobs it can't do run as containers in the `services` project, except whatever is needed to rebuild the
host (its seed, dev vault backup and rebuild schedule), which stays on the prod side. Go back to the board if there
are several dev hosts to install, or if those jobs must run while the dev host is off.

To prove before relying on it:

- WireGuard in a stable JetKVM Mini release, reconnecting after a power cut, and whether it can listen for a client
  that has no fixed address
- The dev host waking from full power off, after IncusOS has shut it down (`wakeonlan` in its network config)
- A way out of a hung host without a power add-on, such as a switched plug and "power on after AC loss" in firmware
- An unattended install from the mounted image, including how the host is made to boot from it
- IncusOS's hardware needs on the dev host: TPM 2.0 and Secure Boot with its own keys

## Secrets

Two vaults, kept apart:

- **Prod vault** (`prod-*` fnox profiles and their key). It never leaves prod. When a dev-side job needs a
  prod secret, a lease is opened on a prod machine and the secret is forwarded (`fnox forward`): it is in
  the control plane's memory for the lease only, never stored there. The same as break-glass.
- **Dev vault** (`dev-*` profiles: environment credentials, dev hosts' Incus certificates, dev WireGuard
  keys). The control plane can be its source, encrypted to its own key, never the prod key. Losing the
  control plane then exposes only what is already dev-trust.
- **Test:** anything that gives routine power over prod stays prod-side, even under a lease. For example a
  write-capable router API key, a broad GitHub org token, or write access to prod logging.
- **Backups** of the dev vault and the control plane's config are pulled by prod (prod starts the
  connection), so nothing in dev pushes into prod.

## Packaging

The aim is for the `hq-devenv` repo to build and publish the control plane, so anyone can run it from a
released artefact plus their own config. The target is a small arm64 or amd64 board, not necessarily an
Incus host. Options:

| Option | How | For | Against |
|---|---|---|---|
| OCI image | Built in CI, published to a registry, run as an OCI container (podman on the board, or `incus launch ghcr:...` on an Incus host) | The familiar "build and publish" path. One immutable artefact per release | Incus runs an OCI image as one app with one entrypoint, so dnsmasq, sshd, the wake command and the other control-plane services need a supervisor such as s6-overlay. No cloud-init, so config comes in as environment variables and volumes. Multi-arch builds needed for a Pi |
| PyPI package + cloud-init | A stock Debian/Ubuntu install on the board (or a system container). Cloud-init from the repo installs the package (`uv tool install hq-devenv`) and runs `hq-devenv apply` with the site config. The package renders the dnsmasq and iPXE config, and manages the services | Fits the existing design: Incus profiles as YAML, declarative config, mise/uv tooling, LXC by default. The artefact is versioned and pinned in the profile. No image build pipeline | Distro packages are installed at first boot, not baked in. Rebuilding from the profile is the upgrade path |
| Incus image | A system container image built with distrobuilder in CI, published as a simplestreams remote | Native Incus, baked and immutable, and still a system container | Heaviest CI, a simplestreams server to host, and needs Incus on the board, which is heavy for 1 GB of RAM |

Leaning: **PyPI package + cloud-init**, with the package and the cloud-init config in the repo as the
published deployable. It needs no image pipeline, runs natively on a small board, and matches "declarative
config, minimal scripts". The OCI image stays an option if a single published image matters more.

## Projects

A short, fixed list. Each project has one owner, and the server enforces the line that matters: agents' certificates are restricted to `agents`.

| Project | Owner | Lifetime | Use | Certificate |
|---|---|---|---|---|
| `default` | control plane | permanent | shared networks; no instances | full |
| `services` | control plane | permanent | long-running services, which can be recreated | full |
| `stack` | control plane | permanent | the shared platforms and broker, which can be recreated | full |
| `experiments` | maintainer | any | trials and one-offs | full |
| `agents` | any product's agents, unattended | temporary | previews, automated tests, scratch | restricted to this project |

The control plane is HQ's tooling, or an agent with the maintainer in the session.

- **A project that isn't in this table belongs to nobody known: report it, and don't touch it.** Until now, anything outside two named projects
  was free for agents to change.
- **`stack` belongs to the control plane**, since no one product owns it. Agents use it over the network with their `stack-agent` accounts.
  An agent that needs to install something in Home Assistant or SignalK, or restart it, starts its own in `agents`.
- **`services` and `experiments` stay apart** though neither is for agents: one must keep running, the other can go at any time.
- **`agents` takes over from `previews` and `testing`**, which had the same owner and rights. Existing previews move when each is next rebuilt.
- **Labels on instances in `agents`**, set by whoever launches them: `user.hq.repo`, `user.hq.kind` (`preview`, `test` or `scratch`) and
  `user.hq.expires` (a date). They're for lists and tidying up. Agents can change them, so nothing may rely on them for protection.

### Docker and Compose

`incus-compose` isn't used in dev (maintainer, 2026-12-30). It makes a project per compose file and two more of its own, which this list has no place
for, and it needs low-level container settings that would undo the restrictions on `agents`. It may still suit production servers.

A product that needs Docker or Compose, such as updates2mqtt testing its Compose support, runs them inside a system container in `agents`
launched with `security.nesting=true`. Tested 2026-12-30 with podman, and with Docker 26.1 and Compose 2.26: health checks, volumes, published ports, the
Docker socket's API, and recreating a service.

### Preview slots

How a person opens an agent's preview: a small pool of slots, set up once by the control plane. Agents never publish a port.

- A slot is a fixed address on the `agents` bridge. The control plane forwards one host port per service to it (`incus network forward`), so the
  port says both the service and the slot:

  | Service | Port inside | Slot 1 | Slot 2 | Slot 3 |
  |---|---|---|---|---|
  | Home Assistant | 8123 | 8201 | 8202 | 8203 |
  | SignalK | 3000 | 8301 | 8302 | 8303 |
  | Anything else on the web | 8080 | 8401 | 8402 | 8403 |

- An agent claims one by launching with its address: `incus launch <image> <name> -d eth0,ipv4.address=<slot address>`. Deleting the
  instance frees it.
- **The server prevents double booking:** a second instance with the same address won't start. It's left behind, stopped, so whatever launches
  previews must delete it and try the next slot. Tested 2026-12-30 with a restricted certificate.
- Slot addresses are kept out of the bridge's DHCP range, so that no other instance is given one.
- Three slots, because three instances at the default 2 GiB fill the project's memory. Tests and scratch instances need no slot, but share that memory.
- Plain HTTP on the dev network. A product that needs HTTPS to preview is a reason to add the web proxy later.

### More than one dev server

A second server is a second copy of the pattern, not a cluster:

| | On every server | On one only |
|---|---|---|
| Projects | `agents`, `experiments`, `default` | `services`, `stack` |
| Same everywhere | project names, limits by memory, slot ports, bridge name | |
| Different | server name, bridge subnet, certificate | |

- **The address of a preview is the server's name and the slot's port**, so nothing about ports changes with a second server.
- **Agents choose a server by its Incus remote.** Each dev container's certificate is trusted separately on each server, for `agents` only.
- **Choosing which:** the one with a free slot and memory, by a small launch task. It's the one place that knows the list of servers, so repos
  must not have a server's name in their preview tasks.
- `stack` stays on one server, and previews on another reach it over the dev network.

### To settle

- **Full certificates in dev containers:** the owner column only holds once no container that agents work in unattended has one.
- **Sharing `agents`:** every agent can change every instance in it. That's fine for one maintainer; more people, or an agent that isn't trusted
  by the others, would need a project each.
- **Memory:** `agents` is capped, but `services`, `stack` and `experiments` aren't, and they share the same host.

### Services
- IDE-first environment (`code-server`), Prompt-first environment (`openchamber`
- Home Page, `homer` (To Be Reviewed, possibly replaced with a SSG)
- Certificate Authority, `stepca`
- Shared `projects` volume for source code, mounted by `code-server` and `openchamber`

## Open Questions

- Control plane hardware: a Raspberry Pi 3B class board, or a [network KVM](#alternative-a-network-kvm) and no board
- Packaging: PyPI + cloud-init, OCI image, or an Incus image (see [Packaging](#packaging))
- IncusOS can run WireGuard on the host itself, set in its [network config](https://linuxcontainers.org/incus-os/docs/main/reference/system/network/) (checked 2026-12-29). Still to check: whether it allows the per-peer rules and masquerading in [Dev access](#dev-access). If not, the dev host's WireGuard needs another home, such as a plain Debian host or a small container per host

- Access to 'test in prod'
  - Maintainer uses own boat to trial SignalK plugins, or home server for Home Assistant integrations
- mise bootstrap issues
  - Mise provides github client, needs github access for dotfiles repo
- Dotfiles location
  - `devenv` defined vs purely maintainer pref