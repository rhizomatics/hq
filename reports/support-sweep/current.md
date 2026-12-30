---
updated: 2026-12-30
---
# Support sweep 2026-12-30
**1 waiting** (1 new) · oldest: <1 day · hq issue filed below

Gaps: discussions from snapshot `2026-12-29.json` (none waiting: every open one was opened or last answered by a maintainer). `signalk-server` is in the snapshot's repo list but not readable by this session. No outside pull requests awaiting product review (`scripts/outside_prs.py` printed none).

| Item | Who | Waiting | Action needed |
| --- | --- | --- | --- |
| [remote_logger#187](https://github.com/rhizomatics/remote_logger/issues/187) | kabongsteve (first-timer) | <1d | Reply: ask what else sends syslog from that host (the `-` record is ours, the IP one probably isn't) |

Cleared since last run: [boat-tech-directory#98](https://github.com/rhizomatics/boat-tech-directory/issues/98) (closed, [hq-private#258](https://github.com/rhizomatics/hq-private/issues/258) already closed).
Not counted: [supernotify#423](https://github.com/rhizomatics/supernotify/issues/423), where LaneaLucy's last message (12-21) is thanks for a workaround after a full maintainer reply; the feature is on the roadmap.

## Drafts
### remote_logger187
> Thanks for the detail, and welcome. The `hostname: "-"` records are ours: Remote Logger's syslog export always sends `-` (the RFC 5424 "no hostname" value) in the hostname field, and puts the source IP in `remote_ip`. The record with `hostname` set to the IP and `format: rfc3164` can't have come from us, since we only send RFC 5424. Something else on that machine (or another syslog sender, perhaps the OS or an add-on) is probably sending to the same VictoriaLogs port, and its multi-line output arrives as fragments like `"service_data": {`. Do you have another syslog sender pointed at the same address? If you can stop that and the inconsistency goes away, that's it. Separately, the `-` hostname does make filtering awkward, so a configurable hostname is a reasonable request: shall I treat it as one?
