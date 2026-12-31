# Set up a development host

How to turn a spare Incus host into a self-hosted, browser-only "Codespaces": a full dev environment
(editor, repos, tests, an agent) that a laptop reaches only through a browser tab or SSH — no repo
code, extensions, or language tooling ever runs on the laptop itself.

Everything below is generic: replace `<host>` with your Incus host's address, `<domain>` with
whatever hostname you point at it, and treat every cert/path as an example. Keep the instance-specific
version of this (real hostnames, IPs, fingerprints) in a private note, not here
([Capabilities](../README.md#for-an-agent)).

## 1. Pick the instance type

- **LXC container**, not a VM: enough isolation for dev/test work, far less overhead. Reach for an
  Incus VM only if a repo needs a different kernel than the host's. Docker and Compose run in a container with
  `security.nesting=true`; better still, in a separate one, so that this one doesn't need nesting.
- Give it real resource limits (`limits.cpu`, `limits.memory`, a sized root disk) rather than letting
  it run unconstrained — it will share the host with whatever else is already there.
- `boot.autostart=true` so it survives a host reboot.
- **Put what must outlive the container on volumes**, so that it can be rebuilt from this guide at any time. Create them, and attach them before
  anyone works in it:

  | Path | Holds | Without it |
  |---|---|---|
  | `~/Projects`, or your own path | checkouts | unpushed work lost |
  | `~/.claude` | Claude's login, session history, plugins | sign in again, history lost |
  | `~/.config` | tools' settings, `gh`'s login, the vault | set up again; **a secret that's only here is lost** |
  | `/tmp` | scratch files | fills memory ([below](#gotchas-worth-knowing-before-you-hit-them)) |

  ```bash
  incus storage volume create <pool> <container>-claude size=10GiB
  incus config device add <container> claude disk pool=<pool> source=<container>-claude path=/home/<user>/.claude
  ```

  A new volume belongs to root: `chown` each to the user.
- Files directly in the home directory (`.claude.json`, `.gitconfig`, `.ssh`) aren't covered. Keep them in dotfiles, or copy them.

## 2. Packages, mise, dotfiles and tools

From where `incus` reaches the container, with `hq` checked out, in a terminal:

```bash
PROJECT=<project> DOTFILES=<owner>/<dotfiles repo> DOTFILES_ENV=<environments> capabilities/dev-host/provision.sh <container> <user>
```

The user must exist, and own their home and any volumes in it. It stops for a GitHub login and a signing key, and is safe to run again.
[`DOTFILES_ENV`](../../reference/dotfiles.md#roles-decide-what-a-host-loads) is what `host-env` will print there, such as `development,server,debian`.

| Step | As | Does |
|---|---|---|
| [`root.sh`](root.sh) | root | the few packages the next step needs |
| [`user.sh`](user.sh) | the user | mise, checked against its checksum, the GitHub login, dotfiles, tools, the signing key |
| `root.sh` again | root | every package in the user's `[bootstrap.packages]`, and fails if one is still missing |

**Why two users:** `mise bootstrap` installs packages through `sudo`, which an agent's user shouldn't have, and root has no mise. So the
user's mise only says which packages are missing, and root installs those names with `apt`. **`mise bootstrap` with `--skip packages` and nothing
after it leaves a host without its compilers**, and nothing says so until a build fails.

- **Add a system package** to the mise config, never by hand or in one host's build script: by hand, it's gone at the next rebuild.
  Then run `provision.sh` again on each host.
- To see what's missing, as the user: `mise bootstrap packages status`.
- Add the [vault](../mise/setup.md#3-the-vault) only if agents there need secrets.
- **No sudo isn't a wall.** The user can edit their own mise config, so whoever runs `provision.sh` installs whatever Debian packages it names.
  Where agents work there, read the list first: `mise bootstrap packages status --missing`, as the user.
- **`UNATTENDED=1`** skips the GitHub login and the signing key. A rebuild keeps both if `~/.config` and `~/.ssh` are on volumes. Without the login,
  a new host can't fetch private dotfiles, so it stops there; without the key, it can't sign commits. Run it again in a terminal to finish.
- A dotfile deleted on this host but not yet saved with `mise dot save` comes back at the next run.
- `mise_version` in `user.sh` is only what a new host starts with: change it with both checksums. A host that has mise keeps its own version.
- **These scripts are the source.** An app's own build script calls them from an `hq` checkout, and doesn't copy them.

### With Docker or Podman

`provision.sh` drives only `incus`. This does the same by hand, from `capabilities/dev-host`, with `podman` in place of `docker` if that's yours.
**Not run yet**: it's `provision.sh` translated.

```bash
c=<container> user=<user> home=/home/<user>
docker exec -u root $c sh -c 'rm -rf /opt/dev-host && mkdir -m 755 /opt/dev-host'
for f in root.sh user.sh; do docker cp $f $c:/opt/dev-host/$f; done
docker exec -u root $c sh -c 'chown root:root /opt/dev-host/* && chmod 755 /opt/dev-host/*'
docker exec -u root $c /opt/dev-host/root.sh $user
docker exec -it -u root $c runuser -u $user -- env -i HOME=$home USER=$user TERM=$TERM PATH=/usr/local/bin:/usr/bin:/bin \
  DOTFILES=<owner>/<dotfiles repo> DOTFILES_ENV=<environments> /opt/dev-host/user.sh
docker exec -u root $c /opt/dev-host/root.sh $user
```

## 3. A headless browser, for an agent to drive

If an agent in this environment needs to exercise a web app under test (navigate, click, read the page), it needs its own browser — there's no desktop Chrome it could attach to the way a desktop
agent session can.

- Install [Playwright](https://playwright.dev) and a **named browser channel**
  (`npx playwright install chrome`) — not the generic `chromium` bundle. Playwright MCP's `--browser`
  flag only accepts `chrome`, `firefox`, `webkit` or `msedge`; the plain `chromium` install isn't one
  of them and won't be found without also passing `--executable-path`.
- Register Playwright's MCP server with the agent at user scope, headless:
  ```
  claude mcp add playwright --scope user -- npx -y @playwright/mcp@latest --headless --isolated
  ```
- This gives the agent a fresh, signed-out browser profile — fine for an app under active development, not a substitute for a real logged-in session if a test needs one.
- A person watching the same app doesn't need this browser at all: open the app's own port from a normal browser (via another [proxy device](../code-server/setup.md#2-listen-inside-forward-from-the-host)), and let the agent drive its separate headless copy blind.

## 4. A terminal multiplexer/session server (optional)

A server-backed terminal multiplexer (sessions persist across disconnects and reattach from any device) is a useful addition for long-running or agent-orchestrated terminal sessions, separate from
code-server's own integrated terminal. If you add one:

- Prefer its plain binary/tarball release over a piped installer, for the same trust-store reasons as above.
- Decide deliberately which remote-access path it gets. Some of these tools bundle more than one (their own SSH-style access, a built-in mesh-VPN option) — pick one rather than enabling everything the installer defaults to, and keep whichever you don't use off by not passing its enabling flag, rather than hunting for a "disable" switch that may not exist.
- If it needs SSH and the host doesn't already run one on the container, install `openssh-server` there and harden it immediately: key-only auth, no root login, `AllowUsers` restricted to the one account that needs it. Expose it on its own proxied host port, distinct from code-server's.

## 5. Support for Playwright

Use `npx playwright install-deps chromium` to install expected deps.

## 6. An editor or agent workspace

Add [code-server](../code-server/README.md), an agent's own CLI, or both.

## 7. Check it

- `incus list <container>` shows it running, and it comes back after the host reboots.
- `mise bootstrap packages status --missing` succeeds, `mise ls` lists the tools, and `gh auth status` succeeds.
- `df -h /tmp` shows a disk, not `tmpfs` (see below).
- One repo's checkout passes its own tests.

## Rebuild it

**Upgrade in place by default** ([code-server](../code-server/usage.md#upgrade), [OpenChamber](../openchamber/usage.md#upgrade)). A rebuild is for a host
that's broken, or was built differently. The first one takes an evening, because every key has to be made again and approved elsewhere; with `~/.claude`,
`~/.config` and `~/.ssh` on volumes, later ones need no new keys.

**Run it from the Incus host**, with an agent there if you use one. An agent inside a container can't see the host, so its owner ends up carrying every
command and result between the two.

Build the new one **beside** the old, and delete the old only when the new has been in use for a week or two.

1. List what's only on the old one: secrets in its vault, keys in `~/.ssh`, its Incus certificate, `~/.claude`, files in the home directory,
   packages and timers added by hand, and in each checkout anything uncommitted, unpushed or stashed.
2. Create the new one under another name, following this guide. Keep the **same user name and checkout path**: Claude files its history by path.
3. With no agent running on either, copy `~/.claude/projects` (session history), and `~/.claude/history.jsonl` if it's there. Sign in afresh rather
   than copying logins.
4. Give it new keys: SSH, vault and Incus. Then the old one's can be revoked without breaking it.
5. Run [the checks](#7-check-it), stop the old one with `boot.autostart=false`, and move its port or host name over.
6. After the wait, follow [remove](remove.md) for the old one, and revoke its keys and certificate.

Two at full size may not fit in the host's memory, so stop the old one's agents first.

## Gotchas worth knowing before you hit them

- **`/tmp` is tmpfs by default inside the container** (systemd's `tmp.mount`, sized at 50% of RAM), and
  nothing prunes it on its own. An agent working inside the container — building venvs, git worktrees, or
  anything else it treats as scratch space — fills it over days, and that counts straight against the
  instance's memory limit rather than disk, until the container grinds to a halt. In one case this looked
  like a memory leak and the limit was raised repeatedly chasing it, when the fix was giving `/tmp` its own
  disk: a dedicated custom volume sized independently of root, attached as a disk device at `/tmp`
  (`incus config device add <instance> tmp-disk disk pool=<pool> source=<instance>-tmp path=/tmp`), with
  `tmp.mount` masked (`systemctl mask tmp.mount`) so nothing remounts tmpfs over it, and `/tmp`'s mode put
  back to `1777 root:root` after attaching. Pair it with a scheduled cleanup job inside the instance (a
  script per systemd timer, or cron) that prunes what accumulates there — an agent's scratch directories
  older than a day or two is the common case — so the fix doesn't just delay the same problem.

- **Replacing the root disk can delete dotfiles on every other host.** Where `~/.local` is on a volume, mise's history outlives the files
  directly in the home directory. mise takes them for deleted, suggests `mise dot save`, and the next sync publishes the deletion. `provision.sh`
  puts them back first, so run it before anything else, `mise` included.

Traps in Incus itself are in [its own guide](../incus/usage.md#traps).
