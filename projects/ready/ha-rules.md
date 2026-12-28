---
summary: A headless rules engine paired with a config UI for Home Assistant
productline: homeassistant
lead: architect
---

# Home Assistant Rules

## Goals

- Enable Supernotify to be YAML-free with full functionality by using rules in place of existing YAML scenarios, and remove need to add more complexity with [RFC0013](https://supernotify.rhizomatics.org.uk/latest/developer/design/rfcs/0013-rules/) implemented inside Supernotify
- Enable AutoArm to be YAML-free entirely by replacing existing YAML defined rules engine
- Remove the need to add rules inside Camera Autonotify [RFC0005](https://camera-autonotify.rhizomatics.org.uk/developer/rfcs/rfc0005_rules/)
- Become a generally useful way of making Home Assistant more convenient, with possibility of contributing as Core functionality
  - Automations could rely on a single `binary_sensor.my_decision` test rather than lots of repeated logic
  - Easy to switch out to AI tasks and back, and use full LLM or `jev` type structured decision model
- Support backtesting and other improved rules management / reporting

## Model

An *Engine* evaluates *Rules* in a *Context* resulting in a *Decision* and possibly *Outcomes*.

- *Rules* could be Home Assistant *Conditions*, AI prompts or extensible
- *Context* is by default the Home Assistant set of entities and devices, with optional custom context
- *Decision* could be a binary yes/no, a choice like a priority or block of config
- *Outcome* could be by proxy, e.g. rules engine calls an action on behalf of caller and supplies rule generated/modified action data

### Rule Types

!!! note
    Much of the thinking for this already done in [RFC0013](https://supernotify.rhizomatics.org.uk/latest/developer/design/rfcs/0013-rules/) 

These types are independent of the delegated/undelegated split in RFC0013, although its more likely that heavier execution like script or AI would be less likely to be exposed as a `binary_sensor`.

#### Stand Alone

Rules that require no context, and can be evaluated either by an optimized event driven decision, e.g. where dependent on entities that can be subscribed to, or by a configurable polling interval. 

##### Options
- Expose as a **Binary Sensor Decision Entity**. This directly replaces the `binary_sensor` functionality of Supernotify scenarios.
- Create a `switch` entity to allow it to be overridden
- Actions Filter
  - Genercize what Supernotify scenarios do by specifying any target action and applying one or more layered rule sets to augment, prune or change the action `data`
  - Either returns the `data` for calling, or makes the call itself
    - Making the call keeps the rules on the state context trace

#### Contextual

These require context to be provided, e.g. by another integration. For Supernotify this would be the `condition_variables`

##### Options
- For Supernotify pass in the entire notification / envelope
- Reuse name 'scenarios' from Supernotify for the whole product and the rule/outcome combo
  - not being bound to the exact implementation
- `apply_scenarios` use in notifications could be replaced by labels, maybe using the include/exclude logic

## Architecture

Integrations using it shouldn't require users to install another integration for basic functionality.

For example, AutoArm could build its default rules at install time, execute them, and never need anything more done unless users wanted to tweak the rules.

### Options

- Headless Python library that can be imported by any integration, combined with a convention where domain rule sets live on config directory
  - Breaks the usual 'integrations communicate via action calls' model
    - Not if rules engine is a genuinely headless, stateless component, and a rules integration is solely for management
- Python module that contributes ConfigFlow modules, so each integration is stand alone
  - Users benefit from consistent UI across rule management, but don't have a single place to manage rules, and rules not available outside of those integrations
- Dependent Python library that contributes 'Helpers' such that there is no stand-alone integration for rules
  - Solve problem of multiple integrations importing these
  - Helpers are a little hard to find in HA
- Not Acceptable
  - Ask everyone to install both integrations to make anything work
- Acceptable
  - Basic functionality with either no rules, or a default rule set (e.g. AutoArm) doesn't require an integration
  - Custom rules require used to add integration, once for however many apps needed
- Conditional Selectors from Supernotify [RFC0007](https://supernotify.rhizomatics.org.uk/latest/developer/design/rfcs/0007-selectors/#summary) brought into it
- Ephemeral states
  - For example, if a PIR fires, decisions change for notifications for next x minutes, for elevated awareness

### Other Issues

- Might be tricky separating rules from domain when it comes to things like back testing or simplified rules management
  - Replay these rules over today's notifications and tell what difference it would make
  - Simulate a notification and get response
  - Find gaps, which notifications wouldn't get covered by rules, e.g. by priority, occupation etc (and avoid combinatorial explosion)
  - Simplifications like [Quick Selectors](https://supernotify.rhizomatics.org.uk/latest/developer/design/rfcs/0007-selectors/)
  - Easier ways of managing multiple rules, like the [Unifi Firewall Zones Matrix](https://help.ui.com/hc/en-us/articles/115003173168-Zone-Based-Firewalls-in-UniFi) which could show a table of priority vs alarm state and if message gets sent, either as editor or as a quick check
- Rules are ambiguous entities
  - Rules contain rules (or rules may have no rules, only prompts)
  - Rules may result in a binary or enum value, or an action blob, or even a proxy outcome
  - 'Scenario' term avoided this ambiguity in Supernotify
  - Is 'decision' as defined above really 'outcome'

### Outcomes

For Supernotify, the `data` part of the scenario is needed, not a yes/no or priority selection decision. This also has to be created and edited by user. It is effectively like a *pre-set* from [RFC0014](https://supernotify.rhizomatics.org.uk/latest/developer/design/rfcs/0014-presets/). These could be built in the UI by reusing the schema from the original integration, either using selecting an integration or its pre-set by the context, e.g. a link from Supernotify.

One thing scenario doesn't handle well is modifying an existing action data section - it can only supply or overlay, and the most complicated things (like wildcards, or a blank `enabled:` line are a consequence of this). One simple example is an Xmas override, where the simplest solution would be a match/replace for chime sound, rather than being aware of how other scenarios/deliveries are structured. The other example is Alexa Whispering recipe, which is able to work around that with use of templates and `notification.message` and title variables.

#### Outcome options:

- Provide a `data` block back to its caller as an action response
  - In the Supernotify case, the data might end up being supplied to multiple services, or be only a fragment to be overlaid with other data, so this approach required.
- Make an action call itself with the block
  - More in line with efficient async handling.
- `data` blocks or fragments are never inside the rules domain, and remain in their host integrations, e.g. as 'pre-sets' in Supernotify.
- Decisions return some more complex object, which might be composed of multiple things to be done
  - For supernotify, this could be data section overlay, find/replace rules for data, force enabling or disabling some deliveries, conditional data section overlay (apply this change to email, but only if already selected), data section overlay with metadata (such as only if enabled, force enabled etc)
    - These might be tricky to be cross-domain, albeit every Home Assistant automation boils down to manipulating a `data` section

### Migration 

Possible to migrate at least some scenarios.

### YAML

Supernotify decided to keep YAML for scenarios for same model as Automations, based on the ease of managing multiple ones in a text editor via a UI for technical users. Being able to round-trip could be a useful feature.

## Phasing

### MVP

- Headless
- YAML only for rules (temporarily overriding the no-new-YAML policy since end state will be YAML-UI roundtrip)
- Test against home Supernotify config, aim to replace at least 80% of scenarios
- Verify able to replace autoarm's rules engine
- Contextual decisions needed (superset of stand-alone ones so not a scope constriction)
- Undelegated only
- HA Condition rules only
- Supernotify only
- Outcomes in scope, not deferred to Workable UI: a decision alone doesn't reduce complexity if it can't also carry the literal `data` most scenarios actually need — see Migration Estimate below
- **Blocker:** a workable outcome design — at minimum, literal `data` overlay plus a default-decision / explicit-per-channel-override shape that covers the "disable everything else" scenarios without full wildcard matching — has to exist before MVP build starts, albeit may be refined or replaced during build-out

### Workable UI

- ConfigFlow support to create and edit rules and outcomes/presets
- Roundtrip UI, as previously proposed for Supernotify

### Second Integration

- Add Camera AutoNotify classifications based for Frigate GenAI reviews case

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
