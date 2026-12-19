import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing, svg } from 'lit';
import { expect, userEvent, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';
import { formatNumber } from '../../../utils/number-format';

const meta: Meta = {
  title: 'Display/Figure',
  component: 'empty-tortilla-figure',
  tags: ['autodocs'],
  args: {
    loadingLive: 'polite',
    emptyLive: 'off',
    contentRole: 'img',
    empty: false,
    emptyHeading: 'No data',
    loading: false,
    loadingLabel: 'Loading',
    tableVisible: false,
  },
  argTypes: {
    loadingLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    emptyLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    heading: { control: 'text' },
    description: { control: 'text' },
    caption: { control: 'text' },
    ariaLabel: { control: 'text' },
    ratio: { control: 'text' },
    loading: { control: 'boolean' },
    empty: { control: 'boolean' },
    emptyHeading: { control: 'text' },
    emptyDescription: { control: 'text' },
    loadingLabel: { control: 'text' },
    tableData: { control: 'object' },
    tableColumns: { control: 'object' },
    tableVisible: { control: 'boolean' },
    tableCaption: { control: 'text' },
    contentRole: { control: 'text' },
    outerClass: { control: 'text' },
    headerClass: { control: 'text' },
    titleClass: { control: 'text' },
    descriptionClass: { control: 'text' },
    contentClass: { control: 'text' },
    legendClass: { control: 'text' },
    captionClass: { control: 'text' },
    tableClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

const ROWS = [
  { month: 'Jan', revenue: 42 },
  { month: 'Feb', revenue: 51 },
  { month: 'Mar', revenue: 63 },
  { month: 'Apr', revenue: 58 },
  { month: 'May', revenue: 71 },
  { month: 'Jun', revenue: 84 },
];

const COLUMNS = [
  { key: 'month', label: 'Month' },
  { key: 'revenue', label: 'Revenue ($k)' },
];

/**
 * Stand-in for a real renderer's output. `aria-hidden` because the plot container already
 * carries the accessible name and the generated table carries the numbers — letting a screen
 * reader also crawl these bars would be the exact noise this component exists to prevent.
 *
 * The bars use lit's `svg` tagged template, not `html`. This is not stylistic: `html` parses
 * its fragment as HTML, so a nested `<rect>` is created in the XHTML namespace and, although
 * it lands in the DOM and passes every query you would think to write, it draws nothing. The
 * first version of this story shipped six invisible rects for exactly that reason, caught
 * only by looking at a screenshot — hence the bounding-box assertion in the stories below.
 *
 * The bars are drawn in `currentColor`. `bars` gives the `<svg>` the demo theme's accent as
 * its text colour, so the one series follows the light and the dark theme; the Default draws
 * them through `drawBars` with no style, in the page's text colour.
 */
const drawBars = (rows = ROWS, svgStyle?: string) => {
  const max = Math.max(...rows.map((r) => r.revenue));
  const gap = 8;
  const width = (320 - gap * (rows.length - 1)) / rows.length;
  return html`
    <svg
      viewBox="0 0 320 160"
      width="100%"
      height="100%"
      aria-hidden="true"
      style=${svgStyle || nothing}
    >
      ${rows.map((row, i) => {
        const h = (row.revenue / max) * 140;
        return svg`<rect
          x=${i * (width + gap)}
          y=${160 - h}
          width=${width}
          height=${h}
          rx="3"
          fill="currentColor"
        ></rect>`;
      })}
    </svg>
  `;
};

/** The bars in the accent colour: every story but the Default. */
const bars = (rows = ROWS) => drawBars(rows, 'display:block;color:var(--demo-accent)');

/** Proves the graphic actually drew — see the namespace note on `bars`. */
const expectBarsDrawn = (canvasElement: HTMLElement) => {
  const rects = canvasElement.querySelectorAll('svg rect');
  expect(rects).toHaveLength(ROWS.length);
  for (const rect of Array.from(rects)) {
    expect(rect.namespaceURI).toBe('http://www.w3.org/2000/svg');
    expect(rect.getBoundingClientRect().height).toBeGreaterThan(0);
  }
};

/** Every top-level prop bound through args so any story's Controls panel works. */
const renderFigure = (args: Record<string, any>, graphic: unknown) => html`
  <empty-tortilla-figure
    .loadingLive=${args.loadingLive ?? 'polite'}
    .emptyLive=${args.emptyLive ?? 'off'}
    .heading=${args.heading}
    .description=${args.description}
    .caption=${args.caption}
    .ariaLabel=${args.ariaLabel}
    .ratio=${args.ratio}
    ?loading=${Boolean(args.loading)}
    ?empty=${Boolean(args.empty)}
    .emptyHeading=${args.emptyHeading ?? 'No data'}
    .emptyDescription=${args.emptyDescription}
    .loadingLabel=${args.loadingLabel ?? 'Loading'}
    .tableData=${args.tableData}
    .tableColumns=${args.tableColumns}
    ?table-visible=${Boolean(args.tableVisible)}
    .tableCaption=${args.tableCaption}
    .contentRole=${args.contentRole ?? 'img'}
    .outerClass=${args.outerClass}
    .headerClass=${args.headerClass}
    .titleClass=${args.titleClass}
    .descriptionClass=${args.descriptionClass}
    .contentClass=${args.contentClass}
    .legendClass=${args.legendClass}
    .captionClass=${args.captionClass}
    .tableClass=${args.tableClass}
  >
    ${graphic}
  </empty-tortilla-figure>
`;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: the heading, description and bars in the page's own text colour, with no
 * frame and no styles. The data table is there for screen readers but hidden, as it ships.
 */
export const Default: Story = {
  args: {
    heading: 'Revenue by month',
    description: 'Monthly recurring revenue for the first half of 2026, in thousands of dollars.',
    ratio: '16 / 9',
    tableData: ROWS,
    tableColumns: COLUMNS,
  },
  render: (args) => renderFigure(args, drawBars()),
  play: inTestRunner(async ({ canvasElement }) => {
    const plot = canvasElement.querySelector('[data-part="content"]')!;
    expect(plot).toHaveAttribute('role', 'img');
    // Named by the visible title (aria-labelledby).
    expect(plot).toHaveAccessibleName('Revenue by month');
    // The table exists for screen readers even though nothing about it is visible.
    expect(canvasElement.querySelector('[data-part="table"] table')).not.toBeNull();
    expectBarsDrawn(canvasElement);
  }),
};

// ── The data table, made visible ───────────────────────────────────────────

// The same generated table the previous story hides. A "view as table" toggle is a common and
// welcome affordance, and it costs nothing here — the markup is already being produced.
export const DataTableVisible: Story = {
  name: 'Data table visible',
  args: {
    heading: 'Revenue by month',
    ratio: '16 / 9',
    tableData: ROWS,
    tableColumns: COLUMNS,
    tableVisible: true,
    tableCaption: 'Monthly revenue, in thousands of dollars',
  },
  render: (args) => html`
    <style>
      /* The component ships no table styling — it is headless, and this story exists to show
         the generated markup, which is illegible with the UA defaults (adjacent headers run
         together as "MonthRevenue ($k)"). This is the minimum that makes the demo readable. */
      .css-figure-table-demo {
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        width: min(380px, 100%);
      }
      .css-figure-table-demo [data-part='table'] {
        margin-top: 14px;
      }
      .css-figure-table-demo table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      .css-figure-table-demo caption {
        margin-bottom: 6px;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--demo-fg-subtle);
        text-align: start;
      }
      .css-figure-table-demo th,
      .css-figure-table-demo td {
        padding: 6px 8px;
        text-align: start;
        border-bottom: 1px solid var(--demo-line);
      }
      .css-figure-table-demo thead th {
        font-weight: 600;
        color: var(--demo-fg-muted);
      }
      .css-figure-table-demo tbody th {
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-figure-table-demo tbody td {
        color: var(--demo-fg-muted);
        font-variant-numeric: tabular-nums;
      }
    </style>
    <div class="css-figure-table-demo">${renderFigure(args, bars())}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Monthly revenue, in thousands of dollars')).toBeVisible();
    expect(canvasElement.querySelectorAll('tbody tr')).toHaveLength(6);
    expectBarsDrawn(canvasElement);
  }),
};

// ── Loading ────────────────────────────────────────────────────────────────

export const Loading: Story = {
  args: {
    heading: 'Revenue by month',
    ratio: '16 / 9',
    loading: true,
    loadingLabel: 'Loading revenue',
  },
  // The graphic sits in a plain wrapper: while loading, the default slot is not rendered and
  // the component parks its content with the hidden attribute — which the bars' own inline
  // display:block would override, leaving the chart showing above the figure.
  render: (args) => renderFigure(args, html`<div>${bars()}</div>`),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="content"]')).not.toHaveAttribute('aria-busy');
    expect(canvasElement.querySelector('empty-tortilla-spinner')).not.toBeNull();
  }),
};

// ── Empty ──────────────────────────────────────────────────────────────────

export const Empty: Story = {
  args: {
    heading: 'Revenue by month',
    ratio: '16 / 9',
    empty: true,
    emptyHeading: 'No data for this range',
    emptyDescription: 'Try widening the date range.',
  },
  // Wrapped for the same reason as Loading above.
  render: (args) => renderFigure(args, html`<div>${bars()}</div>`),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('No data for this range')).toBeInTheDocument();
  }),
};

// ── Legend ─────────────────────────────────────────────────────────────────

export const WithLegend: Story = {
  name: 'With a legend',
  args: { heading: 'Revenue by month', ratio: '16 / 9' },
  render: (args) => html`
    ${renderFigure(
      args,
      html`
        ${bars()}
        <div slot="legend" style="display:flex;gap:6px;align-items:center;font-size:12px">
          <span
            style="width:10px;height:10px;border-radius:2px;background:var(--demo-accent);display:inline-block"
          ></span>
          Revenue
        </div>
      `,
    )}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="legend"]')).not.toBeNull();
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

// A chart card as it would actually ship: the frame, its type scale, and the plot's own
// surface. Nothing here touches the bars — those come from whatever renderer draws into the
// default slot, which is the whole point of the component.
export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    heading: 'Revenue by month',
    description: 'First half of 2026, in thousands of dollars.',
    caption: 'Source: finance · updated hourly',
    ratio: '16 / 9',
    tableData: ROWS,
    tableColumns: COLUMNS,
    outerClass: 'w-full max-w-[380px] rounded-lg border border-line bg-surface p-5 shadow-sm',
    headerClass: 'mb-4',
    titleClass: 'text-[15px] font-semibold tracking-tight text-fg',
    descriptionClass: 'mt-0.5 text-[13px] leading-snug text-fg-muted',
    contentClass: 'rounded-md border border-line bg-subtle p-3',
    captionClass: 'mt-3 text-[11px] uppercase tracking-wide text-fg-subtle',
  },
  render: (args) => renderFigure(args, bars()),
  play: inTestRunner(async ({ canvasElement }) => {
    // Queried by part, not by text: `<slot name="title">{heading}</slot>` leaves a hidden
    // slot-fb copy of the fallback in the DOM, and the generated table's <caption>
    // defaults to the same heading — so getByText legitimately finds three "Revenue by month"s
    // and throws. The part is unambiguous.
    expect(canvasElement.querySelector('[data-part="title"]')).toHaveTextContent(
      'Revenue by month',
    );
    expectBarsDrawn(canvasElement);
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

// The same card in plain CSS.
export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: {
    heading: 'Revenue by month',
    description: 'First half of 2026, in thousands of dollars.',
    caption: 'Source: finance · updated hourly',
    ratio: '16 / 9',
    tableData: ROWS,
    tableColumns: COLUMNS,
  },
  render: (args) => html`
    <style>
      /* The card is matched by the figure's own component name, never by a selector loose
         enough to reach the roots nested inside it: the figure composes
         empty-tortilla-aspect-ratio (and, in its empty state, empty-tortilla-empty-state),
         and handing the inner plot box this card's padding and border pushes it wider than
         the card containing it. That exact mistake shipped once in this component's own e2e
         demo styling. */
      .css-figure-demo [data-empty-tortilla-component-name='figure'] {
        box-sizing: border-box;
        width: min(380px, 100%);
        padding: 20px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .css-figure-demo [data-part='header'] {
        margin-bottom: 16px;
      }
      .css-figure-demo [data-part='title'] {
        font-size: 15px;
        font-weight: 600;
        line-height: 1.5;
        letter-spacing: -0.025em;
        color: var(--demo-fg);
      }
      .css-figure-demo [data-part='description'] {
        margin-top: 2px;
        font-size: 13px;
        line-height: 1.375;
        color: var(--demo-fg-muted);
      }
      .css-figure-demo [data-part='content'] {
        box-sizing: border-box;
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius);
        background: var(--demo-subtle);
      }
      .css-figure-demo [data-part='caption'] {
        margin-top: 12px;
        font-size: 11px;
        line-height: 1.5;
        text-transform: uppercase;
        letter-spacing: 0.025em;
        color: var(--demo-fg-subtle);
      }
    </style>
    <div class="css-figure-demo">${renderFigure(args, bars())}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    // By part, not by text — see the Tailwind story's note on the slot-fb duplicate.
    expect(canvasElement.querySelector('[data-part="title"]')).toHaveTextContent(
      'Revenue by month',
    );
    // Guards the collision the comment above describes: the plot must stay inside the card.
    const card = canvasElement.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="figure"]',
    )!;
    const plot = canvasElement.querySelector<HTMLElement>('[data-part="content"]')!;
    expect(plot.getBoundingClientRect().right).toBeLessThanOrEqual(
      card.getBoundingClientRect().right + 1,
    );
    expectBarsDrawn(canvasElement);
  }),
};

// ── Video thumbnail (Sanofi) ───────────────────────────────────────────────
//
// A poster with a play button over it and the running time in the corner — a figure whose
// content is interactive, so `contentRole` is empty: `role="img"` would make the button
// presentational. The poster is a CSS gradient (no external image); the duration goes through
// Intl twice, as digits for the eye and as words for the button's name.
//
// The poster is a picture, so it is the same in both themes. The two controls laid over it are
// the theme's own surface, and the focus ring keeps the gap it has everywhere else by painting
// it in the page colour — on the poster's blues the ring alone would not reach 3:1.

const VIDEO = { title: 'Headless components in practice', seconds: 205 };

/** `3:25` in the locale's digits. */
const clockTime = (total: number, locale?: string) =>
  `${formatNumber(Math.floor(total / 60), locale)}:${formatNumber(total % 60, locale, {
    minimumIntegerDigits: 2,
  })}`;

/** "3 minutes, 25 seconds" in the locale's words. */
const spokenTime = (total: number, locale?: string) =>
  [
    formatNumber(Math.floor(total / 60), locale, {
      style: 'unit',
      unit: 'minute',
      unitDisplay: 'long',
    } as Intl.NumberFormatOptions),
    formatNumber(total % 60, locale, {
      style: 'unit',
      unit: 'second',
      unitDisplay: 'long',
    } as Intl.NumberFormatOptions),
  ].join(', ');

const playLabel = `Play video: ${VIDEO.title}, ${spokenTime(VIDEO.seconds)}`;
const pauseLabel = `Pause video: ${VIDEO.title}`;

/** Stand-in for starting a player: the button flips between play and pause. */
const togglePlay = (e: Event) => {
  const btn = e.currentTarget as HTMLButtonElement;
  const playing = btn.closest<HTMLElement>('[data-video]')!.toggleAttribute('data-playing');
  btn.setAttribute('aria-label', playing ? pauseLabel : playLabel);
};

/** Both glyphs render; `[data-playing]` on the poster decides which one shows. */
const playGlyph = html`<svg
    data-glyph="play"
    viewBox="0 0 24 24"
    width="28"
    height="28"
    aria-hidden="true"
  >
    <path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg
  ><svg data-glyph="pause" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" />
  </svg>`;

/** The play button carries the title and spoken duration, and the figure has no img role. */
const videoPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const content = canvasElement.querySelector('[data-part="content"]')!;
  expect(content).not.toHaveAttribute('role');
  const play = canvas.getByRole('button', { name: /^Play video: Headless components/ });
  expect(play.getAttribute('aria-label')).toMatch(/3 minutes, 25 seconds$/);
  expect(canvas.getByText('3:25')).toBeVisible();
  await userEvent.click(play);
  expect(play).toHaveAttribute('aria-label', pauseLabel);
};

// demo-theme-raw-start: the poster stands in for a photograph, the same picture in both themes
const POSTER_CLASS =
  'bg-[radial-gradient(circle_at_30%_30%,#38bdf8,transparent_60%),linear-gradient(135deg,#1e3a8a,#0f172a)]';
// demo-theme-raw-end

export const TailwindVideoThumbnail: Story = {
  name: 'Tailwind — Video thumbnail',
  parameters: { tailwind: true },
  args: {
    caption: 'Headless components in practice — a walk through composing a form.',
    contentRole: '',
    ratio: '16 / 9',
    outerClass: 'm-0 w-full max-w-md font-sans',
    contentClass: 'overflow-hidden rounded-lg',
    captionClass: 'mt-2 text-sm text-fg-muted',
  },
  render: (args) =>
    renderFigure(
      args,
      html`
        <div data-video class="group relative h-full w-full ${POSTER_CLASS}">
          <button
            type="button"
            aria-label=${playLabel}
            class="absolute inset-0 m-auto grid h-16 w-16 cursor-pointer place-items-center rounded-full bg-surface pl-1 text-fg shadow-lg hover:scale-105 hover:bg-muted focus-visible:shadow-[0_0_0_2px_var(--demo-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:transition-transform group-data-[playing]:pl-0 [&>[data-glyph=pause]]:hidden group-data-[playing]:[&>[data-glyph=pause]]:block group-data-[playing]:[&>[data-glyph=play]]:hidden"
            @click=${togglePlay}
          >
            ${playGlyph}
          </button>
          <span
            aria-hidden="true"
            class="absolute end-2 bottom-2 rounded-sm bg-surface px-1.5 py-0.5 text-xs font-medium text-fg tabular-nums"
            >${clockTime(VIDEO.seconds)}</span
          >
        </div>
      `,
    ),
  play: inTestRunner(videoPlay),
};

export const CSSVideoThumbnail: Story = {
  name: 'CSS — Video thumbnail',
  parameters: { tailwind: false },
  args: {
    caption: 'Headless components in practice — a walk through composing a form.',
    contentRole: '',
    ratio: '16 / 9',
    outerClass: 'vt-figure',
  },
  render: (args) => html`
    <style>
      .vt-demo .vt-figure {
        width: 100%;
        max-width: 28rem;
        margin: 0;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .vt-demo [data-part='content'] {
        overflow: hidden;
        border-radius: var(--demo-radius-lg);
      }
      .vt-demo [data-video] {
        position: relative;
        width: 100%;
        height: 100%;
        /* demo-theme-raw-start: the poster stands in for a photograph, the same picture in both themes */
        background:
          radial-gradient(circle at 30% 30%, #38bdf8, transparent 60%),
          linear-gradient(135deg, #1e3a8a, #0f172a);
        /* demo-theme-raw-end */
      }
      .vt-demo .vt-play {
        position: absolute;
        inset: 0;
        box-sizing: border-box;
        display: grid;
        place-items: center;
        width: 64px;
        height: 64px;
        margin: auto;
        padding: 0 0 0 4px;
        border: 0;
        border-radius: 50%;
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-lg);
        cursor: pointer;
      }
      .vt-demo .vt-play:hover {
        transform: scale(1.05);
        background: var(--demo-muted);
      }
      /* The gap between button and ring is painted in the page colour, as it is everywhere the
         ring sits on the page itself: on the poster's blues the ring alone would not reach 3:1. */
      .vt-demo .vt-play:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
        box-shadow: 0 0 0 2px var(--demo-bg);
      }
      .vt-demo [data-playing] .vt-play {
        padding-left: 0;
      }
      .vt-demo [data-glyph='pause'],
      .vt-demo [data-playing] [data-glyph='play'] {
        display: none;
      }
      .vt-demo [data-playing] [data-glyph='pause'] {
        display: block;
      }
      .vt-demo .vt-time {
        position: absolute;
        inset-inline-end: 8px;
        bottom: 8px;
        padding: 2px 6px;
        border-radius: var(--demo-radius-sm);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
      }
      .vt-demo figcaption {
        margin-top: 8px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      @media (prefers-reduced-motion: no-preference) {
        .vt-demo .vt-play {
          transition: transform 0.15s;
        }
      }
    </style>
    <div class="vt-demo">
      ${renderFigure(
        args,
        html`
          <div data-video>
            <button type="button" class="vt-play" aria-label=${playLabel} @click=${togglePlay}>
              ${playGlyph}
            </button>
            <span class="vt-time" aria-hidden="true">${clockTime(VIDEO.seconds)}</span>
          </div>
        `,
      )}
    </div>
  `,
  play: inTestRunner(videoPlay),
};

// ── Data table and legend ──────────────────────────────────────────────────
//
// The chart card again, with the two pieces a chart usually grows: a legend under the plot
// and the generated table shown rather than hidden (`tableVisible`) — the "view as table"
// layout. The table has no class props of its own (it is generated), so it is styled from its
// wrapper: descendant variants in Tailwind, descendant selectors in CSS. The values go through
// Intl before they reach the table, as every shown number does.

const TABLE_ROWS = ROWS.map((r) => ({ month: r.month, revenue: formatNumber(r.revenue) }));

const DATA_TABLE_ARGS = {
  heading: 'Revenue by month',
  description: 'First half of 2026, in thousands of dollars.',
  caption: 'Source: finance · updated hourly',
  ratio: '16 / 9',
  tableData: TABLE_ROWS,
  tableColumns: COLUMNS,
  tableVisible: true,
  tableCaption: 'Revenue by month, in thousands of dollars',
};

const dataTablePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const table = canvasElement.querySelector<HTMLElement>('[data-part="table"]')!;
  expect(table).toBeVisible();
  expect(table.querySelectorAll('tbody tr')).toHaveLength(ROWS.length);
  // The first cell of each row is its header, so a screen reader pairs month and value.
  expect(table.querySelector('tbody tr > th')).toHaveAttribute('scope', 'row');
  expect(canvasElement.querySelector('[data-part="legend"]')).toHaveTextContent('Revenue');
  expectBarsDrawn(canvasElement);
};

export const TailwindDataTable: Story = {
  name: 'Tailwind — Data table and legend',
  parameters: { tailwind: true },
  args: {
    ...DATA_TABLE_ARGS,
    outerClass: 'w-full max-w-[380px] rounded-lg border border-line bg-surface p-5 shadow-sm',
    headerClass: 'mb-4',
    titleClass: 'text-[15px] font-semibold tracking-tight text-fg',
    descriptionClass: 'mt-0.5 text-[13px] leading-snug text-fg-muted',
    contentClass: 'rounded-md border border-line bg-subtle p-3',
    legendClass: 'mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fg-muted',
    tableClass:
      'mt-4 [&_caption]:mb-2 [&_caption]:text-start [&_caption]:text-[11px] [&_caption]:font-medium [&_caption]:tracking-wide [&_caption]:text-fg-subtle [&_caption]:uppercase [&_table]:w-full [&_table]:border-collapse [&_table]:text-[13px] [&_table]:leading-5 [&_tbody_th]:font-medium [&_td]:px-2 [&_td]:py-1.5 [&_td]:text-end [&_td]:text-fg-muted [&_td]:tabular-nums [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-start [&_thead_th]:bg-subtle [&_thead_th]:font-semibold [&_thead_th]:text-fg-muted [&_thead_th:last-child]:text-end [&_tr]:border-b [&_tr]:border-line',
    captionClass: 'mt-3 text-[11px] tracking-wide text-fg-subtle uppercase',
  },
  render: (args) =>
    renderFigure(
      args,
      html`
        ${bars()}
        <span slot="legend" class="inline-flex items-center gap-1.5">
          <span aria-hidden="true" class="size-2.5 rounded-[2px] bg-accent"></span>
          Revenue
        </span>
      `,
    ),
  play: inTestRunner(dataTablePlay),
};

export const CSSDataTable: Story = {
  name: 'CSS — Data table and legend',
  parameters: { tailwind: false },
  args: DATA_TABLE_ARGS,
  render: (args) => html`
    <style>
      /* The card matches CSS — Styled; matched by the figure's own component name so the
         nested aspect-ratio root never picks up its padding. */
      .css-figure-table [data-empty-tortilla-component-name='figure'] {
        box-sizing: border-box;
        width: min(380px, 100%);
        padding: 20px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .css-figure-table [data-part='header'] {
        margin-bottom: 16px;
      }
      .css-figure-table [data-part='title'] {
        font-size: 15px;
        font-weight: 600;
        line-height: 1.5;
        letter-spacing: -0.025em;
        color: var(--demo-fg);
      }
      .css-figure-table [data-part='description'] {
        margin-top: 2px;
        font-size: 13px;
        line-height: 1.375;
        color: var(--demo-fg-muted);
      }
      .css-figure-table [data-part='content'] {
        box-sizing: border-box;
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius);
        background: var(--demo-subtle);
      }
      .css-figure-table [data-part='legend'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 16px;
        margin-top: 12px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-muted);
      }
      .css-figure-table .legend-item {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .css-figure-table .legend-swatch {
        width: 10px;
        height: 10px;
        border-radius: 2px;
        background: var(--demo-accent);
      }
      .css-figure-table [data-part='table'] {
        margin-top: 16px;
      }
      .css-figure-table table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
        line-height: 20px;
      }
      .css-figure-table caption {
        margin-bottom: 8px;
        font-size: 11px;
        font-weight: 500;
        letter-spacing: 0.025em;
        text-align: start;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
      .css-figure-table tr {
        border-bottom: 1px solid var(--demo-line);
      }
      .css-figure-table th,
      .css-figure-table td {
        padding: 6px 8px;
        text-align: start;
      }
      .css-figure-table thead th {
        background: var(--demo-subtle);
        font-weight: 600;
        color: var(--demo-fg-muted);
      }
      .css-figure-table thead th:last-child,
      .css-figure-table td {
        text-align: end;
      }
      .css-figure-table tbody th {
        font-weight: 500;
      }
      .css-figure-table td {
        color: var(--demo-fg-muted);
        font-variant-numeric: tabular-nums;
      }
      .css-figure-table [data-part='caption'] {
        margin-top: 12px;
        font-size: 11px;
        line-height: 1.5;
        letter-spacing: 0.025em;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
    </style>
    <div class="css-figure-table">
      ${renderFigure(
        args,
        html`
          ${bars()}
          <span slot="legend" class="legend-item">
            <span aria-hidden="true" class="legend-swatch"></span>
            Revenue
          </span>
        `,
      )}
    </div>
  `,
  play: inTestRunner(dataTablePlay),
};

// ── Loading and empty ──────────────────────────────────────────────────────
//
// The two states that replace the graphic, side by side: the first card is bound to the
// controls (it starts loading), the second is the same card with nothing to show. Each fills
// the `loading` / `empty` slot with a styled spinner and empty state, and passes them the
// figure's own `loadingLabel` / `emptyHeading` / `emptyDescription`, so those controls still
// drive what is shown. The graphic sits in a plain wrapper: while a state replaces it the
// component parks it with the hidden attribute, which the bars' inline display:block would
// otherwise override.

const STATES_ARGS = {
  heading: 'Revenue by month',
  ratio: '16 / 9',
  loading: true,
  loadingLabel: 'Loading revenue',
  emptyHeading: 'No data for this range',
  emptyDescription: 'Try widening the date range.',
};

const emptyGlyph = html`<svg
  viewBox="0 0 24 24"
  width="24"
  height="24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  aria-hidden="true"
>
  <path d="M4 20h16M7 16v-3M12 16V9M17 16v-6" />
</svg>`;

const statesPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const [loading, empty] = Array.from(
    canvasElement.querySelectorAll<HTMLElement>('[data-empty-tortilla-component-name="figure"]'),
  );
  expect(loading).toHaveAttribute('data-state', 'loading');
  expect(loading!.querySelector('[data-part="content"]')).not.toHaveAttribute('aria-busy');
  expect(loading!.querySelector('[data-empty-tortilla-component-name="spinner"]')).toBeVisible();
  expect(empty).toHaveAttribute('data-state', 'empty');
  expect(within(empty!).getByText('No data for this range')).toBeVisible();
  // The parked graphic stays out of sight in both.
  for (const svgEl of Array.from(canvasElement.querySelectorAll('svg rect'))) {
    expect(svgEl).not.toBeVisible();
  }
};

export const TailwindStates: Story = {
  name: 'Tailwind — Loading and empty',
  parameters: { tailwind: true },
  args: {
    ...STATES_ARGS,
    outerClass: 'w-full rounded-lg border border-line bg-surface p-5 shadow-sm',
    headerClass: 'mb-4',
    titleClass: 'text-[15px] font-semibold tracking-tight text-fg',
    contentClass: 'rounded-md border border-line bg-subtle p-3',
  },
  render: (args) => {
    const states = html`
      <div>${bars()}</div>
      <div slot="loading" class="grid h-full min-h-32 place-items-center text-accent-fg">
        <empty-tortilla-spinner
          .loadingLabel=${args.loadingLabel ?? 'Loading'}
          outer-class="block size-6 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin"
        ></empty-tortilla-spinner>
      </div>
      <empty-tortilla-empty-state
        slot="empty"
        .heading=${args.emptyHeading ?? 'No data'}
        .description=${args.emptyDescription}
        outer-class="flex h-full min-h-32 flex-col items-center justify-center gap-1 px-4 text-center"
        icon-class="mb-1 text-fg-subtle"
        title-class="text-sm font-semibold text-fg"
        description-class="text-[13px] leading-5 text-fg-muted"
      >
        <span slot="icon">${emptyGlyph}</span>
      </empty-tortilla-empty-state>
    `;
    return html`
      <div
        class="flex flex-wrap gap-4 font-sans [&>empty-tortilla-figure]:max-w-[380px] [&>empty-tortilla-figure]:min-w-0 [&>empty-tortilla-figure]:flex-[1_1_18rem]"
      >
        ${renderFigure(args, states)}
        ${renderFigure(
          { ...args, heading: 'Signups by month', loading: false, empty: true },
          states,
        )}
      </div>
    `;
  },
  play: inTestRunner(statesPlay),
};

export const CSSStates: Story = {
  name: 'CSS — Loading and empty',
  parameters: { tailwind: false },
  args: STATES_ARGS,
  render: (args) => {
    const states = html`
      <div>${bars()}</div>
      <div slot="loading" class="figure-loading">
        <empty-tortilla-spinner
          .loadingLabel=${args.loadingLabel ?? 'Loading'}
        ></empty-tortilla-spinner>
      </div>
      <empty-tortilla-empty-state
        slot="empty"
        .heading=${args.emptyHeading ?? 'No data'}
        .description=${args.emptyDescription}
      >
        <span slot="icon">${emptyGlyph}</span>
      </empty-tortilla-empty-state>
    `;
    return html`
      <style>
        .css-figure-states {
          display: flex;
          flex-wrap: wrap;
          gap: 16px;
          font-family: ui-sans-serif, system-ui, sans-serif;
        }
        /* The hosts are the flex items; the figure inside fills its host. */
        .css-figure-states > empty-tortilla-figure {
          flex: 1 1 18rem;
          min-width: 0;
          max-width: 380px;
        }
        .css-figure-states [data-empty-tortilla-component-name='figure'] {
          box-sizing: border-box;
          width: 100%;
          padding: 20px;
          border: 1px solid var(--demo-line);
          border-radius: var(--demo-radius-lg);
          background: var(--demo-surface);
          box-shadow: var(--demo-shadow-sm);
        }
        .css-figure-states [data-part='header'] {
          margin-bottom: 16px;
        }
        .css-figure-states [data-part='title'] {
          font-size: 15px;
          font-weight: 600;
          line-height: 1.5;
          letter-spacing: -0.025em;
          color: var(--demo-fg);
        }
        .css-figure-states [data-part='content'] {
          box-sizing: border-box;
          padding: 12px;
          border: 1px solid var(--demo-line);
          border-radius: var(--demo-radius);
          background: var(--demo-subtle);
        }
        /* :not([hidden]) — the slot that is not in use is parked with the hidden attribute,
           and a display rule here would otherwise show it. */
        .css-figure-states .figure-loading:not([hidden]) {
          display: grid;
          place-items: center;
          height: 100%;
          min-height: 128px;
          color: var(--demo-accent-fg);
        }
        .css-figure-states [data-empty-tortilla-component-name='spinner'] {
          display: block;
          box-sizing: border-box;
          width: 24px;
          height: 24px;
          border: 2px solid currentColor;
          border-top-color: transparent;
          border-radius: 9999px;
        }
        @media (prefers-reduced-motion: no-preference) {
          .css-figure-states [data-empty-tortilla-component-name='spinner'] {
            animation: css-figure-spin 0.75s linear infinite;
          }
        }
        @keyframes css-figure-spin {
          to {
            transform: rotate(360deg);
          }
        }
        .css-figure-states [data-empty-tortilla-component-name='empty-state'] {
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          height: 100%;
          min-height: 128px;
          padding: 0 16px;
          text-align: center;
        }
        .css-figure-states [data-empty-tortilla-component-name='empty-state'] [data-part='icon'] {
          margin-bottom: 4px;
          color: var(--demo-fg-subtle);
        }
        .css-figure-states [data-empty-tortilla-component-name='empty-state'] svg {
          display: block;
        }
        .css-figure-states [data-empty-tortilla-component-name='empty-state'] [data-part='title'] {
          font-size: 14px;
          font-weight: 600;
          line-height: 20px;
          letter-spacing: normal;
          color: var(--demo-fg);
        }
        .css-figure-states
          [data-empty-tortilla-component-name='empty-state']
          [data-part='description'] {
          font-size: 13px;
          line-height: 20px;
          color: var(--demo-fg-muted);
        }
      </style>
      <div class="css-figure-states">
        ${renderFigure(args, states)}
        ${renderFigure(
          { ...args, heading: 'Signups by month', loading: false, empty: true },
          states,
        )}
      </div>
    `;
  },
  play: inTestRunner(statesPlay),
};
