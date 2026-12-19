import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Interactive/Pagination',
  component: 'empty-tortilla-pagination',
  tags: ['autodocs'],
  args: {
    ariaLabel: 'Pagination',
    page: 5,
    pageLabel: 'Page {page}',
    totalPages: 10,
  },
  argTypes: {
    numberFormat: { control: 'object' },
    locale: { control: 'text' },
    page: { control: 'number' },
    defaultPage: { control: 'number' },
    totalPages: { control: 'number' },
    siblingCount: { control: 'number' },
    showFirstLast: { control: 'boolean' },
    previousLabel: { control: 'text' },
    nextLabel: { control: 'text' },
    pageLabel: { control: 'text' },
    outerClass: { control: 'text' },
    listClass: { control: 'text' },
    itemClass: { control: 'text' },
    pageButtonClass: { control: 'text' },
    previousButtonClass: { control: 'text' },
    nextButtonClass: { control: 'text' },
    ellipsisClass: { control: 'text' },
    ariaLabel: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderPagination = (args: Record<string, any>) => html`
  <empty-tortilla-pagination
    .page=${args.page ?? 5}
    .defaultPage=${args.defaultPage}
    .totalPages=${args.totalPages ?? 10}
    .siblingCount=${args.siblingCount}
    .showFirstLast=${args.showFirstLast ?? true}
    .previousLabel=${args.previousLabel}
    .nextLabel=${args.nextLabel}
    .pageLabel=${args.pageLabel}
    .outerClass=${args.outerClass}
    .locale=${args.locale}
    .numberFormat=${args.numberFormat}
    .listClass=${args.listClass}
    .itemClass=${args.itemClass}
    .pageButtonClass=${args.pageButtonClass}
    .previousButtonClass=${args.previousButtonClass}
    .nextButtonClass=${args.nextButtonClass}
    .ellipsisClass=${args.ellipsisClass}
    .ariaLabel=${args.ariaLabel ?? 'Pagination'}
  ></empty-tortilla-pagination>
`;

// ── Default (middle page) ──────────────────────────────────────────────────

/**
 * Bare by design: the previous, page and next buttons as the browser draws them; the current page
 * is marked only in the markup (`data-state="active"`). Choosing a page writes `page` and fires
 * `emptyTortillaPaginationChange` with the new number; cancel the event to keep the current page.
 */
export const Default: Story = {
  args: { page: 5, totalPages: 10 },
  render: renderPagination,
  play: inTestRunner(async ({ canvasElement }) => {
    const activeBtn = canvasElement.querySelector<HTMLElement>(
      '[data-part="page-button"][data-state="active"]',
    );
    expect(activeBtn).toBeInTheDocument();
    expect(activeBtn).toHaveTextContent('5');
    const nextBtn = canvasElement.querySelector<HTMLElement>('[data-part="next-button"]');
    expect(nextBtn).not.toBeDisabled();
    const prevBtn = canvasElement.querySelector<HTMLElement>('[data-part="previous-button"]');
    expect(prevBtn).not.toBeDisabled();
    await userEvent.click(nextBtn!);
    await waitFor(() =>
      expect(
        canvasElement.querySelector('[data-part="page-button"][data-state="active"]'),
      ).toHaveTextContent('6'),
    );
  }),
};

// ── First Page ──────────────────────────────────────────────────────────────

export const FirstPage: Story = {
  args: { page: 1, totalPages: 10 },
  render: renderPagination,
  play: inTestRunner(async ({ canvasElement }) => {
    const activeBtn = canvasElement.querySelector<HTMLElement>(
      '[data-part="page-button"][data-state="active"]',
    );
    expect(activeBtn).toHaveTextContent('1');
    const prevBtn = canvasElement.querySelector<HTMLElement>('[data-part="previous-button"]');
    expect(prevBtn).toBeDisabled();
  }),
};

// ── Last Page ───────────────────────────────────────────────────────────────

export const LastPage: Story = {
  args: { page: 10, totalPages: 10 },
  render: renderPagination,
  play: inTestRunner(async ({ canvasElement }) => {
    const activeBtn = canvasElement.querySelector<HTMLElement>(
      '[data-part="page-button"][data-state="active"]',
    );
    expect(activeBtn).toHaveTextContent('10');
    const nextBtn = canvasElement.querySelector<HTMLElement>('[data-part="next-button"]');
    expect(nextBtn).toBeDisabled();
  }),
};

// ── Many Pages ──────────────────────────────────────────────────────────────

export const ManyPages: Story = {
  name: 'Many Pages (20)',
  args: { page: 10, totalPages: 20 },
  render: renderPagination,
  play: inTestRunner(async ({ canvasElement }) => {
    const activeBtn = canvasElement.querySelector<HTMLElement>(
      '[data-part="page-button"][data-state="active"]',
    );
    expect(activeBtn).toHaveTextContent('10');
    // Ellipsis should be present for 20 pages
    const ellipsis = canvasElement.querySelector('[data-part="ellipsis"]');
    expect(ellipsis).toBeInTheDocument();
  }),
};

// ── Few Pages ───────────────────────────────────────────────────────────────

export const FewPages: Story = {
  name: 'Few Pages (no ellipsis)',
  args: { page: 3, totalPages: 5 },
  render: renderPagination,
  play: inTestRunner(async ({ canvasElement }) => {
    const pageBtns = canvasElement.querySelectorAll('[data-part="page-button"]');
    expect(pageBtns).toHaveLength(5);
    const activeBtn = canvasElement.querySelector<HTMLElement>(
      '[data-part="page-button"][data-state="active"]',
    );
    expect(activeBtn).toHaveTextContent('3');
  }),
};

// ── Tailwind Styled ─────────────────────────────────────────────────────────

/**
 * The house look: 36 px buttons, the current page filled with the accent. The current page keeps
 * the same font weight as the rest, so a page number taking the state never changes width.
 */
const TW_PAGE_CONTROL =
  'inline-flex h-9 min-w-9 cursor-pointer items-center justify-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium tabular-nums text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    page: 5,
    totalPages: 10,
    outerClass: 'py-4',
    listClass: 'm-0 flex list-none flex-wrap items-center gap-1 p-0',
    itemClass: 'flex',
    previousButtonClass: `${TW_PAGE_CONTROL} enabled:hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50`,
    nextButtonClass: `${TW_PAGE_CONTROL} enabled:hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50`,
    pageButtonClass: `${TW_PAGE_CONTROL} hover:bg-muted data-[state=active]:border-accent data-[state=active]:bg-accent data-[state=active]:text-on-accent data-[state=active]:hover:bg-accent-hover`,
    ellipsisClass: 'inline-flex h-9 min-w-9 items-center justify-center text-sm text-fg-subtle',
  },
  render: renderPagination,
  play: inTestRunner(async ({ canvasElement }) => {
    const activeBtn = canvasElement.querySelector<HTMLElement>(
      '[data-part="page-button"][data-state="active"]',
    );
    expect(activeBtn).toHaveTextContent('5');
    const nextBtn = canvasElement.querySelector<HTMLElement>('[data-part="next-button"]')!;
    await userEvent.click(nextBtn);
    await waitFor(() => {
      const newActive = canvasElement.querySelector<HTMLElement>(
        '[data-part="page-button"][data-state="active"]',
      );
      expect(newActive).toHaveTextContent('6');
    });
  }),
};

// ── CSS Styled ──────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { page: 5, totalPages: 10 },
  render: (args) => html`
    <style>
      .css-pagination-demo nav {
        padding: 16px 0;
      }
      .css-pagination-demo [data-part='list'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        list-style: none;
        margin: 0;
        padding: 0;
      }
      .css-pagination-demo [data-part='item'] {
        display: flex;
      }
      /* The current page keeps the same font weight as the rest, so a page number taking the
         state never changes width. */
      .css-pagination-demo button {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        block-size: 36px;
        min-inline-size: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        font-variant-numeric: tabular-nums;
        cursor: pointer;
      }
      .css-pagination-demo button:hover:not(:disabled) {
        background: var(--demo-muted);
      }
      .css-pagination-demo button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-pagination-demo button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-pagination-demo [data-part='page-button'][data-state='active'] {
        border-color: var(--demo-accent);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .css-pagination-demo [data-part='page-button'][data-state='active']:hover {
        background: var(--demo-accent-hover);
      }
      .css-pagination-demo [data-part='ellipsis'] {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        block-size: 36px;
        min-inline-size: 36px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-subtle);
      }
    </style>
    <div class="css-pagination-demo">${renderPagination(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const activeBtn = canvasElement.querySelector<HTMLElement>(
      '[data-part="page-button"][data-state="active"]',
    );
    expect(activeBtn).toHaveTextContent('5');
    expect(canvasElement.querySelector('[data-part="previous-button"]')).not.toBeDisabled();
    expect(canvasElement.querySelector('[data-part="next-button"]')).not.toBeDisabled();
  }),
};

// ── Dot indicator (pagination drawn as dots) ──────────────────────────────────────────────
// A short onboarding flow: one page of content at a time, the pagination under it drawn as
// dots. Every dot stays a real page button (its number is the accessible name); the current
// one stretches into a pill. The prev/next slots carry text ("Back", "Next") so the strip reads
// as steps, not as a carousel, and a caption counts the steps through the locale.

const ONBOARDING = [
  { title: 'Welcome to Tortilla Mail', body: 'Three short steps and your inbox is ready.' },
  {
    title: 'Connect an account',
    body: 'Add Gmail, Outlook or any IMAP mailbox. You can add more later.',
  },
  { title: 'Pick a layout', body: 'A single column for focus, or a split view for triage.' },
  { title: 'Set your quiet hours', body: 'Notifications pause overnight and on the weekend.' },
] as const;

const stepCaption = (page: number, total: number, locale?: string) => {
  const fmt = new Intl.NumberFormat(locale);
  return `Step ${fmt.format(page)} of ${fmt.format(total)}`;
};

const dotStrip = (args: Record<string, any>, classes: Record<string, string>) => {
  const total = ONBOARDING.length;
  const onPageChange = (e: Event) => {
    const page = (e as CustomEvent<number>).detail;
    const root = (e.currentTarget as HTMLElement).closest('.dot-demo')!;
    (root.querySelector('empty-tortilla-pagination') as HTMLElement & { page: number }).page = page;
    const step = ONBOARDING[page - 1];
    root.querySelector<HTMLElement>('[data-step-title]')!.textContent = step.title;
    root.querySelector<HTMLElement>('[data-step-body]')!.textContent = step.body;
    root.querySelector<HTMLElement>('[data-step-caption]')!.textContent = stepCaption(
      page,
      total,
      args.locale,
    );
  };
  const page = args.page ?? 1;
  return html`
    <div
      class=${`dot-demo ${classes.root ?? ''}`.trim()}
      @emptyTortillaPaginationChange=${onPageChange}
    >
      <div class=${classes.panel ?? ''} data-step>
        <p class=${classes.caption ?? ''} data-step-caption>
          ${stepCaption(page, total, args.locale)}
        </p>
        <h3 class=${classes.title ?? ''} data-step-title>${ONBOARDING[page - 1].title}</h3>
        <p class=${classes.body ?? ''} data-step-body>${ONBOARDING[page - 1].body}</p>
      </div>
      <empty-tortilla-pagination
        .page=${page}
        .defaultPage=${args.defaultPage}
        .totalPages=${args.totalPages ?? total}
        .siblingCount=${args.siblingCount ?? total}
        .showFirstLast=${args.showFirstLast ?? false}
        .previousLabel=${args.previousLabel}
        .nextLabel=${args.nextLabel}
        .pageLabel=${args.pageLabel}
        .outerClass=${args.outerClass}
        .locale=${args.locale}
        .numberFormat=${args.numberFormat}
        .listClass=${args.listClass}
        .itemClass=${args.itemClass}
        .pageButtonClass=${args.pageButtonClass}
        .previousButtonClass=${args.previousButtonClass}
        .nextButtonClass=${args.nextButtonClass}
        .ellipsisClass=${args.ellipsisClass}
        .ariaLabel=${args.ariaLabel ?? 'Onboarding steps'}
      >
        <span slot="previous">Back</span>
        <span slot="next">Next</span>
      </empty-tortilla-pagination>
    </div>
  `;
};

const dotPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const dots = canvasElement.querySelectorAll('[data-part="page-button"]');
  expect(dots.length).toBe(4);
  expect(canvasElement.querySelector('[data-step-caption]')).toHaveTextContent('Step 1 of 4');
  await userEvent.click(dots[2]);
  await waitFor(() =>
    expect(
      canvasElement.querySelector('[data-part="page-button"][data-state="active"]'),
    ).toHaveTextContent('3'),
  );
  expect(canvasElement.querySelector('[data-step-title]')).toHaveTextContent('Pick a layout');
  expect(canvasElement.querySelector('[data-step-caption]')).toHaveTextContent('Step 3 of 4');
  await userEvent.click(canvasElement.querySelector<HTMLElement>('[data-part="next-button"]')!);
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-step-caption]')).toHaveTextContent('Step 4 of 4'),
  );
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="next-button"]')).toBeDisabled(),
  );
};

const DOT_ARGS = {
  page: 1,
  totalPages: 4,
  siblingCount: 4,
  showFirstLast: false,
  ariaLabel: 'Onboarding steps',
  previousLabel: 'Back',
  nextLabel: 'Next',
  pageLabel: 'Step {page}',
};

export const TailwindDotIndicator: Story = {
  name: 'Tailwind — Dot indicator',
  parameters: { tailwind: true },
  args: {
    ...DOT_ARGS,
    outerClass: 'border-t border-line pt-3',
    listClass: 'flex items-center',
    // The two text buttons sit at the ends; the dots take the middle.
    itemClass: 'flex items-center first:me-auto last:ms-auto',
    previousButtonClass:
      'inline-flex h-8 cursor-pointer items-center rounded-md px-2.5 text-sm font-medium text-fg-muted hover:bg-muted hover:text-fg disabled:invisible focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    nextButtonClass:
      'inline-flex h-8 cursor-pointer items-center rounded-md px-2.5 text-sm font-medium text-accent-fg hover:bg-accent-soft disabled:cursor-default disabled:text-fg-disabled disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    // The number is the accessible name; the dot is the look. The current dot is a pill.
    pageButtonClass:
      'box-content block h-2 w-2 cursor-pointer rounded-full bg-line-strong bg-clip-content p-2 text-[0px] text-transparent motion-safe:transition-[width,background-color] motion-safe:duration-300 hover:bg-fg-subtle data-[state=active]:w-6 data-[state=active]:bg-accent focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring',
    ellipsisClass: 'hidden',
  },
  render: (args) =>
    dotStrip(args, {
      root: 'flex w-80 max-w-full flex-col gap-4 rounded-xl border border-line bg-surface p-5 shadow-sm',
      panel: 'flex min-h-[7.5rem] flex-col gap-1.5',
      caption: 'm-0 text-xs font-semibold uppercase tracking-widest text-accent-fg',
      title: 'm-0 text-lg font-semibold text-fg',
      body: 'm-0 text-sm leading-relaxed text-fg-muted',
    }),
  play: inTestRunner(dotPlay),
};

export const CSSDotIndicator: Story = {
  name: 'CSS — Dot indicator',
  parameters: { tailwind: false },
  args: { ...DOT_ARGS, outerClass: 'css-dots' },
  render: (args) => html`
    <style>
      .dot-demo {
        display: flex;
        flex-direction: column;
        gap: 16px;
        box-sizing: border-box;
        width: 20rem;
        max-width: 100%;
        padding: 20px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        font-family: ui-sans-serif, system-ui, sans-serif;
        line-height: 1.5;
      }
      .dot-demo [data-step] {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-height: 7.5rem;
      }
      .dot-demo [data-step] > * {
        margin: 0;
      }
      .dot-demo [data-step-caption] {
        font-size: 12px;
        font-weight: 600;
        line-height: 16px;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--demo-accent-fg);
      }
      .dot-demo [data-step-title] {
        font-size: 18px;
        font-weight: 600;
        line-height: 28px;
        color: var(--demo-fg);
      }
      .dot-demo [data-step-body] {
        font-size: 14px;
        line-height: 1.625;
        color: var(--demo-fg-muted);
      }
      .css-dots {
        border-top: 1px solid var(--demo-line);
        padding-top: 12px;
      }
      .css-dots [data-part='list'] {
        display: flex;
        align-items: center;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .css-dots [data-part='item'] {
        display: flex;
        align-items: center;
      }
      /* The two text buttons sit at the ends; the dots take the middle. */
      .css-dots [data-part='item']:first-child {
        margin-inline-end: auto;
      }
      .css-dots [data-part='item']:last-child {
        margin-inline-start: auto;
      }
      .css-dots [data-part='previous-button'],
      .css-dots [data-part='next-button'] {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        block-size: 32px;
        margin: 0;
        border: 0;
        border-radius: var(--demo-radius);
        padding: 0 10px;
        background: none;
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        color: var(--demo-fg-muted);
        cursor: pointer;
      }
      .css-dots [data-part='next-button'] {
        color: var(--demo-accent-fg);
      }
      .css-dots [data-part='previous-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .css-dots [data-part='next-button']:hover {
        background: var(--demo-accent-soft);
      }
      .css-dots [data-part='previous-button']:disabled {
        visibility: hidden;
      }
      .css-dots [data-part='next-button']:disabled {
        background: none;
        color: var(--demo-fg-disabled);
        cursor: default;
      }
      .css-dots [data-part='previous-button']:focus-visible,
      .css-dots [data-part='next-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* A dot per page: the number stays the accessible name, the text is hidden. The
         padding grows the hit area to 24 x 24 px (WCAG 2.5.8) while the background stays
         clipped to the 8 px dot. */
      .css-dots [data-part='page-button'] {
        display: block;
        box-sizing: content-box;
        width: 8px;
        height: 8px;
        margin: 0;
        border: 0;
        border-radius: 999px;
        padding: 8px;
        background: var(--demo-line-strong);
        background-clip: content-box;
        color: transparent;
        font-size: 0;
        cursor: pointer;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-dots [data-part='page-button'] {
          transition:
            width 0.3s,
            background 0.3s;
        }
      }
      .css-dots [data-part='page-button']:hover {
        background: var(--demo-fg-subtle);
        background-clip: content-box;
      }
      /* The current step is a pill. */
      .css-dots [data-part='page-button'][data-state='active'] {
        width: 24px;
        background: var(--demo-accent);
        background-clip: content-box;
      }
      .css-dots [data-part='page-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 0;
      }
      .css-dots [data-part='ellipsis'] {
        display: none;
      }
    </style>
    ${dotStrip(args, {})}
  `,
  play: inTestRunner(dotPlay),
};

// ── Compact: a table footer ──────────────────────────────────────────────────────────────────
// The tight layout the props allow: `siblingCount: 0` with `showFirstLast` keeps the strip to
// first, current and last page, the prev/next slots carry chevrons (their names stay
// `previousLabel` / `nextLabel`), and a range caption counts the rows through the locale.
// Nothing moves as you page: the component keeps the same number of slots on every page (five
// here, seven with prev/next), every slot is one fixed cell (an ellipsis included) with tabular
// digits, and the caption's flex basis, not its changing text, decides whether the strip wraps.
// It sits beside the caption on a desktop footer and under it on a phone.

const ROWS = 237;
const PER_PAGE = 10;

/** The rows a page shows, through the locale: "41–50". */
const pageRange = (page: number, locale?: string) => {
  const fmt = new Intl.NumberFormat(locale);
  return `${fmt.format((page - 1) * PER_PAGE + 1)}–${fmt.format(Math.min(page * PER_PAGE, ROWS))}`;
};

type CompactClasses = { root?: string; caption?: string; chevron?: string };

const compactFooter = (args: Record<string, any>, c: CompactClasses = {}) => {
  const onPageChange = (e: Event) => {
    const page = (e as CustomEvent<number>).detail;
    const root = (e.currentTarget as HTMLElement).closest('.pg-compact')!;
    (root.querySelector('empty-tortilla-pagination') as HTMLElement & { page: number }).page = page;
    root.querySelector('[data-range-rows]')!.textContent = pageRange(page, args.locale);
  };
  return html`
    <div
      class=${`pg-compact ${c.root ?? ''}`.trim()}
      @emptyTortillaPaginationChange=${onPageChange}
    >
      <p class=${c.caption ?? ''} data-range>
        Showing <b data-range-rows>${pageRange(args.page ?? 5, args.locale)}</b> of
        <b>${new Intl.NumberFormat(args.locale).format(ROWS)}</b> invoices
      </p>
      <empty-tortilla-pagination
        .page=${args.page ?? 5}
        .defaultPage=${args.defaultPage}
        .totalPages=${args.totalPages ?? 24}
        .siblingCount=${args.siblingCount ?? 0}
        .showFirstLast=${args.showFirstLast ?? true}
        .previousLabel=${args.previousLabel}
        .nextLabel=${args.nextLabel}
        .pageLabel=${args.pageLabel}
        .outerClass=${args.outerClass}
        .locale=${args.locale}
        .numberFormat=${args.numberFormat}
        .listClass=${args.listClass}
        .itemClass=${args.itemClass}
        .pageButtonClass=${args.pageButtonClass}
        .previousButtonClass=${args.previousButtonClass}
        .nextButtonClass=${args.nextButtonClass}
        .ellipsisClass=${args.ellipsisClass}
        .ariaLabel=${args.ariaLabel ?? 'Invoice pages'}
      >
        <empty-tortilla-icon
          slot="previous"
          class=${c.chevron ?? ''}
          icon="lucide:chevron-left"
          size="16px"
        ></empty-tortilla-icon>
        <empty-tortilla-icon
          slot="next"
          class=${c.chevron ?? ''}
          icon="lucide:chevron-right"
          size="16px"
        ></empty-tortilla-icon>
      </empty-tortilla-pagination>
    </div>
  `;
};

const compactPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const active = () =>
    canvasElement.querySelector<HTMLElement>('[data-part="page-button"][data-state="active"]');
  expect(active()).toHaveTextContent('5');
  // First, current, last: the rest collapse into the two ellipses.
  expect(
    Array.from(canvasElement.querySelectorAll('[data-part="page-button"]')).map(
      (b) => b.textContent,
    ),
  ).toEqual(['1', '5', '24']);
  expect(canvasElement.querySelectorAll('[data-part="ellipsis"]')).toHaveLength(2);
  expect(canvasElement.querySelector('[data-range]')).toHaveTextContent('Showing 41–50 of 237');
  const next = () => canvasElement.querySelector<HTMLElement>('[data-part="next-button"]')!;
  const previous = () => canvasElement.querySelector<HTMLElement>('[data-part="previous-button"]')!;
  const slots = () =>
    canvasElement.querySelectorAll('[data-part="page-button"], [data-part="ellipsis"]').length;
  const edges = () => [
    previous().getBoundingClientRect().left,
    next().getBoundingClientRect().left,
  ];
  const before = edges();
  await userEvent.click(next());
  await waitFor(() => expect(active()).toHaveTextContent('6'));
  expect(canvasElement.querySelector('[data-range]')).toHaveTextContent('Showing 51–60 of 237');
  expect(previous()).toHaveAccessibleName('Previous page');
  // The first page: the window slides in rather than shrinking, so nothing moves.
  await userEvent.click(canvasElement.querySelector<HTMLElement>('[aria-label="Page 1"]')!);
  await waitFor(() => expect(active()).toHaveTextContent('1'));
  expect(slots()).toBe(5);
  expect(edges()).toEqual(before);
};

const COMPACT_ARGS = {
  page: 5,
  totalPages: 24,
  siblingCount: 0,
  showFirstLast: true,
  ariaLabel: 'Invoice pages',
  previousLabel: 'Previous page',
  nextLabel: 'Next page',
};

export const TailwindCompact: Story = {
  name: 'Tailwind — Compact',
  parameters: { tailwind: true },
  args: {
    ...COMPACT_ARGS,
    listClass: 'm-0 flex list-none items-center gap-1 p-0',
    itemClass: 'flex',
    previousButtonClass:
      'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-line-strong bg-surface text-fg enabled:hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    nextButtonClass:
      'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-line-strong bg-surface text-fg enabled:hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    pageButtonClass:
      'inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-md border border-transparent px-1 text-sm font-medium tabular-nums text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=active]:border-accent data-[state=active]:bg-accent-soft data-[state=active]:font-semibold data-[state=active]:text-accent-fg',
    // The same cell as a page number: an ellipsis taking a number's place changes no width.
    ellipsisClass: 'inline-flex h-8 w-8 items-center justify-center text-sm text-fg-subtle',
  },
  render: (args) =>
    compactFooter(args, {
      root: 'flex w-[36rem] max-w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border border-line bg-surface px-4 py-3',
      caption:
        'm-0 min-w-0 flex-[1_1_14rem] text-sm tabular-nums text-fg-muted [&_b]:font-medium [&_b]:text-fg',
      chevron: 'flex rtl:-scale-x-100',
    }),
  play: inTestRunner(compactPlay),
};

export const CSSCompact: Story = {
  name: 'CSS — Compact',
  parameters: { tailwind: false },
  args: { ...COMPACT_ARGS, outerClass: 'pg-compact-nav' },
  render: (args) => html`
    <style>
      .pg-compact.css {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px 16px;
        box-sizing: border-box;
        inline-size: 36rem;
        max-inline-size: 100%;
        padding: 12px 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      /* The flex basis, not the changing text, decides whether the strip wraps. */
      .pg-compact.css [data-range] {
        flex: 1 1 14rem;
        min-inline-size: 0;
        margin: 0;
        font-size: 14px;
        line-height: 20px;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg-muted);
      }
      .pg-compact.css [data-range] b {
        font-weight: 500;
        color: var(--demo-fg);
      }
      .pg-compact-nav [data-part='list'] {
        display: flex;
        align-items: center;
        gap: 4px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .pg-compact-nav [data-part='item'] {
        display: flex;
      }
      .pg-compact-nav button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        block-size: 32px;
        min-inline-size: 32px;
        margin: 0;
        padding: 0 4px;
        border: 1px solid transparent;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        line-height: 20px;
        cursor: pointer;
      }
      .pg-compact-nav [data-part='previous-button'],
      .pg-compact-nav [data-part='next-button'] {
        inline-size: 32px;
        padding: 0;
        border-color: var(--demo-line-strong);
        background: var(--demo-surface);
      }
      .pg-compact-nav button:hover:not(:disabled) {
        background: var(--demo-muted);
      }
      .pg-compact-nav button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .pg-compact-nav button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .pg-compact-nav [data-part='page-button'][data-state='active'] {
        border-color: var(--demo-accent);
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 600;
      }
      .pg-compact-nav empty-tortilla-icon {
        display: flex;
      }
      .pg-compact-nav empty-tortilla-icon:dir(rtl) {
        transform: scaleX(-1);
      }
      /* The same cell as a page number: an ellipsis taking a number's place changes no width. */
      .pg-compact-nav [data-part='ellipsis'] {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        block-size: 32px;
        inline-size: 32px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-subtle);
      }
    </style>
    ${compactFooter(args, { root: 'css' })}
  `,
  play: inTestRunner(compactPlay),
};
