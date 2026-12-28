---
summary: Replace Supernotify's YAML scenarios with helpers that change an action's data, and work for any action
productline: homeassistant
lead: architect
---

# Action Modifier

## Goal

**Primary: de-YAMLify Supernotify** (see [De-YAMLification](../ongoing/deyamlification.md)), by giving what YAML
scenarios do a home in the UI, without building
[RFC0013](https://supernotify.rhizomatics.org.uk/latest/developer/design/rfcs/0013-rules/) inside it. A scenario does two
jobs, and each is useful for more than notifications:

- **Change an action's data**: call an action through a modifier, which adds, replaces or removes fields on the way. For
  example, a light's brightness in daylight, with no daylight condition in each automation
- **Turn many conditions into one sensor**: a single `binary_sensor` to test, in place of the same conditions repeated in
  every automation. Supernotify's scenarios already do this, incidentally

Other integrations use it through an ordinary action call, with nothing to import.

"Action Modifier" is the project's plain name. The product's is still to be decided (see [Open](#open)).

## Design

### Calling it

The modifier is an action that takes another action. This form is for the automation editor, which shows the inner
action with its own fields:

```yaml
- action: action_modifier.apply
  data:
    modifier: daylight_lights
    sequence:
      - action: light.turn_on
        target:
          entity_id: light.kitchen
        data:
          brightness: "{{ level }}"
```

| Action | Does | For |
|---|---|---|
| `apply` | Changes the data, then calls the inner action, keeping the caller's context and returning its response | Automations and scripts |
| `evaluate` | Returns the changed data and which rules matched, and calls nothing | Integrations, testing a modifier |

### A modifier

One modifier is one helper, for one target action, with an ordered list of rules. It has a `switch` to turn it off.

Each rule has:

- **Conditions**, in Home Assistant's own condition editor. They can also use the call, as `action`, `target` and `data`
- **Changes**, any of:
  - **Set**: replace the field, or add it
  - **Default**: add the field only if the caller left it out
  - **Remove**: drop the field
  - **Suppress**: don't make the call

Rules run in order, each seeing the data as the last one left it, and the last to set a field wins. Changes are to
whole top-level fields, not merged inside them, as in Supernotify's principle 15. Set values can be templates, which
covers the three scenarios that rewrite the message.

The target isn't changed in the first version.

### The sensor

A modifier's conditions can be shown as a `binary_sensor`, kept up to date as Supernotify keeps its scenario sensors:
when an entity in the conditions changes, with a periodic check for time and templates. That code can be the start of it.

- A helper can be only conditions and a sensor, with no changes to make
- Conditions that use the call, such as the message or priority, mean nothing between calls, so they have no sensor

The core Template helper can do this with a template. The gain here is Home Assistant's condition editor instead.

### What decides

The product is the change to the call, checked against the target action's schema. What decides on that change is
secondary and replaceable:

- **Conditions**: first, and all the first release has. Instant, predictable and free, so they stay right for lights
  and anything else that can't wait. Over time they're expected to become the exceptions
- **A prompt**: expected to become the norm. It either picks from the modifier's changes, or writes the change itself, with
  the target action's fields as the structure it has to fill in. It needs a time limit, falls back to the original call,
  and should only be able to change the fields the modifier allows

So a modifier's changes are kept separate from its conditions, and a prompt can be added without changing how
modifiers are called. `evaluate` reports what was decided and why, whichever decided it.

### When a rule goes wrong

A modifier must never be why a light doesn't come on. If a condition fails, or the changed data isn't valid for the
target action, the original call is made unchanged and the problem is logged, with a repair if it repeats.

Fields that exclude each other need handling. A rule setting `brightness_pct` on a call that gave `brightness` is
rejected by `light.turn_on`. The modifier should check the changed data against the target action's schema, and drop
the caller's clashing field, since the rule was meant to win.

## Feasibility

Checked 2026-12-28 on Home Assistant 2026.12.3, by reading its code and with a throwaway test. Nothing was tested in
a browser.

| Need | Finding |
|---|---|
| Pull in the target action's schema | **Yes, in principle.** Home Assistant's `ActionSelector` is its full action editor, and the core Template helper already uses it in its forms. A rule's *Set* fields can be entered as the target action with only those fields filled in |
| Fallback if that's awkward | Build the form from the action's field descriptions. Of about 2,590 fields in core, all but 10 gave a usable selector |
| Supernotify's schema | The same way. But 7 of the 28 `supernotify.notify` fields, including `media`, `delivery_control` and `data`, are plain object fields, so are still a YAML box |
| Be a helper | **Yes**: `integration_type: helper`, as for the core Filter helper |
| Caller's templates | **Work**: rendered with the automation's variables before the modifier sees them |
| Trace and history | The caller's context is kept, so changes are still attributed to the automation |

**Known cost:** Home Assistant no longer sees the inner target as used by the automation, so the light's *Related*
list loses it. A second form, with the target on the outer action, avoids this but loses the inner action's editor.
Retry offers both forms, and so could this.

**Main unknown:** how to edit a list of rules, each with a condition editor and an action editor, in one helper's form.
Camera AutoNotify's list of plates is the pattern, but with simple fields. The fallback is a config subentry per rule,
which no core helper uses yet.

## What exists already

Nothing found does this job, in a search of GitHub, the marketplace list, the forum and Home Assistant's architecture
discussions.

| Project | Overlap |
|---|---|
| [Retry](https://github.com/amitfin/retry) | Same shape, different purpose: wraps any action, in the UI, to retry it. Platinum, about 600 installs. Proof that wrapping works, and the code to learn from |
| [HArules](https://github.com/kilianr/harules) | Closest in name. A rules-based state machine, like the old Entity Controller: it holds entities in a desired state, rather than changing a call. New this month, in the marketplace, and uses the domain `rules` |
| [Adaptive Lighting](https://github.com/basnijholt/adaptive-lighting) | Changes `light.turn_on` data, for lights only, by replacing the action's handler. About 19,000 installs, so the need is real |
| [Light Defaults](https://github.com/ClayBenson94/ha-light-defaults), [Lights Always Transition](https://github.com/gregschwartz/home-assistant-lights-always-transition) | Small, lights only, also by hooking the call |
| [Architecture discussion 956](https://github.com/home-assistant/architecture/discussions/956) | Asks for an official way to change calls in flight. Unanswered since 2023 |
| A script with fields | Works today with no integration, but one script per action, each repeating the target's fields |

### Wrapping, not intercepting

Adaptive Lighting's method needs no change to automations, and works for dashboards and voice too. It relies on Home
Assistant's private internals, two integrations doing it can undo each other, and nothing in the automation shows that
its call was changed. Wrapping is explicit and uses only supported features. Revisit if discussion 956 gets an answer.

## Effect on our products

- **Supernotify**: modifiers fit at two points, matching its principle 14, that choosing a delivery and changing it are
  separate:
  - **On the `supernotify.notify` call**, for what's sent and where: priority, message, and deliveries asked for
  - **On each call Supernotify makes to deliver**, such as to a phone or speaker. This only happens for a delivery that's
    already selected, so "change the chime only if it's already selected" (the `xmas` scenario) needs no special
    rule, and the form shows the fields of the action being called. A proposal, not yet checked against its code

  Supernotify would call `evaluate` at both, passing `occupancy` and the like for conditions to use. It's optional, so
  Supernotify still works without modifiers. Mobile push and others with a free-form `data` field would still have a YAML
  box there
- **Auto Arm**: a poor fit. Its rules decide which state to arm to, which is a choice of action and not a change to
  one's data. Its default rules also have to work with nothing else installed. Keep its own rules
- **Camera AutoNotify**: its rules stay where they are, as its
  [RFC0005](https://camera-autonotify.rhizomatics.org.uk/developer/rfcs/rfc0005_rules/) recommends. There's
  no string classifier here

## Plan

### 1. Check it meets the goal

- [ ] @agent Redo the migration estimate below for modifiers at the two points above, saying for each scenario whether it
  needs any YAML, and check the second point against Supernotify's code
- [ ] @human Decide whether enough scenarios move to go ahead

### 2. Prove the form

- [ ] @agent Build a bare helper, with a list of rules using the condition and action editors, on a dev Home Assistant
- [ ] @pair Try it in the browser with `supernotify.notify` and `light.turn_on`, and choose list, subentries or
  generated form

### 3. First release, with Supernotify

- The sensor. It's useful alone, and doesn't depend on the form for changes, so it could go first
- `apply` and `evaluate`, with *Set*, *Default* and *Remove*
- Supernotify calling `evaluate`
- The switch, checking against the target's schema, and falling back to the original call
- Diagnostics showing which rules matched and what they changed

The design stays generic, for any action, but the release is judged on how many Supernotify scenarios it replaces.

### Later

- *Suppress*, and find and replace within a value, such as swapping a chime tune
- Wrapping and unwrapping existing automations. Start with a preview to copy, since changing people's automations needs
  care and a way back
- Several modifiers on one call
- Nice to have: retry a failed call with exponential backoff, as an option on the modifier. Only for actions safe to
  repeat, so not `toggle` or a relative change, and off by default, since repeating a notification could send it twice.
  First check whether putting `action_modifier.apply` inside Retry's `retry.actions` is good enough: it should retry on
  errors, but Retry wouldn't see the inner target, so not its checks for unavailable entities or expected state
- Backtesting: replay past calls and show what a rule would have changed
- Prompts as the decider, through AI tasks (see [What decides](#what-decides)). First of these to do, once the first
  release is in use

## Decisions

- 2026-12-28 The action modifier is the core of the design, not one option among several
- 2026-12-28 No PyPI library: other integrations use it by calling an action
- 2026-12-28 Rules are secondary to changing the call: conditions first, with prompts expected to become the norm

- 2026-12-28 The primary goal is de-YAMLifying Supernotify. The design stays generic, but Supernotify comes first
- 2026-12-28 Turning many conditions into one sensor is a goal too, but dropped if Home Assistant core adds it
- 2026-12-28 "Rules" won't be in the name
- 2026-12-28 Supernotify's YAML scenarios will be deprecated in favour of this

### Open

- **String classifier**: confirm it's out of scope, as this now assumes. Camera AutoNotify has one
- **Branding**: the product's name and style. Candidates: ReAction (an action, redone differently; easy to style, but
  can sound like a trigger), Scenarios (known to Supernotify's users, but close to Home Assistant's scenes), or Action
  Modifier. Not "Rules". Settle it before the first release, as the domain can't easily change after
- **Editing as YAML**: helpers aren't kept in a file. Proposed: the YAML mode of Home Assistant's own condition and
  action editors first, then actions to export and import helpers as YAML, which would also bring existing scenarios
  over. A live YAML file only if those prove too little
- **Auto Arm**: confirm that replacing its rules engine is no longer a goal

## Log

- 2026-12-28 Redesigned around the action filter. Checked feasibility and existing projects. The earlier design, a
  headless rules engine library, is in this file's git history
- 2026-12-28 Moved from ready back to proposed, as the redesign reopened it. Ready again once the open decisions are made
  and steps 1 and 2 have shown it meets the goal and the form works
- 2026-12-28 Renamed from Home Assistant Rules (`ha-rules.md`) to Action Modifier, with branding left open

## Appendices

### Example Scenarios

```yaml
scenarios:
  xmas:
    alias: Christmas season
    conditions:
      condition: and
      conditions:
        - condition: or
          conditions: 
            - "{{ (12,1) <= (now().month, now().day) <= (12,31) }}"
            - "{{ (1,1) <= (now().month, now().day) <= (1,7) }}"
        - condition: state
          entity_id: alarm_control_panel.home_alarm_control
          state:
            - disarmed
            - armed_home
    delivery:
      chime_person:
        enabled:
        data:
          chime_tune: xmas_person
  halloween:
    alias: Spooky season
    conditions: "{{ (10,31) == (now().month, now().day) }}"
  birthdays:
    alias: known birthdays
    conditions:
      condition: or
      conditions:
        - "{{ (9,30) == (now().month, now().day) }}"
        - "{{ (2,29) == (now().month, now().day) }}"
  lone_night:
    alias: only one person home at bedtime
    conditions:
      condition: and
      conditions:
        - "{{notification_priority not in ['critical','high','low']}}"
        - "{{'LONE_HOME' in occupancy}}"
        - condition: state
          entity_id: alarm_control_panel.home_alarm_control
          state:
            - armed_night
    action_groups:
      - alarm_panel
      - lights
    delivery:
      mobile_push:
  lone_day:
    alias: only one person home during daytime
    conditions:
      condition: and
      conditions:
        - "{{notification_priority not in ['critical','low']}}"
        - "{{'LONE_HOME' in occupancy}}"
        - condition: state
          entity_id: alarm_control_panel.home_alarm_control
          state:
            - disarmed
            - armed_home
    action_groups:
      - alarm_panel
    delivery:
      mobile_push:
      alexa_devices_announce_all:
  normal_day:
    alias: more than one person home during daytime
    conditions:
      condition: and
      conditions:
        - "{{notification_priority not in ['critical','low']}}"
        - "{{'ALL_HOME' in occupancy or 'MULTI_HOME' in occupancy}}"
        - condition: state
          entity_id: alarm_control_panel.home_alarm_control
          state:
            - armed_home
            - disarmed
    action_groups:
      - alarm_panel
    delivery:
      mobile_push:
      alexa_devices_announce_all:
  normal_night:
    alias: more than one person home at bedtime, push message only
    conditions:
      condition: and
      conditions:
        - "{{notification_priority not in ['critical','high','low']}}"
        - "{{'ALL_HOME' in occupancy or 'MULTI_HOME' in occupancy}}"
        - condition: state
          entity_id: alarm_control_panel.home_alarm_control
          state:
            - armed_night
    action_groups:
      - alarm_panel
      - lights
    delivery:
      mobile_push:
      alexa_devices_announce_all:
        enabled: false
  high_alert:
    alias: make a fuss if alarm armed or high priority
    conditions:
      condition: and
      conditions:
        - "{{notification_priority not in ['critical','low']}}"
        - "{{'ALL_HOME' not in occupancy and 'MULTI_HOME' not in occupancy}}"
        - condition: or
          conditions:
            - "{{notification_priority in ['high'] and 'person detected' not in
              notification_message|lower }}"
            - condition: state
              entity_id: alarm_control_panel.home_alarm_control
              state:
                - armed_away
                - armed_vacation

    delivery:
      email:
      alexa_devices_announce_all:
      mobile_push:
      high_chime_alert:
    action_groups:
      - alarm_panel
      - lights
  red_alert:
    alias: make a fuss for critical priority, regardless of occupancy
    conditions:
      condition: and
      conditions:
        - "{{notification_priority in ['critical']}}"
        - "{{'unknown_vehicle' not in applied_scenarios}}"
    delivery:
      email:
      alexa_devices_announce_all:
      mobile_push:
      chime_red_alert:
      downstairs_siren:
      upstairs_siren:
    action_groups:
      - alarm_panel
      - lights
  high_risk:
    conditions: "{{notification_message | upper is match('HIGH RISK') }}"
    delivery:
      .*:
        data:
          priority: high
          message_template: "{{notification_message | trim | regex_replace('high
            risk[:!]*','',ignorecase=True) | trim}}"
  medium_risk:
    conditions: "{{notification_message | upper is match('MEDIUM RISK') }}"
    delivery:
      .*:
        data:
          priority: medium
          message_template:
            "{{notification_message | trim | regex_replace('medium
            risk[:!]*','',ignorecase=True) | trim}}"
  low_risk:
    conditions: "{{notification_message | upper is match('LOW RISK')}}"
    delivery:
      .*:
        data:
          priority: low
          message_template:
            "{{notification_message | trim | regex_replace('low risk[:!]*','',ignorecase=True)
            | trim}}"
  minutiae_occupied_day:
    alias: regular low level announcements
    conditions:
      condition: and
      conditions:
        - "{{notification_priority in ['low']}}"
        - "{{states('alarm_control_panel.home_alarm_control') != 'armed_night'}}"
        - "{{'ALL_HOME' in occupancy or 'MULTI_HOME' in occupancy}}"
    delivery:
      mobile_push:
  minutiae_other:
    alias: regular low level announcements
    conditions:
      condition: and
      conditions:
        - "{{notification_priority in ['low']}}"
        - condition: or
          conditions:
            - "{{states('alarm_control_panel.home_alarm_control') == 'armed_night'}}"
            - "{{'ALL_HOME' not in occupancy and 'MULTI_HOME' not in occupancy}}"
            - "{{'BIRD IDENTIFIED' in notification_message|upper}}"
    delivery:
      mobile_push:
      .*:
        enabled: false
  bedtime_quiet:
    alias: silent mobile push for low and medium priority at bedtime
    conditions:
      condition: and
      conditions:
        - "{{notification_priority in ['low', 'medium']}}"
        - "{{states('alarm_control_panel.home_alarm_control') == 'armed_night'}}"
    delivery:
      mobile_push:
        data:
          priority: low
  silence_frigate:
    alias: No notification for uninteresting frigate genai
    conditions:
      condition: and
      conditions:
        - "{{'A Person, Alice' in notification_message|upper}}"
        - "{{'A Person, Bob' in notification_message|upper}}"
        - "{{'UNKNOWN BIRD' in notification_message|upper}}"
        - condition: state
          entity_id: alarm_control_panel.home_alarm_control
          state:
            - disarmed
            - armed_home
            - armed_night
    delivery:
      .*:
        enabled: false
  noisy:
    alias: minimal annoynance
    delivery:
      mobile_push:
      email:
        enabled: false
      alexa_devices_announce_all:
        enabled: false
      alexa_devices_speak_all:
        enabled: false
 
  motion:
    delivery:
      mobile_push:
        data:
          push:
            sound:
              name: US-EN-Alexa-Motion-Detected-Generic.wav
              volume: 1.0
  person_detected_disarmed:
    alias: chime for people when disarmed
    delivery:
      .*:
        enabled: false
      chime_person:
        enabled: true
    conditions:
      condition: and
      conditions:
        - "{{'person detected' in notification_message|lower }}"
        - condition: state
          entity_id: alarm_control_panel.home_alarm_control
          state:
            - disarmed
  person_detected_armed:
    alias: chime for people when disarmed
    delivery:
      chime_person:
      mobile_push:
      alexa_devices_announce_all:
    conditions:
      condition: and
      conditions:
        - "{{'person detected' in notification_message|lower }}"
        - condition: state
          entity_id: alarm_control_panel.home_alarm_control
          state:
            - armed_away
            - armed_vacation
            - armed_home
            - armed_night
  raining:
    alias: Its raining again
    notify_entity: its_raining_again
    delivery:
      mobile_push:
        data:
          priority: low
          notification_icon: mdi:weather-pouring
      .*:
        enabled: false
  sheep_detected:
    alias: chime for sheep
    delivery:
      chime_sheep:
      mobile_push:
    conditions:
      condition: and
      conditions:
        - "{{'sheep' in notification_message|lower }}"
  known_vehicle:
    delivery:
      chime_known_vehicle:
      alexa_devices_announce_all:
      mobile_push:
  unknown_vehicle:
    delivery:
      chime_unknown_vehicle:
      mobile_push:
      alexa_devices_announce_all:
      email:
      alexa_backup_announce:
  doorbell:
    delivery:
      chime_doorbell:
      mobile_push:
      alexa_devices_announce_all:
      alexa_backup_announce:
      email:
    media:
      camera_entity_id: camera.doorbell
    action_groups:
      - alarm_panel
      - lights
  bedtime:
    conditions:
      condition: time
      alias: Usual bedtime
      after: "21:30:00"
      before: 06:30:00
```

### Migration Estimate (first pass)

> From the earlier design, where rules ran inside Supernotify with its variables. To be redone in step 1 of the plan.

Rough split of the 26 scenarios above against the MVP constraints (HA Condition rules only, contextual,
Supernotify only). The dividing line isn't the *condition* side — nearly all of these are already native HA
condition schema or template shorthand — it's the *outcome* side: whether the result is just a decision
(enable/disable a delivery, a priority choice) or needs the engine to hand back constructed `data`.

| Tier | Scenarios | Count | Cumulative |
|---|---|---|---|
| **A: decision only** — condition only, or plain enable/disable per delivery, no `data:` payload | `halloween`, `birthdays`, `lone_night`, `lone_day`, `normal_day`, `normal_night`, `high_alert`, `red_alert`\*, `minutiae_occupied_day`, `noisy`, `person_detected_armed`, `sheep_detected`, `known_vehicle`, `unknown_vehicle`, `bedtime` | 15 | 58% |
| **B: + literal `data` overlay** — static values, no template, no wildcard (`media:` is a `data:` sub-block, same category as `chime_tune`) | `xmas`, `bedtime_quiet`, `motion`, `doorbell` | +4 | 73% |
| **C: + default-decision / per-channel-override shape** — closes the `.*` "disable everything else" cases without real wildcard matching | `minutiae_other`, `silence_frigate`, `person_detected_disarmed`, `raining` | +4 | 88% |
| **D: needs templated/dynamic outcome content** — `message_template` built with `regex_replace`, derived `priority`; a different, bigger capability than literal overlay | `high_risk`, `medium_risk`, `low_risk` | +3 | 100% |

\* `red_alert` also depends on `applied_scenarios` — the outcome of other scenarios already evaluated in the
same pass. Fine for Phase 1 if the engine runs rules in a defined order and carries that kind of running
context forward; worth confirming before counting on it.

**Headline:** Tiers A–C are exactly the outcome design called out in the Blocker above — literal `data`
overlay plus a default/override shape, no real wildcard matching needed. That reaches 23/26 (88%), clearing
the 80% target comfortably. Only Tier D (`high_risk`/`medium_risk`/`low_risk`, 3 scenarios) needs a genuinely
different capability — outcome content computed at runtime from a template, not a literal value — so the real
decision is narrower than it first looked: is that worth pulling into MVP to hit 100%, or is 88% (with those 3
staying as plain YAML scenarios for now) the right place to stop?
