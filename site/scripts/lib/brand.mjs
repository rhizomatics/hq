// The site owner's brand, and HQ's own as the fallback (policies/branding.md).
//
// The owner's images are in hq.toml's `[org] brand` folder (default `brand/`), named and sized as Home Assistant's
// brands are: logo, dark_logo, icon and dark_icon, each a .png with an optional @2x.png. As there, a missing logo uses
// the icon and a missing dark version the light one; the icon is for small places (header, favicon) where a logo
// is unreadable, so a missing icon is HQ's, not the logo. With neither, HQ's own icon stands in throughout.
// HQ's images (the product's brand, the same in every HQ) are in `assets/`.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const NAMES = ['icon', 'logo', 'dark_icon', 'dark_logo'];
const HDPI = ['@2x', ''];
const PLAIN = ['', '@2x'];
const FILE = new RegExp(`^(${NAMES.join('|')})(@2x)?\\.png$`);

// Files only: subfolders (such as masters/) are the owner's to arrange.
const filesIn = (dir) =>
  existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => e.name) : [];

// Paths of the images the site uses: header icons, home page logos and favicons for light and dark, and the
// home-screen icon, which can't switch and is shown on black where transparent, so uses the dark if there is one.
// `corporate` is false when they're HQ's own.
export function brandImages(hqRoot, brandDir) {
  const dir = path.join(hqRoot, brandDir);
  const have = new Set(filesIn(dir).filter((f) => FILE.test(f)));
  const at = (f) => path.join(dir, f);
  // The first of these names there is an image for, in the sizes' order.
  const pick = (sizes, ...names) => at(names.flatMap((n) => sizes.map((s) => `${n}${s}.png`)).find((f) => have.has(f)));
  const own = (f) => path.join(hqRoot, 'assets', f);
  const hqIcon = own('icon-128.png');
  if (!have.size) {
    const icon = own('icon-512.png');
    return {
      corporate: false, icon, darkIcon: icon, logo: icon, darkLogo: icon,
      favicon: hqIcon, darkFavicon: hqIcon, touchIcon: own('icon-180.png'),
    };
  }
  // A mode with no image uses the other mode's.
  const has = (kind) => [kind, `dark_${kind}`].some((n) => HDPI.some((s) => have.has(`${n}${s}.png`)));
  const modes = (kind, sizes) => ({ light: pick(sizes, kind, `dark_${kind}`), dark: pick(sizes, `dark_${kind}`, kind) });
  const hq = { light: own('icon-512.png'), dark: own('icon-512.png') };
  const icon = has('icon') ? modes('icon', HDPI) : hq;
  const logo = modes(has('logo') ? 'logo' : 'icon', HDPI);
  const favicon = has('icon') ? modes('icon', PLAIN) : { light: hqIcon, dark: hqIcon };
  const touch = has('icon') ? icon : logo;
  return {
    corporate: true,
    icon: icon.light, darkIcon: icon.dark, logo: logo.light, darkLogo: logo.dark,
    favicon: favicon.light, darkFavicon: favicon.dark, touchIcon: touch.dark,
  };
}

// Width and height from a PNG's header, or null if it isn't one.
function pngSize(file) {
  const b = readFileSync(file);
  if (b.length < 24 || b.toString('latin1', 1, 4) !== 'PNG') return null;
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

// Problems with the brand folder, as strings; none if there's no folder.
export function checkBrand(hqRoot, brandDir) {
  const dir = path.join(hqRoot, brandDir);
  const problems = [];
  const files = filesIn(dir);
  for (const f of files) {
    const where = `${brandDir}/${f}`;
    const m = f.match(FILE);
    if (!m) {
      problems.push(`${where}: not a brand image name (${NAMES.join(', ')}, each .png or @2x.png)`);
      continue;
    }
    const size = pngSize(path.join(dir, f));
    if (!size) {
      problems.push(`${where}: not a PNG`);
      continue;
    }
    const { width, height } = size;
    const scale = m[2] ? 2 : 1;
    if (m[1].endsWith('icon')) {
      if (width !== 256 * scale || height !== 256 * scale) problems.push(`${where}: ${width}x${height}, should be ${256 * scale}x${256 * scale}`);
    } else {
      const short = Math.min(width, height);
      if (short < 128 * scale || short > 256 * scale) problems.push(`${where}: shortest side ${short}, should be ${128 * scale} to ${256 * scale}`);
    }
  }
  if (files.length && !files.includes('logo.png') && !files.includes('icon.png')) problems.push(`${brandDir}/: no logo.png or icon.png, which the others fall back to`);
  return problems;
}
