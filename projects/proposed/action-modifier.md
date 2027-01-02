---
summary: Scenarios as Home Assistant helpers, saying once what changes in a situation, to replace Supernotify's YAML ones
productline: homeassistant
lead: architect
---

# Action Modifier

## Goal

Say once what should be different in a situation, and have it happen everywhere, without editing every automation and
without YAML.

What people want to be able to say:

- "At Christmas, use the sleigh bells chime"
- "At bedtime, keep my phone quiet"
- "In daylight, turn lights on at full brightness"
- "If the alarm's set and nobody's home, make a fuss"
- "Tell me whether it's bedtime", as one sensor to use anywhere, in place of the same conditions in every automation

The first use is Supernotify, so that its YAML scenarios can be retired (see
[De-YAMLification](../ongoing/deyamlification.md)). Nothing in it is only for notifications.

## What people see

A **scenario** is a helper, made in *Settings > Helpers* like any other. It has a name and two questions:

| | Christmas | Motion |
|---|---|---|
| **When?** | 1 December to 7 January, and the alarm isn't set to away | When an automation asks for it |
| **What changes?** | Instead of the visitor chime, use the sleigh bells | Mobile push, on: the motion sound preset |

- **When** uses Home Assistant's own condition editor. Left empty, the scenario applies only when a call names it
- **What changes** is a list, each entry one action and the fields to change, in that action's own form. It can be empty,
  for a scenario that's only a sensor
- Each scenario gets a **sensor**, showing whether it applies now, and a **switch** to turn it off

There are three kinds of change:

| Change | Means |
|---|---|
| **Set** | Use this value instead |
| **Add** | Add this to the list, such as one more action group |
| **Stop** | Don't do it at all |

### Using it

- **With Supernotify**: nothing to do. Every notification uses the scenarios that apply, and `apply_scenarios` names one,
  as now
- **With any other action**: put the action inside `apply`, in the automation editor. It uses every scenario that applies
  and changes that action, so a new scenario needs no change to the automation:

```yaml
- action: scenarios.apply
  data:
    sequence:
      - action: light.turn_on
        target:
          entity_id: light.kitchen
```

### When scenarios disagree

Nobody should have to think about order. Every scenario is checked against the original call, as in Supernotify now, then:

1. *Stop* wins
2. *Set* beats *Add*
3. *Add* from several scenarios is combined

Only two scenarios setting the same field can clash. A rank on each settles it, left alone unless needed.

### Keeping it simple

- Words people use, not ours: "when" and "what changes". *Modifier* is our word for one change, and isn't in the UI
- Every setting has a default, and one scenario is one form
- Something only a few need waits until they ask
- **If anything goes wrong, the original call is made unchanged**, except that Supernotify can't rely on that where nothing is sent
  unless a scenario says so: a failure there still has to send critical notifications. Either way, the problem is logged, with a repair if it repeats. A
  scenario must never be why a light doesn't come on

## How it works

For whoever builds it.

- **Actions**: `apply` makes the changes, then the call, keeping the caller's context and returning its response.
  `evaluate` returns the changed data and which scenarios applied, and calls nothing, for integrations and for testing.
  Nothing to import, so no library
- **Changes** are to whole top-level fields, not merged inside them, as in Supernotify's principle 15. Values can be
  templates. Targets aren't changed
- **Clashing fields**: setting `brightness_pct` on a call that gave `brightness` is rejected by `light.turn_on`. Check the
  changed data against the action's schema, and drop the caller's clashing field
- **Sensors** update when an entity in the conditions changes, with a periodic check for time and templates. Supernotify's
  code for this can be the start of it. Conditions about the call itself, such as its message, mean nothing between
  calls, so those scenarios have no useful sensor state

### Option: forms from the integration

Not decided. The general form works for any action, but it's the form for *doing* something, used to describe *a change*
to it. That's behind most of the problems found when [trying it out](#the-form-tried-out). An integration could provide
shorter forms for the changes people make, and *What changes?* would start by asking which:

| Choice | From | Fields |
|---|---|---|
| **A notification** | Supernotify | What's common however it's sent: presets, priority, message, action groups |
| **A transport** | Supernotify | Which transport, whether to use it (if it's already being used, on, off), and presets for it |
| **Any other action** | Built in | That action's own form |

For:

- Short, with nothing filled in unasked
- *Set*, *Add* and *Stop* are mostly not needed for Supernotify, as using a transport is a field
- The second form covers changes to one transport, for `xmas`, `bedtime_quiet`, `motion` and `raining`

Against:

- An interface between two products, to be kept stable once others use it. Private to Supernotify until proven
- We build these forms ourselves, rather than getting them from Home Assistant

**Schemas**: Supernotify would have three, for sending, changing a notification and changing a transport, made from shared
fields rather than nested, so priority is defined once. Its validation is already put together that way. The form
descriptions and translations are separate files, so a test has to check that they match.

**How an integration provides them**, two ways:

- **A file the scenario helper looks for**, as Home Assistant does for an integration's diagnostics or logbook. Preferred:
  optional, and nothing extra for users to see
- **Extra actions**, such as `supernotify.change_delivery`, only there to describe the fields. The helper as tried would
  show them unaltered, but they'd be in everyone's list of actions, and do nothing useful when called

**Tried** on 2026-12-28, when the forms still named deliveries rather than transports, with both added to the test helper and to a copy of Supernotify, using the first of those
ways. Real notifications were sent, to a script standing in for the chime and a pretend phone:

- The changes behind `xmas`, `bedtime_quiet`, `motion` and `raining` all reached the final call, made only with form
  fields: another tune only if the chime was already chosen, low priority for phones alone, a phone sound, and a rain
  icon. The scenarios were simplified versions, and some of their conditions were templates
- Each form fits on one screen, against several for the general one
- **Saved changes are still unclear.** Home Assistant shows only the values, so adding phones and leaving out the chime
  reads "phones · chime_person". For a delivery it shows only the name. The text isn't ours to choose, unlike first
  thought, so a clear summary needs its own line on the form, or our own form control
- **Each form opens as a dialog over a dialog**
- **Still missing**: "send only by", which the real `raining` needs, and volume, which `motion` needs

### Prompts later

The part that lasts is changing a call safely. Conditions decide when at first, being instant and predictable, and stay
right for lights and anything that can't wait. Over time a prompt is expected to be the usual way to answer "When?", or
"What changes?", with the action's fields as the structure it fills in. It needs a time limit, falls back to the original
call, and can change only the fields the scenario allows.

## Feasibility

Checked 2026-12-28 on Home Assistant 2026.12.3, by reading its code and with a throwaway test. The form was then
tried in a browser, see below.

| Need | Finding |
|---|---|
| Pull in the target action's schema | **Yes, in principle.** Home Assistant's `ActionSelector` is its full action editor, and the core Template helper already uses it in its forms. A change can be entered as the target action with only those fields filled in |
| Fallback if that's awkward | Build the form from the action's field descriptions. Of about 2,590 fields in core, all but 10 gave a usable selector |
| Supernotify's schema | The same way. But 7 of the 28 `supernotify.notify` fields, including `media`, `delivery_control` and `data`, are plain object fields, so are still a YAML box |
| Be a helper | **Yes**: `integration_type: helper`, as for the core Filter helper |
| Caller's templates | **Work**: rendered with the automation's variables before `apply` sees them |
| Trace and history | The caller's context is kept, so changes are still attributed to the automation |

**Known cost:** Home Assistant no longer sees the inner target as used by the automation, so the light's *Related*
list loses it. A second form, with the target on the outer action, avoids this but loses the inner action's editor.
Retry offers both forms, and so could this.

### The form, tried out

A bare helper was built and used in a browser on 2026-12-28, on a throwaway Home Assistant 2026.12.3 with Supernotify.
It works: conditions and actions use Home Assistant's own editors inside the helper, an action shows all its own fields,
each with a tick box, and scenarios can be made, saved and reopened by hand.

- **Layout**: *When?*, then an action list for each kind of change: *Use these values instead*, *Add these to what's
  there*, *Don't do these*. The other layout tried, one list with the kind chosen for each entry, opens a dialog over
  a dialog, and shows saved changes as raw JSON
- **Trap**: `supernotify.notify` fills in *Delivery* by itself, so a scenario meant to change only the priority would
  also fix the deliveries. Needs solving before release
- **Supernotify's form is long**, for changing one field
- **Closed, a change only says "Supernotify: Notify"**, not what it changes
- **Two rows per scenario** in the list of helpers, for the sensor and the switch. Both are needed, as people do
  switch scenarios off, so see whether the switch can be kept out of that list
- **Conditions have to be kept as entered.** Home Assistant's condition selector gives back parsed templates, which can't
  be saved. A small fix, probably the problem noted in RFC0014
- Conditions about the call log a warning each time the sensor checks them, so those scenarios shouldn't have one

Setting `brightness_pct` over the caller's `brightness`, taking "High risk" out of a message, adding to lists, and
stopping a call were all checked through the running Home Assistant.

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

- **Supernotify**: asks once, as each notification arrives, which scenarios apply, passing `occupancy` and the like for
  conditions to use. The answer has what's common to the notification, and what's for each transport, including whether to use
  it. It's optional, so Supernotify still works without this integration. The design is in its [RFC0022](https://github.com/rhizomatics/supernotify/blob/main/docs/developer/rfcs/0022-scenario-helpers.md):
  - **Transports and presets, not deliveries.** Scenarios pick transports, and presets customize them. YAML deliveries stay for
    those who have them, but aren't brought into this
  - **Presets stay in Supernotify**, giving part of the benefit without this integration, and a scenario can use one. Rules
    (RFC0013) are replaced by this integration
  - **Wrapping `supernotify.notify`** isn't recommended, but any action can be wrapped, so a scenario mustn't be applied twice
  - **Wrapping a transport's final call** to another integration is for advanced use, when Supernotify doesn't allow a change
    or does it differently. By then a chime tune is separate calls for each device, and a priority each phone platform's own
    settings
- **AutoNotify and a shared notification engine**, if they happen: both should be able to use this. So the engine takes changes
  as plain data, and a scenario changes "a notification" rather than naming Supernotify
- **[Supernotify Cards](https://github.com/lollox80/supernotify-cards)** (community, by @lollox80): people switch
  scenarios on and off from these, and several cards show or use them. They find scenarios by entity name,
  `switch.supernotify_scenario_*` and `binary_sensor.supernotify_scenario_*`, and ask Supernotify about them with actions
  such as `enquire_active_scenarios`. Scenarios made as helpers would match none of that, so they'd be missing from the
  cards. Agree with @lollox80 how cards should find them, before the first release
- **Auto Arm**: a poor fit. Its rules decide which state to arm to, which is a choice of action and not a change to
  one's data. Its default rules also have to work with nothing else installed. Keep its own rules
- **Camera AutoNotify**: its rules stay where they are, as its
  [RFC0005](https://camera-autonotify.rhizomatics.org.uk/developer/rfcs/rfc0005_rules/) recommends. There's
  no string classifier here. When a camera notifies, by who's home, the alarm or the time, is for this integration, and one
  of the tests of it: people set it from the camera, without being aware of the architecture. Its
  [RFC0019](https://camera-autonotify.rhizomatics.org.uk/developer/rfcs/rfc0019_blueprint_parity/#filters) needs:
  - another integration to be able to make, change and remove a scenario, or open its form already filled in
  - a scenario for one camera, without a template. Supernotify has the camera in the notification's `source`
  - a way to know that a scenario stopped a notification

## Plan

### 1. Check it meets the goal

- [x] @agent Redo the migration estimate for modifiers at the two points above, saying for each scenario whether it
  needs any YAML, and check the second point against Supernotify's code (2026-12-28, see
  [Migration Estimate](#migration-estimate))
- [x] @agent Redo the estimate for transports and presets (2026-12-28: 17 of 26 with presets, the other 9 once chimes are
  notify entities)
- [ ] @human Decide whether enough scenarios move to go ahead

### 2. Prove the form

- [x] @agent Build a bare scenario helper on a dev Home Assistant: name, *When?* and *What changes?* (2026-12-28, see
  [The form, tried out](#the-form-tried-out))
- [ ] @pair Try it in the browser, by making the Christmas and daylight examples without instructions

### 3. Supernotify presets

Now first, as scenarios rely on them in place of deliveries: presets that customize a transport, in Supernotify's
[RFC0014](https://github.com/rhizomatics/supernotify/blob/main/docs/developer/rfcs/0014-presets.md).

One preset can be marked as the default for its transport. Alongside, or after:
**chimes as notify entities**, created in the UI in place of YAML chime aliases. 9 of the 26 scenarios need them, so YAML
scenarios can't be retired without. Drafted as Supernotify's RFC0023, in
[supernotify#464](https://github.com/rhizomatics/supernotify/pull/464).

### 4. First release, with Supernotify

- The helper, with its sensor and switch. The sensor is useful alone, and doesn't need step 3, so could go first
- *Set*, *Add* and *Stop*, with `apply` and `evaluate`
- Supernotify using scenarios as each notification arrives, for the notification and its transports together
- Showing which scenarios applied to a call, and what they changed
- Supernotify's `enquire` actions covering the new scenarios, and Supernotify Cards able to show and switch them

Judged on how many Supernotify scenarios it replaces, whether someone who doesn't write YAML can make one, and whether Camera
AutoNotify users can say what a camera does by occupancy, alarm state, time and so on, without being aware of the underlying
architecture.

### Later

- Find and replace within a value, changing a field only if the caller left it out, and removing one
- Copying existing YAML scenarios over. Needed before they can be removed
- Changing a Supernotify transport's final call, for advanced use, with an FAQ entry
- Wrapping and unwrapping existing automations. Start with a preview to copy, since changing people's automations needs
  care and a way back
- Nice to have: retry a failed call with exponential backoff, as an option on `apply`. Only for actions safe to
  repeat, so not `toggle` or a relative change, and off by default, since repeating a notification could send it twice.
  First check whether putting `scenarios.apply` inside Retry's `retry.actions` is good enough: it should retry on
  errors, but Retry wouldn't see the inner target, so not its checks for unavailable entities or expected state
- Backtesting: replay past calls and show what a scenario would have changed
- Prompts, through AI tasks (see [Prompts later](#prompts-later)). First of these to do, once the first
  release is in use

## Decisions

- 2026-12-28 Changing an action's data is the core of the design, not one option among several
- 2026-12-28 No PyPI library: other integrations use it by calling an action
- 2026-12-28 Rules are secondary to changing the call: conditions first, with prompts expected to become the norm
- 2026-12-28 The primary goal is de-YAMLifying Supernotify. The design stays generic, but Supernotify comes first
- 2026-12-28 Turning many conditions into one sensor is a goal too, but dropped if Home Assistant core adds it
- 2026-12-28 "Rules" won't be in the name
- 2026-12-28 Supernotify's YAML scenarios will be deprecated in favour of this
- 2026-12-28 One helper per scenario: a named situation and everything that changes in it. Designed from what people want
  to achieve, as simply as possible, rather than from the mechanics
- 2026-12-28 Every scenario has a switch, since people using Supernotify Cards rely on it
- 2026-12-28 Supernotify's presets stay separate, and scenarios can use them. Its rules are replaced by this integration
- 2026-12-28 A scenario can decide that the action isn't called at all
- 2026-12-28 Keep possible a shared notification engine library, and a simpler, separately branded alternative to Supernotify
- 2026-12-28 For Supernotify, a change is to the notification or to a transport, with on or off as a setting of the transport.
  YAML deliveries aren't brought into this: presets customize transports instead
- 2026-12-28 Chimes are to be notify entities, picked by scenarios as something to send to, so one can be changed and not the
  others. A dependency of retiring YAML scenarios
- 2026-12-29 For Supernotify, a transport can be used more than once in a notification, and a ranking scheme decides between
  scenarios and the call, transports on or off included. Details in its RFC0022, [supernotify#466](https://github.com/rhizomatics/supernotify/pull/466)
- 2027-01-02 One test of this is that Camera AutoNotify users can define what a camera does for occupancy, alarm state, time
  and so on, without being aware of the underlying architecture. Recorded in its RFC0019,
  [camera_autonotify#126](https://github.com/rhizomatics/camera_autonotify/pull/126)

### Open

- **Forms from the integration**: whether to do this, see
  [the option](#option-forms-from-the-integration). Tried, and recommended for Supernotify
- **Which lights?** A scenario that changes `light.turn_on` changes it for every light called through `apply`. People will
  want "only the hall". The action editor already has a place to pick a target, so picking one there could limit the
  change to it. A call to several lights, only some of them picked, would then need splitting
- **String classifier**: confirm it's out of scope, as this now assumes. Camera AutoNotify has one
- **Branding**: the product's name and style, apart from *scenario* as the word for each helper. The examples use
  `scenarios` as the domain for now. Candidates: ReAction (an action, redone differently; easy to style, but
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
- 2026-12-28 Step 1 estimate done: 22 of 26 scenarios with a form only, the other 4 needing step 4. Modifying
  Supernotify's final delivery calls ruled out. Waiting on the decision to go ahead
- 2026-12-28 Reworked around scenarios, from what people want to do. Conditions are checked against the original call and
  clashes settled by simple rules, so order rarely matters
- 2026-12-28 Bare helper built and tried in a browser: the form works. Waiting on the maintainer trying it
- 2026-12-28 Supernotify's short forms tried in the same helper: the four changes that needed step 4 work without YAML
- 2026-12-28 Supernotify's side proposed as its RFC0022, in [supernotify#460](https://github.com/rhizomatics/supernotify/pull/460). It overlaps RFC0013 (rules)
  and RFC0014 (presets), and goes against the principle that scenarios stay in YAML, so needs the maintainer's decision
- 2026-12-28 Maintainer decided that presets stay and rules go, in [supernotify#461](https://github.com/rhizomatics/supernotify/pull/461). `apply` around an integration that
  asks for itself, as Supernotify will, must not apply a scenario twice
- 2026-12-28 Moved from deliveries to transports and presets, in [supernotify#462](https://github.com/rhizomatics/supernotify/pull/462). Presets become the first step, and the
  migration estimate has to be redone
- 2026-12-28 Chimes as notify entities, default presets and limits on combining added, in [supernotify#463](https://github.com/rhizomatics/supernotify/pull/463).
  Estimate redone
- 2027-01-02 Camera AutoNotify's filters, for people moving from the Frigate blueprint, wait for this. What they need is under
  [Effect on our products](#effect-on-our-products)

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

### Migration Estimate

Redone 2026-12-28 for transports, presets and chimes, from the 26 scenarios above, on paper. The first estimate, based on
naming deliveries, is in this file's git history.

| Needs | Scenarios | Count | Running total |
|---|---|---|---|
| **Only the sensor** | `halloween`, `birthdays`, `bedtime` | 3 | 3 (12%) |
| **Changes to the notification, and transports on or off** | `lone_night`, `lone_day`, `normal_day`, `normal_night`, `high_risk`, `medium_risk`, `low_risk`, `minutiae_occupied_day`, `minutiae_other`, `silence_frigate`, `noisy` | 11 | 14 (54%) |
| **A preset as well**, for phones | `bedtime_quiet`, `motion`, `raining` | 3 | 17 (65%) |
| **Chimes as notify entities** | `xmas`, `high_alert`, `red_alert`, `person_detected_disarmed`, `person_detected_armed`, `sheep_detected`, `known_vehicle`, `unknown_vehicle`, `doorbell` | 9 | 26 (100%) |

None needs a YAML box, though many conditions are still templates. So about two thirds can move with presets alone, and the
rest wait for chimes.

To check:

- **Alexa announces and speaks** through one transport. These scenarios nearly always want announcements, so that has to be
  its default preset
- **`alexa_backup_announce`**, in `unknown_vehicle` and `doorbell`, is redundant now, so is dropped
- **`red_alert`'s sirens** would be chimes too, and `unknown_vehicle` is checked by name in its conditions, so the names of
  scenarios applied have to be available
- **`raining`** loses its own notify entity

What would behave differently:

- **Risk levels** change the notification's priority, not each delivery's, so it counts when choosing transports. Other
  scenarios' conditions still see the original
