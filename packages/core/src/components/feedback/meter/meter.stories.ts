import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Feedback/Meter',
  component: 'empty-tortilla-meter',
  tags: ['autodocs'],
  args: {
    max: 100,
    min: 0,
    value: 0,
  },
  argTypes: {
    numberFormat: { control: 'object' },
    locale: { control: 'text' },
    label: { control: 'text' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    value: { control: 'number' },
    min: { control: 'number' },
    max: { control: 'number' },
    low: { control: 'number' },
    high: { control: 'number' },
    optimum: { control: 'number' },
    segments: { control: 'object' },
    valueText: { control: 'text' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    trackClass: { control: 'text' },
    fillClass: { control: 'text' },
    valueTextClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

const render = (args: Record<string, any>) => html`
  <empty-tortilla-meter
    .label=${args.label}
    .ariaLabel=${args.ariaLabel}
    .ariaLabelledby=${args.ariaLabelledby}
    .value=${args.value ?? 0}
    .min=${args.min ?? 0}
    .max=${args.max ?? 100}
    .low=${args.low}
    .high=${args.high}
    .optimum=${args.optimum}
    .segments=${args.segments}
    .valueText=${args.valueText}
    .outerClass=${args.outerClass}
    .locale=${args.locale}
    .numberFormat=${args.numberFormat}
    .labelClass=${args.labelClass}
    .trackClass=${args.trackClass}
    .fillClass=${args.fillClass}
    .valueTextClass=${args.valueTextClass}
  ></empty-tortilla-meter>
`;

/**
 * Shared by the level-recipe stories below (the CSS half of the styled pair and the two
 * `segments` stories), which are about colour-coded levels and so cannot be shown without
 * colour. Everything above the styled pair renders with no stylesheet at all.
 *
 * Every colour is a demo-theme token: the track is the muted fill, the bar the status colour
 * of the band the value fell in. The label and the readout state the number, so the colour is
 * never the only thing that says it.
 */
const LEVEL_CSS = html`
  <style>
    .meter-demo {
      width: min(300px, 100%);
      font-size: 14px;
      line-height: 20px;
    }
    .meter-demo [data-part='label'] {
      margin-bottom: 6px;
      font-weight: 500;
      color: var(--demo-fg);
    }
    .meter-demo [data-part='track'] {
      display: block;
      height: 8px;
      border-radius: 9999px;
      background: var(--demo-muted);
      overflow: hidden;
    }
    .meter-demo [data-part='fill'] {
      display: block;
      height: 100%;
      border-radius: 9999px;
      background: var(--demo-success);
    }
    /* Coloured off the resolved level, never off the raw number — the thresholds already did
       that work, and re-deriving them in CSS breaks whenever the range changes. */
    .meter-demo [data-level='suboptimum'] [data-part='fill'] {
      background: var(--demo-warning);
    }
    .meter-demo [data-level='critical'] [data-part='fill'] {
      background: var(--demo-danger);
    }
    .meter-demo [data-part='value-text'] {
      margin-top: 6px;
      font-size: 12px;
      font-variant-numeric: tabular-nums;
      line-height: 16px;
      color: var(--demo-fg-subtle);
    }
  </style>
`;

// ── Unstyled ───────────────────────────────────────────────────────────────

/**
 * Bare by design: a `role="meter"` with its label, its value text, its track and fill parts,
 * and the resolved `data-level`. The threshold arithmetic is entirely the component's; the bar
 * you would draw from it is entirely yours.
 */
export const Default: Story = {
  args: { label: 'Disk usage', value: 42, valueText: '42 GB of 100 GB' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    // role="meter", not progressbar — this is a level, not a task in progress.
    expect(canvasElement.querySelector('[data-part="meter"]')).toHaveAttribute('role', 'meter');
  }),
};

/**
 * State marks for the two threshold stories: bare markup draws no bar, so these give the track
 * a size and the fill a colour per resolved level, and write the level out under each meter.
 */
const LEVEL_MARKS = html`
  <style>
    [data-story-state-marks] [data-empty-tortilla-component-name='meter'] {
      max-width: 240px;
      margin-block-end: 12px;
    }
    [data-story-state-marks] [data-empty-tortilla-component-name='meter']::after {
      content: 'Level: ' attr(data-level);
      font-size: 12px;
      color: var(--demo-fg-muted);
    }
    [data-story-state-marks] [data-empty-tortilla-component-name='meter'] [data-part='track'] {
      display: block;
      height: 6px;
      border: 1px solid var(--demo-line-strong);
    }
    [data-story-state-marks] [data-empty-tortilla-component-name='meter'] [data-part='fill'] {
      display: block;
      height: 100%;
      background: var(--demo-success);
    }
    [data-story-state-marks] [data-level='suboptimum'] [data-part='fill'] {
      background: var(--demo-warning);
    }
    [data-story-state-marks] [data-level='critical'] [data-part='fill'] {
      background: var(--demo-danger);
    }
  </style>
`;

/**
 * `optimum` below `low`: little use is healthy. 20 % lands in the optimum band, 65 % between
 * `low` and `high` is suboptimum, and 95 % past `high` is critical.
 */
export const Thresholds: Story = {
  name: 'Thresholds (disk usage)',
  parameters: { stateMarks: true },
  args: { low: 50, high: 80, optimum: 0, max: 100 },
  render: (args) =>
    html`${LEVEL_MARKS}${[20, 65, 95].map((v) =>
      render({ ...args, value: v, label: `${v}% used`, valueText: `${v} GB of 100 GB` }),
    )}`,
  play: inTestRunner(async ({ canvasElement }) => {
    const levels = Array.from(
      canvasElement.querySelectorAll('[data-empty-tortilla-component-name="meter"]'),
    ).map((el) => el.getAttribute('data-level'));
    // optimum sits below the low band, so low usage is healthy and high usage is critical.
    expect(levels).toEqual(['optimum', 'suboptimum', 'critical']);
  }),
};

/**
 * The same kind of thresholds with `optimum` above `high`: now a full battery is healthy. 95 %
 * is optimum, 50 % suboptimum, and 8 % below `low` is critical.
 */
export const BatteryDirection: Story = {
  name: 'Thresholds reversed (battery)',
  parameters: { stateMarks: true },
  args: { low: 20, high: 80, optimum: 100, max: 100 },
  render: (args) =>
    html`${LEVEL_MARKS}${[95, 50, 8].map((v) =>
      render({ ...args, value: v, label: `${v}% charged` }),
    )}`,
  play: inTestRunner(async ({ canvasElement }) => {
    const levels = Array.from(
      canvasElement.querySelectorAll('[data-empty-tortilla-component-name="meter"]'),
    ).map((el) => el.getAttribute('data-level'));
    // Same thresholds, opposite optimum: now a high reading is the healthy one.
    expect(levels).toEqual(['optimum', 'suboptimum', 'critical']);
  }),
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Storage',
    value: 82,
    low: 50,
    high: 80,
    optimum: 0,
    valueText: '82 GB of 100 GB',
    outerClass: 'w-full max-w-[300px] font-sans',
    labelClass: 'mb-1.5 text-sm font-medium text-fg',
    trackClass: 'block h-2 overflow-hidden rounded-full bg-muted',
    // Coloured off the resolved level on the outer element, as the CSS twin does.
    fillClass:
      'block h-full rounded-full bg-success [[data-level=suboptimum]_&]:bg-warning [[data-level=critical]_&]:bg-danger',
    valueTextClass: 'mt-1.5 text-xs tabular-nums text-fg-subtle',
  },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelector('[data-empty-tortilla-component-name="meter"]'),
    ).toHaveAttribute('data-level', 'critical');
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: {
    label: 'Storage',
    value: 82,
    low: 50,
    high: 80,
    optimum: 0,
    valueText: '82 GB of 100 GB',
  },
  render: (args) =>
    html`${LEVEL_CSS}
      <div class="meter-demo">${render(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const fill = canvasElement.querySelector<HTMLElement>('[data-part="fill"]')!;
    expect(fill.style.inlineSize).toBe('82%');
    expect(
      canvasElement.querySelector('[data-empty-tortilla-component-name="meter"]'),
    ).toHaveAttribute('data-level', 'critical');
  }),
};

// ── Arbitrary bands ────────────────────────────────────────────────────────

/**
 * `segments` is the general form of the band model: as many bands as the domain has, named
 * whatever the domain calls them. `low`/`high`/`optimum` is a three-band shorthand over this
 * same mechanism, kept for parity with the native `<meter>` — and three bands is often simply
 * not enough. Password strength wants four; an air-quality index wants six.
 *
 * The resolved band is published as `data-level`, so CSS colours by meaning and never
 * re-derives the number.
 */
export const PasswordStrength: Story = {
  name: 'Four bands (password strength)',
  args: {
    label: 'Password strength',
    max: 100,
    segments: [
      { to: 25, level: 'weak' },
      { to: 50, level: 'fair' },
      { to: 75, level: 'good' },
      { level: 'strong' },
    ],
  },
  render: (args) => html`
    ${LEVEL_CSS}
    <style>
      .meter-strength [data-level='weak'] [data-part='fill'] {
        background: var(--demo-danger);
      }
      .meter-strength [data-level='fair'] [data-part='fill'] {
        background: var(--demo-warning);
      }
      .meter-strength [data-level='good'] [data-part='fill'] {
        background: var(--demo-info);
      }
      .meter-strength [data-level='strong'] [data-part='fill'] {
        background: var(--demo-success);
      }
    </style>
    <div class="meter-demo meter-strength" style="display:flex;flex-direction:column;gap:16px">
      ${[15, 40, 65, 95].map((v) => render({ ...args, value: v, valueText: `${v} of 100` }))}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const levels = Array.from(
      canvasElement.querySelectorAll('[data-empty-tortilla-component-name="meter"]'),
    ).map((el) => el.getAttribute('data-level'));
    expect(levels).toEqual(['weak', 'fair', 'good', 'strong']);
  }),
};

export const AirQuality: Story = {
  name: 'Six bands (air quality)',
  args: {
    label: 'Air quality index',
    max: 500,
    segments: [
      { to: 50, level: 'good' },
      { to: 100, level: 'moderate' },
      { to: 150, level: 'unhealthy-sensitive' },
      { to: 200, level: 'unhealthy' },
      { to: 300, level: 'very-unhealthy' },
      { level: 'hazardous' },
    ],
  },
  render: (args) => html`
    ${LEVEL_CSS}
    <style>
      /* The index has its own colour code — green, yellow, orange, red, purple, maroon — and
         six bands are more than the theme has status colours. Green and red are the theme's
         success and danger; yellow, orange and purple its categorical hues; maroon is danger
         darkened toward the text colour. Each is 3:1 or more against the track. */
      .meter-aqi [data-level='good'] [data-part='fill'] {
        background: var(--demo-success);
      }
      .meter-aqi [data-level='moderate'] [data-part='fill'] {
        background: var(--demo-cat-3);
      }
      .meter-aqi [data-level='unhealthy-sensitive'] [data-part='fill'] {
        background: var(--demo-cat-8);
      }
      .meter-aqi [data-level='unhealthy'] [data-part='fill'] {
        background: var(--demo-danger);
      }
      .meter-aqi [data-level='very-unhealthy'] [data-part='fill'] {
        background: var(--demo-cat-6);
      }
      .meter-aqi [data-level='hazardous'] [data-part='fill'] {
        background: color-mix(in srgb, var(--demo-danger), var(--demo-fg) 40%);
      }
    </style>
    <div class="meter-demo meter-aqi" style="display:flex;flex-direction:column;gap:14px">
      ${[30, 80, 130, 180, 260, 420].map((v) =>
        render({ ...args, value: v, label: `AQI ${v}`, valueText: `${v} AQI` }),
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const levels = Array.from(
      canvasElement.querySelectorAll('[data-empty-tortilla-component-name="meter"]'),
    ).map((el) => el.getAttribute('data-level'));
    // Six bands, none of which the native three-threshold model could express.
    expect(levels).toEqual([
      'good',
      'moderate',
      'unhealthy-sensitive',
      'unhealthy',
      'very-unhealthy',
      'hazardous',
    ]);
  }),
};

// ── Stacked meter (several meters on one track) ──────────────────────────────────────────
// A storage breakdown: one meter per category, all laid over the same track. Each meter is a
// real `role="meter"` (its label and value are read, not drawn); the stylesheet stacks the
// tracks and shifts each fill by the sum of the fills before it (`--offset`). The fills are
// square-cornered and abut edge to edge; only the shared track is rounded (it clips them), and a
// hairline of the track colour separates one segment from the next.

// Each series takes one of the theme's categorical hues, so the three stay apart — and clear of the
// track — in the light and the dark rendering alike. The legend names every one.
const STORAGE = [
  { key: 'photos', label: 'Photos', value: 38, color: 'var(--demo-cat-1)' },
  { key: 'videos', label: 'Videos', value: 22, color: 'var(--demo-cat-5)' },
  { key: 'documents', label: 'Documents', value: 9, color: 'var(--demo-cat-3)' },
];
const STORAGE_MAX = 100;

const gb = (n: number, locale?: string) =>
  `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(n)} GB`;

const stackedMeter = (args: Record<string, any>, classes: Record<string, string>) => {
  let offset = 0;
  const used = STORAGE.reduce((sum, s) => sum + s.value, 0);
  const free = STORAGE_MAX - used;
  return html`
    <div class=${`stacked-demo ${classes.root ?? ''}`.trim()}>
      <div class=${classes.heading ?? ''} data-heading>
        <span class=${classes.title ?? ''}>Storage</span>
        <span class=${classes.total ?? ''}
          >${gb(used, args.locale)} of ${gb(STORAGE_MAX, args.locale)} used</span
        >
      </div>
      <div class=${classes.stack ?? ''} data-stack>
        ${STORAGE.map((s) => {
          const start = offset;
          offset += (s.value / STORAGE_MAX) * 100;
          return html`
            <div
              class=${classes.layer ?? ''}
              data-layer=${s.key}
              style=${`--offset: ${start}%; --color: ${s.color}`}
            >
              ${render({
                ...args,
                label: `${s.label} storage`,
                value: s.value,
                min: 0,
                max: STORAGE_MAX,
                valueText: gb(s.value, args.locale),
              })}
            </div>
          `;
        })}
      </div>
      <ul class=${classes.legend ?? ''}>
        ${STORAGE.map(
          (s) => html`
            <li class=${classes.legendItem ?? ''} style=${`--color: ${s.color}`}>
              <span class=${classes.swatch ?? ''} data-swatch aria-hidden="true"></span>
              <span class=${classes.legendLabel ?? ''}>${s.label}</span>
              <span class=${classes.legendValue ?? ''}>${gb(s.value, args.locale)}</span>
            </li>
          `,
        )}
        <li class=${classes.legendItem ?? ''} style="--color: var(--demo-muted)" data-free>
          <span class=${classes.swatch ?? ''} data-swatch aria-hidden="true"></span>
          <span class=${classes.legendLabel ?? ''}>Free</span>
          <span class=${classes.legendValue ?? ''}>${gb(free, args.locale)}</span>
        </li>
      </ul>
    </div>
  `;
};

const stackedPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const meters = canvasElement.querySelectorAll('[role="meter"]');
  expect(meters.length).toBe(3);
  expect(meters[0]).toHaveAttribute('aria-valuenow', '38');
  expect(meters[0]).toHaveAttribute('aria-valuetext', '38 GB');
  const fills = canvasElement.querySelectorAll<HTMLElement>('[data-part="fill"]');
  expect(fills[1].style.inlineSize).toBe('22%');
  // The second layer starts where the first ends.
  expect(
    canvasElement
      .querySelector<HTMLElement>('[data-layer="videos"]')!
      .style.getPropertyValue('--offset')
      .trim(),
  ).toBe('38%');
  // The segments abut: the second fill starts where the first ends, no gap and no overlap.
  const [a, b] = Array.from(fills).map((f) => f.getBoundingClientRect());
  expect(Math.abs(b.left - a.right)).toBeLessThan(1);
  expect(canvasElement.querySelector('[data-free]')).toHaveTextContent('31 GB');
};

export const TailwindStackedMeter: Story = {
  name: 'Tailwind — Stacked meter',
  parameters: { tailwind: true },
  args: {
    label: 'Storage',
    value: 38,
    min: 0,
    max: 100,
    outerClass: 'absolute inset-0',
    labelClass: 'sr-only',
    valueTextClass: 'sr-only',
    trackClass: 'h-3 w-full',
    // Square fill, shifted by the layers before it; a hairline of the track colour on its end.
    fillClass: 'h-full ms-[var(--offset)] border-e-2 border-muted bg-[var(--color)]',
  },
  render: (args) =>
    stackedMeter(args, {
      root: 'flex w-full max-w-96 flex-col gap-3 rounded-lg border border-line bg-surface p-4 shadow-sm',
      heading: 'flex flex-wrap items-baseline justify-between gap-x-3',
      title: 'text-sm font-semibold text-fg',
      total: 'text-xs tabular-nums text-fg-subtle',
      // The stack is the only rounded thing: it clips the square fills.
      stack: 'relative h-3 w-full overflow-hidden rounded-full bg-muted',
      layer: 'absolute inset-0',
      legend: 'grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-fg-muted',
      legendItem: 'flex items-center gap-2',
      // The free space is the bare track; its swatch takes an edge so it reads as "empty".
      swatch:
        'h-2.5 w-2.5 shrink-0 rounded-sm bg-[var(--color)] [[data-free]_&]:border [[data-free]_&]:border-line-strong',
      legendLabel: 'flex-1',
      legendValue: 'tabular-nums font-medium text-fg',
    }),
  play: inTestRunner(stackedPlay),
};

export const CSSStackedMeter: Story = {
  name: 'CSS — Stacked meter',
  parameters: { tailwind: false },
  args: { label: 'Storage', value: 38, min: 0, max: 100, outerClass: 'css-stacked-layer' },
  render: (args) => html`
    <style>
      .css-stacked-demo {
        display: flex;
        flex-direction: column;
        gap: 12px;
        box-sizing: border-box;
        width: min(24rem, 100%);
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .css-stacked-demo [data-heading] {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        justify-content: space-between;
        column-gap: 12px;
      }
      .css-stacked-demo [data-heading] > :first-child {
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .css-stacked-demo [data-heading] > :last-child {
        font-size: 12px;
        font-variant-numeric: tabular-nums;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      /* The stack is the only rounded thing: it clips the square fills. */
      .css-stacked-demo [data-stack] {
        position: relative;
        width: 100%;
        height: 12px;
        overflow: hidden;
        border-radius: 9999px;
        background: var(--demo-muted);
      }
      .css-stacked-demo [data-layer],
      .css-stacked-demo .css-stacked-layer {
        position: absolute;
        inset: 0;
      }
      .css-stacked-demo .css-stacked-layer [data-part='label'],
      .css-stacked-demo .css-stacked-layer [data-part='value-text'] {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .css-stacked-demo .css-stacked-layer [data-part='track'] {
        width: 100%;
        height: 12px;
      }
      /* Square fill, shifted by the layers before it; a hairline of the track colour on its
         end. */
      .css-stacked-demo .css-stacked-layer [data-part='fill'] {
        box-sizing: border-box;
        height: 100%;
        margin-inline-start: var(--offset);
        border-inline-end: 2px solid var(--demo-muted);
        background: var(--color);
      }
      .css-stacked-demo ul {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px 24px;
        margin: 0;
        padding: 0;
        list-style: none;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-muted);
      }
      .css-stacked-demo li {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .css-stacked-demo li > :nth-child(2) {
        flex: 1;
      }
      .css-stacked-demo li > :last-child {
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg);
      }
      .css-stacked-demo [data-swatch] {
        flex: none;
        box-sizing: border-box;
        width: 10px;
        height: 10px;
        border-radius: var(--demo-radius-sm);
        background: var(--color);
      }
      /* The free space is the bare track; its swatch takes an edge so it reads as "empty". */
      .css-stacked-demo [data-free] [data-swatch] {
        border: 1px solid var(--demo-line-strong);
      }
    </style>
    ${stackedMeter(args, { root: 'css-stacked-demo' })}
  `,
  play: inTestRunner(stackedPlay),
};

// ── Styled: Tailwind / CSS pair — named bands (`segments`), drawn as steps ──────────────
// `segments` instead of the three-band shorthand: four named bands for a password's strength,
// and a track cut into four steps to match. The steps are a mask on the track (a repeating
// gradient whose stops are only alpha, so no colour enters it); the fill takes the status
// colour of its band. The readout sits on the label's row and names the band in words, in the
// band's text colour — the word, not the colour, says how strong the password is. Each sample
// sits at the top of its band, so whole steps light up.

const STRENGTH_SEGMENTS = [
  { to: 25, level: 'weak' },
  { to: 50, level: 'fair' },
  { to: 75, level: 'good' },
  { level: 'strong' },
];
const STRENGTH_SAMPLES = [
  [50, 'Fair'],
  [75, 'Good'],
  [100, 'Strong'],
] as const;

const segmentedMeters = (args: Record<string, any>, cls = '') => html`
  <div class=${cls} data-meters>
    ${render(args)}
    ${STRENGTH_SAMPLES.map(([value, word]) => render({ ...args, value, valueText: word }))}
  </div>
`;

const segmentedPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const levels = Array.from(
    canvasElement.querySelectorAll('[data-empty-tortilla-component-name="meter"]'),
  ).map((el) => el.getAttribute('data-level'));
  expect(levels).toEqual(['weak', 'fair', 'good', 'strong']);
  expect(canvasElement.querySelector('[role="meter"]')).toHaveAttribute('aria-valuetext', 'Weak');
};

export const TailwindSegmented: Story = {
  name: 'Tailwind — Named bands (segmented)',
  parameters: { tailwind: true },
  args: {
    label: 'Password strength',
    value: 25,
    max: 100,
    segments: STRENGTH_SEGMENTS,
    valueText: 'Weak',
    // Label and readout share the first row; the meter spans the second.
    outerClass:
      'grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1.5 font-sans [&>[data-part=meter]]:col-span-2',
    labelClass: 'text-sm font-medium text-fg',
    valueTextClass:
      'col-start-2 row-start-1 text-xs font-semibold [[data-level=weak]_&]:text-danger-fg [[data-level=fair]_&]:text-warning-fg [[data-level=good]_&]:text-info-fg [[data-level=strong]_&]:text-success-fg',
    // Four steps with a 4px gap: each mask tile is a quarter of the track plus one gap wide,
    // opaque but for its last 4px, so the fourth gap falls past the end.
    trackClass:
      'block h-1.5 overflow-hidden bg-muted [mask-image:linear-gradient(to_right,currentColor_calc(100%-4px),transparent_0)] [mask-repeat:repeat-x] [mask-size:calc((100%+4px)/4)_100%]',
    fillClass:
      'block h-full [[data-level=weak]_&]:bg-danger [[data-level=fair]_&]:bg-warning [[data-level=good]_&]:bg-info [[data-level=strong]_&]:bg-success',
  },
  render: (args) => segmentedMeters(args, 'flex w-full max-w-[300px] flex-col gap-4'),
  play: inTestRunner(segmentedPlay),
};

export const CSSSegmented: Story = {
  name: 'CSS — Named bands (segmented)',
  parameters: { tailwind: false },
  args: {
    label: 'Password strength',
    value: 25,
    max: 100,
    segments: STRENGTH_SEGMENTS,
    valueText: 'Weak',
    outerClass: 'meter-steps',
  },
  render: (args) => html`
    <style>
      .meter-steps-demo {
        display: flex;
        flex-direction: column;
        gap: 16px;
        width: min(300px, 100%);
      }
      /* Label and readout share the first row; the meter spans the second. */
      .meter-steps {
        display: grid;
        grid-template-columns: 1fr auto;
        align-items: baseline;
        gap: 6px 12px;
      }
      .meter-steps [data-part='label'] {
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .meter-steps [data-part='value-text'] {
        grid-column: 2;
        grid-row: 1;
        font-size: 12px;
        font-weight: 600;
        line-height: 16px;
      }
      .meter-steps [data-part='meter'] {
        grid-column: 1 / -1;
      }
      /* Four steps with a 4px gap: each mask tile is a quarter of the track plus one gap
         wide, opaque but for its last 4px, so the fourth gap falls past the end. */
      .meter-steps [data-part='track'] {
        display: block;
        height: 6px;
        overflow: hidden;
        background: var(--demo-muted);
        mask-image: linear-gradient(to right, currentColor calc(100% - 4px), transparent 0);
        mask-repeat: repeat-x;
        mask-size: calc((100% + 4px) / 4) 100%;
      }
      .meter-steps [data-part='fill'] {
        display: block;
        height: 100%;
      }
      .meter-steps[data-level='weak'] [data-part='fill'] {
        background: var(--demo-danger);
      }
      .meter-steps[data-level='fair'] [data-part='fill'] {
        background: var(--demo-warning);
      }
      .meter-steps[data-level='good'] [data-part='fill'] {
        background: var(--demo-info);
      }
      .meter-steps[data-level='strong'] [data-part='fill'] {
        background: var(--demo-success);
      }
      .meter-steps[data-level='weak'] [data-part='value-text'] {
        color: var(--demo-danger-fg);
      }
      .meter-steps[data-level='fair'] [data-part='value-text'] {
        color: var(--demo-warning-fg);
      }
      .meter-steps[data-level='good'] [data-part='value-text'] {
        color: var(--demo-info-fg);
      }
      .meter-steps[data-level='strong'] [data-part='value-text'] {
        color: var(--demo-success-fg);
      }
    </style>
    ${segmentedMeters(args, 'meter-steps-demo')}
  `,
  play: inTestRunner(segmentedPlay),
};
