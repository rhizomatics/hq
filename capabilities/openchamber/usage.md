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
   copy them back, or they're lost in step 4.
3. Copy out `.claude.json`, `.gitconfig` and anything else directly in the home directory that isn't in dotfiles.
4. Incus: `incus stop <name>`, `incus rebuild ghcr:openchamber/openchamber:<version> <name>`, `incus start <name>`. Docker:
   remove the container, not its volumes, and run the new version with the same options.
5. Run the [checks](setup.md#6-check-it).

## Back up

Snapshot the volumes for `.config`, `.local` and `.claude`. Treat a snapshot as a secret: it holds logins and tokens.
Checkouts need only their branches pushed.

## Remove

1. Push every branch, and move anything worth keeping out of its memory, Todos and Plans.
2. Revoke its GitHub sign-in, its SSH key and its paired devices.
3. Delete the container and its volumes.
4. If nothing else uses OpenCode, delete `.opencode/` from `hq`, with `site/scripts/build-opencode.mjs`, its mise task, and
   its functions and check in `site/scripts/lib/hq-docs.mjs`. If plain OpenCode replaces it, change `OPENCODE_PROVIDER` there
   instead.

## Traps

| What you see | Why | Do |
|---|---|---|
| Update fails with `EACCES` | the image's files belong to root | [replace the image](#upgrade) |
| Claude signed out after an upgrade | `.claude` wasn't a volume | add it, sign in again |
| A process runs with no persona | `.opencode/` is missing or old | `mise run opencode` |
| An agent doesn't know a repo's rules | they're behind an `@` import in `CLAUDE.md` | put them in `AGENTS.md` |
| Settings won't take a secret over HTTPS | the proxy isn't trusted | `OPENCHAMBER_TRUSTED_PROXIES` |
| Page loads, but messages fail or stall | the proxy blocks WebSockets, or buffers | its [Reverse Proxy](https://docs.openchamber.dev/reverse-proxy/) page |
| `ps: command not found` | a minimal image | read `/proc`, or `openchamber logs` where the CLI is installed |
