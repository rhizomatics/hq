# Home Assistant Rules

## Summary

A headless rules engine paired with a config UI for Home Assistant.

## Goals

- Enable Supernotify to be YAML-free with full functionality by using rules in place of existing YAML scenarios, and remove need to add more complexity with [RFC0013](https://supernotify.rhizomatics.org.uk/latest/developer/design/rfcs/0013-rules/) implemented inside Supernotify
- Enable AutoArm to be YAML-free entirely by replacing existing YAML defined rules engine
- Remove the need to add rules inside Camera Autonotify [RFC0005](https://camera-autonotify.rhizomatics.org.uk/developer/rfcs/rfc0005_rules/)
- Become a generally useful way of making Home Assistant more convenient, with possibility of contributing as Core functionality
  - Automations could rely on a single `binary_sensor.my_decision` test rather than lots of repeated logic
  - Easy to switch out to AI tasks and back, and use full LLM or `jev` type structured decision model
- Support backtesting and other improved rules management / reporting

## Model

An *Engine* evaluates *Rules* in a *Context* resulting in a *Decision* and possibly *Executions*.

- *Rules* could be Home Assistant *Conditions*, AI prompts or extensible
- *Context* is by default the Home Assistant set of entities and devices, with optional custom context
- *Decision* could be a binary yes/no, a choice like a priority or block of config
- *Execution* could be by proxy, e.g. rules engine calls an action on behalf of caller and supplies rule generated/modified action data

### Rule Types

!!! note
    Much of the thinking for this already done in [RFC0013](https://supernotify.rhizomatics.org.uk/latest/developer/design/rfcs/0013-rules/) 

#### Stand Alone

Rules that require no context, and can be evaluated either by an optimized event driven decision, e.g. where dependent on entities that can be subscribed to, or by a configurable polling interval. 

##### Options
- Expose as a **Binary Sensor Decision Entity**. This directly replaces the `binary_sensor` functionality of Supernotify scenarios.
- Create a `switch` entity to allow it to be overridden

#### Contextual

These require context to be provided, e.g. by another integration. For Supernotify this would be the `condition_variables`

##### Options
- For Supernotify pass in the entire notification / envelope

## Architecture

Integrations using it shouldn't require users to install another integration for basic functionality.

For example, AutoArm could build its defaults rules at install time, execute them, and never need anything more done unless users wanted to tweak the rules.

### Options

- Headless Python library that can be imported by any integration, combined with a convention where domain rule sets live on config directory
  - Breaks the usual integrations communicate via action calls model
    - Not if rules engine is a genuinely headless, stateless component, and a rules integration is solely for management
- Python module that contributes ConfigFlow modules, so each integration is stand alone
  - Users benefit from consistent UI across rule management, but don't have a single place to manage rules, and rules not available outside of those integations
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
  - Rules may result in a binary or enum value, or an action blob, or even a proxy execution
  - 'Scenario' term avoided this ambiguity in Supernotify
  - Is 'decision' as defined above really 'outcome'

### Executions

For Supernotify, the `data` part of the scenario is needed, not a yes/no or priority selection decision. This also has to be created and edited by user. It is effectively like a *pre-set* from [RFC0014](https://supernotify.rhizomatics.org.uk/latest/developer/design/rfcs/0014-presets/). These could be built in the UI by re-using the schema from the original integration, either using selecting an integration or its pre-set by the context, e.g. a link from Supernotify.

One thing scenario doesn't handle well is modifying an existing action data section - it can only supply or overlay, and the most complicated things (like wildcards, or a blank `enabled:` line are a consequence of this). One simple example is an Xmas override, where the simplest solution would be a match/replace for chime sound, rather than being aware of how other scenarios/deliveries are structured. The other example is Alexa Whispering recipe, which is able to work around that with use of templates and `notification.message` and title variables.

An engine could provide a `data` block back to its caller as an action response, or it could make an action call itself with the block - this approach is more in line with efficient async handling. In the Supernotify case, the data might end up being supplied to multiple services, or be only a fragment to be overlaid with other data, so the data block response required.

Alternatively, `data` blocks or fragments are never inside the rules domain, and remain in their host integrations, e.g. as 'pre-sets' in Supernotify.

### Migration 

Possible to migrate at least some scenarios.

### YAML

Supernotify decided to keep YAML for scenarios for same model as Automations, based on the ease of managing multiple ones in a text editor via a UI for technical users. Being able to round-trip could be a useful feature.

## Phasing

### MVP

- Headless
- YAML only for rules (temporarily overriding the no-new-YAML policy since end state will be YAML-UI roundtrip)
- Test against home Supernotify config, aim to replace at least 80% of scenarios
- Verify able to replace autoarm's rules engine
- Contextual decisions only
- HA Condition rules only

### Workable UI

- ConfigFlow support to create and edit rules and outcomes/presets