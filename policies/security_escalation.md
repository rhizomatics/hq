---
group: general
summary: Which security alerts reach the maintainer, and which are the platform's to fix.
---

# Security escalation

Scope: every product in `products.toml`, and the platforms, tools and runtimes it depends on. Checked daily by `/security-escalation`, which says where the alerts come from; the providers are under `[capabilities.security]` in `hq.toml`.

Escalate only what needs a human soon. Several reports of one finding are merged before the rules apply.

## Escalate if any of

1. Any open secret-scanning alert.
2. Any privately reported advisory in `triage` (a researcher is waiting on us).
3. Critical/high code-scanning alert, from any tool (after merging). zizmor's `high` counts as high.
4. Critical/high Dependabot alert, **unless** it is purely transitive from the upstream platform:
   the repo's product has the platform `homeassistant` or `signalk` in `products.toml` (usually from its line), the relationship is
   `transitive` (or `unknown` and the package is not declared in our own manifest), and it arrives
   via `homeassistant` / `signalk-server` / their test harnesses. Those are the platform's to fix
   and we can't pin around them sensibly. Count them in the summary but don't escalate.
   Exception: `uv`. Home Assistant pins it exactly, and under `uv run` the venv's copy shadows
   the mise-managed one, so the old version actually runs in our dev and CI. Treat it as rule 6.
5. A medium alert in a direct runtime dependency with a known exploit (`kev_added` set, or the
   advisory says "actively exploited") — use judgement.
6. A new critical/high uv advisory, or a medium one that applies to how we use uv. CI runs
   `astral-sh/setup-uv` without a version, so it picks up the fix by itself. What stays exposed:
   - repos on the `homeassistant` platform: the lock carries Home Assistant's exact uv pin into the
     venv. Each has `override-dependencies = ["uv>=X"]` in `[tool.uv]`; when a fix lands, raise X
     and relock (`uv lock --upgrade-package uv`) as a PR per repo. Check the locked `uv` version.
   - Published images, which copy `ghcr.io/astral-sh/uv:latest` at build time (products with a `ghcr` artefact in
     `products.toml`; compare the latest release date with the fix date).
   - Development laptops and servers, where uv and/or mise installed
     -  (`mise upgrade uv`, not `uv self update`).
   Escalate under the area of the repos or images it affects, or `org` if none do.
7. A released Node.js fix rated critical/high on a supported line. CI names Node by major version only
   (the minimum and the current LTS, `policies/signalk_versions.md`), so it picks up the patch by itself. What stays exposed:
   - SignalK users: plugins run on the user's signalk-server and its Node, which we can't patch.
     Escalate under `signalk` only when the flaw is in something our plugins use (http/TLS,
     `fetch`/undici, child processes, file system), so the maintainer can decide whether to tell
     users or raise `engines.node`. If the floor in `policies/signalk_versions.md` now permits a
     Node line that won't get the fix, say so.
   - Any PCs or servers where Node is installed with mise (`mise upgrade node`).
     Escalate under `org`.
8. A new platform advisory that has `kev_added` set, or is critical/high and affects a release our
   users can still be running. Severity labels overstate some of these, so read the description
   and leave out one that needs an already trusted user and has low `epss` (count it in the summary
   instead). Rule 4 still covers the same packages as Dependabot alerts. Escalate under the
   `security_watch` area, saying:
   - The affected range and first fixed release, and whether the floor in
     `policies/signalk_versions.md` or a repo's own supported range still permits vulnerable
     versions.
   - What the human must decide: upgrade the maintainer's own servers, tell users (a draft in the
     report), raise a floor (a PR per repo).

## OpenSSF Scorecard

Never escalate a score on its own. Escalate only a check that fell to 0 or dropped 3+
points since the last version of the report and bears on a real exposure
(Dangerous-Workflow, Token-Permissions, Pinned-Dependencies, Vulnerabilities, Binary-Artifacts). Other
low checks go to the alignment review, not here; the checks `policies/project_standards.md` lists as accepted
are never raised. Scores stay internal: never put them in public reports.

## Findings ignored with a reason

zizmor findings ignored in the workflow itself (`# zizmor: ignore[...]` with a reason) aren't alerts. Don't
second-guess the reason in a daily run. The alignment review looks at them.

## Order

`kev_added` set (the date it entered CISA's Known Exploited Vulnerabilities catalog), then severity, then `epss`, then
direct runtime over transitive or development, then the number of repos affected. Escalations are listed in that order.

## Repeats

The same alert isn't escalated twice unless it is older than 7 days and still open (then re-escalate as "still open").
