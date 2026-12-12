// Open issues per product by GitHub issue type, with when the oldest of each was opened, from hq-stats
// (`issueTypes` and `issueOldest` on each component in stats.json, collected daily). One row per product, its repos
// summed; pull requests aren't counted.

import stats from '../data/stats.json';
import { PRODUCTS, isProduct } from './hq-config.mjs';

const counted = new Set(PRODUCTS.filter(isProduct).map((p) => p.id));

const rows = stats.components
  .filter((c) => counted.has(c.id) && 'issueTypes' in c)
  .map((c) => {
    const counts = c.issueTypes ?? {};
    return {
      id: c.id,
      line: c.line,
      repos: c.repos,
      // Search links go to the product's first repo: a product of several repos has its issues there.
      url: `${c.url}/issues`,
      enabled: c.issueTypes != null,
      total: Object.values(counts).reduce((n, x) => n + x, 0),
      counts,
      oldest: c.issueOldest ?? {},
    };
  });

export const ISSUES = {
  // The snapshot the counts come from, and whether it had them (hq-stats 0.5.1 on).
  asOf: stats.snapshotDate,
  available: rows.length > 0,
  rows,
  byProduct: Object.fromEntries(rows.map((r) => [r.id, r])),
  byRepo: Object.fromEntries(rows.flatMap((r) => r.repos.map((repo) => [repo, r]))),
};
