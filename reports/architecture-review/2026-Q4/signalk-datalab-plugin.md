# signalk-datalab-plugin, architecture review 2026-Q4

Reviewed at `main` 77b4a93 (1 Nov), v0.5.3, against the SignalK window v2.26.0 to v2.35.1. First
review, so there's no previous file.

**Headline:** the plugin is small (90 lines) and conformant. One open question: the Webapps menu
link may run without cross-origin isolation, which the code says makes notebooks slow or hang.
Only a check on a running server can settle it:
[hq#75](https://github.com/rhizomatics/hq-private/issues/75).

## Platform conformance

| Finding | Tag | Where | Action |
|---|---|---|---|
| COOP/COEP headers are set only on the plugin router (`/plugins/<id>/...`, admin-only since v2.31). The README sends users through Webapps (`/@rhizomatics/signalk-datalab-plugin/`), which the server serves from `public/`, probably without those headers. **Unverified:** server source wasn't readable here | check | src/index.ts:39-43, :61; README.md:19 | hq#75 |
| Runtime dependency `express: ">=4"` has no upper bound | improvement (S) | package.json:57 | hq#75, agent item |
| CI `enable-armv7: false`: App Store indicators don't cover armv7 (Cerbo GX), although the runtime is pure JS | improvement | .github/workflows/signalk-ci.yml:14 | low priority, in hq#75 |
| `engines.signalk-server >=2.25.0`; window floor v2.26.0 | per hq#53 | package.json | decision pending |
| Screenshots 2078x1558 and 1448x764; App Store guidance is 1280x800. Both are under 500 KB | cosmetic | assets/screenshots/ | next touch |

Checked and fine:
- Lifecycle: no subscriptions, timers or sockets, and `start`/`stop` only set status. No deltas
  emitted, so paths, units and meta don't apply.
- The notebooks only call the v2 History API (`/signalk/v2/api/history/{values,paths,_providers}`)
  from the browser with the login cookie (packages/ibis-signalk/src/ibis_signalk/_http.py:29-45),
  so read-only users are served by the server's own permissions.
- App Store: `signalk-node-server-plugin` and `signalk-webapp`, plus the new `signalk-category-database`
  keyword. Also `displayName`, SVG `appIcon`, `screenshots`, `author`, `CHANGELOG.md` and the
  reusable plugin-ci. `prepack` runs the build, which covers `npm publish`.
- Native deps: `@resvg/resvg-js` is dev-only, so the runtime is `express` and `compression` (pure JS).
- Security: static files served with `express.static`, which blocks path traversal. No config, no
  secrets, no input-taking routes.

Tests weren't run here, because npm was unreachable in earlier runs. SignalK Plugin CI (lint,
format, coverage, the Node matrix) is green on 77b4a93.
