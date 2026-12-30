// @ts-check
import starlight from '@astrojs/starlight';
import hqStats from '@rhizomatics/hq-stats/astro';
import { usageSidebar } from '@rhizomatics/hq-stats/sidebar';
import { defineConfig } from 'astro/config';
import { LINES, ORG, PRODUCTS, analyticsHead, githubUrl, isProduct } from './src/lib/hq-config.mjs';
import { COLLAPSED_GROUPS, PROJECT_GROUPS, capabilities, policies, policyGroups, projects } from './scripts/lib/hq-docs.mjs';

// Usage pages from @rhizomatics/hq-stats: hq.toml's [stats] says where the snapshots and stats.json are.
const stats = { config: '..' };

const projectList = await projects(new URL('..', import.meta.url).pathname);
const projectPage = (p) => p.rel.replace(/\.md$/, '').toLowerCase();

// A project's page moves with it from folder to folder (proposed, ready, active, done...): its URL under every
// other status folder, and at the top of projects/ where active ones once were, redirects to where it is now.
function projectRedirects() {
  return Object.fromEntries(
    projectList.flatMap((p) => {
      const name = p.slug.toLowerCase();
      const here = `/${projectPage(p)}/`;
      const olds = [`/projects/${name}/`, `/projects/queued/${name}/`, ...PROJECT_GROUPS.map(([dir]) => `/projects/${dir}/${name}/`)];
      return [...new Set(olds)].filter((u) => u !== here).map((u) => [u, here]);
    }),
  );
}

// Products: a page per product line that has products (src/pages/lines), with its strategy and its products. In the
// sidebar each line is a folded group, its page first and then its products' pages (src/pages/products), A to Z.
const productLines = LINES.filter(([line]) => PRODUCTS.some((p) => p.line === line && isProduct(p)));
function productsSidebar() {
  return productLines.map(([line, label]) => ({
    label,
    collapsed: true,
    items: [
      { label: 'Overview', link: `/lines/${line}/` },
      ...PRODUCTS.filter((p) => p.line === line && isProduct(p))
        .map((p) => ({ label: p.name ?? p.id, link: `/products/${p.id}/` }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    ],
  }));
}

// Projects: the list and how it works, then each status group with its name capitalised; done and shelved folded.
function projectsSidebar() {
  const groups = PROJECT_GROUPS.map(([dir, label]) => ({
    label,
    collapsed: COLLAPSED_GROUPS.includes(dir),
    items: projectList
      .filter((p) => p.dir === dir)
      .sort((a, b) => a.title.localeCompare(b.title))
      .map((p) => ({ label: p.title, slug: projectPage(p) })),
  })).filter((g) => g.items.length);
  return [{ label: 'All projects', link: '/projects/' }, { label: 'Labels', link: '/projects/labels/' }, { label: 'How it works', link: '/projects/how-it-works/' }, ...groups];
}

// Policies: the list and how it works, then each policy under its `group:`, as on the list page.
async function policiesSidebar() {
  const list = await policies(new URL('..', import.meta.url).pathname);
  const groups = policyGroups(list).map(({ label, items }) => ({
    label,
    items: items.map((p) => ({ slug: p.rel.replace(/\.md$/, '').toLowerCase() })),
  }));
  return [{ label: 'All policies', link: '/policies/' }, { label: 'How it works', link: '/policies/how-it-works/' }, ...groups];
}

// Capabilities: the list and how it works, then each one's page and its guides.
async function capabilitiesSidebar() {
  const list = await capabilities(new URL('..', import.meta.url).pathname);
  return [{ label: 'All capabilities', link: '/capabilities/' }, { label: 'How it works', link: '/capabilities/how-it-works/' },
    ...list.map((c) => ({
      label: c.title,
      collapsed: true,
      items: [{ label: 'Overview', link: `/capabilities/${c.id}/` },
        ...[['setup', 'Set up'], ['usage', 'Use'], ['remove', 'Remove']].map(([g, label]) => ({ label, link: `/capabilities/${c.id}/${g}/` }))],
    }))];
}

export default defineConfig({
  site: ORG.siteUrl,
  trailingSlash: 'always',
  redirects: {
    '/actions/': '/deployments/',
    // The one catalogue page there was before the line pages.
    '/products/': `/lines/${productLines[0][0]}/`,
    ...projectRedirects(),
  },
  integrations: [
    starlight({
      title: `${ORG.name} HQ`,
      description: `How the ${ORG.name} open source projects are run, and how much they are used.`,
      // The owner's brand, copied here by sync-content.mjs (scripts/lib/brand.mjs).
      logo: { light: './src/assets/brand/icon.png', dark: './src/assets/brand/dark_icon.png' },
      favicon: '/favicon.png',
      routeMiddleware: './src/route-data.ts',
      components: { Hero: './src/components/Hero.astro', Sidebar: './src/components/Sidebar.astro' },
      head: [
        { tag: 'link', attrs: { rel: 'icon', type: 'image/png', media: '(prefers-color-scheme: light)', href: '/favicon.png' } },
        { tag: 'link', attrs: { rel: 'icon', type: 'image/png', media: '(prefers-color-scheme: dark)', href: '/dark_favicon.png' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' } },
        { tag: 'meta', attrs: { property: 'og:image', content: `${ORG.siteUrl}/og.png` } },
        { tag: 'meta', attrs: { property: 'og:image:alt', content: `${ORG.name}, operated by HQ` } },
        // Lets feed readers find the releases feed from any page.
        { tag: 'link', attrs: { rel: 'alternate', type: 'application/rss+xml', title: `${ORG.name} releases`, href: '/releases.xml' } },
        ...analyticsHead(),
      ],
      social: [{ icon: 'github', label: 'GitHub', href: githubUrl(ORG.hqRepo) }],
      customCss: ['./src/styles/site.css'],
      lastUpdated: false,
      sidebar: [
        { label: 'Products', items: productsSidebar() },
        { label: 'Releases', link: '/releases/' },
        // Usage without hq-stats' per-line groups of products (under Products, whose pages link to their usage) or
        // its Community entry (Community follows; its page links to the figures).
        { label: 'Usage', items: usageSidebar(stats).filter((item) => !item.items && !item.link?.endsWith('/community/')) },
        { label: 'Community', link: '/community/' },
        { label: 'Design Process', items: [{ label: 'Overview', link: '/design/' }, { label: 'RFCs', link: '/rfcs/' }] },
        {
          label: 'Operations',
          items: [
            { label: 'Support', link: '/support/' },
            { label: 'Deployments', link: '/deployments/' },
            { label: 'Security', link: '/security/' },
          ],
        },
        { label: 'Projects', collapsed: true, items: projectsSidebar() },
        { label: 'Processes', collapsed: true, items: [{ autogenerate: { directory: 'processes' } }] },
        { label: 'Policies', collapsed: true, items: await policiesSidebar() },
        { label: 'Capabilities', collapsed: true, items: await capabilitiesSidebar() },
        { label: 'Reference', collapsed: true, items: [{ autogenerate: { directory: 'reference' } }] },
        { label: 'Team', link: '/team/' },
        { label: 'Reports', collapsed: true, items: [{ autogenerate: { directory: 'reports' } }] },
      ],
    }),
    hqStats(stats),
  ],
});
