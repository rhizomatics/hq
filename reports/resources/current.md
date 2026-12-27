---
updated: 2026-12-27
---
# GitHub resource use

- **Actions jobs are queueing (21% waited over a minute)** (known)
- **appliance_autonotify's Actions cache is at 9.8 GB of 10 GB** (known)

## Queueing

21% of 6,267 jobs waited over a minute. The org can run 20 jobs at once.

| Day | Jobs | Most at once | Half waited under | 90% waited under | Longest | Over 1 minute | Over 5 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2026-12-21 | 1,500 | 20 | 7s | 68s | 337s | 167 | 11 |
| 2026-12-22 | 636 | 17 | 7s | 17s | 26s | 0 | 0 |
| 2026-12-23 | 364 | 19 | 6s | 11s | 23s | 0 | 0 |
| 2026-12-24 | 815 | 20 | 6s | 14s | 238s | 2 | 0 |
| 2026-12-25 | 565 | 20 | 7s | 37s | 103s | 22 | 0 |
| 2026-12-26 | 2,387 | 20 | 52s | 348s | 858s | 1,125 | 312 |

## Actions minutes

Free for public repos, so a rise costs nothing by itself, but busy repos fill the job queue.

| Repo | 2026-W51 | Average of the 4 weeks before | Change |
| --- | ---: | ---: | ---: |
| **All public repos** | 8,406 | 7,341 | +15% |
| supernotify | 1,853 | 1,161 | +60% |
| appliance_autonotify | 1,322 | 540 | +145% |
| updates2mqtt | 628 | 478 | +31% |
| hq | 580 | 619 | -6% |
| homeassistant-repl | 514 | 730 | -30% |
| autoarm | 480 | 325 | +48% |
| camera_autonotify | 479 | 602 | -20% |
| anpr2mqtt | 414 | 357 | +16% |
| signalk-datalab-plugin | 355 | 283 | +26% |
| signalk-ble-sensors-plugin | 297 | 178 | +67% |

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
