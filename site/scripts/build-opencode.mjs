#!/usr/bin/env node
// Writes .opencode/agents/ and .opencode/commands/ from the personas in .claude/agents/ and the entries in processes/
// (opencodeFiles in lib/hq-docs.mjs), and removes those whose source has gone.
// Run with `mise run opencode` after changing a persona, or a process's skill, persona or model; check-hq says when it's due.

import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { opencodeFiles, staleOpencodeFiles } from './lib/hq-docs.mjs';

const hqRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const files = await opencodeFiles(hqRoot);
for (const rel of await staleOpencodeFiles(hqRoot, files)) {
  await rm(path.join(hqRoot, rel));
  console.log(`removed ${rel}`);
}
for (const [rel, text] of Object.entries(files)) {
  await mkdir(path.dirname(path.join(hqRoot, rel)), { recursive: true });
  await writeFile(path.join(hqRoot, rel), text);
  console.log(rel);
}
