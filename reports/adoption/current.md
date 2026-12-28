---
updated: 2026-12-28
---
# Adoption report, week to 2026-12-27

Snapshot 2026-12-28 vs 2026-12-21 (the last report's). Clones/views: this week = 12-22..12-27 (six days; the 12-28 traffic day is not in
yet), previous = 12-15..12-21, de-duplicated by date (`scripts/adoption_diff.py`). Referrers cover 14 days and overlap last week's. History is
about 8 weeks for installs and npm (snapshots from 2026-11-01). Handoffs: none open for marketing.

## Headline

- **Appliance AutoNotify doubled: 30 -> 61 Home Assistant installs in a week** (+31; 14 four weeks ago), stars 5 -> 11. The step came on
  12-27 and 12-28 (35 -> 53 -> 61), after the maintainer's forum post on 12-24. Referrers over 14 days: youtube.com 33 uniques,
  smarthomeassistent.de 31 (a German article about live remaining time on the phone, [link](https://www.smarthomeassistent.de/appliance-autonotify-home-assistant-restzeit-handy/),
  which says the integration was presented on the HA forum on 12-24), Facebook 5. The docs site's daily views rose to 17 on 12-27 from about 7. The best real-user movement of
  the month.
- Home Assistant installs elsewhere: supernotify 181 -> 193 (+12; 106 four weeks ago), camera_autonotify 37 -> 41, remote_logger 89 -> 93, autoarm 6 -> 5.
- updates2mqtt: stars 31 -> 33, GHCR +11,974 (above the ~9k/week floor, with two releases on 12-24 so some of it is image refresh), PyPI 252. The
  12-24 v1.22.0 changed a default (3-day update cooldown) with nothing announced outside the release notes.
- SignalK npm: every plugin that spiked last week fell back (ble-sensors 524 -> 93, delta-squelch 511 -> 104, boat-tech-directory 865 -> 109).
  That confirms last week's reading: release-burst noise from mirrors, not users.

## Home Assistant

| Project | HA installs | Δ wk | 4-wk | HACS zip (cum.) | Δ wk | Clones uniq (this/prev) | Stars (Δ) |
|---|---|---|---|---|---|---|---|
| supernotify | 193 | +12 | +46% (from 132) | 9,524 | +585 | 214 / 466 | 27 (+1) |
| remote_logger | 93 | +4 | +20% | 2,634 | +47 | 127 / 144 | 14 (0) |
| appliance_autonotify | 61 | +31 | +335% (from 14) | 1,192 | +289 | 127 / 407 | 11 (+6) |
| camera_autonotify | 41 | +4 | +116% | 723 | +121 | 139 / 230 | 1 (0) |
| autoarm | 5 | -1 | -17% | 780 | +95 | 127 / 203 | 4 (0) |
| homeassistant-repl | 1 | 0 | n/a | HACS 81 (+6); PyPI 738 (+101) | | 133 / 208 | 1 (0) |

(4-wk compares with 11-30 values: supernotify 106 -> 193 over four weeks is +82%; the "from" figure in the column is the 12-21 four-week base in last week's report.)

Releases in window: supernotify v2.22.1 (12-27); appliance_autonotify v1.7.0 (12-22), v1.7.1 (12-27); camera_autonotify v1.4.0 GA (12-22, after eleven
betas 12-18..12-22); autoarm v2.5.0 (12-22), v2.5.1 (12-27); remote_logger none since v2.14.1 (12-12). HA installs are the number to believe.

- **Appliance AutoNotify**: the growth did not come from the release cadence (it has had 16 releases in a month) but from being introduced to people:
  a forum post, a German article and a video. The v1.7.0 notes link to the animated cards project (skyrotter/ha-appliance-electromenager-cards: 40 forks,
  v1.299.0 on 12-26), which has an audience bigger than ours; that cross-reference is working in the right direction and is worth one line in the post below.
  Which video is sending the YouTube visits is unknown (hq-private#216 identified the supernotify one; it may be the same creator). Unverified.
- **camera_autonotify v1.4.0 shipped** (ONVIF events, LLM Vision early access, simplified config): the GA follow-up promised last week. 41 installs, 1 star, 30
  repo views: no audience yet beyond existing users.
- **autoarm** is flat at 5-7 for eight weeks with 4 stars through v2.4.0, v2.5.0 and v2.5.1. v2.5.0 now sends notifications through supernotify
  2.22 with a source and "next change" line, so the cross-link exists in release notes; the install count says the audience is small. No action beyond the roundup below.
- homeassistant-repl: one install, 1 star; PyPI 738/week is mirrors and CI until shown otherwise.

## MQTT services

| Project | GHCR total | Δ wk | PyPI last_week | Δ | Clones uniq (this/prev) | Stars (Δ) |
|---|---|---|---|---|---|---|
| updates2mqtt | 140,211 | +11,974 | 252 | -113 | 374 / 254 | 33 (+2) |
| anpr2mqtt | 2,709 | +535 | 44 | -190 | 49 / 216 | 1 (0) |

updates2mqtt v1.22.0 and v1.23.0 (12-24). anpr2mqtt: pulls still rising (+189, +236, +377, +535) with v1.4.4/v1.4.5 (12-17, 12-18) and no release this week:
the steadiest small trend in MQTT, though one star. PyPI swings 44 to 365 week to week; ignore it.

## SignalK plugins (npm last_week)

| Plugin | last_week | Δ | Last 4 weeks | Release in window |
|---|---|---|---|---|
| signalk-einklabel-plugin | 396 | -126 | 349, 522, 396 | none |
| signalk-einklabel-genai-plugin | 182 | -27 | 184, 209, 182 | none |
| signalk-datalab-plugin | 353 | +156 | 280, 197, 353 | v0.7.3 (12-23) |
| signalk-bluetti-plugin | 152 | -181 | 141, 333, 152 | none |
| signalk-ble-sensors-plugin | 93 | -431 | 58, 524, 93 | none |
| signalk-delta-squelch-plugin | 104 | -407 | 121, 511, 104 | none |
| boat-tech-directory | 109 | -756 | 696, 865, 109 | none |
| signalk-teltonika-sms-plugin | 53 | -39 | 96, 92, 53 | none |

- datalab is the one rise and it has a release behind it (v0.7.3): same burst pattern. einklabel and einklabel-genai remain the steadiest (about 400 and 180-200
  with no spikes), but still no SignalK signal beyond npm. Stars: boat-tech-directory +1 (10, 10 forks); ble-sensors 1; nothing else moved.
- hq-stats npm 330 and signalk-cli PyPI 11 are CI and mirror noise.

## Anomalies

- **updates2mqtt, selfh.st: 38 views / 33 uniques over 14 days**, down from 51 uniques, so the mention is fading. Source still unverified (selfh.st does not
  resolve from this cloud session). Landing page uniques 66 over 14 days.
- **hq-stats and signalk-cli clone counts** keep running at 100-350 per week with no readers: CI.
- **Clones this week are about half of last week's org-wide** except updates2mqtt (254 -> 374): the previous window carried release and CI churn. Not a signal.
- Traffic for hq-private is unavailable (403, expected).

## Marketing levers

`llms.txt` and `sitemap.xml` return 200 on the docs sites of appliance-autonotify, autoarm, remote-logger, anpr2mqtt, supernotify, updates2mqtt and camera-autonotify
(all seven checked; last week three). Social preview images still cannot be read through the REST API: unverified. Cross-references: autoarm 2.5 and
appliance 1.7 notes link supernotify and the animated cards; camera 1.4 notes link anpr2mqtt and LLM Vision. Those are the pattern. SignalK plugins have no
docs sites to check.

## Drafts

### updates2mqtt 1.22 and 1.23: cooldown and signatures (selfh.st / r/selfhosted / HA community, for the maintainer to post)

Not posted. Source: v1.22.0 and v1.23.0 release notes.

> **Updates2MQTT 1.22 and 1.23: a 3-day cooldown before updates are offered, and image signature reporting**
>
> Updates2MQTT now waits before offering a newly released image. This is the second phase of an RFC on supply chain protection; the aim is that a
> compromised release, usually caught within days, is not installed the moment it appears.
>
> - **1.22.0 (breaking default):** an update is held for a cooldown, 3 days by default, before Home Assistant is offered it, or before containers on the
>   *Auto* policy install it. The `held` attribute says why and until when. Set `cooldown: 0` in the `docker` section to restore the old behaviour, or use the
>   `updates2mqtt.cooldown` label or `UPD2MQTT_COOLDOWN` per container. On a fresh install no updates show for the first 3 days.
> - **1.23.0:** for Docker Hub and Quay images the cooldown now counts from when the tag was pushed, so a new install shows updates that are already old enough
>   straight away. A new `check_signatures` option (off by default) reports who signed an image with Sigstore and warns when the signer changes. It only reports;
>   nothing is held back. It adds 45 MB to the image.
>
> Docs: updates2mqtt.rhizomatics.org.uk (Supply Chain Protection). Feedback welcome on whether 3 days is the right default.

### Appliance AutoNotify 1.7 and Camera AutoNotify 1.4 (HA community forum, existing Appliance AutoNotify thread)

Not posted. Source: appliance_autonotify v1.7.0 and camera_autonotify v1.4.0 notes. Keep it a reply in the thread where people found it.

> **Appliance AutoNotify 1.7 and Camera AutoNotify 1.4**
>
> Thanks to everyone who has tried Appliance AutoNotify since the first post, and to the German site that wrote it up.
>
> - **Appliance AutoNotify 1.7.0:** a much more compact configuration page, and appliances watched through their own integration (such as a Home Connect
>   dishwasher) no longer get a second device. Each appliance now has a *Cycle* sensor (Running / Not running), and washers, dryers and dishwashers a
>   *To unload* switch. Switching it off, as from a tap on a card, clears the end notification everywhere and stops the reminders. The Animated Appliance &
>   Energy Cards (skyrotter) find both with nothing to set up. 1.7.1 followed on 12-27.
> - **Camera AutoNotify 1.4.0:** ONVIF cameras can now trigger notifications (motion, person, line crossed, tampering), with the camera's image. The events are
>   left unselected as ONVIF cameras can be noisy. Early access for LLM Vision: a description of the scene sent with the notification. Same simplified configuration page.
>
> Docs: appliance-autonotify.rhizomatics.org.uk and camera-autonotify.rhizomatics.org.uk.

## Suggested actions

1. **updates2mqtt cooldown post** (draft above): a breaking default (3 days of no updates on a new install) that selfh.st readers arriving this month will
   hit; the only announcement is in release notes. hq issue below, labels `adoption` + `mqtt`.
2. **Appliance AutoNotify and Camera AutoNotify forum reply** (draft above): the strongest growth of the month is waiting for a next step, and 1.7/1.4 are the
   changes the new users will see. hq issue below, labels `adoption` + `homeassistant`.
3. Advice, no issue: keep the appliance cadence to fewer, announced releases (16 in a month for 61 installs); tell the maintainer if the YouTube channel can be
   identified, so it can be thanked as was supernotify's.

Issues: see links added at the foot of this report once filed.
