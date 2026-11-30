# Distribution - npm

Node packages will be distributed using the organizations `npmjs` account and namespace.

## Policy Implementation

The npm trusted publisher is stage-only, so each release waits for approval on npmjs.com (Release policy:

"Staged Releases for NPM with manual approval").

- `build`: `npm ci --ignore-scripts`, lint, format check and tests, with `package-manager-cache: false`.
  SignalK plugins run this in place of calling `signalk-ci.yml`, whose upstream matrix is slow and needs no release-time repeat.
- `publish`: environment `npm`, `id-token: write`; installs the pinned npm, checks the tag matches
  `package.json`, and runs `npm stage publish --provenance --access public --tag <dist-tag>`, the dist-tag following SignalK's convention (`alpha`, `beta` or `rc` from the version, `next` for other pre-releases, otherwise `latest`).