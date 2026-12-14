---
title: Move Rhizomatics infrastructure to its own AWS account
summary: Move Rhizomatics infrastructure to its own AWS account
status: draft
lead: infra-lead
labels: infra, cloud, aws
owner: jeyrb
started: 2026-10-14
---

## Goal

Everything Rhizomatics runs on AWS lives in the dedicated Rhizomatics AWS account, with nothing
left in the personal account, no long-lived access keys, and the setup described as code in this
repo so it can be rebuilt and reviewed.

## Context

- New Rhizomatics AWS account: created, nothing else done.
- Personal account is the current home; what Rhizomatics uses there is not yet inventoried.
- Likely candidates to check (unconfirmed): Route53 zones/records for project docs domains
  (several repos have a `CNAME`, so docs are probably on GitHub Pages with DNS in Route53),
  S3 buckets, CloudFront, SES/SNS, IAM users or keys used by GitHub Actions, budgets/billing alerts.

## Plan

### Phase 0: access
- [ ] @human Enable IAM Identity Center (or root MFA + an admin role) in the Rhizomatics account; decide whether it joins an AWS Organization with the personal account (makes billing and cross-account moves easier)
- [ ] @human Set up a local `rhizomatics` CLI profile via `aws configure sso`; refresh personal-account login
- [ ] @human Grant agents a **read-only** profile on both accounts for inventory (e.g. `ReadOnlyAccess` + `aws configure sso` session)

### Phase 1: inventory (personal account)
- [ ] @agent List all resources across regions (Resource Explorer / `aws resourcegroupstaggingapi`, plus Route53, IAM, S3, CloudFront, ACM, SES, Lambda, budgets) into `hq-private/projects/aws-migration/inventory.md` (private: resource names and account details)
- [ ] @pair Classify each resource: Rhizomatics / personal / unknown
- [ ] @agent Find every consumer of those resources: grep Rhizomatics repos' workflows and secrets names (`gh secret list`), DNS records pointed at by docs CNAMEs, IAM keys' last-used dates

### Phase 2: design target
- [ ] @pair Decide IaC tool (OpenTofu/Terraform vs CDK vs plain CLI scripts) and state storage
- [ ] @pair GitHub Actions → AWS via OIDC roles scoped per repo, replacing any access keys
- [ ] @pair Budgets and billing alerts in the new account

### Phase 3: migrate (per resource, lowest risk first)
- [ ] @pair Route53: recreate zones in new account, lower TTLs, switch registrar NS, verify, then delete old zones
- [ ] @pair S3 / others: copy, cut over consumers, verify, then retire
- [ ] @pair Rotate and delete any old IAM users/keys

### Phase 4: close out
- [ ] @agent Confirm nothing Rhizomatics-tagged or referenced remains in the personal account
- [ ] @human Final review; set `status: done`

## Decisions

- 2026-11-09 jeyrb (hq-private#33): Phase 1 inventory is run locally by the maintainer with an agent, not by a cloud routine.

## Log

- 2026-10-14 — Project created. Rhizomatics AWS account exists; inventory blocked on Phase 0 credentials.
- 2026-10-23 — project-review: hq-private#20 (Phase 0 access) was closed by jeyrb on 2026-10-16 with no comment. Phase 0 boxes left unticked until confirmed; no AWS CLI or profile in the cloud routine environment, so Phase 1 inventory is `@pair` for now. See hq-private#33.
- 2026-10-30 — project-review: no reply on hq-private#33 after a week; Phase 0 still unticked, no movement since 10-16. Still the only blocker for Phase 1 and for dev-env.
- 2026-11-06 — project-review: no reply on hq-private#33 (3 weeks since Phase 0 issue closed); still stalled, Phase 0 unticked.
- 2026-11-13 — project-review: jeyrb answered hq-private#33 on 11-09: inventory runs option (a), locally by the maintainer with an agent (recorded as a Decision). Phase 0 boxes still unticked: the reply did not say whether access is set up. Next is a local `@pair` session for Phase 1.
- 2026-11-15 — project-review: no reply on the Phase 0 question in hq-private#33 (asked 11-13). No movement since 11-09.
- 2026-11-20 — project-review: no reply on the Phase 0 question in hq-private#33 (asked 11-13). No movement since 11-09; Phase 1 inventory still waits for a local `@pair` session.
- 2026-11-27 — project-review: no reply on the Phase 0 question in hq-private#33 (asked 11-13); nothing since 11-09. Stalled 18 days, 6 weeks since start. Proposed in #33: move to `blocked/` (`blocked_by: hq-private#33`) until a local `@pair` session is booked.
- 2026-11-30 — project-review: no reply in hq-private#33 to the 11-27 proposal to move this to `blocked/`; nothing since 11-09 (21 days). Not re-pinged.
- 2026-12-08 — project-review: no reply in hq-private#33 (asked 11-13, proposal 11-27); nothing since 11-09 (29 days). Not re-pinged; handed to pm for the December refinement.
- 2026-12-14 — project-review: no reply in hq-private#33 (asked 11-13, proposal 11-27); nothing since 11-09 (35 days). Not re-pinged; with pm for the December refinement.
