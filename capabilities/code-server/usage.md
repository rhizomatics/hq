# Use code-server

## Every day

- Install it as an app from the browser's address bar, or many keyboard shortcuts go to the browser.
- To see a dev server running on the host, use the Ports panel, or a
  [proxy device](setup.md#2-listen-inside-forward-from-the-host) of its own.
- Run agents in the terminal. A session ends with its terminal unless it's in a multiplexer
  ([development host](../dev-host/setup.md#4-a-terminal-multiplexersession-server-optional)).
- If another workspace shares the checkouts on one volume, don't have both working in the same repo at once: use a worktree each. If they're
  separate, move work by pushing a branch, never by copying.

## Upgrade

In place, not by building a new container: nothing has to be set up again. Install the new release over the old one, after checking its checksum, then
`sudo systemctl restart code-server@$USER`. Settings and extensions are kept. If its user has no `sudo`, do this from the Incus host with `incus exec`, along
with the system's packages. Change the version in the build script too, or the next rebuild goes back to the old one.

It makes a good script, run from the Incus host: snapshot the container, upgrade packages and code-server, run the development host's
[`provision.sh`](../dev-host/setup.md#2-packages-mise-dotfiles-and-tools), update the extensions, restart, check. It takes about a minute. Restarting ends every
terminal, and any agent in one, so it should ask first. `code-server` has no `--update-extensions`: use `--install-extension <id> --force` for each.

## Traps

| What you see | Why | Do |
|---|---|---|
| Blank preview or sidebar | not a secure context | [HTTPS](setup.md#3-https) |
| Password refused though it's right | two attempts a minute, and twelve more an hour | wait, then copy it from `config.yaml` |
| Extension not found | not on Open VSX | install its `.vsix` |
| Freezes that look like a memory leak | `/tmp` is `tmpfs`, and full | [development host](../dev-host/setup.md#gotchas-worth-knowing-before-you-hit-them) |
