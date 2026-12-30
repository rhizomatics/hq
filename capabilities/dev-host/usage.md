# Use a development host

## Every day

- One checkout per repo. For parallel work in one repo use git worktrees, and remove them when merged.
- Anything started for a test (a preview, a browser, a database) is stopped by whoever started it.
- The host is disposable: push branches, keep config in dotfiles, and keep nothing only here.

## Keep it healthy

| Check | Why |
|---|---|
| `df -h / /tmp` | caches (`~/.cache/prek`, `~/.cache/mise`, `~/.npm`) and scratch files grow without limit |
| `free -m` | a full `tmpfs` `/tmp` counts as memory, and looks like a leak |
| `incus info <container>` on the server | use against its limits |

To free space, start with what rebuilds itself: `prek gc`, `mise prune`, `npm cache clean --force`. Look at what a
command will remove before running it, and never delete another session's scratch directory while it runs.

## Upgrade

- Tools: `mise upgrade`, within the cooldown set in mise's config.
- The system: the distribution's own package manager, after `incus snapshot create <container> <name>`. Delete the
  snapshot once everything works.

## Remove

Push every branch and check for uncommitted work in each checkout and worktree. Then `incus delete <container>`, its
custom volumes, its DNS name, and any tokens and SSH keys that were made for it.

Traps are in [setup](setup.md#gotchas-worth-knowing-before-you-hit-them).
