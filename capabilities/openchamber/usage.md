# Use OpenChamber

## Every day

- **Run a process:** `/<skill-name>` in the `hq` project. It runs as its persona, on its model, in a session of its own,
  and reports back to the session it was started from.
- **Talk to a persona:** pick it as the session's agent in the `hq` project.
- **Work in a product:** start the session in that repo's project. Several at once in one repo: a worktree each.
- **Secrets:** give them on the card an agent opens, never in chat.
- **After changing a persona, or a process's persona, skill or model:** `mise run opencode` in `hq`. `check-hq` fails until
  it's done.

## What to keep out of it

OpenChamber's memory, Todos, Plans and saved workflows can't be seen by any other tool, and don't survive leaving it.

| For | Use |
|---|---|
| Decisions, plans, lessons | `projects/`, the product repo's docs, or a guide here |
| To-dos | hq issues |
| Recurring agent work | the processes and their routines; a second copy here would file everything twice |
| Recurring work on the home network | a script and a timer on that machine |
| A one-off reminder or check | OpenChamber's schedule |

## Upgrade

**Not with the update button, in a container.** It runs as a user who can't write to the image's files, so it fails with
`EACCES` and starts the old version again, leaving a partial copy in `~/.bun`. Replace the image instead:

1. Let running sessions finish, and read the release notes.
2. Check every path in [setup](setup.md#1-volumes) is a volume. For one that isn't: copy its files out, add the volume, and
   copy them back, or they're lost in step 5.
3. Copy out whatever is directly in the home directory and isn't in dotfiles: `.claude.json`, and `.gitconfig` and shell profiles if
   you don't keep them there.
4. Delete the container's own snapshots, since `incus rebuild` refuses while it has any. Snapshots of its volumes can stay.
5. Incus: `incus stop <name>`, `incus rebuild ghcr:openchamber/openchamber:<version> <name>`, `incus start <name>`. Docker:
   remove the container, not its volumes, and run the new version with the same options.
6. **Before anything else, `mise` included:** [`provision.sh`](../dev-host/setup.md#2-packages-mise-dotfiles-and-tools), or its steps
   [by hand](../dev-host/setup.md#with-docker-or-podman) on Docker or Podman. System packages and the dotfiles in the
   home directory went with the old image, and mise would publish those files as deleted to every other host.
7. Put back what you copied out in step 3, and run the [checks](setup.md#6-check-it). To go back, rebuild with the previous version.

All of it can be one script, run from the server. Used on 2026-12-31, from 2.12.0 to 2.12.1.

## Back up

Snapshot the volumes for `.config`, `.local` and `.claude`. Treat a snapshot as a secret: it holds logins and tokens.
Checkouts need only their branches pushed.

## Traps

| What you see | Why | Do |
|---|---|---|
| Update fails with `EACCES` | the image's files belong to root | [replace the image](#upgrade) |
| Claude signed out after an upgrade | `.claude` wasn't a volume | add it, sign in again |
| A process runs with no persona | `.opencode/` is missing or old | `mise run opencode` |
| An agent doesn't know a repo's rules | they're behind an `@` import in `CLAUDE.md` | put them in `AGENTS.md` |
| Settings won't take a secret over HTTPS | the proxy sends no `X-Forwarded-Proto`, or connects from an address that isn't loopback or trusted | [HTTPS](setup.md#3-https-then-devices) |
| Page loads, but messages fail or stall | the proxy blocks WebSockets, or buffers | its [Reverse Proxy](https://docs.openchamber.dev/reverse-proxy/) page |
| `npm ci` or `npm install` leaves out dev packages, so linters and hooks fail | the container sets `NODE_ENV=production` | `npm ci --include=dev` |
| `ps: command not found` | a minimal image | read `/proc`, or `openchamber logs` where the CLI is installed |
