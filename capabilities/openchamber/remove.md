# Remove OpenChamber

In the order of [Removing one](../README.md#removing-one): save, stop, wait, delete.

## 1. Save

- **Checkouts:** push every branch, worktrees included (`git worktree list` in each repo). Look for uncommitted work and
  stashes.
- **Its memory, Todos, Plans, saved workflows and project notes:** move anything worth keeping to `projects/`, a product
  repo's docs or an hq issue. Nothing else can read them.
- **Schedules:** list them, and give each still wanted to something else. They stop when it stops, without a word.
- **Session history** goes with the volumes. Copy out any conversation that explains a decision.
- **Home directory:** anything in `.config`, `.claude` and the files beside them that dotfiles don't have.

## 2. Stop

Stop the container and leave it stopped, volumes and all, for a week or two. Anything that quietly depended on it shows up
now, while it can still be started again.

## 3. Delete

**Access**, first, since a forgotten token outlives the container:

- [ ] GitHub: its SSH key, the sign-in used by `gh`, and any personal access token in its `opencode.json`
- [ ] The model provider: sign this machine out
- [ ] MCP servers it was connected to: revoke each grant
- [ ] Accounts and certificates made for it, such as a trusted Incus client certificate

**On the server:**

- [ ] The container, then its volumes (`incus storage volume list <pool>`: deleting the container leaves them) and snapshots
- [ ] The cached image, the proxy's entry and certificate, and the DNS name
- [ ] Backups of its volumes, which hold logins

**On your devices:**

- [ ] The phone and desktop apps, or the web app installed from the browser

**In HQ**, only if nothing else uses OpenCode. If plain OpenCode replaces it, keep all of this and change
`OPENCODE_PROVIDER` in `site/scripts/lib/hq-docs.mjs`.

- [ ] `.opencode/`, `site/scripts/build-opencode.mjs` and `.mise/tasks/opencode`
- [ ] In `site/scripts/lib/hq-docs.mjs`: the `OpenCode` section, and its check in `checkHq`
- [ ] Mentions in `AGENTS.md`, `processes/README.md` and `.pre-commit-config.yaml`

Keep each repo's `AGENTS.md`: other agents read it.

## 4. Check

- `git grep -il -e opencode -e openchamber` in `hq` and the private repo finds only this guide, history and reports.
- `node site/scripts/check-hq.mjs` passes.
- GitHub's lists of SSH keys, tokens and authorised apps have nothing of its left.
