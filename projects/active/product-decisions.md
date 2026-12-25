---
title: Product decisions and pull request review
summary: Product decisions written down in each product's docs, and pull requests checked against them by an HQ agent.
lead: pm
owner: jeyrb
started: 2026-12-25
productline: hq
programme: hq-as-product
labels: [design, review]
---

## Goal

Product decisions are kept in the docs each product already has, and pull requests are checked against them:

1. **Now:** decisions, contradictions and vocabulary are HQ's. A hosted reviewer may still review pull requests.
2. **Then:** a Claude agent does the pull request review as well as a hosted one does, and HQ needs no other.

## Context

- What hosted reviewers offer, and which part HQ takes: [skill providers](../../reference/skill_providers.md).
- The gap in HQ was not where decisions go but that they weren't getting there. Example, found 2026-12-25 on
  [supernotify#416](https://github.com/rhizomatics/supernotify/pull/416): the maintainer agreed that Supernotify generates
  `notification_id`, and turned down SQLite in favour of Home Assistant's Store. RFC0020 still said the ID is supplied by the
  caller, and no doc mentioned SQLite.
- No decision database, considered and dropped: a second copy of what the docs say has to be kept in step with them.

## Plan

### 1. Decisions in the docs

- [x] @agent Where each kind of decision is written, and what a review checks: [Design](../../policies/design.md#decisions) (2026-12-25)
- [x] @agent `/decision-check` and the weekly `/project-review` write down decisions found in hq issues and product threads (2026-12-25)
- [x] @pair Bring RFC0020 up to date with what was agreed on supernotify#416 and discussion #417: [supernotify#435](https://github.com/rhizomatics/supernotify/pull/435) (merged 2026-12-25)
- [x] @pair One pass over any decisions the hosted reviewer has collected, for each product: what's right and not in the docs goes
      in by PR (2026-12-25, see the log)
- [x] @human Decide which wins in Supernotify when a scenario and a recipient set the same delivery `data`: the recipient, as the
      docs say. Fixed, with recipient `data` being ignored, in
      [supernotify#441](https://github.com/rhizomatics/supernotify/pull/441) (2026-12-25)

### 2. Pull request review

- [x] @agent `/product-review`, run by hand (2026-12-25)
- [ ] @pair Run it beside the hosted reviewer on the next five feature pull requests, and fill in the table below
- [ ] @human Decide: `/product-review` alone, both, or neither

### 3. Without asking

- [x] @agent Review every pull request from outside the org, in every product's repos: found by the daily `/support-sweep`, each
      reviewed by a pm subagent, into an hq issue, since a routine's comments appear as the maintainer. At most three a run, so a
      flood of them can't run up a bill (2026-12-25)
- [ ] @agent Check the first scheduled run that finds one: the subagent started, and the hq issue is there
- [ ] @agent Move the skill and the policy sections to [HQ Seed](hq-seed.md)

## Trial

`/product-review` goes on alone if, over five pull requests, it misses nothing that the hosted reviewer found and the maintainer
acted on, and raises no more false findings.

| Pull request | Only the hosted reviewer found | Only HQ found | Wrong (hosted / HQ) | Acted on |
|---|---|---|---|---|
| [supernotify#416](https://github.com/rhizomatics/supernotify/pull/416) (2026-12-25) | Reading aloud can close a critical item, though speaking isn't proof that anyone heard it | A clash over who a pending item is for stops the notification being sent; a script run by a non-admin can't send one; 30 days of history is kept whatever the archive settings; administrators can't see private items, against Principle 13; the caller supplies `notification_id`, against RFC0020 | 3 / none known: hosted said `acknowledge` only publishes an event, asked for a copy for each person when the PR has it, and agreed with hiding private items from administrators | Not yet |

## Decisions

- 2026-12-25 — Maintainer: HQ takes over what overlaps with a hosted reviewer, leaving it pull request reviews at most, and
  ideally a Claude agent does those too.
- 2026-12-25 — Maintainer: `/product-review` runs on pull requests from other people, without waiting for the trial to end. The
  maintainer's own have been through a Claude review already. This replaces the plan for a routine started by a label.

## Log

- 2026-12-25 — Started. Policy, `/product-review`, the weekly look for decisions in threads, and `product-review` as a capability,
  on trial. `/product-review` hasn't been run yet. First PR of recorded decisions: supernotify#435, for RFC0020.
- 2026-12-25 — Pass over the hosted reviewer's collected decisions done. Everything in it was read from the repos' own files, so
  no decision was missing from the docs. Of its 46 contradictions, most were repeats, plans set beside the current state, or
  already settled. The rest:
    - Stale docs in Supernotify, on YAML and the preview: [supernotify#440](https://github.com/rhizomatics/supernotify/pull/440).
    - The order overrides apply in, which led to two bugs in Supernotify, confirmed with a temporary test. A recipient's `data` for
      a delivery is ignored unless the same override adds a `target`, and then reaches only that target. An active
      scenario's `data` also replaces the recipient's, where
      [Configuration Levels](https://supernotify.rhizomatics.org.uk/latest/configuration/levels/) says the opposite.
- 2026-12-25 — First trial review, supernotify#416. Both reviewers said to discuss first, and both found that the change to matching
  a user to a recipient can turn one person's "silence my notifications" into everyone's. The hosted review ran before RFC0020
  had its Decisions section, so it had less to check against. Decisions found in the discussion and not in the RFC:
  [supernotify#443](https://github.com/rhizomatics/supernotify/pull/443).
- 2026-12-25 — Product reviews start without asking for pull requests from outside. A daily look rather than a GitHub event for each
  repo: it covers new repos by itself, uses a routine that already runs, and costs next to nothing on a day with none.
