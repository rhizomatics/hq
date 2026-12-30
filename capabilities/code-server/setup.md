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
  `cert:` and `cert-key:` in the same file, then `sudo systemctl restart code-server@$USER`.

## 4. Extensions and an agent

- Extensions come from [Open VSX](https://open-vsx.org), not Microsoft's marketplace, so a few aren't there:
  `code-server --install-extension <publisher>.<name>`, or a downloaded `.vsix` file.
- Install the agent's CLI with mise and sign in from the terminal. Its sidebar extension is optional.

## 5. Check it

- `curl -s http://127.0.0.1:8080/healthz` answers inside the container.
- `https://<domain>:<host-port>` asks for the password, with no certificate warning.
- A Markdown preview shows its content, which proves HTTPS is right.
- In a checkout of HQ, `claude` lists HQ's skills under `/`.
