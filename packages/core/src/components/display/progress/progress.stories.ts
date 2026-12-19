import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Progress',
  component: 'empty-tortilla-progress',
  tags: ['autodocs'],
  args: {
    label: 'Loading',
  },
  argTypes: {
    valueText: { control: 'text' },
    numberFormat: { control: 'object' },
    locale: { control: 'text' },
    value: { control: 'number' },
    min: { control: 'number' },
    max: { control: 'number' },
    label: { control: 'text' },
    ariaLabel: { control: 'text' },
    outerClass: { control: 'text' },
    trackClass: { control: 'text' },
    barClass: { control: 'text' },
    labelClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderProgress = (args: Record<string, any>) => html`
  <empty-tortilla-progress
    .label=${args.label ?? 'Loading'}
    .value=${args.value}
    .min=${args.min}
    .max=${args.max}
    .ariaLabel=${args.ariaLabel}
    .outerClass=${args.outerClass}
    .locale=${args.locale}
    .numberFormat=${args.numberFormat}
    .valueText=${args.valueText}
    .trackClass=${args.trackClass}
    .barClass=${args.barClass}
    .labelClass=${args.labelClass}
  ></empty-tortilla-progress>
`;

// Unstyled, the track and bar have no size, so these stories draw the least a bar needs to be
// seen: a track with a height and the bar filling its share (striped when indeterminate).
const BAR_MARKS = html`<style>
  [data-story-state-marks] [data-part='track'] {
    inline-size: 16rem;
    max-inline-size: 100%;
    block-size: 8px;
    background: var(--demo-muted);
  }
  [data-story-state-marks] [data-part='bar'] {
    block-size: 100%;
    background: var(--demo-accent);
  }
  [data-story-state-marks] [data-part='bar'][data-state='indeterminate'] {
    background: repeating-linear-gradient(90deg, var(--demo-accent) 0 8px, transparent 8px 16px);
  }
</style>`;

const renderMarkedProgress = (args: Record<string, any>) =>
  html`${BAR_MARKS}${renderProgress(args)}`;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: a bar at 60 of 0–100 with no styles, so only the label shows. The component
 * writes the bar's width as a share of the track; the track's size and both fills are yours,
 * as the stories below and the styled pairs show.
 */
export const Default: Story = {
  args: { label: 'Loading', value: 60 },
  render: renderProgress,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bar = canvas.getByRole('progressbar');
    expect(bar).toBeInTheDocument();
    expect(bar).toHaveAttribute('aria-valuenow', '60');
  }),
};

// ── Indeterminate ──────────────────────────────────────────────────────────

/**
 * No `value`: the progress is unknown, so the bar has no width and no `aria-valuenow`. Drawn
 * striped here; the styled stories slide it instead.
 */
export const Indeterminate: Story = {
  parameters: { stateMarks: true },
  args: { label: 'Loading' },
  render: renderMarkedProgress,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bar = canvas.getByRole('progressbar');
    expect(bar).toBeInTheDocument();
    expect(bar).not.toHaveAttribute('aria-valuenow');
  }),
};

// ── Custom Range ───────────────────────────────────────────────────────────

/** `value` 100 on a 0–200 range fills half the bar. */
export const CustomRange: Story = {
  parameters: { stateMarks: true },
  args: { label: 'Progress', value: 100, min: 0, max: 200 },
  render: renderMarkedProgress,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bar = canvas.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '100');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '200');
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────
// Gallery story: 2 instances (determinate + indeterminate) for comparison.
// The first is bound to args so Controls has a real effect; the second
// stays fixed to demonstrate the indeterminate state alongside it.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Uploading',
    value: 60,
    labelClass: 'text-sm font-medium text-fg mb-1.5 block',
    trackClass: 'w-full h-2 rounded-full bg-muted overflow-hidden',
    barClass:
      'h-full rounded-full bg-accent motion-safe:transition-all motion-safe:duration-300 data-[state=indeterminate]:w-2/5 data-[state=indeterminate]:motion-safe:animate-[tw-progress-slide_1.5s_ease-in-out_infinite]',
    outerClass: 'flex flex-col',
  },
  render: (args) => html`
    <!-- The one thing the utilities cannot hold: the keyframes the indeterminate bar slides on. -->
    <style>
      @keyframes tw-progress-slide {
        from {
          transform: translateX(-100%);
        }
        to {
          transform: translateX(350%);
        }
      }
    </style>
    <div class="flex w-72 max-w-full flex-col gap-4">
      <empty-tortilla-progress
        .label=${args.label ?? 'Uploading'}
        .value=${args.value ?? 60}
        .min=${args.min}
        .max=${args.max}
        .ariaLabel=${args.ariaLabel}
        .labelClass=${args.labelClass ?? 'text-sm font-medium text-fg mb-1.5 block'}
        .trackClass=${args.trackClass ?? 'w-full h-2 rounded-full bg-muted overflow-hidden'}
        .barClass=${args.barClass ??
        'h-full rounded-full bg-accent motion-safe:transition-all motion-safe:duration-300 data-[state=indeterminate]:w-2/5 data-[state=indeterminate]:motion-safe:animate-[tw-progress-slide_1.5s_ease-in-out_infinite]'}
        .outerClass=${args.outerClass ?? 'flex flex-col'}
        .valueText=${args.valueText}
        .locale=${args.locale}
        .numberFormat=${args.numberFormat}
      ></empty-tortilla-progress>
      <empty-tortilla-progress
        label="Processing"
        label-class="text-sm font-medium text-fg mb-1.5 block"
        track-class="w-full h-2 rounded-full bg-muted overflow-hidden"
        bar-class="h-full rounded-full bg-accent motion-safe:transition-all motion-safe:duration-300 data-[state=indeterminate]:w-2/5 data-[state=indeterminate]:motion-safe:animate-[tw-progress-slide_1.5s_ease-in-out_infinite]"
        outer-class="flex flex-col"
      ></empty-tortilla-progress>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bars = canvas.getAllByRole('progressbar');
    expect(bars).toHaveLength(2);
    expect(bars[0]).toHaveAttribute('aria-valuenow', '60');
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────
// Gallery story: 2 instances (determinate + indeterminate) — same
// first-instance-bound pattern as TailwindStyled above.

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { label: 'Uploading', value: 60 },
  render: (args) => html`
    <style>
      .css-progress-demo {
        display: flex;
        flex-direction: column;
        gap: 16px;
        width: 288px;
        max-inline-size: 100%;
      }
      .css-progress-demo [data-empty-tortilla-component-name='progress'] {
        display: flex;
        flex-direction: column;
      }
      .css-progress-demo [data-part='label'] {
        display: block;
        margin-block-end: 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-progress-demo [data-part='track'] {
        width: 100%;
        height: 8px;
        border-radius: 9999px;
        background: var(--demo-muted);
        overflow: hidden;
      }
      .css-progress-demo [data-part='bar'] {
        height: 100%;
        border-radius: 9999px;
        background: var(--demo-accent);
      }
      .css-progress-demo [data-part='bar'][data-state='indeterminate'] {
        width: 40%;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-progress-demo [data-part='bar'] {
          transition: width 0.3s;
        }
        .css-progress-demo [data-part='bar'][data-state='indeterminate'] {
          animation: css-progress-slide 1.5s infinite ease-in-out;
        }
      }
      @keyframes css-progress-slide {
        from {
          transform: translateX(-100%);
        }
        to {
          transform: translateX(350%);
        }
      }
    </style>
    <div class="css-progress-demo">
      <empty-tortilla-progress
        .label=${args.label ?? 'Uploading'}
        .value=${args.value ?? 60}
        .min=${args.min}
        .max=${args.max}
        .ariaLabel=${args.ariaLabel}
        .outerClass=${args.outerClass}
        .valueText=${args.valueText}
        .locale=${args.locale}
        .numberFormat=${args.numberFormat}
        .trackClass=${args.trackClass}
        .barClass=${args.barClass}
        .labelClass=${args.labelClass}
      ></empty-tortilla-progress>
      <empty-tortilla-progress label="Processing"></empty-tortilla-progress>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bars = canvas.getAllByRole('progressbar');
    expect(bars).toHaveLength(2);
    expect(bars[0]).toHaveAttribute('aria-valuenow', '60');
  }),
};

// ── Circular and semi-circle (a ring drawn by the stylesheet) ──
// The component writes the value onto the track as `data-percent` and the custom property
// `--empty-tortilla-progress-percent`; the ring is a `conic-gradient` over that property, the
// hole a radial mask, the readout `content: attr(data-percent)`. The bar is simply not shown.

const ringPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const track = within(canvasElement).getAllByRole('progressbar')[0];
  expect(track).toHaveAttribute('data-percent', '72');
  expect(track.style.getPropertyValue('--empty-tortilla-progress-percent')).toBe('72');
  // The readout is drawn by the stylesheet from the attribute, so it is not in the DOM text.
  expect(canvasElement.querySelector('[data-part="bar"]')).not.toBeNull();
};

const RING_TW = {
  outerClass: 'flex w-fit flex-col items-center gap-1.5',
  labelClass: 'text-sm font-medium text-fg',
  // The ring is the accent over the track colour; the hole is the page showing through.
  trackClass:
    'relative grid h-28 w-28 place-items-center rounded-full [background:conic-gradient(var(--demo-accent)_calc(var(--empty-tortilla-progress-percent)*1%),var(--demo-muted)_0)] before:absolute before:inset-3 before:rounded-full before:bg-canvas before:content-[""] after:relative after:text-xl after:font-semibold after:tabular-nums after:text-fg after:content-[attr(data-percent)_"%"] data-[state=indeterminate]:motion-safe:animate-spin data-[state=indeterminate]:[background:conic-gradient(var(--demo-accent)_25%,var(--demo-muted)_0)] data-[state=indeterminate]:after:content-none',
  barClass: 'hidden',
};

export const TailwindCircular: Story = {
  name: 'Tailwind — Circular',
  parameters: { tailwind: true },
  args: { label: 'Uploading', value: 72, ...RING_TW },
  render: (args) => html`
    <div class="flex flex-wrap items-end gap-8">
      ${renderProgress(args)}
      <empty-tortilla-progress
        label="Processing"
        outer-class=${RING_TW.outerClass}
        label-class=${RING_TW.labelClass}
        track-class=${RING_TW.trackClass}
        bar-class=${RING_TW.barClass}
      ></empty-tortilla-progress>
    </div>
  `,
  play: inTestRunner(ringPlay),
};

export const TailwindSemiCircle: Story = {
  name: 'Tailwind — Semi-circle',
  parameters: { tailwind: true },
  args: {
    label: 'Storage used',
    value: 72,
    valueText: '{percent}% of {max} GB',
    max: 100,
    outerClass: 'flex w-fit flex-col items-center gap-1.5',
    labelClass: 'text-sm font-medium text-fg',
    // A half ring: the gradient sweeps 180° from nine o'clock around the flat edge's midpoint,
    // the box is half as tall as it is wide with its top corners rounded, and the readout sits
    // on the flat edge.
    trackClass:
      'relative flex h-16 w-32 items-end justify-center overflow-hidden rounded-t-full [background:conic-gradient(from_-90deg_at_50%_100%,var(--demo-accent)_calc(var(--empty-tortilla-progress-percent)*1.8deg),var(--demo-muted)_0_180deg,transparent_180deg)] before:absolute before:bottom-0 before:left-1/2 before:h-[78px] before:w-[78px] before:-translate-x-1/2 before:translate-y-1/2 before:rounded-full before:bg-canvas before:content-[""] after:relative after:mb-0.5 after:text-lg after:font-semibold after:tabular-nums after:text-fg after:content-[attr(data-percent)_"%"]',
    barClass: 'hidden',
  },
  render: renderProgress,
  play: inTestRunner(ringPlay),
};

export const CSSCircular: Story = {
  name: 'CSS — Circular',
  parameters: { tailwind: false },
  args: { label: 'Uploading', value: 72, outerClass: 'ring-demo' },
  render: (args) => html`
    <style>
      .ring-demo {
        display: flex;
        width: fit-content;
        flex-direction: column;
        align-items: center;
        gap: 6px;
      }
      .ring-demo [data-part='label'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      /* The ring: a conic gradient over the component's percent, a hole punched by a mask. */
      .ring-demo [data-part='track'] {
        position: relative;
        display: grid;
        place-items: center;
        width: 112px;
        height: 112px;
        border-radius: 999px;
        background: conic-gradient(
          var(--demo-accent) calc(var(--empty-tortilla-progress-percent) * 1%),
          var(--demo-muted) 0
        );
      }
      /* The hole: a disc over the gradient (a mask would clip the readout pseudo-element too). */
      .ring-demo [data-part='track']::before {
        content: '';
        position: absolute;
        inset: 12px;
        border-radius: 999px;
        background: var(--demo-bg);
      }
      .ring-demo [data-part='track'][data-state='indeterminate'] {
        background: conic-gradient(var(--demo-accent) 25%, var(--demo-muted) 0);
      }
      @media (prefers-reduced-motion: no-preference) {
        .ring-demo [data-part='track'][data-state='indeterminate'] {
          animation: ring-spin 1s linear infinite;
        }
      }
      @keyframes ring-spin {
        to {
          transform: rotate(360deg);
        }
      }
      /* The readout, from the attribute the component writes. */
      .ring-demo [data-part='track'][data-state='determinate']::after {
        content: attr(data-percent) '%';
        position: relative;
        font-size: 20px;
        line-height: 28px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg);
      }
      .ring-demo [data-part='bar'] {
        display: none;
      }
    </style>
    <div style="display:flex;flex-wrap:wrap;align-items:flex-end;gap:32px">
      ${renderProgress(args)}
      <empty-tortilla-progress label="Processing" outer-class="ring-demo"></empty-tortilla-progress>
    </div>
  `,
  play: inTestRunner(ringPlay),
};

export const CSSSemiCircle: Story = {
  name: 'CSS — Semi-circle',
  parameters: { tailwind: false },
  args: {
    label: 'Storage used',
    value: 72,
    valueText: '{percent}% of {max} GB',
    max: 100,
    outerClass: 'gauge-demo',
  },
  render: (args) => html`
    <style>
      .gauge-demo {
        display: flex;
        width: fit-content;
        flex-direction: column;
        align-items: center;
        gap: 6px;
      }
      .gauge-demo [data-part='label'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      /* Half a ring: 180° from nine o'clock, a box half as tall as wide, the hole at the flat edge. */
      .gauge-demo [data-part='track'] {
        position: relative;
        width: 128px;
        height: 64px;
        overflow: hidden;
        /* The gradient sweeps from the flat edge's midpoint; the top corners round it into a half disc. */
        border-radius: 128px 128px 0 0;
        background: conic-gradient(
          from -90deg at 50% 100%,
          var(--demo-accent) calc(var(--empty-tortilla-progress-percent) * 1.8deg),
          var(--demo-muted) 0 180deg,
          transparent 180deg
        );
        display: flex;
        align-items: flex-end;
        justify-content: center;
      }
      /* The hole: a disc on the flat edge (a mask would clip the readout pseudo-element too). */
      .gauge-demo [data-part='track']::before {
        content: '';
        position: absolute;
        bottom: 0;
        left: 50%;
        width: 78px;
        height: 78px;
        transform: translate(-50%, 50%);
        border-radius: 999px;
        background: var(--demo-bg);
      }
      .gauge-demo [data-part='bar'] {
        display: none;
      }
      /* The readout on the flat edge, from the attribute the component writes. */
      .gauge-demo [data-part='track'][data-state='determinate']::after {
        content: attr(data-percent) '%';
        position: relative;
        margin-bottom: 2px;
        font-size: 18px;
        line-height: 28px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg);
      }
    </style>
    ${renderProgress(args)}
  `,
  play: inTestRunner(ringPlay),
};
