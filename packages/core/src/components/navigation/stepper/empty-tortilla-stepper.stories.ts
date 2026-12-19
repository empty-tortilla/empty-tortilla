import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, render as litRender } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Navigation/Stepper',
  component: 'empty-tortilla-stepper',
  tags: ['autodocs'],
  args: {
    linear: false,
    orientation: 'horizontal',
    completedLabel: 'Completed',
    onEmptyTortillaStepperChange: fn(),
  },
  argTypes: {
    orientation: { control: 'select', options: ['horizontal', 'vertical'] },
    step: { control: 'number' },
    defaultStep: { control: 'number' },
    ariaLabel: { control: 'text' },
    completedLabel: { control: 'text' },
    linear: { control: 'boolean' },
    outerClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// ── Default ────────────────────────────────────────────────────────────────────

/**
 * Bare by design: four steps with no classes and no stylesheet, so they are plain buttons in a
 * list. Which one is current shows only in `data-state` and `aria-current`.
 */
export const Default: Story = {
  args: { ariaLabel: 'Checkout' },
  render: (args) => html`
    <empty-tortilla-stepper
      .ariaLabel=${args.ariaLabel}
      .completedLabel=${args.completedLabel ?? 'Completed'}
      .step=${args.step}
      .defaultStep=${args.defaultStep}
      .orientation=${args.orientation}
      ?linear=${Boolean(args.linear)}
      .outerClass=${args.outerClass}
      @emptyTortillaStepperChange="${args.onEmptyTortillaStepperChange}"
    >
      <empty-tortilla-stepper-item value="cart" label="Cart"></empty-tortilla-stepper-item>
      <empty-tortilla-stepper-item value="shipping" label="Shipping"></empty-tortilla-stepper-item>
      <empty-tortilla-stepper-item value="payment" label="Payment"></empty-tortilla-stepper-item>
      <empty-tortilla-stepper-item value="confirm" label="Confirm"></empty-tortilla-stepper-item>
    </empty-tortilla-stepper>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const buttons = canvasElement.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
    await userEvent.click(buttons[1]);
    expect(args.onEmptyTortillaStepperChange).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(buttons[1].getAttribute('data-state')).toBe('active');
    });
  }),
};

// ── With Descriptions ──────────────────────────────────────────────────────────

export const WithDescriptions: Story = {
  args: { ariaLabel: 'Registration' },
  render: (args) => html`
    <empty-tortilla-stepper
      .ariaLabel=${args.ariaLabel ?? 'Registration'}
      .completedLabel=${args.completedLabel ?? 'Completed'}
      .step=${args.step}
      .defaultStep=${args.defaultStep}
      .orientation=${args.orientation}
      ?linear=${Boolean(args.linear)}
      .outerClass=${args.outerClass}
      @emptyTortillaStepperChange="${args.onEmptyTortillaStepperChange}"
    >
      <empty-tortilla-stepper-item
        value="account"
        label="Account"
        description="Create your login"
      ></empty-tortilla-stepper-item>
      <empty-tortilla-stepper-item
        value="profile"
        label="Profile"
        description="Tell us about yourself"
      ></empty-tortilla-stepper-item>
      <empty-tortilla-stepper-item
        value="billing"
        label="Billing"
        description="Enter payment details"
      ></empty-tortilla-stepper-item>
      <empty-tortilla-stepper-item
        value="done"
        label="Done"
        description="All set!"
      ></empty-tortilla-stepper-item>
    </empty-tortilla-stepper>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => {
      expect(canvasElement.querySelectorAll('[data-part="description"]')).toHaveLength(4);
    });
  }),
};

// ── Vertical ───────────────────────────────────────────────────────────────────

export const Vertical: Story = {
  args: { ariaLabel: 'Setup wizard', orientation: 'vertical' },
  render: (args) => html`
    <empty-tortilla-stepper
      .ariaLabel=${args.ariaLabel ?? 'Setup wizard'}
      .completedLabel=${args.completedLabel ?? 'Completed'}
      .step=${args.step}
      .defaultStep=${args.defaultStep}
      .orientation=${args.orientation ?? 'vertical'}
      ?linear=${Boolean(args.linear)}
      .outerClass=${args.outerClass}
      @emptyTortillaStepperChange="${args.onEmptyTortillaStepperChange}"
    >
      <empty-tortilla-stepper-item
        value="install"
        label="Install"
        description="Download and run the installer"
      ></empty-tortilla-stepper-item>
      <empty-tortilla-stepper-item
        value="configure"
        label="Configure"
        description="Set your preferences"
      ></empty-tortilla-stepper-item>
      <empty-tortilla-stepper-item
        value="activate"
        label="Activate"
        description="Enter your license key"
      ></empty-tortilla-stepper-item>
    </empty-tortilla-stepper>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-orientation="vertical"]')).not.toBeNull();
    });
  }),
};

// ── Linear ─────────────────────────────────────────────────────────────────────

export const Linear: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'In `linear` mode only completed steps and the current step are clickable. Upcoming steps are rendered as disabled buttons and unlock one at a time: press **Continue** to finish the current step and move on, or click a completed step to go back.',
      },
    },
  },
  args: { ariaLabel: 'Onboarding', linear: true, step: 1 },
  render: (args) => {
    const LAST = 3;
    type Stepper = HTMLElement & { step: number };
    const parts = (from: EventTarget | null) => {
      const root = (from as HTMLElement).closest('[data-linear-demo]')!;
      return {
        stepper: root.querySelector('empty-tortilla-stepper') as Stepper,
        next: root.querySelector<HTMLButtonElement>('[data-linear-next]')!,
      };
    };
    // The stepper is controlled: the story writes each change back to `step`, as an app would.
    const goTo = (from: EventTarget | null, step: number) => {
      const { stepper, next } = parts(from);
      stepper.step = step;
      next.disabled = step >= LAST;
    };
    const onChange = (e: CustomEvent<number>) => {
      args.onEmptyTortillaStepperChange?.(e);
      goTo(e.currentTarget, e.detail);
    };
    const onContinue = (e: Event) => {
      const { stepper } = parts(e.currentTarget);
      goTo(e.currentTarget, Math.min((stepper.step ?? 0) + 1, LAST));
    };
    const start = args.step ?? 1;
    return html`
      <div
        data-linear-demo
        style="display:flex;flex-direction:column;gap:16px;align-items:flex-start;"
      >
        <empty-tortilla-stepper
          .ariaLabel=${args.ariaLabel ?? 'Onboarding'}
          .completedLabel=${args.completedLabel ?? 'Completed'}
          .step=${start}
          .defaultStep=${args.defaultStep}
          .orientation=${args.orientation}
          ?linear=${args.linear ?? true}
          .outerClass=${args.outerClass}
          @emptyTortillaStepperChange=${onChange}
        >
          <empty-tortilla-stepper-item
            value="welcome"
            label="Welcome"
          ></empty-tortilla-stepper-item>
          <empty-tortilla-stepper-item
            value="profile"
            label="Profile"
          ></empty-tortilla-stepper-item>
          <empty-tortilla-stepper-item value="team" label="Team"></empty-tortilla-stepper-item>
          <empty-tortilla-stepper-item value="finish" label="Finish"></empty-tortilla-stepper-item>
        </empty-tortilla-stepper>
        <button type="button" data-linear-next ?disabled=${start >= LAST} @click=${onContinue}>
          Continue
        </button>
      </div>
    `;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const buttons = canvasElement.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
    await waitFor(() => {
      expect(buttons[2].disabled).toBe(true);
      expect(buttons[3].disabled).toBe(true);
    });
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Continue' }));
    await waitFor(() => {
      expect(buttons[2].disabled).toBe(false);
      expect(buttons[2].getAttribute('data-state')).toBe('active');
      expect(buttons[3].disabled).toBe(true);
    });
    await userEvent.click(buttons[0]);
    await waitFor(() => expect(buttons[0].getAttribute('data-state')).toBe('active'));
  }),
};

// ── Controlled ─────────────────────────────────────────────────────────────────

export const Controlled: Story = {
  args: { ariaLabel: 'Controlled stepper', defaultStep: 0 },
  parameters: {
    docs: {
      description: {
        story:
          'External buttons drive the active step via the `step` prop. Wire `emptyTortillaStepperChange` to update your own state.',
      },
    },
  },
  render: (args) => {
    let currentStep = args.step ?? args.defaultStep ?? 0;
    const TOTAL = 4;
    const container = document.createElement('div');

    const template = () => html`
      <div style="display:flex;flex-direction:column;gap:16px;align-items:flex-start;">
        <empty-tortilla-stepper
          .ariaLabel=${args.ariaLabel ?? 'Controlled stepper'}
          .completedLabel=${args.completedLabel ?? 'Completed'}
          .orientation=${args.orientation}
          ?linear=${Boolean(args.linear)}
          .outerClass=${args.outerClass}
          step="${currentStep}"
          @emptyTortillaStepperChange="${handleStepChange}"
          .defaultStep=${args.defaultStep}
        >
          <empty-tortilla-stepper-item
            value="details"
            label="Details"
          ></empty-tortilla-stepper-item>
          <empty-tortilla-stepper-item value="review" label="Review"></empty-tortilla-stepper-item>
          <empty-tortilla-stepper-item value="submit" label="Submit"></empty-tortilla-stepper-item>
          <empty-tortilla-stepper-item value="done" label="Done"></empty-tortilla-stepper-item>
        </empty-tortilla-stepper>
        <div style="display:flex;gap:8px;">
          <button ?disabled="${currentStep === 0}" @click="${handlePrev}">← Back</button>
          <button ?disabled="${currentStep === TOTAL - 1}" @click="${handleNext}">Next →</button>
        </div>
      </div>
    `;

    const rerender = () => litRender(template(), container);

    const handleStepChange = (e: CustomEvent<number>) => {
      args.onEmptyTortillaStepperChange?.(e);
      currentStep = e.detail;
      rerender();
    };

    const handlePrev = () => {
      if (currentStep > 0) {
        currentStep--;
        rerender();
      }
    };

    const handleNext = () => {
      if (currentStep < TOTAL - 1) {
        currentStep++;
        rerender();
      }
    };

    rerender();
    return html`${container}`;
  },
  play: inTestRunner(async ({ args, canvasElement }) => {
    const buttons = canvasElement.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
    await userEvent.click(buttons[1]);
    await waitFor(() => {
      expect(buttons[1].getAttribute('data-state')).toBe('active');
    });
    expect(args.onEmptyTortillaStepperChange).toHaveBeenCalledOnce();
  }),
};

// ── Styled: the connected steps (Tailwind / CSS pairs) ──────────────────────────
// One design for every styled stepper below, horizontal and vertical, shared by the Tailwind
// and CSS twins. The steps are joined by a line between their indicators: each step's
// `separator` part is that line, and the stepper gives it `data-state="completed"` once the
// step before it is done (disabled or not), so the travelled path is drawn in the accent and
// the rest stays neutral. Indicators show their number, or a check once the step is done:
// - completed: filled with the accent, a check;
// - current: an accent ring with a soft halo, its number in the accent, its text at full
//   contrast (the same weight as the rest, so the label never changes width);
// - upcoming: a neutral ring and number;
// - disabled: a dashed, faded ring on a subtle fill, faded text.
// Horizontal steps put the text under their indicator, centred, and the line runs from one
// indicator to the next; vertical steps put it beside, aligned with the indicator's middle,
// and the line runs down to the next indicator. Everything is keyed off the stepper's
// `data-orientation`, so the `orientation` control switches one design to the other. On a
// narrow screen a horizontal stepper keeps only the current step's text on screen; the others
// stay in the accessibility tree.

/** The list, the geometry of each orientation and the line's place: on the stepper. */
const TW_STEPPER =
  'block font-sans [&_[data-part=list]]:m-0 [&_[data-part=list]]:flex [&_[data-part=list]]:p-0 [&_[data-part=list]]:[counter-reset:step] [&_empty-tortilla-stepper-item:last-child_[data-part=separator]]:hidden data-[orientation=horizontal]:[&_empty-tortilla-stepper-item]:min-w-0 data-[orientation=horizontal]:[&_empty-tortilla-stepper-item]:flex-[1_1_0] data-[orientation=horizontal]:[&_[data-empty-tortilla-component-name=stepper-item]]:flex data-[orientation=horizontal]:[&_[data-empty-tortilla-component-name=stepper-item]]:justify-center data-[orientation=horizontal]:[&_[data-part=item]]:flex-col data-[orientation=horizontal]:[&_[data-part=item]]:items-center data-[orientation=horizontal]:[&_[data-part=item]]:gap-2 data-[orientation=horizontal]:[&_[data-part=item]]:px-2 data-[orientation=horizontal]:[&_[data-part=item]]:text-center data-[orientation=horizontal]:[&_[data-part=content]]:items-center data-[orientation=horizontal]:[&_[data-part=separator]]:top-[19px] data-[orientation=horizontal]:[&_[data-part=separator]]:h-0.5 data-[orientation=horizontal]:[&_[data-part=separator]]:start-[calc(50%+22px)] data-[orientation=horizontal]:[&_[data-part=separator]]:end-[calc(-50%+22px)] max-[480px]:data-[orientation=horizontal]:[&_[data-part=item]:not([data-state=active])_[data-part=content]]:sr-only data-[orientation=vertical]:[&_[data-part=list]]:flex-col data-[orientation=vertical]:[&_empty-tortilla-stepper-item:not(:last-child)_[data-empty-tortilla-component-name=stepper-item]]:pb-6 data-[orientation=vertical]:[&_[data-part=content]]:pt-1.5 data-[orientation=vertical]:[&_[data-part=separator]]:top-[42px] data-[orientation=vertical]:[&_[data-part=separator]]:bottom-0.5 data-[orientation=vertical]:[&_[data-part=separator]]:start-[19px] data-[orientation=vertical]:[&_[data-part=separator]]:w-0.5';
/** Each step's wrapper and its line: neutral, the accent once the step before it is done. */
const TW_ITEM =
  'relative [&>[data-part=separator]]:pointer-events-none [&>[data-part=separator]]:absolute [&>[data-part=separator]]:rounded-full [&>[data-part=separator]]:bg-line [&>[data-part=separator][data-state=completed]]:bg-accent motion-safe:[&>[data-part=separator]]:transition-colors';
/** The step button: the indicator, the text and the four states. */
const TW_BUTTON =
  'flex max-w-full cursor-pointer gap-3 rounded-md border-0 bg-transparent p-1 text-start font-[inherit] text-fg-muted enabled:hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed [&_[data-part=indicator]]:grid [&_[data-part=indicator]]:size-8 [&_[data-part=indicator]]:shrink-0 [&_[data-part=indicator]]:place-items-center [&_[data-part=indicator]]:rounded-full [&_[data-part=indicator]]:border-2 [&_[data-part=indicator]]:border-solid [&_[data-part=indicator]]:border-line-strong [&_[data-part=indicator]]:bg-surface [&_[data-part=indicator]]:text-[13px] [&_[data-part=indicator]]:leading-none [&_[data-part=indicator]]:font-semibold [&_[data-part=indicator]]:text-fg-muted [&_[data-part=indicator]]:[counter-increment:step] motion-safe:[&_[data-part=indicator]]:transition-[background-color,border-color,box-shadow] [&_[data-part=content]]:flex [&_[data-part=content]]:flex-col [&_[data-part=content]]:gap-0.5 [&_[data-part=label]]:text-sm [&_[data-part=label]]:leading-5 [&_[data-part=label]]:font-medium [&_[data-part=description]]:text-xs [&_[data-part=description]]:leading-4 [&_[data-part=description]]:text-fg-subtle data-[state=upcoming]:enabled:hover:[&_[data-part=indicator]]:border-fg-muted data-[state=upcoming]:enabled:hover:[&_[data-part=indicator]]:text-fg data-[state=active]:text-fg data-[state=active]:[&_[data-part=indicator]]:border-accent data-[state=active]:[&_[data-part=indicator]]:text-accent-fg data-[state=active]:[&_[data-part=indicator]]:ring-4 data-[state=active]:[&_[data-part=indicator]]:ring-accent-soft data-[state=completed]:text-fg data-[state=completed]:[&_[data-part=indicator]]:border-accent data-[state=completed]:[&_[data-part=indicator]]:bg-accent data-[state=completed]:[&_[data-part=indicator]]:text-on-accent data-[state=completed]:[&_[data-part=indicator]]:before:-mt-[3px] data-[state=completed]:[&_[data-part=indicator]]:before:h-[11px] data-[state=completed]:[&_[data-part=indicator]]:before:w-[6px] data-[state=completed]:[&_[data-part=indicator]]:before:rotate-45 data-[state=completed]:[&_[data-part=indicator]]:before:border-solid data-[state=completed]:[&_[data-part=indicator]]:before:border-current data-[state=completed]:[&_[data-part=indicator]]:before:[border-width:0_2px_2px_0] data-[state=completed]:[&_[data-part=indicator]]:before:content-[""] data-[state=disabled]:text-fg-disabled data-[state=disabled]:[&_[data-part=indicator]]:border-dashed data-[state=disabled]:[&_[data-part=indicator]]:border-fg-disabled data-[state=disabled]:[&_[data-part=indicator]]:bg-subtle data-[state=disabled]:[&_[data-part=indicator]]:text-fg-disabled data-[state=disabled]:[&_[data-part=description]]:text-fg-disabled [&:not([data-state=completed])_[data-part=indicator]]:before:content-[counter(step)]';

/** The same design as plain CSS, for every element under a `.steps-css` wrapper. */
const CSS_STEPS = html`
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
    .steps-css [data-part='item']:not([data-state='completed']) [data-part='indicator']::before {
      content: counter(step);
    }
    /* A slotted icon is a block, so no line box nudges it off the middle. */
    .steps-css [data-part='indicator'] svg {
      display: block;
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

// ── Styled: horizontal (Tailwind / CSS pair) ─────────────────────────────────

/** A checkout with every state on show: one step done, the current one, a disabled one. */
const CHECKOUT = [
  { value: 'cart', label: 'Cart', description: 'Three items' },
  { value: 'shipping', label: 'Shipping', description: 'Address and speed' },
  { value: 'gift', label: 'Gift wrap', description: 'Not for this order', disabled: true },
  { value: 'payment', label: 'Payment', description: 'Card or wallet' },
  { value: 'review', label: 'Review', description: 'Check and pay' },
];

/** A styled stepper over `steps`; a step's classes are the same on every step. */
const styledStepper = (
  args: Record<string, any>,
  steps: typeof CHECKOUT,
  fallbacks: { ariaLabel: string; orientation: string },
  classes: { item?: string; button?: string } = {},
) => html`
  <empty-tortilla-stepper
    .ariaLabel=${args.ariaLabel ?? fallbacks.ariaLabel}
    .completedLabel=${args.completedLabel ?? 'Completed'}
    .step=${args.step ?? 1}
    .defaultStep=${args.defaultStep}
    .orientation=${args.orientation ?? fallbacks.orientation}
    ?linear=${Boolean(args.linear)}
    .outerClass=${args.outerClass}
    @emptyTortillaStepperChange=${(e: CustomEvent<number>) => {
      args.onEmptyTortillaStepperChange?.(e);
      // `step` is set, so the stepper is controlled: a consumer mirrors the change back.
      (e.currentTarget as HTMLElement & { step?: number }).step = e.detail;
    }}
  >
    ${steps.map(
      (s) => html`
        <empty-tortilla-stepper-item
          value=${s.value}
          label=${s.label}
          description=${s.description}
          ?disabled=${Boolean(s.disabled)}
          outer-class=${classes.item ?? ''}
          item-class=${classes.button ?? ''}
        ></empty-tortilla-stepper-item>
      `,
    )}
  </empty-tortilla-stepper>
`;

/** The states and the lines between them, then a step forward moves the accent along. */
const connectedPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const buttons = canvasElement.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
  const lines = canvasElement.querySelectorAll<HTMLElement>('[data-part="separator"]');
  const states = (els: NodeListOf<HTMLElement>) =>
    Array.from(els).map((el) => el.getAttribute('data-state'));
  // The parent pushes each item's state after its own load: wait for it.
  await waitFor(() =>
    expect(states(buttons)).toEqual(['completed', 'active', 'disabled', 'upcoming', 'upcoming']),
  );
  expect(states(lines)).toEqual(['completed', 'upcoming', 'upcoming', 'upcoming', 'upcoming']);
  // The line after a done step is the accent; the one after the current step is not (once the
  // colour has eased in).
  await waitFor(() =>
    expect(getComputedStyle(lines[0]).backgroundColor).not.toBe(
      getComputedStyle(lines[1]).backgroundColor,
    ),
  );
  // The last step's line leads nowhere.
  expect(getComputedStyle(lines[4]).display).toBe('none');
  await userEvent.click(buttons[3]);
  await waitFor(() => expect(buttons[3]).toHaveAttribute('data-state', 'active'));
  // Past the disabled step: the line through it is on the done side too.
  expect(states(lines)).toEqual(['completed', 'completed', 'completed', 'upcoming', 'upcoming']);
};

/**
 * The steps joined by a line from indicator to indicator, the text centred under each. The
 * line after a finished step is the accent, the rest stays neutral; the stepper marks it with
 * `data-state="completed"` on the step's `separator` part. Done steps are filled with a check,
 * the current one has an accent ring and halo, upcoming ones a neutral ring, and a disabled
 * one a dashed, faded ring. Switch `orientation` to vertical for the same design down a
 * column.
 */
export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { ariaLabel: 'Checkout', step: 1, outerClass: TW_STEPPER },
  render: (args) => html`
    <div class="w-full max-w-3xl">
      ${styledStepper(
        args,
        CHECKOUT,
        { ariaLabel: 'Checkout', orientation: 'horizontal' },
        { item: TW_ITEM, button: TW_BUTTON },
      )}
    </div>
  `,
  play: inTestRunner(connectedPlay),
};

/**
 * The steps joined by a line from indicator to indicator, the text centred under each. The
 * line after a finished step is the accent, the rest stays neutral; the stepper marks it with
 * `data-state="completed"` on the step's `separator` part. Done steps are filled with a check,
 * the current one has an accent ring and halo, upcoming ones a neutral ring, and a disabled
 * one a dashed, faded ring. Switch `orientation` to vertical for the same design down a
 * column.
 */
export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Checkout', step: 1 },
  render: (args) => html`
    ${CSS_STEPS}
    <div class="steps-css" style="width: 100%; max-width: 768px;">
      ${styledStepper(args, CHECKOUT, { ariaLabel: 'Checkout', orientation: 'horizontal' })}
    </div>
  `,
  play: inTestRunner(connectedPlay),
};

// ── Styled: vertical (Tailwind / CSS pair) ───────────────────────────────────
// The same design with `orientation="vertical"`: the text beside each indicator, lined up
// with its middle, and the line running down to the next step's indicator.

const ONBOARDING = [
  { value: 'account', label: 'Create account', description: 'Email and password' },
  { value: 'profile', label: 'Set up profile', description: 'Name, photo and role' },
  { value: 'team', label: 'Invite your team', description: 'Up to five seats on the free plan' },
  { value: 'billing', label: 'Add billing', description: 'Only on paid plans', disabled: true },
  { value: 'done', label: 'Finish', description: 'Review and start' },
];

const verticalPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const root = canvasElement.querySelector('[data-empty-tortilla-component-name="stepper"]')!;
  expect(root).toHaveAttribute('data-orientation', 'vertical');
  const buttons = canvasElement.querySelectorAll<HTMLButtonElement>('[data-part="item"]');
  const lines = canvasElement.querySelectorAll<HTMLElement>('[data-part="separator"]');
  expect(buttons).toHaveLength(5);
  // The parent pushes each item's state after its own load: wait for it.
  await waitFor(() => expect(buttons[1]).toHaveAttribute('data-state', 'active'));
  expect(buttons[3]).toHaveAttribute('data-state', 'disabled');
  expect(within(canvasElement).getByText('Name, photo and role')).toBeInTheDocument();
  // The line runs from under the first indicator down to the second one.
  const line = lines[0].getBoundingClientRect();
  const [first, second] = [0, 1].map((i) =>
    buttons[i].querySelector('[data-part="indicator"]')!.getBoundingClientRect(),
  );
  expect(line.top).toBeGreaterThan(first.bottom);
  expect(line.bottom).toBeLessThan(second.top);
  expect(second.top - line.bottom).toBeLessThan(12);
  await userEvent.click(buttons[2]);
  await waitFor(() => expect(buttons[2]).toHaveAttribute('data-state', 'active'));
  expect(buttons[1]).toHaveAttribute('data-state', 'completed');
  expect(lines[1]).toHaveAttribute('data-state', 'completed');
};

export const TailwindVertical: Story = {
  name: 'Tailwind — Vertical',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Onboarding',
    step: 1,
    defaultStep: 1,
    orientation: 'vertical',
    outerClass: `w-72 max-w-full ${TW_STEPPER}`,
  },
  render: (args) =>
    styledStepper(
      args,
      ONBOARDING,
      { ariaLabel: 'Onboarding', orientation: 'vertical' },
      { item: TW_ITEM, button: TW_BUTTON },
    ),
  play: inTestRunner(verticalPlay),
};

export const CSSVertical: Story = {
  name: 'CSS — Vertical',
  parameters: { tailwind: false },
  args: {
    ariaLabel: 'Onboarding',
    step: 1,
    defaultStep: 1,
    orientation: 'vertical',
  },
  render: (args) => html`
    ${CSS_STEPS}
    <div class="steps-css" style="width: 18rem; max-width: 100%;">
      ${styledStepper(args, ONBOARDING, { ariaLabel: 'Onboarding', orientation: 'vertical' })}
    </div>
  `,
  play: inTestRunner(verticalPlay),
};

// ── Vertical with content (Tailwind / CSS pair) ──────────────────────────────
// The wizard: the vertical stepper beside the panel of the current step, Back / Next under it.
// The stepper is controlled (clicking a step or a button sets `step`), and its steps look the
// same as in the Vertical pair above, so the two pairs read as one design.

type WizardClasses = {
  root?: string;
  item?: string;
  button?: string;
  main?: string;
  panel?: string;
  heading?: string;
  fields?: string;
  row?: string;
  field?: string;
  input?: string;
  review?: string;
  reviewItem?: string;
  meta?: string;
  done?: string;
  doneMark?: string;
  doneTitle?: string;
  actions?: string;
  primary?: string;
  secondary?: string;
};

/** A Lucide icon for the wizard's buttons and marks; decorative, so its text is the name. */
const wizardIcon = (name: string, size = 16) =>
  html`<empty-tortilla-icon icon=${name} .size=${size}></empty-tortilla-icon>`;

const renderWizard = (args: Record<string, any>, c: WizardClasses = {}) => {
  let currentStep = args.step ?? args.defaultStep ?? 0;
  let submitted = false;

  const STEPS = [
    {
      value: 'account',
      label: 'Account',
      description: 'Create your login',
      content: () => html`
        <h3 class=${c.heading ?? ''}>Create your account</h3>
        <div class=${c.fields ?? ''}>
          <label class=${c.field ?? ''}>
            Email address
            <input
              class=${c.input ?? ''}
              type="email"
              autocomplete="email"
              placeholder="you@example.com"
            />
          </label>
          <label class=${c.field ?? ''}>
            Password
            <input
              class=${c.input ?? ''}
              type="password"
              autocomplete="new-password"
              placeholder="••••••••"
            />
          </label>
        </div>
      `,
    },
    {
      value: 'profile',
      label: 'Profile',
      description: 'Tell us about yourself',
      content: () => html`
        <h3 class=${c.heading ?? ''}>Your profile</h3>
        <div class=${c.fields ?? ''}>
          <label class=${c.field ?? ''}>
            Full name
            <input class=${c.input ?? ''} type="text" autocomplete="name" placeholder="Jane Doe" />
          </label>
          <label class=${c.field ?? ''}>
            Role
            <select class=${c.input ?? ''}>
              <option>Developer</option>
              <option>Designer</option>
              <option>Product manager</option>
            </select>
          </label>
        </div>
      `,
    },
    {
      value: 'billing',
      label: 'Billing',
      description: 'Enter payment details',
      content: () => html`
        <h3 class=${c.heading ?? ''}>Billing details</h3>
        <div class=${c.fields ?? ''}>
          <label class=${c.field ?? ''}>
            Card number
            <input
              class=${c.input ?? ''}
              type="text"
              inputmode="numeric"
              autocomplete="cc-number"
              placeholder="4242 4242 4242 4242"
              style="font-family:ui-monospace,monospace;"
            />
          </label>
          <div class=${c.row ?? ''}>
            <label class=${c.field ?? ''}>
              Expiry
              <input
                class=${c.input ?? ''}
                type="text"
                inputmode="numeric"
                autocomplete="cc-exp"
                placeholder="MM / YY"
              />
            </label>
            <label class=${c.field ?? ''}>
              CVC
              <input
                class=${c.input ?? ''}
                type="text"
                inputmode="numeric"
                autocomplete="cc-csc"
                placeholder="123"
              />
            </label>
          </div>
        </div>
      `,
    },
    {
      value: 'confirm',
      label: 'Confirm',
      description: 'Review and submit',
      content: () => html`
        <h3 class=${c.heading ?? ''}>Review your info</h3>
        <div class=${c.review ?? ''}>
          <div class=${c.reviewItem ?? ''}>
            ${wizardIcon('lucide:check')}Account details entered
          </div>
          <div class=${c.reviewItem ?? ''}>${wizardIcon('lucide:check')}Profile complete</div>
          <div class=${c.reviewItem ?? ''}>
            ${wizardIcon('lucide:check')}Billing information added
          </div>
        </div>
        <p class=${c.meta ?? ''} style="margin-top:12px;">
          By clicking Submit you agree to the terms of service.
        </p>
      `,
    },
  ];

  const container = document.createElement('div');

  const template = () => html`
    <div class=${c.root ?? ''}>
      <empty-tortilla-stepper
        .ariaLabel=${args.ariaLabel ?? 'Registration'}
        .completedLabel=${args.completedLabel ?? 'Completed'}
        .orientation=${args.orientation ?? 'vertical'}
        ?linear=${Boolean(args.linear)}
        .outerClass=${args.outerClass}
        step="${currentStep}"
        @emptyTortillaStepperChange="${handleStepChange}"
        .defaultStep=${args.defaultStep}
      >
        ${STEPS.map(
          (s) => html`
            <empty-tortilla-stepper-item
              value="${s.value}"
              label="${s.label}"
              description="${s.description}"
              outer-class=${c.item ?? ''}
              item-class=${c.button ?? ''}
            ></empty-tortilla-stepper-item>
          `,
        )}
      </empty-tortilla-stepper>

      <div class=${c.main ?? ''}>
        ${submitted
          ? html`
              <div class=${c.done ?? ''}>
                <div class=${c.doneMark ?? ''} aria-hidden="true">
                  ${wizardIcon('lucide:check', 24)}
                </div>
                <p class=${c.doneTitle ?? ''}>Registration complete!</p>
                <p class=${c.meta ?? ''}>Check your inbox for a confirmation email.</p>
              </div>
            `
          : html`
              <div class=${c.panel ?? ''}>${STEPS[currentStep].content()}</div>
              <div class=${c.actions ?? ''}>
                <button
                  type="button"
                  data-variant="secondary"
                  class=${c.secondary ?? ''}
                  ?disabled="${currentStep === 0}"
                  @click="${handlePrev}"
                >
                  ${wizardIcon('lucide:arrow-left')}Back
                </button>
                <button
                  type="button"
                  data-variant="primary"
                  class=${c.primary ?? ''}
                  @click="${currentStep === STEPS.length - 1 ? handleSubmit : handleNext}"
                >
                  ${currentStep === STEPS.length - 1
                    ? html`Submit${wizardIcon('lucide:check')}`
                    : html`Next${wizardIcon('lucide:arrow-right')}`}
                </button>
              </div>
            `}
      </div>
    </div>
  `;

  const rerender = () => litRender(template(), container);

  const handleStepChange = (e: CustomEvent<number>) => {
    args.onEmptyTortillaStepperChange?.(e);
    currentStep = e.detail;
    rerender();
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      currentStep--;
      rerender();
    }
  };

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      currentStep++;
      rerender();
    }
  };

  const handleSubmit = () => {
    submitted = true;
    rerender();
  };

  rerender();
  return html`${container}`;
};

const wizardPlay = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  const buttons = canvasElement.querySelectorAll<HTMLButtonElement>('button[data-part="item"]');
  await userEvent.click(buttons[1]);
  await waitFor(() => {
    expect(buttons[1].getAttribute('data-state')).toBe('active');
  });
  expect(args.onEmptyTortillaStepperChange).toHaveBeenCalledOnce();
  expect(within(canvasElement).getByRole('heading', { name: 'Your profile' })).toBeVisible();
};

const TW_WIZARD_FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export const TailwindVerticalWithContent: Story = {
  name: 'Tailwind — Vertical with content',
  parameters: {
    tailwind: true,
    docs: {
      description: {
        story:
          'Vertical stepper with step-specific content panels and Back/Next navigation. Each step reveals a content area beside it.',
      },
    },
  },
  args: {
    orientation: 'vertical',
    ariaLabel: 'Registration',
    step: 0,
    defaultStep: 0,
    outerClass: `w-44 shrink-0 ${TW_STEPPER}`,
  },
  render: (args) => html`
    ${renderWizard(args, {
      root: 'flex max-w-[620px] flex-wrap gap-8 p-2 font-sans',
      item: TW_ITEM,
      button: TW_BUTTON,
      main: 'flex min-w-0 flex-[1_1_240px] flex-col justify-between',
      panel: 'min-h-[200px] rounded-lg border border-line bg-surface p-6',
      heading: 'm-0 mb-4 text-base font-semibold text-fg',
      fields: 'flex flex-col gap-4',
      row: 'flex flex-wrap gap-4 [&>label]:flex-[1_1_96px]',
      field: 'flex flex-col gap-1.5 text-sm font-medium text-fg',
      input: `m-0 box-border h-9 w-full min-w-0 rounded-md border border-line-strong bg-surface px-3 text-sm font-normal text-fg placeholder:text-fg-subtle ${TW_WIZARD_FOCUS}`,
      review:
        'flex flex-col gap-2 rounded-lg border border-line bg-subtle p-4 text-sm text-fg-muted',
      reviewItem: 'flex items-center gap-2 [&_svg]:block [&>empty-tortilla-icon]:text-success-fg',
      meta: 'm-0 text-xs text-fg-subtle',
      done: 'flex min-h-[200px] flex-col items-center justify-center gap-3 text-center',
      doneMark:
        'flex size-12 items-center justify-center rounded-full bg-success text-on-success [&_svg]:block',
      doneTitle: 'm-0 text-base font-semibold text-fg',
      actions: 'mt-4 flex flex-wrap justify-between gap-2',
      secondary: `inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-line-strong bg-surface px-4 text-sm font-medium text-fg enabled:hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:block ${TW_WIZARD_FOCUS}`,
      primary: `inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-accent bg-accent px-4 text-sm font-medium text-on-accent hover:border-accent-hover hover:bg-accent-hover [&_svg]:block ${TW_WIZARD_FOCUS}`,
    })}
  `,
  play: inTestRunner(wizardPlay),
};

export const VerticalWithContent: Story = {
  args: { orientation: 'vertical', ariaLabel: 'Registration', step: 0, defaultStep: 0 },
  name: 'CSS — Vertical with content',
  parameters: {
    tailwind: false,
    docs: {
      description: {
        story:
          'Vertical stepper with step-specific content panels and Back/Next navigation. Each step reveals a content area beside it.',
      },
    },
  },
  render: (args) => html`
    <style>
      .vwc-demo {
        display: flex;
        flex-wrap: wrap;
        gap: 32px;
        max-width: 620px;
        padding: 8px;
        font-family: ui-sans-serif, system-ui, sans-serif;
        box-sizing: border-box;
      }
      .vwc-demo *,
      .vwc-demo *::before {
        box-sizing: border-box;
      }
      .vwc-main {
        flex: 1 1 240px;
        min-width: 0;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }
      .vwc-panel {
        min-height: 200px;
        padding: 24px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
      }
      .vwc-heading {
        margin: 0 0 16px;
        font-size: 16px;
        font-weight: 600;
        line-height: 24px;
        color: var(--demo-fg);
      }
      .vwc-fields {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .vwc-row {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
      }
      .vwc-row .vwc-field {
        flex: 1 1 96px;
      }
      .vwc-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      /* Full width of its field: the field, not the input's default size, sets the row. */
      .vwc-input {
        width: 100%;
        height: 36px;
        min-width: 0;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 400;
        line-height: 20px;
      }
      .vwc-input::placeholder {
        color: var(--demo-fg-subtle);
      }
      .vwc-input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .vwc-review {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .vwc-review-item {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .vwc-review-item > empty-tortilla-icon {
        color: var(--demo-success-fg);
      }
      .vwc-meta {
        margin: 0;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .vwc-demo svg {
        display: block;
      }
      .vwc-done {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 12px;
        min-height: 200px;
        text-align: center;
      }
      .vwc-done-mark {
        width: 48px;
        height: 48px;
        border-radius: 50%;
        background: var(--demo-success);
        color: var(--demo-on-success);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .vwc-done-title {
        margin: 0;
        font-size: 16px;
        line-height: 24px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .vwc-actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 8px;
        margin-top: 16px;
      }
      .vwc-actions button {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        height: 36px;
        padding: 0 16px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        cursor: pointer;
      }
      .vwc-actions button:enabled:hover {
        background: var(--demo-muted);
      }
      .vwc-actions button[data-variant='primary'] {
        border-color: var(--demo-accent);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .vwc-actions button[data-variant='primary']:hover {
        border-color: var(--demo-accent-hover);
        background: var(--demo-accent-hover);
      }
      .vwc-actions button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .vwc-actions button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* The steps: the design of the styled pairs above (CSS_STEPS). */
      .vwc-demo [data-empty-tortilla-component-name='stepper'] {
        flex-shrink: 0;
        inline-size: 11rem;
      }
    </style>
    ${CSS_STEPS}
    ${renderWizard(args, {
      root: 'vwc-demo steps-css',
      main: 'vwc-main',
      panel: 'vwc-panel',
      heading: 'vwc-heading',
      fields: 'vwc-fields',
      row: 'vwc-row',
      field: 'vwc-field',
      input: 'vwc-input',
      review: 'vwc-review',
      reviewItem: 'vwc-review-item',
      meta: 'vwc-meta',
      done: 'vwc-done',
      doneMark: 'vwc-done-mark',
      doneTitle: 'vwc-done-title',
      actions: 'vwc-actions',
    })}
  `,
  play: inTestRunner(wizardPlay),
};

// ── Questionnaire (shadcn Questionnaire) ───────────────────────────────────
// One question per step: a linear, controlled stepper on top, a progress bar for answered
// questions, and each question its own fieldset (radio-group / checkbox-group render a real
// `<fieldset>` + `<legend>`). Continue without an answer marks the group invalid with an error
// instead of a disabled button. When the step changes, focus moves to the new step's legend
// (made programmatically focusable with `tabindex="-1"`), so a screen reader hears the next
// question at once. `linear` keeps later steps locked; earlier ones can be revisited.

type Question = {
  id: string;
  step: string;
  legend: string;
  multiple?: boolean;
  options: { value: string; label: string }[];
};

const QUESTIONS: Question[] = [
  {
    id: 'often',
    step: 'Cooking',
    legend: 'How often do you cook at home?',
    options: [
      { value: 'daily', label: 'Most days' },
      { value: 'weekly', label: 'A few times a week' },
      { value: 'rarely', label: 'Rarely' },
    ],
  },
  {
    id: 'cuisines',
    step: 'Cuisines',
    legend: 'Which cuisines do you enjoy? Select all that apply.',
    multiple: true,
    options: [
      { value: 'italian', label: 'Italian' },
      { value: 'indian', label: 'Indian' },
      { value: 'mexican', label: 'Mexican' },
      { value: 'japanese', label: 'Japanese' },
    ],
  },
  {
    id: 'time',
    step: 'Time',
    legend: 'How long can you spend on a weeknight dinner?',
    options: [
      { value: '15', label: 'Under 15 minutes' },
      { value: '30', label: 'About 30 minutes' },
      { value: '60', label: 'An hour or more' },
    ],
  },
];

type QuestionnaireClasses = {
  root?: string;
  stepper?: string;
  item?: string;
  progress?: { outer?: string; track?: string; bar?: string; label?: string };
  group?: { outer?: string; legend?: string; items?: string; error?: string };
  option?: { outer?: string; field?: string; input?: string; label?: string };
  actions?: string;
  primary?: string;
  secondary?: string;
  summary?: string;
};

const renderQuestionnaire = (args: Record<string, any>, c: QuestionnaireClasses = {}) => {
  const container = document.createElement('div');
  const answers: Record<string, string | string[]> = {};
  const errors: Record<string, boolean> = {};
  let current = args.step ?? 0;
  const DONE = QUESTIONS.length; // the summary step

  const answered = (q: Question) => {
    const a = answers[q.id];
    return Array.isArray(a) ? a.length > 0 : Boolean(a);
  };
  const answeredCount = () => QUESTIONS.filter(answered).length;
  const labelFor = (q: Question, v: string) => q.options.find((o) => o.value === v)?.label ?? v;

  /** After the step's markup is in, move focus to its heading so the change is announced. */
  const focusStep = () =>
    requestAnimationFrame(() => {
      const panel = container.querySelector<HTMLElement>('[data-step-panel]:not([hidden])');
      const target = panel?.querySelector<HTMLElement>('legend, h3');
      if (!target) return;
      target.tabIndex = -1;
      target.focus();
    });

  const go = (step: number) => {
    current = step;
    rerender();
    focusStep();
  };

  const onContinue = () => {
    const q = QUESTIONS[current];
    if (!answered(q)) {
      errors[q.id] = true;
      rerender();
      requestAnimationFrame(() =>
        container.querySelector<HTMLInputElement>(`[data-step-panel="${q.id}"] input`)?.focus(),
      );
      return;
    }
    go(current + 1);
  };

  const onAnswer = (q: Question) => (e: CustomEvent<string | string[]>) => {
    answers[q.id] = e.detail;
    if (answered(q)) errors[q.id] = false;
    rerender();
  };

  const onStepChange = (e: CustomEvent<number>) => {
    args.onEmptyTortillaStepperChange?.(e);
    go(e.detail);
  };

  const option = (o: { value: string; label: string }, multiple?: boolean) =>
    multiple
      ? html`<empty-tortilla-checkbox
          value=${o.value}
          label=${o.label}
          .outerClass=${c.option?.outer}
          .fieldClass=${c.option?.field}
          .inputClass=${c.option?.input}
          .labelClass=${c.option?.label}
        ></empty-tortilla-checkbox>`
      : html`<empty-tortilla-radio
          value=${o.value}
          label=${o.label}
          .outerClass=${c.option?.outer}
          .fieldClass=${c.option?.field}
          .inputClass=${c.option?.input}
          .labelClass=${c.option?.label}
        ></empty-tortilla-radio>`;

  const question = (q: Question, i: number) => html`
    <div data-step-panel=${q.id} ?hidden=${current !== i}>
      ${q.multiple
        ? html`<empty-tortilla-checkbox-group
            name=${q.id}
            label=${q.legend}
            .value=${(answers[q.id] as string[]) ?? []}
            ?invalid=${Boolean(errors[q.id])}
            error-text="Select at least one cuisine"
            .outerClass=${c.group?.outer}
            .legendClass=${c.group?.legend}
            .itemsClass=${c.group?.items}
            .errorClass=${c.group?.error}
            @emptyTortillaCheckboxGroupChange=${onAnswer(q)}
          >
            ${q.options.map((o) => option(o, true))}
          </empty-tortilla-checkbox-group>`
        : html`<empty-tortilla-radio-group
            name=${q.id}
            label=${q.legend}
            .value=${answers[q.id] as string}
            ?invalid=${Boolean(errors[q.id])}
            error-text="Select an answer"
            .outerClass=${c.group?.outer}
            .legendClass=${c.group?.legend}
            .itemsClass=${c.group?.items}
            .errorClass=${c.group?.error}
            @emptyTortillaRadioGroupChange=${onAnswer(q)}
          >
            ${q.options.map((o) => option(o))}
          </empty-tortilla-radio-group>`}
    </div>
  `;

  const template = () => html`
    <div class=${c.root ?? ''}>
      <empty-tortilla-stepper
        .ariaLabel=${args.ariaLabel ?? 'Cooking questionnaire'}
        .completedLabel=${args.completedLabel ?? 'Completed'}
        .orientation=${args.orientation}
        ?linear=${args.linear ?? true}
        .outerClass=${args.outerClass ?? c.stepper}
        .step=${current}
        .defaultStep=${args.defaultStep}
        @emptyTortillaStepperChange=${onStepChange}
      >
        ${QUESTIONS.map(
          (q) =>
            html`<empty-tortilla-stepper-item
              value=${q.id}
              label=${q.step}
              .outerClass=${c.item}
            ></empty-tortilla-stepper-item>`,
        )}
        <empty-tortilla-stepper-item
          value="summary"
          label="Summary"
          .outerClass=${c.item}
        ></empty-tortilla-stepper-item>
      </empty-tortilla-stepper>

      <empty-tortilla-progress
        label="Answered"
        .value=${answeredCount()}
        .max=${QUESTIONS.length}
        value-text="{value} of {max} questions answered"
        .outerClass=${c.progress?.outer}
        .trackClass=${c.progress?.track}
        .barClass=${c.progress?.bar}
        .labelClass=${c.progress?.label}
      ></empty-tortilla-progress>

      ${QUESTIONS.map(question)}

      <div data-step-panel="summary" ?hidden=${current !== DONE} class=${c.summary ?? ''}>
        <h3>Thanks — here is what you told us</h3>
        <dl>
          ${QUESTIONS.map(
            (q) => html`
              <dt>${q.legend}</dt>
              <dd>
                ${([] as string[])
                  .concat(answers[q.id] ?? [])
                  .map((v) => labelFor(q, v))
                  .join(', ') || '—'}
              </dd>
            `,
          )}
        </dl>
      </div>

      <div data-actions class=${c.actions ?? ''}>
        ${current > 0
          ? html`<button
              type="button"
              data-variant="secondary"
              class=${c.secondary ?? ''}
              @click=${() => go(current - 1)}
            >
              Back
            </button>`
          : ''}
        ${current < DONE
          ? html`<button
              type="button"
              data-variant="primary"
              class=${c.primary ?? ''}
              @click=${onContinue}
            >
              ${current === DONE - 1 ? 'See summary' : 'Continue'}
            </button>`
          : ''}
      </div>
    </div>
  `;

  const rerender = () => litRender(template(), container);
  rerender();
  return html`${container}`;
};

const questionnairePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  // Continue with no answer: an error, not a step change.
  await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
  await waitFor(() => expect(canvas.getByText('Select an answer')).toBeInTheDocument());
  await userEvent.click(canvas.getByRole('radio', { name: 'Most days' }));
  await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
  // Focus lands on the next question's legend.
  await waitFor(() =>
    expect(document.activeElement?.textContent).toContain('Which cuisines do you enjoy?'),
  );
  const progress = canvasElement.querySelector('[role="progressbar"]')!;
  expect(progress).toHaveAttribute('aria-valuetext', '1 of 3 questions answered');
};

export const TailwindQuestionnaire: Story = {
  name: 'Tailwind — Questionnaire',
  parameters: { tailwind: true },
  args: { ariaLabel: 'Cooking questionnaire', linear: true, step: 0 },
  render: (args) =>
    renderQuestionnaire(args, {
      root: 'flex max-w-lg flex-col gap-6 font-sans',
      stepper:
        'w-full [&_[data-part=list]]:flex [&_[data-part=list]]:gap-2 [&_[data-part=list]]:p-0 [&_[data-part=list]]:m-0 [&_empty-tortilla-stepper-item]:flex-1',
      item: 'flex-1 [&_[data-part=item]]:flex [&_[data-part=item]]:w-full [&_[data-part=item]]:cursor-pointer [&_[data-part=item]]:flex-col [&_[data-part=item]]:items-start [&_[data-part=item]]:gap-1 [&_[data-part=item]]:border-0 [&_[data-part=item]]:border-t-4 [&_[data-part=item]]:border-line [&_[data-part=item]]:bg-transparent [&_[data-part=item]]:pt-2 [&_[data-part=item]]:text-start [&_[data-part=item]]:text-xs [&_[data-part=item]]:font-medium [&_[data-part=item]]:text-fg-muted [&_[data-part=item]:disabled]:cursor-not-allowed [&_[data-part=item][data-state=completed]]:border-accent [&_[data-part=item][data-state=completed]]:text-accent-fg [&_[data-part=item][data-state=active]]:border-accent [&_[data-part=item][data-state=active]]:text-fg [&_[data-part=indicator]]:hidden [&_[data-part=separator]]:hidden [&_[data-part=item]:focus-visible]:outline-2 [&_[data-part=item]:focus-visible]:outline-offset-2 [&_[data-part=item]:focus-visible]:outline-ring',
      progress: {
        outer: 'grid grid-cols-[auto_1fr] items-center gap-3',
        label: 'text-xs font-medium text-fg-muted',
        track: 'h-1.5 overflow-hidden rounded-full bg-muted',
        bar: 'h-full rounded-full bg-accent motion-safe:transition-[width]',
      },
      group: {
        outer: 'm-0 border-0 p-0',
        legend: 'mb-3 text-lg font-semibold text-fg focus:outline-hidden',
        items: 'flex flex-col gap-2',
        error: 'mt-1.5 block text-sm font-medium text-danger-fg',
      },
      option: {
        field:
          'flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3 has-[:checked]:border-accent has-[:checked]:bg-accent-soft [fieldset[data-state=invalid]_&]:border-danger',
        input:
          'size-4 accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        label: 'text-sm text-fg',
      },
      actions: 'flex gap-3',
      primary:
        'inline-flex h-9 cursor-pointer items-center rounded-md border border-accent bg-accent px-4 text-sm font-medium text-on-accent hover:border-accent-hover hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      secondary:
        'inline-flex h-9 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-4 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      summary:
        '[&_h3]:mb-3 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-fg [&_h3:focus]:outline-hidden [&_dl]:m-0 [&_dt]:mt-3 [&_dt]:text-xs [&_dt]:text-fg-subtle [&_dd]:m-0 [&_dd]:text-sm [&_dd]:font-medium [&_dd]:text-fg',
    }),
  play: inTestRunner(questionnairePlay),
};

export const CSSQuestionnaire: Story = {
  name: 'CSS — Questionnaire',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Cooking questionnaire', linear: true, step: 0 },
  render: (args) => html`
    <style>
      .css-questionnaire {
        display: flex;
        flex-direction: column;
        gap: 24px;
        max-width: 512px;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .css-questionnaire [data-part='list'] {
        display: flex;
        gap: 8px;
        margin: 0;
        padding: 0;
      }
      .css-questionnaire empty-tortilla-stepper-item {
        flex: 1;
      }
      .css-questionnaire [data-part='item'] {
        display: flex;
        width: 100%;
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
        margin: 0;
        padding: 8px 0 0;
        border: none;
        border-top: 4px solid var(--demo-line);
        background: none;
        font: inherit;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        color: var(--demo-fg-muted);
        text-align: start;
        cursor: pointer;
      }
      .css-questionnaire [data-part='item'][data-state='completed'] {
        border-top-color: var(--demo-accent);
        color: var(--demo-accent-fg);
      }
      /* Colour only: the label keeps its weight, so it never changes width. */
      .css-questionnaire [data-part='item'][data-state='active'] {
        border-top-color: var(--demo-accent);
        color: var(--demo-fg);
      }
      .css-questionnaire [data-part='item']:disabled {
        cursor: not-allowed;
      }
      .css-questionnaire [data-part='item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-questionnaire [data-part='indicator'],
      .css-questionnaire [data-part='separator'] {
        display: none;
      }
      .css-questionnaire [data-empty-tortilla-component-name='progress'] {
        display: grid;
        grid-template-columns: auto 1fr;
        align-items: center;
        gap: 12px;
      }
      .css-questionnaire [data-empty-tortilla-component-name='progress'] [data-part='label'] {
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        color: var(--demo-fg-muted);
      }
      .css-questionnaire [data-part='track'] {
        height: 6px;
        overflow: hidden;
        border-radius: 9999px;
        background: var(--demo-muted);
      }
      .css-questionnaire [data-part='bar'] {
        height: 100%;
        border-radius: 9999px;
        background: var(--demo-accent);
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-questionnaire [data-part='bar'] {
          transition: width 0.2s;
        }
      }
      .css-questionnaire fieldset {
        margin: 0;
        padding: 0;
        border: none;
      }
      .css-questionnaire legend {
        margin-bottom: 12px;
        padding: 0;
        font-size: 18px;
        line-height: 28px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .css-questionnaire legend:focus,
      .css-questionnaire h3:focus {
        outline: 2px solid transparent;
      }
      .css-questionnaire [data-part='items'] {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .css-questionnaire [data-part='field'] {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .css-questionnaire [data-part='field']:has(:checked) {
        border-color: var(--demo-accent);
        background: var(--demo-accent-soft);
      }
      /* Continue with no answer: the options take the danger edge, the message below them. */
      .css-questionnaire fieldset[data-state='invalid'] [data-part='field'] {
        border-color: var(--demo-danger);
      }
      .css-questionnaire input {
        width: 16px;
        height: 16px;
        margin: 0;
        accent-color: var(--demo-accent);
      }
      .css-questionnaire input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-questionnaire [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-danger-fg);
      }
      .css-questionnaire h3 {
        margin: 0 0 12px;
        font-size: 18px;
        line-height: 28px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .css-questionnaire dl {
        margin: 0;
      }
      .css-questionnaire dt {
        margin-top: 12px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-questionnaire dd {
        margin: 0;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-questionnaire [data-actions] {
        display: flex;
        gap: 12px;
      }
      .css-questionnaire [data-actions] button {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        height: 36px;
        padding: 0 16px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .css-questionnaire [data-actions] button:hover {
        background: var(--demo-muted);
      }
      .css-questionnaire [data-actions] [data-variant='primary'] {
        border-color: var(--demo-accent);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .css-questionnaire [data-actions] [data-variant='primary']:hover {
        border-color: var(--demo-accent-hover);
        background: var(--demo-accent-hover);
      }
      .css-questionnaire [data-actions] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    ${renderQuestionnaire(args, { root: 'css-questionnaire' })}
  `,
  play: inTestRunner(questionnairePlay),
};
