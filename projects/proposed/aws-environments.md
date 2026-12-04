---
title: AWS Environments
summary: Development and test environments in the AWS accounts, with AWS Secrets Manager behind the same fnox profile names
lead: infra-lead
owner: jeyrb
programme: env-separation
labels: security, infra
---

# AWS Environments

The parts of [environment separation](../blocked/env-separation.md) that run in AWS, with
[AWS Vaults](https://github.com/rhizomatics/hq/blob/beb601e/projects/proposed/aws-vaults.md) folded in
(2026-12-04, [hq-private#176](https://github.com/rhizomatics/hq-private/issues/176)): development and test
environments kept off the maintainer's laptop and home network, and their secrets in AWS Secrets Manager.

## Depends on

[AWS Account Segregation](../active/aws-migration.md): the accounts come from its Phase 0
([hq-private#33](https://github.com/rhizomatics/hq-private/issues/33)).

## Scope

- On-demand ephemeral sandboxes
- Pre-defined clean environments, for integration testing HA/SignalK plugins or UI review
- UAT type clones of production environments with external secrets redacted
- AWS Secrets Manager as a fnox provider (`aws-sm`) behind the same profile names, so agents ask for secrets the same
  way ([Environment Vaults](../done/vaults.md))
- Cloud routines' secrets, which [Environment Vaults](../done/vaults.md) left out until Secrets Manager

## Plan

- [ ] @pair Decide which of the environments above run in AWS, in which account, and what each costs
- [ ] @pair Add an `aws-sm` provider behind the same profile names once the dev environments exist; replaces
  [agent diagnostics](../done/agent-diagnostics.md)' Secrets Manager task (from AWS Vaults)

## Log

- 2026-12-04: made from AWS Vaults and the AWS parts of environment separation, as the maintainer asked in
  [hq-private#176](https://github.com/rhizomatics/hq-private/issues/176).
