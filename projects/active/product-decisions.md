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

1. Decisions, contradictions and vocabulary are HQ's.
2. A Claude agent does the pull request review as well as a hosted one does. HQ has used no other since 2026-12-31.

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
- [x] @pair Run it beside the hosted reviewer: ended after one pull request of the five planned, when the hosted reviewer's
      credits ran out (2026-12-31)
- [x] @human Decide: `/product-review` alone (2026-12-31)
- [x] @agent Remove the hosted reviewer's config: [supernotify#474](https://github.com/rhizomatics/supernotify/pull/474),
      [updates2mqtt#296](https://github.com/rhizomatics/updates2mqtt/pull/296) (2026-12-31)
- [x] @human Decide whether the maintainer's own pull requests are reviewed too, and when: yes, before they're opened, first in
      `hq` and Supernotify ([below](#reviewing-before-the-pull-request)) (2026-12-31)
- [x] @agent `/product-review` takes a branch, and looks first for docs the change contradicts (2026-12-31)
- [ ] @agent After ten reviewed pull requests, or by the end of January 2027, add up their `Product review:` lines: how many findings
      were right, how many reviews found nothing, and how many findings would have needed a repair pull request later. The
      maintainer expects those repairs avoided to cover the reviews' tokens (2026-12-31)
- [ ] @human Decide: every product repo, through HQ's block in `AGENTS.md`, or stop

### 3. Without asking

- [x] @agent Review every pull request from outside the org, in every product's repos: found by the daily `/support-sweep`, each
      reviewed by a pm subagent, into an hq issue, since a routine's comments appear as the maintainer. At most three a run, so a
      flood of them can't run up a bill (2026-12-25)
- [ ] @agent Check the first scheduled run that finds one: the subagent started, and the hq issue is there
- [ ] @agent Move the skill and the policy sections to [HQ Seed](hq-seed.md)

## Trial

Ended 2026-12-31. The test was that, over five pull requests, `/product-review` misses nothing that the hosted reviewer found and
the maintainer acted on, and raises no more false findings. Only one was compared, so this wasn't shown either way.

| Pull request | Only the hosted reviewer found | Only HQ found | Wrong (hosted / HQ) | Acted on |
|---|---|---|---|---|
| [supernotify#416](https://github.com/rhizomatics/supernotify/pull/416) (2026-12-25) | Reading aloud can close a critical item, though speaking isn't proof that anyone heard it | A clash over who a pending item is for stops the notification being sent; a script run by a non-admin can't send one; 30 days of history is kept whatever the archive settings; administrators can't see private items, against Principle 13; the caller supplies `notification_id`, against RFC0020 | 3 / none known: hosted said `acknowledge` only publishes an event, asked for a copy for each person when the PR has it, and agreed with hiding private items from administrators | Not yet |

The hosted reviewer alone also reviewed these, all written by the maintainer's agents. Each finding was right, was acted on, and was
of one kind: the change no longer agreed with a doc it didn't touch, or with another part of the same guide.

| Pull request | Found | Fixed in |
|---|---|---|
| [supernotify#435](https://github.com/rhizomatics/supernotify/pull/435) | RFC0020's new decision on archiving contradicts RFC0005 | the same pull request |
| [hq#143](https://github.com/rhizomatics/hq/pull/143) | The throwaway container recipe never installs `ha_repl_server`, which the policy linking to it requires | [hq#149](https://github.com/rhizomatics/hq/pull/149) |
| [hq#144](https://github.com/rhizomatics/hq/pull/144) | OpenChamber's guide supports Docker and Podman, but its new required script drives only Incus | [hq#145](https://github.com/rhizomatics/hq/pull/145) |

## Reviewing before the pull request

On trial in `hq` and Supernotify from 2026-12-31. The rule is in [Design](../../policies/design.md#before-opening-one). Why it's done
this way:

- **Agents' own changes need it.** The three findings above were on pull requests that agents had written, so having been through a
  Claude session already doesn't catch this.
- **Not every pull request.** The maintainer's account opened 110 to 140 a week in the first three weeks of December 2026, and 322
  in the eight days to 31 December.
- **Before, not after.** Of 100 of those merged since 24 December, half were merged within 4 minutes of being opened, and 90%
  within 18. A daily sweep, as for outside contributors, would nearly always come after the merge.

**Tested** on 2026-12-31 by replaying the three changes above as they first stood, with reviewers who weren't told what had been
found:

| Change | The hosted reviewer's finding | Also found |
|---|---|---|
| hq#143 | Found | The dev environments project still calls the shared stack long running |
| hq#144 | Found | The code-server guide needs `sudo`, which its base says an agent's user shouldn't have; two guides disagree on copying out `.gitconfig` |
| supernotify#435 | Missed at first: only the clash inside RFC0020. Found on a second run, after the skill was told to search other RFCs by subject | RFC0020's "never provided" reads as a ban on the ID the persistent transport takes |

The skill was adjusted on the last of these, so that one isn't independent evidence. Each review used 59,000 to 76,000 tokens of
context, on Opus.

## Decisions

- 2026-12-25 — Maintainer: HQ takes over what overlaps with a hosted reviewer, leaving it pull request reviews at most, and
  ideally a Claude agent does those too.
- 2026-12-25 — Maintainer: `/product-review` runs on pull requests from other people, without waiting for the trial to end. The
  maintainer's own have been through a Claude review already. This replaces the plan for a routine started by a label.
- 2026-12-31 — Maintainer: the hosted reviewer's credits have run out and won't be topped up, though it was surprisingly good.
  `/product-review` goes on alone.
- 2026-12-31 — Maintainer: agents' own changes are reviewed before the pull request is opened, starting with `hq` and Supernotify to
  see what it catches and costs.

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
- 2026-12-31 — Trial ended early, with the hosted reviewer retired. What its last reviews found is under [Trial](#trial).
- 2026-12-31 — `/product-review` takes a branch, tested on three past changes. Trial started in `hq` and Supernotify.
