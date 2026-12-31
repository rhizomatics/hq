---
title: One place for ha-repl skill instructions
summary: Component repos link to the ha-repl docs for installing its agent skill, rather than each repeating part of them
productline: homeassistant
started: 2026-12-31
---

# One place for ha-repl skill instructions

Four components' `docs/developer/ha_repl.md` say how to install the `ha-repl` agent skill, in a "With Claude Code" section that covers
Claude Code only. The skill can now be had in OpenChamber, OpenCode, pi and others too, and Home Assistant REPL's
[Agent Skill](https://homeassistant-repl.rhizomatics.org.uk/usage/modes/exec_mode/#agent-skill) section covers them all.

Replace each section with a sentence and a link there, so there's one place to keep current. The rest of each page is about its own
component, and stays. Nothing in them is wrong, so it goes in with the repo's next change, not in a pull request of its own.

## Plan

- [ ] @human Merge homeassistant-repl#143, which adds OpenChamber and OpenCode's web address to the section linked to
- [ ] @agent supernotify
- [ ] @agent autoarm
- [ ] @agent appliance_autonotify
- [ ] @agent camera_autonotify

Then move this to `done/`.

## Log

- 2026-12-31: found while updating the ha-repl docs for agent-plugins#15; the maintainer asked for it to be listed here.
