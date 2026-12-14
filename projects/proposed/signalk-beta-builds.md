---
title: SignalK beta builds
summary: Test the SignalK plugins against signalk-server changes before they are released, once there is something to build against.
productline: signalk
labels: ci, testing
---

# SignalK beta builds

The SignalK half of the original platform beta builds proposal; the Home Assistant half is
[Home Assistant beta builds](../active/hass-beta-builds.md), which this should follow in shape (a reusable
workflow in hq, a daily trigger, failures raised as issues or PRs, the normal build untouched).

## Why not now

signalk-server has no regular pre-release to test against. There's no tagged beta or release candidate container,
and the npm `beta` dist-tag is stale: `2.31.0-beta.2` on 2026-12-14, while `latest` is `2.38.0`. Releases go
straight out, often several a month.

## Options to look at

- Build against signalk-server's `master` branch (from git, or its `master` container image if one is published),
  accepting that master can be broken for reasons unrelated to us.
- Ask upstream whether pre-releases will be published again, under the `beta` dist-tag or as `-rc` tags.
- Rely on the rolling window in `policies/signalk_versions.md` and test the newest release as soon as it's out
  (closer to a post-release check than a beta build).

## Log

- 2026-12-14: split out of the platform beta builds proposal when the Home Assistant part was started.
