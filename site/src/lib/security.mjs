// Each public repo's security posture, from hq-stats (`security` in stats.json, collected daily with the usage
// figures), in the shape the Security page and the catalogue show. Public sources only; never alerts.

import stats from '../data/stats.json';
import { REPOS, githubUrl } from './hq-config.mjs';

const lineOf = Object.fromEntries(REPOS.map((r) => [r.name, r]));

export const SECURITY = {
  // The snapshot it comes from, and whether there was one with security posture in it.
  asOf: stats.snapshotDate,
  available: Boolean(stats.security && Object.keys(stats.security.repos ?? {}).length),
  orgPolicy: stats.security?.orgPolicy ?? null,
  repos: Object.entries(stats.security?.repos ?? {})
    .filter(([id]) => lineOf[id] && !lineOf[id].archived)
    .map(([id, s]) => ({
      id,
      line: lineOf[id].line,
      url: `${githubUrl(id)}/security`,
      reporting: s.reporting,
      policy: s.policy ? `${githubUrl(id)}/blob/HEAD/${s.policy}` : null,
      codeql: s.codeql,
      dependabot: s.dependabot,
      advisories: s.advisories,
      lastAdvisory: s.last_advisory,
      // OpenSSF Scorecard's score out of 10, or null where it hasn't scored the repo (or couldn't be reached).
      scorecard: typeof s.scorecard?.score === 'number' ? s.scorecard.score : null,
    })),
};
