# Use code-server

## Every day

- Install it as an app from the browser's address bar, or many keyboard shortcuts go to the browser.
- To see a dev server running on the host, use the Ports panel, or a
  [proxy device](setup.md#2-listen-inside-forward-from-the-host) of its own.
- Run agents in the terminal. A session ends with its terminal unless it's in a multiplexer
  ([development host](../dev-host/setup.md#4-a-terminal-multiplexersession-server-optional)).
- Checkouts here are separate from any other workspace's. Move work between them by pushing a branch, never by copying.

## Upgrade

Install the new release over the old one, then `sudo systemctl restart code-server@$USER`. Settings and extensions are
kept.

## Remove

`sudo systemctl disable --now code-server@$USER`, remove the package, the proxy device, and the two directories in the
[README](README.md). Push unpushed work first.

## Traps

| What you see | Why | Do |
|---|---|---|
| Blank preview or sidebar | not a secure context | [HTTPS](setup.md#3-https) |
| Password refused though it's right | two attempts a minute, and twelve more an hour | wait, then copy it from `config.yaml` |
| Extension not found | not on Open VSX | install its `.vsix` |
| Freezes that look like a memory leak | `/tmp` is `tmpfs`, and full | [development host](../dev-host/setup.md#gotchas-worth-knowing-before-you-hit-them) |
