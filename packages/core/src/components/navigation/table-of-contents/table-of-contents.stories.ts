import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner, themeColor } from '../../../story-utils';

const ITEMS = [
  { id: 'toc-intro', text: 'Getting started', level: 2 },
  { id: 'toc-install', text: 'Installation', level: 3 },
  { id: 'toc-usage', text: 'Usage', level: 3 },
  { id: 'toc-api', text: 'API reference', level: 2 },
  { id: 'toc-props', text: 'Props', level: 3 },
];

const meta: Meta = {
  title: 'Navigation/Table of Contents',
  component: 'empty-tortilla-table-of-contents',
  tags: ['autodocs'],
  args: {
    ariaLabel: 'Table of contents',
    levels: '2,3',
    manualActive: false,
    scrollOffset: 0,
    onEmptyTortillaTableOfContentsChange: fn(),
  },
  argTypes: {
    items: { control: false, description: 'TocItem[] — set via a story fixture' },
    content: { control: 'text' },
    levels: { control: 'text' },
    activeId: { control: 'text' },
    manualActive: { control: 'boolean' },
    scrollOffset: { control: 'number' },
    ariaLabel: { control: 'text' },
    outerClass: { control: 'text' },
    listClass: { control: 'text' },
    itemClass: { control: 'text' },
    linkClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const render = (args: Record<string, any>, slotted: unknown = '') => html`
  <empty-tortilla-table-of-contents
    .items=${args.items}
    .content=${args.content}
    .levels=${args.levels ?? '2,3'}
    .activeId=${args.activeId}
    .manualActive=${args.manualActive ?? false}
    .scrollOffset=${args.scrollOffset ?? 0}
    .ariaLabel=${args.ariaLabel ?? 'Table of contents'}
    .outerClass=${args.outerClass}
    .listClass=${args.listClass}
    .itemClass=${args.itemClass}
    .linkClass=${args.linkClass}
    @emptyTortillaTableOfContentsChange=${args.onEmptyTortillaTableOfContentsChange}
    >${slotted}</empty-tortilla-table-of-contents
  >
`;

/**
 * An article for the styled stories to sit beside, so the rail has something to track.
 * `prefix` keeps its ids unique when both twins share the docs page: `content` is resolved
 * against the whole document, so a shared id would point the second rail at the first article.
 */
const article = (prefix: string) => html`
  <article id=${`${prefix}-doc`}>
    <h2 id=${`${prefix}-a`}>Getting started</h2>
    <p>Install the package and register the components.</p>
    <h3 id=${`${prefix}-a1`}>Installation</h3>
    <p>One package, no peer dependencies beyond your framework.</p>
    <h3 id=${`${prefix}-a2`}>Usage</h3>
    <p>Import the element and use it in your markup.</p>
    <h2 id=${`${prefix}-b`}>API reference</h2>
    <p>Every prop, event and part.</p>
    <h3 id=${`${prefix}-b1`}>Props</h3>
    <p>Class props for Tailwind, <code>data-part</code> for plain CSS.</p>
  </article>
`;

// ── Unstyled ───────────────────────────────────────────────────────────────
// A `<nav>` around nested `<ol>`s of links — the browser's own numbering and
// indentation, and nothing else. The nesting and `aria-current` you see here
// are the component's whole contribution; the rest is a stylesheet's job.

/**
 * Bare by design: a nested list of links with no classes and no stylesheet. The current entry
 * carries `aria-current="location"` and nothing you can see.
 */
export const Default: Story = {
  args: { items: ITEMS, activeId: 'toc-install' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('navigation', { name: 'Table of contents' })).toBeInTheDocument();
    // "location", not "page": this points at a position within the current page.
    const active = canvasElement.querySelector('[aria-current]')!;
    expect(active).toHaveAttribute('aria-current', 'location');
    expect(active).toHaveTextContent('Installation');
  }),
};

/**
 * Entries are nested by heading level rather than flattened with an indent class — the nesting
 * is what tells a screen reader that "Installation" sits under "Getting started".
 */
export const Nested: Story = {
  name: 'Nesting is real structure',
  args: { items: ITEMS },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const top = canvasElement.querySelector('[data-part="list"]')!;
    // Two h2s at the top level, each with its own nested list.
    expect(Array.from(top.children)).toHaveLength(2);
    expect(top.children[0]!.querySelector('[data-part="list"]')!.children).toHaveLength(2);
    expect(top.children[1]!.querySelector('[data-part="list"]')!.children).toHaveLength(1);
  }),
};

/**
 * Point `content` at a container and the headings are read from the document itself — including
 * assigning an `id` to any heading missing one, since a contents list that cannot link to its
 * targets is worse than none.
 */
export const FromTheDocument: Story = {
  name: 'Collected from the document',
  args: { content: '#toc-doc-bare', levels: '2,3' },
  render: (args) => html`
    ${render(args)}
    <article id="toc-doc-bare">
      <h2 id="doc-bare-a">Getting started</h2>
      <p>Install the package and register the components.</p>
      <h3>Installation</h3>
      <p>This heading has no id of its own; the component assigns one.</p>
      <h2 id="doc-bare-b">API reference</h2>
      <p>Every prop, event and part.</p>
    </article>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getAllByRole('link')).toHaveLength(3));
    const links = canvas.getAllByRole('link') as HTMLAnchorElement[];
    // Every link resolves to a real target, including the heading that had no id of its own.
    for (const link of links) {
      const id = link.getAttribute('href')!.slice(1);
      expect(id).not.toBe('');
      expect(canvasElement.querySelector(`[id="${id}"]`)).not.toBeNull();
    }
  }),
};

/**
 * With `manualActive` the scroll-spy is off: click an entry and it becomes the current one
 * (`aria-current="location"`). The bare list has no style for that, so it is outlined here.
 */
export const ClickSelects: Story = {
  name: 'Clicking an entry marks it',
  parameters: { stateMarks: true },
  args: { items: ITEMS, manualActive: true },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    // Capture phase, so it runs before anything else and the anchor's default never happens:
    // the entries are real links (correctly), but navigating the story iframe makes Storybook's
    // router remount the page, which closes the test connection rather than failing an
    // assertion.
    const block = (e: Event) => e.preventDefault();
    canvasElement.addEventListener('click', block, true);
    try {
      await userEvent.click(canvas.getByRole('link', { name: 'API reference' }));
      await waitFor(() =>
        expect(canvasElement.querySelector('[aria-current]')).toHaveTextContent('API reference'),
      );
      expect(args.onEmptyTortillaTableOfContentsChange).toHaveBeenCalledWith(
        expect.objectContaining({ detail: 'toc-api' }),
      );
    } finally {
      canvasElement.removeEventListener('click', block, true);
    }
  }),
};

// ── Styled: docs rail (Tailwind / CSS pair) ────────────────────────────────
// The sidebar every documentation site ends up with, next to the article it
// tracks. Three things do the work: kill the `<ol>` numbering and indent a
// nested entry's text instead; run a hairline down the whole rail with a border
// on each link; then recolour just that border (and the text, never its weight)
// for `[data-state="active"]`, so the marker is the same element in both states
// and never shifts the text.

export const TailwindStyled: Story = {
  name: 'Tailwind — Docs rail',
  parameters: { tailwind: true },
  args: {
    content: '#toc-tw-doc',
    activeId: 'toc-tw-a2',
    manualActive: true,
    outerClass: 'w-60 shrink-0 font-sans text-[13px] leading-5',
    listClass: 'm-0 list-none p-0',
    linkClass:
      'block border-s-2 border-line py-1.5 pe-2 ps-3 text-fg-muted no-underline motion-safe:transition-colors hover:border-line-strong hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=active]:border-accent data-[state=active]:text-fg [[data-part=list]_[data-part=list]_&]:ps-6',
  },
  render: (args) => html`
    <div class="flex flex-wrap items-start gap-10 font-sans">
      ${render(
        args,
        html`<p
          slot="label"
          class="mb-2 text-xs font-semibold uppercase tracking-wider text-fg-subtle"
        >
          On this page
        </p>`,
      )}
      <div
        class="max-w-[42ch] text-sm text-fg-muted [&_h2]:mb-1 [&_h2]:mt-6 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-fg [&_h2:first-child]:mt-0 [&_h3]:mb-1 [&_h3]:mt-4 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-fg [&_p]:m-0"
      >
        ${article('toc-tw')}
      </div>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getAllByRole('link')).toHaveLength(5));
    const active = canvasElement.querySelector('[data-state="active"]')!;
    expect(active).toHaveTextContent('Usage');
    expect(active.className).toContain('data-[state=active]:border-accent');
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Docs rail',
  // No Tailwind at all: these rules are the whole design, ready to paste into
  // your own stylesheet.
  parameters: { tailwind: false },
  args: {
    content: '#toc-css-doc',
    activeId: 'toc-css-a2',
    manualActive: true,
    outerClass: 'toc-rail',
  },
  render: (args) => html`
    <style>
      .toc-layout {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 40px;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .toc-rail {
        inline-size: 15rem;
        max-inline-size: 100%;
        font-size: 13px;
        line-height: 20px;
      }
      .toc-rail [slot='label'] {
        margin: 0 0 8px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
      .toc-rail [data-part='list'] {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      /* The hairline is a border on every link, so the active marker is a recolour
         rather than an extra element — nothing shifts when it moves. A nested entry
         indents its text, not its border, so the hairline runs straight down. */
      .toc-rail [data-part='link'] {
        display: block;
        padding: 6px 8px 6px 12px;
        border-inline-start: 2px solid var(--demo-line);
        color: var(--demo-fg-muted);
        text-decoration: none;
      }
      .toc-rail [data-part='list'] [data-part='list'] [data-part='link'] {
        padding-inline-start: 24px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .toc-rail [data-part='link'] {
          transition:
            color 150ms,
            border-color 150ms;
        }
      }
      .toc-rail [data-part='link']:hover {
        border-inline-start-color: var(--demo-line-strong);
        color: var(--demo-fg);
      }
      /* Colour and marker only: a heavier weight would widen the text and could rewrap it. */
      .toc-rail [data-part='link'][data-state='active'] {
        border-inline-start-color: var(--demo-accent);
        color: var(--demo-fg);
      }
      .toc-rail [data-part='link']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .toc-article {
        max-width: 42ch;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .toc-article h2 {
        margin: 24px 0 4px;
        font-size: 16px;
        line-height: 24px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .toc-article h2:first-child {
        margin-top: 0;
      }
      .toc-article h3 {
        margin: 16px 0 4px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .toc-article p {
        margin: 0;
      }
      /* The monospace stack at the text's own size (a bare monospace shrinks it). */
      .toc-article code {
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 1em;
      }
    </style>
    <div class="toc-layout">
      ${render(args, html`<p slot="label">On this page</p>`)}
      <div class="toc-article">${article('toc-css')}</div>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getAllByRole('link')).toHaveLength(5));
    const active = canvasElement.querySelector<HTMLElement>('[data-state="active"]')!;
    expect(active).toHaveTextContent('Usage');
    expect(getComputedStyle(active).borderInlineStartColor).toBe(themeColor('--demo-accent'));
  }),
};

// ── Styled: pill card (Tailwind / CSS pair) ────────────────────────────────
// A boxed variant for a page aside, where the rail's hairline would compete
// with the card's own border. The active entry becomes a filled pill instead —
// same `[data-state="active"]` hook, a completely different shape.

export const TailwindPills: Story = {
  name: 'Tailwind — Pill card',
  parameters: { tailwind: true },
  args: {
    items: ITEMS,
    activeId: 'toc-api',
    outerClass:
      'w-64 max-w-full rounded-lg border border-line bg-subtle p-3 font-sans text-[13px] leading-5',
    listClass: 'm-0 list-none space-y-0.5 p-0 [&_&]:ms-3 [&_&]:mt-0.5',
    // The ring is inset: the pills sit 2px apart, so an outside ring would cover the next one.
    linkClass:
      'block rounded-md px-3 py-1.5 text-fg-muted no-underline motion-safe:transition-colors hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=active]:bg-accent data-[state=active]:text-on-accent data-[state=active]:focus-visible:outline-on-accent',
  },
  render: (args) =>
    render(
      args,
      html`<p
        slot="label"
        class="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-fg-muted"
      >
        Contents
      </p>`,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const active = canvasElement.querySelector('[data-state="active"]')!;
    expect(active).toHaveTextContent('API reference');
    expect(active.className).toContain('data-[state=active]:bg-accent');
  }),
};

export const CSSPills: Story = {
  name: 'CSS — Pill card',
  parameters: { tailwind: false },
  args: { items: ITEMS, activeId: 'toc-api', outerClass: 'toc-card' },
  render: (args) => html`
    <style>
      .toc-card {
        box-sizing: border-box;
        inline-size: 16rem;
        max-inline-size: 100%;
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
        font-family: ui-sans-serif, system-ui, sans-serif;
        font-size: 13px;
        line-height: 20px;
      }
      .toc-card [slot='label'] {
        margin: 0 0 8px;
        padding-inline: 12px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--demo-fg-muted);
      }
      .toc-card [data-part='list'] {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .toc-card [data-part='list'] [data-part='list'] {
        margin-block-start: 2px;
        margin-inline-start: 12px;
      }
      .toc-card [data-part='item'] + [data-part='item'] {
        margin-block-start: 2px;
      }
      .toc-card [data-part='link'] {
        display: block;
        padding: 6px 12px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg-muted);
        text-decoration: none;
      }
      @media (prefers-reduced-motion: no-preference) {
        .toc-card [data-part='link'] {
          transition:
            background-color 150ms,
            color 150ms;
        }
      }
      .toc-card [data-part='link']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .toc-card [data-part='link'][data-state='active'] {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      /* Inset: the pills sit 2px apart, so an outside ring would cover the next one. On the
         accent pill the ring takes the pill's text colour, or it would vanish into the fill. */
      .toc-card [data-part='link']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .toc-card [data-part='link'][data-state='active']:focus-visible {
        outline-color: var(--demo-on-accent);
      }
    </style>
    ${render(args, html`<p slot="label">Contents</p>`)}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const active = canvasElement.querySelector<HTMLElement>('[data-state="active"]')!;
    expect(active).toHaveTextContent('API reference');
    expect(getComputedStyle(active).backgroundColor).toBe(themeColor('--demo-accent'));
  }),
};

// ── Styled: live scroll-spy (Tailwind / CSS pair) ──────────────────────────
// The two pairs above pin the active entry (`activeId` + `manualActive`). Here
// the scroll-spy drives it: scroll the page and the heading in the band near
// the top of the viewport marks its entry. A sticky header sits over the
// article, so `scrollOffset` moves the band below it and `scroll-margin-top`
// on the headings keeps a jump from parking a heading under it. The rail
// sticks beside the article from 640px up; below that it sits on top. The
// article ends in blank space so its last heading can scroll up into the band.

const SPY_SECTIONS = [
  {
    id: 'intro',
    level: 2,
    title: 'Getting started',
    body: [
      'Install the package, register the elements once at the root of your app, and every component is ready in plain HTML or any framework.',
      'Nothing ships styled: you bring the stylesheet, the library brings roles, keyboard support and state.',
    ],
  },
  {
    id: 'install',
    level: 3,
    title: 'Installation',
    body: [
      'Add the package with your package manager. There are no peer dependencies beyond your framework.',
      'The loader registers each element lazily, the first time it appears on the page.',
    ],
  },
  {
    id: 'usage',
    level: 3,
    title: 'Usage',
    body: [
      'Write the element in your markup like any other tag. Props are attributes or properties, and events bubble from the host.',
    ],
  },
  {
    id: 'theming',
    level: 2,
    title: 'Theming',
    body: [
      'Style each part through its data-part attribute in plain CSS, or pass utility classes through the class props.',
      'State lands in data-state, so an active, open or selected look is one attribute selector away.',
    ],
  },
  {
    id: 'api',
    level: 2,
    title: 'API reference',
    body: [
      'Every component documents its props, events, slots and parts. The class props mirror the parts one to one.',
    ],
  },
  {
    id: 'events',
    level: 3,
    title: 'Events',
    body: ['Events carry their payload in detail, so a listener never has to read the DOM back.'],
  },
];

/** The article the spy tracks; `prefix` keeps ids unique when both twins share the docs page. */
const spyArticle = (prefix: string) => html`
  <article id=${`${prefix}-doc`}>
    ${SPY_SECTIONS.map(
      (s) => html`
        ${s.level === 2
          ? html`<h2 id=${`${prefix}-${s.id}`}>${s.title}</h2>`
          : html`<h3 id=${`${prefix}-${s.id}`}>${s.title}</h3>`}
        ${s.body.map((p) => html`<p>${p}</p>`)}
      `,
    )}
  </article>
`;

const spyPlay =
  (prefix: string) =>
  async ({ canvasElement, args }: { canvasElement: HTMLElement; args: Record<string, any> }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getAllByRole('link')).toHaveLength(SPY_SECTIONS.length));
    // Bring a later heading up under the sticky header: the spy, not a click, moves the marker.
    canvasElement.querySelector(`#${prefix}-api`)!.scrollIntoView({ block: 'start' });
    await waitFor(() =>
      expect(canvasElement.querySelector('[aria-current="location"]')).toHaveTextContent(
        'API reference',
      ),
    );
    expect(args.onEmptyTortillaTableOfContentsChange).toHaveBeenCalledWith(
      expect.objectContaining({ detail: `${prefix}-api` }),
    );
    window.scrollTo(0, 0);
  };

export const TailwindScrollSpy: Story = {
  name: 'Tailwind — Scroll-spy',
  parameters: { tailwind: true },
  args: {
    content: '#spy-tw-doc',
    activeId: 'spy-tw-intro',
    manualActive: false,
    scrollOffset: 56,
    ariaLabel: 'On this page',
    outerClass: 'w-60 max-w-full font-sans text-[13px] leading-5',
    listClass: 'm-0 list-none p-0',
    linkClass:
      'block border-s-2 border-line py-1.5 pe-2 ps-3 text-fg-muted no-underline motion-safe:transition-colors hover:border-line-strong hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=active]:border-accent data-[state=active]:text-fg [[data-part=list]_[data-part=list]_&]:ps-6',
  },
  render: (args) => html`
    <div class="font-sans">
      <div
        class="sticky top-0 z-10 flex min-h-14 flex-wrap items-center gap-x-2 border-b border-line bg-surface px-4 text-sm"
      >
        <span class="font-semibold text-fg">Acme Docs</span>
        <span class="text-fg-subtle">/ Guide</span>
      </div>
      <div class="flex flex-wrap items-start gap-10 pt-6">
        <div class="max-w-full shrink-0 self-start sm:sticky sm:top-[72px]">
          ${render(
            args,
            html`<p
              slot="label"
              class="mb-2 mt-0 text-xs font-semibold uppercase tracking-wider text-fg-subtle"
            >
              On this page
            </p>`,
          )}
        </div>
        <div
          class="min-w-0 max-w-[42ch] flex-[1_1_16rem] pb-[75vh] text-sm text-fg-muted [&_h2]:mb-1 [&_h2]:mt-6 [&_h2]:scroll-mt-[72px] [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-fg [&_h2:first-child]:mt-0 [&_h3]:mb-1 [&_h3]:mt-4 [&_h3]:scroll-mt-[72px] [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-fg [&_p]:mb-3 [&_p]:mt-0"
        >
          ${spyArticle('spy-tw')}
        </div>
      </div>
    </div>
  `,
  play: inTestRunner(spyPlay('spy-tw')),
};

export const CSSScrollSpy: Story = {
  name: 'CSS — Scroll-spy',
  parameters: { tailwind: false },
  args: {
    content: '#spy-css-doc',
    activeId: 'spy-css-intro',
    manualActive: false,
    scrollOffset: 56,
    ariaLabel: 'On this page',
    outerClass: 'toc-spy-rail',
  },
  render: (args) => html`
    <style>
      .toc-spy {
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .toc-spy-bar {
        position: sticky;
        top: 0;
        z-index: 10;
        box-sizing: border-box;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        column-gap: 8px;
        min-height: 56px;
        padding-inline: 16px;
        border-block-end: 1px solid var(--demo-line);
        background: var(--demo-surface);
        font-size: 14px;
        line-height: 20px;
      }
      .toc-spy-bar strong {
        font-weight: 600;
        color: var(--demo-fg);
      }
      .toc-spy-bar span {
        color: var(--demo-fg-subtle);
      }
      .toc-spy-layout {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 40px;
        padding-block-start: 24px;
      }
      .toc-spy-aside {
        flex-shrink: 0;
        align-self: flex-start;
        max-inline-size: 100%;
      }
      /* Stick beside the article only when there is room for both side by side. */
      @media (min-width: 640px) {
        .toc-spy-aside {
          position: sticky;
          top: 72px;
        }
      }
      .toc-spy-rail {
        inline-size: 15rem;
        max-inline-size: 100%;
        font-size: 13px;
        line-height: 20px;
      }
      .toc-spy-rail [slot='label'] {
        margin: 0 0 8px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
      .toc-spy-rail [data-part='list'] {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .toc-spy-rail [data-part='list'] [data-part='list'] [data-part='link'] {
        padding-inline-start: 24px;
      }
      .toc-spy-rail [data-part='link'] {
        display: block;
        padding-block: 6px;
        padding-inline: 12px 8px;
        border-inline-start: 2px solid var(--demo-line);
        color: var(--demo-fg-muted);
        text-decoration: none;
      }
      @media (prefers-reduced-motion: no-preference) {
        .toc-spy-rail [data-part='link'] {
          transition:
            color 150ms,
            border-color 150ms;
        }
      }
      .toc-spy-rail [data-part='link']:hover {
        border-inline-start-color: var(--demo-line-strong);
        color: var(--demo-fg);
      }
      .toc-spy-rail [data-part='link'][data-state='active'] {
        border-inline-start-color: var(--demo-accent);
        color: var(--demo-fg);
      }
      .toc-spy-rail [data-part='link']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .toc-spy-article {
        flex: 1 1 16rem;
        min-width: 0;
        max-width: 42ch;
        padding-block-end: 75vh;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .toc-spy-article h2,
      .toc-spy-article h3 {
        margin: 16px 0 4px;
        font-size: 14px;
        font-weight: 600;
        line-height: 1.25rem;
        color: var(--demo-fg);
        scroll-margin-top: 72px;
      }
      .toc-spy-article h2 {
        margin-block-start: 24px;
        font-size: 16px;
        line-height: 1.5rem;
      }
      .toc-spy-article h2:first-child {
        margin-block-start: 0;
      }
      .toc-spy-article p {
        margin: 0 0 12px;
      }
    </style>
    <div class="toc-spy">
      <div class="toc-spy-bar">
        <strong>Acme Docs</strong>
        <span>/ Guide</span>
      </div>
      <div class="toc-spy-layout">
        <div class="toc-spy-aside">${render(args, html`<p slot="label">On this page</p>`)}</div>
        <div class="toc-spy-article">${spyArticle('spy-css')}</div>
      </div>
    </div>
  `,
  play: inTestRunner(spyPlay('spy-css')),
};
