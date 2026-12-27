---
summary: HA components with zero YAML, or a small power-user set
productline: homeassistant
last-reviewed: 2026-12-2027
---

# De-YAMLification

All Home Assistant components will have either zero YAML, or a limited set needed only for power users.

## Done

- Remote Logger
- Home Assistant REPL
- Appliance Auto Notify
- Supernotify
  - Recipients
  - Transports

## Residual Power User YAML
- Auto Arm (from v2)

## In Progress
- Supernotify
  - Deliveries and Scenarios - with round trip
  - Cameras - TBD
  - Action Groups - TBD
  
## Log

- 2026-10-30 — project-review: Supernotify's roadmap ("Extended UI Configuration", decided in supernotify#166) says YAML stays the primary store for deliveries, scenarios and transports, with UI round-tripping to the file. That conflicts with "zero YAML or a small power-user set" for Supernotify; decision needed, see hq-private issue.
- 2026-11-06 — project-review: decided in hq-private#56 (closed 11-06): Supernotify follows HA's Automation pattern (UI-driven wherever possible; YAML kept for scenarios and deliveries, round-trip with the UI). The only other YAML is AutoArm's rules engine. These are the accepted power-user exceptions. Project looks finished; proposed to move to `done/` and record the rule as a policy (see report).
- 2026-11-13 — project-review: correction to 11-06. The maintainer closed hq-private#80 on 11-07 without moving this to `done/`: "DeYAMLification will continue for Supernotify until everything is editable from at least UI." The project stays active. The policy ("No YAML configuration") is in `policies/hass-alignment.md`. Still open in Supernotify: Cameras and Action Groups (TBD), deliveries/scenarios round trip.
- 2026-11-15 — project-review: nothing moved on the UI work. Supernotify's open requests are #299 and #293 (both lollox80, config/feature asks, not the UI move).
- 2026-11-20 — project-review: nothing moved on the UI work. Open requests unchanged.
- 2026-11-25: deleted by accident in a "project updates" commit (b2bf338); restored 2026-11-26, now in `ongoing/`.
