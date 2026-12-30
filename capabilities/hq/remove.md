# Remove HQ

In the order of [Removing one](../README.md#removing-one): save, stop, wait, delete. **Product repos depend on `hq`**: their
admin workflows call its reusable ones, so deleting or hiding the repo breaks checks in every one of them. Archive it
rather than delete it.

## 1. Save

- Open issues in the private repo: finish them, or move them to the repos they're about.
- Policies that product repos should keep: each repo's `AGENTS.md` only links to them.
- `data/stats/` and `data/legacy/`: the only copy of the usage history.

## 2. Stop

- [ ] Pause every agent routine whose name starts `hq:`
- [ ] Disable the scheduled workflows in `hq` and the private repo

Leave it for a month, so that monthly work is missed if it's going to be.

## 3. Delete

**In every product repo:**

- [ ] The `admin-*.yml` workflows that call `hq`, first replacing any the repo still wants
- [ ] The other files `sync-admin.sh` keeps in step ([the list](../../admin/README.md)), if they aren't wanted: they work
      without HQ, but nothing will update them
- [ ] The block between `<!-- hq:begin -->` and `<!-- hq:end -->` in `AGENTS.md`
- [ ] The `managed by hq` badge, and the policies page in its docs

**Access:**

- [ ] Tokens behind the secrets in both repos (`grep -rhoE 'secrets\.[A-Z_]+' .github/workflows`): revoke each where it was made
- [ ] The org's Actions policies that name HQ's workflows

**The rest:**

- [ ] The routines, and `handoff-watch` on each machine that has it: `systemctl --user disable --now handoff-watch.timer`, its unit files, and
      `handoff-watch` under `~/.config/hq` and `~/.local/state/hq`
- [ ] The site: turn off GitHub Pages, then its DNS name and analytics
- [ ] References to `hq` in agent workspaces' own config
- [ ] Archive `hq` once no repo calls it. Archive or delete the private repo, which holds security detail

## 4. Check

- A pull request in each product repo passes its checks.
- `gh search code --owner <org> "<org>/hq"` finds nothing that still runs.
- No `hq:` routine is left, and none of the tokens works.
