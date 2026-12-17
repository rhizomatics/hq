// Each public repo's GitHub Actions state, from hq-stats (`actions` in stats.json, refreshed by
// `hq-stats collect --current` on every Collect run), in the shape the Deployments page and the catalogue show.
// What counts as red, flapping or recovered, and each workflow's kind (`[stats.actions]` in hq.toml), are hq-stats'.

import stats from '../data/stats.json';
import { REPOS, githubUrl } from './hq-config.mjs';

const repoOf = Object.fromEntries(REPOS.map((r) => [r.name, r]));
const actions = stats.actions ?? null;

export const ACTIONS = {
  generatedAt: actions?.collectedAt ?? stats.generatedAt ?? new Date().toISOString(),
  available: Boolean(actions),
  notes: actions?.notes ?? [],
  // In products.toml's order, as the page has always listed them.
  repos: REPOS.filter((r) => !r.archived && actions?.repos?.[r.name]).map(({ name }) => {
    const { collectedAt: _collectedAt, ...state } = actions.repos[name];
    return { id: name, line: repoOf[name].line, url: `${githubUrl(name)}/actions`, ...state };
  }),
};
