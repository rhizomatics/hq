# Capabilities

Tools, environments and packages of skills an HQ can choose to use, each with everything an agent needs to set it up the first time, work
with it afterwards, and clean up when it's no longer used. One folder per capability:

| File | Holds | Read it when |
|---|---|---|
| `README.md` | what it's for, when to choose it, what it needs, where its data lives | choosing, or before either of the others |
| `setup.md` | first-time set-up, in order, ending with a check that it works | it isn't there yet, or is being rebuilt |
| `usage.md` | working with it: everyday use, upgrades, backup, traps | it's already running |
| `remove.md` | what to save, stop and delete, everywhere it left something, ending with a check that it's gone | it's no longer used, or is being replaced |

Templates and scripts it needs sit beside them. To see what there is: `grep '^summary:' capabilities/*/README.md`.

## For an agent

1. Read the capability's `README.md`, and set up whatever it `requires:` first.
2. Follow `setup.md`, `usage.md` or `remove.md`. Ask the owner for anything in `<angle brackets>`; never guess a host or a domain.
3. Look for the owner's own values in the private repo, `reference/capabilities/<id>.md`: hosts, versions, volumes, and
   where secrets are kept (never the secrets). Write them there after a set-up.
4. Fix the guide in the same session when a step turns out wrong, and update `checked:`.
5. Whatever a set-up adds outside its own container or folder (a token, a DNS name, a volume, a file in `hq`) goes in
   `remove.md` at the same time.

## Removing one

1. **Save** what exists only there, and give its [assignments](#assignments) to something else. Show the owner what was found, and what will be lost.
2. **Stop** it, without deleting anything, for long enough to notice what depended on it.
3. **Delete**, with the owner's go-ahead for that list: access first (keys, tokens, sign-ins), then what's on the server,
   on people's devices and in HQ. Leave anything another capability still uses.
4. **Check** that it's gone.

Then set `status: retired` with the date and the reason in its `README.md`, and delete the owner's values from the private
repo. If it's being replaced, set up the new one before step 2.

## Frontmatter

Each `README.md` opens with:

- `title:`, and `summary:`, one line
- `status:` `active` (in use here), `trial`, or `retired` (no longer used here; the guide stays for others)
- `requires:` other capabilities, by folder name, separated by commas; left out if none
- `checked:` the date, the version, and how far the guide was really followed, so nobody trusts an untested step

`check-hq` checks these, and that the four files exist.

## What goes here

- **Always general.** This repo is public, and the folder is meant to move to [HQ Seed](../projects/active/hq-seed.md) as
  it is. Never a host name, address, user name, account or fingerprint, nor anything only one owner would do: write
  `<angle brackets>`. `check-hq` catches the common ones.
- **Link the tool's own docs** for reference material. Keep here what they don't say: the choices that suit an HQ, the
  order, and the traps met.
- **HQ stays the source.** A capability can be dropped without losing anything: skills, personas, policies, projects
  and decisions are never kept only inside a tool.
- A rule every repo must follow is a [policy](../policies/README.md). Work on a schedule is a
  [process](../processes/README.md). A one-off recipe that isn't about a tool is a [procedure](../procedures/README.md).

## Assignments

A **capability** is something an HQ has: a tool, an environment or a package of skills. An **assignment** is a recurring job,
such as support or security, given to one or more providers in `[assignments]` in `hq.toml`. Each provider is a skill,
workflow or service, and belongs to a capability.

- [HQ](hq/README.md) is a capability too, and the provider of most assignments: `kind = "hq"` means one of its skills.
- A third-party package of skills would be another, with a folder here, and its provider entry naming it:
  `{ kind = "skill", ref = "<package>@<version>", capability = "<id>" }`.
- A capability needn't have any assignment (code-server has none), and removing one means first giving its assignments to
  something else.
- A GitHub feature or a scanner in CI needs a folder only if there's something to set up, use and clean up that its own docs or
  a policy don't cover.
