---
title: Version consistency check
summary: A release fails before publishing when its tag doesn't match the repo's version files
status: done
lead: infra-lead
owner: jeyrb
started: 2026-11-22
---

## Goal

A release can't go out with a version file that says something else, and a version can't fall behind the
last release unnoticed. One shared prek hook, from hq, checks the version files each repo has
(`custom_components/*/manifest.json`, a static `version` in `pyproject.toml`, `package.json`) agree with each
other and are at or ahead of the latest release tag, and the release workflow checks the tag matches them exactly.

## Context

Today only two checks exist, both at release time: `github-release.yml` fails a tag with no `CHANGELOG.md`
section, and the npm `publish` job checks the tag against `package.json`. Nothing checks a HACS `manifest.json`
or a `pyproject.toml`, and nothing runs before the tag. Survey of local checkouts, 2026-11-22:

| Repo | Version files | Latest tag | Changelog | |
|---|---|---|---|---|
| camera_autonotify | manifest `1.0.0b1`, pyproject dynamic | `v1.0.0-beta8` | `# 1.0.0` | **behind the tag** |
| homeassistant-repl | manifest `0.15.0`, pyproject `0.15.0` | `v0.15.0` | `# 0.15.0` | two to keep in step |
| supernotify | manifest `2.19.0`, `package.json` with no version (tooling only) | `v2.19.0` | `# v2.19.0` | skip versionless `package.json` |
| updates2mqtt | pyproject `1.19.1` | `v1.19.1-beta1` | `# 1.19.1` | ahead of a beta tag: fine |
| other HA repos | manifest, pyproject dynamic (read from manifest) | match | match | |
| signalk plugins, hq-stats | `package.json` | match | match | |
| picoware, boat-tech-directory, hq | none | | | nothing to check |

Version forms differ: HA manifests and Python use PEP 440 (`1.0.0b1`), tags and npm use semver (`v1.0.0-beta8`).
The check compares them as versions, treating `bN`/`-betaN`, `aN`/`-alphaN` and `rcN`/`-rc.N` as the same.

## The check

At commit, when a version file or `CHANGELOG.md` changes:

1. Every version file the repo has gives the same version `V`. A `pyproject.toml` with a dynamic version, a
   `package.json` with no version or marked `private` with none, and `version = "0"` placeholders are skipped.
2. `V` is not behind the highest release tag `T` (`v*`). `V == T` is a released version with nothing bumped yet;
   `V > T` is a bump under way. No tags, or no version files, passes.
3. Where `V > T`, `CHANGELOG.md` has a heading for `V`, in any of the forms `github-release.yml` accepts, so the
   release can't later fail for want of notes. Repos with no `CHANGELOG.md` skip this.

At release, `github-release.yml` also fails a tag that isn't exactly `V`, before creating anything, alongside its
changelog check. Every repo gets that through `sync-admin.sh` with no hook needed.

## Plan

- [x] @pair Add the exact-tag check to `admin/templates/workflows-optional/github-release.yml`, then
  `sync-admin.sh` (2026-12-04: hq#56, `c237e22`; synced to every repo with the release workflow)

Dropped 2026-12-04 (see **Decisions**): where the hook lives, writing it, an hq release to pin it, and the per-repo
rollout.

## Decisions

- 2026-12-04 jeyrb: done with the release-time check alone; no commit-time hook
  ([hq-private#176](https://github.com/rhizomatics/hq-private/issues/176)). The hook would only move the failure
  from tag to commit, for a home decision, an hq release and a per-repo rollout. If a release fails on the new check
  in a way a hook would have caught cheaply, propose it again then.

## Log

- 2026-11-22: proposed from appliance_autonotify, asking for manifest.json to be checked against the changelog;
  widened to every version file and to the release tags, as other repos need it. Survey above.
- 2026-12-04 — project-refinement: the release-time half is done outside this plan (hq#56, merged 12-04): `github-release.yml`
  fails before publishing when `pyproject.toml`, `package.json` or a `manifest.json` at the tag holds another version,
  and it's in all 12 repos checked. camera_autonotify's drift is gone (manifest `1.3.0`, tag `v1.3.0`). Left: the
  commit-time hook. Proposed in the monthly refinement: call this done without it.
- 2026-12-04: moved to `done/` without the hook, approved in [hq-private#176](https://github.com/rhizomatics/hq-private/issues/176).
