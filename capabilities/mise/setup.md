# Set up mise and the vault

## 1. mise

1. [Install it](https://mise.jdx.dev/installing-mise.html). If an agent's permissions block piped installers, download the
   release from GitHub, check it, and put the binary in `~/.local/bin`.
2. Activate it in the shell's startup file: `eval "$(mise activate bash)"`, or `zsh`.
3. In `~/.config/mise/config.toml`, make new releases wait before they're installed:

   ```toml
   [settings]
   minimum_release_age = "7d"
   ```

4. In a repo: read its `mise.toml`, then `mise trust` and `mise install`. Trusting lets it run code.

## 2. Dotfiles (optional)

For more than one machine: [mise dotfiles](https://mise.jdx.dev/dotfiles.html) with a **private** repo as origin. Which machine
publishes, and how roles differ, is in [Dotfiles](../../reference/dotfiles.md). A later machine starts with
`mise bootstrap --adopt <owner>/<dotfiles repo>`. That needs `sudo` for system packages: where the user has none, as in a container for agents,
use the [development host's scripts](../dev-host/setup.md#2-packages-mise-dotfiles-and-tools).

Never track `~/.config/fnox`, or any file that can hold a token.

## 3. The vault

Two keys: one agents can use unattended, for dev secrets, and one behind a passphrase only a person knows, for production.

1. Install both, at exact versions that are past the cooldown: `mise use -g fnox@<version> age@<version>`.
2. The dev key:

   ```bash
   umask 077; mkdir -p ~/.config/fnox; cd ~/.config/fnox
   age-keygen -pq=false -o dev-key.txt
   age-keygen -y dev-key.txt        # its public key
   ```

3. **The owner, in their own terminal,** makes the production key, so no agent sees the passphrase. The private key is never
   on disk unencrypted. It prints the public key:

   ```bash
   umask 077; age-keygen -pq=false | age -p -o ~/.config/fnox/prod-key.age
   age -d ~/.config/fnox/prod-key.age | age-keygen -y -
   ```

   Take the public key from the second line, which reads it back from the finished key: one saved on the way can belong to an attempt that was abandoned.
   Don't make the key again once secrets are encrypted to it.

   `-pq=false` matters if machines share a vault: `age` 1.4 makes a newer kind of key by default (`age1pq1...`), and one file can't be encrypted to both kinds.

   The passphrase goes in the owner's password manager. **Without it, the production secrets can't be recovered.**
4. `~/.config/fnox/config.toml`:

   ```toml
   [daemon]                 # a lease is this daemon's memory: without it no lease works
   enabled = true
   idle_timeout = "30m"

   [audit]                  # logs each read, by name
   enabled = true

   [providers.dev]
   type = "age"
   recipients = ["<dev public key>"]
   key_file = "~/.config/fnox/dev-key.txt"

   [providers.prod]
   type = "age"
   recipients = ["<prod public key>"]
   key_file = "~/.config/fnox/prod-key.age"
   cache_ttl = "30m"        # since the last read
   max_cache_ttl = "1h"     # since the passphrase
   ```

5. The lease tasks: copy [`leases.toml`](leases.toml) to `~/.config/mise/conf.d/`.
6. Add secrets as in [usage](usage.md#add-or-change-a-secret).

## 4. Check it

Do all of these, with a dummy secret in `prod-demo` and another in `prod-other`. A lease that doesn't end looks just like one that did.

| Do | Expect |
|---|---|
| `mise ls` | the tools, none missing |
| `ls -l ~/.config/fnox` | every file `-rw-------` |
| `mise run lease-start demo </dev/null` | refused: needs a terminal |
| The owner runs `mise run lease-start demo` | "Lease open", after the passphrase |
| `mise run -q prod-run demo -- printenv \| grep REDACTED` | the variable's name, its value hidden |
| `mise run prod-run other -- true` | refused: the lease doesn't cover it |
| `mise run lease-end`, then `ps -ef \| grep fnox` (or, with no `ps`, `grep -la fnox /proc/[0-9]*/cmdline`) | no `daemon serve` process |
| `mise run prod-run demo -- true` | refused: no lease |

Then remove the dummies: `fnox -c ~/.config/fnox/config.toml -P prod-demo remove <KEY>`.

## Another machine

Copy `config.toml` and `prod-key.age`, which are both encrypted, over a private channel. Don't copy `dev-key.txt`: make a new one,
add its public key to the dev provider's `recipients` on a machine that can read the secrets, then `fnox reencrypt -p dev -P <profile>`
for each dev profile.

Make every key for one provider the same type. age 1.4 makes post-quantum keys (`age1pq1...`), which can't share a provider with older
`age1...` ones.
