// Storybook's chrome (sidebar, toolbar, addon panels) in the library's own look: see brand.ts.
import { addons } from 'storybook/manager-api';
import { GLOBALS_UPDATED, SET_GLOBALS } from 'storybook/internal/core-events';
import { brandThemes, loadBrandFonts } from './brand';
// The link to the ready-made themes and the version switcher, in the toolbar in that order,
// register themselves.
import './themes-link';
import './version-switcher';

/**
 * Light or dark follows the toolbar's Theme switch, the same one the canvas follows
 * (preview.ts), so the whole window changes together. `system` tracks the operating system;
 * `&globals=theme:dark` in the URL, which is how the site opens Storybook in its own theme,
 * decides before the preview has loaded.
 */
type ThemeChoice = 'system' | 'light' | 'dark';
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
let themeChoice: ThemeChoice = themeFromUrl();

function themeFromUrl(): ThemeChoice {
  const globals = new URLSearchParams(window.location.search).get('globals') ?? '';
  const match = /(?:^|;)theme:(system|light|dark)(?:;|$)/.exec(globals);
  return (match?.[1] as ThemeChoice | undefined) ?? 'system';
}

function applyTheme() {
  const dark = themeChoice === 'dark' || (themeChoice === 'system' && systemDark.matches);
  addons.setConfig({ theme: dark ? brandThemes.dark : brandThemes.light });
}

loadBrandFonts();
applyTheme();
systemDark.addEventListener('change', applyTheme);

addons.register('empty-tortilla/theme', (api) => {
  const follow = ({ globals }: { globals?: { theme?: ThemeChoice } }) => {
    const next = globals?.theme ?? 'system';
    if (next === themeChoice) return;
    themeChoice = next;
    applyTheme();
  };
  api.on(SET_GLOBALS, follow);
  api.on(GLOBALS_UPDATED, follow);
});
