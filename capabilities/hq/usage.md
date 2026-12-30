# Use HQ

`AGENTS.md` is the guide for agents, and these are its parts:

| To | See |
|---|---|
| Know what runs, when, and as whom | [processes](../../processes/README.md) |
| Run one by hand | `/<skill-name>` |
| Add one | [Adding a process](../../processes/README.md#adding-a-process) |
| Start or move a project | [projects](../../projects/README.md) |
| Change a rule | [policies](../../policies/README.md) |
| Give a job to something other than an HQ skill | [Assignments](../README.md#assignments) |
| Send shared files to product repos | [admin](../../admin/README.md) |

## Messages between machines

A session leaves work for another machine as a `handoff` issue naming it ("Handing off to a machine" in `AGENTS.md`). Issues
outlast a restart of either side and keep the record. They're picked up in one of two ways:

- **With a person there:** in a session on that machine, "do the handoffs for this machine". Anything can be done, since they can say yes.
- **Unattended:** [`handoff-watch`](setup.md#pick-up-handoffs-unattended) looks every 15 minutes and starts Claude only when there's
  something new. It may run only the commands in that machine's own config. For the rest it answers with the commands it would
  run, and pings the owner.

A comment on the issue starts another unattended run, but never widens what one may do.

## Upgrade

An HQ started from the seed will take its later releases through the seed review
([design](../../projects/active/hq-seed.md#seed-review-decided-2026-11-23)), which isn't built yet.
