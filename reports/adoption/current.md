---
updated: 2026-12-14
---
# Adoption report, week to 2026-12-13

Snapshot 2026-12-13 (collected 08:46 UTC) vs 2026-12-06. Clones/views: this week = 12-07..12-12, previous = 11-30..12-05,
de-duplicated by date (`scripts/adoption_diff.py`). Referrers are the 12-13 `traffic_sources` in `hq/data/stats/`. Clean
week-on-week comparison (last report 12-07).

## Headline

- supernotify HA installs 120 -> 160 (+40, the biggest weekly jump; run 87, 100, 106, 120, 160). 35 unique visitors came from
  youtube.com, so some video is pointing at it. Cause unconfirmed: v2.20.0 (12-03) and v2.20.1 (12-10) also landed.
- Satellites keep growing: camera_autonotify 24 -> 30, appliance_autonotify 23 -> 24, remote_logger 80 -> 82. autoarm 7 -> 6, flat at single digits.
- updates2mqtt was in selfh.st's Self-Host Weekly of 12-11 (12 unique referrals; repo uniques 18 -> 44). GHCR +8,353 is the usual
  floor of automated pulls, not a growth claim.

## Home Assistant

| Project | HA installs | Δ wk | HACS zip (cum.) | Δ wk | Clones uniq (this/prev) | Stars (Δ) |
|---|---|---|---|---|---|---|
| supernotify | 160 | +40 | 7,819 | +774 | 215 / 513 | 26 (+1) |
| remote_logger | 82 | +2 | 2,404 | +463 | 230 / 302 | 14 (0) |
| camera_autonotify | 30 | +6 | 539 | +35 | 131 / 173 | 1 (0) |
| appliance_autonotify | 24 | +1 | 561 | +29 | 130 / 173 | 5 (0) |
| autoarm | 6 | -1 | 606 | +10 | 137 / 211 | 5 (0) |
| homeassistant-repl | n/a | n/a | HACS 58 (+21); PyPI last_week 674 (+140) | | 364 / 289 | 0 |

Releases in window: supernotify v2.20.1 (12-10), betas of v2.21.0 (12-12, 12-13); remote_logger v2.14.0 (12-07), v2.14.1 (12-12);
homeassistant-repl v1.1.0 to v1.3.0 (12-07, 12-08); appliance_autonotify v1.3.0 betas (12-12, 12-13). HACS zip deltas follow release
churn (updates re-download); HA installs are the number to believe. homeassistant-repl has 0 stars and views from one visitor, with
PyPI +140 on four releases in two days: treat as mirrors and CI until installs show up.

## MQTT services

| Project | GHCR total | Δ wk | PyPI last_week | Δ | Clones uniq (this/prev) | Stars (Δ) |
|---|---|---|---|---|---|---|
| updates2mqtt | 117,373 | +8,353 | 268 | +85 | 215 / 360 | 28 (+9) |
| anpr2mqtt | 1,746 | +189 | 141 | -11 | 121 / 180 | 1 (0) |

updates2mqtt +9 stars in a week (19 -> 28) is the first real star movement in the org in a while and lines up with the selfh.st
mention on 12-11. Releases v1.20.0 (12-06) and v1.21.0 (12-09). anpr2mqtt pulls +189 after +233: the 1.4 announcement is holding
at a low level (v1.4.3 12-09); still tens of users.

## SignalK plugins (npm last_week)

| Plugin | last_week | Δ | last_month | Stars |
|---|---|---|---|---|
| signalk-einklabel-plugin | 343 | -11 | 1,260 | 2 |
| signalk-datalab-plugin | 282 | -206 | 1,114 | 0 |
| signalk-einklabel-genai-plugin | 173 | +2 | 619 | 0 |
| signalk-bluetti-plugin | 131 | -16 | 549 | 1 |
| signalk-delta-squelch-plugin | 117 | +55 | 260 | 0 |
| boat-tech-directory | 102 | +8 | 554 | 8 (0) |
| signalk-teltonika-sms-plugin | 88 | +34 | 255 | 0 |
| signalk-ble-sensors-plugin | 54 | -4 | 223 | 0 |

No SignalK plugin released this week (boat-tech-directory v1.3.3 to v1.3.5 on 12-13, its monthly listings refresh). datalab -206 is last
week's release spike settling. delta-squelch +55 and teltonika +34 have no release behind them: app-store refresh or mirrors. Still no real-user
signal for SignalK beyond npm. hq-stats npm 605 (+464) is CI and mirror noise; signalk-cli PyPI 18 (-10).

## Anomalies

- **supernotify, youtube.com 35 uniques** (plus Google 9, docs site 7, Brave 5, one chatgpt.com): repo Overview 74 uniques, views 78 -> 167 unique.
  A video we did not make or did not hear about. The agent cannot identify it (web search finds no Supernotify video).
- **updates2mqtt, selfh.st 12 uniques**, Google 7: confirmed against selfh.st/weekly/2026-12-11 ("new software", preview release).
- **pico-ble-proxy**: substack 2 uniques and Google 4 again, no stars; clones down 151 -> 38. Source is automatedboat.substack.com, still unfound.
- **Clones fell 30-60% org-wide** (supernotify 513 -> 215, SignalK plugins 80-140 -> 20-45): last week's shared-admin sync churn was one-off. Not a loss of interest.
- anpr2mqtt Google 7 uniques again, for 1 star. Traffic for hq-private is unavailable (403, expected).

## Marketing levers

No change since last week (homepages fixed in hq-private#151). Social preview images cannot be read through the REST API: unverified.
selfh.st lists us by release feed, so keep GitHub release notes readable; no action needed there.

## Suggested actions

1. **supernotify YouTube source**: hq-private issue below, maintainer to say if the video is known, and reply if so.
2. supernotify v2.21.0 (betas out) and appliance_autonotify v1.3.0: a short forum note when each goes GA, drafted by the agent then; nothing to do yet.
3. updates2mqtt docs link from release notes and entity attributes (architect handoff, still open): selfh.st readers now land on a repo with 44
   uniques per week, so it matters more than before.

## For other roles

- architect: as above, the updates2mqtt docs link (carried over).
