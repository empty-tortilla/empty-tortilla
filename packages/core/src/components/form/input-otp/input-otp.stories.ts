import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/InputOtp',
  component: 'empty-tortilla-input-otp',
  tags: ['autodocs'],
  args: {
    errorLive: 'polite',
    autosubmit: false,
    digitLabel: 'Digit {index} of {total}',
    disabled: false,
    inputMode: 'numeric',
    invalid: false,
    length: 4,
    mask: false,
    maskChar: '•',
    placeholder: '○',
    readonly: false,
    required: false,
  },
  argTypes: {
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    locale: { control: 'text' },
    length: { control: 'number' },
    defaultValue: { control: 'text' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    invalid: { control: 'boolean' },
    required: { control: 'boolean' },
    requiredMessage: { control: 'text' },
    placeholder: { control: 'text' },
    label: { control: 'text' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    inputMode: { control: 'select', options: ['numeric', 'text'] },
    autosubmit: { control: 'boolean' },
    mask: { control: 'boolean' },
    maskChar: { control: 'text' },
    value: { control: 'text' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    groupClass: { control: 'text' },
    inputClass: { control: 'text' },
    digitLabel: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    name: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderOtp = (args: Record<string, any>) => html`
  <empty-tortilla-input-otp
    .errorLive=${args.errorLive ?? 'polite'}
    .length=${args.length ?? 4}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    ?invalid=${Boolean(args.invalid)}
    ?required=${Boolean(args.required)}
    .requiredMessage=${args.requiredMessage}
    .placeholder=${args.placeholder}
    .label=${args.label}
    .ariaLabel=${args.ariaLabel ?? null}
    .ariaLabelledby=${args.ariaLabelledby}
    .inputMode=${args.inputMode}
    .autosubmit=${args.autosubmit ?? false}
    .mask=${args.mask ?? false}
    .maskChar=${args.maskChar ?? '•'}
    .outerClass=${args.outerClass}
    .locale=${args.locale}
    .labelClass=${args.labelClass}
    .groupClass=${args.groupClass}
    .inputClass=${args.inputClass}
    .digitLabel=${args.digitLabel ?? 'Digit {index} of {total}'}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .name=${args.name}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
  ></empty-tortilla-input-otp>
`;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: four native text inputs in a row, one per character; type or paste a code and
 * focus moves on by itself.
 */
export const Default: Story = {
  args: { ariaLabel: 'One-time password', length: 4 },
  render: renderOtp,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const inputs = canvas.getAllByRole('textbox');
    expect(inputs).toHaveLength(4);
  }),
};

// ── Six digits ─────────────────────────────────────────────────────────────

export const SixDigits: Story = {
  name: 'Six digits',
  args: { ariaLabel: 'Verification code', length: 6 },
  render: renderOtp,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getAllByRole('textbox')).toHaveLength(6);
  }),
};

// ── Pre-filled ─────────────────────────────────────────────────────────────

export const PreFilled: Story = {
  name: 'Pre-filled',
  args: { ariaLabel: 'Code', defaultValue: '1234' },
  render: renderOtp,
  play: inTestRunner(async ({ canvasElement }) => {
    const inputs = canvasElement.querySelectorAll<HTMLInputElement>('[data-part="input"]');
    expect(inputs[0].value).toBe('1');
    expect(inputs[3].value).toBe('4');
  }),
};

// ── With label ─────────────────────────────────────────────────────────────

export const WithLabel: Story = {
  name: 'With label',
  args: { label: 'Verification code', length: 6 },
  render: renderOtp,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Verification code')).toBeInTheDocument();
  }),
};

// ── Numeric only ───────────────────────────────────────────────────────────

/**
 * Numeric is the default, so this looks like Default; it is here to try. Type a letter and it
 * is refused (the box stays empty, focus stays put); type a digit and focus moves on.
 */
export const NumericOnly: Story = {
  name: 'Numeric only',
  args: { ariaLabel: 'One-time password', length: 4, inputMode: 'numeric' },
  render: renderOtp,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const inputs = canvas.getAllByRole('textbox');
    await userEvent.click(inputs[0]);
    await userEvent.type(inputs[0], 'a');
    expect(inputs[0]).toHaveValue('');
    await userEvent.type(inputs[0], '7');
    expect(inputs[0]).toHaveValue('7');
    expect(inputs[1]).toHaveFocus();
  }),
};

// ── Alpha-numeric ──────────────────────────────────────────────────────────

export const AlphaNumeric: Story = {
  name: 'Alphanumeric',
  args: { ariaLabel: 'Invite code', length: 6, inputMode: 'text', placeholder: '·' },
  render: renderOtp,
};

// ── Readonly ───────────────────────────────────────────────────────────────

export const Readonly: Story = {
  args: { ariaLabel: 'Code', defaultValue: '1234', readonly: true },
  render: renderOtp,
};

// ── Disabled ───────────────────────────────────────────────────────────────

export const Disabled: Story = {
  args: { ariaLabel: 'Code', defaultValue: '1234', disabled: true },
  render: renderOtp,
  play: inTestRunner(async ({ canvasElement }) => {
    const inputs = canvasElement.querySelectorAll<HTMLInputElement>('[data-part="input"]');
    inputs.forEach((input) => expect(input.disabled).toBe(true));
  }),
};

// ── Invalid ────────────────────────────────────────────────────────────────

export const Invalid: Story = {
  parameters: { stateMarks: true },
  args: { ariaLabel: 'Code', defaultValue: '9999', invalid: true },
  render: renderOtp,
};

// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Verification code',
    length: 6,
    labelClass: 'mb-1.5 block text-sm font-medium text-fg data-[state=disabled]:text-fg-disabled',
    groupClass: 'flex gap-2',
    inputClass:
      'h-12 w-10 rounded-md border border-line-strong bg-surface text-center text-lg font-semibold text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring read-only:bg-subtle [&[data-state=invalid]]:border-danger [&[data-state=disabled]]:cursor-not-allowed [&[data-state=disabled]]:opacity-50',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'mt-1.5 block text-xs text-danger-fg',
  },
  render: renderOtp,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Verification code')).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { label: 'Verification code', length: 6 },
  render: (args) => html`
    <style>
      .css-otp [data-empty-tortilla-component-name='label'] {
        display: block;
        margin: 0 0 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-otp [data-part='group'] {
        display: flex;
        gap: 8px;
      }
      .css-otp [data-part='input'] {
        box-sizing: border-box;
        width: 40px;
        height: 48px;
        margin: 0;
        padding: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        font: inherit;
        font-size: 18px;
        font-weight: 600;
        color: var(--demo-fg);
        text-align: center;
      }
      .css-otp [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
      }
      .css-otp [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-otp [data-empty-tortilla-component-name='label'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
      }
      .css-otp [data-part='helper'],
      .css-otp [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-otp [data-part='error'] {
        color: var(--demo-danger-fg);
      }
      .css-otp [data-part='input']:read-only {
        background: var(--demo-subtle);
      }
      .css-otp [data-part='input'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-otp [data-part='input'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
    </style>
    <div class="css-otp">${renderOtp(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Verification code')).toBeInTheDocument();
  }),
};

// ── Numeric only — Tailwind styled ──────────────────────────────────────────

/** The Numeric only story, styled: type a letter and it is refused, type a digit and focus moves on. */
export const NumericOnlyTailwindStyled: Story = {
  name: 'Tailwind — Numeric only',
  parameters: { tailwind: true },
  args: {
    label: 'One-time password',
    length: 4,
    inputMode: 'numeric',
    labelClass: 'mb-1.5 block text-sm font-medium text-fg data-[state=disabled]:text-fg-disabled',
    groupClass: 'flex gap-2',
    inputClass:
      'h-12 w-10 rounded-md border border-line-strong bg-surface text-center text-lg font-semibold text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring read-only:bg-subtle [&[data-state=invalid]]:border-danger [&[data-state=disabled]]:cursor-not-allowed [&[data-state=disabled]]:opacity-50',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'mt-1.5 block text-xs text-danger-fg',
  },
  render: renderOtp,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const inputs = canvas.getAllByRole('textbox');
    await userEvent.click(inputs[0]);
    await userEvent.type(inputs[0], 'a');
    expect(inputs[0]).toHaveValue('');
    await userEvent.type(inputs[0], '9');
    expect(inputs[0]).toHaveValue('9');
  }),
};

// ── Numeric only — CSS styled ────────────────────────────────────────────────

/** The Numeric only story, styled: type a letter and it is refused, type a digit and focus moves on. */
export const NumericOnlyCSSStyled: Story = {
  name: 'CSS — Numeric only',
  parameters: { tailwind: false },
  args: { label: 'One-time password', length: 4, inputMode: 'numeric' },
  render: (args) => html`
    <style>
      .css-otp-numeric [data-empty-tortilla-component-name='label'] {
        display: block;
        margin: 0 0 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-otp-numeric [data-part='group'] {
        display: flex;
        gap: 8px;
      }
      .css-otp-numeric [data-part='input'] {
        box-sizing: border-box;
        width: 40px;
        height: 48px;
        margin: 0;
        padding: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        font: inherit;
        font-size: 18px;
        font-weight: 600;
        color: var(--demo-fg);
        text-align: center;
      }
      .css-otp-numeric [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
      }
      .css-otp-numeric [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-otp-numeric [data-empty-tortilla-component-name='label'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
      }
      .css-otp-numeric [data-part='helper'],
      .css-otp-numeric [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-otp-numeric [data-part='error'] {
        color: var(--demo-danger-fg);
      }
      .css-otp-numeric [data-part='input']:read-only {
        background: var(--demo-subtle);
      }
      .css-otp-numeric [data-part='input'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-otp-numeric [data-part='input'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
    </style>
    <div class="css-otp-numeric">${renderOtp(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const inputs = canvas.getAllByRole('textbox');
    await userEvent.click(inputs[0]);
    await userEvent.type(inputs[0], 'a');
    expect(inputs[0]).toHaveValue('');
    await userEvent.type(inputs[0], '9');
    expect(inputs[0]).toHaveValue('9');
  }),
};

// ── PIN: masked, submits on completion ─────────────────────────────────────
// `mask` shows a dot per filled box; `autosubmit` calls `requestSubmit()` on the owning
// form as soon as the fourth digit lands. The form's submit handler here only reports what it got.

const pinForm = (args: Record<string, any>, formClass = '', outputClass = '') => html`
  <form
    class=${formClass}
    @submit=${(e: SubmitEvent) => {
      e.preventDefault();
      const form = e.currentTarget as HTMLFormElement;
      const out = form.querySelector('output')!;
      out.textContent = `Submitted ${new FormData(form).get('pin')}`;
    }}
  >
    ${renderOtp(args)}
    <output class=${outputClass} aria-live="polite"></output>
  </form>
`;

export const TailwindMaskedPin: Story = {
  name: 'Tailwind — Masked PIN, auto-submit',
  parameters: { tailwind: true },
  args: {
    label: 'Card PIN',
    length: 4,
    name: 'pin',
    mask: true,
    autosubmit: true,
    labelClass: 'mb-1.5 block text-sm font-medium text-fg data-[state=disabled]:text-fg-disabled',
    groupClass: 'flex gap-2',
    inputClass:
      'h-12 w-12 rounded-md border border-line-strong bg-surface text-center text-2xl text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring read-only:bg-subtle [&[data-state=invalid]]:border-danger [&[data-state=disabled]]:cursor-not-allowed [&[data-state=disabled]]:opacity-50',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'mt-1.5 block text-xs text-danger-fg',
  },
  render: (args) => pinForm(args, 'flex flex-col gap-3', 'text-sm text-fg-muted'),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const inputs = canvas.getAllByRole('textbox');
    await userEvent.click(inputs[0]);
    await userEvent.keyboard('2468');
    expect(inputs[0]).toHaveValue('•');
    expect(await canvas.findByText('Submitted 2468')).toBeInTheDocument();
  }),
};

export const CSSMaskedPin: Story = {
  name: 'CSS — Masked PIN, auto-submit',
  parameters: { tailwind: false },
  args: { label: 'Card PIN', length: 4, name: 'pin', mask: true, autosubmit: true },
  render: (args) => html`
    <style>
      .css-pin {
        display: flex;
        flex-direction: column;
        gap: 12px;
        margin: 0;
      }
      .css-pin [data-empty-tortilla-component-name='label'] {
        display: block;
        margin: 0 0 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-pin [data-part='group'] {
        display: flex;
        gap: 8px;
      }
      .css-pin [data-part='input'] {
        box-sizing: border-box;
        width: 48px;
        height: 48px;
        margin: 0;
        padding: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        font: inherit;
        font-size: 24px;
        color: var(--demo-fg);
        text-align: center;
      }
      .css-pin [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
      }
      .css-pin [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-pin [data-empty-tortilla-component-name='label'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
      }
      .css-pin [data-part='helper'],
      .css-pin [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-pin [data-part='error'] {
        color: var(--demo-danger-fg);
      }
      .css-pin [data-part='input']:read-only {
        background: var(--demo-subtle);
      }
      .css-pin [data-part='input'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-pin [data-part='input'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-pin output {
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
    </style>
    ${pinForm(args, 'css-pin')}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const inputs = canvas.getAllByRole('textbox');
    await userEvent.click(inputs[0]);
    await userEvent.keyboard('1357');
    expect(await canvas.findByText('Submitted 1357')).toBeInTheDocument();
  }),
};

// ── Alphanumeric invite code, grouped 3–3 ──────────────────────────────────
// `inputMode="text"` takes letters as well as digits and brings up the full keyboard, so the
// boxes use a monospace face in capitals (the value keeps what was typed), and a six-character
// code reads in two halves: the third box, found by its `data-index`, keeps a wider gap after
// it. No extra markup, and the gap is logical, so it follows the writing direction.

const groupedPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const inputs = canvas.getAllByRole('textbox');
  expect(inputs).toHaveLength(6);
  expect(inputs[0]).toHaveAttribute('inputmode', 'text');
  await userEvent.click(inputs[0]);
  await userEvent.keyboard('k7q');
  expect(inputs[0]).toHaveValue('k');
  expect(inputs[2]).toHaveValue('q');
  expect(inputs[3]).toHaveFocus();
};

export const TailwindAlphanumericGrouped: Story = {
  name: 'Tailwind — Alphanumeric, grouped',
  parameters: { tailwind: true },
  args: {
    label: 'Invite code',
    length: 6,
    inputMode: 'text',
    placeholder: '·',
    helperText: 'Letters and numbers, as printed on your invitation.',
    labelClass: 'mb-1.5 block text-sm font-medium text-fg data-[state=disabled]:text-fg-disabled',
    groupClass: 'flex flex-wrap items-center gap-1.5',
    inputClass:
      'h-12 w-10 rounded-md border border-line-strong bg-surface text-center font-mono text-lg font-semibold uppercase text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring read-only:bg-subtle data-[index=2]:me-4 [&[data-state=invalid]]:border-danger [&[data-state=disabled]]:cursor-not-allowed [&[data-state=disabled]]:opacity-50',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'mt-1.5 block text-xs text-danger-fg',
  },
  render: renderOtp,
  play: inTestRunner(groupedPlay),
};

export const CSSAlphanumericGrouped: Story = {
  name: 'CSS — Alphanumeric, grouped',
  parameters: { tailwind: false },
  args: {
    label: 'Invite code',
    length: 6,
    inputMode: 'text',
    placeholder: '·',
    helperText: 'Letters and numbers, as printed on your invitation.',
  },
  render: (args) => html`
    <style>
      .css-otp-grouped [data-empty-tortilla-component-name='label'] {
        display: block;
        margin: 0 0 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-otp-grouped [data-part='group'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .css-otp-grouped [data-part='input'] {
        box-sizing: border-box;
        width: 40px;
        height: 48px;
        margin: 0;
        padding: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 18px;
        line-height: 28px;
        font-weight: 600;
        text-transform: uppercase;
        color: var(--demo-fg);
        text-align: center;
      }
      /* The wider gap after the third box splits the code into two halves. */
      .css-otp-grouped [data-part='input'][data-index='2'] {
        margin-inline-end: 16px;
      }
      .css-otp-grouped [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
      }
      .css-otp-grouped [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-otp-grouped [data-empty-tortilla-component-name='label'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
      }
      .css-otp-grouped [data-part='input']:read-only {
        background: var(--demo-subtle);
      }
      .css-otp-grouped [data-part='input'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-otp-grouped [data-part='input'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-otp-grouped [data-part='helper'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-otp-grouped [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
    </style>
    <div class="css-otp-grouped">${renderOtp(args)}</div>
  `,
  play: inTestRunner(groupedPlay),
};
