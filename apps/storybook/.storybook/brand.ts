// Storybook's own UI in the empty-tortilla look: the logo, and the palette and type of the
// site (apps/site/src/site.css: flour, paper, ink, pepper and corn; Bricolage Grotesque and
// IBM Plex Mono). `manager.ts` themes the chrome with it; `preview.ts` borrows the type and
// the accent for docs pages.
//
// None of this reaches a story. The canvas is the consumer's page, and the only thing that
// styles it is the demo theme (story-theme.css).
import { create, type ThemeVars } from 'storybook/theming';

const FONTS_ID = 'et-storybook-brand-fonts';
// The stylesheet the site links, so a visitor coming from it already has the files.
const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,300..800&family=IBM+Plex+Mono:wght@400;500&display=swap';

/** Loads the two families into the current document, once. */
export function loadBrandFonts() {
  if (document.getElementById(FONTS_ID)) return;
  const link = document.createElement('link');
  link.id = FONTS_ID;
  link.rel = 'stylesheet';
  link.href = FONTS_URL;
  document.head.appendChild(link);
}

/**
 * The sidebar's brand, in place of Storybook's own logo: the mark from logos/mark.svg beside
 * the name, with "Storybook" written under it. Inline rather than an image, so the round
 * takes the theme's text colour. `muted` is the colour of the second line; `seam` outlines
 * the fold in the sidebar colour, which on a dark sidebar keeps the corn apart from the
 * light round.
 */
const brandTitle = (muted: string, seam: string) =>
  `<span style="display:inline-flex;align-items:center;gap:10px;line-height:1.15">` +
  `<svg viewBox="4 4 56 56" width="32" height="32" aria-hidden="true" focusable="false" style="flex:none">` +
  `<path fill="currentColor" d="M55.65 40.1A25 25 0 1 1 23.9 8.35L24.94 12.22A23 23 0 0 0 51.78 39.06Z"/>` +
  `<path fill="#e9b824" stroke="${seam}" stroke-width="2" stroke-linejoin="round" d="M23.9 8.35A25 25 0 0 0 55.65 40.1Z"/>` +
  `</svg>` +
  `<span style="display:flex;flex-direction:column;gap:1px">` +
  `<span style="font-size:16px;letter-spacing:-0.01em">empty-tortilla</span>` +
  `<span style="font-size:12px;font-weight:500;color:${muted}">Storybook</span>` +
  `</span></span>`;

const shared = {
  colorPrimary: '#e9b824', // corn
  appBorderRadius: 6,
  inputBorderRadius: 6,
  fontBase: "'Bricolage Grotesque', system-ui, sans-serif",
  fontCode: "'IBM Plex Mono', ui-monospace, Menlo, monospace",
  // The brand leads to Storybook's first page, in this tab.
  brandUrl: './',
  brandTarget: '_self',
};

export const brandThemes: Record<'light' | 'dark', ThemeVars> = {
  light: create({
    base: 'light',
    ...shared,
    brandTitle: brandTitle('#5d645c', 'none'),
    colorSecondary: '#2f6a4c', // pepper: the selected story, links, focus
    appBg: '#f3f2ec', // flour: the sidebar
    appContentBg: '#ffffff', // paper: toolbars and panels
    appPreviewBg: '#ffffff', // the demo theme's page, behind the canvas while it loads
    appHoverBg: '#dce3da',
    appBorderColor: '#d5d3c9',
    textColor: '#1e241f', // ink
    textInverseColor: '#f3f2ec',
    textMutedColor: '#5d645c',
    barBg: '#ffffff',
    barTextColor: '#5d645c',
    barHoverColor: '#234f39',
    barSelectedColor: '#2f6a4c',
    buttonBg: '#ffffff',
    buttonBorder: '#d5d3c9',
    booleanBg: '#e6e4dc',
    booleanSelectedBg: '#ffffff',
    inputBg: '#ffffff',
    inputBorder: '#85887c',
    inputTextColor: '#1e241f',
  }),
  dark: create({
    base: 'dark',
    ...shared,
    brandTitle: brandTitle('#a9ada2', '#151916'),
    // A step deeper than the site's dark pepper (#86cba4): Storybook darkens this colour for
    // the selected story and sets white text on it, which the lighter green would not carry.
    colorSecondary: '#5fb88a',
    appBg: '#151916',
    appContentBg: '#1e241f',
    appPreviewBg: '#0f172a',
    appHoverBg: '#25322a',
    appBorderColor: '#3c443d',
    textColor: '#edebe3',
    textInverseColor: '#151916',
    textMutedColor: '#a9ada2',
    barBg: '#1e241f',
    barTextColor: '#a9ada2',
    barHoverColor: '#a9dcc0',
    barSelectedColor: '#86cba4',
    buttonBg: '#1e241f',
    buttonBorder: '#3c443d',
    booleanBg: '#151916',
    booleanSelectedBg: '#2a312b',
    inputBg: '#151916',
    inputBorder: '#727a70',
    inputTextColor: '#edebe3',
  }),
};

/**
 * What a docs page takes from the brand: the type and the accent. Its surfaces stay the demo
 * theme's page colours, since stories render straight onto them.
 */
export const docsBrand = (theme: 'light' | 'dark') => {
  const { fontBase, fontCode, colorSecondary, barSelectedColor, barHoverColor } =
    brandThemes[theme];
  return { fontBase, fontCode, colorSecondary, barSelectedColor, barHoverColor };
};
