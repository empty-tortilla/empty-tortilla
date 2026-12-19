import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Rating',
  component: 'empty-tortilla-rating',
  tags: ['autodocs'],
  args: {
    errorLive: 'polite',
    disabled: false,
    emptyValueText: 'No rating',
    invalid: false,
    max: 5,
    readonly: false,
    required: false,
    requiredMessage: 'Choose a rating',
    requiredText: 'Required',
    valueText: '{value} out of {max} stars',
  },
  argTypes: {
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    numberFormat: { control: 'object' },
    locale: { control: 'text' },
    value: { control: 'number' },
    defaultValue: { control: 'number' },
    max: { control: 'number' },
    readonly: { control: 'boolean' },
    disabled: { control: 'boolean' },
    label: { control: 'text' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    required: { control: 'boolean' },
    requiredMessage: { control: 'text' },
    requiredText: { control: 'text' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    starsClass: { control: 'text' },
    itemClass: { control: 'text' },
    valueText: { control: 'text' },
    emptyValueText: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    invalid: { control: 'boolean' },
    name: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderRating = (args: Record<string, any>) => html`
  <empty-tortilla-rating
    .errorLive=${args.errorLive ?? 'polite'}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .max=${args.max ?? 5}
    ?readonly=${Boolean(args.readonly)}
    ?disabled=${Boolean(args.disabled)}
    .label=${args.label}
    .ariaLabel=${args.ariaLabel}
    .ariaLabelledby=${args.ariaLabelledby}
    ?required=${Boolean(args.required)}
    .requiredMessage=${args.requiredMessage ?? 'Choose a rating'}
    .requiredText=${args.requiredText ?? 'Required'}
    .outerClass=${args.outerClass}
    .locale=${args.locale}
    .numberFormat=${args.numberFormat}
    .labelClass=${args.labelClass}
    .starsClass=${args.starsClass}
    .itemClass=${args.itemClass}
    .valueText=${args.valueText ?? '{value} out of {max} stars'}
    .emptyValueText=${args.emptyValueText ?? 'No rating'}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .invalid=${Boolean(args.invalid)}
    .name=${args.name}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
  ></empty-tortilla-rating>
`;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: the component's own star glyphs inside a `role="slider"`, all alike until a
 * stylesheet fills the chosen ones; click a star or use the arrow keys to rate.
 */
export const Default: Story = {
  args: { ariaLabel: 'Rating', max: 5 },
  render: renderRating,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('slider')).toBeInTheDocument();
  }),
};

// ── With value ─────────────────────────────────────────────────────────────

/** Three of five stars filled through `defaultValue`. Click a star or use the arrow keys to change it. */
export const WithValue: Story = {
  name: 'Partial (3 of 5)',
  parameters: { stateMarks: true },
  args: { ariaLabel: 'Rating', defaultValue: 3 },
  render: renderRating,
  play: inTestRunner(async ({ canvasElement }) => {
    const slider = canvasElement.querySelector('[data-part="stars"]')!;
    expect(slider.getAttribute('aria-valuenow')).toBe('3');
  }),
};

// ── Full ───────────────────────────────────────────────────────────────────

/** Every star filled. */
export const Full: Story = {
  name: 'Full (5 of 5)',
  parameters: { stateMarks: true },
  args: { ariaLabel: 'Rating', defaultValue: 5 },
  render: renderRating,
};

// ── With label ─────────────────────────────────────────────────────────────

export const WithLabel: Story = {
  name: 'With label',
  args: { label: 'Quality', defaultValue: 4 },
  render: renderRating,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Quality')).toBeInTheDocument();
  }),
};

// ── Required ───────────────────────────────────────────────────────────────

/**
 * Required: the label shows its marker, the stars read "Required" in their description, and a
 * form will not submit until a star is chosen (`requiredMessage` is the message).
 */
export const Required: Story = {
  args: { label: 'Rate your stay', required: true },
  render: renderRating,
  play: inTestRunner(async ({ canvasElement }) => {
    const slider = within(canvasElement).getByRole('slider', { name: 'Rate your stay' });
    expect(slider).toHaveAccessibleDescription('Required');
    const host = canvasElement.querySelector('empty-tortilla-rating') as unknown as {
      checkValidity(): boolean;
    };
    expect(host.checkValidity()).toBe(false);
  }),
};

// ── Readonly ───────────────────────────────────────────────────────────────

/** Read-only, not disabled: the stars stay focusable and announce 3 of 5, but clicks and keys do not change it. */
export const Readonly: Story = {
  parameters: { stateMarks: true },
  args: { ariaLabel: 'Rating', defaultValue: 3, readonly: true },
  render: renderRating,
};

// ── Disabled ───────────────────────────────────────────────────────────────

/** Disabled: faded, out of the Tab order, and the 3 of 5 cannot be changed. */
export const Disabled: Story = {
  parameters: { stateMarks: true },
  args: { ariaLabel: 'Rating', defaultValue: 3, disabled: true },
  render: renderRating,
};

// ── Custom max ─────────────────────────────────────────────────────────────

/** `max` sets the number of stars: seven of ten filled here. */
export const CustomMax: Story = {
  name: 'Custom max (10 stars)',
  parameters: { stateMarks: true },
  args: { ariaLabel: 'Rating', max: 10, defaultValue: 7 },
  render: renderRating,
};

// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Quality',
    defaultValue: 3,
    // The composed field is the stack: label, stars, helper and error, 6px apart.
    outerClass:
      '[&_[data-empty-tortilla-component-name=field]]:flex [&_[data-empty-tortilla-component-name=field]]:flex-col [&_[data-empty-tortilla-component-name=field]]:items-start [&_[data-empty-tortilla-component-name=field]]:gap-1.5',
    labelClass: 'text-sm font-medium text-fg',
    // As wide as the stars, so the focus outline hugs them.
    starsClass:
      'flex w-fit max-w-full flex-wrap gap-0.5 cursor-pointer rounded-sm outline-hidden focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
    // The component renders the same filled glyph for every position, so an empty
    // star has to be *drawn* as an outline: transparent fill plus a text stroke in the
    // theme's control edge. Colouring it grey instead reads as five solid stars in two
    // shades rather than three of five. The padding and min width grow each star's hit area
    // to 24 x 28px.
    itemClass:
      'inline-block min-w-6 p-0.5 text-center text-2xl leading-none motion-safe:transition-colors [&[data-state=empty]]:text-transparent [&[data-state=empty]]:[-webkit-text-stroke:1.5px_var(--color-line-strong)] [&[data-state=filled]]:text-warning',
  },
  render: renderRating,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Quality')).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { label: 'Quality', defaultValue: 3 },
  render: (args) => html`
    <style>
      /* The line box the inline label sits in, as the Tailwind twin gets it from preflight. */
      .css-rating {
        line-height: 1.5;
      }
      /* The composed field is the stack: label, stars, helper and error, 6px apart. */
      .css-rating [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 6px;
      }
      .css-rating [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      /* As wide as the stars, so the focus outline hugs them. */
      .css-rating [data-part='stars'] {
        display: flex;
        inline-size: fit-content;
        max-inline-size: 100%;
        flex-wrap: wrap;
        gap: 2px;
        border-radius: var(--demo-radius-sm);
        cursor: pointer;
        outline: 2px solid transparent;
      }
      .css-rating [data-part='stars']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-rating [data-part='stars'][aria-disabled='true'] {
        cursor: not-allowed;
        opacity: 0.5;
      }
      /* The padding and min width grow each star's hit area to 24 x 28px. */
      .css-rating [data-part='item'] {
        display: inline-block;
        box-sizing: border-box;
        min-inline-size: 24px;
        padding: 2px;
        text-align: center;
        font-size: 24px;
        line-height: 1;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-rating [data-part='item'] {
          transition: color 150ms;
        }
      }
      /* The component renders the same filled glyph at every position, so an empty
         star is drawn as an outline: transparent fill plus a stroke in the theme's
         control edge. Recolouring it grey instead reads as five solid stars in two
         shades. */
      .css-rating [data-part='item'][data-state='empty'] {
        color: transparent;
        -webkit-text-stroke: 1.5px var(--demo-line-strong);
      }
      .css-rating [data-part='item'][data-state='filled'] {
        color: var(--demo-warning);
      }
    </style>
    <div class="css-rating">${renderRating(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Quality')).toBeInTheDocument();
  }),
};

// ── Read-only summary ──────────────────────────────────────────────────────
// The display a product card or a review list header shows: small stars, read-only, next to
// the score and the number of reviews. Read-only, not disabled — the slider stays a Tab stop
// and is announced ("Average rating, 4 out of 5 stars"), only the value is locked, so the
// stars lose the pointer cursor instead of fading. Both numbers go through Intl.NumberFormat
// in the story's `locale`, like the component's own.

const REVIEW_COUNT = 1284;

const summaryNumbers = (args: Record<string, any>) => ({
  score: new Intl.NumberFormat(args.locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(args.value ?? args.defaultValue ?? 4),
  count: new Intl.NumberFormat(args.locale).format(REVIEW_COUNT),
});

const summaryPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const slider = within(canvasElement).getByRole('slider', { name: 'Average rating' });
  expect(slider).toHaveAttribute('aria-readonly', 'true');
  expect(slider).toHaveAttribute('aria-valuetext', '4 out of 5 stars');
  expect(slider).toHaveAttribute('tabindex', '0');
  expect(canvasElement.querySelectorAll('[data-part="item"][data-state="filled"]')).toHaveLength(4);
};

export const TailwindReadonlySummary: Story = {
  name: 'Tailwind — Read-only summary',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Average rating',
    defaultValue: 4,
    readonly: true,
    locale: 'en-US',
    outerClass: 'inline-flex',
    starsClass:
      'flex min-h-6 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    // 18px stars: their ink is the height of the score's digits, and on a shared baseline
    // the two centre on one line whatever font draws the star glyph.
    itemClass:
      'inline-block text-lg leading-none [&[data-state=empty]]:text-transparent [&[data-state=empty]]:[-webkit-text-stroke:1px_var(--color-line-strong)] [&[data-state=filled]]:text-warning',
  },
  render: (args) => {
    const { score, count } = summaryNumbers(args);
    return html`
      <div class="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
        ${renderRating(args)}
        <span class="font-semibold text-fg">${score}</span>
        <span class="text-fg-muted">(${count} reviews)</span>
      </div>
    `;
  },
  play: inTestRunner(summaryPlay),
};

export const CSSReadonlySummary: Story = {
  name: 'CSS — Read-only summary',
  parameters: { tailwind: false },
  args: {
    ariaLabel: 'Average rating',
    defaultValue: 4,
    readonly: true,
    locale: 'en-US',
  },
  render: (args) => {
    const { score, count } = summaryNumbers(args);
    return html`
      <style>
        /* One baseline for the stars and the numbers: see the Tailwind twin. */
        .css-rating-summary {
          display: flex;
          flex-wrap: wrap;
          align-items: baseline;
          gap: 4px 8px;
          font-size: 14px;
          line-height: 20px;
        }
        .css-rating-summary [data-empty-tortilla-component-name='rating'] {
          display: inline-flex;
        }
        .css-rating-summary [data-part='stars'] {
          display: flex;
          align-items: center;
          min-block-size: 24px;
          border-radius: var(--demo-radius-sm);
        }
        .css-rating-summary [data-part='stars']:focus-visible {
          outline: 2px solid var(--demo-ring);
          outline-offset: 2px;
        }
        .css-rating-summary [data-part='item'] {
          display: inline-block;
          font-size: 18px;
          line-height: 1;
        }
        /* An empty star is drawn as an outline, as in CSS — Styled. */
        .css-rating-summary [data-part='item'][data-state='empty'] {
          color: transparent;
          -webkit-text-stroke: 1px var(--demo-line-strong);
        }
        .css-rating-summary [data-part='item'][data-state='filled'] {
          color: var(--demo-warning);
        }
        .css-rating-summary-score {
          font-weight: 600;
          color: var(--demo-fg);
        }
        .css-rating-summary-count {
          color: var(--demo-fg-muted);
        }
      </style>
      <div class="css-rating-summary">
        ${renderRating(args)}
        <span class="css-rating-summary-score">${score}</span>
        <span class="css-rating-summary-count">(${count} reviews)</span>
      </div>
    `;
  },
  play: inTestRunner(summaryPlay),
};
