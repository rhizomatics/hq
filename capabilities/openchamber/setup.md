# Set up OpenChamber

On a server, from its container image. For a laptop, or an install without a container, see
[Install](https://docs.openchamber.dev/install/), then go to step 4. `<name>`, `<version>`, `<pool>` and `<domain>` are yours.

## 1. Volumes

The image is replaced at each upgrade, and everything outside a volume goes with it. OpenChamber's docs list the first
four; the rest matter to an HQ.

| Path in the container | Holds | Without it |
|---|---|---|
| `/home/openchamber/.config` | settings, OpenCode's config, `gh`'s login | set up again |
| `/home/openchamber/.local` | session history, tools installed by mise | history lost |
| `/home/openchamber/.ssh` | the key made at first start | keys to register again |
| `/home/openchamber/workspaces`, or a path of your own | checkouts | unpushed work lost |
| `/home/openchamber/.claude` | Claude's login, global instructions, plugins | sign in and set up again |
| `/tmp` | agents' scratch files | fills the root disk, or memory where it's `tmpfs` |

Files directly in the home directory (`.claude.json`, `.gitconfig`, shell profiles) can't be volumes: keep them in dotfiles,
or copy them out before an upgrade.

Caches (`.cache`, `.npm`, `.bun`) stay on the root disk and grow by gigabytes, so make that 20 GB or more, or give `.cache`
a volume.

## 2. Create it

Pin a version rather than `latest`, so that an upgrade is a decision. It listens beyond the container, so it needs a
password.

**Docker or Podman:** the command in [Install](https://docs.openchamber.dev/install/#docker), with the volumes above added.

**Incus** (needs a client and server with OCI support):

```bash
incus remote add ghcr https://ghcr.io --protocol oci --public
incus init ghcr:openchamber/openchamber:<version> <name> -c boot.autostart=true -c limits.memory=<limit>
incus config device override <name> root size=20GiB

# for each row of the table: a volume, then where it goes
incus storage volume create <pool> <name>-claude size=5GiB
incus config device add <name> claude disk pool=<pool> source=<name>-claude path=/home/openchamber/.claude

incus config set <name> environment.OPENCHAMBER_UI_PASSWORD=<password>
incus start <name>
```

- The server runs as user 1000. A new volume belongs to root, so once started:
  `incus exec <name> -- chown openchamber:openchamber <path>` for each, and `chmod 1777 /tmp`.
- The password can be read by anyone who can read the instance's config. The owner types it; an agent never asks for it
  in chat.
- `/home/openchamber/.config` holds a GitHub token in plain text once GitHub is connected. Never sync it as dotfiles.

## 3. HTTPS, then devices

Over plain HTTP from another machine it works, but won't accept secrets, and the browser limits what the page can do.

- **Or skip HTTPS:** devices paired through the relay (below) don't use this port, so if all of them are, close it instead.
- Put a reverse proxy with a certificate for `<domain>` in front; [step-ca](../step-ca/README.md) can issue one for a private name. It must pass WebSockets and not buffer event streams:
  [Reverse Proxy](https://docs.openchamber.dev/reverse-proxy/) has whole configs for Caddy and Nginx.
- Set `OPENCHAMBER_TRUSTED_PROXIES` to the proxy's address **only if OpenChamber sees it connect from another address**, as on
  a Docker network. Without it there, HTTPS counts as HTTP, and one person's failed sign-ins lock out everybody. Loopback is
  always trusted, and an Incus proxy device that connects to `127.0.0.1` arrives as loopback, so it needs no setting. A
  proxy in another Incus container that connects straight to this one does need it: give that container a fixed address first.
- Once HTTPS works, make the plain HTTP port listen only where the reverse proxy reaches it. Through a proxy device every
  client looks like a trusted proxy, so one that skips HTTPS can claim any address.
- Phones: **Settings › Machines › Who can use this computer**, choosing the relay for use away from home. That's better
  than opening a port to the internet.

## 4. Tools, agents and repos

The image is made a [development host](../dev-host/README.md) like any other. It has no `sudo`, and leaves out `curl`, `zsh`, compilers and more.

1. From the server, run [`provision.sh`](../dev-host/setup.md#2-packages-mise-dotfiles-and-tools) with the user `openchamber`
   ([by hand](../dev-host/setup.md#with-docker-or-podman) on Docker or Podman). Add
   [the vault](../mise/setup.md#3-the-vault) if agents here need secrets, with a dev key of its own.
2. Sign in to the model provider in **Settings**.
3. Clone `hq`, the private repo beside it, and the product repos (`mise run checkout` in `hq`). Add each as a project.

## 5. HQ's configuration

In `~/.config/opencode/opencode.json`, which applies to every project. Merge into what's there, and delete any backup you
make once it works, since it copies whatever secrets the file holds:

```json
{
  "references": {
    "hq": {
      "path": "<path to the hq checkout>",
      "description": "HQ: the org's policies, strategies, projects and product registry. In any of the org's repos, read policies here (policies/<name>.md) rather than from the site. Read-only from other repos."
    }
  },
  "skills": ["<path or web address of skills every project should have>"]
}
```

- **Never put a token in this file.** Agents read it when asked about their configuration, and what they read goes to the
  model and into session history. For GitHub, use `gh`, signed in at step 4, rather than an MCP server with a token in its
  `headers`. For other MCP servers, sign in with OAuth, or refer to the value with
  [`{env:NAME}` or `{file:path}`](https://opencode.ai/docs/config#variables). Those keep it out of the file, not out of
  reach: an agent runs as the same user. If a token has been in here, revoke it; deleting it isn't enough.
- **Global instructions** come from `~/.claude/CLAUDE.md`, unless there's a `~/.config/opencode/AGENTS.md`.
- **Claude Code plugins aren't loaded.** List a plugin's `skills/` directory under `skills` instead.
- **`@path` imports in a `CLAUDE.md` aren't followed.** Give each repo an `AGENTS.md`.
- HQ's own skills show only in the `hq` project. That's right: they run from there.
- **Skills for every project, with any model,** go in the `skills` list above, not in each repo. An entry is a folder, or a web address with an
  [`index.json`](https://opencode.ai/docs/skills#catalogs), which picks up new versions by itself. A public GitHub repo
  will do: `https://raw.githubusercontent.com/<owner>/<repo>/main/<folder>/`.
- **Or install one from the catalogue:** Settings › Skills › Catalog, with `<owner>/<repo>` as a source. It finds a real `SKILL.md` at any depth, but not
  a Claude Code marketplace, which only points at other repos, nor links. An installed skill is a copy, and doesn't update by itself.

## 6. Check it

- After a restart of the container, sessions, sign-ins and checkouts are all still there.
- `df -h` shows a separate disk for every path in step 1.
- In the `hq` project, `/registry-check` with "dry run: load the skill, say which persona and model you are, and stop"
  answers as the process's persona.
- In a product repo, "which HQ policies apply here, and where did you read them?" names files in the local checkout.
