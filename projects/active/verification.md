---
title: Verification
summary: Find out which kinds of verification catch the bugs we really ship, then add only those, product by product.
productline: homeassistant, signalk, picoware
lead: architect
owner: jeyrb
started: 2026-12-29
labels: [testing, ci]
---

# Verification

From [hq#109](https://github.com/rhizomatics/hq/issues/109).

## Goal

Fewer bugs found by users just after a release, and less for the maintainer to check by hand. A change arrives with
evidence that it works in the real app, and a release can't go out if the thing being released doesn't start.

It's a spike first, then improvements aimed at the products where the spike shows they pay. It isn't every technique in
every repo.

## Context

### What we have

Checked 2026-12-29 in the local checkouts.

| | Now |
|---|---|
| Unit and integration tests | Everywhere, with coverage floors, and above 95% for every Home Assistant module. Platforms are mocked, by [policy](../../policies/development.md#tests) |
| Property tests | None: no product uses Hypothesis or fast-check |
| Running the real app | By hand or by an agent, in the previews of supernotify, remote_logger, signalk-bluetti-plugin and signalk-datalab-plugin. The policy asks for it, but nothing records whether it was done |
| Real app in CI | updates2mqtt tests its built image. The SignalK plugins use SignalK's shared plugin CI, which checks the package, and starting and stopping, against a stand-in. Its test on a real server, `enable-signalk-integration`, is off by default and none of our seven plugins had it on before [signalk-bluetti-plugin#63](https://github.com/rhizomatics/signalk-bluetti-plugin/pull/63). pico-ble-proxy has an end-to-end suite, which no workflow runs |
| Release gate | CI on the tag, then build and publish. SignalK plugins run only their own tests then, not the shared CI. Apart from updates2mqtt's image test, none was found that runs the product in its real platform |

### Why it matters here

From 1 October to 29 December there were 201 stable releases of the Home Assistant and SignalK products, and 66 of
them (a third) were patches within three days of the release before. Not every one was a bug that escaped, but it's the
best cheap measure there is, and coverage is already high, so more of the same tests is unlikely to move it.

Releases are immutable, so a broken one can only be followed by another. At over two a day, plus 115 pre-releases, any check
before every release has to be automatic and quick.

### What the Claude Code team says

[How the Claude Code team thinks about verification](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)
(2026-11-16). It's a vendor's account of a much bigger team, so take what fits:

| Lesson | For us |
|---|---|
| If only one kind of test, make it end-to-end. Running the app matters more than tests | **Adopt**: the biggest gap |
| A `verify` skill in each repo says how to start and drive the app | **Adopt**: the previews are most of it |
| Property tests, for round trips, invariants, idempotency and equivalence | **Trial**: only where there's a parser, codec or state machine |
| Differential tests, old against new, for migrations | **Use once**: Supernotify's YAML scenarios to [Action Modifier](../proposed/action-modifier.md) |
| A change can't alter the checks that judge it | **Look at** in the spike: coverage floors and workflows are in the same repo as the change |
| Stop after three failed rounds and ask a person. Never retry a flaky test until it passes | **Adopt**, as policy lines |
| New gates start by only observing | **Adopt** for the release gate |
| A reliability checklist triggered by the diff, evaluations of the reviewer, commit stamps | **Not now**: too much process for our size |

`evidence.md` comes from an agency's article building on that one, [Verification
engineering](https://aiagency.so/blog/verification-engineering) (2026-12-02). It's a how-to, with no results given. Worth taking:

- **`evidence.md`** is written fresh for each change, not committed, and pasted into the pull request. Its best line is
  *Not checked*, which says where a person should still look
- **A skipped test counts as failed**, unless it says why
- **Bugs that got through become checks**, each naming the bug, and only run when a change touches that code

Not its hooks, commit stamps and locked test files: people couldn't change a test along with the code it tests, and
that's a lot to keep going in some 20 repos.

## Spike

The question: **which of these would have caught bugs we really shipped, and at what cost?**

Replay released bugs rather than write new tests and admire them. For each, check out the commit before the fix, and have
an agent write the checks from the docs and code alone, without being shown the bug, its fix or the changelog. Then see
whether they fail there and pass after the fix.

### Bugs to replay

| Product | Bug | Try |
|---|---|---|
| updates2mqtt 1.18.0 | `retry-after: 22.232µs` paused a registry for 15 minutes, not 1 second | Property |
| remote_logger 2.14.1 | Whole-second UTC times translated wrongly | Property |
| signalk-ble-sensors-plugin 1.0.2 | Fahrenheit display flag, and the `atc1441` format, decoded wrongly | Property |
| signalk-delta-squelch-plugin 0.5.1 | A steady value near a rounding boundary flipped between two values | Property |
| supernotify 2.18.2 | Snoozes changed in quick succession saved out of order | Property (stateful) |
| signalk-teltonika-sms-plugin 0.3.2 | `Cannot find module '@signalk/server-api'` once installed on a server | End-to-end |
| supernotify 2.20.0 | Automations using its actions failed to validate while Home Assistant started | End-to-end |
| updates2mqtt 1.20.0 | Exited with a stack trace with no Docker daemon to reach | End-to-end |
| appliance_autonotify 1.6.0 | Settings text shown with its formatting as asterisks and dashes | End-to-end, in a browser |

The fixed bug may be only part of what's found: note new bugs too, and false alarms.

### Tasks

- [x] @agent (2026-12-29, see [Property tests](#second-result-property-tests)) Property tests: replay the five above, with Hypothesis for Python and fast-check for Node. Keep to code that
  doesn't need Home Assistant's `hass` fixture, since pytest sets a fixture up once per test, not once per generated example
- [x] @pair Turn on `enable-signalk-integration` for one plugin (2026-12-29:
  [signalk-bluetti-plugin#63](https://github.com/rhizomatics/signalk-bluetti-plugin/pull/63), see
  [First result](#first-result-signalk))
- [x] @pair Do the same for signalk-teltonika-sms-plugin (2026-12-29:
  [#60](https://github.com/rhizomatics/signalk-teltonika-sms-plugin/pull/60))
- [x] @human Merge that and release it (2026-12-29: 0.3.3, the first release to send an SMS for an alarm)
- [ ] @pair Fix what the property tests found, product by product, with the tests. Merged 2026-12-29:
  [signalk-ble-sensors-plugin#41](https://github.com/rhizomatics/signalk-ble-sensors-plugin/pull/41),
  [signalk-delta-squelch-plugin#63](https://github.com/rhizomatics/signalk-delta-squelch-plugin/pull/63),
  [updates2mqtt#283](https://github.com/rhizomatics/updates2mqtt/pull/283),
  [supernotify#467](https://github.com/rhizomatics/supernotify/pull/467). remote_logger is with the maintainer
- [x] @agent (2026-12-29, see [End-to-end](#third-result-end-to-end)) End-to-end: replay the four above, by installing the
  *built* artefact in the official Home Assistant or SignalK image, or running the product's own image
- [x] @agent Check that this works on a GitHub runner (2026-12-29: it does, all four ran there)
- [x] @pair Fix what the end-to-end checks found. All merged 2026-12-29:
  [signalk-teltonika-sms-plugin#63](https://github.com/rhizomatics/signalk-teltonika-sms-plugin/pull/63),
  [supernotify#468](https://github.com/rhizomatics/supernotify/pull/468),
  [updates2mqtt#284](https://github.com/rhizomatics/updates2mqtt/pull/284) and
  [#287](https://github.com/rhizomatics/updates2mqtt/pull/287)
- [x] @agent Move the end-to-end checks to their repos, as `e2e/`, reporting only (2026-12-29:
  [signalk-teltonika-sms-plugin#64](https://github.com/rhizomatics/signalk-teltonika-sms-plugin/pull/64),
  [updates2mqtt#289](https://github.com/rhizomatics/updates2mqtt/pull/289),
  [supernotify#469](https://github.com/rhizomatics/supernotify/pull/469),
  [appliance_autonotify#160](https://github.com/rhizomatics/appliance_autonotify/pull/160)). Each checks the pull request's
  code, or by hand a published release
- [ ] @human After a month or so, decide whether they've earned being required, by what they caught and how often they failed
  for no good reason
- [ ] @agent Write a `verify` skill for supernotify, on its existing preview, and use it on the next three real changes,
  each with evidence in its pull request
- [ ] @agent Sort the 66 quick patches: real escaped bug or not, and which check, if any, would have caught it. This
  gives the baseline, and says which products to start with
- [ ] @agent Write up the results here: bugs caught, false alarms, run time, and effort to write and keep
- [ ] @human Decide what goes ahead, from the results

### First result: SignalK

signalk-bluetti-plugin, 2026-12-29. Its tests run in SignalK 2.28.0, the oldest we support, and the latest, in under a minute
for each job, and four jobs for each run.

- **The option alone isn't enough.** It only checks that the plugin is loaded. It also enables it under an ID made from the
  package name, `_rhizomatics_signalk-bluetti-plugin`, where ours is `signalk-bluetti-plugin`, so the plugin never started
  and the job would have passed. The other plugins checked name themselves the same way, so each needs a `test:integration`
  script that enables it. Reported as
  [signalk-server#3507](https://github.com/SignalK/signalk-server/issues/3507)
- **BLE Manager can be tested without Bluetooth**, by posting advertisements as a remote BLE gateway does. Connecting to a
  pretend device should be possible the same way, and isn't done
- **Break it on purpose.** With BLE Manager switched off in the plugin's code, the test failed as it should. Worth doing for
  every new end-to-end test, as the first point shows how easily one passes for nothing
- **It found that signalk-teltonika-sms-plugin has never sent an SMS for an alarm**, in any release since August, only its
  test message. It listened for a path that nothing publishes, while its status said *Relaying notifications*. It had 45
  passing unit tests, and none of them for the part that listens. One real alarm in a real server, with a pretend router,
  showed it at once
- **It misses the bug it was meant to catch.** 0.3.1's `Cannot find module` doesn't happen there, as the job puts the
  plugin beside the server, whose packages it can then use. With the plugin in a folder of its own, as on a boat, it does.
  So our release check has to install it that way
- **The cost is small**: 192 seconds more of jobs for each run, about three times what the plugin's CI used, and under 20
  seconds more to wait. For all seven plugins, at the last 90 days' 922 runs, that's some 1,000 minutes a month, about 3% of
  the org's. Minutes are free, but jobs at once are limited, so four more jobs for each run matters more in a busy spell
- **Check the version really tested.** A local run meant for 2.28.0 turned out to be on 2.38.2, so the test prints it

### Second result: property tests

2026-12-29. Each was written by an agent given only the release before the fix, told nothing about a known bug. It then ran
again on today's code.

| Product | Known bug | Found besides, by its own count | Tests still failing today |
|---|---|---|---|
| signalk-ble-sensors-plugin | **Caught**, both parts | 8 bugs | 14 of 27 |
| remote_logger | **Caught** | 10 bugs | 20 of 35 |
| updates2mqtt | Missed: it didn't pick that code | 8 bugs | 8 of 18 |
| signalk-delta-squelch-plugin | Missed: it tested heartbeats, but not that | 5 bugs | 9 of 19 |
| supernotify | **Caught**: snoozes saved out of order | 7 bugs | At least 8 of 23 |

- **Three of five, which meets the mark**, but the real value is the bugs nobody knew about. They still need checking one by
  one: some are unlikely in practice, and none has been tried on real hardware or a real broker
- **Those most worth a look**: Govee H5075 and some SwitchBot meters never recognised; a depth or position that comes back
  after a gap held back for up to a minute; GNSS spike protection that weakens while the boat is still; containers with
  a dot in their name not reaching Home Assistant; negative numbers sent wrongly by remote_logger in protobuf;
  Supernotify losing a recipient's phone number written with spaces, and snoozes the wrong length when the clocks change
- **Reading closely did much of the work.** At least one agent had spotted most of its bugs before writing a test. The gain is
  from asking what must always be true, and working from the published format instead of our code
- **A failing test isn't proof.** Supernotify's test of saving order still fails today, though the bug is fixed: its stand-in for
  Home Assistant's storage copies how the old code saved. A stand-in must sit outside the code being tested
- **Few false alarms**: about six wrong assumptions in some 120 tests, four of them in Supernotify, mostly over time zones
- **Traps**: fast-check 5's `assert` has to be awaited, or every test passes for nothing, which caught out both agents that
  used it. Hypothesis replays saved failures, which hides flakiness, so pin each find as an example
- Quick to run: under a second in Node, 10 to 24 seconds in Python. Supernotify's needed 715 lines, the others about 400

### Third result: end-to-end

2026-12-29. As with the property tests, each was written by an agent given only the release before the fix, and not told of a
known bug. They ran on GitHub's runners, with the official images, then again on the release with the fix and the latest.
Two of the briefs leaned towards the bug, by asking for automations in place before startup, and for set-ups that aren't ideal.

| Product | Known bug | Also found, and real | Job |
|---|---|---|---|
| signalk-teltonika-sms-plugin | **Caught**: the plugin never loads | No alarm is ever texted (fixed in 0.3.3); the rate limit counts the wrong thing; a wrong password looks fine | Under 1 minute, 2 when it fails |
| appliance_autonotify | **Caught**, by looking at the screenshots | A deprecation warning, since fixed | Under 2 minutes, and up to 1 of set-up |
| supernotify | Missed: nothing it looks at shows it | Warnings for every suppressed duplicate; a false repair on new installs | 1½ minutes |
| updates2mqtt | Missed: it saw the exit, and took it as right | **One rebuilt image stops the whole service**, still in 1.23.0; a removed container's entity stays | Under 5 minutes, close to the limit |

- **Two of four, each job under five minutes, which meets the mark.** As before, the bugs nobody knew about are worth more: the
  crash in updates2mqtt and the missing alarm texts are worse than any of the four
- **A check only knows what its author thinks is right.** updates2mqtt's has "stops with an error" for a missing Docker socket,
  so it fails on the release that fixed that. Expected behaviour has to come from the docs or the maintainer
- **They break when a product is changed on purpose.** Appliance AutoNotify's failed on a changed title and message, and
  updates2mqtt's on the new cooldown. So each belongs in its product's repo, changed in the same pull request
- **Look at the screenshots.** No script noticed the asterisks until someone had, and then the rule for it was a line
- **They check a branch as well as a release**: two of the fixes were proved that way, and one run showed that a commit
  hadn't gone in
- **A tag isn't a release.** updates2mqtt v1.23.1 was tagged on a commit with `[no ci]` in its message, so GitHub ran nothing
  and it was never published. signalk-teltonika-sms-plugin 0.3.3 stopped at first on its version. Nothing told anyone of the first
- **A check that passes may not be testing anything.** updates2mqtt's one for the rebuilt image passed on a release with the
  crash, as the runner's older Docker storage kept the image. It now fails if it can't set up what it's testing. So try each
  check on a release with the bug, as well as on one without
- **The cost is in keeping them**: 270 to 410 lines each, over what was asked, and 6 to 14 runs to get right. About a third of
  the Home Assistant ones is onboarding and API calls that could be shared

### What decides it

- **Property tests** go ahead if they catch at least two of the five, with no flaky runs. Otherwise they stay an option for
  parsers, and no policy
- **End-to-end** goes ahead if it catches at least two of the four and the release job takes under five minutes
- **Evidence** goes ahead if the maintainer finds it saves reading or checking on the three real changes

## Likely improvements

To be confirmed or dropped by the spike, each a pull request of its own, proved on one product and then [three repos at a
time](../../policies/development.md#the-same-change-in-many-repos).

### Smoke test of every release

A job in the [release skeleton](../../policies/release_workflows.md#the-release-skeleton), between `build` and
`github-release`, that installs the artefact just built and checks that it starts, before anything immutable exists.
Shared by distribution rather than written for each repo:

| Artefact | Check |
|---|---|
| Home Assistant integration | Starts in the official image, sets up from the UI flow, no errors in the log, one main action works |
| SignalK plugin | SignalK's own integration test, turned on in CI, rather than one of ours. If the spike finds it too slow at release, CI passing on the same commit is enough |
| Container | Starts against a real broker, publishes, stops cleanly |
| Python package | Installed from the wheel in a clean environment, main command runs |

It only reports for the first two weeks, then blocks. A fuller end-to-end run, with a few user journeys, is for pull requests
that change behaviour, and only in the products that need it.

### By product

| Product | Where to aim |
|---|---|
| supernotify | `verify` skill, smoke test, then journeys. Property tests for targets, snooze storage and priorities |
| appliance_autonotify | Most quick patches (14 of 38 releases). Replayed cycles as a state machine, and its dashboard in a browser |
| updates2mqtt, anpr2mqtt | Smoke test against a real broker. Property tests for versions, durations and settings |
| camera_autonotify | 9 quick patches of 24. Wait for the sorting of patches, as many look like wording and choices, which no test finds |
| homeassistant-repl | Property tests for SQL results to Arrow and back |
| BLE plugins | Property tests for decoders: any bytes give a sensible reading or none, and never an exception |
| signalk-delta-squelch-plugin | Property tests for the filter: a steady value never flips, and the heartbeat is always kept |
| pico-ble-proxy | Run the end-to-end suite it already has in CI |
| autoarm, signalk-cli | Smoke test only: no quick patches since October |

### Evidence

What was run, on what, what happened, and what wasn't checked, with a screenshot for anything visible.

The agent writes `evidence.md` as it works, uncommitted, and it becomes a **Verification** section in the pull
request, as in signalk-bluetti-plugin#63. Committed, it would be out of date with the next change, and conflict between branches. For a release, the smoke
test's job summary is the evidence.

Pull requests are public, so evidence comes only from a preview or test instance, with no addresses, tokens or anything from
a real home or boat.

### Policy

[Development](../../policies/development.md) gets the evidence section, when to use property tests, and the rules on three rounds
and flaky tests. [Release](../../policies/release.md) gets the smoke test.

## Related

- [Self hosted dev environments](../active/selfhost-dev-environments.md): its controlled environments are planned for
  supernotify's end-to-end tests. The smoke test doesn't wait for them
- [Home Assistant beta builds](../active/hass-beta-builds.md): the same smoke test could run on the beta image
- [Product decisions](../active/product-decisions.md): checks that a change is what was decided. This checks that it works

## Decisions

### Open

- Whether to run the spike as above
- Whether the smoke test applies to pre-releases. Suggested: yes, as it's the same workflow and they're most of
  supernotify's tags
- Whether to turn on the server test in the other six SignalK plugins now, or after the spike

## Log

- 2026-12-29 Drafted from hq#109, after reading the article and surveying the products' tests, workflows and changelogs.
  Found that SignalK's plugin CI can already test on a real server, and that we don't use it
- 2026-12-29 Server test added to signalk-bluetti-plugin, and the source of `evidence.md` read
- 2026-12-29 Maintainer said to go ahead with the spike: moved to `active/`. Teltonika's server test and the five
  property test replays done
- 2026-12-29 signalk-teltonika-sms-plugin 0.3.3 released. Its first release run stopped because `package.json` still had the
  old version. Fixes and property tests up for review in three products. Nearly every bug the property tests reported was real
  when checked on current code
- 2026-12-29 Supernotify's fixes up for review too, so all but remote_logger's are
- 2026-12-29 End-to-end replays done, on GitHub's runners: two of four caught, and a crash found in the current updates2mqtt.
  Fixes up for review in three products
- 2026-12-29 Teltonika's check is in its repo, and runs on pull requests without blocking them. It failed the shared SignalK
  CI on `main`, which refuses home folder paths:
  [#65](https://github.com/rhizomatics/signalk-teltonika-sms-plugin/pull/65) fixes that. Maintainer decided the two open
  questions in updates2mqtt, built in #287. Temporary `spike/e2e-*` branches deleted
- 2026-12-29 The other three checks are in their repos, all passing on current code. updates2mqtt's was corrected from the docs,
  and now catches the missing Docker socket on 1.19.1, which it had taken as right, and the three later fixes on 1.23.0
- 2026-12-29 First false alarm from an end-to-end check in its own repo: updates2mqtt's compared release notes, which GitHub
  hadn't given on the first scan. It leaves them out in its next pull request. Found while looking at JSON logging, not by a
  check: tracebacks in the log included local variables, so could show passwords. Fixed in
  [updates2mqtt#291](https://github.com/rhizomatics/updates2mqtt/pull/291), for 1.23.1
