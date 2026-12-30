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
  Incus VM only if a repo needs Docker-in-Docker or a different kernel than the host's.
- Give it real resource limits (`limits.cpu`, `limits.memory`, a sized root disk) rather than letting
  it run unconstrained — it will share the host with whatever else is already there.
- `boot.autostart=true` so it survives a host reboot.

## 2. mise for consistent tooling

Set up [mise](../mise/setup.md) inside the container, as on every other machine: it installs the pinned tools (`gh`, an
agent's CLI, language runtimes) and brings the shared config. Add the [vault](../mise/setup.md#3-the-vault) only if agents
there need secrets.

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
- `mise ls` lists the tools, and `gh auth status` succeeds.
- `df -h /tmp` shows a disk, not `tmpfs` (see below).
- One repo's checkout passes its own tests.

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

Traps in Incus itself are in [its own guide](../incus/usage.md#traps).
