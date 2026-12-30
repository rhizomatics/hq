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
`mise bootstrap --adopt <owner>/<dotfiles repo>`.

Never track `~/.config/fnox`, or any file that can hold a token.

## 3. The vault

Two keys: one agents can use unattended, for dev secrets, and one behind a passphrase only a person knows, for production.

1. Install both, at exact versions that are past the cooldown: `mise use -g fnox@<version> age@<version>`.
2. The dev key:

   ```bash
   umask 077; mkdir -p ~/.config/fnox; cd ~/.config/fnox
   age-keygen -o dev-key.txt
   age-keygen -y dev-key.txt        # its public key
   ```

3. **The owner, in their own terminal,** makes the production key, so no agent sees the passphrase. The private key is never
   on disk unencrypted. It prints the public key:

   ```bash
   umask 077; age-keygen | age -p -o ~/.config/fnox/prod-key.age
   ```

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

## A dev machine with no production vault

Leases can come from a production machine instead, so that the dev machine stores no production secret at all. While one is open, a single SSH
connection from the production machine carries the leased services and their secrets. How it's limited, and what it doesn't protect against:
[the design](../../projects/active/vault-homes.md#route-to-production-services). Everything is in [`remote-lease/`](remote-lease/).

**Needs:** Docker on the production machine; a way for it to start an SSH connection to the dev server, and none the other way. Services on plain HTTP, for
now: with HTTPS the service's own name also needs a hosts entry on the dev machine, which is untested.

**On the dev machine**

1. An SSH server's files. If it isn't installed, and can't be, as in a container without root, unpack it (Debian):

   ```bash
   mkdir -p ~/.local/opt/openssh-server && cd "$(mktemp -d)"
   apt-get download openssh-server libwrap0 libwtmpdb0
   for d in *.deb; do dpkg-deb -x "$d" ~/.local/opt/openssh-server; done
   ```

   If it is installed, set `REMOTE_LEASE_SSHD_ROOT=/` instead.
2. Copy `mise-tasks.toml` to `~/.config/mise/conf.d/remote-lease.toml`, and remove `leases.toml` from there. The task names are the same.
3. Put the production side's public key (below) in `~/.local/state/remote-lease/production.pub`.
4. `mise run lease-start <service>` starts the SSH server, as your own user, on port 2222. Its host key is then in `host_key.pub`, in the same folder.

**On the dev server**, if the production machine reaches the dev container through it: a key that can only pass through, in `authorized_keys`:

```text
restrict,port-forwarding,permitopen="<container address>:2222",command="/bin/false" <the production side's public key>
```

**On the production machine, by its owner**

1. The vault, as in step 3 above, with `key_file` written as `~/.config/fnox/prod-key.age`.
2. In `~/.config/remote-lease/`, mode 700: a key made for this alone (`ssh-keygen -t ed25519 -N "" -f key`); `ssh_config` and `lease.toml`, from the
   examples; and `known_hosts`, with the host keys of the dev server and of the dev container (`[<address>]:2222 <host_key.pub>`). Compare them with the
   ones on those machines: nothing is accepted on trust.
3. In a copy of `remote-lease/`: `docker build --build-arg UID="$(id -u)" -t vault-lease .`, and put `lease-start` on the `PATH`. Review changes before
   building again: this is the code that handles the passphrase.

**Check it** with a dummy service and secret, and `max_minutes = 1`:

| Do | Expect |
|---|---|
| dev: `mise run prod-run demo -- true` | refused: no lease |
| production: `lease-start demo </dev/null` | refused: needs a terminal |
| production: `lease-start` for a service that isn't listed | refused |
| production: `lease-start demo`, with a wrong passphrase | no lease |
| production: `lease-start demo` | "Lease open", after the passphrase |
| dev: `mise run prod-run demo -- printenv` | the secret's name, its value hidden |
| dev: `curl` to the leased port, then wait a minute and repeat | answers, then refused |
| production, after a minute: `docker ps` | no `vault-lease` |
| dev: `mise run lease-end` during a lease | it ends on both sides |
