---
summary: Reduce unnecessary variation across the stack
---

# Project Alignment

Reduce unnecessary variation across the stack, and adopt successful packages, techniques etc across the products.

This is always within the limitations of the underlying platform, and its imports, so 2nd best may be preferred if it minimizes the stack.

## Examples

- Config standardization on Pydantic and phase out Omegaconf
- Possibly niquests for http, phasing out requests and httpx
   - Probably not on Home Assistant custom components
- Github Actions
  - Shared suite of admin workflows and configs
  - Common names for workflows (`ci`) and internal config
- See also
  - [Project Tooling](../../reference/project_tooling.md)
  - [Project Standards](../../policies/project_standards.md)

- 2026-10-30 — project-review: moved to proposed; idea note with no tasks or next step. Move back up when a first task and a start date exist.

## Completion

Covered by monthly alignment and new Python Stack doc