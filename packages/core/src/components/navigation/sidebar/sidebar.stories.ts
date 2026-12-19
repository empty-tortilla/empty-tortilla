import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Navigation/Sidebar',
  component: 'empty-tortilla-sidebar',
  tags: ['autodocs'],
  // `keyboardShortcut` is off by default: Ctrl/⌘+B is page-wide, so with every story's sidebar
  // listening, one press on the docs page would toggle them all. Default turns it on.
  args: {
    collapsible: true,
    toggleLabel: 'Sidebar',
    keyboardShortcut: '',
    ariaLabel: 'Main navigation',
    side: 'start',
    onEmptyTortillaSidebarChange: fn(),
  },
  argTypes: {
    collapsed: { control: 'boolean' },
    defaultCollapsed: { control: 'boolean' },
    collapsible: { control: 'boolean' },
    side: { control: 'inline-radio', options: ['start', 'end'] },
    ariaLabel: { control: 'text' },
    toggleLabel: { control: 'text' },
    keyboardShortcut: { control: 'text' },
    contentId: { control: 'text' },
    outerClass: { control: 'text' },
    headerClass: { control: 'text' },
    toggleClass: { control: 'text' },
    contentClass: { control: 'text' },
    footerClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

/**
 * A link's icon: a text glyph in the bare stories, a Lucide icon in the styled ones (a glyph
 * draws in whatever font the platform picks, sometimes as a colour emoji, so it neither sizes
 * nor centres reliably).
 */
const lucide = (name: string) =>
  html`<empty-tortilla-icon icon=${name} .size=${16}></empty-tortilla-icon>`;
const linkIcon = (glyph: string, name: string, styled: boolean) => (styled ? lucide(name) : glyph);

const NAV = (link = '', active = '', styled = false) => html`
  <nav aria-label="Main">
    <a href="#" class="${link} ${active}" aria-current="page"
      ><span data-icon aria-hidden="true">${linkIcon('⌂', 'lucide:house', styled)}</span
      ><span data-text>Home</span></a
    >
    <a href="#" class=${link}
      ><span data-icon aria-hidden="true">${linkIcon('▤', 'lucide:file-text', styled)}</span
      ><span data-text>Reports</span></a
    >
    <a href="#" class=${link}
      ><span data-icon aria-hidden="true">${linkIcon('◔', 'lucide:chart-pie', styled)}</span
      ><span data-text>Usage</span></a
    >
    <a href="#" class=${link}
      ><span data-icon aria-hidden="true">${linkIcon('⚙', 'lucide:settings', styled)}</span
      ><span data-text>Settings</span></a
    >
  </nav>
`;

/** The styled stories' toggle: a panel icon in place of the default arrow. */
const TOGGLE = (name: string) =>
  html`<empty-tortilla-icon slot="toggle" icon=${name} .size=${16}></empty-tortilla-icon>`;

/** Every prop bound through args so any story's Controls panel works. */
const render = (
  args: Record<string, any>,
  content: unknown = NAV(),
  header: unknown = html`<span slot="header" data-brand>Acme</span>`,
  footer: unknown = html`<span slot="footer">v1.0</span>`,
  toggle: unknown = nothing,
) => html`
  <empty-tortilla-sidebar
    .collapsed=${args.collapsed}
    .defaultCollapsed=${args.defaultCollapsed}
    .collapsible=${args.collapsible ?? true}
    .side=${args.side ?? 'start'}
    .ariaLabel=${args.ariaLabel ?? 'Main navigation'}
    .toggleLabel=${args.toggleLabel ?? 'Sidebar'}
    .keyboardShortcut=${args.keyboardShortcut ?? 'b'}
    .contentId=${args.contentId}
    .outerClass=${args.outerClass}
    .headerClass=${args.headerClass}
    .toggleClass=${args.toggleClass}
    .contentClass=${args.contentClass}
    .footerClass=${args.footerClass}
    @emptyTortillaSidebarChange=${args.onEmptyTortillaSidebarChange}
  >
    ${header} ${toggle} ${content} ${footer}
  </empty-tortilla-sidebar>
`;

// ── Unstyled ───────────────────────────────────────────────────────────────
// An `aside` landmark with a header, the content, a footer and a toggle. Collapsed is a
// state, not a removal: the stylesheet decides what a narrow sidebar looks like, the links
// stay in the tab order either way.

/**
 * Bare by design: an `aside` with a header, a toggle button, a list of links and a footer, no
 * classes and no stylesheet, so collapsing changes `data-state` and nothing you can see.
 *
 * Click the toggle, or press Ctrl+B (⌘+B on a Mac), to collapse and expand. Only this story
 * listens for the shortcut (`keyboardShortcut: 'b'`, the component's default); the others set
 * it to an empty string so one key press on this page moves one sidebar.
 */
export const Default: Story = {
  args: { keyboardShortcut: 'b' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const aside = canvas.getByRole('complementary', { name: 'Main navigation' });
    expect(aside).toHaveAttribute('data-state', 'expanded');
    const toggle = canvas.getByRole('button', { name: 'Sidebar', expanded: true });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(toggle);
    await waitFor(() => expect(aside).toHaveAttribute('data-state', 'collapsed'));
    expect(args.onEmptyTortillaSidebarChange).toHaveBeenCalledTimes(1);
    expect(args.onEmptyTortillaSidebarChange.mock.calls[0][0].detail).toBe(true);
    expect(canvas.getByRole('button', { name: 'Sidebar', expanded: false })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(canvas.getByRole('link', { name: 'Reports' })).toBeInTheDocument();
  }),
};

/**
 * Bare by design: the same sidebar starting collapsed. With no stylesheet it looks the same as
 * the expanded one; the toggle's `aria-expanded` and `data-state="collapsed"` carry the difference.
 */
export const DefaultCollapsed: Story = {
  name: 'Collapsed by default',
  args: { defaultCollapsed: true },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('complementary')).toHaveAttribute('data-state', 'collapsed');
    expect(canvas.getByRole('button', { name: 'Sidebar', expanded: false })).toBeInTheDocument();
  }),
};

/** `collapsible: false` drops the toggle; the header still holds the brand. */
export const NotCollapsible: Story = {
  name: 'Not collapsible',
  args: { collapsible: false },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.queryByRole('button')).toBeNull();
    expect(canvasElement.querySelector('[data-part="header"]')).toBeVisible();
  }),
};

/** `side: 'end'`: the sidebar sits after the page, and the default arrow points the other way. */
export const EndSide: Story = {
  name: 'On the end side',
  args: { side: 'end' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(within(canvasElement).getByRole('complementary')).toHaveAttribute('data-side', 'end');
  }),
};

// ── Styled: Tailwind / CSS pair ────────────────────────────────────────────
// The same design twice: a full-height rail next to a page, on the theme's subtle surface. Expanded it shows icon and
// text; collapsed it narrows to the icons, the text hidden and the toggle flipped. Both
// states are pure CSS on `[data-state]`.
//
// The width is animated, so for 200 ms the rail is narrower than its content: the aside
// clips (`overflow: hidden`), the labels never wrap (`white-space: nowrap`) and the content
// scrolls on the block axis only — without those three, the text folds onto two lines and a
// horizontal scrollbar flashes through every toggle.

// The page beside the rail has less padding and a smaller heading on a phone-width canvas:
// next to the open rail it is about 150px wide, and at full size its heading ("Dashboard",
// "Introduction") broke in the middle of the word.
const PAGE = (cls: string) => html`
  <div class=${cls}>
    <h1>Dashboard</h1>
    <p>Toggle the sidebar; the page reflows because the sidebar is a normal flex child.</p>
  </div>
`;

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    outerClass:
      'group/sb flex h-full w-56 max-w-[50vw] shrink-0 flex-col overflow-hidden border-e border-line bg-subtle text-fg font-sans motion-safe:transition-[width] data-[state=collapsed]:w-14',
    headerClass:
      'flex h-14 shrink-0 items-center justify-between whitespace-nowrap px-4 group-data-[state=collapsed]/sb:justify-center group-data-[state=collapsed]/sb:px-0',
    toggleClass:
      'grid h-8 w-8 shrink-0 place-items-center rounded-md text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:block',
    contentClass: 'flex-1 overflow-x-hidden overflow-y-auto px-2 py-2',
    footerClass:
      'shrink-0 whitespace-nowrap border-t border-line px-4 py-3 text-xs text-fg-subtle group-data-[state=collapsed]/sb:hidden',
  },
  render: (args) => html`
    <div class="flex h-[420px] overflow-hidden rounded-lg border border-line font-sans">
      ${render(
        args,
        NAV(
          'flex items-center gap-3 whitespace-nowrap rounded-md px-2 py-2 text-sm text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring group-data-[state=collapsed]/sb:justify-center [&>[data-icon]]:flex [&>[data-icon]]:size-5 [&>[data-icon]]:shrink-0 [&>[data-icon]]:items-center [&>[data-icon]]:justify-center [&_svg]:block [&>[data-text]]:group-data-[state=collapsed]/sb:sr-only',
          'aria-[current=page]:bg-accent-soft aria-[current=page]:font-medium aria-[current=page]:text-accent-fg',
          true,
        ),
        html`<span
          slot="header"
          class="font-semibold tracking-wide group-data-[state=collapsed]/sb:hidden"
          >Acme</span
        >`,
        undefined,
        TOGGLE('lucide:panel-left'),
      )}
      ${PAGE(
        'min-w-0 flex-1 break-words bg-surface p-4 text-fg-muted sm:p-6 [&>h1]:text-base sm:[&>h1]:text-xl [&>h1]:font-semibold [&>h1]:text-fg [&>p]:mt-2 [&>p]:text-sm',
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const aside = canvas.getByRole('complementary');
    expect(aside.className).toContain('w-56');
    expect(getComputedStyle(aside).overflow).toBe('hidden');
    await userEvent.click(canvas.getByRole('button', { name: 'Sidebar', expanded: true }));
    await waitFor(() => expect(aside).toHaveAttribute('data-state', 'collapsed'));
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="footer"]')).not.toBeVisible(),
    );
    // Mid-transition the rail is narrower than its links: nothing spills or scrolls sideways.
    const content = canvasElement.querySelector<HTMLElement>('[data-part="content"]')!;
    expect(content.scrollWidth).toBeLessThanOrEqual(content.clientWidth);
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { outerClass: 'sb-demo' },
  render: (args) => html`
    <style>
      .sb-frame {
        display: flex;
        box-sizing: border-box;
        height: 420px;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .sb-demo {
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
        box-sizing: border-box;
        width: 224px;
        max-width: 50vw;
        height: 100%;
        overflow: hidden;
        border-inline-end: 1px solid var(--demo-line);
        background: var(--demo-subtle);
        color: var(--demo-fg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .sb-demo {
          transition: width 0.2s;
        }
      }
      .sb-demo[data-state='collapsed'] {
        width: 56px;
      }
      .sb-demo [data-part='header'] {
        display: flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: space-between;
        box-sizing: border-box;
        height: 56px;
        padding: 0 16px;
        white-space: nowrap;
      }
      .sb-demo[data-state='collapsed'] [data-part='header'] {
        justify-content: center;
        padding: 0;
      }
      .sb-demo [data-brand] {
        font-weight: 600;
        letter-spacing: 0.025em;
      }
      .sb-demo [data-part='toggle'] {
        display: grid;
        flex-shrink: 0;
        place-items: center;
        width: 32px;
        height: 32px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        cursor: pointer;
      }
      .sb-demo [data-part='toggle']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .sb-demo [data-part='toggle']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .sb-demo [data-part='toggle'] svg {
        display: block;
      }
      .sb-demo [data-part='content'] {
        flex: 1;
        overflow-x: hidden;
        overflow-y: auto;
        padding: 8px;
      }
      .sb-demo nav a {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
        text-decoration: none;
        white-space: nowrap;
      }
      .sb-demo nav a:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .sb-demo nav a:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* The current page: tinted, and heavier so it is not marked by colour alone. */
      .sb-demo nav a[aria-current='page'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 500;
      }
      /* 20px square, as tall as the text: a collapsed row keeps its height. */
      .sb-demo nav a [data-icon] {
        display: flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 20px;
      }
      .sb-demo nav a svg {
        display: block;
      }
      /* Collapsed, the icon is the link's only box: centre it under the toggle. */
      .sb-demo[data-state='collapsed'] nav a {
        justify-content: center;
      }
      .sb-demo [data-part='footer'] {
        flex-shrink: 0;
        padding: 12px 16px;
        border-top: 1px solid var(--demo-line);
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
        white-space: nowrap;
      }
      .sb-demo [data-part='footer'][hidden] {
        display: none;
      }
      /* Collapsed: icons only. */
      .sb-demo[data-state='collapsed'] [data-brand],
      .sb-demo[data-state='collapsed'] [data-part='footer'] {
        display: none;
      }
      /* Collapsed links keep their text as their name, out of sight. */
      .sb-demo[data-state='collapsed'] nav a [data-text] {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .sb-page {
        flex: 1;
        min-width: 0;
        padding: 16px;
        overflow-wrap: break-word;
        background: var(--demo-surface);
        color: var(--demo-fg-muted);
      }
      @media (min-width: 640px) {
        .sb-page {
          padding: 24px;
        }
      }
      .sb-page h1 {
        margin: 0;
        font-size: 16px;
        line-height: 24px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      @media (min-width: 640px) {
        .sb-page h1 {
          font-size: 20px;
          line-height: 28px;
        }
      }
      .sb-page p {
        margin: 8px 0 0;
        font-size: 14px;
        line-height: 20px;
      }
    </style>
    <div class="sb-frame">
      ${render(args, NAV('', '', true), undefined, undefined, TOGGLE('lucide:panel-left'))}
      ${PAGE('sb-page')}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const aside = canvas.getByRole('complementary');
    // 224px, or half the viewport on a narrow screen.
    expect(
      Math.abs(aside.getBoundingClientRect().width - Math.min(224, innerWidth / 2)),
    ).toBeLessThan(1);
    expect(getComputedStyle(aside).overflow).toBe('hidden');
    await userEvent.click(canvas.getByRole('button', { name: 'Sidebar', expanded: true }));
    await waitFor(() => expect(aside).toHaveAttribute('data-state', 'collapsed'));
    await waitFor(() => expect(getComputedStyle(aside).width).toBe('56px'));
    const content = canvasElement.querySelector<HTMLElement>('[data-part="content"]')!;
    expect(content.scrollWidth).toBeLessThanOrEqual(content.clientWidth);
  }),
};

// ── End side (Tailwind / CSS pair) ─────────────────────────────────────────
// `side="end"`: an inspector panel after the page rather than a navigation rail before it.
// The edge it draws, the header order (the toggle sits next to the page) and the toggle's
// default arrow mirror the start-side pair; collapsed, it narrows to its icons the same way.

const INSPECTOR = (link = '', active = '') => html`
  <nav aria-label="Inspector sections">
    <a href="#details" class="${link} ${active}" aria-current="page"
      ><span data-icon aria-hidden="true">${lucide('lucide:info')}</span
      ><span data-text>Details</span></a
    >
    <a href="#comments" class=${link}
      ><span data-icon aria-hidden="true">${lucide('lucide:message-square')}</span
      ><span data-text>Comments</span></a
    >
    <a href="#history" class=${link}
      ><span data-icon aria-hidden="true">${lucide('lucide:history')}</span
      ><span data-text>History</span></a
    >
  </nav>
`;

const PAGE_END = (cls: string) => html`
  <div class=${cls}>
    <h1>Q3 report.pdf</h1>
    <p>The inspector sits on the end side; collapse it to give the document more room.</p>
  </div>
`;

const endSidePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const aside = canvas.getByRole('complementary', { name: 'Inspector' });
  expect(aside).toHaveAttribute('data-side', 'end');
  // After the page in the row, so on its end side.
  const page = canvasElement.querySelector('h1')!.parentElement!;
  expect(aside.getBoundingClientRect().left).toBeGreaterThanOrEqual(
    page.getBoundingClientRect().right - 1,
  );
  await userEvent.click(canvas.getByRole('button', { name: 'Inspector', expanded: true }));
  await waitFor(() => expect(aside).toHaveAttribute('data-state', 'collapsed'));
};

export const TailwindEndSide: Story = {
  name: 'Tailwind — End side',
  parameters: { tailwind: true },
  args: {
    side: 'end',
    ariaLabel: 'Inspector',
    toggleLabel: 'Inspector',
    outerClass:
      'group/sb flex h-full w-56 max-w-[50vw] shrink-0 flex-col overflow-hidden border-s border-line bg-subtle text-fg font-sans motion-safe:transition-[width] data-[state=collapsed]:w-14',
    headerClass:
      'flex h-14 shrink-0 flex-row-reverse items-center justify-between whitespace-nowrap px-4 group-data-[state=collapsed]/sb:justify-center group-data-[state=collapsed]/sb:px-0',
    toggleClass:
      'grid h-8 w-8 shrink-0 place-items-center rounded-md text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:block',
    contentClass: 'flex-1 overflow-x-hidden overflow-y-auto px-2 py-2',
    footerClass:
      'shrink-0 whitespace-nowrap border-t border-line px-4 py-3 text-xs text-fg-subtle group-data-[state=collapsed]/sb:hidden',
  },
  render: (args) => html`
    <div class="flex h-[420px] overflow-hidden rounded-lg border border-line font-sans">
      ${PAGE_END(
        'min-w-0 flex-1 break-words bg-surface p-4 text-fg-muted sm:p-6 [&>h1]:text-base sm:[&>h1]:text-xl [&>h1]:font-semibold [&>h1]:text-fg [&>p]:mt-2 [&>p]:text-sm',
      )}
      ${render(
        args,
        INSPECTOR(
          'flex items-center gap-3 whitespace-nowrap rounded-md px-2 py-2 text-sm text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring group-data-[state=collapsed]/sb:justify-center [&>[data-icon]]:flex [&>[data-icon]]:size-5 [&>[data-icon]]:shrink-0 [&>[data-icon]]:items-center [&>[data-icon]]:justify-center [&_svg]:block [&>[data-text]]:group-data-[state=collapsed]/sb:sr-only',
          'aria-[current=page]:bg-accent-soft aria-[current=page]:font-medium aria-[current=page]:text-accent-fg',
        ),
        html`<span
          slot="header"
          class="font-semibold tracking-wide group-data-[state=collapsed]/sb:hidden"
          >Inspector</span
        >`,
        html`<span slot="footer">Edited 2 h ago</span>`,
        TOGGLE('lucide:panel-right'),
      )}
    </div>
  `,
  play: inTestRunner(endSidePlay),
};

export const CSSEndSide: Story = {
  name: 'CSS — End side',
  parameters: { tailwind: false },
  args: {
    side: 'end',
    ariaLabel: 'Inspector',
    toggleLabel: 'Inspector',
    outerClass: 'sb-end',
  },
  render: (args) => html`
    <style>
      .sb-end-frame {
        display: flex;
        box-sizing: border-box;
        height: 420px;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .sb-end {
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
        box-sizing: border-box;
        width: 224px;
        max-width: 50vw;
        height: 100%;
        overflow: hidden;
        border-inline-start: 1px solid var(--demo-line);
        background: var(--demo-subtle);
        color: var(--demo-fg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .sb-end {
          transition: width 0.2s;
        }
      }
      .sb-end[data-state='collapsed'] {
        width: 56px;
      }
      /* The toggle comes first, next to the page. */
      .sb-end [data-part='header'] {
        display: flex;
        flex-direction: row-reverse;
        flex-shrink: 0;
        align-items: center;
        justify-content: space-between;
        box-sizing: border-box;
        height: 56px;
        padding: 0 16px;
        white-space: nowrap;
      }
      .sb-end[data-state='collapsed'] [data-part='header'] {
        justify-content: center;
        padding: 0;
      }
      .sb-end [data-brand] {
        font-weight: 600;
        letter-spacing: 0.025em;
      }
      .sb-end [data-part='toggle'] {
        display: grid;
        flex-shrink: 0;
        place-items: center;
        width: 32px;
        height: 32px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        cursor: pointer;
      }
      .sb-end [data-part='toggle']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .sb-end [data-part='toggle']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .sb-end [data-part='toggle'] svg {
        display: block;
      }
      .sb-end [data-part='content'] {
        flex: 1;
        overflow-x: hidden;
        overflow-y: auto;
        padding: 8px;
      }
      .sb-end nav a {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
        text-decoration: none;
        white-space: nowrap;
      }
      .sb-end nav a:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .sb-end nav a:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* The current section: tinted, and heavier so it is not marked by colour alone. */
      .sb-end nav a[aria-current='page'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 500;
      }
      /* 20px square, as tall as the text: a collapsed row keeps its height. */
      .sb-end nav a [data-icon] {
        display: flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 20px;
      }
      .sb-end nav a svg {
        display: block;
      }
      .sb-end[data-state='collapsed'] nav a {
        justify-content: center;
      }
      .sb-end [data-part='footer'] {
        flex-shrink: 0;
        padding: 12px 16px;
        border-top: 1px solid var(--demo-line);
        color: var(--demo-fg-subtle);
        font-size: 12px;
        line-height: 16px;
        white-space: nowrap;
      }
      .sb-end [data-part='footer'][hidden] {
        display: none;
      }
      .sb-end[data-state='collapsed'] [data-brand],
      .sb-end[data-state='collapsed'] [data-part='footer'] {
        display: none;
      }
      /* Collapsed links keep their text as their name, out of sight. */
      .sb-end[data-state='collapsed'] nav a [data-text] {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .sb-end-page {
        flex: 1;
        min-width: 0;
        padding: 16px;
        overflow-wrap: break-word;
        background: var(--demo-surface);
        color: var(--demo-fg-muted);
      }
      @media (min-width: 640px) {
        .sb-end-page {
          padding: 24px;
        }
      }
      .sb-end-page h1 {
        margin: 0;
        color: var(--demo-fg);
        font-size: 16px;
        line-height: 24px;
        font-weight: 600;
      }
      @media (min-width: 640px) {
        .sb-end-page h1 {
          font-size: 20px;
          line-height: 28px;
        }
      }
      .sb-end-page p {
        margin: 8px 0 0;
        font-size: 14px;
        line-height: 20px;
      }
    </style>
    <div class="sb-end-frame">
      ${PAGE_END('sb-end-page')}
      ${render(
        args,
        INSPECTOR(),
        html`<span slot="header" data-brand>Inspector</span>`,
        html`<span slot="footer">Edited 2 h ago</span>`,
        TOGGLE('lucide:panel-right'),
      )}
    </div>
  `,
  play: inTestRunner(endSidePlay),
};

// ── Not collapsible (Tailwind / CSS pair) ──────────────────────────────────
// `collapsible: false`: no toggle and no rail, a fixed docs sidebar whose content is grouped
// under small headings. The header keeps the brand; the current page is tinted and heavier.

const DOCS_GROUPS: Array<[string, string[]]> = [
  ['Guides', ['Introduction', 'Installation', 'Theming']],
  ['Components', ['Button', 'Dialog', 'Menu']],
];

const DOCS_NAV = (cls: { heading?: string; list?: string; link?: string } = {}) => html`
  <nav aria-label="Documentation">
    ${DOCS_GROUPS.map(
      ([group, pages]) => html`
        <h2 class=${cls.heading ?? 'group'}>${group}</h2>
        <ul class=${cls.list ?? 'pages'}>
          ${pages.map(
            (page) =>
              html`<li>
                <a
                  href="#${page.toLowerCase()}"
                  class=${cls.link ?? ''}
                  aria-current=${page === 'Introduction' ? 'page' : nothing}
                  >${page}</a
                >
              </li>`,
          )}
        </ul>
      `,
    )}
  </nav>
`;

const PAGE_DOCS = (cls: string) => html`
  <div class=${cls}>
    <h1>Introduction</h1>
    <p>A fixed sidebar: no toggle and no rail, for a layout with room to spare.</p>
  </div>
`;

const notCollapsiblePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  expect(canvas.queryByRole('button')).toBeNull();
  expect(canvas.getByRole('complementary')).toHaveAttribute('data-state', 'expanded');
  expect(canvas.getByRole('link', { name: 'Introduction' })).toHaveAttribute(
    'aria-current',
    'page',
  );
};

export const TailwindNotCollapsible: Story = {
  name: 'Tailwind — Not collapsible',
  parameters: { tailwind: true },
  args: {
    collapsible: false,
    ariaLabel: 'Documentation',
    outerClass:
      'flex h-full w-60 max-w-[50vw] shrink-0 flex-col border-e border-line bg-subtle text-fg font-sans',
    headerClass: 'flex h-14 shrink-0 items-center px-4',
    contentClass: 'flex-1 overflow-y-auto px-2 pb-2',
    footerClass: 'shrink-0 border-t border-line px-4 py-3 text-xs text-fg-subtle',
  },
  render: (args) => html`
    <div class="flex h-[420px] overflow-hidden rounded-lg border border-line font-sans">
      ${render(
        args,
        DOCS_NAV({
          heading: 'px-2 pb-1 pt-3 text-xs font-medium text-fg-subtle',
          list: 'm-0 list-none p-0',
          link: 'block rounded-md px-2 py-1.5 text-sm text-fg-muted no-underline hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-[current=page]:bg-accent-soft aria-[current=page]:font-medium aria-[current=page]:text-accent-fg',
        }),
        html`<span slot="header" class="font-semibold tracking-wide">Acme Docs</span>`,
        html`<span slot="footer">v1.0</span>`,
      )}
      ${PAGE_DOCS(
        'min-w-0 flex-1 break-words bg-surface p-4 text-fg-muted sm:p-6 [&>h1]:text-base sm:[&>h1]:text-xl [&>h1]:font-semibold [&>h1]:text-fg [&>p]:mt-2 [&>p]:text-sm',
      )}
    </div>
  `,
  play: inTestRunner(notCollapsiblePlay),
};

export const CSSNotCollapsible: Story = {
  name: 'CSS — Not collapsible',
  parameters: { tailwind: false },
  args: { collapsible: false, ariaLabel: 'Documentation', outerClass: 'sb-docs' },
  render: (args) => html`
    <style>
      .sb-docs-frame {
        display: flex;
        box-sizing: border-box;
        height: 420px;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .sb-docs {
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
        box-sizing: border-box;
        width: 240px;
        max-width: 50vw;
        height: 100%;
        border-inline-end: 1px solid var(--demo-line);
        background: var(--demo-subtle);
        color: var(--demo-fg);
      }
      .sb-docs [data-part='header'] {
        display: flex;
        flex-shrink: 0;
        align-items: center;
        box-sizing: border-box;
        height: 56px;
        padding: 0 16px;
      }
      .sb-docs [data-part='header'][hidden] {
        display: none;
      }
      .sb-docs [data-brand] {
        font-weight: 600;
        letter-spacing: 0.025em;
      }
      .sb-docs [data-part='content'] {
        flex: 1;
        overflow-y: auto;
        padding: 0 8px 8px;
      }
      .sb-docs .group {
        margin: 0;
        padding: 12px 8px 4px;
        color: var(--demo-fg-subtle);
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
      }
      .sb-docs .pages {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .sb-docs .pages a {
        display: block;
        padding: 6px 8px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg-muted);
        font-size: 14px;
        line-height: 20px;
        text-decoration: none;
      }
      .sb-docs .pages a:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .sb-docs .pages a:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .sb-docs .pages a[aria-current='page'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 500;
      }
      .sb-docs [data-part='footer'] {
        flex-shrink: 0;
        padding: 12px 16px;
        border-top: 1px solid var(--demo-line);
        color: var(--demo-fg-subtle);
        font-size: 12px;
        line-height: 16px;
      }
      .sb-docs [data-part='footer'][hidden] {
        display: none;
      }
      .sb-docs-page {
        flex: 1;
        min-width: 0;
        padding: 16px;
        overflow-wrap: break-word;
        background: var(--demo-surface);
        color: var(--demo-fg-muted);
      }
      @media (min-width: 640px) {
        .sb-docs-page {
          padding: 24px;
        }
      }
      .sb-docs-page h1 {
        margin: 0;
        color: var(--demo-fg);
        font-size: 16px;
        line-height: 24px;
        font-weight: 600;
      }
      @media (min-width: 640px) {
        .sb-docs-page h1 {
          font-size: 20px;
          line-height: 28px;
        }
      }
      .sb-docs-page p {
        margin: 8px 0 0;
        font-size: 14px;
        line-height: 20px;
      }
    </style>
    <div class="sb-docs-frame">
      ${render(
        args,
        DOCS_NAV(),
        html`<span slot="header" data-brand>Acme Docs</span>`,
        html`<span slot="footer">v1.0</span>`,
      )}
      ${PAGE_DOCS('sb-docs-page')}
    </div>
  `,
  play: inTestRunner(notCollapsiblePlay),
};
