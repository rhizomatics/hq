---
title: Incus
summary: A server of your own for containers and virtual machines - development hosts, OpenChamber and throwaway test environments
status: active
checked: 2026-12-30, written from Incus's docs and traps met on a working server; not followed from scratch. Command options checked on a 6.0.4 client
---

# Incus

[Incus](https://linuxcontainers.org/incus/) runs system containers, virtual machines and, in recent versions, Docker (OCI)
images on a Linux machine you own, with projects, snapshots and a remote API.

**Choose it when** you want long-lived development machines, or test environments that agents can make and throw away.
**Don't** when all you need is one container: Docker or Podman is less to run.

- **Needs:** a Linux host, ideally with an empty disk or partition for storage. For Docker images, both the server and
  client must support OCI: the 6.0 LTS doesn't.
- **Data:** instances and volumes in its storage pool; its database in `/var/lib/incus`.
- **Used by:** [development host](../dev-host/README.md), [step-ca](../step-ca/README.md), and one way to run [OpenChamber](../openchamber/README.md)
- **Next:** [setup](setup.md), [usage](usage.md), [remove](remove.md)
