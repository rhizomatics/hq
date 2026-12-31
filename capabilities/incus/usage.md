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

**Give a snapshot an end date when you make it**, and Incus deletes it by itself: `--expiry 3d`, on `incus snapshot create` and
`incus storage volume snapshot create`. No clean-up job is needed. For one that exists already:

```bash
incus query -X PATCH "/1.0/storage-pools/<pool>/volumes/custom/<volume>/snapshots/<snapshot>?project=<project>" -d '{"expires_at": "<date>T00:00:00Z"}'
```

## Upgrade

With the distribution's package manager. Export what matters first, since the database can't go back a version. Upgrade
the clients too, then repeat the [check](setup.md#5-check-it).

## Previews

With [preview slots](setup.md#4-preview-slots-optional) set up:

```bash
mise run preview-slot launch <image> <name> --service homeassistant   # prints its address; --replace starts afresh
mise run preview-slot list                                            # who has which slot, and until when
incus exec "$(mise run -q preview-slot where <name>)" -- <command>    # whichever server it's on
mise run preview-slot remove <name>                                   # frees the slot
```

- It picks the server with most free memory, and never needs a server's name, so neither should a repo's own tasks.
- **A stopped preview still holds its slot and its memory allowance.** Remove it rather than stopping it.
- Each has a date, a week ahead unless `--days` says otherwise. `preview-slot tidy` deletes those past theirs:
  schedule it daily, on one machine.
- Tests and scratch instances that nobody opens don't need a slot: `incus launch` as usual.

## A throwaway platform

For a check that needs a running platform and no browser, such as a repo without a preview. It works with a certificate restricted
to one project, and needs no slot. For a Home Assistant component, `ha-repl scratch start` is simpler, and has devices, a login and a token
already: use a container when the container itself matters.

```bash
incus launch ghcr:home-assistant/home-assistant:stable <name> --ephemeral -c user.purpose="<repo>: <why>" </dev/null
incus list <name> -c 4 -f csv </dev/null        # its address; Home Assistant answers on port 8123 in under a minute
incus exec <name> -- mkdir -p /config/custom_components </dev/null
incus file push -r custom_components/<component> <name>/config/custom_components/ </dev/null
incus restart <name> </dev/null                 # so that Home Assistant loads the component
incus delete --force <name> </dev/null          # when finished
```

- Its address is on the server's own bridge, so only other instances there can reach it. If a person needs to open it, or the agent is on
  another machine, use a [preview slot](#previews).
- `--ephemeral` deletes it when it stops, but not on `incus restart`.
- For SignalK, the image is `docker:signalk/signalk-server`, on port 3000. Its `--sample-nmea0183-data` argument gives it data.
- **Don't point a tool that builds whole environments at a project agents share.** Destroying the environment deletes every
  instance in the project, other agents' too.

## Replace the system, keep the rest

`incus rebuild <image> <name>`, with the instance stopped, replaces only its root disk. Volumes, devices, limits and settings stay, and cloud-init runs again.
It's much less work than a new instance beside the old one, but there's no old one to go back to, and anything on the root disk is gone.

## Traps

- **`incus rebuild` refuses while the instance has snapshots.**
- **An instance's snapshot leaves out its volumes.** `incus snapshot create` covers the root disk; each volume needs `incus storage volume snapshot create`.
  So it's no backup of a home directory kept on a volume, and deleting it doesn't remove a secret that was on one.
- **Commands that take YAML wait for ever on an open stdin**, as in an agent's shell. Give them `</dev/null`.
- **`--project` goes before the subcommand.** After it, `incus exec <name> -- ...` passes it to the command inside.
- **`incus file push -r` into a missing folder** makes that folder from the source one, instead of putting it inside. Create
  the target first.
- **A network forward and a proxy device can't share a port:** the forward wins, without an error.
- **Incus client trust is fingerprint-pinned, not CA-validated**, for the Incus API itself (`core.https_address`, port 8443 by default). If you ever replace the *Incus daemon's own* TLS cert (as opposed to a service running inside a container), every other machine with an existing `https://` remote pointed at that host will get a certificate-mismatch error until it re-trusts the new fingerprint. Worth doing deliberately, not as a side effect of tidying up certs.
- **A tool that talks to the Incus API only over HTTPS will fail certificate verification if it connects by bare IP while the daemon's cert only has a DNS SAN.** The plain `incus` CLI's local-admin access (a unix socket, or an already-trusted remote) doesn't need the cert to validate at all, so this is easy to miss until something else needs real HTTPS — `incus-compose` is one example, since it needs HTTPS for its own OCI image handling even when invoked from the Incus host itself. Point the tool at the same hostname the cert actually covers (add it as a normal `incus remote`, trusted the usual way) rather than reissuing the daemon's cert with an IP SAN or disabling verification — especially if that cert is a real CA-signed one other machines already trust by fingerprint (see above), where reissuing it costs everyone a re-trust for no real gain.
- **A client's version must match the server's, not just be the distribution's default, if it will create Incus OCI (Docker-image) instances**. A distro-packaged `incus-client` can be noticeably older than the host's own install and simply lack OCI-remote support (no `--protocol oci` for `remote add` at all), failing with "remote doesn't exist" on any `incus launch <registry>:<image>`. Match the host's own package source (whatever that is for your Incus install) rather than falling back to the distro default, and add the registry remotes you need (`incus remote add <name> <url> --protocol oci --public`) the same way the host has them. Day-to-day use of an *already-created* instance (`start`/`stop`/`exec`/`restart`) doesn't need this — only creating one from a registry image does.
- **`incus-compose` needs a full certificate in practice.** It makes a project per compose file, named from the directory unless `name:` or
  `--project-name` says otherwise, plus two shared ones, for locks and cached images. With a restricted certificate the owner must create all three
  first, and if the project itself is restricted, allow `restricted.containers.lowlevel`, because it sets `raw.lxc`. That gives up most of the protection.
  For an agent's compose file, run Docker or podman inside a container launched with
  `security.nesting=true` instead: both work in a restricted project that allows nesting.
- **OCI (Docker-image) Incus instances and disk-device file mounts don't always mix.** Bind-mounting a host path onto a path the image's own entrypoint reads at startup (a single file, or a whole directory) can make the instance fail to start with no usable log — the app container's one process
  exits immediately and the instance goes straight to `STOPPED`. If that happens, skip the disk device
  entirely: start the instance with its stock config, then `incus file push` your config/certs
  directly into the running container (which persists in its own writable layer across restarts,
  unlike an ephemeral overlay), and reload the service in place
  (e.g. `incus exec <container> -- caddy reload --config ... --adapter caddyfile`) rather than
  restarting the whole instance.
