// Generated parts of the hq docs, and the mechanical checks on them (policies/scripts_over_agents.md).
//
// Lists that would otherwise be kept by hand are generated from their one source:
//   <!-- hq:generated projects -->   project tables, from each project file's folder, title and `summary:`
//   <!-- hq:generated distributions --> distribution policies, from each file's title and `summary:`
//   <!-- hq:generated schedule -->   routine schedule, from the cadence files' **When:** / **Who:** / **Environment:**
//   <!-- hq:runs <persona> -->       the processes a persona runs, from the cadence files' **Who:**
//   <!-- hq:model <persona> -->      a persona's default model, from `model:` (and `effort:`) in its file
// The markers stay in the markdown (invisible on GitHub); the site build expands them.
// The index pages of projects/, processes/ and policies/ on the site are generated lists too (listPage);
// each folder's README becomes that section's "How it works" page.

import { execFile } from 'node:child_process';
import { readFile, readdir, stat } from 'node:fs/promises';
import { promisify } from 'node:util';
import path from 'node:path';
import { loadConfig } from '@rhizomatics/hq-stats';

// Processes run when something happens, by hand until they have a routine: no fixed time, so no UTC time to check.
export const ON_EVENT = 'external_events';
const CADENCES = [
  ['daily', 'Daily'],
  ['weekly', 'Weekly'],
  ['fortnightly', 'Fortnightly'],
  ['monthly', 'Monthly'],
  ['quarterly', 'Every four months'],
  [ON_EVENT, 'On event'],
];
// Project folders, in the order the list shows them. The folder is the status; nothing sits in projects/ itself.
export const PROJECT_GROUPS = [
  ['active', 'Active'],
  ['ongoing', 'Ongoing'],
  ['blocked', 'Blocked'],
  ['hold', 'On hold'],
  ['ready', 'Ready'],
  ['proposed', 'Proposed'],
  ['done', 'Done'],
  ['shelved', 'Shelved'],
];
// Groups shown folded away on the list page and in the sidebar.
export const COLLAPSED_GROUPS = ['done', 'shelved'];

// Policy groups (`group:` in each policy's frontmatter), in the order the list shows them.
export const POLICY_GROUPS = [
  ['general', 'General'],
  ['distribution', 'Distribution'],
  ['homeassistant', 'Home Assistant'],
  ['python', 'Python'],
  ['signalk', 'SignalK'],
  ['hq', 'HQ'],
];

const exists = (p) => stat(p).then(() => true, () => false);

function frontmatter(text) {
  const fm = text.match(/^---\n([\s\S]*?)\n---\n?/);
  const fields = {};
  if (fm) {
    for (const line of fm[1].split('\n')) {
      const m = line.match(/^([\w-]+):\s*(.*)$/);
      if (m) fields[m[1]] = m[2].trim().replace(/^(['"])(.*)\1$/, '$2');
    }
  }
  return { fields, body: fm ? text.slice(fm[0].length) : text };
}

const cell = (s) => s.replace(/\\/g, '\\\\').replace(/\|/g, '\\|');

// ---- projects ----

const exec = promisify(execFile);

// When a project file entered each status folder, from git history (renames followed). A file at the top of
// projects/, from before the status folders, was active. Null dates for a file git doesn't have yet.
async function projectHistory(hqRoot, rel) {
  let out;
  try {
    ({ stdout: out } = await exec('git', ['log', '--follow', '--format=%x00%ad', '--date=short', '--name-status', '--', rel], { cwd: hqRoot }));
  } catch {
    return { created: null, revised: null, entered: {} };
  }
  // Oldest first: each commit's date and the path the file had after it.
  const commits = out
    .split('\0')
    .filter(Boolean)
    .map((chunk) => {
      const [date, ...lines] = chunk.trim().split('\n');
      const change = lines.find((l) => l.trim());
      return { date: date.trim(), path: change ? change.split('\t').at(-1) : null };
    })
    .filter((c) => c.path)
    .reverse();
  // queued/ was renamed ready/: one status under either name.
  const folderOf = (p) => {
    const parts = p.split('/');
    const folder = parts.length > 2 ? parts[1] : 'active';
    return folder === 'queued' ? 'ready' : folder;
  };
  const entered = {};
  let current = null;
  for (const c of commits) {
    const folder = folderOf(c.path);
    if (folder !== current) entered[folder] = c.date;
    current = folder;
  }
  return { created: commits[0]?.date ?? null, revised: commits.at(-1)?.date ?? null, entered };
}

// The latest date at the start of a line in the **Log** section, the last time work was recorded.
function lastLogged(body) {
  const log = body.split(/^## Log\s*$/m)[1];
  if (!log) return null;
  return [...log.matchAll(/^\s*[-*]\s*(\d{4}-\d{2}-\d{2})/gm)].map((m) => m[1]).sort().at(-1) ?? null;
}

// A frontmatter list: `a, b` or `[a, b]`.
const listField = (v) => (v ? v.replace(/^\[|\]$/g, '').split(',').map((s) => s.trim().replace(/^(['"])(.*)\1$/, '$2')).filter(Boolean) : []);

// A project's labels: its own `labels:`, its product lines (`productline:`) and its programme (`programme:`, and
// a programme's owning project carries its own name), deduplicated, in that order.
export function projectLabels(list, p) {
  const own = [...p.labels, ...listField(p.productline), ...(p.programme ? [p.programme] : [])];
  if (list.some((x) => x.programme === p.slug)) own.push(p.slug);
  return [...new Set(own.map((l) => l.toLowerCase()))];
}

// Every label in use: [[label, [projects]]], alphabetical.
export function labelIndex(list) {
  const index = {};
  for (const p of list) for (const l of projectLabels(list, p)) (index[l] ??= []).push(p);
  return Object.entries(index).sort(([a], [b]) => a.localeCompare(b));
}

// The labels page: every label with its projects, each under its own heading so `#<label>` links to it.
export function labelsPage(list, fromDir) {
  const index = labelIndex(list);
  if (!index.length) return '_No labels yet._';
  const link = (p) => `[${cell(p.title)}](${path.posix.relative(fromDir, p.rel)})`;
  const order = Object.fromEntries(PROJECT_GROUPS.map(([dir], i) => [dir, i]));
  const chips = index.map(([l, ps]) => `[${l}](#${l}) (${ps.length})`).join(' · ');
  const sections = index.map(([l, ps]) => {
    const rows = [...ps].sort((a, b) => order[a.dir] - order[b.dir] || a.title.localeCompare(b.title)).map((p) => `| ${link(p)} | ${p.group} | ${cell(p.summary ?? '_no summary_')} |`);
    return `## ${l}\n\n| Project | Status | Goal |\n|---|---|---|\n${rows.join('\n')}`;
  });
  return [chips, ...sections].join('\n\n');
}

export async function projects(hqRoot, { history = false } = {}) {
  const out = [];
  for (const [dir, group] of PROJECT_GROUPS) {
    const abs = path.join(hqRoot, 'projects', dir);
    if (!(await exists(abs))) continue;
    for (const f of (await readdir(abs)).filter((n) => n.endsWith('.md') && n !== 'README.md')) {
      const rel = path.posix.join('projects', dir, f);
      const { fields, body } = frontmatter(await readFile(path.join(abs, f), 'utf8'));
      const title = fields.title || body.match(/^#\s+(.+)$/m)?.[1]?.trim() || f.replace(/\.md$/, '');
      const project = {
        rel,
        dir,
        slug: f.replace(/\.md$/, ''),
        group,
        title,
        summary: fields.summary || null,
        programme: fields.programme || null,
        productline: fields.productline || null,
        labels: listField(fields.labels),
        blocked: fields.blocked || null,
        blockedBy: fields.blocked_by || null,
        started: fields.started || null,
        lastLogged: lastLogged(body),
      };
      if (history) project.history = await projectHistory(hqRoot, rel);
      out.push(project);
    }
  }
  return out;
}

// The project a `programme:` names (by file name, in any status folder), or null.
const programmeOf = (list, p) => (p.programme ? (list.find((x) => x.slug === p.programme) ?? null) : null);

// The GitHub org, for issue references written as `repo#12`.
const orgOf = (hqRoot) => loadConfig({ config: hqRoot }).settings.org.github;

// A `blocked_by:` as a link: a project file name, a path in hq, an issue or PR (`owner/repo#12`), or a URL.
function blockedByLink(list, ref, fromDir, org) {
  if (!ref) return '';
  if (/^https?:\/\//.test(ref)) return `[${cell(ref.replace(/^https?:\/\/(www\.)?/, ''))}](${ref})`;
  const issue = ref.match(/^([\w.-]+)\/([\w.-]+)#(\d+)$/) ?? ref.match(/^([\w.-]+)#(\d+)$/);
  if (issue) {
    const [owner, repo, n] = issue.length === 4 ? issue.slice(1) : [org, issue[1], issue[2]];
    return `[${cell(ref)}](https://github.com/${owner}/${repo}/issues/${n})`;
  }
  const project = list.find((x) => x.slug === ref.replace(/\.md$/, '').split('/').at(-1));
  return project ? `[${cell(project.title)}](${path.posix.relative(fromDir, project.rel)})` : `\`${cell(ref)}\``;
}

// Date columns that make sense for each status, as [heading, value].
function dateColumns(dir, p) {
  const h = p.history ?? { entered: {} };
  const started = p.started || h.entered.active || h.entered.ongoing || null;
  // The Log says when work happened; commits also come from mechanical edits (links fixed across every project),
  // so they only stand in for a project with no dated Log entry.
  const lastWork = p.lastLogged ?? h.revised ?? null;
  switch (dir) {
    case 'active':
    case 'ongoing':
      return [['Started', started], ['Last work', lastWork]];
    case 'blocked':
      return [['Blocked since', h.entered.blocked ?? null]];
    case 'hold':
      return [['Started', started], ['On hold since', h.entered.hold ?? null]];
    case 'ready':
      return [['Proposed', h.created], ['Ready', h.entered.ready ?? null]];
    case 'proposed':
      return [['Proposed', h.created], ['Last revised', h.revised]];
    case 'done':
      return [['Started', started], ['Completed', h.entered.done ?? null]];
    case 'shelved':
      return [['Proposed', h.created], ['Shelved', h.entered.shelved ?? null]];
    default:
      return [];
  }
}

function projectTables(list, fromDir, org) {
  const link = (p) => `[${cell(p.title)}](${path.posix.relative(fromDir, p.rel)})`;
  const programmeCell = (p) => {
    const owner = programmeOf(list, p);
    return owner ? link(owner) : p.programme ? cell(p.programme) : '';
  };
  const byStatus = PROJECT_GROUPS.map(([dir, group]) => {
    const rows = list.filter((p) => p.dir === dir).sort((a, b) => a.title.localeCompare(b.title));
    if (!rows.length) return `## ${group}\n\n_None._`;
    const dates = dateColumns(dir, rows[0]).map(([heading]) => heading);
    const blocked = dir === 'blocked';
    const headings = ['Project', 'Goal', ...(blocked ? ['Blocked on'] : []), ...dates, 'Programme'];
    const table = [
      `| ${headings.join(' | ')} |`,
      `|${headings.map(() => '---').join('|')}|`,
      ...rows.map((p) => {
        const reason = blocked ? [`${cell(p.blocked ?? '_no reason given_')}${p.blockedBy ? ` (${blockedByLink(list, p.blockedBy, fromDir, org)})` : ''}`] : [];
        // Non-breaking hyphens, so a date never wraps in a narrow column.
        const values = dateColumns(dir, p).map(([, v]) => (v ? v.replaceAll('-', '\u2011') : '–'));
        return `| ${[link(p), cell(p.summary ?? '_no summary_'), ...reason, ...values, programmeCell(p)].join(' | ')} |`;
      }),
    ].join('\n');
    // Finished and shelved projects are folded away: the list is about what's moving.
    return COLLAPSED_GROUPS.includes(dir)
      ? `## ${group}\n\n<details>\n<summary>${rows.length} ${group.toLowerCase()} project${rows.length === 1 ? '' : 's'}</summary>\n\n${table}\n\n</details>`
      : `## ${group}\n\n${table}`;
  });
  // Programmes: each owning project with its member projects, whatever their status.
  const owners = [...new Set(list.map((p) => p.programme).filter(Boolean))]
    .map((slug) => list.find((x) => x.slug === slug))
    .filter(Boolean)
    .sort((a, b) => a.title.localeCompare(b.title));
  if (!owners.length) return byStatus.join('\n\n');
  const order = Object.fromEntries(PROJECT_GROUPS.map(([dir], i) => [dir, i]));
  const programmes = owners.map((owner) => {
    const members = list.filter((p) => p.programme === owner.slug).sort((a, b) => order[a.dir] - order[b.dir] || a.title.localeCompare(b.title));
    const rows = [owner, ...members].map((p) => `| ${link(p)}${p === owner ? ' _(programme)_' : ''} | ${p.group} | ${cell(p.summary ?? '_no summary_')} |`);
    return `### ${cell(owner.title)}\n\n| Project | Status | Goal |\n|---|---|---|\n${rows.join('\n')}`;
  });
  return [...byStatus, `## Programmes\n\nProjects grouped by the programme they belong to (\`programme:\` in their frontmatter).\n\n${programmes.join('\n\n')}`].join('\n\n');
}

// ---- capabilities ----

export async function capabilities(hqRoot) {
  const dir = path.join(hqRoot, 'capabilities');
  if (!(await exists(dir))) return [];
  const out = [];
  for (const e of (await readdir(dir, { withFileTypes: true })).filter((x) => x.isDirectory())) {
    const { fields } = frontmatter(await readFile(path.join(dir, e.name, 'README.md'), 'utf8').catch(() => ''));
    const requires = (fields.requires ?? '').split(',').map((x) => x.trim()).filter(Boolean);
    out.push({ id: e.name, rel: `capabilities/${e.name}/README.md`, title: fields.title || e.name, summary: fields.summary || null, status: fields.status || null, requires });
  }
  return out.sort((a, b) => a.title.localeCompare(b.title));
}

function capabilityTable(list, fromDir) {
  const link = (id, file, text) => `[${text}](${path.posix.relative(fromDir, `capabilities/${id}/${file}`)})`;
  return ['| Capability | What it is | Status | Needs | Guides |', '|---|---|---|---|---|',
    ...list.map((c) => `| ${link(c.id, 'README.md', cell(c.title))} | ${cell(c.summary ?? '_no summary_')} | ${c.status ?? ''} | ${
      c.requires.map((r) => link(r, 'README.md', cell(list.find((x) => x.id === r)?.title ?? r))).join(', ')} | ${
      ['setup', 'usage', 'remove'].map((g) => link(c.id, `${g}.md`, g)).join(' · ')} |`)].join('\n');
}

// ---- policies ----

export async function policies(hqRoot) {
  const dir = path.join(hqRoot, 'policies');
  const out = [];
  // Including policies/distributions/: a policy in a subfolder is listed under its `group:` like any other.
  const files = (await readdir(dir, { recursive: true })).map((n) => n.split(path.sep).join('/'));
  for (const f of files.filter((n) => n.endsWith('.md') && path.posix.basename(n) !== 'README.md')) {
    const { fields, body } = frontmatter(await readFile(path.join(dir, f), 'utf8'));
    const title = fields.title || body.match(/^#\s+(.+)$/m)?.[1]?.trim() || path.posix.basename(f, '.md');
    out.push({ rel: `policies/${f}`, title, group: fields.group || null, summary: fields.summary || null });
  }
  return out.sort((a, b) => a.title.localeCompare(b.title));
}

// Policies by group, known groups first. A policy is never dropped: an unknown group gets its own heading
// (named from its id) and one without a group goes under Other. check-hq flags both.
export function policyGroups(list) {
  const ids = [...POLICY_GROUPS.map(([id]) => id), ...new Set(list.map((p) => p.group ?? 'other'))];
  const label = (id) => POLICY_GROUPS.find(([g]) => g === id)?.[1] ?? id.replace(/[-_]/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
  return [...new Set(ids)]
    .map((id) => ({ id, label: label(id), items: list.filter((p) => (p.group ?? 'other') === id) }))
    .filter((g) => g.items.length);
}

function policyTable(items, fromDir) {
  return ['| Policy | What it says |', '|---|---|',
    ...items.map((p) => `| [${cell(p.title)}](${path.posix.relative(fromDir, p.rel)}) | ${cell(p.summary ?? '_no summary_')} |`)].join('\n');
}

function policyTables(list, fromDir) {
  return policyGroups(list).map(({ label, items }) => `## ${label}\n\n${policyTable(items, fromDir)}`).join('\n\n');
}

// ---- product line policy pages ----

// lines/<line>/policies.md: the page every product on a line carries in its docs as docs/developer/policies.md,
// copied in by sync-admin (policies/docs.md), linking the HQ policies that apply on the HQ site. The line's own
// (`group:` is the line's slug) come first, then the general ones, the Python ones where the line ships Python,
// and those for the distributions its products use. Generated: `mise run line-pages` writes them, and check-hq
// flags stale ones. Lists with numbered reference links, not tables, so every line fits the 120 columns of
// policies/project_standards.md.
const PYTHON_DISTRIBUTIONS = ['pypi', 'homeassistant_marketplace_integration'];

// Words joined into lines of at most `width`, every line after the first indented by `indent`.
function wrap(text, width, indent) {
  const out = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (line && line.length + 1 + word.length > width) {
      out.push(line);
      line = indent + word;
    } else line = line ? `${line} ${word}` : word;
  }
  return [...out, line].join('\n');
}

export async function linePolicyPages(hqRoot) {
  const cfg = loadConfig({ config: hqRoot });
  const { org, lines } = cfg.settings;
  const site = org.site_url.replace(/\/$/, '');
  const list = await policies(hqRoot);
  const slug = (p) => p.rel.replace(/^policies\//, '').replace(/\.md$/, '');
  const pages = {};
  for (const [line, def] of Object.entries(lines)) {
    if (def.kind === 'org') continue;
    const products = cfg.products.filter((p) => p.line === line);
    const used = new Set(products.flatMap((p) => p.artefacts.map((a) => a.distribution)));
    const delivered = (p) => p.group === 'distribution' && used.has(path.posix.basename(p.rel, '.md'));
    const python = PYTHON_DISTRIBUTIONS.some((d) => used.has(d));
    const sections = [
      [def.name, list.filter((p) => p.group === line)],
      ['Every product', list.filter((p) => p.group === 'general')],
      ['Python', python ? list.filter((p) => p.group === 'python') : []],
      ['How it is delivered', list.filter(delivered)],
    ].filter(([, items]) => items.length);
    const linked = sections.flatMap(([, items]) => items);
    const ref = (p) => linked.indexOf(p) + 1;
    const item = (p) => wrap(`- [${p.title}][${ref(p)}]${p.summary ? `: ${p.summary}` : ''}`, 120, '  ');
    pages[`lines/${line}/policies.md`] = [
      '---',
      'title: Policies and Standards',
      'icon: material/scale-balance',
      'description: >-',
      '  The policies and standards this product is built to, consistent with the product line and',
      `  ${org.name}, administered by HQ.`,
      '---',
      '',
      `<!-- Generated in ${org.github}/${org.hq_repo ?? 'hq'} from its policies (lines/${line}/policies.md)`,
      '     and copied in by sync-admin: change the policies there, never this page. -->',
      '',
      '# Policies and Standards',
      '',
      wrap(`Every ${org.name} product is built to the policies kept at [${org.name} HQ][policies], where each is ` +
        `explained in full. These are the ones that apply to ${def.name} products.`, 120, ''),
      '',
      ...sections.map(([heading, items]) => `## ${heading}\n\n${items.map(item).join('\n')}\n`),
      `[policies]: ${site}/policies/`,
      ...linked.map((p) => `[${ref(p)}]: ${site}/policies/${slug(p)}/`),
      '',
    ].join('\n');
  }
  return pages;
}

// lines/<line>/agents.md: the block every product repo's AGENTS.md opens with, between the hq:begin and hq:end markers,
// copied in by sync-admin (policies/agent_instructions.md). It points agents at HQ: the policies a change to a product
// touches most (Development and Design, then the line's own), what belongs in AGENTS.md, and the line's strategy.
// Short on purpose: it's in every session's context in every repo. Lines of kind "org" get one too (agent-plugins,
// .github); sync-admin leaves hq and hq-private out.
export const AGENTS_BEGIN = '<!-- hq:begin -->';
export const AGENTS_END = '<!-- hq:end -->';

export async function lineAgentBlocks(hqRoot) {
  const { org, lines } = loadConfig({ config: hqRoot }).settings;
  const site = org.site_url.replace(/\/$/, '');
  const list = await policies(hqRoot);
  const bySlug = (s) => list.find((p) => p.rel === `policies/${s}.md`);
  const slug = (p) => p.rel.replace(/^policies\//, '').replace(/\.md$/, '');
  const item = (p) => wrap(`- [${p.title}](${site}/policies/${slug(p)}/)${p.summary ? `: ${p.summary}` : ''}`, 120, '  ');
  const blocks = {};
  for (const [line, def] of Object.entries(lines)) {
    const isOrg = def.kind === 'org';
    const own = isOrg ? [] : list.filter((p) => p.group === line);
    const first = ['development', 'design', 'agent_instructions'].map(bySlug).filter(Boolean);
    const strategy = (await exists(path.join(hqRoot, 'strategies', `${line}.md`)))
      ? ` the [${def.name} strategy](${site}/strategies/${line}/) for where the line is heading, and` : '';
    const where = isOrg ? `one of the ${org.name} organisation's own` : `a ${org.name} product on the [${def.name} line](${site}/lines/${line}/)`;
    blocks[`lines/${line}/agents.md`] = [
      AGENTS_BEGIN,
      `<!-- Generated in ${org.github}/${org.hq_repo ?? 'hq'} (lines/${line}/agents.md) and copied in by sync-admin: change it there, never here. -->`,
      '',
      wrap(`This repo is ${where}, run from [${org.name} HQ](${site}/). HQ's policies are the rules here, and this file ` +
        'adds only what is particular to the repo. Read the policies a task touches before starting it:', 120, ''),
      '',
      ...[...first, ...own].map(item),
      wrap(`- See also${strategy} [every policy](${site}/policies/).`, 120, '  '),
      // A blank line before the end marker, as oxfmt (the Node repos' formatter) writes it, so the block round-trips
      '',
      AGENTS_END,
      '',
    ].join('\n');
  }
  return blocks;
}

// lines/commands/<stack>.md: the standard commands of one stack, from the tables under policies/development.md's
// "### Python, with uv" and "### Node, with npm" headings, for sync-admin to put at the end of HQ's block in each
// repo's AGENTS.md (the stack by its lock file: uv.lock or package-lock.json). In the repo, so a contributor in a fork
// has them without reaching HQ.
const STACKS = [['python', 'Python, with uv'], ['node', 'Node, with npm']];

export async function stackCommandBlocks(hqRoot) {
  const { org } = loadConfig({ config: hqRoot }).settings;
  const site = org.site_url.replace(/\/$/, '');
  const text = await readFile(path.join(hqRoot, 'policies', 'development.md'), 'utf8');
  const blocks = {};
  for (const [stack, heading] of STACKS) {
    const at = text.indexOf(`### ${heading}\n`);
    if (at < 0) throw new Error(`policies/development.md: no "### ${heading}" heading`);
    const rest = text.slice(at).split('\n').slice(1);
    const end = rest.findIndex((l, i) => i > 0 && /^#/.test(l));
    const rows = (end < 0 ? rest : rest.slice(0, end))
      .filter((l) => l.startsWith('|') && !/^\|\s*(Job|-)/.test(l))
      .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
    blocks[`lines/commands/${stack}.md`] = [
      wrap(`Standard commands ([Development](${site}/policies/development/#standard-commands)); below, this file lists ` +
        'any that differ:', 120, ''),
      '',
      ...rows.map(([job, cmd]) => wrap(`- ${job}: ${cmd}`, 120, '  ')),
      '',
    ].join('\n');
  }
  return blocks;
}

// ---- processes ----

// Heading anchor as the site renders it (github-slugger rules).
function anchor(heading) {
  return heading.replace(/`/g, '').toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
}

// Every agent process entry (a heading naming a `/skill`) in the cadence files, with its fields.
export async function processes(hqRoot) {
  const out = [];
  for (const [cadence, cadenceLabel] of CADENCES) {
    const file = path.join(hqRoot, 'processes', `${cadence}.md`);
    if (!(await exists(file))) continue;
    let parent = null;
    let entry = null;
    for (const line of (await readFile(file, 'utf8')).split('\n')) {
      const h = line.match(/^(#{2,})\s+(.+?)\s*$/);
      if (h) {
        const skill = h[2].match(/`\/([\w-]+)`/)?.[1];
        if (!skill) {
          if (h[1].length === 2) parent = h[2];
          entry = null;
          continue;
        }
        const parts = h[2].split(/\s+[—-]\s+/).filter((p) => !p.includes('`/'));
        const [day, name] = parts.length > 1 ? [parts[0], parts[1]] : [h[1].length > 2 ? parent : null, parts[0]];
        entry = { cadence, cadenceLabel, rel: `processes/${cadence}.md`, anchor: anchor(h[2]), skill, name, day, fields: {} };
        out.push(entry);
        continue;
      }
      const f = entry && line.match(/^- \*\*([\w ]+):\*\*\s*(.*)$/);
      if (f) entry.fields[f[1].toLowerCase()] = f[2].trim();
    }
  }
  for (const e of out) e.who = e.fields.who?.match(/^[\w-]+/)?.[0] ?? null;
  return out;
}

// The Environment column appears only if some entry sets one (the default environment is in processes/README.md).
function scheduleTable(list, fromDir, models = {}) {
  const envs = list.some((e) => e.fields.environment);
  const rows = list.map((e) => {
    const when = e.fields.when ? [e.day, e.fields.when].filter(Boolean).join(', ') : '_not scheduled_';
    const link = `${path.posix.relative(fromDir, e.rel)}#${e.anchor}`;
    const env = envs ? ` ${cell(e.fields.environment ?? 'default')} |` : '';
    const routine = e.fields.routine ? e.fields.routine.replace(/`/g, '') : e.cadence === ON_EVENT ? (e.fields['started by']?.replace(/`/g, '') ?? 'by hand') : routineName(e);
    const model = e.skill ? modelLabel(processModel(e, models)) : '';
    return `| [${cell(e.name)}](${link}) | \`/${e.skill}\` | ${e.cadenceLabel} | ${cell(when)} | ${e.who ?? ''} | ${cell(routine)} | ${model} |${env}`;
  });
  const head = envs
    ? ['| Process | Skill | Cadence | When | Who | Routine | Model | Environment |', '|---|---|---|---|---|---|---|---|']
    : ['| Process | Skill | Cadence | When | Who | Routine | Model |', '|---|---|---|---|---|---|---|'];
  return [...head, ...rows].join('\n');
}

// ---- personas and models ----

// A persona's model is a default, like a job grade: `model:` (and optionally `effort:`) in .claude/agents/<name>.md.
// A process entry overrides it with **Model:** <model>[, <effort> effort], e.g. "opus, high effort"; <model> is one
// of Claude Code's aliases, or another provider's model written "<name> (<provider>)" (processes/README.md).
export const MODELS = ['haiku', 'sonnet', 'opus'];
export const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];

// "opus, high effort" -> { model: 'opus', effort: 'high' }; null when the text doesn't say.
export function parseModel(text) {
  if (!text) return null;
  const [name, ...rest] = text.split(',').map((x) => x.trim());
  const effort = rest.join(' ').match(/^(\w+) effort$/)?.[1] ?? null;
  return { model: MODELS.includes(name.toLowerCase()) ? name.toLowerCase() : name, effort, rest: rest.join(', ') };
}

const modelLabel = (m) => {
  if (!m?.model) return '';
  const name = MODELS.includes(m.model) ? m.model[0].toUpperCase() + m.model.slice(1) : m.model;
  return m.effort ? `${name}, ${m.effort} effort` : name;
};

// Each persona in .claude/agents/ with its default model: { name: { model, effort } }.
export async function personas(hqRoot) {
  const dir = path.join(hqRoot, '.claude', 'agents');
  if (!(await exists(dir))) return {};
  const out = {};
  for (const f of (await readdir(dir)).filter((x) => x.endsWith('.md'))) {
    const { fields } = frontmatter(await readFile(path.join(dir, f), 'utf8'));
    out[f.replace(/\.md$/, '')] = { model: fields.model ?? null, effort: fields.effort ?? null };
  }
  return out;
}

// The model a process runs on: its **Model:** where it sets one, otherwise its persona's default. An override that
// names only the model keeps the persona's effort only if the model is the same.
export function processModel(e, models) {
  const own = parseModel(e.fields.model);
  const persona = models[e.who] ?? { model: null, effort: null };
  if (!own) return persona;
  return { model: own.model, effort: own.effort ?? (own.model === persona.model ? persona.effort : null) };
}

// Every routine is named for its persona and period (processes/README.md, "Scheduling").
export const routineName = (e) => `hq: ${e.who} - ${e.cadence}`;

// The processes of a persona that override its default model, as "; <process> on <model>, ...", or nothing.
function overridesList(list, persona, models, fromDir) {
  const mine = list.filter((e) => e.who === persona && e.fields.model);
  if (!mine.length) return '';
  return `; ${mine.map((e) => `[${e.name}](${path.posix.relative(fromDir, e.rel)}) on ${modelLabel(processModel(e, models))}`).join(', ')}`;
}

function runsList(list, persona, fromDir) {
  const mine = list.filter((e) => e.who === persona);
  if (!mine.length) return '_none_';
  return mine.map((e) => `[${e.name}](${path.posix.relative(fromDir, e.rel)}) (${e.cadence === ON_EVENT ? 'on event' : e.cadence})`).join(', ');
}

// ---- OpenCode ----

// OpenCode reads skills from .claude/skills/ but not personas from .claude/agents/, and ignores a skill's `context: fork`
// and `agent:`. So both are generated for it: .opencode/agents/<persona>.md, and .opencode/commands/<skill>.md, which
// runs the skill as its persona, on its process's model, in a session of its own. { path: text }.
const OPENCODE_PROVIDER = 'claude-agent';
const OPENCODE_DIRS = ['.opencode/agents', '.opencode/commands'];
const opencodeModel = ({ model, effort }) => `${OPENCODE_PROVIDER}/${model}${effort ? `#${effort}` : ''}`;

export async function opencodeFiles(hqRoot) {
  const out = {};
  const models = await personas(hqRoot);
  const page = (fields, source, body) =>
    `---\n# Generated from ${source} (mise run opencode): change it there, never here.\n${Object.entries(fields)
      .map(([k, v]) => `${k}: ${typeof v === 'string' ? JSON.stringify(v) : v}`).join('\n')}\n---\n\n${body.trim()}\n`;
  for (const [name, model] of Object.entries(models)) {
    const source = `.claude/agents/${name}.md`;
    const { fields, body } = frontmatter(await readFile(path.join(hqRoot, source), 'utf8'));
    // `all`: started as a session of its own, or as another's subagent. The researcher only gathers for others.
    const mode = name === 'researcher' ? 'subagent' : 'all';
    out[`.opencode/agents/${name}.md`] = page({ description: fields.description ?? '', mode, model: opencodeModel(model) }, source, body);
  }
  for (const e of await processes(hqRoot)) {
    const source = `.claude/skills/${e.skill}/SKILL.md`;
    const model = processModel(e, models);
    // Another provider's model, "<name> (<provider>)", has no OpenCode ID to give: the persona's own is used.
    const known = MODELS.includes(model.model) ? { model: opencodeModel(model) } : {};
    if (!(e.who in models) || !(await exists(path.join(hqRoot, source)))) continue; // check-hq says so
    out[`.opencode/commands/${e.skill}.md`] = page(
      { description: `${e.name}, as ${e.who}`, agent: e.who, ...known, subagent: true },
      `${source} and ${e.rel}`,
      `Load the \`${e.skill}\` skill and carry it out.\n\n$ARGUMENTS`,
    );
  }
  return out;
}

// Generated files for a persona or process that has gone: [path].
export async function staleOpencodeFiles(hqRoot, files) {
  const out = [];
  for (const dir of OPENCODE_DIRS) {
    if (!(await exists(path.join(hqRoot, dir)))) continue;
    for (const f of await readdir(path.join(hqRoot, dir))) if (!(`${dir}/${f}` in files)) out.push(`${dir}/${f}`);
  }
  return out;
}

// ---- section list pages ----

// The generated body of a section's index page on the site, under its intro and "How it works" button.
export async function listPage(section, hqRoot) {
  const fromDir = section;
  if (section === 'projects') return projectTables(await projects(hqRoot, { history: true }), fromDir, orgOf(hqRoot));
  if (section === 'processes') return scheduleTable(await processes(hqRoot), fromDir, await personas(hqRoot));
  if (section === 'policies') return policyTables(await policies(hqRoot), fromDir);
  if (section === 'capabilities') return capabilityTable(await capabilities(hqRoot), fromDir);
  throw new Error(`no list page for ${section}`);
}

// ---- expansion ----

// Expand the markers in one doc. `rel` is the doc's path in hq, for relative links.
export async function expandGenerated(body, rel, hqRoot) {
  if (!body.includes('<!-- hq:')) return body;
  const fromDir = path.posix.dirname(rel);
  const procs = await processes(hqRoot);
  const models = await personas(hqRoot);
  const projectList = body.includes('<!-- hq:generated projects -->') ? await projects(hqRoot, { history: true }) : [];
  const distributionList = body.includes('<!-- hq:generated distributions -->')
    ? (await policies(hqRoot)).filter((p) => p.rel.startsWith('policies/distributions/')) : [];
  return body
    .replace(/<!-- hq:generated distributions -->/g, () => policyTable(distributionList, fromDir))
    .replace(/<!-- hq:generated projects -->/g, () => projectTables(projectList, fromDir, orgOf(hqRoot)))
    .replace(/<!-- hq:generated schedule -->/g, () => scheduleTable(procs, fromDir, models))
    .replace(/<!-- hq:runs ([\w-]+) -->/g, (_, persona) => runsList(procs, persona, fromDir))
    .replace(/<!-- hq:model ([\w-]+) -->/g, (_, persona) => modelLabel(models[persona]) || '_not set_')
    .replace(/<!-- hq:overrides ([\w-]+) -->/g, (_, persona) => overridesList(procs, persona, models, fromDir));
}

// ---- checks ----

// Every workflow in hq and hq-private is named in processes/ and every workflow named there exists
// (policies/skills.md). Shared admin workflows are left out: admin/ is their source. hq-private's are checked only
// where its checkout has them (the site build's doesn't).
async function checkWorkflows(hqRoot) {
  const problems = [];
  const dir = path.join(hqRoot, 'processes');
  const docs = Object.fromEntries(
    await Promise.all((await readdir(dir)).filter((f) => f.endsWith('.md')).map(async (f) => [f, await readFile(path.join(dir, f), 'utf8')])),
  );
  const privateRoot = path.resolve(process.env.HQ_PRIVATE ?? path.join(hqRoot, '..', 'hq-private'));
  for (const [prefix, root] of [['', hqRoot], ['hq-private/', privateRoot]]) {
    const folder = path.join(root, '.github', 'workflows');
    if (!(await exists(folder))) continue;
    const named = new Set();
    for (const [f, text] of Object.entries(docs)) {
      for (const [, repo, file] of text.matchAll(/`(hq-private\/)?\.github\/workflows\/([\w.-]+\.ya?ml)`/g)) {
        if ((repo ?? '') !== prefix) continue;
        named.add(file);
        if (!(await exists(path.join(folder, file)))) problems.push(`processes/${f}: workflow ${prefix}.github/workflows/${file} doesn't exist`);
      }
    }
    for (const file of (await readdir(folder)).filter((f) => /\.ya?ml$/.test(f))) {
      const text = await readFile(path.join(folder, file), 'utf8');
      if (named.has(file) || file.startsWith('reusable-') || /^# Managed by .*admin\/sync-admin\.sh/.test(text)) continue;
      problems.push(`${prefix}.github/workflows/${file}: not in any process (processes/)`);
    }
  }
  return problems;
}

// Each folder in capabilities/ has its four files and complete frontmatter (capabilities/README.md).
const CAPABILITY_STATUSES = ['active', 'trial', 'retired'];
// They're general: anything that belongs to one owner's set-up fails (the image's own `openchamber` user isn't).
const LOCAL_DETAILS = [
  [/\b(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b/, 'a private IP address'],
  [/\b[a-z0-9-]+\.(?:lan|internal|home\.arpa|local(?![\w./-]))\b/i, 'a local host name'],
  [/\/(?:home|Users)\/(?!openchamber\b)[a-z]\w*/, "a user's home directory (write ~)"],
  [/\b[\w.%+-]+@[\w-]+\.[\w.-]*[a-z]\b/i, 'an email address'],
];
async function checkCapabilities(hqRoot) {
  const problems = [];
  const dir = path.join(hqRoot, 'capabilities');
  if (!(await exists(dir))) return problems;
  const ids = (await readdir(dir, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name);
  const { org } = loadConfig(hqRoot).settings;
  const own = [...(org.maintainers ?? []), new URL(org.site_url).hostname.replace(/^[^.]+\./, '')];
  for (const f of (await readdir(dir, { recursive: true, withFileTypes: true })).filter((e) => e.isFile())) {
    const file = path.join(f.parentPath, f.name);
    const text = await readFile(file, 'utf8');
    const found = LOCAL_DETAILS.filter(([re]) => re.test(text)).map(([re, what]) => `${what}: ${text.match(re)[0]}`);
    found.push(...own.filter((o) => text.toLowerCase().includes(o.toLowerCase())).map((o) => `the owner's own: ${o}`));
    for (const x of found) problems.push(`${path.relative(hqRoot, file)}: capabilities are general, but this has ${x}`);
  }
  for (const id of ids) {
    const where = `capabilities/${id}`;
    for (const f of ['README.md', 'setup.md', 'usage.md', 'remove.md']) if (!(await exists(path.join(dir, id, f)))) problems.push(`${where}: no ${f}`);
    const { fields } = frontmatter(await readFile(path.join(dir, id, 'README.md'), 'utf8').catch(() => ''));
    for (const f of ['title', 'summary', 'checked']) if (!fields[f]) problems.push(`${where}/README.md: no ${f}: in frontmatter`);
    if (!CAPABILITY_STATUSES.includes(fields.status)) problems.push(`${where}/README.md: status: should be one of ${CAPABILITY_STATUSES.join(', ')}`);
    for (const r of (fields.requires ?? '').split(',').map((x) => x.trim()).filter(Boolean)) {
      if (!ids.includes(r)) problems.push(`${where}/README.md: requires: "${r}" isn't a capability`);
    }
  }
  return problems;
}

// Mechanical consistency checks: each returns a list of problems, empty when all is well.
export async function checkHq(hqRoot) {
  const problems = [];
  const procs = await processes(hqRoot);
  const models = await personas(hqRoot);
  const skillsDir = path.join(hqRoot, '.claude', 'skills');
  const agentsDir = path.join(hqRoot, '.claude', 'agents');
  const skills = (await exists(skillsDir)) ? await readdir(skillsDir) : [];

  for (const e of procs) {
    const where = `${e.rel} "${e.name}"`;
    const skillFile = path.join(skillsDir, e.skill, 'SKILL.md');
    if (!(await exists(skillFile))) {
      problems.push(`${where}: no skill .claude/skills/${e.skill}/SKILL.md`);
      continue;
    }
    const { fields } = frontmatter(await readFile(skillFile, 'utf8'));
    if (fields.name && fields.name !== e.skill) problems.push(`${where}: skill frontmatter name is "${fields.name}", not "${e.skill}"`);
    if (!e.who) problems.push(`${where}: no **Who:**`);
    else if (!(await exists(path.join(agentsDir, `${e.who}.md`)))) problems.push(`${where}: **Who:** ${e.who} is not a persona in .claude/agents/`);
    else if (fields.agent && fields.agent !== e.who) problems.push(`${where}: **Who:** is ${e.who} but the skill runs as agent: ${fields.agent}`);
    if (!e.fields.when) problems.push(`${where}: no **When:** (${e.cadence === ON_EVENT ? 'the event' : 'UTC time'}), so it has no routine`);
    else if (e.cadence !== ON_EVENT && !/\d{2}:\d{2} UTC/.test(e.fields.when)) problems.push(`${where}: **When:** has no UTC time`);
    // Another process that starts this one, as a subagent in its own routine.
    const starter = e.fields['started by']?.match(/\/([\w-]+)/)?.[1];
    if (e.fields['started by'] && !procs.some((p) => p.skill === starter)) problems.push(`${where}: **Started by:** doesn't name a process's skill`);
    if (!e.fields.report) problems.push(`${where}: no **Report:** visibility`);
    // A report file is rolling (one current.md) or a snapshot (dated files): say which, and keep Output and the
    // skill in line with it. The site itself, raw data and "none" aren't report files.
    // Reports are public, in hq's reports/; one goes in hq-private only as private data, with the reason given
    // (processes/README.md).
    const report = e.fields.report ?? '';
    if (/^(public|private)/.test(report) && !/\((it is|raw data)/.test(report)) {
      const kind = report.match(/;\s*(rolling|snapshot)\s*$/)?.[1];
      const inPrivate = /hq-private\/reports\//.test(e.fields.output ?? '');
      const area = e.fields.output?.match(/`(?:hq-private\/)?reports\/([\w-]+)\//)?.[1];
      const root = inPrivate ? 'hq-private/reports' : 'reports';
      const skillText = await readFile(skillFile, 'utf8');
      if (report.startsWith('private') && !/^private \([^)]+\)/.test(report)) problems.push(`${where}: a private report says why: **Report:** private (<reason>)`);
      if (report.startsWith('private') && area && !inPrivate) problems.push(`${where}: a private report's **Output:** is in hq-private/reports/`);
      if (report.startsWith('public') && inPrivate) problems.push(`${where}: a public report's **Output:** is in hq's reports/, not hq-private`);
      if (!kind) problems.push(`${where}: **Report:** doesn't end "; rolling" or "; snapshot"`);
      else if (kind === 'rolling') {
        if (!area || !e.fields.output.includes(`reports/${area}/current.md`)) problems.push(`${where}: a rolling report's **Output:** is ${root}/<area>/current.md`);
        else if (!skillText.includes(`reports/${area}/current.md`)) problems.push(`${where}: rolling, but the skill doesn't write reports/${area}/current.md`);
        else if (new RegExp(`reports/${area}/YYYY`).test(skillText)) problems.push(`${where}: rolling, but the skill still names a dated reports/${area}/ file`);
      } else if (area && e.fields.output.includes('current.md')) problems.push(`${where}: a snapshot report's **Output:** names current.md`);
    }
  }
  // A shared routine's name is its persona's, at one of the cadences.
  for (const e of procs.filter((p) => p.fields.routine)) {
    const names = CADENCES.map(([cadence]) => routineName({ ...e, cadence }));
    if (!names.includes(e.fields.routine.replace(/`/g, ''))) problems.push(`${e.rel} "${e.name}": **Routine:** should be named hq: ${e.who} - <period>`);
  }
  problems.push(...(await checkWorkflows(hqRoot)));

  // Processes sharing a routine run as one persona at one time.
  const byRoutine = {};
  for (const e of procs.filter((p) => p.fields.routine)) (byRoutine[e.fields.routine] ??= []).push(e);
  for (const [routine, list] of Object.entries(byRoutine)) {
    const who = new Set(list.map((e) => e.who));
    const time = new Set(list.map((e) => e.fields.when?.match(/\d{2}:\d{2} UTC/)?.[0]));
    if (who.size > 1) problems.push(`routine ${routine}: processes with different personas (${[...who].join(', ')})`);
    if (time.size > 1) problems.push(`routine ${routine}: processes with different start times (${[...time].join(', ')})`);
    const runOn = new Set(list.map((e) => modelLabel(processModel(e, models))));
    if (runOn.size > 1) problems.push(`routine ${routine}: processes on different models (${[...runOn].join('; ')}); split the routine or align **Model:**`);
  }

  // Every persona has a default model, which a process may override (processes/README.md, "Scheduling").
  for (const [name, { model, effort }] of Object.entries(models)) {
    if (!model) problems.push(`.claude/agents/${name}.md: no model: (one of ${MODELS.join(', ')})`);
    else if (!MODELS.includes(model)) problems.push(`.claude/agents/${name}.md: model: ${model} isn't one of ${MODELS.join(', ')}`);
    if (effort && !EFFORTS.includes(effort)) problems.push(`.claude/agents/${name}.md: effort: ${effort} isn't one of ${EFFORTS.join(', ')}`);
  }
  for (const e of procs.filter((p) => p.fields.model)) {
    const m = parseModel(e.fields.model);
    const where = `${e.rel} "${e.name}"`;
    if (m.rest && !m.effort) problems.push(`${where}: **Model:** is "<model>[, <effort> effort]", not "${e.fields.model}"`);
    else if (m.effort && !EFFORTS.includes(m.effort)) problems.push(`${where}: **Model:** effort ${m.effort} isn't one of ${EFFORTS.join(', ')}`);
    if (!MODELS.includes(m.model) && !/\(.+\)$/.test(m.model)) problems.push(`${where}: **Model:** ${m.model} isn't one of ${MODELS.join(', ')}, or "<name> (<provider>)"`);
    const d = models[e.who];
    if (d && d.model === m.model && (m.effort ?? d.effort) === d.effort) problems.push(`${where}: **Model:** is the same as ${e.who}'s default; drop it`);
  }

  const used = new Set(procs.map((e) => e.skill));
  for (const s of skills) {
    if (!used.has(s) && (await exists(path.join(skillsDir, s, 'SKILL.md')))) problems.push(`.claude/skills/${s}: not in any cadence file`);
  }

  const projectList = await projects(hqRoot);
  for (const p of projectList) {
    if (!p.summary) problems.push(`${p.rel}: no summary: in frontmatter`);
    if (p.programme && !programmeOf(projectList, p)) problems.push(`${p.rel}: programme: "${p.programme}" isn't a project file name`);
    if (p.programme === p.slug) problems.push(`${p.rel}: programme: names itself`);
    for (const l of p.labels) if (!/^[a-z0-9][a-z0-9-]*$/.test(l)) problems.push(`${p.rel}: label "${l}" isn't lower-case letters, digits and hyphens`);
    // A blocked project says why, and may say on what; nothing outside blocked/ says it's blocked.
    if (p.dir === 'blocked' && !p.blocked) problems.push(`${p.rel}: blocked projects need a blocked: reason in frontmatter`);
    if (p.dir !== 'blocked' && (p.blocked || p.blockedBy)) problems.push(`${p.rel}: has blocked: or blocked_by: but isn't in projects/blocked/`);
    const ref = p.blockedBy;
    if (ref && !/^https?:\/\//.test(ref) && !/^([\w.-]+\/)?[\w.-]+#\d+$/.test(ref)) {
      const known = projectList.some((x) => x.slug === ref.replace(/\.md$/, '').split('/').at(-1)) || (await exists(path.join(hqRoot, ref)));
      if (!known) problems.push(`${p.rel}: blocked_by: "${ref}" isn't a project, a file in hq, an issue (repo#12) or a URL`);
    }
  }
  for (const [slug, n] of Object.entries(Object.groupBy(projectList, (p) => p.slug)).map(([k, v]) => [k, v.length])) {
    if (n > 1) problems.push(`projects: ${slug}.md is in ${n} status folders`);
  }
  // Every project is in one of the status folders: a file or folder anywhere else isn't listed on the site.
  const projectDirs = PROJECT_GROUPS.map(([dir]) => dir);
  for (const ent of await readdir(path.join(hqRoot, 'projects'), { withFileTypes: true })) {
    if (ent.isDirectory() ? !projectDirs.includes(ent.name) : ent.name.endsWith('.md') && ent.name !== 'README.md') {
      problems.push(`projects/${ent.name}: not in a status folder (${projectDirs.join(', ')})`);
    }
  }
  const groups = POLICY_GROUPS.map(([id]) => id);
  for (const p of await policies(hqRoot)) {
    if (!p.summary) problems.push(`${p.rel}: no summary: in frontmatter`);
    if (!groups.includes(p.group)) problems.push(`${p.rel}: group: should be one of ${groups.join(', ')}`);
  }

  // hq.toml, products.toml and community.toml, through hq-stats' loader, which already fails on a product in an
  // unknown line, a repo in two products, a bad slug or lifecycle.
  let cfg;
  try {
    cfg = loadConfig({ config: hqRoot, warn: (m) => problems.push(m) });
  } catch (err) {
    problems.push(`products: ${err.message}`);
    return problems;
  }
  const settings = cfg.settings;
  const lineIds = new Set(cfg.lines.map((l) => l.id));
  const platformIds = new Set(Object.keys(settings.platforms ?? {}));
  const distributions = new Set(Object.keys(settings.distributions ?? {}));
  const productIds = new Set(cfg.products.map((p) => p.id));

  // Each distribution policy is named for its distribution (policies/distributions/README.md).
  for (const p of await policies(hqRoot)) {
    const id = p.rel.match(/^policies\/distributions\/(.+)\.md$/)?.[1];
    if (id && !distributions.has(id)) problems.push(`${p.rel}: "${id}" isn't in hq.toml [distributions]`);
  }

  // Platforms named anywhere are in [platforms], and so is what each builds on.
  for (const l of cfg.lines) {
    for (const pl of l.platforms) if (!platformIds.has(pl)) problems.push(`hq.toml [lines.${l.id}]: platform "${pl}" isn't in [platforms]`);
  }
  for (const [id, pl] of Object.entries(settings.platforms ?? {})) {
    for (const b of [pl.builds_on ?? []].flat()) if (!platformIds.has(b)) problems.push(`hq.toml [platforms.${id}]: builds_on "${b}" isn't in [platforms]`);
  }
  // GoatCounter codes: the site code GoatCounter allows, and no two products counting to the same site.
  const codes = {};
  for (const p of cfg.products) {
    for (const pl of p.platforms) if (!platformIds.has(pl)) problems.push(`products.toml [${p.id}]: platform "${pl}" isn't in hq.toml [platforms]`);
    for (const a of p.artefacts) {
      if (!distributions.has(a.distribution)) problems.push(`products.toml [${p.id}]: artefact ${a.name}'s distribution "${a.distribution}" isn't in hq.toml [distributions]`);
      if (a.goatcounter == null) continue;
      if (!/^[a-z0-9][a-z0-9-]*$/.test(a.goatcounter)) problems.push(`products.toml [${p.id}]: goatcounter "${a.goatcounter}" isn't a GoatCounter site code`);
      if (codes[a.goatcounter]) problems.push(`products.toml: goatcounter "${a.goatcounter}" used by both ${codes[a.goatcounter]} and ${p.id}`);
      codes[a.goatcounter] = p.id;
    }
  }
  for (const w of settings.security_watch ?? []) {
    if (!lineIds.has(w.area)) problems.push(`hq.toml [[security_watch]] ${w.package}: area "${w.area}" isn't a line`);
  }

  // Community entries: complete, and extending one of the org's own products.
  for (const e of cfg.community) {
    const where = `community.toml [${e.id}]`;
    if (e.line && !lineIds.has(e.line)) problems.push(`${where}: line "${e.line}" isn't in hq.toml [lines]`);
    if (e.kind === 'blog') {
      for (const field of ['url', 'author']) if (!e[field]) problems.push(`${where}: no ${field}`);
      continue;
    }
    if (e.kind !== 'project') problems.push(`${where}: kind "${e.kind}" isn't project or blog`);
    for (const field of ['repo', 'author', 'extends']) if (!e[field]) problems.push(`${where}: no ${field}`);
    if (e.repo && !/^[\w.-]+\/[\w.-]+$/.test(e.repo)) problems.push(`${where}: repo should be owner/name`);
    if (e.extends && !productIds.has(e.extends)) problems.push(`${where}: extends "${e.extends}", which isn't in products.toml`);
    if (e.relation && !['extends', 'collaborates', 'recommended'].includes(e.relation)) problems.push(`${where}: relation "${e.relation}" isn't extends, collaborates or recommended`);
    for (const a of e.artefacts) {
      if (!distributions.has(a.distribution)) problems.push(`${where}: artefact ${a.name}'s distribution "${a.distribution}" isn't in hq.toml [distributions]`);
    }
  }

  // Assignments: every provider well formed and third-party ones pinned; every skill has exactly one. A provider belongs
  // to a capability (capabilities/README.md): HQ itself for its own skills, or the one a third-party skill came with.
  const KINDS = ['hq', 'gh-aw', 'skill', 'action', 'service'];
  const STATUSES = ['active', 'trial', 'candidate'];
  const capabilityIds = (await readdir(path.join(hqRoot, 'capabilities'), { withFileTypes: true }).catch(() => []))
    .filter((e) => e.isDirectory()).map((e) => e.name);
  if (settings.capabilities) problems.push('hq.toml: [capabilities] is now [assignments]');
  const providedBy = {};
  for (const [id, job] of Object.entries(settings.assignments ?? {})) {
    const where = `hq.toml [assignments.${id}]`;
    if (!Array.isArray(job.providers) || !job.providers.length) {
      problems.push(`${where}: no providers`);
      continue;
    }
    for (const p of job.providers) {
      if (!KINDS.includes(p.kind)) problems.push(`${where}: kind "${p.kind}" isn't one of ${KINDS.join(', ')}`);
      if (!p.ref) problems.push(`${where}: a ${p.kind} provider has no ref`);
      if (p.status && !STATUSES.includes(p.status)) problems.push(`${where}: status "${p.status}" isn't one of ${STATUSES.join(', ')}`);
      if (['skill', 'gh-aw'].includes(p.kind) && !p.capability) problems.push(`${where}: a ${p.kind} provider names its capability`);
      if (p.capability && !capabilityIds.includes(p.capability)) problems.push(`${where}: capability "${p.capability}" isn't a folder in capabilities/`);
      if (p.kind === 'hq' && p.ref) {
        if (!skills.includes(p.ref)) problems.push(`${where}: hq provider "${p.ref}" isn't a skill in .claude/skills`);
        (providedBy[p.ref] ??= []).push(id);
      }
      // Third-party code runs pinned, so a change to it reaches us only when we move the pin. The org's own
      // shared workflows are pinned by their callers instead (admin/README.md).
      const ownWorkflow = p.ref?.startsWith(`${settings.org.github}/${settings.org.hq_repo ?? 'hq'}/`);
      if (['gh-aw', 'skill', 'action'].includes(p.kind) && p.ref && !ownWorkflow && !/@[\w.-]+$/.test(p.ref)) {
        problems.push(`${where}: ${p.kind} provider "${p.ref}" isn't pinned (@version or @sha)`);
      }
      if (p.kind === 'gh-aw' && p.ref && !/^[\w.-]+\/[\w.-]+\/.+\.md@[0-9a-f]{40}$/.test(p.ref)) {
        problems.push(`${where}: gh-aw provider should be owner/repo/path.md@<full sha>`);
      }
    }
  }
  if (settings.assignments) {
    for (const s of skills) {
      if (!(await exists(path.join(skillsDir, s, 'SKILL.md')))) continue;
      const jobs = providedBy[s] ?? [];
      if (jobs.length !== 1) problems.push(`.claude/skills/${s}: hq provider of ${jobs.length ? jobs.join(', ') : 'no assignment'} in hq.toml (should be one)`);
    }
  }

  for (const [rel, text] of Object.entries(await linePolicyPages(hqRoot))) {
    if ((await readFile(path.join(hqRoot, rel), 'utf8').catch(() => null)) !== text)
      problems.push(`${rel}: out of date with policies/ (mise run line-pages)`);
  }
  for (const [rel, text] of Object.entries({ ...(await lineAgentBlocks(hqRoot)), ...(await stackCommandBlocks(hqRoot)) })) {
    if ((await readFile(path.join(hqRoot, rel), 'utf8').catch(() => null)) !== text)
      problems.push(`${rel}: out of date with policies/ (mise run line-pages)`);
  }

  problems.push(...(await checkCapabilities(hqRoot)));

  const opencode = await opencodeFiles(hqRoot);
  for (const [rel, text] of Object.entries(opencode)) {
    if ((await readFile(path.join(hqRoot, rel), 'utf8').catch(() => null)) !== text)
      problems.push(`${rel}: out of date with .claude/ or processes/ (mise run opencode)`);
  }
  for (const rel of await staleOpencodeFiles(hqRoot, opencode)) problems.push(`${rel}: no persona or process for it (mise run opencode)`);

  // Markdown headings broken by a non-breaking space after the #s.
  for (const dir of ['policies', 'processes', 'projects', 'reference']) {
    const walk = async (d) => {
      for (const ent of await readdir(d, { withFileTypes: true })) {
        const full = path.join(d, ent.name);
        if (ent.isDirectory()) await walk(full);
        else if (ent.name.endsWith('.md') && /^#+\u00a0/m.test(await readFile(full, 'utf8'))) {
          problems.push(`${path.relative(hqRoot, full)}: heading with a non-breaking space after #`);
        }
      }
    };
    if (await exists(path.join(hqRoot, dir))) await walk(path.join(hqRoot, dir));
  }
  return problems;
}
