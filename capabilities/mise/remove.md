# Remove mise and the vault

In the order of [Removing one](../README.md#removing-one): save, stop, wait, delete. The vault can go and mise stay; the other way
round, the lease tasks go with mise. Every HQ repo expects mise, so removing it altogether means replacing its tools and
tasks in each one.

## 1. Save

- List what the vault holds, by name: `fnox -c ~/.config/fnox/config.toml -P <profile> list`. For each secret, the owner decides:
  move to the new vault, or retire.
- To move one, the owner pipes it straight to the new vault, never through a file.
- Dotfiles: `mise dot sync`, so nothing exists only on this machine.

## 2. Stop

- `mise run lease-end`, then check that no fnox daemon runs.
- Rename `~/.config/fnox/config.toml`, and leave it for a week or two. Whatever still needs it will say so.

- [ ] Leases from a production machine: `mise run lease-end`; the pass-through key on the dev server; `~/.local/state/remote-lease` and
  `~/.local/opt/openssh-server` on the dev machine; `~/.config/remote-lease` and the `vault-lease` image on the production machine; and the router rule

## 3. Delete the vault

- [ ] Retired secrets **where they were issued**: deleting the ciphertext doesn't revoke a token
- [ ] The rest too, if a key or passphrase may have leaked
- [ ] The machine's dev key from `recipients` on other machines, then `fnox reencrypt` for each dev profile
- [ ] `~/.config/fnox` and `~/.local/state/fnox`, on every machine, and in backups
- [ ] `~/.config/mise/conf.d/leases.toml`, and any other task or template that calls `fnox`
- [ ] The passphrase, from the password manager, once no copy of `prod-key.age` is left
- [ ] fnox and age: `mise unuse -g fnox age`

## 4. Delete mise

- [ ] The history watcher, if used: `mise bootstrap services remove`
- [ ] Files that dotfiles deployed as links: replace them with real copies first
- [ ] The dotfiles repo: archive it, after checking its history for secrets
- [ ] The `mise activate` line in each shell's startup file
- [ ] `mise implode --dry-run`, then `mise implode --config`. If a package manager installed it, use that instead

## 5. Check

- In a new shell, `command -v mise fnox` finds nothing, and the tools you still need work.
- No fnox process is left.
- One retired token, tried by its owner, is refused.
