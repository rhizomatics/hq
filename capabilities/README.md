# Capabilities

Tools and environments an HQ can choose to use, each with everything an agent needs to set it up the first time and
work with it afterwards. One folder per capability:

| File | Holds | Read it when |
|---|---|---|
| `README.md` | what it's for, when to choose it, what it needs, where its data lives | choosing, or before either of the others |
| `setup.md` | first-time set-up, in order, ending with a check that it works | it isn't there yet, or is being rebuilt |
| `usage.md` | working with it: everyday use, upgrades, backup, removal, traps | it's already running |

Templates and scripts it needs sit beside them. To see what there is: `grep '^summary:' capabilities/*/README.md`.

## For an agent

1. Read the capability's `README.md`, and set up whatever it `requires:` first.
2. Follow `setup.md` or `usage.md`. Ask the owner for anything in `<angle brackets>`; never guess a host or a domain.
3. Look for the owner's own values in the private repo, `reference/capabilities/<id>.md`: hosts, versions, volumes, and
   where secrets are kept (never the secrets). Write them there after a set-up.
4. Fix the guide in the same session when a step turns out wrong, and update `checked:`.

## Frontmatter

Each `README.md` opens with:

- `title:`, and `summary:`, one line
- `status:` `active` (in use here), `trial`, or `retired` (kept until nothing depends on it)
- `requires:` other capabilities, by folder name, separated by commas; left out if none
- `checked:` the date, the version, and how far the guide was really followed, so nobody trusts an untested step

`check-hq` checks these, and that the three files exist.

## What goes here

- **Generic only.** This repo is public, and the folder is meant to move to [HQ Seed](../projects/active/hq-seed.md) as
  it is. No hosts, addresses, accounts or fingerprints, and nothing only one owner would do.
- **Link the tool's own docs** for reference material. Keep here what they don't say: the choices that suit an HQ, the
  order, and the traps met.
- **HQ stays the source.** A capability can be dropped without losing anything: skills, personas, policies, projects
  and decisions are never kept only inside a tool.
- A rule every repo must follow is a [policy](../policies/README.md). Work on a schedule is a
  [process](../processes/README.md). A one-off recipe that isn't about a tool is a [procedure](../procedures/README.md).

`[capabilities]` in `hq.toml` is something else: which skill or service provides each recurring job, such as support
or security.
