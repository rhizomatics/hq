# Set up an HQ

A new org will start from [HQ Seed](https://github.com/rhizomatics/hq-seed), which has **no release yet**
([progress](../../projects/active/hq-seed.md)). Until it has, there's no tested way to start one: don't copy this repo, which
is full of one org's own content.

## On another machine, for an HQ that exists

1. Clone `hq` and the private repo side by side: paths written `hq-private/...` mean that.
2. [mise](../mise/setup.md), then `mise install`, then `mise run checkout` for the product repos.
3. `gh auth status` succeeds, with access to the private repo.
4. Set up the agent workspace: [OpenChamber](../openchamber/setup.md#5-hqs-configuration), or Claude Code, which needs nothing.

## Check it

- `node site/scripts/check-hq.mjs` passes, after `npm ci` in `site/`.
- `python3 scripts/handoffs.py pm` lists open handoffs, or none, without an error.
- An agent started in `hq` lists its skills and personas.
