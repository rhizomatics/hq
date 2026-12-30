---
title: code-server
summary: VS Code in a browser, for editing and reading code on a development host by hand
status: active
requires: dev-host
checked: 2026-12-30, moved from a procedure written from a working install; commands compared with code-server's docs, not run again
---

# code-server

[code-server](https://github.com/coder/code-server) runs VS Code on a [development host](../dev-host/README.md) and shows it
in a browser.

**Choose it when** a person wants an editor: reading a diff in context, editing by hand, debugging, a terminal beside
the code. **Choose [OpenChamber](../openchamber/README.md) instead** for running and following agents, above all from a
phone. The two work side by side, each with its own checkouts.

- **Needs:** a development host, and HTTPS for a real host name (without it, some panels are blank).
- **Agents:** Claude Code reads HQ's `.claude/` as it is, so personas and `/<skill-name>` need no set-up.
- **Data:** `~/.config/code-server/config.yaml` (with the password), and `~/.local/share/code-server` (settings and
  extensions).
- **Next:** [setup](setup.md), [usage](usage.md), [remove](remove.md)
