# Set up an HQ

A new org will start from [HQ Seed](https://github.com/rhizomatics/hq-seed), which has **no release yet**
([progress](../../projects/active/hq-seed.md)). Until it has, there's no tested way to start one: don't copy this repo, which
is full of one org's own content.

## On another machine, for an HQ that exists

1. Clone `hq` and the private repo side by side: paths written `hq-private/...` mean that.
2. [mise](../mise/setup.md), then `mise install`, then `mise run checkout` for the product repos.
3. `gh auth status` succeeds, with access to the private repo.
4. Set up the agent workspace: [OpenChamber](../openchamber/setup.md#5-hqs-configuration), or Claude Code, which needs nothing.

## Pick up handoffs unattended

Optional, for an always-on Linux machine. **Any agent that can write to the private repo can start a run here**, so keep the list
of allowed commands to looking, and never add a shell, `sudo`, or anything that takes a script. From `hq`'s checkout:

```bash
mkdir -p ~/.config/hq ~/.config/systemd/user
cp capabilities/hq/handoff-watch/handoff-watch.example.toml ~/.config/hq/handoff-watch.toml   # then edit it
cp capabilities/hq/handoff-watch/handoff-watch.{service,timer} ~/.config/systemd/user/        # then check the path to hq
python3 capabilities/hq/handoff-watch/handoff_watch.py --dry-run
systemctl --user daemon-reload && systemctl --user enable --now handoff-watch.timer
```

`loginctl enable-linger` keeps it running when nobody is signed in. The timer's first run may come as soon as it's enabled.

**Test it as systemd runs it**, not from your shell, which finds tools that systemd doesn't. With mise, `mise trust` the `hq` checkout first, after
reading its `mise.toml`: its tools can refuse to start in an untrusted folder. Then file a small handoff to the machine, such as "run `df -h` and report",
run `systemctl --user start handoff-watch`, and expect a comment on the issue. `--dry-run` doesn't start Claude, so it can't show that this works.
Failures appear only in `journalctl --user -u handoff-watch`.

## Check it

- `node site/scripts/check-hq.mjs` passes, after `npm ci` in `site/`.
- `python3 scripts/handoffs.py pm` lists open handoffs, or none, without an error.
- An agent started in `hq` lists its skills and personas.
