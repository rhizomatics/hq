# Remove a development host

In the order of [Removing one](../README.md#removing-one): save, stop, wait, delete. First remove what runs on it, such as
[code-server](../code-server/remove.md).

## 1. Save

- In every checkout and worktree: `git status`, `git stash list`, and `git log --branches --not --remotes` for commits never
  pushed.
- Files git ignores but you'd miss: `.env` files, local databases, test data.
- Dotfiles not yet synced, timers and cron jobs, and anything put in the home directory by hand.
- Secrets that exist only here, such as an age key: move them to where you keep the others, never into a repo.

## 2. Stop

`incus config set <container> boot.autostart=false`, then `incus stop <container>`. Leave it for a week or two.

## 3. Delete

**Access**, first:

- [ ] Its SSH keys, on GitHub and in other machines' `authorized_keys`
- [ ] Tokens and sign-ins: `gh`, the model provider, package registries
- [ ] Its Incus client certificate, if it could create instances: `incus config trust list` on the server
- [ ] Its key as a recipient of any encrypted secrets, then change the secrets it could read if it may have leaked

**On the server:**

- [ ] The container: `incus delete <container>`, which takes its snapshots and proxy devices with it
- [ ] Its custom volumes, `/tmp`'s included: `incus storage volume list <pool>` (deleting the container leaves them)
- [ ] Test instances and projects it created
- [ ] Its DNS name, and backups of it

**On your devices:**

- [ ] Its entries in `~/.ssh/config` and `known_hosts`

## 4. Check

- `incus list --all-projects` and `incus storage volume list <pool>` show nothing of its left.
- Its name no longer resolves, and nothing monitoring it is complaining.
