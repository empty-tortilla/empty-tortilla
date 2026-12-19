// Writes the logo files in /logos from the one drawing kept here: `pnpm logos`.
//
//   mark              the tortilla alone
//   logo              the tortilla and the name on one line
//   logo-square       the tortilla above the name, in a square
//
//   <name>.svg            follows the viewer's light or dark setting. logos/mark.svg is the
//                         favicon of the site and of Storybook.
//   <name>-on-light.svg   fixed colours, for a light background
//   <name>-on-dark.svg    fixed colours, for a dark background
//
//   avatar-light.svg, avatar-dark.svg   the mark on a square of its own (a profile picture)
//   tile-light.svg, tile-dark.svg       the square logo on a square of its own
//
//   png/<file>-<n>.png    every fixed-colour file above at several sizes. <n> is the height in
//                         pixels (all but `logo` are square).
//
// The files are committed: GitHub, npm and anything else that shows the logo read them as they
// are. Run this again when the drawing, a colour or a size below changes; `logos/png` is
// emptied first, so a size taken off the list goes away. The PNGs are drawn by the Chromium
// that the tests use, so a newer Chromium can change a few bytes of a file that looks the same.
//
// The site's header and Storybook's sidebar draw the mark inline, from the same two paths
// (apps/site/index.html, apps/site/components/index.html, apps/storybook/.storybook/brand.ts):
// a change to ROUND or FOLD goes there too.
import { chromium } from '@playwright/test';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outDir = path.join(root, 'logos');
const pngDir = path.join(outDir, 'png');

// The site's palette (apps/site/src/site.css).
const INK = '#1e241f'; // the round and the name on a light page
const CORN = '#e9b824'; // the folded edge, on any page
const INK_ON_DARK = '#edebe3'; // the round and the name on a dark page
const FLOUR = '#f3f2ec'; // the light page: the square of a light avatar or tile
const FLOUR_DARK = '#151916'; // the dark page: the square of a dark one

// The mark: a round of radius 25 about (32, 32) with one edge folded over, corn side up. On a
// dark page the round is light, and a seam two units wide along the fold keeps the corn apart
// from it.
//
// Under the fold the round stops two units short of the fold's straight edge. Were the two
// edges on one line, the round would show through the fold's edge as a dark hairline.
const ROUND = 'M55.65 40.1A25 25 0 1 1 23.9 8.35L24.94 12.22A23 23 0 0 0 51.78 39.06Z';
const FOLD = 'M23.9 8.35A25 25 0 0 0 55.65 40.1Z';
const SEAM_WIDTH = 2;
const CENTRE = 32;
const RADIUS = 25;

// The name, as the site's header sets it beside a 24px mark: Bricolage Grotesque (SIL Open Font
// License 1.1) at weight 700, optical size 18, width 100, 18px with -0.01em between the
// letters. That is 42 units here, since the mark's 56 units are the header's 24px. The letters
// are outlines, so the files need no font: shaped with fontkit from the variable font
// (BricolageGrotesque[opsz,wdth,wght].ttf of github.com/google/fonts), the baseline at y = 0
// and the first letter's origin at x = 0.
const NAME =
  'M12.98 0.59Q10.21 0.59 8.11 -0.19Q6.01 -0.97 4.54 -2.39Q3.07 -3.82 2.27 -5.9Q1.47 -7.98 1.47 -10.63Q1.47 -13.27 2.25 -15.46Q3.02 -17.64 4.41 -19.26Q5.8 -20.87 7.88 -21.76Q9.95 -22.64 12.56 -22.64Q15.12 -22.64 17.07 -21.8Q19.03 -20.96 20.35 -19.32Q21.67 -17.68 22.28 -15.33Q22.89 -12.98 22.68 -9.87L5.42 -9.79L5.42 -13.06L19.11 -13.23L17.09 -11.51Q17.35 -13.69 16.78 -15.12Q16.21 -16.55 15.08 -17.26Q13.94 -17.98 12.64 -17.98Q11.05 -17.98 9.85 -17.12Q8.65 -16.25 7.96 -14.64Q7.27 -13.02 7.27 -10.75Q7.27 -7.18 8.82 -5.5Q10.37 -3.82 12.98 -3.82Q14.15 -3.82 14.95 -4.14Q15.75 -4.45 16.3 -4.96Q16.84 -5.46 17.16 -6.11Q17.47 -6.76 17.6 -7.39L22.89 -6.3Q22.55 -4.75 21.82 -3.49Q21.08 -2.23 19.89 -1.32Q18.69 -0.42 16.99 0.08Q15.29 0.59 12.98 0.59ZM26.63 0L26.63 -13.99L26.63 -22.05L31.46 -22.05L31.46 -15.33L32.25 -15.33Q32.8 -17.81 33.74 -19.42Q34.69 -21.04 36.08 -21.84Q37.46 -22.64 39.31 -22.64Q41.28 -22.64 42.61 -21.76Q43.93 -20.87 44.62 -19.26Q45.32 -17.64 45.53 -15.37L46.2 -15.37Q46.83 -17.85 47.88 -19.47Q48.93 -21.08 50.42 -21.86Q51.91 -22.64 53.72 -22.64Q55.52 -22.64 56.91 -21.92Q58.29 -21.21 59.2 -19.8Q60.1 -18.4 60.56 -16.3Q61.02 -14.2 61.02 -11.42L61.02 0L54.93 0L54.93 -10.71Q54.93 -12.94 54.56 -14.43Q54.18 -15.92 53.4 -16.67Q52.62 -17.43 51.41 -17.43Q49.98 -17.43 48.97 -16.48Q47.96 -15.54 47.39 -13.88Q46.83 -12.22 46.79 -10.04L46.79 0L40.86 0L40.86 -10.5Q40.86 -12.85 40.46 -14.39Q40.07 -15.92 39.25 -16.67Q38.43 -17.43 37.21 -17.43Q35.82 -17.43 34.82 -16.48Q33.81 -15.54 33.26 -13.86Q32.72 -12.18 32.63 -10L32.63 0ZM65.73 6.97L65.73 -11L65.73 -22.05L70.72 -22.05L70.72 -15.88L71.52 -15.79Q71.9 -18.06 72.85 -19.59Q73.79 -21.13 75.3 -21.88Q76.82 -22.64 78.83 -22.64Q81.73 -22.64 83.79 -21.19Q85.85 -19.74 86.96 -17.14Q88.07 -14.53 88.07 -10.92Q88.07 -7.6 87.06 -5Q86.06 -2.39 84.08 -0.9Q82.11 0.59 79.13 0.59Q77.03 0.59 75.58 -0.21Q74.13 -1.01 73.18 -2.48Q72.24 -3.95 71.61 -6.01L70.89 -6.01Q71.1 -4.87 71.29 -3.65Q71.48 -2.44 71.63 -1.32Q71.78 -0.21 71.78 0.84L71.78 6.97ZM77.07 -4.24Q78.54 -4.24 79.57 -5.1Q80.6 -5.96 81.16 -7.48Q81.73 -8.99 81.73 -10.88Q81.73 -12.98 81.14 -14.47Q80.55 -15.96 79.48 -16.8Q78.41 -17.64 76.94 -17.64Q75.6 -17.64 74.61 -17.05Q73.62 -16.46 72.99 -15.5Q72.36 -14.53 72.07 -13.42Q71.78 -12.31 71.78 -11.3L71.78 -10.5Q71.78 -9.7 71.99 -8.82Q72.19 -7.94 72.64 -7.12Q73.08 -6.3 73.71 -5.67Q74.34 -5.04 75.18 -4.64Q76.02 -4.24 77.07 -4.24ZM100.14 0.5Q96.49 0.5 94.72 -1.47Q92.96 -3.44 92.96 -7.69L92.96 -17.26L89.81 -17.26L89.85 -22.01L91.99 -22.01Q93.34 -22.05 93.99 -22.45Q94.64 -22.85 94.81 -23.98L95.31 -26.96L98.76 -26.96L98.76 -22.05L104.34 -22.05L104.34 -17.14L98.76 -17.14L98.76 -7.94Q98.76 -6.43 99.47 -5.71Q100.18 -5 101.61 -5Q102.45 -5 103.19 -5.19Q103.92 -5.38 104.47 -5.75L104.47 -0.13Q103.17 0.29 102.07 0.4Q100.98 0.5 100.14 0.5ZM116.44 7.6Q114.76 7.6 113.04 7.27Q111.32 6.93 109.78 6.32Q108.25 5.71 107.2 4.7L108.92 -0.55Q110.27 0.88 112.26 1.58Q114.26 2.27 116.19 2.27Q118.46 2.27 119.95 1.34Q121.44 0.42 122.2 -1.43Q122.95 -3.28 123.04 -6.09L123.29 -9.91L122.36 -9.91Q121.99 -7.14 121.06 -5.38Q120.14 -3.61 118.67 -2.77Q117.2 -1.93 115.27 -1.93Q112.83 -1.93 111.19 -3.15Q109.55 -4.37 108.73 -6.8Q107.92 -9.24 107.92 -12.81L107.92 -22.05L113.96 -22.05L113.96 -14.32Q113.96 -10.37 114.85 -8.65Q115.73 -6.93 117.53 -6.93Q118.54 -6.93 119.34 -7.45Q120.14 -7.98 120.68 -9.01Q121.23 -10.04 121.52 -11.49Q121.82 -12.94 121.86 -14.78L121.86 -22.05L127.91 -22.05L127.91 -5.84Q127.91 -3.23 127.45 -1.11Q126.98 1.01 126.08 2.65Q125.18 4.28 123.79 5.4Q122.41 6.51 120.58 7.06Q118.75 7.6 116.44 7.6ZM131.47 -8.44L131.47 -13.94L143.65 -13.94L143.65 -8.44ZM155.23 0.5Q151.57 0.5 149.81 -1.47Q148.04 -3.44 148.04 -7.69L148.04 -17.26L144.89 -17.26L144.94 -22.01L147.08 -22.01Q148.42 -22.05 149.07 -22.45Q149.72 -22.85 149.89 -23.98L150.4 -26.96L153.84 -26.96L153.84 -22.05L159.43 -22.05L159.43 -17.14L153.84 -17.14L153.84 -7.94Q153.84 -6.43 154.55 -5.71Q155.27 -5 156.7 -5Q157.54 -5 158.27 -5.19Q159.01 -5.38 159.55 -5.75L159.55 -0.13Q158.25 0.29 157.16 0.4Q156.07 0.5 155.23 0.5ZM173.02 0.59Q169.75 0.59 167.21 -0.74Q164.66 -2.06 163.22 -4.66Q161.77 -7.27 161.77 -11.09Q161.77 -14.95 163.24 -17.53Q164.71 -20.12 167.25 -21.38Q169.79 -22.64 173.02 -22.64Q176.3 -22.64 178.86 -21.34Q181.42 -20.03 182.85 -17.45Q184.28 -14.87 184.28 -11Q184.28 -7.1 182.81 -4.49Q181.34 -1.89 178.78 -0.65Q176.21 0.59 173.02 0.59ZM173.23 -3.86Q174.87 -3.86 175.96 -4.64Q177.05 -5.42 177.64 -6.95Q178.23 -8.48 178.23 -10.67Q178.23 -12.98 177.6 -14.59Q176.97 -16.21 175.82 -17.09Q174.66 -17.98 172.85 -17.98Q171.3 -17.98 170.17 -17.22Q169.03 -16.46 168.44 -14.93Q167.86 -13.4 167.86 -11.17Q167.86 -7.6 169.28 -5.73Q170.71 -3.86 173.23 -3.86ZM188.1 0L188.1 -10.71L188.1 -22.05L193.14 -22.05L193.14 -14.49L193.94 -14.49Q194.24 -17.3 195.03 -19.09Q195.83 -20.87 197.3 -21.74Q198.77 -22.6 200.91 -22.6Q201.33 -22.6 201.8 -22.53Q202.26 -22.47 202.85 -22.39L202.59 -15.92Q201.92 -16.25 201.17 -16.36Q200.41 -16.46 199.86 -16.46Q198.23 -16.46 197.03 -15.73Q195.83 -14.99 195.14 -13.57Q194.45 -12.14 194.15 -10.08L194.15 0ZM214.78 0.5Q211.13 0.5 209.36 -1.47Q207.6 -3.44 207.6 -7.69L207.6 -17.26L204.45 -17.26L204.49 -22.01L206.63 -22.01Q207.98 -22.05 208.63 -22.45Q209.28 -22.85 209.45 -23.98L209.95 -26.96L213.39 -26.96L213.39 -22.05L218.98 -22.05L218.98 -17.14L213.39 -17.14L213.39 -7.94Q213.39 -6.43 214.11 -5.71Q214.82 -5 216.25 -5Q217.09 -5 217.83 -5.19Q218.56 -5.38 219.11 -5.75L219.11 -0.13Q217.8 0.29 216.71 0.4Q215.62 0.5 214.78 0.5ZM222.78 0L222.78 -22.05L228.83 -22.05L228.83 0ZM225.8 -25.28Q224.04 -25.28 223.1 -26.04Q222.15 -26.8 222.15 -28.22Q222.15 -29.61 223.07 -30.39Q224 -31.16 225.8 -31.16Q227.65 -31.16 228.58 -30.41Q229.5 -29.65 229.5 -28.22Q229.5 -26.75 228.56 -26.02Q227.61 -25.28 225.8 -25.28ZM233.87 0L233.87 -29.99L239.8 -29.99L239.8 0ZM244.86 0L244.86 -29.99L250.79 -29.99L250.79 0ZM260.98 0.59Q259.21 0.59 257.76 -0.13Q256.31 -0.84 255.52 -2.23Q254.72 -3.61 254.72 -5.71Q254.72 -7.52 255.41 -8.74Q256.1 -9.95 257.45 -10.73Q258.79 -11.51 260.75 -11.99Q262.7 -12.47 265.22 -12.85Q266.56 -13.06 267.44 -13.27Q268.33 -13.48 268.75 -13.9Q269.17 -14.32 269.17 -15.16Q269.17 -16.34 268.33 -17.18Q267.49 -18.02 265.68 -18.02Q264.46 -18.02 263.43 -17.62Q262.4 -17.22 261.69 -16.36Q260.98 -15.5 260.68 -14.15L255.26 -15.71Q255.77 -17.51 256.69 -18.82Q257.62 -20.12 258.98 -20.96Q260.35 -21.8 262.09 -22.22Q263.83 -22.64 265.81 -22.64Q269 -22.64 271.04 -21.59Q273.07 -20.54 274.08 -18.37Q275.09 -16.21 275.09 -12.85L275.09 -9.07Q275.09 -7.6 275.17 -6.07Q275.26 -4.54 275.36 -3.02Q275.47 -1.51 275.59 0L270.17 0Q270.09 -1.09 269.92 -2.46Q269.75 -3.82 269.71 -5.25L269 -5.25Q268.41 -3.65 267.32 -2.33Q266.23 -1.01 264.65 -0.21Q263.08 0.59 260.98 0.59ZM263.62 -3.82Q264.42 -3.82 265.24 -4.1Q266.06 -4.37 266.84 -4.91Q267.61 -5.46 268.26 -6.26Q268.91 -7.06 269.25 -8.15L269.21 -11.51L270.17 -11.34Q269.42 -10.79 268.43 -10.48Q267.44 -10.16 266.37 -10Q265.3 -9.83 264.25 -9.62Q263.2 -9.41 262.36 -9.07Q261.52 -8.74 261.04 -8.17Q260.56 -7.6 260.56 -6.59Q260.56 -5.29 261.42 -4.56Q262.28 -3.82 263.62 -3.82Z';
// Where the name's ink lies about that origin.
const NAME_INK = { left: 1.47, right: 275.59, top: -31.16, bottom: 7.6 };
const NAME_X_HEIGHT = 22.18;

// --- The frames -----------------------------------------------------------------------------

// The mark: the round and three units of air on every side.
const AIR = 3;
const markSide = 2 * (RADIUS + AIR);
const MARK = {
  box: { x: CENTRE - RADIUS - AIR, y: CENTRE - RADIUS - AIR, width: markSide, height: markSide },
};

// The logo: the mark's frame, the header's 8px (of a 24px mark) and the name, the middle of its
// small letters on the middle of the round; then the same air as before the round.
const nameX = MARK.box.x + MARK.box.width + (8 * MARK.box.width) / 24;
const LOGO = {
  box: { ...MARK.box, width: round2(nameX + NAME_INK.right + AIR - MARK.box.x) },
  name: { x: nameX, y: CENTRE + NAME_X_HEIGHT / 2 },
};

// The square logo: the name as wide as it is in the logo, the mark above it and larger, both on
// the square's middle. The two together sit on the middle of the height, the name's letters
// counted down to half of what hangs under the line.
const SQUARE_SIDE = 360;
const SQUARE_MARK_SCALE = 3.8;
const SQUARE_GAP = 32; // from the round to the top of the tall letters
const squareHeight =
  2 * RADIUS * SQUARE_MARK_SCALE + SQUARE_GAP - NAME_INK.top + NAME_INK.bottom / 2;
const squareTop = (SQUARE_SIDE - squareHeight) / 2;
const SQUARE = {
  box: { x: 0, y: 0, width: SQUARE_SIDE, height: SQUARE_SIDE },
  mark: {
    x: SQUARE_SIDE / 2 - CENTRE * SQUARE_MARK_SCALE,
    y: squareTop + RADIUS * SQUARE_MARK_SCALE - CENTRE * SQUARE_MARK_SCALE,
    scale: SQUARE_MARK_SCALE,
  },
  name: {
    x: (SQUARE_SIDE - (NAME_INK.right - NAME_INK.left)) / 2 - NAME_INK.left,
    y: squareTop + 2 * RADIUS * SQUARE_MARK_SCALE + SQUARE_GAP - NAME_INK.top,
  },
};

// The avatar: the square the round was drawn in, which leaves the round whole inside a circle
// (GitHub and npm both crop a profile picture to one).
const AVATAR = { box: { x: 0, y: 0, width: 2 * CENTRE, height: 2 * CENTRE } };

const SIZES = {
  mark: [16, 32, 48, 64, 128, 256, 512, 1024],
  logo: [32, 64, 128, 256, 512],
  'logo-square': [128, 256, 512, 1024],
  avatar: [256, 512, 1024],
  tile: [256, 512, 1024],
};

// --- The files ------------------------------------------------------------------------------

function round2(n) {
  return Math.round(n * 100) / 100;
}

const group = (attributes, lines) => [`<g ${attributes}>`, ...lines.map((l) => `  ${l}`), `</g>`];

/**
 * One file. `page` is 'light' or 'dark' for fixed colours, 'auto' to follow the viewer's
 * setting; `square` paints the page's colour behind the drawing.
 */
function draw({ box, mark, name }, page, square = false) {
  const auto = page === 'auto';
  const dark = page === 'dark';
  const ink = auto ? 'class="ink"' : `fill="${dark ? INK_ON_DARK : INK}"`;
  const corn = auto ? 'class="fold"' : `fill="${CORN}"`;
  const lines = [`<title>empty-tortilla</title>`];

  if (auto) {
    lines.push(
      `<!-- A tortilla with one edge folded over, corn side up. Ink on a light page, flour on a`,
      `     dark one, where a seam along the fold keeps the corn apart from the light round. -->`,
      `<style>`,
      `  .ink { fill: ${INK} }`,
      `  .fold { fill: ${CORN} }`,
      `  @media (prefers-color-scheme: dark) {`,
      `    .ink { fill: ${INK_ON_DARK} }`,
      `    .mark { mask: url(#seam) }`,
      `  }`,
      `</style>`,
    );
  }
  if (auto || dark) {
    // The seam, cut out of the mark, so whatever is behind the file shows through it.
    lines.push(
      `<mask id="seam" maskUnits="userSpaceOnUse" x="0" y="0" width="${2 * CENTRE}" height="${2 * CENTRE}">`,
      `  <rect width="${2 * CENTRE}" height="${2 * CENTRE}" fill="#fff" />`,
      `  <path d="${FOLD}" fill="none" stroke="#000" stroke-width="${SEAM_WIDTH}" stroke-linejoin="round" />`,
      `</mask>`,
    );
  }
  if (square) {
    lines.push(
      `<rect width="${box.width}" height="${box.height}" fill="${dark ? FLOUR_DARK : FLOUR}" />`,
    );
  }

  let drawn = [`<path ${ink} d="${ROUND}" />`, `<path ${corn} d="${FOLD}" />`];
  if (auto) drawn = group('class="mark"', drawn);
  else if (dark) drawn = group('mask="url(#seam)"', drawn);
  if (mark) {
    drawn = group(
      `transform="translate(${round2(mark.x)} ${round2(mark.y)}) scale(${mark.scale})"`,
      drawn,
    );
  }
  lines.push(...drawn);
  if (name) {
    lines.push(
      `<path ${ink} transform="translate(${round2(name.x)} ${round2(name.y)})" d="${NAME}" />`,
    );
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${box.width} ${box.height}" width="${box.width}" height="${box.height}">\n` +
    lines.map((l) => `  ${l}\n`).join('') +
    `</svg>\n`
  );
}

const files = [];
for (const [name, frame] of [
  ['mark', MARK],
  ['logo', LOGO],
  ['logo-square', SQUARE],
]) {
  files.push({ name, svg: draw(frame, 'auto') });
  files.push({ name: `${name}-on-light`, svg: draw(frame, 'light'), box: frame.box, sizes: name });
  files.push({ name: `${name}-on-dark`, svg: draw(frame, 'dark'), box: frame.box, sizes: name });
}
for (const [name, frame] of [
  ['avatar', AVATAR],
  ['tile', SQUARE],
]) {
  for (const page of ['light', 'dark']) {
    files.push({
      name: `${name}-${page}`,
      svg: draw(frame, page, true),
      box: frame.box,
      sizes: name,
    });
  }
}

mkdirSync(outDir, { recursive: true });
for (const { name, svg } of files) writeFileSync(path.join(outDir, `${name}.svg`), svg);

rmSync(pngDir, { recursive: true, force: true });
mkdirSync(pngDir, { recursive: true });

// What becomes PNGs: the fixed-colour files (a PNG cannot follow the viewer's setting).
const browser = await chromium.launch();
let count = 0;
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const { name, svg, box, sizes } of files) {
    for (const height of sizes ? SIZES[sizes] : []) {
      const width = Math.round((height * box.width) / box.height);
      await page.setViewportSize({ width, height });
      await page.setContent(
        `<!doctype html><style>html,body{margin:0;background:transparent}` +
          `svg{display:block;width:${width}px;height:${height}px}</style>${svg}`,
      );
      await page.screenshot({
        path: path.join(pngDir, `${name}-${height}.png`),
        omitBackground: true,
      });
      count += 1;
    }
  }
} finally {
  await browser.close();
}

console.log(`logos: ${files.length} SVG files and ${count} PNG files in logos/`);
