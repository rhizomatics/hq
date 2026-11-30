---
group: distribution
summary: "Python packages on PyPI by trusted publishing; pre-releases go to TestPyPI."
---

# Distribution - PyPI

Python packages will be distributed via PyPI using [PyPI Organizations](https://pypi.org/organizations/) for the group. Pre-production packages will be published to TestPyPi

## Policy Implementation

- `build`: `uv build`, so the wheel and sdist are attested and attached to the release.
- `publish`: download the `release` artifact and publish the `.whl` and `.tar.gz` with
  `pypa/gh-action-pypi-publish`: environment `pypi` for a release, `testpypi` (with `skip-existing`) for a pre-release, chosen by `github-release.yml`'s `prerelease` output.
- Where PyPI's trusted publisher names `pypi-publish.yml`, that file is the tag-triggered release workflow. In a repo that also releases a zip (homeassistant-repl), `release.yml` publishes the GitHub release and then starts `pypi-publish.yml` with `gh workflow run`, from a job holding only `actions: write`.
