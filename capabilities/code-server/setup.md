# Set up code-server

On a [development host](../dev-host/setup.md), which has to exist first. `<container>`, `<host-port>` and `<domain>` are yours.

## Why not VS Code Remote-SSH

The point is that nothing touches the laptop. Remote-SSH still needs VS Code and runs an extension on it; code-server needs
only a browser.

## 1. Install

Download the release for your system from the [releases page](https://github.com/coder/code-server/releases), look at it,
and install it. On Debian or Ubuntu:

```bash
curl -fOL https://github.com/coder/code-server/releases/download/v<version>/code-server_<version>_amd64.deb
sudo dpkg -i code-server_<version>_amd64.deb
sudo systemctl enable --now code-server@$USER
```

If its user has no `sudo`, as the [development host guide](../dev-host/setup.md#2-packages-mise-dotfiles-and-tools) advises where agents work, do
this as root from the Incus host: `incus exec <container> -- bash`, then the same commands without `sudo`, and the user's name in
place of `$USER`.

Not the piped install script: some agent permission systems (Claude Code's included) block `curl | sh` and adding a package
source, because both change what the system trusts. The plain release is just as quick.

## 2. Listen inside, forward from the host

Leave code-server on its default, `127.0.0.1:8080` inside the container, with `auth: password`. Forward a port of the Incus
host to it with a proxy device, run where the `incus` client reaches the server:

```bash
incus config device add <container> code-server-proxy proxy \
  listen=tcp:0.0.0.0:<host-port> connect=tcp:127.0.0.1:8080
```

Never open that port to the internet. For access from outside, use a VPN or an SSH tunnel.

## 3. HTTPS

Markdown previews and extension panels, agent sidebars included, are **blank** over plain HTTP from anywhere but
`localhost`: the browser won't register the service worker they need. Either:

- **Quick:** `ssh -L 8080:127.0.0.1:8080 <host>`, then browse `http://localhost:8080`.
- **Lasting, behind a proxy:** if a web proxy on the host already has certificates, such as Caddy with [step-ca](../step-ca/README.md), let it serve
  `<domain>` and pass WebSockets on. code-server then has to listen on the container's own address: `bind-addr: 0.0.0.0:8080` in
  `~/.config/code-server/config.yaml`. The proxy device in step 2 isn't needed.
- **Lasting, on its own:** a certificate for `<domain>` (Let's Encrypt with a DNS challenge works for a private host), set as
  `cert:` and `cert-key:` in the same file, then `sudo systemctl restart code-server@$USER`,
  or as root from the Incus host, as in step 1.

## 4. Extensions and an agent

- Extensions come from [Open VSX](https://open-vsx.org), not Microsoft's marketplace, so a few aren't there:
  `code-server --install-extension <publisher>.<name>`, or a downloaded `.vsix` file.
- Install the agent's CLI with mise and sign in from the terminal. Its sidebar extension is optional.

**Keep both the extensions and the settings in files the build reads**, so that a rebuild brings them back and none is lost with the old container:

| What | Where it's kept | How a rebuild restores it |
|---|---|---|
| Extensions | `extensions.txt`, one ID to a line, beside the script that builds the container | `xargs -n1 code-server --install-extension < extensions.txt` |
| `~/.local/share/code-server/User/settings.json`, `keybindings.json` and `snippets/` | [dotfiles](../../reference/dotfiles.md), tracked on development hosts. Look for tokens before tracking them | `mise bootstrap` |
| `~/.config/code-server/config.yaml` | the build script, without the password | written by the script, with a new password. **Never track this file:** it holds the password in plain text |

An extension installed by hand is lost at the next rebuild unless it's added to the list. To see what differs:
`diff <(sort extensions.txt) <(code-server --list-extensions | sort)`.

## 5. Check it

- `curl -s http://127.0.0.1:8080/healthz` answers inside the container.
- `https://<domain>:<host-port>` asks for the password, with no certificate warning.
- A Markdown preview shows its content, which proves HTTPS is right.
- The `diff` in step 4 prints nothing, and the editor has your settings.
- In a checkout of HQ, `claude` lists HQ's skills under `/`.
