import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, fn, waitFor } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Layout/Masonry',
  component: 'empty-tortilla-masonry',
  tags: ['autodocs'],
  args: {
    minColumnWidth: 180,
    gap: 16,
    rowUnit: 8,
    dense: true,
    placement: 'shortest',
    onEmptyTortillaMasonryChange: fn(),
  },
  argTypes: {
    columns: { control: { type: 'number', min: 1, max: 6 } },
    minColumnWidth: { control: { type: 'number', min: 80, step: 10 } },
    gap: { control: { type: 'number', min: 0, step: 2 } },
    rowUnit: { control: { type: 'number', min: 1, step: 1 } },
    dense: { control: 'boolean' },
    placement: { control: 'inline-radio', options: ['shortest', 'round-robin'] },
    outerClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Cards of deliberately different heights: what a masonry is for. */
const CARDS = [
  ['Release notes', 3],
  ['Photo', 6],
  ['Quote', 2],
  ['Checklist', 5],
  ['Chart', 4],
  ['Note', 1],
  ['Long read', 7],
  ['Badge', 2],
  ['Map', 4],
] as const;

const cards = (cls: (i: number) => string) =>
  CARDS.map(
    ([title, lines], i) => html`
      <article class=${cls(i) || nothing}>
        <h3>${title}</h3>
        ${Array.from({ length: lines }, (_, k) => html`<p>Line ${k + 1} of ${lines}.</p>`)}
      </article>
    `,
  );

/**
 * The strict-order cards: the same, with the third spanning two columns (its own inline
 * `grid-column`, which the masonry keeps) while there are two columns or more. `numbered`
 * writes each card's place in the DOM order into its heading.
 */
const wideCards = (args: Record<string, any>, cls: (i: number) => string, numbered = false) =>
  CARDS.map(
    ([title, lines], i) => html`
      <article
        class=${cls(i) || nothing}
        style=${i === 2 && args.columns >= 2 ? 'grid-column: span 2' : nothing}
      >
        <h3>${numbered ? `${i + 1}. ${title}` : title}</h3>
        ${Array.from({ length: lines }, (_, k) => html`<p>Line ${k + 1} of ${lines}.</p>`)}
      </article>
    `,
  );

/** Every prop bound through args so any story's Controls panel works. */
const renderMasonry = (args: Record<string, any>, items = cards(() => '')) => html`
  <empty-tortilla-masonry
    .columns=${args.columns}
    .minColumnWidth=${args.minColumnWidth ?? 180}
    .gap=${args.gap ?? 16}
    .rowUnit=${args.rowUnit ?? 8}
    .dense=${args.dense ?? true}
    .placement=${args.placement ?? 'shortest'}
    .outerClass=${args.outerClass}
    @emptyTortillaMasonryChange=${args.onEmptyTortillaMasonryChange}
  >
    ${items}
  </empty-tortilla-masonry>
`;

const play = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const items = canvasElement.querySelectorAll<HTMLElement>('article');
  expect(items).toHaveLength(9);
  // Every item gets a span from its height; taller items span more rows.
  await waitFor(() => expect(items[6].getAttribute('data-masonry-span')).toBeTruthy());
  const spanOf = (i: number) => Number(items[i].getAttribute('data-masonry-span'));
  expect(spanOf(6)).toBeGreaterThan(spanOf(5));
  expect(
    Array.from(items).map((a) => a.querySelector('h3')!.textContent!.replace(/^\d+\. /, '')),
  ).toEqual(CARDS.map(([t]) => t));
};

/**
 * Strict order: every card starts on the row of the card before it or lower, and to its right
 * on the same row, so the wide third card is never passed by a later one.
 */
const strictPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  await play({ canvasElement });
  const items = Array.from(canvasElement.querySelectorAll<HTMLElement>('article'));
  await waitFor(() =>
    expect(items[2].getBoundingClientRect().width).toBeGreaterThan(
      items[0].getBoundingClientRect().width * 1.5,
    ),
  );
  const boxes = items.map((el) => el.getBoundingClientRect());
  boxes.slice(1).forEach((box, i) => {
    const before = boxes[i];
    expect(
      box.top > before.top + 0.5 ||
        (Math.abs(box.top - before.top) <= 0.5 && box.left > before.left),
    ).toBe(true);
  });
};

/**
 * Bare by design: nine articles of different lengths, headings and paragraphs in the
 * browser's own look, placed in columns by the masonry alone. With no border or fill the
 * cards show only as blocks of text; the styled pairs draw them.
 */
export const Default: Story = {
  render: (args) => renderMasonry(args),
  play: inTestRunner(play),
};

/**
 * Three fixed columns, `dense` off, each card numbered in DOM order. Card 3 spans two columns
 * (its own `grid-column: span 2`), so it waits until two columns are free, and the top of the
 * third column stays empty: no later card is placed before it. Turn `dense` on and cards 4 and
 * 5 fill that hole, above card 3. Strict order is not row by row: one-column cards leave no
 * hole, so for them `dense` changes nothing, and either way each one drops into the column
 * that frees up first, so a later card can sit to the left of an earlier one that starts a
 * little higher. For 1, 2, 3 across and then 4 under 1, use `placement: 'round-robin'` (the
 * round-robin pair below).
 */
export const FixedColumns: Story = {
  name: 'Three columns, strict order',
  args: { columns: 3, dense: false },
  render: (args) =>
    renderMasonry(
      args,
      wideCards(args, () => '', true),
    ),
  play: inTestRunner(strictPlay),
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { outerClass: 'w-full max-w-3xl' },
  render: (args) =>
    renderMasonry(
      args,
      cards(
        (i) =>
          `rounded-lg border border-line bg-surface p-4 shadow-sm [&_h3]:mb-2 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-fg [&_p]:text-sm [&_p]:leading-5 [&_p]:text-fg-muted ${
            i % 3 === 0 ? 'bg-gradient-to-br from-accent-soft to-surface' : ''
          }`,
      ),
    ),
  play: inTestRunner(play),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { outerClass: 'wall' },
  render: (args) => html`
    <style>
      .masonry-css .wall {
        width: 100%;
        max-width: 768px;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .masonry-css article {
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .masonry-css article:nth-child(3n + 1) {
        background: linear-gradient(to bottom right, var(--demo-accent-soft), var(--demo-surface));
      }
      .masonry-css h3 {
        margin: 0 0 8px;
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .masonry-css p {
        margin: 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
    </style>
    <div class="masonry-css">${renderMasonry(args)}</div>
  `,
  play: inTestRunner(play),
};

// ── Styled: fixed columns, strict order (Tailwind / CSS pair) ──────────────

/** A card with its place in the DOM order in a badge: a counter, so the order reads at once. */
const TW_NUMBERED_CARD =
  'rounded-lg border border-line bg-surface p-3 shadow-sm [counter-increment:card] before:mb-2 before:flex before:size-6 before:items-center before:justify-center before:rounded-full before:bg-accent-soft before:text-xs before:font-semibold before:text-accent-fg before:content-[counter(card)] [&_h3]:mb-1 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-fg [&_h3]:[overflow-wrap:anywhere] [&_p]:text-sm [&_p]:leading-5 [&_p]:text-fg-muted';

/**
 * `columns` fixes the track count and `dense: false` keeps strict order: the badge on each
 * card is its place in the DOM order, and no card is ever placed before an earlier one. Card 3
 * spans two columns, so it waits until two are free and the top of the third column stays
 * empty; turn `dense` on and cards 4 and 5 jump into that hole, above card 3. Strict order is
 * not row by row: one-column cards each drop into the column that frees up first (the same
 * with `dense` on or off), so 4 can sit on the right under a short 3 and 5 on the left, a
 * little lower. For 1, 2, 3 across and then 4 under 1, use the round-robin pair below.
 */
export const TailwindFixedColumns: Story = {
  name: 'Tailwind — Fixed columns, strict order',
  parameters: { tailwind: true },
  args: { columns: 3, dense: false, outerClass: 'w-full max-w-3xl [counter-reset:card]' },
  render: (args) =>
    renderMasonry(
      args,
      wideCards(args, () => TW_NUMBERED_CARD),
    ),
  play: inTestRunner(strictPlay),
};

/**
 * `columns` fixes the track count and `dense: false` keeps strict order: the badge on each
 * card is its place in the DOM order, and no card is ever placed before an earlier one. Card 3
 * spans two columns, so it waits until two are free and the top of the third column stays
 * empty; turn `dense` on and cards 4 and 5 jump into that hole, above card 3. Strict order is
 * not row by row: one-column cards each drop into the column that frees up first (the same
 * with `dense` on or off), so 4 can sit on the right under a short 3 and 5 on the left, a
 * little lower. For 1, 2, 3 across and then 4 under 1, use the round-robin pair below.
 */
export const CSSFixedColumns: Story = {
  name: 'CSS — Fixed columns, strict order',
  parameters: { tailwind: false },
  args: { columns: 3, dense: false, outerClass: 'board' },
  render: (args) =>
    numberedBoard(
      args,
      wideCards(args, () => ''),
    ),
  play: inTestRunner(strictPlay),
};

// ── Styled: round-robin placement (Tailwind / CSS pair) ──────────────────────

const dealtOrder = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  await play({ canvasElement });
  const items = canvasElement.querySelectorAll<HTMLElement>('article');
  await waitFor(() => expect(items[0].getAttribute('data-masonry-column')).toBe('1'));
  expect(Array.from(items).map((a) => a.getAttribute('data-masonry-column'))).toEqual(
    CARDS.map((_, i) => String((i % 3) + 1)),
  );
};

/**
 * `placement: 'round-robin'` deals the cards to the columns in turn: 1, 2, 3 across, then 4
 * under 1, 5 under 2… Every row starts on the left, so the ragged end is always on the right —
 * never a hole at the bottom left because a right-hand column happened to be shorter.
 */
export const TailwindRoundRobin: Story = {
  name: 'Tailwind — Round-robin placement',
  parameters: { tailwind: true },
  args: {
    columns: 3,
    dense: true,
    placement: 'round-robin',
    outerClass: 'w-full max-w-3xl [counter-reset:card]',
  },
  render: (args) =>
    renderMasonry(
      args,
      cards(() => TW_NUMBERED_CARD),
    ),
  play: inTestRunner(dealtOrder),
};

/**
 * `placement: 'round-robin'` deals the cards to the columns in turn: 1, 2, 3 across, then 4
 * under 1, 5 under 2… Every row starts on the left, so the ragged end is always on the right —
 * never a hole at the bottom left because a right-hand column happened to be shorter.
 */
export const CSSRoundRobin: Story = {
  name: 'CSS — Round-robin placement',
  parameters: { tailwind: false },
  args: { columns: 3, placement: 'round-robin', outerClass: 'board' },
  render: (args) => numberedBoard(args),
  play: inTestRunner(dealtOrder),
};

/** Numbered cards on a fixed board: the counter makes the visual order readable. */
function numberedBoard(args: Record<string, any>, items = cards(() => '')) {
  return html`
    <style>
      .masonry-board .board {
        width: 100%;
        max-width: 768px;
        counter-reset: card;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .masonry-board article {
        box-sizing: border-box;
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        counter-increment: card;
      }
      .masonry-board article::before {
        content: counter(card);
        display: flex;
        align-items: center;
        justify-content: center;
        inline-size: 24px;
        block-size: 24px;
        margin-block-end: 8px;
        border-radius: 9999px;
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
      }
      .masonry-board h3 {
        margin: 0 0 4px;
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
        color: var(--demo-fg);
        overflow-wrap: anywhere;
      }
      .masonry-board p {
        margin: 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
    </style>
    <div class="masonry-board">${renderMasonry(args, items)}</div>
  `;
}
