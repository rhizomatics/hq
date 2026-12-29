# Development server build

How to turn a spare Incus host into a self-hosted, browser-only "Codespaces": a full dev environment
(editor, repos, tests, an agent) that a laptop reaches only through a browser tab or SSH — no repo
code, extensions, or language tooling ever runs on the laptop itself.

Everything below is generic: replace `<host>` with your Incus host's address, `<domain>` with
whatever hostname you point at it, and treat every cert/path as an example. Keep the instance-specific
version of this (real hostnames, IPs, fingerprints) in a private note, not here.

## 1. Pick the instance type

- **LXC container**, not a VM: enough isolation for dev/test work, far less overhead. Reach for an
  Incus VM only if a repo needs Docker-in-Docker or a different kernel than the host's.
- Give it real resource limits (`limits.cpu`, `limits.memory`, a sized root disk) rather than letting
  it run unconstrained — it will share the host with whatever else is already there.
- `boot.autostart=true` so it survives a host reboot.

## 2. code-server, not VS Code Remote-SSH

The point of this setup is that *nothing* touches the laptop — no VS Code install, no Remote-SSH extension, no local language runtime. Remote-SSH's local extension still runs locally on the client machine; code-server needs only a browser.

Install the official release directly (`.deb` from the project's GitHub releases, or the equivalent for your distro) rather than piping the install script to a shell — some agent permission systems
(including Claude Code's) block `curl | sh` and "add a new apt/yum repository" as a single pattern, regardless of the target, because both change what the system trusts. Downloading the plain release artifact and inspecting it first avoids that, and is just as fast.

Bind code-server to `127.0.0.1` inside the container only; don't expose it directly on all interfaces. Use an Incus **proxy device** to forward the host's own address/port into the container:

```
incus config device add <container> code-server-proxy proxy \
  listen=tcp:0.0.0.0:<host-port> connect=tcp:127.0.0.1:<port>
```

### Webviews need a secure context

code-server's webviews (markdown preview, and any extension's custom panel — including editor-integrated AI assistant sidebars) silently render **blank** over plain HTTP from a non-`localhost` address: the browser refuses to register the service worker they depend on unless the origin is HTTPS or
`localhost`. Two fixes, in order of effort:

- Quick: reach it via an SSH tunnel (`ssh -L <port>:127.0.0.1:<port> ...`) and browse `localhost`.
- Durable: give code-server a real TLS cert (`cert:`/`cert-key:` in its `config.yaml`) for whatever
  hostname resolves to the host, and browse that hostname directly. A real CA-signed cert (e.g. via an
  existing DNS-01/Let's Encrypt setup) means no browser warning either.

## 3. mise for consistent tooling

Use [mise](https://mise.jdx.dev) inside the container for anything you'd normally keep version-pinned across dev hosts (a CLI like `gh`, an agent CLI, language runtimes) — same tool, same config shape, as every other dev host.

If an agent's permission system blocks mise's own `curl | sh` installer and its apt-repo variant (same reasoning as above), fall back to the plain release tarball: download it from the project's GitHub releases, inspect its contents, and extract the binary by hand into `~/.local/bin`. No piped script,
no new package source, same end result.

## 4. A headless browser, for an agent to drive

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
- A person watching the same app doesn't need this browser at all: open the app's own port from a normal browser (via another proxy device, as in step 2), and let the agent drive its separate headless copy blind.

## 5. A terminal multiplexer/session server (optional)

A server-backed terminal multiplexer (sessions persist across disconnects and reattach from any device) is a useful addition for long-running or agent-orchestrated terminal sessions, separate from
code-server's own integrated terminal. If you add one:

- Prefer its plain binary/tarball release over a piped installer, for the same trust-store reasons as above.
- Decide deliberately which remote-access path it gets. Some of these tools bundle more than one (their own SSH-style access, a built-in mesh-VPN option) — pick one rather than enabling everything the installer defaults to, and keep whichever you don't use off by not passing its enabling flag, rather than hunting for a "disable" switch that may not exist.
- If it needs SSH and the host doesn't already run one on the container, install `openssh-server` there and harden it immediately: key-only auth, no root login, `AllowUsers` restricted to the one account that needs it. Expose it on its own proxied host port, distinct from code-server's.

## 6. Support for Playwright

Use `npx playwright install-deps chromium` to install expected deps.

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
- **Incus client trust is fingerprint-pinned, not CA-validated**, for the Incus API itself (`core.https_address`, port 8443 by default). If you ever replace the *Incus daemon's own* TLS cert (as opposed to a service running inside a container), every other machine with an existing `https://` remote pointed at that host will get a certificate-mismatch error until it re-trusts the new fingerprint. Worth doing deliberately, not as a side effect of tidying up certs.
- **A tool that talks to the Incus API only over HTTPS will fail certificate verification if it connects by bare IP while the daemon's cert only has a DNS SAN.** The plain `incus` CLI's local-admin access (a unix socket, or an already-trusted remote) doesn't need the cert to validate at all, so this is easy to miss until something else needs real HTTPS — `incus-compose` is one example, since it needs HTTPS for its own OCI image handling even when invoked from the Incus host itself. Point the tool at the same hostname the cert actually covers (add it as a normal `incus remote`, trusted the usual way) rather than reissuing the daemon's cert with an IP SAN or disabling verification — especially if that cert is a real CA-signed one other machines already trust by fingerprint (see above), where reissuing it costs everyone a re-trust for no real gain.
- **The container's own `incus` client needs to match the host's, not just Debian's default package, if anything inside it will create Incus OCI (Docker-image) instances of its own** — a
  common need once the dev environment is also used to spin up throwaway test/preview environments. A distro-packaged `incus-client` can be noticeably older than the host's own install and simply lack OCI-remote support (no `--protocol oci` for `remote add` at all), failing with "remote doesn't exist" on any `incus launch <registry>:<image>`. Match the host's own package source (whatever that is for your Incus install) rather than falling back to the distro default, and add the registry remotes you need (`incus remote add <name> <url> --protocol oci --public`) the same way the host has them. Day-to-day use of an *already-created* instance (`start`/`stop`/`exec`/`restart`) doesn't need this — only creating one from a registry image does.
- **If that container's `incus` client is `incus-compose` rather than plain `incus`, it brings its own project model that a host with a small, fixed set of named projects needs to account for.** It creates one Incus project per compose project it manages — named from the compose directory unless `name:`/`--project-name` says otherwise — plus two of its own shared by every invocation on the host regardless of target: a locks/sidecars project and an OCI image-cache project. If a restricted certificate scopes what this container's agent may touch to an enumerated list of projects, that list has to include incus-compose's two global ones before `incus-compose` works at all for that identity, and every compose project it manages should have its name pinned explicitly to one of the already-approved projects — otherwise the directory-name default quietly creates a new project the certificate was never updated to cover.

- **OCI (Docker-image) Incus instances and disk-device file mounts don't always mix.** Bind-mounting a host path onto a path the image's own entrypoint reads at startup (a single file, or a whole directory) can make the instance fail to start with no usable log — the app container's one process
  exits immediately and the instance goes straight to `STOPPED`. If that happens, skip the disk device
  entirely: start the instance with its stock config, then `incus file push` your config/certs
  directly into the running container (which persists in its own writable layer across restarts,
  unlike an ephemeral overlay), and reload the service in place
  (e.g. `incus exec <container> -- caddy reload --config ... --adapter caddyfile`) rather than
  restarting the whole instance.
