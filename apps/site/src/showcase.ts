// The stylesheets are linked in components/index.html.
import componentIndex, { type ElementEntry } from 'virtual:component-index';
import { fillTable, onThemeChange, themeSetting, withTheme } from './page';
import { categoryIcon } from './categories';

// The page is built from the library: header, catalogue, element page, API tables.
import '@empty-tortilla/core/components/empty-tortilla-skip-nav.js';
import '@empty-tortilla/core/components/empty-tortilla-link.js';
import '@empty-tortilla/core/components/empty-tortilla-toggle-group.js';
import '@empty-tortilla/core/components/empty-tortilla-toggle-group-item.js';
import '@empty-tortilla/core/components/empty-tortilla-collapsible.js';
import '@empty-tortilla/core/components/empty-tortilla-accordion.js';
import '@empty-tortilla/core/components/empty-tortilla-accordion-item.js';
import '@empty-tortilla/core/components/empty-tortilla-text-field.js';
import '@empty-tortilla/core/components/empty-tortilla-badge.js';
import '@empty-tortilla/core/components/empty-tortilla-breadcrumb.js';
import '@empty-tortilla/core/components/empty-tortilla-breadcrumb-item.js';
import '@empty-tortilla/core/components/empty-tortilla-select.js';
import '@empty-tortilla/core/components/empty-tortilla-data-table-primitive.js';
import '@empty-tortilla/core/components/empty-tortilla-icon.js';
import './icons';

type LinkEl = HTMLElement & { href?: string; current?: string };

/** The mark an external link wears: the icon, and the words a screen reader says instead. */
const EXTERNAL_MARK =
  '<span slot="end-icon" class="external-mark"><empty-tortilla-icon icon="lucide:external-link" size="14"></empty-tortilla-icon><span class="visually-hidden"> (opens in a new tab)</span></span>';

interface ApiRow {
  name?: string;
  attr?: string;
  type?: string;
  default?: string;
  docs?: string;
  required?: boolean;
  event?: string;
  detail?: string;
  signature?: string;
}
interface ElementData {
  tag: string;
  docs: string;
  props: ApiRow[];
  events: ApiRow[];
  methods: ApiRow[];
  slots: ApiRow[];
  parts: ApiRow[];
  styles: ApiRow[];
}
interface StoryEntry {
  id: string;
  title: string;
  name: string;
  type: 'story' | 'docs';
}

const base = import.meta.env.BASE_URL;
// Storybook at /storybook/ in both modes (vite.config.ts serves the last build there in dev).
const storybookUrl = `${base}storybook/`;
// The ready-made themes have a showcase of their own, with the same addresses as this one
// (`?c=<tag>`): an element's page here links to its page there.
const themesShowcaseUrl = 'https://css-themes.empty-tortilla.com/components/';

// Links into Storybook carry the Theme setting, so it opens in the theme this page is in.
function linkStorybook() {
  for (const link of document.querySelectorAll<LinkEl>('[data-sb]')) {
    link.href = withTheme(storybookUrl);
  }
}
linkStorybook();

// ── Every element in catalogue order: primaries with their sub-elements right after.
const elements: ElementEntry[] = componentIndex.flatMap((g) =>
  g.components.flatMap((c) => [c, ...c.children]),
);
const byTag = new Map(elements.map((e) => [e.tag, e]));

function currentTag(): string {
  const wanted = new URLSearchParams(location.search).get('c');
  return wanted && byTag.has(wanted) ? wanted : elements[0].tag;
}
const pageUrl = (tag: string) => `?c=${tag}`;

// ── Sidebar: one empty-tortilla-accordion section per category, one open at a time (the
// current component's to start with), so the catalogue fits on screen. A category's trigger is not a heading
// (no heading level): the catalogue comes before the element's <h1> in the page, and headings
// ahead of it would break the outline.
type AccordionItem = HTMLElement & { open: boolean };
const nav = document.getElementById('catalogue-nav')!;
const groups = document.createElement('empty-tortilla-accordion');
groups.className = 'catalogue-groups';
/** Each category's section, and the category of every element. */
const sectionOf = new Map<string, AccordionItem>();
const categoryItems: { item: AccordionItem; category: string }[] = [];
for (const group of componentIndex) {
  const item = document.createElement('empty-tortilla-accordion-item') as AccordionItem;
  item.setAttribute('value', group.category);
  const trigger = document.createElement('span');
  trigger.slot = 'trigger';
  trigger.className = 'group';
  const count = document.createElement('span');
  count.className = 'group-count';
  count.textContent = String(group.components.length);
  trigger.append(categoryIcon(group.category), group.category, count);
  const chevron = document.createElement('span');
  chevron.slot = 'trigger-icon';
  chevron.className = 'group-chevron';
  chevron.setAttribute('aria-hidden', 'true');
  const content = document.createElement('div');
  content.slot = 'content';
  const list = document.createElement('ul');
  list.setAttribute('aria-label', `${group.category} components`);
  for (const comp of group.components) {
    list.append(navItem(comp));
    sectionOf.set(comp.tag, item);
    for (const child of comp.children) {
      list.append(navItem(child, true));
      sectionOf.set(child.tag, item);
    }
  }
  content.append(list);
  item.append(trigger, chevron, content);
  groups.append(item);
  categoryItems.push({ item, category: group.category });
}
nav.append(groups);

/** Opens the current element's category; with `only`, closes every other one. */
function openCurrentCategory(only: boolean) {
  const current = sectionOf.get(currentTag());
  for (const { item } of categoryItems) {
    if (item === current) item.open = true;
    else if (only) item.open = false;
  }
}
function navItem(entry: ElementEntry, isChild = false): HTMLLIElement {
  const item = document.createElement('li');
  if (isChild) item.className = 'child';
  const link = document.createElement('empty-tortilla-link');
  link.setAttribute('href', pageUrl(entry.tag));
  link.setAttribute('label', entry.name);
  link.dataset.tag = entry.tag;
  link.dataset.search = `${entry.name} ${entry.tag}`.toLowerCase();
  item.append(link);
  return item;
}

const filter = document.getElementById('filter') as HTMLElement & { value?: string };
const filterStatus = document.getElementById('filter-status') as HTMLElement & { label?: string };
function applyFilter() {
  const q = (filter.value ?? '').trim().toLowerCase();
  let hits = 0;
  for (const item of nav.querySelectorAll<HTMLLIElement>('li')) {
    const hit = !q || (item.firstElementChild as HTMLElement).dataset.search!.includes(q);
    item.hidden = !hit;
    if (hit) hits += 1;
  }
  // Filtering opens every category with a match and hides the rest; clearing the filter goes
  // back to the current element's category alone.
  groups.toggleAttribute('multiple', !!q);
  for (const { item } of categoryItems) {
    const any = !!item.querySelector('li:not([hidden])');
    item.hidden = !any;
    if (q) item.open = any;
  }
  if (!q) openCurrentCategory(true);
  // Said as well as shown: the list shrinking is silent to a screen reader, and an empty
  // list looks like a broken one.
  filterStatus.label = !q
    ? ''
    : hits === 0
      ? 'No components match.'
      : `${hits} ${hits === 1 ? 'component' : 'components'}`;
  filterStatus.classList.toggle('is-empty', !q);
}
// The text field reports every edit, the search field's own clear button included.
filter.addEventListener('emptyTortillaTextFieldInput', (event) => {
  filter.value = (event as CustomEvent<string>).detail;
  applyFilter();
});

// The catalogue is a sidebar on wide screens and a collapsed disclosure on narrow ones.
const catalogue = document.getElementById('catalogue') as HTMLElement & { open: boolean };
const wide = matchMedia('(min-width: 900px)');
const syncCatalogue = () => {
  catalogue.open = wide.matches;
};
syncCatalogue();
wide.addEventListener('change', syncCatalogue);

/**
 * Brings the current component into view inside the catalogue, and only there:
 * `scrollIntoView` would scroll the page as well, and a page that opens half-way down is
 * worse than a sidebar that has not caught up.
 */
function revealCurrent() {
  const link = nav.querySelector<HTMLElement>('a[aria-current="page"]');
  if (!link || !catalogue.open) return;
  const linkBox = link.getBoundingClientRect();
  const box = nav.getBoundingClientRect();
  if (linkBox.top >= box.top && linkBox.bottom <= box.bottom) return;
  nav.scrollTop += linkBox.top - box.top - nav.clientHeight / 2;
}
for (const name of ['emptyTortillaCollapsibleOpen', 'emptyTortillaCollapsibleClose'])
  catalogue.addEventListener(name, () => requestAnimationFrame(revealCurrent));

// ── Storybook's own index tells us which stories each element has.
let storyIndex: Promise<StoryEntry[]> | undefined;
function loadStoryIndex(): Promise<StoryEntry[]> {
  storyIndex ??= fetch(`${storybookUrl}index.json`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((json: { entries: Record<string, StoryEntry> }) => Object.values(json.entries))
    .catch(() => []);
  return storyIndex;
}

async function loadElement(tag: string): Promise<ElementData> {
  const r = await fetch(`${base}components/data/${tag}.json`);
  if (!r.ok) throw new Error(`No API data for ${tag}`);
  return r.json();
}

// ── Rendering.
const main = document.getElementById('element')!;

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Inline markdown-lite: backticks become <code>, everything else is escaped. */
const inline = (s = '') =>
  escape(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\n+/g, ' ');

/** The first paragraph of the Stencil doc comment, minus the leading "`tag` —". */
function summary(docs: string): string {
  const first = docs.split(/\n\s*\n/)[0] ?? '';
  return first.replace(/^`[^`]+`\s*[—-]+\s*/, '');
}

/** The rows of each API table, by its id, filled in once the page markup is in place. */
const apiRows = new Map<string, string>();

/**
 * One API table: an empty-tortilla-data-table-primitive named after its heading (the
 * primitive makes its scroll box a focusable, named region while the table overflows). Its
 * rows are parsed in a template (see fillTable), since inside the element's tag the parser
 * would drop them.
 */
function table(caption: string, headers: string[], rows: string[][]): string {
  if (rows.length === 0) return '';
  const id = `api-${caption.toLowerCase().replace(/[^a-z]+/g, '-')}`;
  apiRows.set(
    id,
    `<thead slot="header"><tr>${headers.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>` +
      `<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>`,
  );
  return `
    <section class="api" aria-labelledby="${id}-title">
      <h2 id="${id}-title">
        ${caption}
        <empty-tortilla-badge outer-class="category-count" label="${rows.length}"></empty-tortilla-badge>
      </h2>
      <empty-tortilla-data-table-primitive
        data-api-table="${id}"
        label="${caption}"
      ></empty-tortilla-data-table-primitive>
    </section>`;
}

const code = (s?: string) => (s ? `<code>${escape(s)}</code>` : '');

const isShowcaseStory = (name: string) => name === 'Default' || /^(Tailwind|CSS)\s*—/.test(name);

/** Points the story frame and its link at the current story, in the current theme. */
let showStory: (() => void) | undefined;
onThemeChange(() => {
  linkStorybook();
  showStory?.();
});

// ── Tab into the story frame and focus is in another document: nothing out here matches
// `:focus`, and an unstyled story may draw no ring of its own. The page loses focus at that
// moment with the frame as its active element, which is the one sign it gets; the stage
// around the frame then wears the ring until focus comes back.
let tabbing = false;
addEventListener('keydown', (event) => {
  tabbing = event.key === 'Tab';
});
// The key comes up here only when focus stayed in this page; a later click into the frame
// must not look like that Tab.
addEventListener('keyup', () => {
  tabbing = false;
});
addEventListener('blur', () => {
  const inFrame = tabbing && document.activeElement?.id === 'story-frame';
  document.getElementById('story-stage')?.classList.toggle('has-focus', inFrame);
  tabbing = false;
});
addEventListener('focus', () => {
  document.getElementById('story-stage')?.classList.remove('has-focus');
});

/**
 * Shows one element. `moveFocus` is for in-page navigation: the link that was activated
 * may be gone (the pager) or hidden (the closed catalogue), so focus goes to the new
 * heading, which also announces it, as a page load would.
 */
async function render(tag: string, moveFocus = false) {
  const entry = byTag.get(tag)!;
  const position = elements.indexOf(entry);
  const prev = elements[position - 1];
  const next = elements[position + 1];

  document.title = `${entry.name} · empty-tortilla`;
  for (const link of nav.querySelectorAll<LinkEl>('empty-tortilla-link')) {
    link.current = link.dataset.tag === tag ? 'page' : undefined;
  }
  // Its category opens, the others close.
  openCurrentCategory(true);
  requestAnimationFrame(revealCurrent);

  main.innerHTML = '<p class="loading">Loading…</p>';
  const [data, stories] = await Promise.all([loadElement(tag).catch(() => null), loadStoryIndex()]);
  if (currentTag() !== tag) return; // navigated on while loading

  // The showcase shows the shipped element and its two styled treatments; the rest of an
  // element's stories (states, edge cases) live in Storybook.
  const own = stories.filter(
    (s) => s.title === entry.title && s.type === 'story' && isShowcaseStory(s.name),
  );
  // The preview opens on a styled story when there is one: the unstyled Default (the library
  // as shipped) is often an invisible control with a bare label, which reads as "nothing
  // rendered". Default stays in the picker.
  const firstStory = own.find((s) => s.name !== 'Default') ?? own[0];
  const docsEntry = stories.find((s) => s.title === entry.title && s.type === 'docs');
  const docsUrl = `${storybookUrl}?path=/docs/${docsEntry?.id ?? entry.docsId}`;

  main.innerHTML = `
    <header class="element-head">
      <empty-tortilla-breadcrumb class="crumb">
        <empty-tortilla-breadcrumb-item href="../#components" label="Components"></empty-tortilla-breadcrumb-item>
        <empty-tortilla-breadcrumb-item current label="${escape(entry.name)}"></empty-tortilla-breadcrumb-item>
      </empty-tortilla-breadcrumb>
      <h1 tabindex="-1">${escape(entry.name)}</h1>
      <p class="tag">
        <empty-tortilla-badge outer-class="tag-chip" label="&lt;${entry.tag}&gt;"></empty-tortilla-badge>
      </p>
      <p class="summary">${data ? inline(summary(data.docs)) : 'No description available.'}</p>
    </header>

    <section class="story" aria-labelledby="story-title">
      <div class="story-bar">
        <h2 id="story-title">Live story</h2>
        <empty-tortilla-select
          id="story-select"
          class="story-pick ${own.length ? '' : 'is-hidden'}"
          label="Story"
          value="${firstStory?.id ?? ''}"
        >
          ${own.map((s) => `<option value="${s.id}">${escape(s.name)}</option>`).join('')}
        </empty-tortilla-select>
        <empty-tortilla-link id="open-story" external outer-class="cta" href="${docsUrl}">
          Open in Storybook${EXTERNAL_MARK}
        </empty-tortilla-link>
      </div>
      <div id="story-stage" class="story-stage">
        <iframe
          id="story-frame"
          class="story-frame"
          title="${escape(entry.name)} story"
          loading="lazy"
        ></iframe>
      </div>
      <p class="story-note">
        Default renders unstyled — the library as shipped; the Tailwind and CSS stories are styled.
        Storybook has controls, an accessibility report and the keyboard map for each.
        <empty-tortilla-link id="open-docs" external href="${docsUrl}" label="Docs page">${EXTERNAL_MARK}</empty-tortilla-link>
      </p>
      <p class="story-note">
        For a finished look, the ready-made themes style this element too.
        <empty-tortilla-link id="open-themes" external href="${themesShowcaseUrl}?c=${entry.tag}" label="${escape(entry.name)} in the themes">${EXTERNAL_MARK}</empty-tortilla-link>
      </p>
    </section>

    ${
      data
        ? table(
            'Props',
            ['Attribute', 'Property', 'Type', 'Default', 'Description'],
            data.props.map((p) => [
              code(p.attr),
              code(p.name),
              code(p.type),
              code(p.default),
              inline(p.docs),
            ]),
          ) +
          table(
            'Events',
            ['Event', 'Detail', 'Description'],
            data.events.map((e) => [code(e.event), code(e.detail), inline(e.docs)]),
          ) +
          table(
            'Slots',
            ['Slot', 'Description'],
            data.slots.map((s) => [code(s.name || '(default)'), inline(s.docs)]),
          ) +
          table(
            'Parts',
            ['data-part', 'Description'],
            data.parts.map((p) => [code(p.name), inline(p.docs)]),
          ) +
          table(
            'CSS custom properties',
            ['Property', 'Description'],
            data.styles.map((s) => [code(s.name), inline(s.docs)]),
          ) +
          table(
            'Methods',
            ['Method', 'Description'],
            data.methods.map((m) => [code(m.signature ?? m.name), inline(m.docs)]),
          )
        : '<p class="loading">The API data for this element did not load.</p>'
    }

    <nav class="pager" aria-label="Neighbouring components">
      ${prev ? `<empty-tortilla-link class="pager-prev" href="${pageUrl(prev.tag)}" rel="prev"><span>Previous</span>${escape(prev.name)}</empty-tortilla-link>` : '<span></span>'}
      ${next ? `<empty-tortilla-link class="pager-next" href="${pageUrl(next.tag)}" rel="next"><span>Next</span>${escape(next.name)}</empty-tortilla-link>` : ''}
    </nav>
  `;

  for (const el of main.querySelectorAll<HTMLElement>('[data-api-table]')) {
    fillTable(el, apiRows.get(el.dataset.apiTable!) ?? '');
  }
  apiRows.clear();

  const select = own.length
    ? main.querySelector<HTMLElement & { value?: string }>('#story-select')
    : null;
  const frame = main.querySelector<HTMLIFrameElement>('#story-frame')!;
  const open = main.querySelector<LinkEl>('#open-story')!;
  const docs = main.querySelector<LinkEl>('#open-docs')!;
  // The frame is told the setting itself, System included, and follows the operating
  // system on its own from there; a new setting reloads it with the new one.
  showStory = () => {
    const id = select?.value;
    const story = id ? `id=${id}&viewMode=story` : `id=${entry.docsId}&viewMode=docs`;
    frame.src = `${storybookUrl}iframe.html?${story}&globals=theme:${themeSetting()}`;
    open.href = withTheme(id ? `${storybookUrl}?path=/story/${id}` : docsUrl);
    docs.href = withTheme(docsUrl);
  };
  select?.addEventListener('emptyTortillaSelectChange', (event) => {
    select.value = (event as CustomEvent<string>).detail;
    showStory?.();
  });
  showStory();

  if (moveFocus) main.querySelector('h1')?.focus({ preventScroll: true });
}

// ── On a wide screen the element scrolls in its own pane, whose scrollbar's room is kept
// (scrollbar-gutter). Its width — zero where scrollbars overlay the content — lets the
// stylesheet hang that room past the column, so the cards line up with the header.
const measureScrollbar = () => {
  const style = getComputedStyle(main);
  const width =
    main.offsetWidth -
    main.clientWidth -
    parseFloat(style.borderLeftWidth) -
    parseFloat(style.borderRightWidth);
  document.documentElement.style.setProperty('--pane-scrollbar', `${Math.max(width, 0)}px`);
};
new ResizeObserver(measureScrollbar).observe(main);

// ── In-page navigation keeps the sidebar and filter state.
document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="?c="]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
  event.preventDefault();
  history.pushState(null, '', link.href);
  // Back to the top of the element: of its own pane on a wide screen (the page does not
  // scroll there), of the page on a narrow one.
  if (wide.matches) main.scrollTo({ top: 0 });
  else {
    catalogue.open = false;
    main.scrollIntoView({ block: 'start' });
  }
  render(currentTag(), true);
});
addEventListener('popstate', () => render(currentTag(), true));

render(currentTag());
