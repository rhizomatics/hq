# Procedures

A step-by-step recipe for a manual task someone — human or agent — runs by hand when the need comes
up. Not a [policy](../policies/README.md) (a rule to hold to, with scope and exceptions) and not a
[process](../processes/README.md) (a recurring routine on a schedule, run by a persona). One file per
procedure. Setting up, using or removing a tool or environment is a [capability](../capabilities/README.md).

Keep a procedure generic and reusable: parameterise anything specific to one person's own
infrastructure (hostnames, IPs, domains, credentials, certificate fingerprints) rather than naming it.
This repo is public — personal infrastructure never belongs here (`AGENTS.md`). A write-up that is
only useful for one person's own box belongs in a private note instead (`hq-private/reference/`), not
here; what belongs here is the recipe anyone could follow on their own equivalent.
