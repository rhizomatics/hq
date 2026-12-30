---
group: distribution
summary: "Container images on GHCR: tag-driven, multi-arch, signed and attested; a version tag is pushed once, rebuilds are revisions."
---

# GHCR

OCI containers will be used for all Docker, Podman etc targeted packages, distributed via the Github Container Registry (GHCR).

## When to release

Every installation that follows `latest` pulls the new image and restarts, so each release costs every user something
(maintainer, 2026-12-15).

- Batch image-only and minor changes, rather than proposing a release for each.
- A fix to a release just made goes out the same day: most installations refreshing `latest` then skip straight past
  the one before.

## Policy Implementation

Publish with `docker-publish.yml` workflow, driven by tag:

- `ci`, then build for `linux/amd64,linux/arm64` with SBOM, push, sign with cosign (keyless) and attest.
- A version tag (`1.2.3`) is pushed once and never again: the run fails if it already exists. A rebuild of a published release, for base image or apt fixes, is a new revision `1.2.3-r1` and moves only the floating tags.
- Floating tags (`1.2`, `release`, `latest`) move only for a release, never for a pre-release. `latest` is set explicitly, not left to `docker/metadata-action`'s default, so a plain `docker pull` always gets the newest release.
- The scan of the image just published is started by the last job, `gh workflow run image-scan.yml`, from a job holding only `actions: write`, not by a `workflow_run` trigger on `image-scan.yml`. (It can't be called with `workflow_call`: the scan workflow's rebuild job needs `actions: write`, which the caller would then have to grant.) The weekly scheduled scan starts a rebuild the same way, `gh workflow run docker-publish.yml -f release_tag=...`; a scan started after a publish never rebuilds, so the two can't loop.
