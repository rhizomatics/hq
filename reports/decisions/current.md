---
updated: 2026-12-22
---
# Decision check 2026-12-22
One new: hq-private#233 (BRANCHES_TOKEN set, but the "Delete merged branches" run on 2026-12-21 failed in its delete step). Agents can't read secrets or that step's log through the proxy, so a follow-up asked for the first error line and listed likely causes (secret name, secret type, PAT owner/scope). Left open.

Handoffs: none name project-assistant. `mise` isn't installed in the cloud run, so the 2-day sweep couldn't run `mise run handoffs`; the open handoffs from 12-21 (#198, #212) were not re-swept today (nothing new from them).
