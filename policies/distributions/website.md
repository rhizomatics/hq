---
group: distribution
summary: "Websites and product docs on GitHub Pages, with build and deploy permissions split."
---

# Distribution - website

Websites and product documentation will be delivered via Github Pages.

## Policy Implementation

GitHub Pages deploys follow the same split: the build job has `contents: read`, the deploy job alone has `pages: write` and `id-token: write`.