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
- [ ] @pair One pass over any decisions the hosted reviewer has collected, for each product: what's right and not in the docs goes
      in by PR

### 2. Pull request review

- [x] @agent `/product-review`, run by hand (2026-12-25)
- [ ] @pair Run it beside the hosted reviewer on the next five feature pull requests, and fill in the table below
- [ ] @human Decide: `/product-review` alone, both, or neither

### 3. Without asking

Only if the trial goes HQ's way.

- [ ] @pair A Claude routine started by a label on a pull request. Only people with triage access can label, so a stranger's PR
      can't start a run. The draft goes to an hq issue, since a routine's comments appear as the maintainer. To test first: that a
      PR from a fork starts one at all, which the [docs](https://code.claude.com/docs/en/routines) don't say
- [ ] @agent Move the skill and the policy sections to [HQ Seed](hq-seed.md)

## Trial

`/product-review` goes on alone if, over five pull requests, it misses nothing that the hosted reviewer found and the maintainer
acted on, and raises no more false findings.

| Pull request | Only the hosted reviewer found | Only HQ found | Wrong (hosted / HQ) | Acted on |
|---|---|---|---|---|

## Decisions

- 2026-12-25 — Maintainer: HQ takes over what overlaps with a hosted reviewer, leaving it pull request reviews at most, and
  ideally a Claude agent does those too.

## Log

- 2026-12-25 — Started. Policy, `/product-review`, the weekly look for decisions in threads, and `product-review` as a capability,
  on trial. `/product-review` hasn't been run yet. First PR of recorded decisions: supernotify#435, for RFC0020.
