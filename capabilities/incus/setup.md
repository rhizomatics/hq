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
- Give agents their own, restricted, with a bridge to itself. A new project's `default` profile is empty, so fill that too:

  ```bash
  incus network create <bridge>
  incus project create <project> \
    -c restricted=true \
    -c restricted.containers.nesting=allow \
    -c restricted.snapshots=allow \
    -c restricted.networks.access=<bridge> \
    -c restricted.storage-pools.access=<pool> \
    -c limits.instances=10 -c limits.memory=<total> -c limits.disk=<total>
  incus --project <project> profile set default limits.cpu=2 limits.memory=2GiB
  incus --project <project> profile device add default root disk path=/ pool=<pool> size=20GiB
  incus --project <project> profile device add default eth0 nic network=<bridge>
  ```

- **A restricted certificate isn't enough without `restricted=true` on the project.** It limits which projects a client sees, not what
  it does there: a privileged container, a host folder, or a proxy device to the host's Incus socket each lead to root on the host.
- Leave the other `restricted.*` settings at their defaults, which block all of those. If something needs one, the owner adds it by hand.
- `nesting` is there for podman or Docker inside a container. Leave it out if nobody needs them.
- A project with a total memory or disk limit refuses instances without their own, so set those in the profile. Allow for what else the
  host runs.

## 3. Clients

One certificate per machine, limited to the projects it needs:

```bash
incus config trust add <client> --projects <project> --restricted   # on the server: prints a token
incus remote add <name> <token>                                     # on the client
incus remote switch <name>
```

The token is a secret. If it would have to pass through a chat or an issue, send the client's certificate instead, which isn't:

```bash
incus remote generate-certificate                                   # on the client; send ~/.config/incus/client.crt
incus config trust add-certificate <file> --name <client> --projects <project> --restricted   # on the server
incus remote add <name> https://<address>:8443 --accept-certificate --project <project>       # on the client
```

Compare the SHA-256 fingerprints of both certificates, client's and server's, before trusting either.

Membership of `incus-admin` on the server is the same as root there. Don't give it to an agent's account.

For Docker images, on each client that creates instances:
`incus remote add docker https://docker.io --protocol oci --public`, and the same for `https://ghcr.io`. They need `skopeo` on the client.

## 4. Preview slots (optional)

Agents in a restricted project can't publish ports. So that people can open what they launch, forward a few fixed addresses once:

1. **On the server, the owner:** keep the slots out of DHCP, then one host port per service for each slot. `<host>` is the server's own address:

   ```bash
   incus network set <bridge> ipv4.dhcp.ranges=<subnet>.50-<subnet>.250
   incus network forward create <bridge> <host>
   incus network forward port add <bridge> <host> tcp 8201 <subnet>.11 8123    # slot 1, Home Assistant; and so on
   ```

   Don't set a default target address: it would take all of the host's other traffic.
2. **On each client:** copy [`preview-slots.example.toml`](preview-slots/preview-slots.example.toml) and
   [`mise-task.toml`](preview-slots/mise-task.toml) to the places they name, and fill them in. The script needs a restricted
   project with a memory limit, and nothing but Python and `incus`.

A second server is another `[[server]]` in that file, with the same ports. What to do with slots is in [usage](usage.md#previews).

## 5. Check it

- From the client, `incus launch images:debian/13 <project>-test --ephemeral </dev/null`, `incus exec <project>-test -- true`,
  then `incus stop <project>-test`, which deletes it.
- `incus project list` on an agent's machine shows only its projects.
- From an agent's machine, with that instance running, each of these is refused, and **not** because the instance wasn't found:

  ```bash
  incus config device add <project>-test p proxy listen=tcp:0.0.0.0:18999 connect=tcp:127.0.0.1:80
  incus config device add <project>-test h disk source=/ path=/host
  incus config set <project>-test security.privileged=true
  incus project set <project> restricted=false
  ```
- After the server reboots, instances with `boot.autostart=true` come back.

Write the address, projects and pool in the private repo, `reference/capabilities/incus.md`.
