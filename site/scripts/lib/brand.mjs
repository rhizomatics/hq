// The site owner's brand, and HQ's own as the fallback (policies/branding.md).
//
// The owner's images are in hq.toml's `[org] brand` folder (default `brand/`), named and sized as Home Assistant's
// brands are: icon, logo, dark_icon and dark_logo, each a .png with an optional @2x.png. As there, a missing logo
// uses the icon and a missing dark version the light one. With no icon or logo at all, HQ's own icon stands in.
// HQ's images (the product's brand, the same in every HQ) are in `assets/`.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const NAMES = ['icon', 'logo', 'dark_icon', 'dark_logo'];
const FILE = new RegExp(`^(${NAMES.join('|')})(@2x)?\\.png$`);

// Files only: subfolders (such as masters/) are the owner's to arrange.
const filesIn = (dir) =>
  existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => e.name) : [];

// Paths of the images the site uses: header icons, home page logos and favicons for light and dark, and the
// home-screen icon, which can't switch and is shown on black where transparent, so uses the dark if there is one. `corporate` is false when they're HQ's own.
export function brandImages(hqRoot, brandDir) {
  const dir = path.join(hqRoot, brandDir);
  const have = new Set(filesIn(dir).filter((f) => FILE.test(f)));
  const at = (f) => path.join(dir, f);
  const pick = (...names) => {
    const f = names.flatMap((n) => [`${n}@2x.png`, `${n}.png`]).find((x) => have.has(x));
    return f ? at(f) : null;
  };
  const light = { icon: pick('icon', 'logo'), logo: pick('logo', 'icon') };
  if (!light.icon) {
    const own = (f) => path.join(hqRoot, 'assets', f);
    const icon = own('icon-512.png');
    return {
      corporate: false, icon, darkIcon: icon, logo: icon, darkLogo: icon,
      favicon: own('icon-128.png'), darkFavicon: own('icon-128.png'), touchIcon: own('icon-180.png'),
    };
  }
  const hasLogo = pick('logo') != null;
  const small = (name) => (have.has(`${name}.png`) ? at(`${name}.png`) : null);
  return {
    corporate: true,
    icon: light.icon,
    darkIcon: pick('dark_icon') ?? light.icon,
    logo: light.logo,
    darkLogo: pick('dark_logo') ?? (hasLogo ? light.logo : pick('dark_icon') ?? light.logo),
    favicon: small('icon') ?? light.icon,
    darkFavicon: small('dark_icon') ?? pick('dark_icon') ?? small('icon') ?? light.icon,
    touchIcon: pick('dark_icon') ?? light.icon,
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
  if (files.length && !files.includes('icon.png')) problems.push(`${brandDir}/: no icon.png, which the others fall back to`);
  return problems;
}
