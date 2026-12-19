import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The step on its own panel: the first of three steps is bound to args, the other two are
// fixed context. Styled pairs live in the stepper's own stories.
const meta: Meta = {
  title: 'Navigation/StepperItem',
  component: 'empty-tortilla-stepper-item',
  tags: ['autodocs'],
  args: {
    value: 'cart',
    label: 'Cart',
    description: 'Review your items',
  },
  argTypes: {
    value: { control: 'text' },
    label: { control: 'text' },
    description: { control: 'text' },
    disabled: { control: 'boolean' },
    outerClass: { control: 'text' },
    itemClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Bare by design: three steps with no classes and no stylesheet, so each step is a plain button
 * with its label and description. Which one is current shows only in the DOM.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-stepper aria-label="Checkout">
      <empty-tortilla-stepper-item
        .value=${args.value}
        .label=${args.label}
        .description=${args.description}
        .disabled=${args.disabled}
        .outerClass=${args.outerClass}
        .itemClass=${args.itemClass}
      ></empty-tortilla-stepper-item>
      <empty-tortilla-stepper-item value="shipping" label="Shipping"></empty-tortilla-stepper-item>
      <empty-tortilla-stepper-item value="payment" label="Payment"></empty-tortilla-stepper-item>
    </empty-tortilla-stepper>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText(args.label)).toBeInTheDocument();
    expect(canvas.getByText(args.description)).toBeInTheDocument();
  }),
};

// ── Styled: Tailwind / CSS pairs ───────────────────────────────────────────
// The step's own parts in the design of the stepper's styled pairs: the steps joined by a line
// from indicator to indicator, the text centred under each. The `separator` part is the line
// to the next step; the stepper sets its `data-state` to `completed` once this step is behind
// the current one (disabled or not), and it is drawn in the accent, the rest neutral. A done
// step is filled with a check, the current one has an accent ring and halo, an upcoming one a
// neutral ring, a disabled one a dashed, faded ring. The first step is bound to args (try
// `disabled`: its ring goes dashed, the line after it stays the accent), the other two are
// fixed context with the same classes; the stepper starts on its second step. On a narrow
// screen only the current step keeps its text on screen; the others stay in the accessibility
// tree.

const STEPS: Array<[string, string, string, string]> = [
  ['shipping', 'Shipping', 'Address and speed', 'lucide:truck'],
  ['payment', 'Payment', 'Card or wallet', 'lucide:credit-card'],
];

const indicator = (glyph?: string) =>
  glyph
    ? html`<empty-tortilla-icon slot="indicator" icon=${glyph} .size=${16}></empty-tortilla-icon>`
    : nothing;

/** The stepper with its first step bound to args; `icons` fills each step's indicator slot. */
const renderSteps = (
  args: Record<string, any>,
  cls: { stepper?: string; item?: string; button?: string } = {},
  icons = false,
) => html`
  <empty-tortilla-stepper aria-label="Checkout" .defaultStep=${1} .outerClass=${cls.stepper}>
    <empty-tortilla-stepper-item
      .value=${args.value}
      .label=${args.label}
      .description=${args.description}
      .disabled=${args.disabled}
      .outerClass=${args.outerClass}
      .itemClass=${args.itemClass}
      >${indicator(icons ? 'lucide:shopping-cart' : undefined)}</empty-tortilla-stepper-item
    >
    ${STEPS.map(
      ([value, label, description, glyph]) => html`
        <empty-tortilla-stepper-item
          value=${value}
          label=${label}
          description=${description}
          outer-class=${cls.item ?? ''}
          item-class=${cls.button ?? ''}
          >${indicator(icons ? glyph : undefined)}</empty-tortilla-stepper-item
        >
      `,
    )}
  </empty-tortilla-stepper>
`;

const stepsPlay = async ({ canvasElement, args }: { canvasElement: HTMLElement; args: any }) => {
  const buttons = canvasElement.querySelectorAll<HTMLButtonElement>('[data-part="item"]');
  const lines = canvasElement.querySelectorAll<HTMLElement>('[data-part="separator"]');
  await waitFor(() => expect(buttons[1]).toHaveAttribute('data-state', 'active'));
  expect(buttons[0]).toHaveAttribute('data-state', 'completed');
  expect(within(buttons[0]).getByText(args.label)).toBeInTheDocument();
  // The line after the done first step is the accent; the one after the current step is not.
  expect(lines[0]).toHaveAttribute('data-state', 'completed');
  expect(lines[1]).toHaveAttribute('data-state', 'upcoming');
  await waitFor(() =>
    expect(getComputedStyle(lines[0]).backgroundColor).not.toBe(
      getComputedStyle(lines[1]).backgroundColor,
    ),
  );
  await userEvent.click(buttons[2]);
  await waitFor(() => expect(buttons[2]).toHaveAttribute('data-state', 'active'));
  expect(lines[1]).toHaveAttribute('data-state', 'completed');
};

// Tailwind: the list, each orientation's geometry and the line's place ride on the stepper's
// class; the step's wrapper and line, and the button with its indicator, text and states, are
// utilities on each step's parts.
const TW_STEPPER =
  'block font-sans [&_[data-part=list]]:m-0 [&_[data-part=list]]:flex [&_[data-part=list]]:p-0 [&_[data-part=list]]:[counter-reset:step] [&_empty-tortilla-stepper-item:last-child_[data-part=separator]]:hidden data-[orientation=horizontal]:[&_empty-tortilla-stepper-item]:min-w-0 data-[orientation=horizontal]:[&_empty-tortilla-stepper-item]:flex-[1_1_0] data-[orientation=horizontal]:[&_[data-empty-tortilla-component-name=stepper-item]]:flex data-[orientation=horizontal]:[&_[data-empty-tortilla-component-name=stepper-item]]:justify-center data-[orientation=horizontal]:[&_[data-part=item]]:flex-col data-[orientation=horizontal]:[&_[data-part=item]]:items-center data-[orientation=horizontal]:[&_[data-part=item]]:gap-2 data-[orientation=horizontal]:[&_[data-part=item]]:px-2 data-[orientation=horizontal]:[&_[data-part=item]]:text-center data-[orientation=horizontal]:[&_[data-part=content]]:items-center data-[orientation=horizontal]:[&_[data-part=separator]]:top-[19px] data-[orientation=horizontal]:[&_[data-part=separator]]:h-0.5 data-[orientation=horizontal]:[&_[data-part=separator]]:start-[calc(50%+22px)] data-[orientation=horizontal]:[&_[data-part=separator]]:end-[calc(-50%+22px)] max-[480px]:data-[orientation=horizontal]:[&_[data-part=item]:not([data-state=active])_[data-part=content]]:sr-only data-[orientation=vertical]:[&_[data-part=list]]:flex-col data-[orientation=vertical]:[&_empty-tortilla-stepper-item:not(:last-child)_[data-empty-tortilla-component-name=stepper-item]]:pb-6 data-[orientation=vertical]:[&_[data-part=content]]:pt-1.5 data-[orientation=vertical]:[&_[data-part=separator]]:top-[42px] data-[orientation=vertical]:[&_[data-part=separator]]:bottom-0.5 data-[orientation=vertical]:[&_[data-part=separator]]:start-[19px] data-[orientation=vertical]:[&_[data-part=separator]]:w-0.5';
const TW_ITEM =
  'relative [&>[data-part=separator]]:pointer-events-none [&>[data-part=separator]]:absolute [&>[data-part=separator]]:rounded-full [&>[data-part=separator]]:bg-line [&>[data-part=separator][data-state=completed]]:bg-accent motion-safe:[&>[data-part=separator]]:transition-colors';
const TW_BUTTON_BASE =
  'flex max-w-full cursor-pointer gap-3 rounded-md border-0 bg-transparent p-1 text-start font-[inherit] text-fg-muted enabled:hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed [&_[data-part=indicator]]:grid [&_[data-part=indicator]]:size-8 [&_[data-part=indicator]]:shrink-0 [&_[data-part=indicator]]:place-items-center [&_[data-part=indicator]]:rounded-full [&_[data-part=indicator]]:border-2 [&_[data-part=indicator]]:border-solid [&_[data-part=indicator]]:border-line-strong [&_[data-part=indicator]]:bg-surface [&_[data-part=indicator]]:text-[13px] [&_[data-part=indicator]]:leading-none [&_[data-part=indicator]]:font-semibold [&_[data-part=indicator]]:text-fg-muted [&_[data-part=indicator]]:[counter-increment:step] motion-safe:[&_[data-part=indicator]]:transition-[background-color,border-color,box-shadow] [&_[data-part=content]]:flex [&_[data-part=content]]:flex-col [&_[data-part=content]]:gap-0.5 [&_[data-part=label]]:text-sm [&_[data-part=label]]:leading-5 [&_[data-part=label]]:font-medium [&_[data-part=description]]:text-xs [&_[data-part=description]]:leading-4 [&_[data-part=description]]:text-fg-subtle data-[state=upcoming]:enabled:hover:[&_[data-part=indicator]]:border-fg-muted data-[state=upcoming]:enabled:hover:[&_[data-part=indicator]]:text-fg data-[state=active]:text-fg data-[state=active]:[&_[data-part=indicator]]:border-accent data-[state=active]:[&_[data-part=indicator]]:text-accent-fg data-[state=active]:[&_[data-part=indicator]]:ring-4 data-[state=active]:[&_[data-part=indicator]]:ring-accent-soft data-[state=completed]:text-fg data-[state=completed]:[&_[data-part=indicator]]:border-accent data-[state=completed]:[&_[data-part=indicator]]:bg-accent data-[state=completed]:[&_[data-part=indicator]]:text-on-accent data-[state=completed]:[&_[data-part=indicator]]:before:-mt-[3px] data-[state=completed]:[&_[data-part=indicator]]:before:h-[11px] data-[state=completed]:[&_[data-part=indicator]]:before:w-[6px] data-[state=completed]:[&_[data-part=indicator]]:before:rotate-45 data-[state=completed]:[&_[data-part=indicator]]:before:border-solid data-[state=completed]:[&_[data-part=indicator]]:before:border-current data-[state=completed]:[&_[data-part=indicator]]:before:[border-width:0_2px_2px_0] data-[state=completed]:[&_[data-part=indicator]]:before:content-[""] data-[state=disabled]:text-fg-disabled data-[state=disabled]:[&_[data-part=indicator]]:border-dashed data-[state=disabled]:[&_[data-part=indicator]]:border-fg-disabled data-[state=disabled]:[&_[data-part=indicator]]:bg-subtle data-[state=disabled]:[&_[data-part=indicator]]:text-fg-disabled data-[state=disabled]:[&_[data-part=description]]:text-fg-disabled';
/** Numbers: a counter in the empty indicator. */
const TW_BUTTON = `${TW_BUTTON_BASE} [&:not([data-state=completed])_[data-part=indicator]]:before:content-[counter(step)]`;
/** Icons: the slotted icon, swapped for the check once the step is done. */
const TW_BUTTON_ICONS = `${TW_BUTTON_BASE} data-[state=completed]:[&_[data-part=indicator]>*]:hidden`;

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { outerClass: TW_ITEM, itemClass: TW_BUTTON },
  render: (args) => html`
    <div class="w-full max-w-xl">
      ${renderSteps(args, { stepper: TW_STEPPER, item: TW_ITEM, button: TW_BUTTON })}
    </div>
  `,
  play: inTestRunner(stepsPlay),
};

/** The same design as plain CSS; `.numbers` adds the counter, `.icons` the swap. */
const CSS_STEP_RULES = html`
  <style>
    .steps-css {
      font-family: ui-sans-serif, system-ui, sans-serif;
    }
    .steps-css [data-part='list'] {
      display: flex;
      margin: 0;
      padding: 0;
      counter-reset: step;
    }
    .steps-css [data-empty-tortilla-component-name='stepper-item'] {
      position: relative;
    }
    .steps-css [data-part='item'] {
      display: flex;
      gap: 12px;
      max-width: 100%;
      margin: 0;
      padding: 4px;
      border: 0;
      border-radius: var(--demo-radius);
      background: none;
      color: var(--demo-fg-muted);
      font: inherit;
      text-align: start;
      cursor: pointer;
    }
    .steps-css [data-part='item']:enabled:hover {
      color: var(--demo-fg);
    }
    .steps-css [data-part='item']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .steps-css [data-part='item']:disabled {
      cursor: not-allowed;
    }
    .steps-css [data-part='indicator'] {
      display: grid;
      flex-shrink: 0;
      place-items: center;
      box-sizing: border-box;
      width: 32px;
      height: 32px;
      border: 2px solid var(--demo-line-strong);
      border-radius: 9999px;
      background: var(--demo-surface);
      color: var(--demo-fg-muted);
      font-size: 13px;
      line-height: 1;
      font-weight: 600;
      counter-increment: step;
    }
    /* Numbers: a counter in the empty indicator. */
    .steps-css.numbers
      [data-part='item']:not([data-state='completed'])
      [data-part='indicator']::before {
      content: counter(step);
    }
    /* A slotted icon is a block, so no line box nudges it off the middle. */
    .steps-css [data-part='indicator'] svg {
      display: block;
    }
    /* Icons: the slotted icon, swapped for the check once the step is done. */
    .steps-css.icons [data-part='item'][data-state='completed'] [data-part='indicator'] > * {
      display: none;
    }
    .steps-css [data-part='content'] {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .steps-css [data-part='label'] {
      font-size: 14px;
      line-height: 20px;
      font-weight: 500;
    }
    .steps-css [data-part='description'] {
      font-size: 12px;
      line-height: 16px;
      color: var(--demo-fg-subtle);
    }
    /* The line to the next step: neutral, the accent once the step before it is done. */
    .steps-css [data-part='separator'] {
      position: absolute;
      border-radius: 9999px;
      background: var(--demo-line);
      pointer-events: none;
    }
    .steps-css [data-part='separator'][data-state='completed'] {
      background: var(--demo-accent);
    }
    .steps-css empty-tortilla-stepper-item:last-child [data-part='separator'] {
      display: none;
    }
    @media (prefers-reduced-motion: no-preference) {
      .steps-css [data-part='indicator'] {
        transition-property: background-color, border-color, box-shadow;
        transition-duration: 150ms;
      }
      .steps-css [data-part='separator'] {
        transition: background-color 150ms;
      }
    }
    /* The four states. */
    .steps-css [data-part='item'][data-state='upcoming']:enabled:hover [data-part='indicator'] {
      border-color: var(--demo-fg-muted);
      color: var(--demo-fg);
    }
    .steps-css [data-part='item'][data-state='active'] {
      color: var(--demo-fg);
    }
    .steps-css [data-part='item'][data-state='active'] [data-part='indicator'] {
      border-color: var(--demo-accent);
      color: var(--demo-accent-fg);
      box-shadow: 0 0 0 4px var(--demo-accent-soft);
    }
    .steps-css [data-part='item'][data-state='completed'] {
      color: var(--demo-fg);
    }
    .steps-css [data-part='item'][data-state='completed'] [data-part='indicator'] {
      border-color: var(--demo-accent);
      background: var(--demo-accent);
      color: var(--demo-on-accent);
    }
    .steps-css [data-part='item'][data-state='completed'] [data-part='indicator']::before {
      content: '';
      box-sizing: border-box;
      width: 6px;
      height: 11px;
      margin-top: -3px;
      border: solid currentColor;
      border-width: 0 2px 2px 0;
      transform: rotate(45deg);
    }
    .steps-css [data-part='item'][data-state='disabled'] {
      color: var(--demo-fg-disabled);
    }
    .steps-css [data-part='item'][data-state='disabled'] [data-part='indicator'] {
      border-style: dashed;
      border-color: var(--demo-fg-disabled);
      background: var(--demo-subtle);
      color: var(--demo-fg-disabled);
    }
    .steps-css [data-part='item'][data-state='disabled'] [data-part='description'] {
      color: var(--demo-fg-disabled);
    }
    /* Horizontal: the text under its indicator, the line from indicator to indicator. */
    .steps-css [data-orientation='horizontal'] empty-tortilla-stepper-item {
      flex: 1 1 0;
      min-width: 0;
    }
    .steps-css [data-orientation='horizontal'] [data-empty-tortilla-component-name='stepper-item'] {
      display: flex;
      justify-content: center;
    }
    .steps-css [data-orientation='horizontal'] [data-part='item'] {
      flex-direction: column;
      align-items: center;
      gap: 8px;
      padding-inline: 8px;
      text-align: center;
    }
    .steps-css [data-orientation='horizontal'] [data-part='content'] {
      align-items: center;
    }
    .steps-css [data-orientation='horizontal'] [data-part='separator'] {
      top: 19px;
      inset-inline: calc(50% + 22px) calc(-50% + 22px);
      height: 2px;
    }
    @media (width < 480px) {
      .steps-css
        [data-orientation='horizontal']
        [data-part='item']:not([data-state='active'])
        [data-part='content'] {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border-width: 0;
      }
    }
    /* Vertical: the text beside its indicator, the line down to the next one. */
    .steps-css [data-orientation='vertical'] [data-part='list'] {
      flex-direction: column;
    }
    .steps-css
      [data-orientation='vertical']
      empty-tortilla-stepper-item:not(:last-child)
      [data-empty-tortilla-component-name='stepper-item'] {
      padding-bottom: 24px;
    }
    .steps-css [data-orientation='vertical'] [data-part='content'] {
      padding-top: 6px;
    }
    .steps-css [data-orientation='vertical'] [data-part='separator'] {
      inset-block: 42px 2px;
      inset-inline-start: 19px;
      width: 2px;
    }
  </style>
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  render: (args) => html`
    ${CSS_STEP_RULES}
    <div class="steps-css numbers" style="width: 100%; max-width: 576px;">${renderSteps(args)}</div>
  `,
  play: inTestRunner(stepsPlay),
};

// ── Indicator icons (Tailwind / CSS pair) ──────────────────────────────────
// Each step fills its `indicator` slot with an icon instead of leaving it to a number; a
// finished step swaps its icon for the check, so done is a mark, not only a colour.

const iconsPlay = async (ctx: { canvasElement: HTMLElement; args: any }) => {
  await stepsPlay(ctx);
  const first = ctx.canvasElement.querySelector('[data-part="item"]')!;
  const icon = first.querySelector<HTMLElement>('[data-part="indicator"] > *')!;
  expect(getComputedStyle(icon).display).toBe('none');
};

export const TailwindIndicatorIcons: Story = {
  name: 'Tailwind — Indicator icons',
  parameters: { tailwind: true },
  args: { outerClass: TW_ITEM, itemClass: TW_BUTTON_ICONS },
  render: (args) => html`
    <div class="w-full max-w-xl">
      ${renderSteps(args, { stepper: TW_STEPPER, item: TW_ITEM, button: TW_BUTTON_ICONS }, true)}
    </div>
  `,
  play: inTestRunner(iconsPlay),
};

export const CSSIndicatorIcons: Story = {
  name: 'CSS — Indicator icons',
  parameters: { tailwind: false },
  render: (args) => html`
    ${CSS_STEP_RULES}
    <div class="steps-css icons" style="width: 100%; max-width: 576px;">
      ${renderSteps(args, {}, true)}
    </div>
  `,
  play: inTestRunner(iconsPlay),
};
