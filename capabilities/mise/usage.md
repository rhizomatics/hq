# Use mise and the vault

## Every day

| To | Run |
|---|---|
| Install what a repo pins | `mise install` |
| See its tasks | `mise tasks` |
| Run a tool once, without installing it | `mise x <tool>@<version> -- <command>` |
| Share a dotfile | `mise dot track <path>`, after checking it holds no secret |
| Use a dev secret | `fnox -c ~/.config/fnox/config.toml -P dev-<service> exec --redact -- <command>` |
| Use a production secret | the owner: `mise run lease-start <service>`; then `mise run prod-run <service> -- <command>` |
| See or end a lease | `mise run lease-status`, `mise run lease-end` |

Agents never open a lease, print a value, or read production secrets with `fnox` directly. End the lease when the task is done.

This is for production machines. A development machine has no production profiles: agents there
[send a brief](../../policies/secrets.md#asking-about-production).

## Add or change a secret

One profile per environment and service: `dev-<service>`, `prod-<service>`. Pipe it in, so that it's in no file, history or
process list. This needs only the public key, so an agent can add a production secret but not read it back:

```bash
<command that prints KEY=value lines> | fnox -c ~/.config/fnox/config.toml -P prod-<service> import -p prod --force
```

An owner typing one in: `fnox -c ~/.config/fnox/config.toml -P prod-<service> set <KEY> -p prod`, which prompts. Either one ends an open
lease.

## One vault for several machines

Copies made by hand drift apart. Keep one encrypted file per environment in a private repo, with every machine's public key in `recipients`, and have each
machine's `config.toml` import it: `import = ["prod-vault/prod.toml"]`. Key files never go in the repo. Then:

- **Change a secret in the shared file** (`fnox -c prod.toml --no-daemon -P prod-<service> set <KEY> -p prod`), commit and push. Set through a machine's own
  config, it stays on that machine and hides the shared one.
- **Before merging old copies, compare values as well as names,** in a script that prints only names.
- **Keep the environments in separate repos,** and give no development machine access to the production one.

## Back up

`config.toml` and `prod-key.age` are encrypted, so any private backup will do. The passphrase stays apart from them. Don't back
up `dev-key.txt` in the clear: make a new one, and set the dev secrets again.

## Upgrade

- `mise upgrade`, within the cooldown.
- **fnox by hand, to an exact version.** End every lease first, then repeat the whole [lease check](setup.md#4-check-it). The lease
  tasks depend on how fnox runs its daemon, and that changes: 1.50.0 changed its protocol, and by 1.54.0 its command
  line had changed, so that `lease-end` found no daemon, reported success and left production secrets readable.

## Traps

| Symptom | Cause | Fix |
|---|---|---|
| "Lease NOT opened ... no fnox daemon" | `[daemon]` isn't enabled | add it to fnox's config |
| A lease is open, but a secret is empty | `fnox` was run by hand, with other flags | use `prod-run` |
| A new secret isn't found | it was run without `-c`, so it went into another `fnox.toml` | always pass `-c` |
| "No matching keys found" | the passphrase was right, but the secrets were encrypted to another key | compare `age -d prod-key.age \| age-keygen -y -` with `recipients` |
| The passphrase is asked for twice | the first try was wrong, and the secret it was for is missing | end the lease and open it again |
| A vault seems to hold a secret that isn't in its file | fnox merges in the global config, even with `-c` | set `FNOX_CONFIG_DIR` to an empty folder when comparing files |
| A secret is still in plain text after encrypting it | `import` leaves an old `default = "..."` beside the new value | delete the `default`, then look at the line's length, not its value |
| A command succeeds with empty secrets | fnox only warns when it can't decrypt | test the variable is set, as `prod-run` does |
| "config file is not trusted" in a new git worktree | trust is per path | read `mise.toml`, then `mise trust` |
| Tools won't install in a cloud sandbox | its network policy blocks some hosts | run the script itself, not through `mise run` |
