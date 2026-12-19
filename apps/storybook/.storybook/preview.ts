import type { Preview, StoryContext, PartialStoryFn } from '@storybook/web-components-vite';
import { setCustomElementsManifest } from '@storybook/web-components-vite';
import { withActions } from 'storybook/actions/decorator';
import { GLOBALS_UPDATED } from 'storybook/internal/core-events';
import { themes } from 'storybook/theming';
import { DocsContainer } from '@storybook/addon-docs/blocks';
import { createElement, useEffect, useState } from 'react';
import stencilDocs from 'virtual:stencil-docs';
import 'virtual:stencil-custom-elements';
// Icons are bundled, never fetched. Every set the stories use is registered here, once:
// all of Lucide (so any name typed into a Controls panel draws), and the one MDI icon the
// context menu stories use.
import { registerIcons } from '@empty-tortilla/core/icons';
import { icons as lucide } from '@iconify-json/lucide';
import mdiCircleMedium from '@iconify-icons/mdi/circle-medium';
// The demo theme is always on. Tailwind is a string this file injects itself (see
// `tailwindSheet`); its reset applies only inside a Tailwind story (see `withTailwind`).
import './story-theme.css';
// Inert unless a story sets `stateMarks: true` (see `withStateMarks`).
import './state-marks.css';
import { html } from 'lit';
import tailwindCss from './tailwind.css?inline';
import { docsBrand, loadBrandFonts } from './brand';
import { ThemesNotice } from './themes';

// Convert Stencil docs.json format to Custom Elements Manifest (CEM) format,
// which is what @storybook/web-components expects for arg type extraction.
const customElementsManifest = {
  schemaVersion: '1.0.0',
  modules: (stencilDocs as any).components.map((comp: any) => ({
    kind: 'javascript-module',
    path: comp.filePath ?? '',
    declarations: [
      {
        kind: 'class',
        name: comp.tag,
        tagName: comp.tag,
        customElement: true,
        description: comp.docs ?? '',
        members: [
          ...(comp.props ?? []).map((p: any) => ({
            kind: 'field',
            name: p.name,
            type: { text: p.type ?? 'any' },
            description: p.docs ?? '',
            attribute: p.attr,
            default: p.default !== undefined ? JSON.stringify(p.default) : undefined,
          })),
          ...(comp.methods ?? []).map((m: any) => ({
            kind: 'method',
            name: m.name,
            description: m.docs ?? '',
          })),
        ],
        events: (comp.events ?? []).map((e: any) => ({
          name: e.event,
          description: e.docs ?? '',
          type: { text: e.detail ?? 'CustomEvent' },
        })),
        slots: (comp.slots ?? []).map((s: any) => ({
          name: s.name ?? '',
          description: s.docs ?? '',
        })),
        cssProperties: (comp.styles ?? []).map((s: any) => ({
          name: s.name,
          description: s.docs ?? '',
        })),
        cssParts: (comp.parts ?? []).map((p: any) => ({
          name: p.name,
          description: p.docs ?? '',
        })),
      },
    ],
    exports: [
      {
        kind: 'custom-element-definition',
        name: comp.tag,
        declaration: { name: comp.tag, module: '' },
      },
    ],
  })),
};

setCustomElementsManifest(customElementsManifest);

registerIcons(lucide);
registerIcons({ 'mdi:circle-medium': mdiCircleMedium });

/**
 * The canvas's own document font — not a component style.
 *
 * Tailwind's preflight used to supply this, so a story without Tailwind fell back to the
 * browser default and rendered in Times New Roman. That is not what "unstyled" means here:
 * a real consumer's page always has a body font, and the point of an unstyled story is that
 * *the library* adds nothing, not that the page is undressed. One rule on the story root,
 * under every story, Tailwind or not.
 */
const BASE_FONT_ID = 'et-storybook-base-font';
function ensureBaseFont() {
  if (document.getElementById(BASE_FONT_ID)) return;
  const style = document.createElement('style');
  style.id = BASE_FONT_ID;
  style.textContent =
    '#storybook-root, #storybook-docs { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }';
  document.head.appendChild(style);
}

/**
 * Tailwind lives in one `<style>` element this file owns, always on, the same in the dev
 * server and the built Storybook. Its reset (preflight) applies inside the wrapper
 * `withTailwind` puts around a Tailwind story, and to a docs page's own text down to the edge
 * of each story; no other story gets it (tailwind.css).
 */
const TAILWIND_ID = 'et-storybook-tailwind';
function tailwindSheet(): HTMLStyleElement {
  let el = document.getElementById(TAILWIND_ID) as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement('style');
    el.id = TAILWIND_ID;
    el.textContent = tailwindCss;
    document.head.appendChild(el);
  }
  return el;
}
tailwindSheet();
if (import.meta.hot) {
  // A story gained a class: swap the rules in place instead of reloading the preview.
  import.meta.hot.accept('./tailwind.css?inline', (mod) => {
    if (mod) tailwindSheet().textContent = mod.default as string;
  });
}

/**
 * Tailwind is for the Tailwind stories: those named `Tailwind — …`, and any other story
 * styled with Tailwind utilities, which says so with `parameters: { tailwind: true }`.
 * Each of them renders inside `<div data-tailwind-story>`, where Tailwind's reset applies
 * (tailwind.css). Every other story — Default, the behaviour stories, every `CSS — …` — gets
 * the browser's own defaults plus the base font: bordered buttons, default inputs, list
 * bullets. That is what a consumer without Tailwind installs, and the `CSS — …` stories
 * prove their rules are the whole design.
 *
 * A wrapper rather than a page-wide switch, because on a docs page every story shares one
 * document. The switch this replaces disabled the whole Tailwind stylesheet, so on a docs
 * page whichever story rendered last decided for all of them. It therefore stayed on there,
 * and every docs page ran its Default and CSS stories on Tailwind's reset (as the canvas did
 * for every story but a CSS one). A wrapper marks one story wherever it is mounted: the
 * canvas, a docs page, the test runner. `pnpm audit:theme` keeps utility classes out
 * of every other story, and `scripts/scan-tailwind-stories.mjs` checks the rendered page.
 */
const isTailwindStory = (context: StoryContext) =>
  context.parameters.tailwind === true || context.name.startsWith('Tailwind');

const withTailwind = (story: PartialStoryFn, context: StoryContext) => {
  ensureBaseFont();
  return isTailwindStory(context) ? html`<div data-tailwind-story>${story()}</div>` : story();
};

/**
 * `stateMarks: true` wraps an unstyled story in `[data-story-state-marks]`, which turns on
 * state-marks.css: an outline on whatever is checked, selected, pressed or current, faded
 * disabled parts. For stories named for a state that bare markup cannot draw ("Checked",
 * "3 of 5"). A wrapper rather than a page-wide switch, so on a docs page it marks only the
 * stories that ask.
 */
const withStateMarks = (story: PartialStoryFn, context: StoryContext) =>
  context.parameters.stateMarks ? html`<div data-story-state-marks>${story()}</div>` : story();

/**
 * Light or dark. The toolbar's Theme switch (or `&globals=theme:dark` in the URL, which is
 * how the showcase site passes its own setting to the story frame) decides; `system`
 * follows the operating system and keeps following it.
 *
 * The switch sets three things on the root, one per way a stylesheet can ask:
 * `color-scheme` (what `light-dark()` in the demo theme and the browser's own controls
 * read), the `dark` class (Tailwind's `dark:` variant) and `data-theme`.
 */
type ThemeChoice = 'system' | 'light' | 'dark';
const THEME_EVENT = 'et-storybook-theme';
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
let themeChoice: ThemeChoice = themeFromUrl();

function themeFromUrl(): ThemeChoice {
  const globals = new URLSearchParams(window.location.search).get('globals') ?? '';
  const match = /(?:^|;)theme:(system|light|dark)(?:;|$)/.exec(globals);
  return (match?.[1] as ThemeChoice | undefined) ?? 'system';
}
const isDark = () => themeChoice === 'dark' || (themeChoice === 'system' && systemDark.matches);

function applyTheme(choice: ThemeChoice = themeChoice) {
  themeChoice = choice;
  const dark = isDark();
  const root = document.documentElement;
  root.classList.toggle('dark', dark);
  root.dataset.theme = dark ? 'dark' : 'light';
  root.style.colorScheme = dark ? 'dark' : 'light';
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { dark } }));
}
applyTheme();
systemDark.addEventListener('change', () => applyTheme());

const withTheme = (story: PartialStoryFn, context: StoryContext) => {
  const choice = (context.globals.theme as ThemeChoice | undefined) ?? 'system';
  if (choice !== themeChoice) applyTheme(choice);
  return story();
};

/**
 * Docs pages follow the same switch: Storybook's own docs theme, on the demo's page colours,
 * in the brand's type and accent (brand.ts).
 */
const DOCS_THEMES = {
  light: {
    ...themes.light,
    ...docsBrand('light'),
    appContentBg: '#ffffff',
    appPreviewBg: '#ffffff',
  },
  dark: {
    ...themes.dark,
    ...docsBrand('dark'),
    appBg: '#0f172a',
    appContentBg: '#0f172a',
    appPreviewBg: '#0f172a',
  },
};
function ThemedDocsContainer(props: any) {
  const [dark, setDark] = useState(isDark());
  useEffect(() => {
    // Only docs pages are set in the brand's type, so only they fetch it: a story's canvas
    // (and the test runner, which mounts stories alone) never does.
    loadBrandFonts();
    const onTheme = (event: Event) =>
      setDark((event as CustomEvent<{ dark: boolean }>).detail.dark);
    // An MDX page mounts no story, so no decorator runs there: listen to the toolbar itself.
    const onGlobals = ({ globals }: { globals: { theme?: ThemeChoice } }) =>
      applyTheme(globals.theme ?? 'system');
    window.addEventListener(THEME_EVENT, onTheme);
    props.context.channel.on(GLOBALS_UPDATED, onGlobals);
    return () => {
      window.removeEventListener(THEME_EVENT, onTheme);
      props.context.channel.off(GLOBALS_UPDATED, onGlobals);
    };
  }, []);
  const theme = dark ? DOCS_THEMES.dark : DOCS_THEMES.light;
  // Every docs page opens with the notice about the ready-made themes, until it is dismissed
  // (themes.ts).
  return createElement(
    DocsContainer,
    { ...props, theme },
    createElement(ThemesNotice, { dark, fontFamily: theme.fontBase }),
    props.children,
  );
}

// Stencil components render asynchronously after being connected to the DOM.
// The default Storybook mount resolves immediately after renderToCanvas, before
// Stencil has finished rendering. By overriding mount we wait for every
// componentOnReady() before the play function starts.
// Mirrors packages/core/src/e2e-utils.ts's setContent() two-phase wait (see
// its comment for why): whenDefined() first, since a not-yet-defined custom
// element has no componentOnReady() to call; then componentOnReady() on
// every Stencil element present. Two rounds — a parent component (e.g.
// radio-group) can render new Stencil child elements (radio) inside its own
// componentDidLoad, which the first querySelectorAll('*') pass runs before
// they exist — so settle once, then repeat the same discovery+wait pass to
// catch anything created in that gap, before the final rAF settle.
async function waitForStencilElements(canvasElement: HTMLElement) {
  const tags = new Set(
    Array.from(canvasElement.querySelectorAll('*'))
      .filter((el) => el.tagName.includes('-') && el.tagName.toLowerCase() !== 'slot-fb')
      .map((el) => el.tagName.toLowerCase()),
  );
  if (tags.size > 0) {
    await Promise.all([...tags].map((tag) => customElements.whenDefined(tag)));
  }
  const stencilEls = Array.from(canvasElement.querySelectorAll('*')).filter(
    (el: any) => typeof el.componentOnReady === 'function',
  ) as any[];
  if (stencilEls.length > 0) {
    await Promise.all(stencilEls.map((el: any) => el.componentOnReady()));
  }
}

function stencilMount(context: any) {
  return async () => {
    await context.renderToCanvas();
    const canvasElement: HTMLElement | null = context.canvasElement ?? null;
    if (canvasElement) {
      await waitForStencilElements(canvasElement);
      await waitForStencilElements(canvasElement);
      // Stencil parent components may update child props inside componentDidLoad
      // which queues additional async renders.  Two rAF passes let those settle.
      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
    return context.canvas;
  };
}

const preview: Preview = {
  mount: stencilMount as any,
  decorators: [withStateMarks, withActions, withTailwind, withTheme],
  globalTypes: {
    theme: {
      description: 'Colour theme of the canvas',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        dynamicTitle: true,
        items: [
          { value: 'system', title: 'System theme', icon: 'browser' },
          { value: 'light', title: 'Light theme', icon: 'sun' },
          { value: 'dark', title: 'Dark theme', icon: 'moon' },
        ],
      },
    },
  },
  initialGlobals: { theme: 'system' },
  parameters: {
    // Off unless the story is a Tailwind one (see `withTailwind`).
    tailwind: false,
    stateMarks: false,
    docs: { container: ThemedDocsContainer },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      config: {
        rules: [
          {
            // Off: most stories show the components unstyled (the library is headless), in
            // the browser's default colours, so contrast would measure the demo, not the
            // component.
            id: 'color-contrast',
            enabled: false,
          },
        ],
      },
      // Every story's axe run fails the test runner (`pnpm --filter @empty-tortilla/storybook
      // test`), after its play. A story that is a deliberate exception sets
      // `parameters: { a11y: { test: 'todo' } }` with a comment saying why.
      test: 'error',
    },
  },
};

export default preview;
