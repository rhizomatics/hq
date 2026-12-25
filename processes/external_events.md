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

## Product review — `/product-review`

- **Who:** pm
- **When:** a pull request changes what a product does for its users: every outside contribution of that kind, and any other the maintainer asks about. By hand for now (`/product-review <repo>#<n>`)
- **Output:** the review, given to whoever ran it, with a draft comment for the pull request; a PR on the product repo for decisions made in the thread but not written down
- **Report:** none (the review is the output, and the PR holds what lasts)
- Checks the change against the product's [recorded decisions](../policies/design.md#decisions), as
  [Reviewing pull requests](../policies/design.md#reviewing-pull-requests) says. Code quality, bugs and security are
  other reviews' work.
- Posting the comment needs the maintainer's approval, each time.
