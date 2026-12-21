---
updated: 2026-12-17
---
# Dependabot sweep 2026-12-17
Merged 0 · closed 0 · waiting 5 · [hq-private#221](https://github.com/rhizomatics/hq-private/issues/221)

| PR | Deps | Action | Why |
|---|---|---|---|
| signalk-bluetti-plugin#57, signalk-delta-squelch-plugin#45 | oxfmt 0.80 to 0.82 (0.x minor), oxlint, oxlint-tsgolint | Left open, hq issue | 0.x minor counts as major; oxfmt 0.81 has breaking changes (angular, TOML formatter) |
| signalk-einklabel-plugin#77, signalk-einklabel-genai-plugin#48 | oxfmt 0.x minor plus Other and inherited deps | Left open, in same hq issue | Mixed PR |

Left open as Other: camera_autonotify#80 (types-pyyaml). Yesterday's policy gap on `plugin-ci.yml` is closed: policy now lists it as trusted, and no such PRs are open.
