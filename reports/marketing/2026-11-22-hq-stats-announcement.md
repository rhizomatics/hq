# hq-stats announcement drafts (2026-11-22)

Unposted drafts for the last task of [projects/hq-stats.md](https://github.com/rhizomatics/hq/blob/main/projects/hq-stats.md).
Post after hq-stats 0.2.0 is released ([hq-stats#3](https://github.com/rhizomatics/hq-stats/pull/3)) and the HQ
site shows its Community page ([hq#21](https://github.com/rhizomatics/hq/pull/21)), so the links show the
finished thing. The success test is an outside developer running it within two months of posting, so keep an eye on
replies and the npm download count after posting.

Suggested venues: the categories below are guesses, so check them before posting.

- Home Assistant: Community forum, the category for sharing projects or for custom integration development.
- SignalK: [SignalK/signalk discussions](https://github.com/SignalK/signalk/discussions), the "show and tell" or
  general category; the Discord's plugin development channel as a short pointer to the same post.

## Home Assistant draft

**Title:** Download and install stats for your custom integrations, from a daily GitHub Action

If you maintain a custom integration or a HACS frontend card, you've probably wondered how many people actually
use it. The numbers exist, but they're scattered: HACS release downloads are on each GitHub release, installs are
in Home Assistant's analytics, and GitHub keeps repo traffic for only 14 days.

I built **hq-stats** to collect them for my own integrations, and it's now a plain npm package anyone can use:

- HACS downloads per release, turned into daily figures
- installs from Home Assistant's public analytics, by version
- GitHub stars, repo views and clones, saved daily so they aren't lost after 14 days
- PyPI, npm and container pulls if you publish those too, and page views from GoatCounter for a docs site

You list your repos in a small `repos.toml`, copy one workflow file, and a scheduled GitHub Action commits a JSON
snapshot each day. You can then publish ready-made pages (an Astro/Starlight site, with an example for GitHub Pages)
or use the JSON yourself. There's no AI, no cookies and no service to sign up to. A personal GitHub account works
as well as an organisation.

You can also list cards or add-ons other people have built on your integration. They get their own page, from
public figures only, and are never counted in your totals.

The pages it makes: https://hq.rhizomatics.org.uk/usage/
Package and set-up: https://github.com/rhizomatics/hq-stats

None of these figures count people. Downloads include updates, and HA analytics only covers installations that
opted in. The pages say so next to each number. Feedback welcome, especially from anyone who tries it on their own
integrations.

## SignalK draft

**Title:** hq-stats: daily download and usage figures for SignalK plugins

SignalK's app store installs plugins from npm, so npm's download counts are the nearest thing a plugin author has
to an install count. They're easy to look up for a single day, but harder to see as a trend across several plugins.

**hq-stats** is a small npm package that collects them daily from a scheduled GitHub Action, along with GitHub
stars, repo views and clones (GitHub only keeps 14 days of those), and page views from GoatCounter for a docs
site. It commits a JSON snapshot to your repo each day and can publish the results as a static site on GitHub
Pages. There's no AI, no cookies and no account to create, and it works from a personal GitHub account.

I use it for my own SignalK plugins and Home Assistant integrations. The results are here:
https://hq.rhizomatics.org.uk/usage/

Set-up takes a `repos.toml` listing your plugins and their npm package names, plus one workflow file:
https://github.com/rhizomatics/hq-stats

npm counts include CI, mirrors and updates, so treat them as a trend rather than a user count. If you try it on
your plugins, I'd like to hear what's missing.

## Actions

Posted to Discord forums, 22nd Nov 2026
