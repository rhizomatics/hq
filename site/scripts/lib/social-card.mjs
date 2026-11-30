// The site's social preview (og.png): the org's logo on a plain background, with the "operated by hq" badge at the
// lower right. An org with no logo of its own gets a card of the badge alone.
// The badge is an image (assets/operated-by-hq.png, rendered from badge-operated-by-hq.svg) so that no font is needed here.

import path from 'node:path';
import sharp from 'sharp';

const WIDTH = 1280;
const HEIGHT = 640;
const MARGIN = 40;
const CREAM = '#f4ead5'; // HQ's
const PLAIN = { light: '#ffffff', dark: '#17181c' };

// A logo with a solid background gives the card that colour, so its edges don't show; a transparent one, the mode's.
async function background(logo, mode) {
  const { data } = await sharp(logo).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const [r, g, b, alpha] = data;
  return alpha === 255 ? { r, g, b } : PLAIN[mode];
}

const card = (bg, layers, out) =>
  sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: bg } }).composite(layers).png({ palette: true, quality: 95 }).toFile(out);

// `brand` is from brandImages; mode is the one whose logo the card shows.
export async function writeSocialCard(hqRoot, brand, mode, out) {
  const badge = path.join(hqRoot, 'assets', 'operated-by-hq.png');
  if (!brand.corporate) {
    await card(CREAM, [{ input: await sharp(badge).resize({ width: 900 }).toBuffer(), gravity: 'centre' }], out);
    return;
  }
  const logo = mode === 'dark' ? brand.darkLogo : brand.logo;
  const small = await sharp(badge).resize({ width: 238 }).toBuffer({ resolveWithObject: true });
  await card(
    await background(logo, mode),
    [
      { input: await sharp(logo).resize({ width: WIDTH - 2 * 160, height: HEIGHT - 2 * MARGIN, fit: 'inside' }).toBuffer(), gravity: 'centre' },
      { input: small.data, left: WIDTH - small.info.width - MARGIN, top: HEIGHT - small.info.height - MARGIN },
    ],
    out,
  );
}
