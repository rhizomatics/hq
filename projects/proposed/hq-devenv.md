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

- Control plane container (see [Control plane: wake and boot](#control-plane-wake-and-boot) and [Packaging](#packaging)). Only a control plane: no client traffic goes through it, and dev stays reachable while it's down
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
  - Out of dev: reverse access as break glass to prod-test services like own HA or SK to debug, as a peer on the **prod** router's WireGuard, limited to those services, and opened only through a lease (secrets forwarded from a prod machine, never stored on a dev host)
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
- incus-compose where OCI / Docker Compose required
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

## Control plane: wake and boot

One system container on a dev Incus host, bridged directly onto the dev VLAN with its own MAC and address.
It must be on the VLAN, not behind Incus's NAT bridge, because WoL and PXE both depend on broadcasts.
It lives in its own Incus project (e.g. `lab-infra`), not one that dev workloads or agent certificates can
reach, so nothing running in dev can reconfigure how dev hosts are woken or rebuilt.

- **Wake-on-LAN.** The container sends magic packets on the VLAN. The controller (an always-on prod
  machine, or the maintainer over WireGuard) wakes a host through one narrow command over SSH, e.g.
  `wake <host>`. Dev hosts must be wired, with WoL enabled in firmware and kept on the NIC by the OS.
- **PXE.** The router stays the VLAN's DHCP server. dnsmasq in the container runs as proxy-DHCP plus TFTP,
  answers only PXE requests, picks BIOS or UEFI from the client's architecture, and chains iPXE to an HTTP
  menu (IncusOS or Debian installers, with cloud-init or preseed). Router-side "network boot" options
  usually take one filename and can't tell BIOS from UEFI. Needs DHCP guard off on the VLAN, a check that
  switch DHCP snooping lets proxy-DHCP replies through, and either a signed shim or Secure Boot off.
- **Availability.** While the control plane is down, dev hosts that are already running stay reachable;
  only waking, provisioning and the other control-plane jobs stop. It can't wake its own host, so either
  that host never sleeps (and WoL is only for the other dev hosts), or the control plane runs on a small
  always-on host of its own.

## Packaging

The aim is for the `hq-devenv` repo to build and publish the control plane, so anyone can run it from a
released artefact plus their own config. Options:

| Option | How | For | Against |
|---|---|---|---|
| OCI image | Built in CI, published to a registry, run by Incus as an OCI app container (`incus launch ghcr:...`) | The familiar "build and publish" path. One immutable artefact per release | Incus runs an OCI image as one app with one entrypoint, so dnsmasq, sshd, the wake command and the other control-plane services need a supervisor such as s6-overlay. No cloud-init, so config comes in as environment variables and volumes. Incus's OCI support is newer than its system containers |
| PyPI package + cloud-init | A stock Debian/Ubuntu system container. An Incus profile from the repo carries cloud-init that installs the package (`uv tool install hq-devenv`) and runs `hq-devenv apply` with the site config. The package renders the dnsmasq and iPXE config, and manages the services | Fits the existing design: Incus profiles as YAML, declarative config, mise/uv tooling, LXC by default. The artefact is versioned and pinned in the profile. No image build pipeline | Distro packages are installed at first boot, not baked in. Rebuilding from the profile is the upgrade path |
| Incus image | A system container image built with distrobuilder in CI, published as a simplestreams remote | Native Incus, baked and immutable, and still a system container | Heaviest CI, and a simplestreams server to host |

Leaning: **PyPI package + cloud-init**, with the profile in the repo as the published deployable, since it
needs no image pipeline and matches "declarative config, minimal scripts". The OCI image stays an option if
a single published image matters more than system-container conveniences.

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

- Where the control plane runs: on the main dev host (which then never sleeps), or a small always-on host
- Packaging: PyPI + cloud-init, OCI image, or an Incus image (see [Packaging](#packaging))
- Whether IncusOS can terminate WireGuard on the host itself (check). If not, the dev host's WireGuard needs another home, such as a plain Debian host or a small container per host

- Access to 'test in prod'
  - Maintainer uses own boat to trial SignalK plugins, or home server for Home Assistant integrations
- mise bootstrap issues
  - Mise provides github client, needs github access for dotfiles repo
- Dotfiles location
  - `devenv` defined vs purely maintainer pref