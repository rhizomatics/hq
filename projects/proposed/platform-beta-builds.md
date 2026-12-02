---
summary: Assess compatibility with new platform releases ahead of public release.
productline: homeassistant, signalk
---

For both SignalK and Home Assistant:

- A build and test that runs off latest public beta, and triggered when a new beta version is available
  - The normal release build shouldn't break for unreleased platform changes
- Monitor this in the daily support checks and raise issues or PRs depending on the type/complexity/certainty of change

The regular platform alignment reviews should take these into account, ensuring the builds are being executed and issues followed up.

Further lookahead is possible from merged PRs, and beta release notes - together with approved architecture decision records, should also be incorporated into regular review (process to be determined, since a monthly or quarterly review not appropriate for a stream of merged PRs ).

Possibly extend the parallel build into a post-release cooldown of the published release, so that issues can still be detected and users who move early supported, without additional exposure.

## HQ Changes

Update platform policies, and regular processes.