# Remove code-server

In the order of [Removing one](../README.md#removing-one): save, stop, wait, delete. This leaves the
[development host](../dev-host/README.md) as it was; if that's going too, do this first, then [its own](../dev-host/remove.md).

## 1. Save

- Unsaved files in open editors, and settings, snippets and keybindings in `~/.local/share/code-server/User` that dotfiles
  don't have.
- The list of extensions, if another editor takes over: `code-server --list-extensions`.
- Checkouts stay on the host, so they need nothing.

## 2. Stop

`sudo systemctl disable --now code-server@$USER`, and leave it for a week or two.

## 3. Delete

- [ ] The package: `sudo apt remove code-server`, or your distribution's equivalent
- [ ] `~/.config/code-server` (holds the password) and `~/.local/share/code-server`
- [ ] The proxy device: `incus config device remove <container> code-server-proxy`
- [ ] Its certificate, whatever renews it, and the DNS name, unless something else on the host uses them
- [ ] Accounts signed in through extensions, such as GitHub: revoke the grant
- [ ] The web app installed from the browser, on each device
- [ ] In HQ: nothing depends on it, but `git grep -il code-server` finds guides that mention its port preview

## 4. Check

- `<domain>:<host-port>` no longer answers.
- `systemctl list-units 'code-server@*'` is empty.
