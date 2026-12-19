import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/NumberField',
  component: 'empty-tortilla-number-field',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    errorLive: 'polite',
    disabled: false,
    invalid: false,
    label: 'Quantity',
    min: 0,
    readonly: false,
    required: false,
    badInputMessage: 'Enter a number.',
    rangeUnderflowMessage: 'Enter {min} or more.',
    rangeOverflowMessage: 'Enter {max} or less.',
    onEmptyTortillaNumberFieldInput: fn(),
    onEmptyTortillaNumberFieldChange: fn(),
    onEmptyTortillaNumberFieldSubmit: fn(),
    onEmptyTortillaNumberFieldFocus: fn(),
    onEmptyTortillaNumberFieldBlur: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    label: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    value: { control: 'number' },
    defaultValue: { control: 'number' },
    min: { control: 'number' },
    max: { control: 'number' },
    step: { control: 'number' },
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    incrementLabel: { control: 'text' },
    decrementLabel: { control: 'text' },
    decimals: { control: 'number' },
    largeStep: { control: 'number' },
    locale: { control: 'text' },
    numberFormat: { control: 'object' },
    fieldInputMode: { control: 'text' },
    required: { control: 'boolean' },
    requiredMessage: { control: 'text' },
    badInputMessage: { control: 'text' },
    rangeUnderflowMessage: { control: 'text' },
    rangeOverflowMessage: { control: 'text' },
    name: { control: 'text' },
    inputId: { control: 'text' },
    ariaDescribedby: { control: 'text' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    inputWrapperClass: { control: 'text' },
    decrementButtonClass: { control: 'text' },
    inputClass: { control: 'text' },
    incrementButtonClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderNumberField = (
  args: Record<string, any>,
  slot: ReturnType<typeof html> = html``,
) => html`
  <empty-tortilla-number-field
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label ?? 'Quantity'}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .incrementLabel=${args.incrementLabel}
    .decrementLabel=${args.decrementLabel}
    .value=${args.value ?? 1}
    .defaultValue=${args.defaultValue}
    .min=${args.min ?? 0}
    .max=${args.max}
    .step=${args.step}
    .decimals=${args.decimals}
    .largeStep=${args.largeStep}
    .locale=${args.locale || undefined}
    .numberFormat=${args.numberFormat}
    .fieldInputMode=${args.fieldInputMode}
    ?invalid=${Boolean(args.invalid)}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    ?required=${Boolean(args.required)}
    .requiredMessage=${args.requiredMessage}
    .badInputMessage=${args.badInputMessage ?? 'Enter a number.'}
    .rangeUnderflowMessage=${args.rangeUnderflowMessage ?? 'Enter {min} or more.'}
    .rangeOverflowMessage=${args.rangeOverflowMessage ?? 'Enter {max} or less.'}
    .name=${args.name}
    .inputId=${args.inputId}
    .ariaDescribedby=${args.ariaDescribedby}
    .ariaLabel=${args.ariaLabel ?? null}
    .ariaLabelledby=${args.ariaLabelledby}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .inputWrapperClass=${args.inputWrapperClass}
    .decrementButtonClass=${args.decrementButtonClass}
    .inputClass=${args.inputClass}
    .incrementButtonClass=${args.incrementButtonClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaNumberFieldInput="${args.onEmptyTortillaNumberFieldInput}"
    @emptyTortillaNumberFieldChange="${args.onEmptyTortillaNumberFieldChange}"
    @emptyTortillaNumberFieldSubmit="${args.onEmptyTortillaNumberFieldSubmit}"
    @emptyTortillaNumberFieldFocus="${args.onEmptyTortillaNumberFieldFocus}"
    @emptyTortillaNumberFieldBlur="${args.onEmptyTortillaNumberFieldBlur}"
  >
    ${slot}
  </empty-tortilla-number-field>
`;

export const Default: Story = {
  args: { label: 'Quantity', value: 1, min: 0 },
  render: (args) => renderNumberField(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const incrementBtn = canvasElement.querySelector<HTMLElement>(
      '[data-part="increment-button"]',
    )!;
    await userEvent.click(incrementBtn);
    expect(args.onEmptyTortillaNumberFieldChange).toHaveBeenCalledOnce();
    const input = within(canvasElement).getByRole('spinbutton') as HTMLInputElement;
    await waitFor(() => expect(Number(input.value)).toBeGreaterThan(1));
  }),
};

export const WithRange: Story = {
  args: {
    label: 'Rating',
    value: 3,
    min: 1,
    max: 5,
    step: 1,
    helperText: 'Choose between 1 and 5',
  },
  render: (args) => renderNumberField(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Choose between 1 and 5')).toBeInTheDocument();
    const decrementBtn = canvasElement.querySelector<HTMLElement>(
      '[data-part="decrement-button"]',
    )!;
    await userEvent.click(decrementBtn);
    expect(args.onEmptyTortillaNumberFieldChange).toHaveBeenCalledOnce();
  }),
};

/**
 * The styled field, in Tailwind: the label, the joined box (− · value · +) and the helper and
 * error lines, 6px apart. The steppers fill the box's inner height; at `min` or `max` they stay
 * focusable (`aria-disabled`), so the faded look hangs off that, not off `:disabled`.
 */
const TW_FIELD = {
  labelClass: 'mb-1.5 block text-sm font-medium text-fg data-[state=disabled]:text-fg-disabled',
  inputWrapperClass:
    'flex items-center rounded-md border border-line-strong bg-surface overflow-hidden has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring data-[state=invalid]:border-danger data-[state=readonly]:bg-subtle data-[state=disabled]:opacity-50',
  inputClass:
    'h-8.5 flex-1 min-w-0 bg-transparent text-center text-sm text-fg tabular-nums outline-hidden disabled:cursor-not-allowed',
  helperClass: 'mt-1.5 block text-xs text-fg-subtle',
  errorClass: 'mt-1.5 block text-xs text-danger-fg',
};
const TW_STEP =
  'grid h-8.5 cursor-pointer select-none place-items-center px-3 text-fg-muted hover:enabled:not-aria-disabled:bg-muted hover:enabled:not-aria-disabled:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed aria-disabled:cursor-not-allowed aria-disabled:opacity-50';

/** The same field in both stacks of the styled pair. */
const STYLED_ARGS = { label: 'Quantity', value: 1, min: 0, max: 99 };

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    ...STYLED_ARGS,
    ...TW_FIELD,
    outerClass: 'block w-48 max-w-full',
    decrementButtonClass: `${TW_STEP} border-e border-line-strong`,
    incrementButtonClass: `${TW_STEP} border-s border-line-strong`,
  },
  render: (args) => renderNumberField(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const incrementBtn = canvasElement.querySelector<HTMLElement>(
      '[data-part="increment-button"]',
    )!;
    await userEvent.click(incrementBtn);
    expect(args.onEmptyTortillaNumberFieldChange).toHaveBeenCalledOnce();
  }),
};

export const TailwindWithIcons: Story = {
  name: 'Tailwind — With custom icons',
  parameters: { tailwind: true },
  args: {
    label: 'Seats',
    value: 2,
    min: 1,
    max: 10,
    ...TW_FIELD,
    outerClass: 'block w-48 max-w-full',
    decrementButtonClass: TW_STEP,
    incrementButtonClass: TW_STEP,
  },
  render: (args) =>
    renderNumberField(
      args,
      html`
        <empty-tortilla-icon
          slot="decrement-icon"
          icon="lucide:minus"
          class="text-base"
        ></empty-tortilla-icon>
        <empty-tortilla-icon
          slot="increment-icon"
          icon="lucide:plus"
          class="text-base"
        ></empty-tortilla-icon>
      `,
    ),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const incrementBtn = canvasElement.querySelector<HTMLElement>(
      '[data-part="increment-button"]',
    )!;
    await userEvent.click(incrementBtn);
    expect(args.onEmptyTortillaNumberFieldChange).toHaveBeenCalledOnce();
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { ...STYLED_ARGS },
  render: (args) => html`
    <style>
      .css-num-demo [data-empty-tortilla-component-name='number-field'] {
        display: block;
        width: 192px;
        max-inline-size: 100%;
      }
      .css-num-demo empty-tortilla-label [data-empty-tortilla-component-name='label'] {
        display: block;
        margin-bottom: 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-num-demo
        empty-tortilla-label
        [data-empty-tortilla-component-name='label'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
      }
      .css-num-demo [data-part='input-wrapper'] {
        display: flex;
        align-items: center;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        overflow: hidden;
      }
      .css-num-demo [data-part='input-wrapper']:has(input:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-num-demo [data-part='input-wrapper'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-num-demo [data-part='input-wrapper'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .css-num-demo [data-part='input-wrapper'][data-state='disabled'] {
        opacity: 0.5;
      }
      /* The row's inner height (the wrapper's border is the edge), and the glyph or icon
         centred by the grid, not by a line box. */
      .css-num-demo [data-part='decrement-button'],
      .css-num-demo [data-part='increment-button'] {
        display: grid;
        place-items: center;
        box-sizing: border-box;
        height: 34px;
        margin: 0;
        padding: 0 12px;
        border: 0;
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 16px;
        line-height: 24px;
        cursor: pointer;
        user-select: none;
      }
      /* An inline svg sits on the text baseline, above the centre; a block one does not. */
      .css-num-demo [data-part='decrement-button'] svg,
      .css-num-demo [data-part='increment-button'] svg {
        display: block;
      }
      .css-num-demo [data-part='decrement-button'] {
        border-inline-end: 1px solid var(--demo-line-strong);
      }
      .css-num-demo [data-part='increment-button'] {
        border-inline-start: 1px solid var(--demo-line-strong);
      }
      .css-num-demo [data-part='decrement-button']:hover:enabled:not([aria-disabled='true']),
      .css-num-demo [data-part='increment-button']:hover:enabled:not([aria-disabled='true']) {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      /* Inset: the wrapper clips its corners. */
      .css-num-demo [data-part='decrement-button']:focus-visible,
      .css-num-demo [data-part='increment-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* At the limit: still focusable, so aria-disabled, not disabled. A disabled field is
         faded by its wrapper already. */
      .css-num-demo [data-part='decrement-button'][aria-disabled='true'] {
        opacity: 0.5;
      }
      .css-num-demo [data-part='increment-button'][aria-disabled='true'] {
        opacity: 0.5;
      }
      .css-num-demo [data-part='decrement-button']:is(:disabled, [aria-disabled='true']),
      .css-num-demo [data-part='increment-button']:is(:disabled, [aria-disabled='true']),
      .css-num-demo [data-part='input']:disabled {
        cursor: not-allowed;
      }
      /* The row's inner height, no vertical padding: the browser centres the text in it. */
      .css-num-demo [data-part='input'] {
        flex: 1;
        min-inline-size: 0;
        box-sizing: border-box;
        height: 34px;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        text-align: center;
        font-variant-numeric: tabular-nums;
        outline: 2px solid transparent;
        appearance: textfield;
      }
      .css-num-demo [data-part='helper'],
      .css-num-demo [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-num-demo [data-part='error'] {
        color: var(--demo-danger-fg);
      }
    </style>
    <div class="css-num-demo">${renderNumberField(args)}</div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const incrementBtn = canvasElement.querySelector<HTMLElement>(
      '[data-part="increment-button"]',
    )!;
    await userEvent.click(incrementBtn);
    expect(args.onEmptyTortillaNumberFieldChange).toHaveBeenCalledOnce();
  }),
};

// ── Formatted (locale + numberFormat) ──────────────────────────────────────
// The value is shown through Intl in the reader's locale and parsed back from what they type;
// the form still receives a plain number. Try typing "1.500,75", ArrowUp/Down, Shift+ArrowUp
// or PageUp (ten steps), Home/End, and holding the + button.

/** The same budget in both stacks of the pair. */
const FORMATTED_ARGS = {
  label: 'Budget',
  value: 1250.5,
  min: 0,
  max: 100000,
  step: 10,
  largeStep: 500,
  decimals: 2,
  locale: 'de-DE',
  numberFormat: { style: 'currency', currency: 'EUR' },
  helperText: 'Shift+Arrow or PageUp/PageDown: 500 at a time',
};

const playFormatted = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const input = within(canvasElement).getByRole('spinbutton') as HTMLInputElement;
  await waitFor(() => expect(input.value).toContain('1.250,50'));
};

export const TailwindFormatted: Story = {
  name: 'Tailwind — Formatted (locale)',
  parameters: { tailwind: true },
  args: {
    ...FORMATTED_ARGS,
    ...TW_FIELD,
    outerClass: 'block w-64 max-w-full',
    decrementButtonClass: `${TW_STEP} border-e border-line-strong`,
    incrementButtonClass: `${TW_STEP} border-s border-line-strong`,
  },
  render: (args) => renderNumberField(args),
  play: inTestRunner(playFormatted),
};

export const CSSFormatted: Story = {
  name: 'CSS — Formatted (locale)',
  parameters: { tailwind: false },
  args: { ...FORMATTED_ARGS, outerClass: 'nf-fmt-demo' },
  render: (args) => html`
    <style>
      .nf-fmt-demo {
        display: block;
        width: 256px;
        max-inline-size: 100%;
      }
      .nf-fmt-demo empty-tortilla-label [data-empty-tortilla-component-name='label'] {
        display: block;
        margin-bottom: 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .nf-fmt-demo
        empty-tortilla-label
        [data-empty-tortilla-component-name='label'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
      }
      .nf-fmt-demo [data-part='input-wrapper'] {
        display: flex;
        align-items: center;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        overflow: hidden;
      }
      .nf-fmt-demo [data-part='input-wrapper']:has(input:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .nf-fmt-demo [data-part='input-wrapper'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .nf-fmt-demo [data-part='input-wrapper'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .nf-fmt-demo [data-part='input-wrapper'][data-state='disabled'] {
        opacity: 0.5;
      }
      /* The row's inner height (the wrapper's border is the edge), and the glyph or icon
         centred by the grid, not by a line box. */
      .nf-fmt-demo [data-part='decrement-button'],
      .nf-fmt-demo [data-part='increment-button'] {
        display: grid;
        place-items: center;
        box-sizing: border-box;
        height: 34px;
        margin: 0;
        padding: 0 12px;
        border: 0;
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 16px;
        line-height: 24px;
        cursor: pointer;
        user-select: none;
      }
      /* An inline svg sits on the text baseline, above the centre; a block one does not. */
      .nf-fmt-demo [data-part='decrement-button'] svg,
      .nf-fmt-demo [data-part='increment-button'] svg {
        display: block;
      }
      .nf-fmt-demo [data-part='decrement-button'] {
        border-inline-end: 1px solid var(--demo-line-strong);
      }
      .nf-fmt-demo [data-part='increment-button'] {
        border-inline-start: 1px solid var(--demo-line-strong);
      }
      .nf-fmt-demo [data-part='decrement-button']:hover:enabled:not([aria-disabled='true']),
      .nf-fmt-demo [data-part='increment-button']:hover:enabled:not([aria-disabled='true']) {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      /* Inset: the wrapper clips its corners. */
      .nf-fmt-demo [data-part='decrement-button']:focus-visible,
      .nf-fmt-demo [data-part='increment-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* At the limit: still focusable, so aria-disabled, not disabled. A disabled field is
         faded by its wrapper already. */
      .nf-fmt-demo [data-part='decrement-button'][aria-disabled='true'] {
        opacity: 0.5;
      }
      .nf-fmt-demo [data-part='increment-button'][aria-disabled='true'] {
        opacity: 0.5;
      }
      .nf-fmt-demo [data-part='decrement-button']:is(:disabled, [aria-disabled='true']),
      .nf-fmt-demo [data-part='increment-button']:is(:disabled, [aria-disabled='true']),
      .nf-fmt-demo [data-part='input']:disabled {
        cursor: not-allowed;
      }
      /* The row's inner height, no vertical padding: the browser centres the text in it. */
      .nf-fmt-demo [data-part='input'] {
        flex: 1;
        min-inline-size: 0;
        box-sizing: border-box;
        height: 34px;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        text-align: center;
        font-variant-numeric: tabular-nums;
        outline: 2px solid transparent;
        appearance: textfield;
      }
      .nf-fmt-demo [data-part='helper'],
      .nf-fmt-demo [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .nf-fmt-demo [data-part='error'] {
        color: var(--demo-danger-fg);
      }
    </style>
    ${renderNumberField(args)}
  `,
  play: inTestRunner(playFormatted),
};

// ── Read-only ──────────────────────────────────────────────────────────────

/**
 * Locked, not switched off: the field stays focusable and is announced read-only. The + and −
 * buttons stay enabled but do nothing, the way a native read-only number input keeps its
 * spinner. A field inside a read-only fieldset is read-only too.
 */
export const Readonly: Story = {
  args: { label: 'Quantity', value: 3, readonly: true },
  render: (args) => renderNumberField(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-number-field')!;
    expect(host).toHaveAttribute('readonly');
    // The field itself is read-only, not disabled: still focusable, still selectable.
    const input = canvasElement.querySelector<HTMLInputElement>('[data-part="input"]')!;
    expect(input).toHaveAttribute('readonly');
    expect(input.disabled).toBe(false);
    // The steppers stay enabled and inert, the way a native readonly number input
    // keeps its spinner: read-only marks nothing as disabled.
    const step = canvasElement.querySelector<HTMLButtonElement>('[data-part="increment-button"]');
    expect(step?.disabled ?? false).toBe(false);
    step?.click();
    await waitFor(() =>
      expect(canvasElement.querySelector<HTMLInputElement>('[data-part="input"]')!.value).toBe('3'),
    );
  }),
};

export const CSSWithCustomIcons: Story = {
  name: 'CSS — With custom icons',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { label: 'Seats', value: 2, min: 1, max: 10, outerClass: 'nf-demo' },
  render: (args) => html`
    <style>
      .nf-demo {
        display: block;
        width: 192px;
        max-inline-size: 100%;
      }
      .nf-demo empty-tortilla-label [data-empty-tortilla-component-name='label'] {
        display: block;
        margin-bottom: 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .nf-demo
        empty-tortilla-label
        [data-empty-tortilla-component-name='label'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
      }
      .nf-demo [data-part='input-wrapper'] {
        display: flex;
        align-items: center;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        overflow: hidden;
      }
      .nf-demo [data-part='input-wrapper']:has(input:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .nf-demo [data-part='input-wrapper'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .nf-demo [data-part='input-wrapper'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .nf-demo [data-part='input-wrapper'][data-state='disabled'] {
        opacity: 0.5;
      }
      /* The row's inner height (the wrapper's border is the edge), and the glyph or icon
         centred by the grid, not by a line box. */
      .nf-demo [data-part='decrement-button'],
      .nf-demo [data-part='increment-button'] {
        display: grid;
        place-items: center;
        box-sizing: border-box;
        height: 34px;
        margin: 0;
        padding: 0 12px;
        border: 0;
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 16px;
        line-height: 24px;
        cursor: pointer;
        user-select: none;
      }
      /* An inline svg sits on the text baseline, above the centre; a block one does not. */
      .nf-demo [data-part='decrement-button'] svg,
      .nf-demo [data-part='increment-button'] svg {
        display: block;
      }
      .nf-demo [data-part='decrement-button']:hover:enabled:not([aria-disabled='true']),
      .nf-demo [data-part='increment-button']:hover:enabled:not([aria-disabled='true']) {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      /* Inset: the wrapper clips its corners. */
      .nf-demo [data-part='decrement-button']:focus-visible,
      .nf-demo [data-part='increment-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* At the limit: still focusable, so aria-disabled, not disabled. A disabled field is
         faded by its wrapper already. */
      .nf-demo [data-part='decrement-button'][aria-disabled='true'] {
        opacity: 0.5;
      }
      .nf-demo [data-part='increment-button'][aria-disabled='true'] {
        opacity: 0.5;
      }
      .nf-demo [data-part='decrement-button']:is(:disabled, [aria-disabled='true']),
      .nf-demo [data-part='increment-button']:is(:disabled, [aria-disabled='true']),
      .nf-demo [data-part='input']:disabled {
        cursor: not-allowed;
      }
      /* The row's inner height, no vertical padding: the browser centres the text in it. */
      .nf-demo [data-part='input'] {
        flex: 1;
        min-inline-size: 0;
        box-sizing: border-box;
        height: 34px;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        text-align: center;
        font-variant-numeric: tabular-nums;
        outline: 2px solid transparent;
        appearance: textfield;
      }
      .nf-demo [data-part='helper'],
      .nf-demo [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .nf-demo [data-part='error'] {
        color: var(--demo-danger-fg);
      }
    </style>
    ${renderNumberField(
      args,
      html`
        <empty-tortilla-icon slot="decrement-icon" icon="lucide:minus"></empty-tortilla-icon>
        <empty-tortilla-icon slot="increment-icon" icon="lucide:plus"></empty-tortilla-icon>
      `,
    )}
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const incrementBtn = canvasElement.querySelector<HTMLElement>(
      '[data-part="increment-button"]',
    )!;
    await userEvent.click(incrementBtn);
    expect(args.onEmptyTortillaNumberFieldChange).toHaveBeenCalledOnce();
  }),
};

// ── Compact (cart row stepper) ─────────────────────────────────────────────
// The compact layout: the label is visually hidden (still the field's name), and a pill of
// two round buttons around a narrow count sits at the end of a cart line.

const COMPACT_ARGS = {
  label: 'Quantity',
  value: 2,
  min: 1,
  max: 9,
  decimals: 0,
  decrementLabel: 'Remove one',
  incrementLabel: 'Add one',
};

const playCompact = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  const input = within(canvasElement).getByRole('spinbutton', { name: 'Quantity' });
  expect(input).toHaveAttribute('inputmode', 'numeric');
  await userEvent.click(within(canvasElement).getByRole('button', { name: 'Add one' }));
  expect(args.onEmptyTortillaNumberFieldChange).toHaveBeenCalledOnce();
};

const CART_ROW_TW = (field: ReturnType<typeof html>) => html`
  <div
    class="flex w-80 max-w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface p-3"
  >
    <div class="flex min-w-0 flex-col">
      <span class="text-sm font-medium text-fg">Linen shirt</span>
      <span class="text-xs text-fg-subtle">Size M · Sand</span>
    </div>
    ${field}
  </div>
`;

export const TailwindCompact: Story = {
  name: 'Tailwind — Compact (cart row stepper)',
  parameters: { tailwind: true },
  args: {
    ...COMPACT_ARGS,
    outerClass: 'shrink-0',
    labelClass: 'sr-only',
    inputWrapperClass:
      'inline-flex items-center gap-1 rounded-full border border-line-strong bg-surface p-px has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring data-[state=invalid]:border-danger data-[state=readonly]:bg-subtle data-[state=disabled]:opacity-50',
    decrementButtonClass:
      'grid size-7 cursor-pointer select-none place-items-center rounded-full text-fg-muted hover:enabled:not-aria-disabled:bg-muted hover:enabled:not-aria-disabled:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
    inputClass:
      'h-7 w-8 bg-transparent text-center text-sm font-medium text-fg tabular-nums outline-hidden disabled:cursor-not-allowed',
    incrementButtonClass:
      'grid size-7 cursor-pointer select-none place-items-center rounded-full text-fg-muted hover:enabled:not-aria-disabled:bg-muted hover:enabled:not-aria-disabled:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
  },
  render: (args) =>
    CART_ROW_TW(
      renderNumberField(
        args,
        html`
          <empty-tortilla-icon
            slot="decrement-icon"
            icon="lucide:minus"
            size="14"
          ></empty-tortilla-icon>
          <empty-tortilla-icon
            slot="increment-icon"
            icon="lucide:plus"
            size="14"
          ></empty-tortilla-icon>
        `,
      ),
    ),
  play: inTestRunner(playCompact),
};

export const CSSCompact: Story = {
  name: 'CSS — Compact (cart row stepper)',
  parameters: { tailwind: false },
  args: { ...COMPACT_ARGS, outerClass: 'nf-compact-field' },
  render: (args) => html`
    <style>
      .nf-compact {
        box-sizing: border-box;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        width: 320px;
        max-inline-size: 100%;
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
      }
      .nf-compact .item {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .nf-compact .name {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .nf-compact .meta {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .nf-compact .nf-compact-field {
        flex-shrink: 0;
      }
      /* Visually hidden, still the spinbutton's accessible name. */
      .nf-compact empty-tortilla-label [data-empty-tortilla-component-name='label'] {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        padding: 0;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
        border: 0;
      }
      .nf-compact [data-part='input-wrapper'] {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 1px;
        border: 1px solid var(--demo-line-strong);
        border-radius: 9999px;
        background: var(--demo-surface);
      }
      .nf-compact [data-part='input-wrapper']:has(input:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .nf-compact [data-part='input-wrapper'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .nf-compact [data-part='input-wrapper'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .nf-compact [data-part='input-wrapper'][data-state='disabled'] {
        opacity: 0.5;
      }
      .nf-compact [data-part='decrement-button'],
      .nf-compact [data-part='increment-button'] {
        display: grid;
        place-items: center;
        box-sizing: border-box;
        width: 28px;
        height: 28px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 9999px;
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        cursor: pointer;
        user-select: none;
      }
      /* An inline svg sits on the text baseline, above the centre; a block one does not. */
      .nf-compact [data-part='decrement-button'] svg,
      .nf-compact [data-part='increment-button'] svg {
        display: block;
      }
      .nf-compact [data-part='decrement-button']:hover:enabled:not([aria-disabled='true']),
      .nf-compact [data-part='increment-button']:hover:enabled:not([aria-disabled='true']) {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      /* Inset: the pill holds the buttons a pixel from its edge. */
      .nf-compact [data-part='decrement-button']:focus-visible,
      .nf-compact [data-part='increment-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* At the limit: still focusable, so aria-disabled, not disabled. A disabled field is
         faded by its wrapper already. */
      .nf-compact [data-part='decrement-button'][aria-disabled='true'],
      .nf-compact [data-part='increment-button'][aria-disabled='true'] {
        opacity: 0.5;
      }
      .nf-compact [data-part='decrement-button']:is(:disabled, [aria-disabled='true']),
      .nf-compact [data-part='increment-button']:is(:disabled, [aria-disabled='true']),
      .nf-compact [data-part='input']:disabled {
        cursor: not-allowed;
      }
      .nf-compact [data-part='input'] {
        box-sizing: border-box;
        width: 32px;
        height: 28px;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        text-align: center;
        font-variant-numeric: tabular-nums;
        outline: 2px solid transparent;
      }
    </style>
    <div class="nf-compact">
      <div class="item">
        <span class="name">Linen shirt</span>
        <span class="meta">Size M · Sand</span>
      </div>
      ${renderNumberField(
        args,
        html`
          <empty-tortilla-icon
            slot="decrement-icon"
            icon="lucide:minus"
            size="14"
          ></empty-tortilla-icon>
          <empty-tortilla-icon
            slot="increment-icon"
            icon="lucide:plus"
            size="14"
          ></empty-tortilla-icon>
        `,
      )}
    </div>
  `,
  play: inTestRunner(playCompact),
};
