---
title: HQ Ops
summary: A package for hq scripts abstracted from hq and hq-private, and excluding hq-stats
status: proposed
lead: architect
owner: jeyrb
programme: hq-as-product
started: 2026-11-30
---

## Goal

Move out reusable scripts to a tested package, consolidating from hq and hq-private. hq-stats remains a stand-alone focused package on stats capture, and also one based on node, whereas the utility scripts are Python.

Presumably this will be distributed as a pyPi package, using the established standards and workflows for existing Python libraries.

### Exceptions

Scripts that are not reusable, which may be better to suited to being treated as templates in hq-seed and customized by agent or owner as part of HQ construction.

A structure for ad hoc scripts should continue to be supported within a built HQ instance, including the ability to override the packaged library.

### Unknowns

Some scripts are in hq and some in hq-private, this may be historical accident or for good reason.

hq-ops could be i) solely Python and solely used as a pyPI dependency and import, ii) a combination of directly reusable python, python seed scripts, mise-en-place, github workflows etc, either iia) consumed directly from a checked out hq-ops repo, iib) copied into an hq instance, or iic) multiple platform specific packages built out of one repo.

### Related

Aside from hq-stats, there's shared code or code-like in the form of mise-en-place tasks, agent skills and Github Action workflows. Some of these may use hq-ops code routines. Potentially Github Actions are published and reused directly from hq-ops. 
## Log

- 2026-12-04 — project-refinement: moved from `active/` to `proposed/`, approved in [hq-private#176](https://github.com/rhizomatics/hq-private/issues/176). It has a
  goal and options but no plan yet: it's [HQ as a Product](../active/hq-as-product.md)'s open "Decide where scripts
  live", and becomes ready once that's decided.
