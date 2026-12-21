# External Events

Processes that are triggered by external events rather than strict calendar schedule.


## Platform Releases

- **When:** When a platform has a production release
- **Who:** infra
- **Output:** `hq/reports/platform/<platform-name>/<release>/`
- **Report:** public

For all platform releases ensure that the version built against and tested aligns with the new release. Assume a cooldown of zero for some users, so immediate use of products.

Previous Beta releases should have given prior warning of breakages, or new opportunities (or threats) in the platform.

For major releases, review the changelog for impact on products.

### Home Assistant

#### Monthly Release

- **When:** When a platform has a monthly major production release
- **Who:** architect
- **Output:** `hq/reports/platform/<platform-name>/<release>/`
- **Report:** public

Implement the rolling 6-month supported version policy by raising the minimum version used for CI, along with any change in Python version or other dependencies, such as pytest modules for Home Assistant.

Check roadmap for changes that can be made to simplify code, either directly because some old code or dependency no longer is used on the supported range, or because some deprecated product features had their removal tied to Home Assistant release schedule. Raise PRs for the config / workflow / code changes, or Issues where the changes are not straightforward.