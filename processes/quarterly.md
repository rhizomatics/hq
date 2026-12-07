# Quarterly

Four reviews, each run every four months, the policy and roadmap ones together. The batched ones (docs and architecture) spread their runs over two weeks.

## Jan / May / Sep — Docs review — `/docs-review`
- **Who:** tech-writer
- **When:** 08:30 UTC daily on the 1st–14th; each run reviews the next batch until all products are done (batched)
- **Output:** `hq-private/reports/docs-review/YYYY-Qn/` (one file per product); docs fixes as PRs in the product repos
- **Report:** public; snapshot
- Readability, accessibility and fidelity to the code, and each site against [Documentation](../policies/docs.md).

## Feb / Jun / Oct — Architecture review — `/architecture-review`
- **Who:** architect
- **When:** 08:30 UTC daily on the 1st–14th, batched like the docs review
- **Output:** `hq-private/reports/architecture-review/YYYY-Qn/` (`_platform-changes.md` plus one file per product)
- **Report:** private by exception; snapshot
- Conformance with the Home Assistant / SignalK architecture, HA Quality Scale (code, level, and changes to the scale), MQTT discovery for MQTT services.

## Apr / Aug / Dec — Roadmap review — `/roadmap-review`
- **Who:** pm
- **When:** 09:00 UTC on the 10th, after the policy review
- **Routine:** `hq: pm - quarterly`
- **Output:** `hq-private/reports/roadmaps/YYYY-Qn.md`; one hq issue per product with the proposed edits
- **Report:** public; snapshot
- Roadmap items done, obsoleted, or needing reprioritising, for every product that has a roadmap.


## Apr / Aug / Dec — Policy review — `/policy-review`
- **Who:** pm
- **When:** 09:00 UTC on the 10th
- **Routine:** `hq: pm - quarterly`
- **Output:** a PR on `hq` with policy and process changes, review requested from the maintainer; decisions only the maintainer can make in one hq issue (`alignment`, `org`)
- **Report:** none
- Review HQ policies and processes for consistency, gaps and missed opportunities, and check policies against the repos where that's cheap (GitHub settings, design docs, releases).
- How skills, workflows and routines match the processes is the monthly [process audit](monthly.md)'s.
