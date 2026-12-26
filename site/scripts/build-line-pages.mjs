#!/usr/bin/env node
// Writes lines/<line>/policies.md, the policies page each product's docs carry (linePolicyPages in lib/hq-docs.mjs),
// lines/<line>/agents.md, the block each product's AGENTS.md opens with (lineAgentBlocks), and lines/commands/<stack>.md,
// the standard commands sync-admin adds to it (stackCommandBlocks).
// Run with `mise run line-pages` after changing a policy's title, group or summary; check-hq says when it's due.

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lineAgentBlocks, linePolicyPages, stackCommandBlocks } from './lib/hq-docs.mjs';

const hqRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const pages = { ...(await linePolicyPages(hqRoot)), ...(await lineAgentBlocks(hqRoot)), ...(await stackCommandBlocks(hqRoot)) };
for (const [rel, text] of Object.entries(pages)) {
  await mkdir(path.dirname(path.join(hqRoot, rel)), { recursive: true });
  await writeFile(path.join(hqRoot, rel), text);
  console.log(rel);
}
