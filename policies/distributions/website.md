# Distribution - website

Websites and product documentation will be delivered via Github Pages.

## Policy Implementation

GitHub Pages deploys follow the same split: the build job has `contents: read`, the deploy job alone has
`pages: write` and `id-token: write`. Scorecard is the shared `scorecard.yml` (also in
`workflows-optional`), as its results can only be published from a workflow in the repo itself.
