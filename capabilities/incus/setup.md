# Set up Incus

## 1. The server

1. [Install it](https://linuxcontainers.org/incus/docs/main/installing/). Distributions such as Debian carry the LTS, which
   lacks OCI support; the Zabbly packages follow the feature releases. Use the same source for server and clients.
2. `sudo incus admin init`: a new bridge, and a `zfs` or `btrfs` pool on an empty disk or partition. A pool in a loop file is
   slower and can't be shrunk.
3. Listen only on the network that needs it: `incus config set core.https_address=<address>:8443`. Never on the internet.

## 2. Projects: whose is what

Agents may break what's theirs, so make the line one the server enforces:

- Keep long-lived and personal instances in projects no agent can reach.
- Give agents their own: `incus project create <project>`. It starts with an empty `default` profile, so add a disk and a
  network to that before launching anything:

  ```bash
  incus --project <project> profile device add default root disk path=/ pool=<pool>
  incus --project <project> profile device add default eth0 nic network=<bridge>
  ```

## 3. Clients

One certificate per machine, limited to the projects it needs:

```bash
incus config trust add <client> --projects <project> --restricted   # on the server: prints a token
incus remote add <name> <token>                                     # on the client
incus remote switch <name>
```

Membership of `incus-admin` on the server is the same as root there. Don't give it to an agent's account.

For Docker images, on each client that creates instances:
`incus remote add docker https://docker.io --protocol oci --public`, and the same for `https://ghcr.io`.

## 4. Check it

- From the client, `incus launch images:debian/13 <project>-test --ephemeral </dev/null`, `incus exec <project>-test -- true`,
  then `incus stop <project>-test`, which deletes it.
- `incus project list` on an agent's machine shows only its projects.
- After the server reboots, instances with `boot.autostart=true` come back.

Write the address, projects and pool in the private repo, `reference/capabilities/incus.md`.
