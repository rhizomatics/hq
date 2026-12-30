# Use Incus

## Every day

| To | Run |
|---|---|
| See everything you can reach | `incus list --all-projects` |
| Make a throwaway container | `incus launch images:debian/13 <name> --ephemeral </dev/null` |
| Work inside one | `incus exec <name> -- bash` |
| Publish a port | `incus config device add <name> <device> proxy listen=tcp:<address>:<port> connect=tcp:127.0.0.1:<port>` |
| Save before a risky change | `incus snapshot create <name> <snapshot>` |

- Use `--ephemeral` for anything rebuilt each time, and delete what you made when finished.
- Never touch an instance you didn't make, unless its project says you may.
- Give one environment one project: `incus project delete <project> --force` then clears all of it.

## Back up

A snapshot is on the same disk, so it isn't a backup. For what can't be rebuilt, `incus export <name> <file>` and
`incus storage volume export <pool> <volume> <file>`, kept on another machine. Exporting an instance leaves out its attached
volumes. The [full server](https://linuxcontainers.org/incus/docs/main/backup/) is `/var/lib/incus` and the pool.

## Upgrade

With the distribution's package manager. Export what matters first, since the database can't go back a version. Upgrade
the clients too, then repeat the [check](setup.md#4-check-it).

## Traps

- **Commands that take YAML wait for ever on an open stdin**, as in an agent's shell. Give them `</dev/null`.
- **`--project` goes before the subcommand.** After it, `incus exec <name> -- ...` passes it to the command inside.
- **`incus file push -r` into a missing folder** makes that folder from the source one, instead of putting it inside. Create
  the target first.
- **A network forward and a proxy device can't share a port:** the forward wins, without an error.
- **Incus client trust is fingerprint-pinned, not CA-validated**, for the Incus API itself (`core.https_address`, port 8443 by default). If you ever replace the *Incus daemon's own* TLS cert (as opposed to a service running inside a container), every other machine with an existing `https://` remote pointed at that host will get a certificate-mismatch error until it re-trusts the new fingerprint. Worth doing deliberately, not as a side effect of tidying up certs.
- **A tool that talks to the Incus API only over HTTPS will fail certificate verification if it connects by bare IP while the daemon's cert only has a DNS SAN.** The plain `incus` CLI's local-admin access (a unix socket, or an already-trusted remote) doesn't need the cert to validate at all, so this is easy to miss until something else needs real HTTPS — `incus-compose` is one example, since it needs HTTPS for its own OCI image handling even when invoked from the Incus host itself. Point the tool at the same hostname the cert actually covers (add it as a normal `incus remote`, trusted the usual way) rather than reissuing the daemon's cert with an IP SAN or disabling verification — especially if that cert is a real CA-signed one other machines already trust by fingerprint (see above), where reissuing it costs everyone a re-trust for no real gain.
- **A client's version must match the server's, not just be the distribution's default, if it will create Incus OCI (Docker-image) instances**. A distro-packaged `incus-client` can be noticeably older than the host's own install and simply lack OCI-remote support (no `--protocol oci` for `remote add` at all), failing with "remote doesn't exist" on any `incus launch <registry>:<image>`. Match the host's own package source (whatever that is for your Incus install) rather than falling back to the distro default, and add the registry remotes you need (`incus remote add <name> <url> --protocol oci --public`) the same way the host has them. Day-to-day use of an *already-created* instance (`start`/`stop`/`exec`/`restart`) doesn't need this — only creating one from a registry image does.
- **If the client is `incus-compose` rather than plain `incus`, it brings its own project model that a host with a small, fixed set of named projects needs to account for.** It creates one Incus project per compose project it manages — named from the compose directory unless `name:`/`--project-name` says otherwise — plus two of its own shared by every invocation on the host regardless of target: a locks/sidecars project and an OCI image-cache project. If a restricted certificate scopes what an agent may touch to an enumerated list of projects, that list has to include incus-compose's two global ones before `incus-compose` works at all for that identity, and every compose project it manages should have its name pinned explicitly to one of the already-approved projects — otherwise the directory-name default quietly creates a new project the certificate was never updated to cover.
- **OCI (Docker-image) Incus instances and disk-device file mounts don't always mix.** Bind-mounting a host path onto a path the image's own entrypoint reads at startup (a single file, or a whole directory) can make the instance fail to start with no usable log — the app container's one process
  exits immediately and the instance goes straight to `STOPPED`. If that happens, skip the disk device
  entirely: start the instance with its stock config, then `incus file push` your config/certs
  directly into the running container (which persists in its own writable layer across restarts,
  unlike an ephemeral overlay), and reload the service in place
  (e.g. `incus exec <container> -- caddy reload --config ... --adapter caddyfile`) rather than
  restarting the whole instance.
