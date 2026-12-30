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

### With leases from a production machine

Set up as in [setup](setup.md#a-dev-machine-with-no-production-vault). An agent runs `mise run lease-start <service>`, then tells the owner why it needs it. The
owner runs `lease-start <service>` on the production machine. `prod-run`, `lease-status` and `lease-end` work as above.

- The lease lasts an hour, and carries on if the owner's terminal closes. To end it there: Ctrl-C, or `docker stop vault-lease`.
- One lease at a time. A dropped connection ends it.
- `prod-run` hides secrets in the output, addresses included.

## Add or change a secret

One profile per environment and service: `dev-<service>`, `prod-<service>`. Pipe it in, so that it's in no file, history or
process list. This needs only the public key, so an agent can add a production secret but not read it back:

```bash
<command that prints KEY=value lines> | fnox -c ~/.config/fnox/config.toml -P prod-<service> import -p prod --force
```

An owner typing one in: `fnox -c ~/.config/fnox/config.toml -P prod-<service> set <KEY> -p prod`, which prompts. Either one ends an open
lease.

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
| A command succeeds with empty secrets | fnox only warns when it can't decrypt | test the variable is set, as `prod-run` does |
| "config file is not trusted" in a new git worktree | trust is per path | read `mise.toml`, then `mise trust` |
| Tools won't install in a cloud sandbox | its network policy blocks some hosts | run the script itself, not through `mise run` |
