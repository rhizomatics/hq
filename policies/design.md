---
group: general
summary: RFCs and design principles under each product repo's `docs/developer/`, and its roadmap at `docs/help/roadmap.md`.
---

# Design

Design documents live in each product repo's `docs/`, so they're public and versioned with the code: RFCs and design
principles in the Developer section, `docs/developer/`, and the roadmap, which is for anyone, in the Help section,
`docs/help/` ([Documentation](./docs.md) has the site's structure).
They're checked by HQ processes: RFCs by the weekly project review, roadmaps by the roadmap review. The
[Design Process](https://hq.rhizomatics.org.uk/design/) page on the HQ site lists them for every product.

## RFC Process

Major changes, such as new features and extensive refactoring, will be planned using Request for Comment (RFC) documents, stored in `docs/developer/rfcs/`, one file per RFC numbered `NNNN` (usually `NNNN-short_title.md`).

RFCs can be accompanied by a GitHub discussion where one would help, such as a likelihood of someone noticing and contributing. It's optional.

Every RFC opens with a table of its key facts, followed by any detail:

```markdown
| Raised | Status | Closed | Implementation |
|---|---|---|---|
| 2026-11-14 | Partially Implemented | | Phases 0 and 1 in 1.18.0 |
```

Status is one of this small set, so the HQ reports are usable: `Idea`, `Draft`, `Ready for Review`, `Implemented`, `Partially Implemented`, `Shelved`, `Withdrawn`. A superseded RFC is `Withdrawn`, naming the one that replaced it. `Closed` is the date an RFC became `Implemented`, `Shelved` or `Withdrawn`.

If an RFC has been `Partially Implemented` for over 4 weeks, raise a PR to close it and open a new RFC for the remaining work.

The HQ site's [RFCs page](https://hq.rhizomatics.org.uk/rfcs/) reads the status, so an RFC with no status is listed as a draft; every RFC must have one.

## Design Principles

A `docs/developer/design_principles.md` will be used for major projects (see `project_standards.md`) to state the overall principles, including scope, such as where something is expected in HomeAssistant/SignalK/some other plugin vs this one.

## Road Map

A `docs/help/roadmap.md` will be used to summarize anticipated major projects (which may not have an RFC yet) as well as smaller changes. It will be used rather than necessarily adding GitHub feature Issues every time.