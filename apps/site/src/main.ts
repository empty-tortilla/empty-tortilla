// The stylesheets are linked in index.html. The demo stylesheet is imported here again, as
// text, for the source panel.
import fillingCss from './filling.css?raw';
import { highlightCss, highlightHtml, highlightScript } from './highlight';
import componentIndex from 'virtual:component-index';
import { fillTable, onThemeChange, withTheme } from './page';
import { CATEGORY_INFO, categoryIcon } from './categories';

// Only the tags the page uses. Each import registers its element; nothing else is bundled.
import '@empty-tortilla/core/components/empty-tortilla-tabs.js';
import '@empty-tortilla/core/components/empty-tortilla-tab-panel.js';
import '@empty-tortilla/core/components/empty-tortilla-text-field.js';
import '@empty-tortilla/core/components/empty-tortilla-select.js';
import '@empty-tortilla/core/components/empty-tortilla-switch.js';
import '@empty-tortilla/core/components/empty-tortilla-checkbox.js';
import '@empty-tortilla/core/components/empty-tortilla-slider.js';
import '@empty-tortilla/core/components/empty-tortilla-progress.js';
import '@empty-tortilla/core/components/empty-tortilla-badge.js';
import '@empty-tortilla/core/components/empty-tortilla-button.js';
import '@empty-tortilla/core/components/empty-tortilla-tooltip.js';
import '@empty-tortilla/core/components/empty-tortilla-accordion.js';
import '@empty-tortilla/core/components/empty-tortilla-accordion-item.js';
import '@empty-tortilla/core/components/empty-tortilla-dialog.js';
import '@empty-tortilla/core/components/empty-tortilla-avatar.js';
import '@empty-tortilla/core/components/empty-tortilla-toggle-group.js';
import '@empty-tortilla/core/components/empty-tortilla-toggle-group-item.js';
// The page itself is built from the library too: header, code, cards, tables, the index.
import '@empty-tortilla/core/components/empty-tortilla-skip-nav.js';
import '@empty-tortilla/core/components/empty-tortilla-link.js';
import '@empty-tortilla/core/components/empty-tortilla-code-block.js';
import '@empty-tortilla/core/components/empty-tortilla-copy-button.js';
import '@empty-tortilla/core/components/empty-tortilla-card.js';
import '@empty-tortilla/core/components/empty-tortilla-icon.js';
import { frameworkMarks } from './icons';
import '@empty-tortilla/core/components/empty-tortilla-masonry.js';
import '@empty-tortilla/core/components/empty-tortilla-descriptions.js';
import '@empty-tortilla/core/components/empty-tortilla-data-table-primitive.js';

// ── Storybook lives next door, at /storybook/ — in development too (vite.config.ts serves the
// last build there), so links and frames use one address in both modes.
const storybookUrl = `${import.meta.env.BASE_URL}storybook/`;

// Its links carry the Theme setting, so Storybook opens in the theme this page is in.
function linkStorybook() {
  for (const link of document.querySelectorAll<HTMLElement & { href?: string }>('[data-sb]')) {
    link.href = withTheme(
      link.dataset.sb ? `${storybookUrl}?path=/docs/${link.dataset.sb}` : storybookUrl,
    );
  }
}
linkStorybook();
onThemeChange(linkStorybook);

// ── The navbar marks the section being read: "The idea" or "Reuse" while that section is the one
// under the sticky header, nothing elsewhere. `aria-current="location"`, so a screen reader
// hears it too, and the stylesheet styles it like the current page.
type NavLink = HTMLElement & { current?: string };
const spied = ['idea', 'reuse']
  .map((id) => ({
    section: document.getElementById(id),
    link: document.querySelector<NavLink>(`.top nav [href="#${id}"]`),
  }))
  .filter((s): s is { section: HTMLElement; link: NavLink } => !!s.section && !!s.link);
const sections = [...document.querySelectorAll<HTMLElement>('main > section')];
let spyFrame = 0;
function markSection() {
  spyFrame = 0;
  // The line a reader is looking at: a little below the sticky header.
  const header = document.querySelector<HTMLElement>('.top')?.offsetHeight ?? 0;
  const line = header + innerHeight * 0.25;
  const current = sections.find((s) => {
    const box = s.getBoundingClientRect();
    return box.top <= line && box.bottom > line;
  });
  mark(current);
}
function mark(current: Element | undefined) {
  for (const { section, link } of spied)
    link.current = section === current ? 'location' : undefined;
}

// A click on an in-page link marks where it goes at once, and the spy rests until the smooth
// scroll has stopped: the sections it passes on the way are never marked. The target stays
// marked after it lands (the page bottom can stop short of putting it under the header); the
// reader's next scroll hands the navbar back to the spy.
let landing = 0;
function landed() {
  clearTimeout(landing);
  landing = 0;
}
function restFor(ms: number) {
  clearTimeout(landing);
  landing = window.setTimeout(landed, ms);
}
// Where `scrollend` exists, the rest lasts until it fires. Not a scroll-free pause: on a busy
// page the scroll events of one smooth scroll can arrive 200 ms apart, so a short pause would
// end the rest mid-way. 3 s is only a cap, in case the event never comes.
const SCROLL_REST = 'onscrollend' in window ? 3000 : 300;
addEventListener('click', (event) => {
  const anchor = (event.target as Element).closest?.('a[href*="#"]') as HTMLAnchorElement | null;
  if (!anchor || event.defaultPrevented || anchor.pathname !== location.pathname) return;
  const target = anchor.hash && document.getElementById(decodeURIComponent(anchor.hash.slice(1)));
  if (!target) return;
  // A spy pass already queued for this frame would undo the mark.
  cancelAnimationFrame(spyFrame);
  spyFrame = 0;
  mark(spied.find(({ section }) => section.contains(target))?.section);
  // The target already in view: nothing scrolls, and the rest ends shortly.
  restFor(150);
});
addEventListener('scrollend', landed);
addEventListener(
  'scroll',
  () => {
    if (landing) restFor(SCROLL_REST);
    else spyFrame ||= requestAnimationFrame(markSection);
  },
  { passive: true },
);
addEventListener('resize', () => (spyFrame ||= requestAnimationFrame(markSection)));
markSection();

// ── The install line in the hero: the framework picked beside it names the package to install
// (`data-package` on its option). The command shown and what its copy button copies change
// together, and `data-framework` on the picker says which mark its cell wears.
const framework = document.getElementById('install-framework') as HTMLElement & { value?: string };
const installCommand = document.getElementById('install-command') as HTMLElement & { code: string };
const installCopy = document.getElementById('install-copy') as HTMLElement & { value: string };
const frameworkOptions = [...framework.querySelectorAll('option')];
const installOf = (option: HTMLOptionElement) => `npm install ${option.dataset.package}`;
// Each framework's mark stands before its name, in the picker's cell and on its row of the
// list. The select draws both from the option's text alone, so a mark is a background image
// (site.css): one custom property per framework, made from the icons the tabs under "Reuse" show.
for (const [name, icon] of Object.entries(frameworkMarks)) {
  const box = `${icon.left ?? 0} ${icon.top ?? 0} ${icon.width ?? 16} ${icon.height ?? 16}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${icon.body}</svg>`;
  framework.style.setProperty(
    `--mark-${name}`,
    `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
  );
}
// The longest command of them all, as a CSS string: the stylesheet keeps room for it, so the
// line is one width whichever framework is picked.
installCommand.style.setProperty(
  '--longest',
  JSON.stringify(
    frameworkOptions.map(installOf).reduce((a, b) => (b.length > a.length ? b : a), ''),
  ),
);
function showInstall(picked: unknown) {
  const option = frameworkOptions.find(({ value }) => value === picked);
  if (!option) return;
  framework.dataset.framework = option.value;
  installCommand.code = installOf(option);
  installCopy.value = installOf(option);
}
framework.addEventListener('emptyTortillaSelectChange', (event) => {
  showInstall((event as CustomEvent).detail);
});
// Coming back to the page, the browser can restore the picker to the framework it was left on,
// with no event: the command follows what the picker shows.
addEventListener('pageshow', () => showInstall(framework.value));

// ── The demo stylesheet, shown verbatim next to the demo it styles.
// Highlighted, numbered, with a swatch beside every colour. The text is the file itself:
// copying from the block, or with the button, gives back exactly what is applied.
const source = document.getElementById('css-source')!;
source.innerHTML = highlightCss(fillingCss.trimEnd());
const ruleCount = fillingCss.match(/\{/g)?.length ?? 0;
document.getElementById('css-lines')!.textContent =
  `${fillingCss.trimEnd().split('\n').length} lines, ${ruleCount} rules`;

// The copy button copies the file itself, not the highlighted text.
(document.getElementById('css-copy') as HTMLElement & { value: string }).value = fillingCss;

// The markup snippets in "The idea" and the framework snippets in "One implementation, every
// framework", highlighted from their own text. A snippet's copy button copies that text.
for (const block of document.querySelectorAll<HTMLElement>('[data-lang]')) {
  const text = block.textContent ?? '';
  const copy = block.parentElement?.querySelector<HTMLElement & { value: string }>(
    '[data-copy-from="previous"]',
  );
  if (copy) copy.value = text;
  block.innerHTML = block.dataset.lang === 'js' ? highlightScript(text) : highlightHtml(text);
}

// ── The styling contract: a real <dl> (empty-tortilla-descriptions); each definition is the
// element with the matching slot, moved into its <dd>.
(document.getElementById('contract') as HTMLElement & { items: unknown[] }).items = [
  { term: 'data-part', slot: 'part' },
  { term: 'data-state', slot: 'state' },
  { term: 'data-empty-tortilla-component-name', slot: 'name' },
];

// ── The packages table: rows parsed in a <template>, moved into the primitive's table.
fillTable(
  document.getElementById('packages')!,
  (document.getElementById('packages-rows') as HTMLTemplateElement).content,
);

// ── "Everything else": every card has the same width — each group is laid out on as many
// columns as the largest group has cards — and stands in one row while a card can be at least
// FEATURE_MIN wide. Below that, every group becomes an accordion at once. Both forms are built
// from the same cards, and only one is ever shown (the other is `hidden`, so it is not read
// twice).
const FEATURE_MIN = 220;
const FEATURE_GAP = 14;
const chevron = () => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '16');
  svg.setAttribute('height', '16');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = '<path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" />';
  return svg;
};
const featureGroups = document.querySelector<HTMLElement>('.feature-groups')!;
const featureLayouts: { group: HTMLElement; list: HTMLElement; accordion: HTMLElement }[] = [];
for (const group of featureGroups.querySelectorAll<HTMLElement>('.feature-group')) {
  const list = group.querySelector<HTMLElement>('.features')!;
  const cards = [...list.querySelectorAll<HTMLElement>('.feature')];

  const accordion = document.createElement('empty-tortilla-accordion');
  accordion.className = 'features-accordion';
  accordion.setAttribute('multiple', '');
  accordion.setAttribute('heading-level', '4');
  cards.forEach((card, i) => {
    const item = document.createElement('empty-tortilla-accordion-item');
    item.setAttribute('value', String(i));
    const trigger = document.createElement('span');
    trigger.slot = 'trigger';
    trigger.className = 'feature-trigger';
    // A title's status badge is not part of its words: the trigger gets the words, then a
    // badge of its own (a new element, not a clone of one that has already rendered).
    const title = card.querySelector('h4')!;
    const status = title.querySelector('empty-tortilla-badge');
    const words = [...title.childNodes]
      .filter((node) => node !== status)
      .map((node) => node.textContent)
      .join('')
      .trim();
    const triggerTitle = document.createElement('span');
    triggerTitle.className = 'feature-trigger-title';
    triggerTitle.append(words);
    if (status) {
      const badge = document.createElement('empty-tortilla-badge');
      for (const name of ['label', 'outer-class'])
        badge.setAttribute(name, status.getAttribute(name) ?? '');
      triggerTitle.append(badge);
    }
    trigger.append(card.querySelector('.feature-icon')!.cloneNode(true), triggerTitle);
    const icon = chevron();
    icon.setAttribute('slot', 'trigger-icon');
    const content = document.createElement('div');
    content.slot = 'content';
    content.append(card.querySelector('p')!.cloneNode(true));
    item.append(trigger, icon, content);
    accordion.append(item);
  });
  group.append(accordion);
  featureLayouts.push({ group, list, accordion });
}
const featureColumns = Math.max(
  ...featureLayouts.map(({ list }) => list.querySelectorAll('.feature').length),
);
featureGroups.style.setProperty('--columns', String(featureColumns));
const fitFeatures = () => {
  const fits =
    featureGroups.clientWidth >= featureColumns * FEATURE_MIN + (featureColumns - 1) * FEATURE_GAP;
  for (const { group, list, accordion } of featureLayouts) {
    group.dataset.layout = fits ? 'row' : 'accordion';
    list.hidden = !fits;
    accordion.hidden = fits;
  }
};
new ResizeObserver(fitFeatures).observe(featureGroups);
fitFeatures();

// ── Styled / Unstyled. Unstyled, the demo root loses the class every rule is scoped to,
// and the components stand in browser defaults. Nothing is swapped in; there is nothing to
// swap. `data-mode` on the section tells the page which captions to show.
const demo = document.querySelector<HTMLElement>('.demo')!;
const demoRoot = document.getElementById('demo-root')!;
const modeControl = document.getElementById('filling-mode') as HTMLElement & { value: string };
modeControl.addEventListener('emptyTortillaToggleGroupChange', (event) => {
  // A single group is a radio group: one option is always chosen. Anything else is refused.
  const [mode] = (event as CustomEvent<string[]>).detail;
  if (mode !== 'styled' && mode !== 'unstyled') {
    event.preventDefault();
    return;
  }
  demo.dataset.mode = mode;
  demoRoot.classList.toggle('filling', mode === 'styled');
});

// ── The delete dialog's footer buttons.
const dialog = document.getElementById('delete-dialog') as HTMLElement & { open: boolean };
document.getElementById('delete-cancel')!.addEventListener('emptyTortillaButtonClick', () => {
  dialog.open = false;
});
document.getElementById('delete-confirm')!.addEventListener('emptyTortillaButtonClick', () => {
  dialog.open = false;
});

// ── Component index: one card per category — its icon, name, count and what it covers —
// listing every component, each opening its showcase page.

const index = document.getElementById('component-index')!;
for (const group of componentIndex) {
  const info = CATEGORY_INFO[group.category];
  const card = document.createElement('empty-tortilla-card');
  card.className = 'category';

  const header = document.createElement('div');
  header.slot = 'header';
  header.className = 'category-head';
  const icon = categoryIcon(group.category);
  const heading = document.createElement('h3');
  heading.textContent = group.category;
  const count = document.createElement('empty-tortilla-badge');
  count.setAttribute('label', `${group.components.length} components`);
  count.setAttribute('outer-class', 'category-count');
  header.append(icon, heading, count);

  const about = document.createElement('p');
  about.className = 'category-about';
  about.textContent = info?.about ?? '';

  const list = document.createElement('ul');
  list.setAttribute('aria-label', `${group.category} components`);
  for (const comp of group.components) {
    const item = document.createElement('li');
    const link = document.createElement('empty-tortilla-link');
    link.setAttribute('href', `${import.meta.env.BASE_URL}components/?c=${comp.tag}`);
    link.setAttribute('label', comp.name);
    link.title = comp.tag;
    item.append(link);
    list.append(item);
  }
  card.append(header, about, list);
  index.append(card);
}
