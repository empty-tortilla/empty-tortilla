import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Feedback/Pull To Refresh',
  component: 'empty-tortilla-pull-to-refresh',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    threshold: 64,
    maxPull: 120,
    resistance: 0.5,
    refreshing: false,
    disabled: false,
    refreshButton: true,
    pullLabel: 'Pull to refresh',
    releaseLabel: 'Release to refresh',
    refreshingLabel: 'Refreshing',
    refreshLabel: 'Refresh',
    contentLabel: 'Content',
    onEmptyTortillaPullToRefreshRefresh: fn(),
    onEmptyTortillaPullToRefreshChange: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    threshold: { control: { type: 'number', min: 16, max: 200 } },
    maxPull: { control: { type: 'number', min: 32, max: 320 } },
    resistance: { control: { type: 'number', min: 0.1, max: 1, step: 0.1 } },
    refreshing: { control: 'boolean' },
    disabled: { control: 'boolean' },
    refreshButton: { control: 'boolean' },
    pullLabel: { control: 'text' },
    releaseLabel: { control: 'text' },
    refreshingLabel: { control: 'text' },
    refreshLabel: { control: 'text' },
    contentLabel: { control: 'text' },
    outerClass: { control: 'text' },
    indicatorClass: { control: 'text' },
    contentClass: { control: 'text' },
    refreshButtonClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

const ITEMS = [
  ['Priya Raman', 'Rescheduled the review to Thursday morning.'],
  ['Deploy bot', 'staging is up to date with main.'],
  ['Théo Marchand', 'Left notes on the pricing page copy.'],
  ['Ana Ruiz', 'Can you take a look at the export bug?'],
  ['Sam Okonkwo', 'Sent over the revised contract.'],
  ['Mei Tanaka', 'Q3 numbers are in the shared folder.'],
  ['Jonas Weber', 'Standup moves to 9:30 from next week.'],
  ['Fatima Al-Sayed', 'Design tokens v2 are ready for review.'],
];

/**
 * The page's side of the contract: on `emptyTortillaPullToRefreshRefresh` fetch (here: wait, then put a
 * new row on top), and set `refreshing` back to `false` when done.
 */
const refreshRows = (e: CustomEvent) =>
  fetchInto(e.currentTarget as HTMLElement & { refreshing: boolean });

/** The fetch itself: a new row on top after a short wait, then the hold is released. */
const fetchInto = (host: HTMLElement & { refreshing: boolean }) => {
  const list = host.querySelector('[data-rows]');
  const n = Number(host.dataset.refreshes ?? 0) + 1;
  host.dataset.refreshes = String(n);
  setTimeout(() => {
    const row = list?.firstElementChild?.cloneNode(true) as HTMLElement | undefined;
    if (row && list) {
      row.querySelector('[data-who]')!.textContent = 'Refresh bot';
      row.querySelector('[data-what]')!.textContent = `Fresh item #${n} just landed.`;
      list.prepend(row);
    }
    host.refreshing = false;
  }, 900);
};

const rows = (cls: { row?: string; who?: string; what?: string } = {}) => html`
  <ul data-rows>
    ${ITEMS.map(
      ([who, what]) => html`
        <li class=${cls.row || nothing}>
          <span data-who class=${cls.who || nothing}>${who}</span>
          <span data-what class=${cls.what || nothing}>${what}</span>
        </li>
      `,
    )}
  </ul>
`;

/** Every prop bound through args so any story's Controls panel works. */
const render = (args: Record<string, any>, content: unknown = rows()) => html`
  <empty-tortilla-pull-to-refresh
    .live=${args.live ?? 'polite'}
    .threshold=${args.threshold ?? 64}
    .maxPull=${args.maxPull ?? 120}
    .resistance=${args.resistance ?? 0.5}
    .refreshing=${Boolean(args.refreshing)}
    ?disabled=${Boolean(args.disabled)}
    .refreshButton=${args.refreshButton ?? true}
    .pullLabel=${args.pullLabel ?? 'Pull to refresh'}
    .releaseLabel=${args.releaseLabel ?? 'Release to refresh'}
    .refreshingLabel=${args.refreshingLabel ?? 'Refreshing'}
    .refreshLabel=${args.refreshLabel ?? 'Refresh'}
    .contentLabel=${args.contentLabel ?? 'Content'}
    .outerClass=${args.outerClass}
    .indicatorClass=${args.indicatorClass}
    .contentClass=${args.contentClass}
    .refreshButtonClass=${args.refreshButtonClass}
    @emptyTortillaPullToRefreshRefresh=${(e: CustomEvent) => {
      refreshRows(e);
      args.onEmptyTortillaPullToRefreshRefresh(e);
    }}
    @emptyTortillaPullToRefreshChange=${args.onEmptyTortillaPullToRefreshChange}
  >
    ${content}
  </empty-tortilla-pull-to-refresh>
`;

/** A pointer pull on the content, `by` pixels down, released unless told otherwise. */
const pull = async (content: HTMLElement, by: number, release = true) => {
  const box = content.getBoundingClientRect();
  const x = box.x + box.width / 2;
  const y = box.y + 20;
  const ev = (type: string, clientY: number) =>
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: x,
      clientY,
      button: 0,
      pointerId: 1,
    });
  content.dispatchEvent(ev('pointerdown', y));
  for (let i = 1; i <= 6; i++) content.dispatchEvent(ev('pointermove', y + (by * i) / 6));
  if (release) content.dispatchEvent(ev('pointerup', y + by));
};

/** Shared by every story: the pull, the hold, the page's refresh, the keyboard route. */
const play = async ({ canvasElement, args }: { canvasElement: HTMLElement; args: any }) => {
  const canvas = within(canvasElement);
  const root = canvasElement.querySelector<HTMLElement>(
    '[data-empty-tortilla-component-name="pull-to-refresh"]',
  )!;
  const content = canvasElement.querySelector<HTMLElement>('[data-part="content"]')!;
  expect(root).toHaveAttribute('data-state', 'idle');
  // Short pull: shows, then snaps back.
  await pull(content, 60, false);
  await waitFor(() => expect(root).toHaveAttribute('data-state', 'pulling'));
  expect(root.style.getPropertyValue('--empty-tortilla-pull-distance')).toBe('30px');
  content.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 }));
  await waitFor(() => expect(root).toHaveAttribute('data-state', 'idle'));
  expect(args.onEmptyTortillaPullToRefreshRefresh).not.toHaveBeenCalled();
  // Past the threshold and released: the page refreshes, a row lands on top, the hold ends.
  await pull(content, 200);
  await waitFor(() => expect(root).toHaveAttribute('data-state', 'refreshing'));
  expect(args.onEmptyTortillaPullToRefreshRefresh).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(canvas.getByText('Fresh item #1 just landed.')).toBeInTheDocument(), {
    timeout: 3000,
  });
  await waitFor(() => expect(root).toHaveAttribute('data-state', 'idle'));
  // The keyboard route.
  await userEvent.click(canvas.getByRole('button', { name: 'Refresh' }));
  await waitFor(() => expect(root).toHaveAttribute('data-state', 'refreshing'));
  expect(args.onEmptyTortillaPullToRefreshRefresh).toHaveBeenCalledTimes(2);
  await waitFor(() => expect(canvas.getByText('Fresh item #2 just landed.')).toBeInTheDocument(), {
    timeout: 3000,
  });
};

// ── Unstyled ───────────────────────────────────────────────────────────────

/**
 * Bare by design: the content box with its list, the indicator with its state text, and the
 * Refresh button. The pull distance is a custom property and the state an attribute, so
 * nothing moves until a stylesheet says so; pull the list down (or press Refresh) and watch
 * the state text change and a row land on top.
 */
export const Default: Story = {
  render: (args) => render(args),
  play: inTestRunner(play),
};

export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => html`
    <style>
      .ptr-plain-disabled [data-part='content'] {
        height: 160px;
        overflow: auto;
        border: 1px solid var(--demo-line);
      }
    </style>
    <div class="ptr-plain-disabled" style="width: min(24rem, 100%)">${render(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const root = canvasElement.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="pull-to-refresh"]',
    )!;
    expect(root).toHaveAttribute('data-state', 'disabled');
    await pull(canvasElement.querySelector<HTMLElement>('[data-part="content"]')!, 200);
    expect(args.onEmptyTortillaPullToRefreshRefresh).not.toHaveBeenCalled();
    expect(within(canvasElement).getByRole('button', { name: 'Refresh' })).toBeDisabled();
  }),
};

// ── Styled pair ────────────────────────────────────────────────────────────
// A card that scrolls. The indicator rides down with the pull
// (`--empty-tortilla-pull-distance`), the content follows it, a ring spinner in the accent
// turns while refreshing, and the snap back eases — only when the reader has not asked for
// reduced motion. "Ready" is never the colour alone: the wording changes and the arrow turns
// over. The content box is a Tab stop inside a clipping card, so its focus outline is drawn
// inwards.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    outerClass:
      'relative w-full max-w-96 overflow-hidden rounded-lg border border-line bg-surface font-sans shadow-sm',
    indicatorClass:
      'pointer-events-none absolute inset-x-0 top-0 z-10 flex h-14 items-center justify-center gap-2 text-sm font-medium text-fg-subtle [translate:0_calc(var(--empty-tortilla-pull-distance)-3.5rem)] motion-safe:data-[state=idle]:transition-[translate] motion-safe:data-[state=idle]:duration-300 motion-safe:data-[state=refreshing]:transition-[translate] motion-safe:data-[state=refreshing]:duration-300 data-[state=ready]:text-accent-fg data-[state=refreshing]:text-accent-fg',
    contentClass:
      'h-80 select-none overflow-auto [translate:0_var(--empty-tortilla-pull-distance)] motion-safe:data-[state=idle]:transition-[translate] motion-safe:data-[state=idle]:duration-300 motion-safe:data-[state=refreshing]:transition-[translate] motion-safe:data-[state=refreshing]:duration-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
    refreshButtonClass:
      'absolute end-3 top-3 z-20 inline-flex h-8 items-center rounded-md border border-line-strong bg-surface px-2.5 text-sm font-medium text-fg shadow-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-busy:opacity-60 disabled:cursor-not-allowed disabled:opacity-50',
  },
  render: (args) => html`
    ${render(
      args,
      html`
        <empty-tortilla-spinner
          slot="indicator"
          loading-label="Refreshing"
          class="hidden [[data-state=refreshing]_&]:block"
          outer-class="block h-5 w-5 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin"
        ></empty-tortilla-spinner>
        <span
          slot="indicator"
          class="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium tracking-wide text-fg shadow-sm [[data-state=ready]_&]:bg-accent-soft [[data-state=ready]_&]:text-accent-fg [[data-state=refreshing]_&]:hidden"
        >
          <empty-tortilla-icon
            icon="lucide:arrow-down"
            size="14"
            class="block motion-safe:transition-transform motion-safe:duration-200 [[data-state=ready]_&]:rotate-180"
          ></empty-tortilla-icon>
          <span class="[[data-state=ready]_&]:hidden">${args.pullLabel ?? 'Pull to refresh'}</span>
          <span class="hidden [[data-state=ready]_&]:inline"
            >${args.releaseLabel ?? 'Release to refresh'}</span
          >
        </span>
        ${rows({
          // The first row keeps clear of the Refresh button that sits over its end.
          row: 'flex flex-col border-b border-line px-4 py-3 text-sm first:pe-24',
          who: 'font-semibold',
          what: 'text-fg-muted',
        })}
      `,
    )}
  `,
  play: inTestRunner(async (ctx) => {
    await play(ctx);
    expect(ctx.canvasElement.querySelector('[data-part="content"]')!.className).toContain('h-80');
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { outerClass: 'ptr-demo' },
  render: (args) => html`
    <style>
      .ptr-demo {
        position: relative;
        box-sizing: border-box;
        width: min(384px, 100%);
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      /* The indicator sits above the box and rides down with the pull; the content follows. */
      .ptr-demo [data-part='indicator'],
      .ptr-demo [data-part='content'] {
        translate: 0 var(--empty-tortilla-pull-distance);
      }
      .ptr-demo [data-part='indicator'] {
        position: absolute;
        top: -56px;
        inset-inline: 0;
        z-index: 10;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        height: 56px;
        font-size: 14px;
        font-weight: 500;
        color: var(--demo-fg-subtle);
        pointer-events: none;
      }
      .ptr-demo [data-part='indicator'][data-state='ready'],
      .ptr-demo [data-part='indicator'][data-state='refreshing'] {
        color: var(--demo-accent-fg);
      }
      .ptr-demo [data-part='content'] {
        height: 320px;
        overflow: auto;
        user-select: none;
      }
      /* A Tab stop inside a clipping card: the outline is drawn inwards. */
      .ptr-demo [data-part='content']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .ptr-demo empty-tortilla-spinner {
        display: none;
      }
      .ptr-demo [data-part='indicator'][data-state='refreshing'] empty-tortilla-spinner {
        display: block;
      }
      /* The spinner is a bare status box: the ring and the turn are drawn here. */
      .ptr-demo [data-empty-tortilla-component-name='spinner'] {
        display: block;
        box-sizing: border-box;
        width: 20px;
        height: 20px;
        border: 2px solid currentColor;
        border-top-color: transparent;
        border-radius: 9999px;
      }
      @keyframes ptr-spin {
        to {
          transform: rotate(360deg);
        }
      }
      .ptr-demo .ptr-text {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 12px;
        border-radius: 9999px;
        background: var(--demo-muted);
        box-shadow: var(--demo-shadow-sm);
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
        letter-spacing: 0.025em;
        color: var(--demo-fg);
      }
      /* A flex box, so the icon's svg is a block in it and no line box adds space under it. */
      .ptr-demo .ptr-text empty-tortilla-icon {
        display: flex;
      }
      .ptr-demo .ptr-release {
        display: none;
      }
      /* Ready: the tint, the other wording and the arrow turned over. */
      .ptr-demo [data-part='indicator'][data-state='ready'] .ptr-text {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .ptr-demo [data-part='indicator'][data-state='ready'] .ptr-text empty-tortilla-icon {
        transform: rotate(180deg);
      }
      .ptr-demo [data-part='indicator'][data-state='ready'] .ptr-pull {
        display: none;
      }
      .ptr-demo [data-part='indicator'][data-state='ready'] .ptr-release {
        display: inline;
      }
      .ptr-demo [data-part='indicator'][data-state='refreshing'] .ptr-text {
        display: none;
      }
      /* Motion, all of it, only for a reader who has not asked for less: the snap back and
         the settle onto the spinner ease (a live pull tracks the finger), the ring turns and
         the arrow flips. */
      @media (prefers-reduced-motion: no-preference) {
        .ptr-demo [data-part='indicator'][data-state='idle'],
        .ptr-demo [data-part='content'][data-state='idle'],
        .ptr-demo [data-part='indicator'][data-state='refreshing'],
        .ptr-demo [data-part='content'][data-state='refreshing'] {
          transition: translate 300ms cubic-bezier(0.4, 0, 0.2, 1);
        }
        .ptr-demo [data-empty-tortilla-component-name='spinner'] {
          animation: ptr-spin 1s linear infinite;
        }
        .ptr-demo .ptr-text empty-tortilla-icon {
          transition: transform 200ms cubic-bezier(0.4, 0, 0.2, 1);
        }
      }
      .ptr-demo [data-part='refresh-button'] {
        position: absolute;
        top: 12px;
        inset-inline-end: 12px;
        z-index: 20;
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        height: 32px;
        margin: 0;
        padding: 0 10px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .ptr-demo [data-part='refresh-button']:hover {
        background: var(--demo-muted);
      }
      .ptr-demo [data-part='refresh-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .ptr-demo [data-part='refresh-button'][aria-busy='true'] {
        opacity: 0.6;
      }
      .ptr-demo [data-part='refresh-button']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .ptr-demo [data-rows] {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .ptr-demo li {
        display: flex;
        flex-direction: column;
        padding: 12px 16px;
        border-bottom: 1px solid var(--demo-line);
        font-size: 14px;
        line-height: 20px;
      }
      /* The first row keeps clear of the Refresh button that sits over its end. */
      .ptr-demo li:first-child {
        padding-inline-end: 96px;
      }
      .ptr-demo [data-who] {
        font-weight: 600;
      }
      .ptr-demo [data-what] {
        color: var(--demo-fg-muted);
      }
    </style>
    ${render(
      args,
      html`
        <empty-tortilla-spinner
          slot="indicator"
          loading-label="Refreshing"
        ></empty-tortilla-spinner>
        <span slot="indicator" class="ptr-text">
          <empty-tortilla-icon icon="lucide:arrow-down" size="14"></empty-tortilla-icon>
          <span class="ptr-pull">${args.pullLabel ?? 'Pull to refresh'}</span>
          <span class="ptr-release">${args.releaseLabel ?? 'Release to refresh'}</span>
        </span>
        ${rows()}
      `,
    )}
  `,
  play: inTestRunner(async (ctx) => {
    await play(ctx);
    expect(getComputedStyle(ctx.canvasElement.querySelector('[data-part="content"]')!).height).toBe(
      '320px',
    );
  }),
};

// ── Styled: Tailwind / CSS pair — refresh from the app bar (the page owns the button) ─────

/** The app bar's refresh: the page sets `refreshing` itself, then fetches. */
const refreshFromAppBar = (e: Event) => {
  const host = (e.currentTarget as HTMLElement)
    .closest('[data-inbox]')!
    .querySelector<HTMLElement & { refreshing: boolean }>('empty-tortilla-pull-to-refresh')!;
  if (host.refreshing || host.hasAttribute('disabled')) return;
  host.refreshing = true;
  fetchInto(host);
};

const inbox = (
  args: Record<string, any>,
  cls: Partial<
    Record<'frame' | 'bar' | 'title' | 'button' | 'icon' | 'row' | 'who' | 'what', string>
  >,
) => html`
  <div class=${cls.frame ?? ''} data-inbox>
    <div class=${cls.bar ?? ''} data-bar>
      <h3 class=${cls.title ?? ''}>Inbox</h3>
      <button
        type="button"
        class=${cls.button ?? ''}
        aria-label="Refresh inbox"
        ?disabled=${Boolean(args.disabled)}
        @click=${refreshFromAppBar}
      >
        <empty-tortilla-icon
          icon="lucide:refresh-cw"
          size="20"
          class=${cls.icon ?? ''}
        ></empty-tortilla-icon>
      </button>
    </div>
    ${render(args, rows({ row: cls.row, who: cls.who, what: cls.what }))}
  </div>
`;

const inboxPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const root = canvasElement.querySelector<HTMLElement>(
    '[data-empty-tortilla-component-name="pull-to-refresh"]',
  )!;
  // No built-in button: the app bar's is the keyboard route.
  expect(canvasElement.querySelector('[data-part="refresh-button"]')).toBeNull();
  await userEvent.click(canvas.getByRole('button', { name: 'Refresh inbox' }));
  await waitFor(() => expect(root).toHaveAttribute('data-state', 'refreshing'));
  expect(canvasElement.querySelector('[data-part="indicator"]')).toHaveTextContent('Refreshing');
  await waitFor(() => expect(canvas.getByText('Fresh item #1 just landed.')).toBeInTheDocument(), {
    timeout: 3000,
  });
  await waitFor(() => expect(root).toHaveAttribute('data-state', 'idle'));
};

/**
 * A phone inbox with `refreshButton` off: the component draws no Refresh button of its own.
 * The keyboard route is the app bar's refresh icon, which sets `refreshing` and runs the same
 * fetch the pull does — so the gesture is never the only way. The indicator shows the
 * component's own wording (pull, release, refreshing) in a pill that slides down over the list
 * with the pull and parks under the app bar while refreshing. "Ready" is the accent tint and
 * the other word, never the colour alone.
 */
export const TailwindNoButton: Story = {
  name: 'Tailwind — Refresh from the app bar',
  parameters: { tailwind: true },
  args: {
    refreshButton: false,
    outerClass: 'relative overflow-hidden',
    // The pill: hidden above the list at rest, following the pull, parked while refreshing.
    indicatorClass:
      'pointer-events-none absolute inset-x-0 top-0 z-10 mx-auto flex w-fit items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-fg shadow-md [translate:0_calc(min(var(--empty-tortilla-pull-distance),5rem)-100%)] data-[state=idle]:invisible data-[state=disabled]:invisible data-[state=ready]:border-accent data-[state=ready]:bg-accent-soft data-[state=ready]:text-accent-fg data-[state=refreshing]:[translate:0_0.75rem] motion-safe:data-[state=idle]:transition-[translate] motion-safe:data-[state=idle]:duration-300 motion-safe:data-[state=refreshing]:transition-[translate] motion-safe:data-[state=refreshing]:duration-300 before:hidden before:size-3.5 before:rounded-full before:border-2 before:border-current before:border-t-transparent before:content-[""] data-[state=refreshing]:before:block motion-safe:before:animate-spin',
    contentClass:
      'h-[22rem] max-h-[60vh] select-none overflow-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
  },
  render: (args) =>
    inbox(args, {
      frame:
        'group w-full max-w-[360px] overflow-hidden rounded-xl border border-line bg-surface font-sans shadow-md',
      bar: 'flex items-center justify-between gap-2 border-b border-line py-1 ps-4 pe-1',
      title: 'm-0 text-base font-semibold text-fg',
      button:
        'grid size-10 place-items-center rounded-full text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
      icon: 'block group-has-[[refreshing]]:motion-safe:animate-spin',
      row: 'flex flex-col gap-0.5 border-b border-line px-4 py-3 text-sm',
      who: 'font-semibold',
      what: 'text-fg-muted',
    }),
  play: inTestRunner(inboxPlay),
};

/**
 * A phone inbox with `refreshButton` off: the component draws no Refresh button of its own.
 * The keyboard route is the app bar's refresh icon, which sets `refreshing` and runs the same
 * fetch the pull does — so the gesture is never the only way. The indicator shows the
 * component's own wording (pull, release, refreshing) in a pill that slides down over the list
 * with the pull and parks under the app bar while refreshing. "Ready" is the accent tint and
 * the other word, never the colour alone.
 */
export const CSSNoButton: Story = {
  name: 'CSS — Refresh from the app bar',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { refreshButton: false, outerClass: 'ptr-inbox' },
  render: (args) => html`
    <style>
      .ptr-inbox-demo {
        box-sizing: border-box;
        width: 100%;
        max-width: 360px;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .ptr-inbox-demo [data-bar] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding-block: 4px;
        padding-inline: 16px 4px;
        border-bottom: 1px solid var(--demo-line);
      }
      .ptr-inbox-demo h3 {
        margin: 0;
        font-size: 16px;
        font-weight: 600;
        line-height: 1.5;
        color: var(--demo-fg);
      }
      .ptr-inbox-demo [data-bar] button {
        display: grid;
        place-items: center;
        box-sizing: border-box;
        width: 40px;
        height: 40px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 9999px;
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        cursor: pointer;
      }
      .ptr-inbox-demo [data-bar] button:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .ptr-inbox-demo [data-bar] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .ptr-inbox-demo [data-bar] button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* A flex box, so the icon's svg is a block in it and no line box adds space under it. */
      .ptr-inbox-demo [data-bar] empty-tortilla-icon {
        display: flex;
      }
      .ptr-inbox {
        position: relative;
        overflow: hidden;
      }
      /* The pill: hidden above the list at rest, following the pull, parked while
         refreshing. */
      .ptr-inbox [data-part='indicator'] {
        position: absolute;
        top: 0;
        inset-inline: 0;
        z-index: 10;
        display: flex;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        width: fit-content;
        margin-inline: auto;
        padding: 6px 12px;
        border: 1px solid var(--demo-line);
        border-radius: 9999px;
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
        color: var(--demo-fg);
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
        pointer-events: none;
        translate: 0 calc(min(var(--empty-tortilla-pull-distance), 5rem) - 100%);
      }
      .ptr-inbox [data-part='indicator'][data-state='idle'],
      .ptr-inbox [data-part='indicator'][data-state='disabled'] {
        visibility: hidden;
      }
      .ptr-inbox [data-part='indicator'][data-state='ready'] {
        border-color: var(--demo-accent);
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .ptr-inbox [data-part='indicator'][data-state='refreshing'] {
        translate: 0 12px;
      }
      /* The ring beside the word while refreshing. */
      .ptr-inbox [data-part='indicator'][data-state='refreshing']::before {
        content: '';
        display: block;
        box-sizing: border-box;
        width: 14px;
        height: 14px;
        border: 2px solid currentColor;
        border-top-color: transparent;
        border-radius: 9999px;
      }
      .ptr-inbox [data-part='content'] {
        height: 22rem;
        max-height: 60vh;
        overflow: auto;
        user-select: none;
      }
      /* A Tab stop inside a clipping card: the outline is drawn inwards. */
      .ptr-inbox [data-part='content']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .ptr-inbox [data-rows] {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .ptr-inbox li {
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding: 12px 16px;
        border-bottom: 1px solid var(--demo-line);
        font-size: 14px;
        line-height: 20px;
      }
      .ptr-inbox [data-who] {
        font-weight: 600;
      }
      .ptr-inbox [data-what] {
        color: var(--demo-fg-muted);
      }
      @media (prefers-reduced-motion: no-preference) {
        .ptr-inbox [data-part='indicator'][data-state='idle'],
        .ptr-inbox [data-part='indicator'][data-state='refreshing'] {
          transition: translate 300ms cubic-bezier(0.4, 0, 0.2, 1);
        }
        .ptr-inbox [data-part='indicator'][data-state='refreshing']::before,
        .ptr-inbox-demo:has(empty-tortilla-pull-to-refresh[refreshing])
          [data-bar]
          empty-tortilla-icon {
          animation: ptr-inbox-spin 1s linear infinite;
        }
      }
      @keyframes ptr-inbox-spin {
        to {
          transform: rotate(360deg);
        }
      }
    </style>
    ${inbox(args, { frame: 'ptr-inbox-demo' })}
  `,
  play: inTestRunner(inboxPlay),
};
