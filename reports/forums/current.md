---
updated: 2026-12-21
---
# Forum watch 2026-12-21
0 mentions · 0 to reply
Checked: HA Community (search.json, product names and problem phrases since 2026-12-19), HA Feature Requests (WebFetch), SignalK discussions (newest still #239, 2026-11-15), Panbo (RSS, newest 2026-12-07), r/homeassistant (WebSearch, nothing). Architecture discussions (WebFetch, 2026-12-21 rerun, #1612-#1626): nothing on notifications; #1616 (Core update entity for HA Container, no Docker access) is adjacent to updates2mqtt but a weak fit, no reply. Contributors Blog (WebFetch, rerun): 8 posts Dec 3-18, none about us. Relevant to Supernotify and the platform review, not yet in `reference/hass_platform_changes.md`: "Notify entity send message methods accept keyword arguments" (2026-12-18) and "Deprecated platform constants" (removal Core 2028.2). What the Heck (category 64, Discourse search, rerun): 15 threads Dec 16-20 scanned; one opportunity below. Gaps: SignalK Discord and SignalK Discord not checked (no usable access in this run). No handoffs naming marketing open.

Last run's opportunity (HA community t/1040398, Live Activity for any job) now has our reply posted on 2026-12-20; nothing further. HA Feature Requests #6053 (live countdown in Live Activity top-right slot) is companion-app scope, context for appliance_autonotify's Live Activity roadmap; no reply needed.

| Thread | Product | Kind | Action needed |
|---|---|---|---|
| [WTH: Notifying people is hard](https://community.home-assistant.io/t/1030879) (88 posts, active 2026-12-20) | supernotify | opportunity | Reply; no post from us yet. roofuskit (#17) already pointed at "a HACS integration that targets a person even if their device changes" |

Not worth a reply: [WTH does HA not have washer, dishwasher or oven platforms?](https://community.home-assistant.io/t/802794) (a custom `appliance` entity domain was just posted, ours is notification-only, so a weak fit).

## Drafts
### WTH: Notifying people is hard (https://community.home-assistant.io/t/1030879)
> Disclosure: I maintain Supernotify, which roofuskit may have meant above. It sits on top of `notify` and lets you notify a person rather than a device, so a new phone doesn't mean editing automations. One call can reach their phone, a voice announcement or email, depending on priority and who's home, with no YAML to start with. Recipes for the common cases: https://supernotify.rhizomatics.org.uk/latest/recipes/ . It works around the problem this WTH describes rather than fixing it in core, which is the better place for it.
