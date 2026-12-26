#!/usr/bin/env node
// Writes lines/<line>/policies.md, the policies page each product's docs carry (linePolicyPages in lib/hq-docs.mjs),
// and lines/<line>/agents.md, the block each product's AGENTS.md opens with (lineAgentBlocks).
// Run with `mise run line-pages` after changing a policy's title, group or summary; check-hq says when it's due.

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lineAgentBlocks, linePolicyPages } from './lib/hq-docs.mjs';

const hqRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const pages = { ...(await linePolicyPages(hqRoot)), ...(await lineAgentBlocks(hqRoot)) };
for (const [rel, text] of Object.entries(pages)) {
  await mkdir(path.dirname(path.join(hqRoot, rel)), { recursive: true });
  await writeFile(path.join(hqRoot, rel), text);
  console.log(rel);
}
