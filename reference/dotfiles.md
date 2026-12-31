# Dotfiles

Machine config (shell, editor, git, mise itself) is kept with [mise dotfiles](https://mise.jdx.dev/dotfiles.html),
not a separate dotfile manager. Files are tracked where they live, saved to a local Git history by a watcher, and
shared between machines through one private origin repository. Which hosts exist and what role each has is kept
in the global mise config, not here.

## Roles decide what a host loads

A `host-env` script in `~/.config/mise/` works out a host's config environments from its hostname and OS. It is the
one place that decides; a template renders its output into `miserc.local.toml` as the `env` list, and other
templates call it too.

| Part | Values | Selects |
|---|---|---|
| role | `development` \| `production` | build and lint tools, dev shell setup, editor config; how the host syncs (below) |
| platform | `desktop_macos` \| `server` | GUI apps and brew packages, or apt packages |
| distro | `omarchy`, `ubuntu`, `debian`, or nothing | distro-specific packages and files |
| primary | `primary` on one host, else nothing | the host where dotfiles are mastered (below) |

Each value loads `config.<value>.toml` on top of `config.toml`, in that order, so a later file overrides an
earlier one. Adding a host, or changing its role, is an edit to `host-env` followed by
`mise dot apply ~/.config/mise/miserc.local.toml`.

Within a file, an entry can still choose per machine with `variants` (`os`, `profile`); for example, editor config
is tracked only where `profile = "development"`.

**A new host:** set its hostname first, since an unknown name counts as development. Adopt from the origin, not from a mirror, which may be behind:
`MISE_ENV=<what host-env will print> mise bootstrap --adopt <origin>`. Without `MISE_ENV`, the first pass installs tools that its role leaves out. Then check
that `host-env` prints the right roles. `auto_env = false` in `miserc.toml` keeps mise from loading `config.<distro>.toml` by itself, as it will from 2027.6.

## Tracking

- Plain files are tracked in place (`mode = "track"`): edit them where they are and the watcher saves them.
  `mise dot track <path>` adds one.
- Files that differ per host, or need secrets, are templates (`mode = "template"`) rendered by `mise dot apply`.
- Never tracked: `*.local.toml` (machine-local by design), credential-like files, and anything that can hold a
  token, such as the `gh` CLI's config directory (headless Linux has no keyring, so `gh` writes its token to
  `hosts.yml` in plain text) or a git `credentials` file. Track a directory that might gain one with an `include`
  list of the files wanted, so a new file is never picked up by default. Removing an entry with `mise dot untrack` keeps its earlier
  versions in the history, which is pushed to the origin: check a file before tracking it, not after.
- Claude Code's user settings, `~/.claude/settings.json`, are tracked on development hosts only (`variants` with
  `profile = "development"`), beside `~/.claude/CLAUDE.md`. That makes one file for every development host, a new one
  included, so a plugin turned off on one is off on all; production hosts keep their own. Claude Code rewrites the
  file itself (`/model`, `/plugin`), and the watcher saves and syncs those edits like any other. The file names
  paths, such as a local plugin marketplace's directory, so every development host keeps the same user name and
  checkout paths. Never put a token in its `env`: it would be pushed to the origin.
- `mise dot files --untracked <dir>` (`-r` to recurse) lists what is not tracked. It reports history only, so
  template targets show as untracked; `mise dot status --verbose` covers those.

## One-way sync on production

Conflicts come from the same file being edited on two hosts. Production hosts are therefore consumers: they never
publish, and taking the origin's version overwrites what changed locally. Development hosts, and one production
host marked `primary` (the maintainer's main machine), publish.

| Host | `history.sync` | `mise run host-refresh` |
|---|---|---|
| development | `sync`: the watcher pushes and pulls on its own | sync, pull, sync, then bootstrap and upgrade |
| production | `fetch-only`: never publishes | `mise dot sync --fetch-only`, `mise dot pull --take-remote-all`, then bootstrap and upgrade |
| production + `primary` | `manual`: publishes on request | sync, pull, sync, then bootstrap and upgrade |

- `config.production.toml` sets `fetch-only` and its own `host-refresh`; `config.primary.toml`, loaded last,
  sets them back.
- A local edit on a production host is not lost straight away: the pull saves a checkpoint first, and
  `mise dot undo` reverses it. To keep the change, make it on the primary or a development host instead.
- A host picks up a change of role on its next `host-refresh`, which pulls the new config before it applies.
