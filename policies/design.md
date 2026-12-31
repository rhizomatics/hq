---
group: general
summary: RFCs, design principles and roadmaps in each product repo's `docs/`, where decisions are written down, and pull requests checked against them.
---

# Design

Design documents live in each product repo's `docs/`, so they're public and versioned with the code: RFCs and design
principles in the Developer section, `docs/developer/`, and the roadmap, which is for anyone, in the Help section,
`docs/help/` ([Documentation](./docs.md) has the site's structure).
They're checked by HQ processes: RFCs by the weekly project review, roadmaps by the roadmap review. The
[Design Process](https://hq.rhizomatics.org.uk/design/) page on the HQ site lists them for every product.

## RFC Process

Major changes, such as new features and extensive refactoring, will be planned using Request for Comment (RFC) documents, stored in `docs/developer/rfcs/`, one file per RFC numbered `NNNN` (usually `NNNN-short_title.md`).

RFCs can be accompanied by a GitHub discussion where one would help, such as a likelihood of someone noticing and contributing. It's optional.

Every RFC opens with a table of its key facts, followed by any detail:

```markdown
| Raised | Status | Closed | Implementation |
|---|---|---|---|
| 2026-11-14 | Partially Implemented | | Phases 0 and 1 in 1.18.0 |
```

Status is one of this small set, so the HQ reports are usable: `Idea`, `Draft`, `Ready for Review`, `Implemented`, `Partially Implemented`, `Shelved`, `Withdrawn`. A superseded RFC is `Withdrawn`, naming the one that replaced it. `Closed` is the date an RFC became `Implemented`, `Shelved` or `Withdrawn`.

If an RFC has been `Partially Implemented` for over 4 weeks, raise a PR to close it and open a new RFC for the remaining work.

The HQ site's [RFCs page](https://hq.rhizomatics.org.uk/rfcs/) reads the status, so an RFC with no status is listed as a draft; every RFC must have one.

## Design Principles

A `docs/developer/design_principles.md` will be used for major projects (see `project_standards.md`) to state the overall principles, including scope, such as where something is expected in HomeAssistant/SignalK/some other plugin vs this one.

## Road Map

A `docs/help/roadmap.md` will be used to summarize anticipated major projects (which may not have an RFC yet) as well as smaller changes. It will be used rather than necessarily adding GitHub feature Issues every time.

## Decisions

A decision about what a product does, or won't do, is written down in the product's docs, not left in the thread where
it was made. Contributors and agents can then find it before they build, and a review has something to check against.
There's no separate decision log: each kind has one home.

| Decision | Home |
|---|---|
| Part of a change that has an RFC | the RFC, under `## Decisions`: a dated line each, with the reason |
| How the product always behaves, or where its scope ends | its design principles |
| Something asked for and turned down | the roadmap, under `## Rejected Roadmap`, with the reason and what would reopen it |
| True of every product on a line, or of all of them | a policy or strategy in HQ |

- **What was turned down counts too.** "Home Assistant's Store, not SQLite: few items, and it's backed up already" stops
  the same proposal coming back; "uses the Store" doesn't.
- **Link the thread** the decision came from, so the discussion can be found.
- **Only the maintainer decides.** A contributor's proposal, or a reviewer's suggestion, is a decision once the maintainer
  agrees to it. Agents write down what was decided, by PR, and never infer a decision from silence.
- **One place wins.** Where a doc and a later decision by the maintainer disagree, the doc is out of date: fix it. Where two
  docs disagree, ask. An `Implemented` RFC is history: principles and current docs win over it.
- **Same words for the same thing.** A new feature uses the names the product's docs already use, and doesn't give an
  existing one a second meaning.

The weekly project review looks for decisions made in threads and not written down.

## Reviewing pull requests

A pull request that changes what users see, configure or rely on is checked against the decisions above, as well as for
its code. Dependency bumps, CI, and docs-only fixes aren't. The review asks:

- Does it go against a recorded decision, or do something already turned down?
- Does it do more than it says, or more than the RFC or issue it's for?
- Which product decisions does it make that nobody has agreed to? Each is named, with a view: agree, agree with concerns, or
  disagree.
- Does it change behaviour for people who don't use the new feature?
- Do the docs still describe what the product does?

A pull request may change a decision, if it says so and updates the doc that records it.

### Before opening one

On trial in `hq` and Supernotify since 2026-12-31 ([project](../projects/active/product-decisions.md#reviewing-before-the-pull-request)).

An agent that has written such a change has it reviewed before it opens the pull request. In `hq`, that also means changes to policies,
processes, skills and capability guides, though not reports, project logs or data. The maintainer often merges within minutes, so a
later review comes too late.

- Commit first, then start a subagent with a fresh context: `pm` where it's available, otherwise a general one. A session
  reviewing its own work reads what it meant to write.
- Tell it to follow "A branch, before its pull request" in HQ's
  [`product-review` skill](https://github.com/rhizomatics/hq/blob/main/.claude/skills/product-review/SKILL.md), in the local `hq`
  checkout if there is one, and give it the path to the checkout. Don't explain the change or say what to look for.
- Check each finding, and fix those that are right. Take "Ask the maintainer" to them before opening the pull request.
- One round is enough, unless the fixes change what the product does.
- End the pull request's description with a line saying what it found: `Product review: 2 found, 2 fixed`, naming any left alone and
  why, or `Product review: nothing found`.
