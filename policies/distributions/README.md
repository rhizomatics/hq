# Distributions

How each kind of artefact is published: one policy per distribution, applying [Release](../release.md) and the
shared patterns in [Release workflows](../release_workflows.md). A product's distributions are its `artefacts` in
`products.toml`; one with several follows each policy.

Each policy name must have a matching entry in the `[distributions]` section of `hq.toml`: `npm.md` is the policy
for `[distributions]` `npm`. `mise run check-hq` checks this. Each also has `group: distribution` and a `summary:`
in its frontmatter, as in [Policies](../README.md), and is listed under Distribution in the
[list of policies](../).

## Distribution policies

<!-- hq:generated distributions -->
