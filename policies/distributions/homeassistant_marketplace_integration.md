---
group: distribution
summary: "Home Assistant integrations: a zip attached to the GitHub release, following the Marketplace contributors guide."
---

# Distribution - Home Assistant Marketplace Integration

Marketplace Integrations will be distributed using [Github Release](./github_release.md) and follow the [Marketplace Contributors Guide](https://contributors.home-assistant.io/marketplace/), including any subsequent changes to the guide. Unless by exception, they will be registered as default repositories.

## Policy Implementation

HACS installs the zip named by `hacs.json` (`zip_release`) from the release, so the zip must be attached before the release is published.

- `build`: zip `custom_components/<domain>` (excluding `__pycache__`), with a `.sha256` beside it, attest both.
- `publish`: none, as HACS reads the GitHub release itself. A repo with versioned docs (supernotify) deploys them
  after `github-release`, by calling its docs workflow with the tag.
