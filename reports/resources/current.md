---
updated: 2026-12-28
---
# GitHub resource use

- **Actions jobs are queueing (22% waited over a minute)** (known)
- **appliance_autonotify's Actions cache is at 9.8 GB of 10 GB** (known)

## Queueing

22% of 7,556 jobs waited over a minute. The org can run 20 jobs at once.

| Day | Jobs | Most at once | Half waited under | 90% waited under | Longest | Over 1 minute | Over 5 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2026-12-21 | 1,500 | 20 | 7s | 68s | 337s | 167 | 11 |
| 2026-12-22 | 636 | 17 | 7s | 17s | 26s | 0 | 0 |
| 2026-12-23 | 364 | 19 | 6s | 11s | 23s | 0 | 0 |
| 2026-12-24 | 815 | 20 | 6s | 14s | 238s | 2 | 0 |
| 2026-12-25 | 565 | 20 | 7s | 37s | 103s | 22 | 0 |
| 2026-12-26 | 2,387 | 20 | 52s | 348s | 858s | 1,125 | 312 |
| 2026-12-27 | 1,289 | 20 | 15s | 174s | 504s | 344 | 32 |

## Actions minutes

Free for public repos, so a rise costs nothing by itself, but busy repos fill the job queue.

| Repo | 2026-W52 | Average of the 4 weeks before | Change |
| --- | ---: | ---: | ---: |
| **All public repos** | 9,689 | 7,914 | +22% |
| supernotify | 2,218 | 1,417 | +57% |
| updates2mqtt | 1,377 | 526 | +162% |
| camera_autonotify | 897 | 536 | +67% |
| hq | 859 | 660 | +30% |
| appliance_autonotify | 837 | 748 | +12% |
| autoarm | 700 | 364 | +93% |
| homeassistant-repl | 547 | 765 | -28% |
| signalk-datalab-plugin | 411 | 323 | +27% |
| remote_logger | 311 | 524 | -41% |
| signalk-einklabel-plugin | 217 | 225 | -3% |

Private repos are well inside their monthly allowance.

## Caches

The largest, of 10 GB a repo:

| Repo | GB |
| --- | ---: |
| appliance_autonotify | 9.8 |
| autoarm | 5.8 |
| camera_autonotify | 5.8 |
| supernotify | 5.5 |
| updates2mqtt | 5.0 |

## Charges

2026-12: code_quality $0.27.
