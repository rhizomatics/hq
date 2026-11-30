---
group: distribution
summary: "Node packages in the org's npm namespace, staged by CI and approved by hand on npmjs.com."
---

# Distribution - npm

Node packages will be distributed using the organizations `npmjs` account and namespaced using the group name.

## Policy Implementation

Every npm release is staged by CI and made live by a maintainer ([Release](../release.md): "Staged Releases for NPM
with manual approval"). No npm token exists anywhere. The jobs, in the skeleton from
[Release workflows](../release_workflows.md):

- `build`: `npm ci --ignore-scripts`, lint, format check and tests, with `package-manager-cache: false`.
- `publish`: environment `npm`, with `id-token: write` on this job only. Installs npm at an exact version (staging
  needs npm 11.15.0 or later), checks the tag is `v` + the `package.json` version, and runs
  `npm stage publish --provenance --access public --tag <dist-tag>`.

The dist-tag comes from the release tag:

| Release tag contains | dist-tag |
|---|---|
| `alpha` | `alpha` |
| `beta` | `beta` |
| `rc` | `rc` |
| none of these, but another pre-release suffix | `next` |
| none of these | `latest` |

npm refuses a prerelease version (e.g. `1.2.0-beta.1`) without an explicit dist-tag, so a pre-release must match
one of the first four rows.

### Trusted publisher

- On npmjs.com, the package's trusted publisher is GitHub Actions with the exact org, repo, workflow filename and
  environment `npm`, and allows **stage publish only**. Each staged version goes live when the maintainer approves
  it (Staged Packages tab, or `npm stage approve <id>`, both needing 2FA). Approving is a human step: CI can't do it.
- The first version of a new package has to be published by hand before a trusted publisher can be configured.

### Gotchas

- Don't set `registry-url` on `actions/setup-node`. It writes an `.npmrc` with
  `_authToken=${NODE_AUTH_TOKEN}`, and npm sent that empty token instead of using OIDC (`E401`).
- `E404` on the publish request usually means the trusted publisher doesn't match the workflow,
  most often a missing or misspelt environment name. npm doesn't check the settings when saved.
- `E403 OIDC permission denied for this action` means the command isn't allowed by the trusted
  publisher, e.g. plain `npm publish` against a stage-only publisher.
- A newly saved trusted publisher expires if nothing is published through it within 2 days.
