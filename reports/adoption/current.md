---
updated: 2026-12-21
---
# Adoption report, week to 2026-12-20

Snapshot 2026-12-21 (collected 05:56 UTC) vs 2026-12-14. Clones/views: this week = 12-15..12-20, previous = 12-08..12-14, de-duplicated by
date (`scripts/adoption_diff.py`); the 12-21 traffic day is not in yet. Referrer lists cover 14 days, so they overlap last week's. History is
4 weeks for installs and npm (snapshots from 2026-10-14), so "4-week" below is the 11-23 to 12-21 run. No marketing handoffs were open.

## Headline

- Home Assistant installs keep climbing in every satellite: supernotify 171 -> 181 (+10; 100 four weeks ago), camera_autonotify 31 -> 37
  (+6; 16 four weeks ago), appliance_autonotify 25 -> 30 (+5; 14), remote_logger 83 -> 89 (+6). The YouTube bump of last week held: +61 installs
  in four weeks for supernotify, with v2.21.0 (12-14) and v2.22.0 (12-19) behind it.
- updates2mqtt is the strongest MQTT/Docker story: stars 19 -> 31 in three weeks (+3 this week), GHCR +9,003 (the usual ~9k/week floor,
  not growth), PyPI 365. selfh.st is now 51 uniques over 14 days (12 in the last report). Repo uniques fell 92 -> 39 as the spike passes.
- SignalK npm spikes are release bursts, not users: ble-sensors 58 -> 524, delta-squelch 121 -> 511, each with 2-3 publishes on 12-16..12-19.
  Still no real-user signal for SignalK beyond npm.

## Home Assistant

| Project | HA installs | Δ wk | 4-wk | HACS zip (cum.) | Δ wk | Clones uniq (this/prev) | Stars (Δ) |
|---|---|---|---|---|---|---|---|
| supernotify | 181 | +10 | +81% | 8,939 | +1,047 | 404 / 406 | 26 (0) |
| remote_logger | 89 | +6 | +19% | 2,587 | +85 | 109 / 228 | 14 (0) |
| camera_autonotify | 37 | +6 | +131% | 602 | +34 | 152 / 159 | 1 (0) |
| appliance_autonotify | 30 | +5 | +114% | 903 | +317 | 350 / 211 | 5 (0) |
| autoarm | 6 | 0 | 0% | 685 | +71 | 157 / 170 | 4 (-1) |
| homeassistant-repl | 1 (first) | +1 | n/a | HACS 75 (+10); PyPI 637 | -65 | 150 / 352 | 1 (+1) |

Releases in window: supernotify v2.21.0 (12-14), v2.22.0 (12-19); appliance_autonotify eight releases v1.3.1 to v1.6.1 (12-14 to 12-18);
remote_logger none since v2.14.1 (12-12); autoarm v2.4.0 (12-14); camera_autonotify v1.4.0 betas (12-18, 12-20); homeassistant-repl v1.4.0 (12-14).
HA installs are the number to believe; HACS zip deltas are mostly existing users updating.

- **appliance_autonotify: 8 releases in 5 days for 30 installs.** HACS zip +317 (about 10 downloads per install) is update churn, and each
  release is a notification to every user. Nothing announced any of them. Batch into fewer, announced releases; the 14 -> 30 growth is real but
  has not come from the release cadence.
- **autoarm is flat at 6-7 for four weeks** through v2.4.0, with a star lost. Views 9 for the week. Either a niche or undiscovered; no action
  until camera_autonotify/supernotify docs cross-link it (see levers).
- homeassistant-repl: the one install is likely the maintainer's own, 0-1 stars, PyPI falling back (702 -> 637). Mirrors and CI until shown otherwise.
- Community: supernotify-cards (lollox80) v1.5.1 on 12-12, control-card downloads 84 on the latest release, 3 stars: a healthy extension, worth a
  mention in the supernotify post below.

## MQTT services

| Project | GHCR total | Δ wk | PyPI last_week | Δ | Clones uniq (this/prev) | Stars (Δ) |
|---|---|---|---|---|---|---|
| updates2mqtt | 128,237 | +9,003 | 365 | +181 | 210 / 200 | 31 (+3) |
| anpr2mqtt | 2,174 | +377 | 234 | +89 | 207 / 130 | 1 (0) |

updates2mqtt v1.21.0 (12-09), v1.21.1 and v1.21.2 (12-15). PyPI is noisy (185, 113, 270, 184, 365 over five weeks); stars and selfh.st referrals
are the better signal. anpr2mqtt pulls are rising slowly (+189, +236, +377) with v1.4.3 to v1.4.5; still tens of users, one star.

## SignalK plugins (npm last_week)

| Plugin | last_week | Δ | 4-wk shape | last_month | Release in window |
|---|---|---|---|---|---|
| signalk-einklabel-plugin | 522 | +173 | 158, 269, 351, 349, 522 | 1,529 | none |
| signalk-delta-squelch-plugin | 511 | +390 | 16, 54, 66, 121, 511 | 749 | v0.5.1, v0.5.2 (12-19) |
| signalk-ble-sensors-plugin | 524 | +466 | 37, 59, 61, 58, 524 | 708 | v1.0.3, v1.1.0, v1.1.1 (12-16, 12-19) |
| signalk-bluetti-plugin | 333 | +192 | 132, 110, 154, 141, 333 | 739 | none |
| signalk-einklabel-genai-plugin | 209 | +25 | 111, 145, 176, 184, 209 | 726 | none |
| signalk-datalab-plugin | 197 | -83 | 151, 141, 502, 280, 197 | 1,146 | none (v0.7.2 earlier) |
| boat-tech-directory | 865 | +169 | 279, 71, 99, 696, 865 | 1,372 | v1.3.3 to v1.3.5 (12-13) |
| signalk-teltonika-sms-plugin | 92 | -4 | 39, 61, 55, 96, 92 | 300 | none |

- Release bursts (ble-sensors, delta-squelch, boat-tech-directory) show about 150-250 downloads per publish from mirrors and scanners, so
  three publishes in a week looks like a 10x jump. Do not read them as adoption. 70% of ble-sensors' month landed in one week.
- bluetti (+192) and einklabel (+173) rose with no release behind them: unexplained, treat as noise. einklabel and einklabel-genai are the only
  two that climbed steadily for four weeks without a spike, which is the most credible SignalK growth, though genai may pull einklabel in as
  a dependency so the two are not independent.
- Stars: ble-sensors +1 (first), boat-tech-directory +1 (9). No SignalK plugin has more than 2 stars; boat-tech-directory is the only one with
  a visible audience (8 forks).
- hq-stats npm 766 and signalk-cli PyPI 40 are CI and mirror noise.

## Anomalies

- **supernotify, youtube.com: 45 views / 40 uniques over 14 days** (35 uniques last report), so only about 5 new this week: the video's
  traffic has tailed off but the installs it brought stayed. Source identified in hq-private#216 (closed 12-14, maintainer thanked the creator).
  Repo views 90 -> 47 uniques as it fades. Google 10 uniques, docs site 8, chatgpt.com 2.
- **updates2mqtt, selfh.st: 58 views / 51 uniques over 14 days** (was 12). More than the single 12-11 issue explains; a later selfh.st
  mention or the site's app directory is likely. Could not verify: selfh.st does not resolve from this cloud session (needs allowing in the
  session's network settings). Also one reader's private wallabag instance and one reddit.com click.
- **Clones**: org-wide stable or lower vs last week, except appliance_autonotify (211 -> 350, eight releases and CI) and homeassistant-repl
  (352 -> 150, early release churn finished). Not a signal.
- pico-ble-proxy: automatedboat.substack.com still 2 uniques, no stars. Source article still unfound.
- Traffic for hq-private is unavailable (403, expected).

## Marketing levers

Docs sites checked for supernotify, updates2mqtt and camera-autonotify: `llms.txt` and `sitemap.xml` return 200 on all three. Social preview
images still cannot be read through the REST API: unverified. Cross-references: supernotify's v2.20.0 and v2.21.0 notes already link
camera-autonotify and appliance-autonotify, which is the right pattern; autoarm is not linked from either and could be (low priority).

## Draft: supernotify roundup (HA community forum, supernotify thread)

Posted by the maintainer; not posted. Source: release notes v2.20.0 to v2.22.0.

> **Supernotify 2.20 to 2.22: Platinum self-assessment, Live Activities, per-delivery features**
>
> Three releases in the last three weeks, short version:
>
> - **2.20.0**: self-assessed at the Platinum level of the Quality Scale, with the evidence written up per rule. Multiple media items per
>   notification (email attaches all, mobile push uses the first), and a `crop` option, which is what camera-autonotify uses for a close-up of a
>   number plate.
> - **2.21.0**: Live Activities on iPhone, iPad and Mac and Live Updates on Android: `supernotify.live_start`, `live_update`, `live_end` and
>   `live_status`. Appliance AutoNotify uses them for washing-machine progress, but any script can. **Breaking:** Discord, Gotify, HTML5, Kodi,
>   Matrix, ntfy, Pushover and Telegram now attach notification images as Mobile Push and email already did. Set `<transport>_attach_image: false`
>   in the delivery defaults to switch it off.
> - **2.22.0**: a `features` option per delivery, to switch a transport's features on or off (`features: {actions: false}` for no buttons).
>   Mobile actions and action groups now work for Generic and Telegram deliveries too. Home Assistant 2026.8 is now the oldest supported version;
>   separately, upgrade to 2026.12.2 for Home Assistant's own security fix.
>
> Thanks to everyone who has reported issues and tried the betas, and to lollox80 for the dashboard cards (supernotify-cards, now at 1.5).
> Docs: supernotify.rhizomatics.org.uk. Issues and ideas in the GitHub discussions.

Not drafted: updates2mqtt post. The selfh.st source needs confirming first, and v1.21.2 has no user-visible change worth a post by itself.

## Suggested actions

1. **supernotify roundup post** (draft above): the only product with a clear audience this week (181 installs, a video sending visitors, three releases
   with two breaking changes users need to see). hq-private issue below, labels `adoption` + `homeassistant`.
2. **appliance_autonotify: slow the release cadence and announce the next one.** Advice for the maintainer, no issue: eight releases in five days
   for 30 installs; batch and note the Live Activities link to supernotify 2.21 when 1.6 goes to people who do not yet have it.
3. **camera_autonotify v1.4.0 GA** (betas 12-18, 12-20): when it ships, draft a forum note with the number-plate close-up that links supernotify
   2.20 and anpr2mqtt. Nothing to do yet.
4. updates2mqtt docs link from release notes and entity attributes (architect handoff in the previous report): no matching hq issue found
   this run, so unverified whether it was done. With selfh.st readers landing on a repo with 39-92 weekly uniques it still matters; the architect
   should confirm.

## For other roles

- architect: item 4 above, confirm the updates2mqtt docs link exists.
