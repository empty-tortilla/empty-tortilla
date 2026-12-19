import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, waitFor } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Statistic',
  component: 'empty-tortilla-statistic',
  tags: ['autodocs'],
  argTypes: {
    label: { control: 'text' },
    value: { control: 'number' },
    locale: { control: 'text' },
    numberFormat: { control: 'object' },
    valuePrefix: { control: 'text' },
    valueSuffix: { control: 'text' },
    description: { control: 'text' },
    trend: { control: 'inline-radio', options: [undefined, 'up', 'down', 'flat'] },
    trendValue: { control: 'text' },
    trendLabel: { control: 'text' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    valueClass: { control: 'text' },
    prefixClass: { control: 'text' },
    suffixClass: { control: 'text' },
    trendClass: { control: 'text' },
    descriptionClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

const render = (args: Record<string, any>, icon?: unknown) => html`
  <empty-tortilla-statistic
    .label=${args.label}
    .value=${args.value}
    .locale=${args.locale}
    .numberFormat=${args.numberFormat}
    .valuePrefix=${args.valuePrefix}
    .valueSuffix=${args.valueSuffix}
    .description=${args.description}
    .trend=${args.trend}
    .trendValue=${args.trendValue}
    .trendLabel=${args.trendLabel}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .valueClass=${args.valueClass}
    .prefixClass=${args.prefixClass}
    .suffixClass=${args.suffixClass}
    .trendClass=${args.trendClass}
    .descriptionClass=${args.descriptionClass}
    >${icon ?? ''}</empty-tortilla-statistic
  >
`;

/**
 * Bare by design: a label above a figure, with no styles. The figure is a number, formatted with `Intl.NumberFormat` in the
 * page's language — set `locale` (try `de-DE`) or `numberFormat` to change it. A string value
 * would be shown exactly as given.
 */
export const Default: Story = {
  args: { label: 'Monthly revenue', value: 84204, valuePrefix: '$' },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="figure"]')).toHaveTextContent('84,204');
  }),
};

export const WithTrend: Story = {
  name: 'With a trend',
  args: {
    label: 'Monthly revenue',
    value: 84204,
    valuePrefix: '$',
    trend: 'up',
    trendValue: '12.4%',
    description: 'compared with last month',
  },
  render: (args) => render(args, html`<span slot="trend-icon">▲</span>`),
  play: inTestRunner(async ({ canvasElement }) => {
    // The direction is spoken, not merely coloured.
    expect(canvasElement.querySelector('[data-part="trend"]')).toHaveTextContent('Increased by');
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// Two KPI cards: the first is bound to the controls (a rise), the second is fixed context (a
// fall), so both trend states show. The arrow is an icon in the `trend-icon` slot; the
// direction is also spoken (`trendLabel`) and keyed in colour off the published state.

const SECOND_CARD = {
  label: 'Active users',
  value: 1204,
  trend: 'down',
  trendValue: '3.1%',
  description: 'compared with last month',
};

const trendIcon = (dir: 'up' | 'down') =>
  html`<empty-tortilla-icon
    slot="trend-icon"
    icon=${dir === 'up' ? 'lucide:trending-up' : 'lucide:trending-down'}
    size="14"
  ></empty-tortilla-icon>`;

const styledPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const trends = canvasElement.querySelectorAll<HTMLElement>('[data-part="trend"]');
  expect(canvasElement.querySelector('[data-part="label"]')).toHaveTextContent('Monthly revenue');
  expect(trends[0]).toHaveAttribute('data-state', 'up');
  expect(trends[1]).toHaveAttribute('data-state', 'down');
  expect(trends[1]).toHaveTextContent('Decreased by');
};

const STYLED_ARGS = {
  label: 'Monthly revenue',
  value: 84204,
  valuePrefix: '$',
  trend: 'up',
  trendValue: '12.4%',
  description: 'compared with last month',
};

const TW_STAT = {
  outerClass: 'w-[240px] max-w-full rounded-lg border border-line bg-surface p-4 shadow-sm',
  labelClass: 'text-xs font-medium uppercase tracking-wide text-fg-subtle',
  valueClass: 'mt-1 flex items-baseline text-2xl font-semibold tracking-tight text-fg',
  prefixClass: 'me-0.5 text-base font-normal text-fg-subtle',
  // Keyed off the published state, so the same class string serves every direction. The
  // icon's wrapper is a flex box and the icon a block, so the arrow centres on the figure.
  trendClass:
    'mt-1.5 flex w-fit items-center gap-1 text-xs font-medium tabular-nums text-fg-muted data-[state=up]:text-success-fg data-[state=down]:text-danger-fg [&_[data-part=trend-icon]]:flex [&_svg]:block',
  descriptionClass: 'mt-1 text-xs text-fg-subtle',
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { ...STYLED_ARGS, ...TW_STAT },
  render: (args) => html`
    <div class="flex flex-wrap gap-4 font-sans">
      ${render(args, trendIcon('up'))}
      <empty-tortilla-statistic
        label=${SECOND_CARD.label}
        .value=${SECOND_CARD.value}
        trend=${SECOND_CARD.trend}
        trend-value=${SECOND_CARD.trendValue}
        description=${SECOND_CARD.description}
        outer-class=${TW_STAT.outerClass}
        label-class=${TW_STAT.labelClass}
        value-class=${TW_STAT.valueClass}
        trend-class=${TW_STAT.trendClass}
        description-class=${TW_STAT.descriptionClass}
        >${trendIcon('down')}</empty-tortilla-statistic
      >
    </div>
  `,
  play: inTestRunner(styledPlay),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: STYLED_ARGS,
  render: (args) => html`
    <style>
      .css-stat-demo {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      /* Matched by component-name, so the rule cannot reach the icon composed inside. */
      .css-stat-demo [data-empty-tortilla-component-name='statistic'] {
        box-sizing: border-box;
        width: 240px;
        max-inline-size: 100%;
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .css-stat-demo [data-part='label'] {
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        text-transform: uppercase;
        letter-spacing: 0.025em;
        color: var(--demo-fg-subtle);
      }
      .css-stat-demo [data-part='value'] {
        margin-top: 4px;
        display: flex;
        align-items: baseline;
        font-size: 24px;
        line-height: 32px;
        font-weight: 600;
        letter-spacing: -0.025em;
        color: var(--demo-fg);
      }
      .css-stat-demo [data-part='prefix'] {
        margin-inline-end: 2px;
        font-size: 16px;
        line-height: 24px;
        font-weight: 400;
        color: var(--demo-fg-subtle);
      }
      .css-stat-demo [data-part='trend'] {
        margin-top: 6px;
        display: flex;
        width: fit-content;
        align-items: center;
        gap: 4px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg-muted);
      }
      /* The icon's wrapper is a flex box and the icon a block, so the arrow centres on the figure. */
      .css-stat-demo [data-part='trend-icon'] {
        display: flex;
      }
      .css-stat-demo [data-part='trend-icon'] svg {
        display: block;
      }
      /* Keyed off the published state rather than a colour hard-coded per story. */
      .css-stat-demo [data-part='trend'][data-state='up'] {
        color: var(--demo-success-fg);
      }
      .css-stat-demo [data-part='trend'][data-state='down'] {
        color: var(--demo-danger-fg);
      }
      .css-stat-demo [data-part='description'] {
        margin-top: 4px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
    </style>
    <div class="css-stat-demo">
      ${render(args, trendIcon('up'))}
      <empty-tortilla-statistic
        label=${SECOND_CARD.label}
        .value=${SECOND_CARD.value}
        trend=${SECOND_CARD.trend}
        trend-value=${SECOND_CARD.trendValue}
        description=${SECOND_CARD.description}
        >${trendIcon('down')}</empty-tortilla-statistic
      >
    </div>
  `,
  play: inTestRunner(styledPlay),
};

// ── Formatted ───────────────────────────────────────────────────────────────

/**
 * A numeric value goes through `Intl.NumberFormat`: the locale and the options are props, so a
 * currency, a percentage or a compact figure needs no formatter of your own. Here, euros in
 * German.
 */
export const Formatted: Story = {
  args: {
    label: 'Annual recurring revenue',
    value: 1284920.5,
    locale: 'de-DE',
    numberFormat: { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 },
    trend: 'up',
    trendValue: '8.1%',
  },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const figure = canvasElement.querySelector('[data-part="figure"]')!;
    await waitFor(() => expect(figure.textContent!.replace(/\s/g, ' ')).toContain('1.284.921 €'));
  }),
};
