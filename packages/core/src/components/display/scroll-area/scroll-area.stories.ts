import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const tallContent = html`
  <p>Line 1</p>
  <p>Line 2</p>
  <p>Line 3</p>
  <p>Line 4</p>
  <p>Line 5</p>
  <p>Line 6</p>
  <p>Line 7</p>
  <p>Line 8</p>
  <p>Line 9</p>
`;

const wideContent = html`
  <span>One</span> &nbsp; <span>Two</span> &nbsp; <span>Three</span> &nbsp; <span>Four</span> &nbsp;
  <span>Five</span> &nbsp; <span>Six</span> &nbsp; <span>Seven</span> &nbsp;
  <span>Eight</span> &nbsp; <span>Nine</span> &nbsp;
  <span>Ten</span>
`;

const meta: Meta = {
  title: 'Display/Scroll Area',
  component: 'empty-tortilla-scroll-area',
  tags: ['autodocs'],
  args: {
    orientation: 'vertical',
    type: 'classic',
    focusable: true,
  },
  argTypes: {
    orientation: { control: 'select', options: ['vertical', 'horizontal', 'both'] },
    type: { control: 'select', options: ['classic', 'overlay'] },
    // Off: the overflowing viewport is no Tab stop and no region (content inside brings its own).
    focusable: { control: 'boolean' },
    ariaLabel: { control: 'text' },
    outerClass: { control: 'text' },
    viewportClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderScrollArea = (
  args: Record<string, any>,
  slot: ReturnType<typeof html> = html``,
) => html`
  <empty-tortilla-scroll-area
    .orientation=${args.orientation}
    .type=${args.type}
    .focusable=${args.focusable ?? true}
    .ariaLabel=${args.ariaLabel}
    .outerClass=${args.outerClass}
    .viewportClass=${args.viewportClass}
  >
    ${slot}
  </empty-tortilla-scroll-area>
`;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: no height and no overflow, so the area shows its content and nothing
 * scrolls; the styled pairs give it a box to scroll in.
 */
export const Default: Story = {
  render: (args) =>
    renderScrollArea(
      args,
      html`<p>Unstyled scroll area — apply overflow via outerClass/viewportClass or CSS.</p>`,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText(/Unstyled scroll area/)).toBeInTheDocument();
  }),
};

// ── Vertical ───────────────────────────────────────────────────────────────

export const Vertical: Story = {
  args: {
    orientation: 'vertical',
    ariaLabel: 'Scrollable list',
    viewportClass: 'scroll-area-viewport',
  },
  render: (args) =>
    renderScrollArea(
      args,
      html`
        <style>
          .scroll-area-viewport {
            height: 120px;
            overflow-y: auto;
            border: 1px solid var(--demo-line);
            border-radius: var(--demo-radius);
            padding: 8px 12px;
          }
        </style>
        ${tallContent}
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const viewport = canvasElement.querySelector('[data-part="viewport"]')!;
    expect(viewport).toBeInTheDocument();
  }),
};

// ── Horizontal ─────────────────────────────────────────────────────────────

export const Horizontal: Story = {
  args: {
    orientation: 'horizontal',
    ariaLabel: 'Scrollable row',
    viewportClass: 'scroll-area-h-viewport',
  },
  render: (args) =>
    renderScrollArea(
      args,
      html`
        <style>
          .scroll-area-h-viewport {
            overflow-x: auto;
            border: 1px solid var(--demo-line);
            border-radius: var(--demo-radius);
            padding: 8px 12px;
            max-width: 300px;
            white-space: nowrap;
          }
        </style>
        ${wideContent}
      `,
    ),
};

// ── Both axes ──────────────────────────────────────────────────────────────

export const Both: Story = {
  name: 'Both axes',
  args: {
    orientation: 'both',
    ariaLabel: '2D scroll area',
    viewportClass: 'scroll-area-both-viewport',
  },
  render: (args) =>
    renderScrollArea(
      args,
      html`
        <style>
          .scroll-area-both-viewport {
            width: 200px;
            height: 100px;
            overflow: auto;
            border: 1px solid var(--demo-line);
            border-radius: var(--demo-radius);
            padding: 8px 12px;
          }
          .scroll-area-both-viewport p {
            white-space: nowrap;
          }
        </style>
        <p>Line 1 — this text is intentionally very long so the area scrolls horizontally</p>
        <p>Line 2 — another long line to demonstrate two-axis scrolling in this container</p>
        <p>Line 3 — keep scrolling to the right to see more content hidden off-screen here</p>
        <p>Line 4</p>
        <p>Line 5</p>
        <p>Line 6</p>
        <p>Line 7</p>
        <p>Line 8</p>
        <p>Line 9</p>
      `,
    ),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    orientation: 'vertical',
    ariaLabel: 'Scrollable list',
    viewportClass:
      'h-32 overflow-y-auto rounded-lg border border-line bg-surface p-3 text-sm text-fg [scrollbar-color:var(--demo-line-strong)_transparent] [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-line-strong',
  },
  render: (args) => renderScrollArea(args, tallContent),
  play: inTestRunner(async ({ canvasElement }) => {
    const viewport = canvasElement.querySelector('[data-part="viewport"]')!;
    expect(viewport).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { orientation: 'vertical', ariaLabel: 'Scrollable list' },
  render: (args) => html`
    <style>
      .css-scroll-demo [data-part='viewport'] {
        box-sizing: border-box;
        height: 128px;
        overflow-y: auto;
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font-size: 14px;
        line-height: 20px;
        scrollbar-width: thin;
        scrollbar-color: var(--demo-line-strong) transparent;
      }
      .css-scroll-demo [data-part='viewport']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-scroll-demo [data-part='viewport'] p {
        margin: 0;
      }
      /* Where scrollbar-color is not supported yet. */
      .css-scroll-demo [data-part='viewport']::-webkit-scrollbar {
        width: 6px;
      }
      .css-scroll-demo [data-part='viewport']::-webkit-scrollbar-thumb {
        border-radius: 9999px;
        background: var(--demo-line-strong);
      }
    </style>
    <div class="css-scroll-demo">${renderScrollArea(args, tallContent)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const viewport = canvasElement.querySelector('[data-part="viewport"]')!;
    expect(viewport).toBeInTheDocument();
  }),
};

// ── Scroll buttons (Mantine Scroller) ──────────────────────────────────────
// A horizontal scroll area with Previous / Next buttons that scroll by most of a page and
// go unavailable at either end. Unavailable is `aria-disabled`, not `disabled`: the button a
// keyboard user has just pressed to reach the end keeps focus, where a native `disabled` would
// drop it to the page. The viewport stays a keyboard-scrollable region (it has `tabindex=0`
// and a label), so the buttons are an addition for pointer users, not the only way through.
// `scroll` does not bubble, so the wrapper listens in the capture phase; smooth scrolling
// respects `prefers-reduced-motion`.

const CATEGORIES = [
  'Breakfast',
  'Soups',
  'Salads',
  'Pasta',
  'Curries',
  'Grills',
  'Vegetarian',
  'Seafood',
  'Baking',
  'Desserts',
  'Drinks',
  'Snacks',
];

/** Marks each button available or not (`aria-disabled`) from the viewport's scroll position. */
const syncScrollButtons = (root: Element) => {
  const viewport = root.querySelector<HTMLElement>('[data-part="viewport"]');
  if (!viewport) return;
  const max = viewport.scrollWidth - viewport.clientWidth;
  // Logical start/end: scrollLeft is negative in a right-to-left box.
  const pos = Math.abs(viewport.scrollLeft);
  const mark = (which: 'prev' | 'next', atEnd: boolean) => {
    const button = root.querySelector<HTMLButtonElement>(`[data-scroll="${which}"]`)!;
    if (atEnd) button.setAttribute('aria-disabled', 'true');
    else button.removeAttribute('aria-disabled');
  };
  mark('prev', pos <= 1);
  mark('next', pos >= max - 1);
};

const scrollPage = (e: Event) => {
  const button = e.currentTarget as HTMLButtonElement;
  if (button.getAttribute('aria-disabled') === 'true') return;
  const root = button.closest('[data-scroller]')!;
  const viewport = root.querySelector<HTMLElement>('[data-part="viewport"]')!;
  const rtl = getComputedStyle(viewport).direction === 'rtl';
  const forward = button.dataset.scroll === 'next';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  viewport.scrollBy({
    left: viewport.clientWidth * 0.8 * (forward !== rtl ? 1 : -1),
    behavior: reduce ? 'auto' : 'smooth',
  });
};

/**
 * A chip that takes focus while only partly in view is scrolled fully in (scroll padding
 * included), so its focus outline is never cut off at the viewport's edge: the browser leaves
 * a partly visible element where it is.
 */
const revealFocused = (e: FocusEvent) => {
  const target = e.target as HTMLElement;
  if (target.matches('[data-part="viewport"]') || !target.closest('[data-part="viewport"]')) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({
    block: 'nearest',
    inline: 'nearest',
    behavior: reduce ? 'auto' : 'smooth',
  });
};

const onViewportScroll = {
  handleEvent: (e: Event) => syncScrollButtons(e.currentTarget as Element),
  capture: true,
};

/**
 * Sets the button state once scroll-area has rendered its viewport, and again whenever the
 * viewport or its content changes size — the content may lay out after the first frame.
 */
const initScroller = (el?: Element) => {
  if (!el) return;
  const attach = () => {
    const viewport = el.querySelector<HTMLElement>('[data-part="viewport"]');
    if (!viewport) {
      requestAnimationFrame(attach);
      return;
    }
    const observer = new ResizeObserver(() => syncScrollButtons(el));
    observer.observe(viewport);
    for (const child of Array.from(viewport.children)) observer.observe(child);
    syncScrollButtons(el);
  };
  requestAnimationFrame(attach);
};

const scrollerPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const prev = canvas.getByRole('button', { name: 'Scroll back' });
  const next = canvas.getByRole('button', { name: 'Scroll forward' });
  await waitFor(() => {
    expect(prev).toHaveAttribute('aria-disabled', 'true');
    expect(next).not.toHaveAttribute('aria-disabled');
  });
  await userEvent.click(next);
  await waitFor(() => expect(prev).not.toHaveAttribute('aria-disabled'));
  // At the end the button goes unavailable under the focus it was pressed with, and keeps it.
  next.focus();
  const viewport = canvasElement.querySelector<HTMLElement>('[data-part="viewport"]')!;
  viewport.scrollTo({ left: viewport.scrollWidth, behavior: 'instant' });
  await waitFor(() => expect(next).toHaveAttribute('aria-disabled', 'true'));
  expect(next).toHaveFocus();
};

const renderScroller = (
  args: Record<string, any>,
  classes: { root?: string; button?: string; chip?: string } = {},
) => html`
  <div
    data-scroller
    class=${classes.root ?? ''}
    @scroll=${onViewportScroll}
    @focusin=${revealFocused}
    ${ref(initScroller)}
  >
    <button
      type="button"
      data-scroll="prev"
      aria-label="Scroll back"
      class=${classes.button ?? ''}
      @click=${scrollPage}
    >
      <empty-tortilla-icon icon="lucide:chevron-left" size="16"></empty-tortilla-icon>
    </button>
    ${renderScrollArea(
      args,
      html`${CATEGORIES.map(
        (c) => html`<a href="#${c.toLowerCase()}" class=${classes.chip ?? ''}>${c}</a>`,
      )}`,
    )}
    <button
      type="button"
      data-scroll="next"
      aria-label="Scroll forward"
      class=${classes.button ?? ''}
      @click=${scrollPage}
    >
      <empty-tortilla-icon icon="lucide:chevron-right" size="16"></empty-tortilla-icon>
    </button>
  </div>
`;

export const TailwindScrollButtons: Story = {
  name: 'Tailwind — Scroll buttons',
  parameters: { tailwind: true },
  args: {
    orientation: 'horizontal',
    ariaLabel: 'Recipe categories',
    outerClass: 'min-w-0 flex-1',
    // The padding (and the matching scroll padding) leaves room for a chip's focus outline,
    // which the scrolling box would otherwise cut off at its edges.
    viewportClass:
      'flex gap-2 overflow-x-auto motion-safe:scroll-smooth scroll-px-1 rounded-md p-1 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  },
  render: (args) =>
    renderScroller(args, {
      root: 'flex max-w-md items-center gap-2 font-sans [&>empty-tortilla-scroll-area]:block [&>empty-tortilla-scroll-area]:min-w-0 [&>empty-tortilla-scroll-area]:flex-1',
      button:
        'grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border border-line-strong bg-surface text-fg not-aria-disabled:hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-not-allowed aria-disabled:opacity-50 rtl:-scale-x-100',
      chip: 'shrink-0 rounded-full bg-muted px-3 py-1.5 text-sm font-medium text-fg no-underline hover:bg-emphasis focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    }),
  play: inTestRunner(scrollerPlay),
};

export const CSSScrollButtons: Story = {
  name: 'CSS — Scroll buttons',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { orientation: 'horizontal', ariaLabel: 'Recipe categories' },
  render: (args) => html`
    <style>
      .css-scroller {
        display: flex;
        align-items: center;
        gap: 8px;
        max-width: 448px;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      /* The flex item is the custom element itself, not the div it renders. */
      .css-scroller empty-tortilla-scroll-area {
        display: block;
        flex: 1;
        min-width: 0;
      }
      /* The padding (and the matching scroll padding) leaves room for a chip's focus outline,
         which the scrolling box would otherwise cut off at its edges. */
      .css-scroller [data-part='viewport'] {
        display: flex;
        gap: 8px;
        padding: 4px;
        overflow-x: auto;
        scroll-padding-inline: 4px;
        scrollbar-width: none;
        border-radius: var(--demo-radius);
      }
      .css-scroller a {
        flex-shrink: 0;
        padding: 6px 12px;
        border-radius: 9999px;
        background: var(--demo-muted);
        color: var(--demo-fg);
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        text-decoration: none;
      }
      .css-scroller a:hover {
        background: var(--demo-emphasis);
      }
      .css-scroller button {
        box-sizing: border-box;
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 32px;
        height: 32px;
        padding: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: 9999px;
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        cursor: pointer;
      }
      /* The chevron is a block, so it sits in the middle of the round button. */
      .css-scroller button [data-empty-tortilla-component-name='icon'] {
        display: block;
      }
      .css-scroller button:hover:not([aria-disabled='true']) {
        background: var(--demo-muted);
      }
      /* At either end: still focusable (aria-disabled), faded like a disabled button. */
      .css-scroller button[aria-disabled='true'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* The chevrons point the way the row scrolls, in either direction. */
      .css-scroller button:dir(rtl) {
        transform: scaleX(-1);
      }
      .css-scroller [data-part='viewport']:focus-visible,
      .css-scroller a:focus-visible,
      .css-scroller button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-scroller [data-part='viewport'] {
          scroll-behavior: smooth;
        }
      }
    </style>
    ${renderScroller(args, { root: 'css-scroller' })}
  `,
  play: inTestRunner(scrollerPlay),
};

// ── Both axes ──────────────────────────────────────────────────────────────
// `orientation="both"`: a stock table wider and taller than its box, the case a grid of figures
// always ends up in. The viewport is the one Tab stop and scrolls with the arrow keys either
// way; the header row sticks to the top and the product column to the leading edge, so a
// figure is never read without its row and column. The viewport has no padding of its own:
// a sticky cell sits flush with the edge it sticks to.

const WAREHOUSES = ['Lisbon', 'Rotterdam', 'Hamburg', 'Lyon', 'Milan', 'Warsaw', 'Dublin'];

const STOCK: Array<{ product: string; counts: number[] }> = [
  { product: 'Desk lamp', counts: [1240, 860, 412, 95, 1630, 77, 508] },
  { product: 'Office chair', counts: [318, 1204, 66, 742, 210, 1880, 34] },
  { product: 'Standing desk', counts: [52, 140, 990, 12, 466, 305, 721] },
  { product: 'Monitor arm', counts: [2210, 39, 615, 1408, 88, 940, 263] },
  { product: 'Cable tray', counts: [704, 1990, 128, 356, 3020, 61, 1145] },
  { product: 'Footrest', counts: [45, 380, 2410, 99, 712, 1534, 18] },
  { product: 'Whiteboard', counts: [1102, 27, 834, 650, 149, 402, 2276] },
  { product: 'Bookcase', counts: [93, 1475, 210, 2830, 57, 688, 341] },
  { product: 'Pedestal drawer', counts: [610, 244, 1720, 83, 1096, 29, 905] },
  { product: 'Coat stand', counts: [17, 832, 459, 1263, 390, 2105, 74] },
];

const stockCount = new Intl.NumberFormat('en');

/** The table, with each design's classes (the CSS design passes none and styles by element). */
const stockTable = (
  c: { table?: string; corner?: string; th?: string; rowTh?: string; td?: string } = {},
) => html`
  <table class=${c.table ?? ''}>
    <thead>
      <tr>
        <th scope="col" class=${c.corner ?? ''}>Product</th>
        ${WAREHOUSES.map((w) => html`<th scope="col" class=${c.th ?? ''}>${w}</th>`)}
      </tr>
    </thead>
    <tbody>
      ${STOCK.map(
        (row) => html`
          <tr>
            <th scope="row" class=${c.rowTh ?? ''}>${row.product}</th>
            ${row.counts.map((n) => html`<td class=${c.td ?? ''}>${stockCount.format(n)}</td>`)}
          </tr>
        `,
      )}
    </tbody>
  </table>
`;

const bothAxesPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const viewport = canvas.getByRole('region', { name: 'Stock by warehouse' });
  await waitFor(() => {
    expect(viewport.scrollWidth).toBeGreaterThan(viewport.clientWidth);
    expect(viewport.scrollHeight).toBeGreaterThan(viewport.clientHeight);
  });
  expect(
    canvasElement.querySelector('empty-tortilla-scroll-area [data-orientation]'),
  ).toHaveAttribute('data-orientation', 'both');
};

export const TailwindBothAxes: Story = {
  name: 'Tailwind — Both axes',
  parameters: { tailwind: true },
  args: {
    orientation: 'both',
    ariaLabel: 'Stock by warehouse',
    outerClass: 'block max-w-xl font-sans',
    viewportClass:
      'h-56 overflow-auto rounded-lg border border-line bg-surface text-sm text-fg [scrollbar-color:var(--demo-line-strong)_transparent] [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  },
  render: (args) =>
    renderScrollArea(
      args,
      stockTable({
        table: 'w-max min-w-full border-separate border-spacing-0',
        corner:
          'sticky start-0 top-0 z-20 border-e border-b border-line bg-subtle px-3 py-2 text-start font-medium whitespace-nowrap text-fg-muted',
        th: 'sticky top-0 z-10 border-b border-line bg-subtle px-3 py-2 text-end font-medium whitespace-nowrap text-fg-muted',
        rowTh:
          'sticky start-0 z-10 border-e border-b border-line bg-surface px-3 py-2 text-start font-medium whitespace-nowrap',
        td: 'border-b border-line px-3 py-2 text-end whitespace-nowrap tabular-nums',
      }),
    ),
  play: inTestRunner(bothAxesPlay),
};

export const CSSBothAxes: Story = {
  name: 'CSS — Both axes',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { orientation: 'both', ariaLabel: 'Stock by warehouse', outerClass: 'css-scroll-both' },
  render: (args) => html`
    <style>
      .css-scroll-both {
        max-width: 576px;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .css-scroll-both [data-part='viewport'] {
        box-sizing: border-box;
        height: 224px;
        overflow: auto;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font-size: 14px;
        line-height: 20px;
        scrollbar-width: thin;
        scrollbar-color: var(--demo-line-strong) transparent;
      }
      .css-scroll-both [data-part='viewport']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* Separate borders: a collapsed border does not travel with a sticky cell. */
      .css-scroll-both table {
        width: max-content;
        min-width: 100%;
        border-collapse: separate;
        border-spacing: 0;
      }
      .css-scroll-both th,
      .css-scroll-both td {
        padding: 8px 12px;
        border-bottom: 1px solid var(--demo-line);
        white-space: nowrap;
      }
      .css-scroll-both th {
        font-weight: 500;
        text-align: start;
      }
      .css-scroll-both thead th {
        position: sticky;
        top: 0;
        z-index: 10;
        background: var(--demo-subtle);
        color: var(--demo-fg-muted);
        text-align: end;
      }
      .css-scroll-both th:first-child {
        position: sticky;
        inset-inline-start: 0;
        z-index: 10;
        border-inline-end: 1px solid var(--demo-line);
        background: var(--demo-surface);
        text-align: start;
      }
      /* The corner sticks both ways, above the cells that slide under it. */
      .css-scroll-both thead th:first-child {
        z-index: 20;
        background: var(--demo-subtle);
      }
      .css-scroll-both td {
        font-variant-numeric: tabular-nums;
        text-align: end;
      }
    </style>
    ${renderScrollArea(args, stockTable())}
  `,
  play: inTestRunner(bothAxesPlay),
};

// ── Overlay scrollbar ──────────────────────────────────────────────────────
// `type="overlay"` sets `data-type="overlay"` and nothing else: the look is the stylesheet's.
// This one keeps a thin bar out of sight until the pointer is over the list or the list has
// focus, the way an overlay scrollbar behaves, and leaves room at the end of each row so
// text never sits under it. Where the platform floats its scrollbars (macOS, phones) the bar
// is drawn over the content; elsewhere the thin bar keeps its few pixels. On a touch screen
// there is no hover, so the bar stays visible there.

const ACTIVITY = [
  { who: 'Grace Hopper', what: 'commented on Release checklist', when: 'Just now' },
  { who: 'Alan Turing', what: 'approved Faster month grid', when: 'Today' },
  { who: 'Ada Lovelace', what: 'assigned you Docs for scroll area', when: 'Today' },
  { who: 'Linus Torvalds', what: 'merged Drop the legacy build', when: 'Today' },
  { who: 'Grace Hopper', what: 'requested changes on Overlay scrollbars', when: 'Yesterday' },
  { who: 'Alan Turing', what: 'opened Keyboard scrolling in tables', when: 'Yesterday' },
  { who: 'Ada Lovelace', what: 'closed Flaky focus test', when: 'Monday' },
  { who: 'Linus Torvalds', what: 'commented on Sticky header row', when: 'Monday' },
];

const activityList = (
  c: { list?: string; item?: string; who?: string; when?: string } = {},
) => html`
  <ul class=${c.list ?? ''}>
    ${ACTIVITY.map(
      (a) => html`
        <li class=${c.item ?? ''}>
          <span class=${c.who ?? ''}>${a.who}</span> ${a.what}
          <span class=${c.when ?? ''}>${a.when}</span>
        </li>
      `,
    )}
  </ul>
`;

const overlayPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const viewport = canvas.getByRole('region', { name: 'Recent activity' });
  expect(viewport.parentElement).toHaveAttribute('data-type', 'overlay');
  await waitFor(() => expect(viewport.scrollHeight).toBeGreaterThan(viewport.clientHeight));
};

export const TailwindOverlay: Story = {
  name: 'Tailwind — Overlay scrollbar',
  parameters: { tailwind: true },
  args: {
    orientation: 'vertical',
    type: 'overlay',
    ariaLabel: 'Recent activity',
    outerClass: 'block max-w-sm font-sans',
    viewportClass:
      'h-64 overflow-y-auto rounded-lg border border-line bg-surface text-sm text-fg [scrollbar-color:transparent_transparent] [scrollbar-width:thin] hover:[scrollbar-color:var(--demo-line-strong)_transparent] focus-visible:[scrollbar-color:var(--demo-line-strong)_transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:transition-[scrollbar-color] [@media(hover:none)]:[scrollbar-color:var(--demo-line-strong)_transparent]',
  },
  render: (args) =>
    renderScrollArea(
      args,
      activityList({
        list: 'm-0 list-none divide-y divide-line p-0',
        item: 'py-3 ps-4 pe-6 text-fg-muted',
        who: 'font-medium text-fg',
        when: 'mt-0.5 block text-xs text-fg-subtle',
      }),
    ),
  play: inTestRunner(overlayPlay),
};

export const CSSOverlay: Story = {
  name: 'CSS — Overlay scrollbar',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: {
    orientation: 'vertical',
    type: 'overlay',
    ariaLabel: 'Recent activity',
    outerClass: 'css-scroll-overlay',
  },
  render: (args) => html`
    <style>
      .css-scroll-overlay {
        max-width: 384px;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .css-scroll-overlay [data-part='viewport'] {
        box-sizing: border-box;
        height: 256px;
        overflow-y: auto;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font-size: 14px;
        line-height: 20px;
        scrollbar-width: thin;
      }
      /* The overlay look hangs off the component's own data-type, so one stylesheet can
         carry both kinds. Out of sight at rest; shown under the pointer, on focus, and
         always on a touch screen. */
      .css-scroll-overlay[data-type='overlay'] [data-part='viewport'] {
        scrollbar-color: transparent transparent;
      }
      .css-scroll-overlay[data-type='overlay'] [data-part='viewport']:hover,
      .css-scroll-overlay[data-type='overlay'] [data-part='viewport']:focus-visible {
        scrollbar-color: var(--demo-line-strong) transparent;
      }
      @media (hover: none) {
        .css-scroll-overlay[data-type='overlay'] [data-part='viewport'] {
          scrollbar-color: var(--demo-line-strong) transparent;
        }
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-scroll-overlay [data-part='viewport'] {
          transition: scrollbar-color 0.15s ease;
        }
      }
      .css-scroll-overlay [data-part='viewport']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-scroll-overlay ul {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      /* Room at the end of each row: the bar floats over it, not over the text. */
      .css-scroll-overlay li {
        padding-block: 12px;
        padding-inline: 16px 24px;
        color: var(--demo-fg-muted);
        line-height: 20px;
      }
      .css-scroll-overlay li + li {
        border-top: 1px solid var(--demo-line);
      }
      .css-scroll-overlay .who {
        color: var(--demo-fg);
        font-weight: 500;
      }
      .css-scroll-overlay .when {
        display: block;
        margin-top: 2px;
        color: var(--demo-fg-subtle);
        font-size: 12px;
        line-height: 16px;
      }
    </style>
    ${renderScrollArea(args, activityList({ who: 'who', when: 'when' }))}
  `,
  play: inTestRunner(overlayPlay),
};
