#!/usr/bin/env node
// Makes the org's brand images from its masters: trimmed, sized and named as policies/branding.md says.
//
//   node scripts/build-brand.mjs                        logo and dark_logo, from the masters found
//   node scripts/build-brand.mjs logo=a.png icon=b.png  from these files (logo, dark_logo, icon, dark_icon)
//
// Masters are the PNGs in the brand folder's masters/. With no arguments, the one with the word "light" in its name
// makes logo and the one with "dark" makes dark_logo; with two of either, say which. Run it by hand (`mise run
// brand-images`) when a master changes, look at the results, and commit them: the site build only reads them.
//
// Transparent space around the subject is trimmed. A solid background is kept, as it may be part of the design. An
// icon that isn't square is centred in one.

import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { ORG } from '../src/lib/hq-config.mjs';
import { checkBrand } from './lib/brand.mjs';

const hqRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const brandDir = path.join(hqRoot, ORG.brandDir);
const mastersDir = path.join(brandDir, 'masters');
const NAMES = ['icon', 'dark_icon', 'logo', 'dark_logo'];
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };

function fail(message) {
  console.error(message);
  process.exit(1);
}

// { name: master } from the arguments, or from the masters' names.
function sources(args) {
  if (args.length) {
    return Object.fromEntries(args.map((arg) => {
      const [, name, file] = arg.match(/^(\w+)=(.+)$/) ?? [];
      if (!NAMES.includes(name)) fail(`${arg}: expected <name>=<file>, with a name from ${NAMES.join(', ')}`);
      // Relative to where it was run (mise and npm change directory), or to masters/.
      const found = [path.resolve(process.env.MISE_ORIGINAL_CWD ?? process.env.INIT_CWD ?? process.cwd(), file), path.join(mastersDir, file)].find((f) => existsSync(f));
      return [name, found ?? fail(`${file}: not found here or in ${path.relative(hqRoot, mastersDir)}/`)];
    }));
  }
  const masters = existsSync(mastersDir) ? readdirSync(mastersDir).filter((f) => /\.png$/i.test(f)) : [];
  const out = {};
  for (const [name, word] of [['logo', 'light'], ['dark_logo', 'dark']]) {
    const matches = masters.filter((f) => f.toLowerCase().split(/[^a-z]+/).includes(word));
    if (matches.length > 1) fail(`more than one ${word} master (${matches.join(', ')}): say which, as ${name}=<file>`);
    if (matches.length) out[name] = path.join(mastersDir, matches[0]);
  }
  if (!Object.keys(out).length) fail(`no light or dark master in ${path.relative(hqRoot, mastersDir)}/: name one, as logo=<file>`);
  return out;
}

// The master without the transparent space around its subject.
async function trimmed(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let i = 0; i < width * height; i += 1) {
    if (data[i * 4 + 3] === 0) continue;
    const x = i % width;
    const y = (i - x) / width;
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  if (right < 0) fail(`${file}: fully transparent`);
  const box = { left, top, width: right - left + 1, height: bottom - top + 1 };
  return { image: await sharp(file).ensureAlpha().extract(box).png().toBuffer(), ...box };
}

for (const [name, file] of Object.entries(sources(process.argv.slice(2)))) {
  const master = await trimmed(file);
  const isIcon = name.endsWith('icon');
  const limit = isIcon ? Math.max(master.width, master.height) : Math.min(master.width, master.height);
  if (limit < 512) console.warn(`  ${path.basename(file)}: ${limit}px once trimmed, so the @2x image is enlarged`);
  for (const [size, suffix] of [[256, ''], [512, '@2x']]) {
    // An icon fits inside a square; a logo's shortest side is the size.
    const resized = isIcon
      ? sharp(master.image).resize(size, size, { fit: 'contain', background: CLEAR })
      : sharp(master.image).resize({ width: size, height: size, fit: 'outside' });
    await resized.png({ palette: true, quality: 100, effort: 10, progressive: true }).toFile(path.join(brandDir, `${name}${suffix}.png`));
  }
  console.log(`${name}: from ${path.basename(file)}, trimmed to ${master.width}x${master.height}`);
}

const problems = checkBrand(hqRoot, ORG.brandDir);
for (const p of problems) console.log(p);
process.exit(problems.length ? 1 : 0);
