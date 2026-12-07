#!/usr/bin/env node
// Writes lines/<line>/policies.md, the policies page each product's docs carry (linePolicyPages in lib/hq-docs.mjs).
// Run with `mise run line-pages` after changing a policy's title, group or summary; check-hq says when it's due.

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { linePolicyPages } from './lib/hq-docs.mjs';

const hqRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
for (const [rel, text] of Object.entries(await linePolicyPages(hqRoot))) {
  await mkdir(path.dirname(path.join(hqRoot, rel)), { recursive: true });
  await writeFile(path.join(hqRoot, rel), text);
  console.log(rel);
}
