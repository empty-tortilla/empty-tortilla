import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/TextField',
  component: 'empty-tortilla-text-field',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    errorLive: 'polite',
    showCount: false,
    countLabel: '{count} / {max}',
    overLimitLabel: '{over} over the limit',
    disabled: false,
    invalid: false,
    label: 'Email address',
    multiline: false,
    readonly: false,
    required: false,
    resize: 'vertical',
    type: 'text',
    onEmptyTortillaTextFieldInput: fn(),
    onEmptyTortillaTextFieldChange: fn(),
    onEmptyTortillaTextFieldFocus: fn(),
    onEmptyTortillaTextFieldBlur: fn(),
    onEmptyTortillaTextFieldSubmit: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    showCount: { control: 'boolean' },
    countLabel: { control: 'text' },
    overLimitLabel: { control: 'text' },
    countClass: { control: 'text' },
    maxwords: { control: 'number' },
    threshold: { control: { type: 'range', min: 0, max: 100, step: 5 } },
    locale: { control: 'text' },
    label: { control: 'text' },
    placeholder: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
    required: { control: 'boolean' },
    readonly: { control: 'boolean' },
    type: { control: 'select', options: ['text', 'email', 'password', 'tel', 'url', 'search'] },
    value: { control: 'text' },
    defaultValue: { control: 'text' },
    requiredMessage: { control: 'text' },
    name: { control: 'text' },
    autocomplete: { control: 'text' },
    maxlength: { control: 'number' },
    minlength: { control: 'number' },
    inputId: { control: 'text' },
    ariaDescribedby: { control: 'text' },
    ariaLabel: { control: 'text' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    inputWrapperClass: { control: 'text' },
    prefixClass: { control: 'text' },
    inputClass: { control: 'text' },
    suffixClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
    multiline: { control: 'boolean' },
    rows: { control: 'number' },
    cols: { control: 'number' },
    resize: { control: 'inline-radio', options: ['none', 'vertical', 'horizontal', 'both'] },
    min: { control: 'text' },
    max: { control: 'text' },
    step: { control: 'text' },
    pattern: { control: 'text' },
    fieldInputMode: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderTextField = (args: Record<string, any>, slot: ReturnType<typeof html> = html``) => html`
  <empty-tortilla-text-field
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label ?? 'Email address'}
    .placeholder=${args.placeholder}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .requiredMessage=${args.requiredMessage}
    ?invalid=${Boolean(args.invalid)}
    ?disabled=${Boolean(args.disabled)}
    ?required=${Boolean(args.required)}
    ?readonly=${Boolean(args.readonly)}
    .type=${args.type ?? 'text'}
    .name=${args.name}
    .autocomplete=${args.autocomplete}
    .maxlength=${args.maxlength}
    .minlength=${args.minlength}
    .inputId=${args.inputId}
    .ariaDescribedby=${args.ariaDescribedby}
    .ariaLabel=${args.ariaLabel}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .inputWrapperClass=${args.inputWrapperClass}
    .prefixClass=${args.prefixClass}
    .inputClass=${args.inputClass}
    .suffixClass=${args.suffixClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    .showCount=${Boolean(args.showCount)}
    .countLabel=${args.countLabel ?? '{count} / {max}'}
    .overLimitLabel=${args.overLimitLabel ?? '{over} over the limit'}
    .countClass=${args.countClass}
    .maxwords=${args.maxwords}
    .threshold=${args.threshold}
    .locale=${args.locale}
    @emptyTortillaTextFieldInput="${args.onEmptyTortillaTextFieldInput}"
    @emptyTortillaTextFieldChange="${args.onEmptyTortillaTextFieldChange}"
    @emptyTortillaTextFieldSubmit="${args.onEmptyTortillaTextFieldSubmit}"
    @emptyTortillaTextFieldFocus="${args.onEmptyTortillaTextFieldFocus}"
    @emptyTortillaTextFieldBlur="${args.onEmptyTortillaTextFieldBlur}"
    .multiline=${Boolean(args.multiline)}
    .rows=${args.rows}
    .cols=${args.cols}
    .resize=${args.resize ?? 'vertical'}
    .min=${args.min}
    .max=${args.max}
    .step=${args.step}
    .pattern=${args.pattern}
    .fieldInputMode=${args.fieldInputMode}
  >
    ${slot}
  </empty-tortilla-text-field>
`;

/**
 * The look the `Tailwind — …` stories share. The field stacks label, box and helper 6px apart
 * (its outer element is reached from `outerClass`); the box is 36px tall with its border and
 * the input fills it, so the box, not the input, sets the height.
 */
const FIELD_TW =
  '[&_[data-empty-tortilla-component-name=field]]:flex [&_[data-empty-tortilla-component-name=field]]:flex-col [&_[data-empty-tortilla-component-name=field]]:gap-1.5';
const TW_LABEL = 'text-sm font-medium text-fg';
const TW_WRAPPER =
  'flex h-9 items-center rounded-md border border-line-strong bg-surface focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring data-[state=invalid]:border-danger data-[state=readonly]:bg-subtle data-[state=disabled]:opacity-50';
const TW_INPUT =
  'h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-fg outline-hidden placeholder:text-fg-subtle disabled:cursor-not-allowed';
/** The input when the box holds a prefix or suffix too: the box carries the 12px padding. */
const TW_AFFIX_INPUT =
  'h-full min-w-0 flex-1 bg-transparent text-sm text-fg outline-hidden placeholder:text-fg-subtle disabled:cursor-not-allowed';
const TW_HELPER = 'text-xs text-fg-subtle';
const TW_ERROR = 'text-xs text-danger-fg';

/**
 * The same look for the `CSS — …` stories, under `.tf-css`. With no Tailwind preflight the
 * input brings the browser's own border, padding and font, so each is reset here.
 */
const CSS_FIELD = html`
  <style>
    .tf-css [data-empty-tortilla-component-name='text-field'] {
      inline-size: min(20rem, 100%);
    }
    .tf-css [data-empty-tortilla-component-name='field'] {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .tf-css label[data-empty-tortilla-component-name='label'] {
      font-size: 14px;
      font-weight: 500;
      line-height: 20px;
      color: var(--demo-fg);
    }
    .tf-css [data-part='input-wrapper'] {
      display: flex;
      align-items: center;
      box-sizing: border-box;
      block-size: 36px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      background: var(--demo-surface);
    }
    .tf-css [data-part='input-wrapper']:focus-within {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .tf-css [data-part='input-wrapper'][data-state='invalid'] {
      border-color: var(--demo-danger);
    }
    .tf-css [data-part='input-wrapper'][data-state='readonly'] {
      background: var(--demo-subtle);
    }
    .tf-css [data-part='input-wrapper'][data-state='disabled'] {
      opacity: 0.5;
    }
    .tf-css [data-part='input'] {
      flex: 1;
      box-sizing: border-box;
      block-size: 100%;
      min-inline-size: 0;
      margin: 0;
      padding: 0 12px;
      border: 0;
      outline: 2px solid transparent;
      background: transparent;
      color: var(--demo-fg);
      font: inherit;
      font-size: 14px;
      line-height: 20px;
    }
    .tf-css [data-part='input']::placeholder {
      color: var(--demo-fg-subtle);
      opacity: 1;
    }
    .tf-css [data-part='input']:disabled {
      cursor: not-allowed;
    }
    .tf-css [data-part='helper'] {
      font-size: 12px;
      line-height: 16px;
      color: var(--demo-fg-subtle);
    }
    .tf-css [data-part='error'] {
      font-size: 12px;
      line-height: 16px;
      color: var(--demo-danger-fg);
    }
  </style>
`;

/**
 * Bare by design: the label and a native email input, one after the other.
 */
export const Default: Story = {
  args: { type: 'email', label: 'Email address', placeholder: 'you@example.com' },
  render: (args) => renderTextField(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox');
    await userEvent.click(input);
    await userEvent.type(input, 'hello@example.com');
    expect(args.onEmptyTortillaTextFieldInput).toHaveBeenCalled();
  }),
};

export const WithHelper: Story = {
  args: {
    label: 'Username',
    helperText: 'Only letters, numbers and underscores.',
    placeholder: 'john_doe',
  },
  render: (args) => renderTextField(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Only letters, numbers and underscores.')).toBeInTheDocument();
    expect(canvas.getByRole('textbox')).toBeInTheDocument();
  }),
};

export const Invalid: Story = {
  args: {
    label: 'Email',
    type: 'email',
    invalid: true,
    errorText: 'Please enter a valid email address.',
    value: 'not-an-email',
  },
  render: (args) => renderTextField(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Please enter a valid email address.')).toBeInTheDocument();
    expect(canvas.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
  }),
};

export const Disabled: Story = {
  args: { type: 'email', label: 'Email', value: 'locked@example.com', disabled: true },
  render: (args) => renderTextField(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('textbox')).toBeDisabled();
  }),
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Email address',
    type: 'email',
    helperText: "We'll never share your email.",
    placeholder: 'you@example.com',
    outerClass: `w-full max-w-80 ${FIELD_TW}`,
    labelClass: TW_LABEL,
    inputWrapperClass: TW_WRAPPER,
    inputClass: TW_INPUT,
    helperClass: TW_HELPER,
  },
  render: (args) => renderTextField(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText("We'll never share your email.")).toBeInTheDocument();
    const input = canvas.getByRole('textbox');
    await userEvent.click(input);
    await userEvent.type(input, 'test@example.com');
    expect(args.onEmptyTortillaTextFieldInput).toHaveBeenCalled();
  }),
};

export const TailwindInvalid: Story = {
  name: 'Tailwind — Invalid state',
  parameters: { tailwind: true },
  args: {
    label: 'Email address',
    type: 'email',
    invalid: true,
    errorText: 'Please enter a valid email.',
    value: 'not-valid',
    outerClass: `w-full max-w-80 ${FIELD_TW}`,
    labelClass: TW_LABEL,
    inputWrapperClass: TW_WRAPPER,
    inputClass: TW_INPUT,
    errorClass: TW_ERROR,
  },
  render: (args) => renderTextField(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Please enter a valid email.')).toBeInTheDocument();
    expect(canvas.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: {
    label: 'Email address',
    type: 'email',
    helperText: "We'll never share your email.",
    placeholder: 'you@example.com',
  },
  render: (args) =>
    html`${CSS_FIELD}
      <div class="tf-css">${renderTextField(args)}</div>`,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText("We'll never share your email.")).toBeInTheDocument();
    const input = canvas.getByRole('textbox');
    await userEvent.type(input, 'hello');
    expect(args.onEmptyTortillaTextFieldInput).toHaveBeenCalled();
  }),
};

export const WithPrefixSuffix: Story = {
  name: 'Tailwind — With prefix and suffix icons',
  parameters: { tailwind: true },
  args: {
    label: 'Search',
    placeholder: 'Search...',
    outerClass: `w-full max-w-80 ${FIELD_TW}`,
    labelClass: TW_LABEL,
    inputWrapperClass: `${TW_WRAPPER} gap-2 px-3`,
    prefixClass: 'flex shrink-0 text-fg-subtle empty:hidden',
    inputClass: TW_AFFIX_INPUT,
    suffixClass: 'flex shrink-0 text-fg-subtle empty:hidden',
  },
  render: (args) =>
    renderTextField(
      args,
      html`
        <empty-tortilla-icon slot="prefix" icon="lucide:search"></empty-tortilla-icon>
        <empty-tortilla-icon slot="suffix" icon="lucide:x"></empty-tortilla-icon>
      `,
    ),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox');
    await userEvent.type(input, 'hello');
    expect(args.onEmptyTortillaTextFieldInput).toHaveBeenCalled();
  }),
};

// ── Read-only ──────────────────────────────────────────────────────────────
// Locked, not switched off: the control stays focusable and tabbable and is
// announced read-only. Inherited from an ancestor fieldset with `readonly` set.

export const Readonly: Story = {
  args: { type: 'email', label: 'Email', value: 'ada@example.com', readonly: true },
  render: (args) => renderTextField(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-text-field')!;
    expect(host).toHaveAttribute('readonly');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
  }),
};

export const CSSInvalid: Story = {
  name: 'CSS — Invalid state',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: {
    label: 'Email address',
    type: 'email',
    invalid: true,
    errorText: 'Please enter a valid email.',
    value: 'not-valid',
  },
  render: (args) =>
    html`${CSS_FIELD}
      <div class="tf-css">${renderTextField(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Please enter a valid email.')).toBeInTheDocument();
    // The red border is decoration; `aria-invalid` is what carries the state.
    expect(canvas.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
  }),
};

export const CSSWithPrefixSuffix: Story = {
  name: 'CSS — With prefix and suffix icons',
  parameters: { tailwind: false },
  args: {
    label: 'Search',
    placeholder: 'Search...',
  },
  render: (args) => html`
    ${CSS_FIELD}
    <style>
      .tf-css-affix [data-part='input-wrapper'] {
        gap: 8px;
        padding-inline: 12px;
      }
      .tf-css-affix [data-part='prefix'],
      .tf-css-affix [data-part='suffix'] {
        display: flex;
        flex: none;
        color: var(--demo-fg-subtle);
      }
      .tf-css-affix [data-part='prefix']:empty,
      .tf-css-affix [data-part='suffix']:empty {
        display: none;
      }
      .tf-css-affix [data-part='prefix'] svg,
      .tf-css-affix [data-part='suffix'] svg {
        display: block;
      }
      .tf-css-affix [data-part='input'] {
        padding: 0;
      }
    </style>
    <div class="tf-css tf-css-affix">
      ${renderTextField(
        args,
        html`
          <empty-tortilla-icon slot="prefix" icon="lucide:search"></empty-tortilla-icon>
          <empty-tortilla-icon slot="suffix" icon="lucide:x"></empty-tortilla-icon>
        `,
      )}
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole('textbox'), 'hello');
    expect(args.onEmptyTortillaTextFieldInput).toHaveBeenCalled();
  }),
};

// ── Character count ────────────────────────────────────────────────────────────
// `showCount` turns `maxlength` into a soft limit: typing continues past it, the count reads
// the overrun and the field goes invalid until the text is back under the limit.

const countPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const input = canvas.getByRole('textbox');
  const count = canvasElement.querySelector('[data-part="count"]')!;
  await userEvent.clear(input);
  await userEvent.type(input, 'Ada');
  await waitFor(() => expect(count).toHaveTextContent('3 / 12'));
  await userEvent.type(input, ' Lovelace, 1815');
  await waitFor(() => expect(count).toHaveTextContent('6 over the limit'));
  expect(count).toHaveAttribute('data-state', 'over');
  expect(input).toHaveAttribute('aria-invalid', 'true');
};

export const CharacterCount: Story = {
  name: 'Character count',
  args: {
    label: 'Display name',
    maxlength: 12,
    showCount: true,
    helperText: 'Up to 12 characters.',
  },
  render: (args) => renderTextField(args),
  play: inTestRunner(countPlay),
};

/**
 * Helper left, count right, on one row under the field. The count is rendered inside the
 * field's `control` part beside the input wrapper; `display: contents` on that part lifts
 * both onto the field's grid so the count can share a row with the helper.
 */
const COUNT_GRID_TW =
  '[&_[data-empty-tortilla-component-name=field]]:grid [&_[data-empty-tortilla-component-name=field]]:grid-cols-[1fr_auto] [&_[data-empty-tortilla-component-name=field]]:gap-x-3 [&_[data-empty-tortilla-component-name=field]]:gap-y-1.5 [&_[data-empty-tortilla-component-name=field]>*]:col-span-2 [&_[data-part=control]]:contents [&_[data-part=input-wrapper]]:col-span-2 [&_[data-part=count]]:self-center [&_[data-part=count]]:col-start-2 [&_[data-part=count]]:col-span-1 [&_[data-part=count]]:row-start-3 [&_[data-part=helper]]:self-center [&_[data-part=helper]]:col-start-1 [&_[data-part=helper]]:col-span-1 [&_[data-part=helper]]:row-start-3 [&_[data-part=error]]:col-span-2 [&_[data-part=error]]:row-start-4';

export const TailwindCharacterCount: Story = {
  name: 'Tailwind — Character count',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    label: 'Display name',
    value: '',
    maxlength: 12,
    showCount: true,
    helperText: 'Up to 12 characters.',
    outerClass: `w-full max-w-72 ${COUNT_GRID_TW}`,
    inputWrapperClass:
      'flex h-9 items-center rounded-md border border-line-strong bg-surface motion-safe:transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring has-[[aria-invalid=true]]:border-danger',
    countClass:
      'justify-self-end whitespace-nowrap rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-fg-muted motion-safe:transition-colors data-[state=over]:bg-danger-soft data-[state=over]:text-danger-fg',
  },
  render: (args) => renderTextField(args),
  play: inTestRunner(countPlay),
};

export const CSSCharacterCount: Story = {
  name: 'CSS — Character count',
  parameters: { tailwind: false },
  args: {
    ...CSSStyled.args,
    label: 'Display name',
    value: '',
    maxlength: 12,
    showCount: true,
    helperText: 'Up to 12 characters.',
  },
  render: (args) => html`
    ${CSS_FIELD}
    <style>
      .tf-count {
        inline-size: min(18rem, 100%);
      }
      /* Helper left, count right, one row: the control part is lifted onto the field's grid. */
      .tf-count [data-empty-tortilla-component-name='field'] {
        display: grid;
        grid-template-columns: 1fr auto;
        column-gap: 12px;
        row-gap: 6px;
      }
      .tf-count [data-empty-tortilla-component-name='field'] > *,
      .tf-count [data-part='input-wrapper'] {
        grid-column: 1 / -1;
      }
      .tf-count [data-part='control'] {
        display: contents;
      }
      .tf-count [data-part='count'] {
        grid-column: 2;
        grid-row: 3;
        justify-self: end;
        align-self: center;
        padding: 2px 8px;
        border-radius: 9999px;
        background: var(--demo-muted);
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        color: var(--demo-fg-muted);
      }
      .tf-count [data-part='count'][data-state='over'] {
        background: var(--demo-danger-soft);
        color: var(--demo-danger-fg);
      }
      /* Invalid only once the text runs over the soft limit: aria-invalid carries it. */
      .tf-count [data-part='input-wrapper']:has([aria-invalid='true']) {
        border-color: var(--demo-danger);
      }
      @media (prefers-reduced-motion: no-preference) {
        .tf-count [data-part='input-wrapper'] {
          transition: border-color 0.15s ease;
        }
        .tf-count [data-part='count'] {
          transition:
            background-color 0.15s ease,
            color 0.15s ease;
        }
      }
      .tf-count [data-part='helper'] {
        grid-column: 1;
        grid-row: 3;
        align-self: center;
      }
      .tf-count [data-part='error'] {
        grid-column: 1 / -1;
        grid-row: 4;
      }
    </style>
    <div class="tf-css tf-count">${renderTextField(args)}</div>
  `,
  play: inTestRunner(countPlay),
};

// ── Clear button (a button in the `suffix` slot) ──────────────────────────────────────────
// The clear affordance is a `<button>` slotted as the suffix. The wrapper's input handler shows
// it while there is a value; clicking writes an empty value into the native input, dispatches
// `input` so the component and any listeners follow, and returns focus to the field.

const syncClear = (e: Event) => {
  const root = e.currentTarget as HTMLElement;
  const value = (e as CustomEvent<string>).detail;
  root.querySelector<HTMLButtonElement>('[data-clear]')!.hidden = !value;
};

const clearField = async (e: Event) => {
  const btn = e.currentTarget as HTMLButtonElement;
  const field = btn.closest('empty-tortilla-text-field') as HTMLElement & {
    getInputElement(): Promise<HTMLInputElement | null>;
  };
  const input = await field.getInputElement();
  if (!input) return;
  input.value = '';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.focus();
};

const clearable = (args: Record<string, any>, classes: Record<string, string>) => html`
  <div class=${`clear-demo ${classes.root ?? ''}`.trim()} @emptyTortillaTextFieldInput=${syncClear}>
    ${renderTextField(
      args,
      html`
        <button
          slot="suffix"
          type="button"
          class=${classes.button ?? ''}
          data-clear
          aria-label="Clear search"
          ?hidden=${!args.value}
          @click=${clearField}
        >
          <empty-tortilla-icon icon="lucide:x" size="16px"></empty-tortilla-icon>
        </button>
      `,
    )}
  </div>
`;

const clearPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const input = canvas.getByRole('searchbox');
  const clear = canvasElement.querySelector<HTMLButtonElement>('[data-clear]')!;
  expect(clear.hidden).toBe(true);
  await userEvent.type(input, 'tortilla');
  await waitFor(() => expect(clear.hidden).toBe(false));
  await userEvent.click(canvas.getByRole('button', { name: 'Clear search' }));
  await waitFor(() => expect(input).toHaveValue(''));
  expect(clear.hidden).toBe(true);
  expect(input).toHaveFocus();
};

/**
 * A clear button slotted as the `suffix`. It is hidden while the field is empty: type something
 * and the ✕ appears. Pressing it empties the field and puts focus back in it.
 */
export const TailwindClearButton: Story = {
  name: 'Tailwind — Clear button',
  parameters: { tailwind: true },
  args: {
    label: 'Search',
    type: 'search',
    placeholder: 'Search components',
    autocomplete: 'off',
    outerClass: `w-full max-w-72 ${FIELD_TW}`,
    labelClass: TW_LABEL,
    // The box's outline follows the input only: a focused clear button shows its own, inset.
    inputWrapperClass:
      'flex h-9 items-center rounded-md border border-line-strong bg-surface ps-3 pe-1 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring',
    inputClass:
      'h-full min-w-0 flex-1 bg-transparent pe-2 text-sm text-fg outline-hidden placeholder:text-fg-subtle [&::-webkit-search-cancel-button]:hidden',
    suffixClass: 'flex shrink-0',
  },
  render: (args) =>
    clearable(args, {
      button:
        'grid size-7 cursor-pointer place-items-center rounded-sm text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&_svg]:block',
    }),
  play: inTestRunner(clearPlay),
};

/**
 * A clear button slotted as the `suffix`. It is hidden while the field is empty: type something
 * and the ✕ appears. Pressing it empties the field and puts focus back in it.
 */
export const CSSClearButton: Story = {
  name: 'CSS — Clear button',
  parameters: { tailwind: false },
  args: {
    label: 'Search',
    type: 'search',
    placeholder: 'Search components',
    autocomplete: 'off',
  },
  render: (args) => html`
    ${CSS_FIELD}
    <style>
      .css-clearable [data-empty-tortilla-component-name='text-field'] {
        inline-size: min(18rem, 100%);
      }
      .css-clearable [data-part='input-wrapper'] {
        padding-inline: 12px 4px;
      }
      /* The box's outline follows the input only: a focused clear button shows its own, inset. */
      .css-clearable [data-part='input-wrapper']:focus-within {
        outline: none;
      }
      .css-clearable [data-part='input-wrapper']:has(input:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-clearable [data-part='input'] {
        padding: 0;
        padding-inline-end: 8px;
      }
      .css-clearable [data-part='input']::-webkit-search-cancel-button {
        display: none;
      }
      .css-clearable [data-part='suffix'] {
        display: flex;
        flex: none;
      }
      .css-clearable [data-clear] {
        display: grid;
        place-items: center;
        box-sizing: border-box;
        inline-size: 28px;
        block-size: 28px;
        margin: 0;
        border: 0;
        border-radius: var(--demo-radius-sm);
        padding: 0;
        background: transparent;
        color: var(--demo-fg-muted);
        cursor: pointer;
      }
      .css-clearable [data-clear] svg {
        display: block;
      }
      .css-clearable [data-clear][hidden] {
        display: none;
      }
      .css-clearable [data-clear]:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .css-clearable [data-clear]:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
    </style>
    ${clearable(args, { root: 'tf-css css-clearable' })}
  `,
  play: inTestRunner(clearPlay),
};

// ── Floating label (PrimeReact FloatLabel / IftaLabel) ─────────────────────
// CSS only, on the existing parts: the real `<label>` sits inside the box like a placeholder
// and moves to the top edge once the input has focus or a value. "Has a value" is
// `:not(:placeholder-shown)`, which needs a placeholder — a single space, so nothing extra is
// shown or read. The label stays a real, associated `<label>` the whole time; nothing about
// the accessible name changes, only where it is painted.

const floatingPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const input = canvas.getByRole('textbox', { name: /Full name/ });
  const label = canvasElement.querySelector<HTMLElement>('label')!;
  const restTop = label.getBoundingClientRect().top;
  await userEvent.click(input);
  await userEvent.type(input, 'Ada Lovelace');
  input.blur();
  // Filled and blurred: the label stays up.
  await waitFor(() => expect(label.getBoundingClientRect().top).toBeLessThan(restTop));
};

export const TailwindFloatingLabel: Story = {
  name: 'Tailwind — Floating label',
  parameters: { tailwind: true },
  args: {
    label: 'Full name',
    placeholder: ' ',
    helperText: 'As it appears on your passport.',
    autocomplete: 'name',
    // A 48px box: the floated label (12px) and the value (14px) each need a line of their own.
    outerClass: `group relative w-full max-w-sm ${FIELD_TW}`,
    labelClass:
      'pointer-events-none absolute start-3 top-3.5 text-sm text-fg-subtle motion-safe:transition-all motion-safe:duration-150 group-has-[input:focus]:top-1.5 group-has-[input:focus]:text-xs group-has-[input:focus]:font-medium group-has-[input:focus]:text-accent-fg group-has-[input:not(:placeholder-shown)]:top-1.5 group-has-[input:not(:placeholder-shown)]:text-xs group-has-[input:not(:placeholder-shown)]:font-medium',
    // The states the plain styled field has (invalid, read-only, disabled), on the taller box.
    inputWrapperClass:
      'flex h-12 rounded-md border border-line-strong bg-surface focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring data-[state=invalid]:border-danger data-[state=readonly]:bg-subtle data-[state=disabled]:opacity-50',
    inputClass:
      'h-full w-full min-w-0 bg-transparent px-3 pt-5 pb-1.5 text-sm text-fg outline-hidden disabled:cursor-not-allowed',
    helperClass: TW_HELPER,
    errorClass: TW_ERROR,
  },
  render: (args) => renderTextField(args),
  play: inTestRunner(floatingPlay),
};

export const CSSFloatingLabel: Story = {
  name: 'CSS — Floating label',
  parameters: { tailwind: false },
  args: {
    label: 'Full name',
    placeholder: ' ',
    helperText: 'As it appears on your passport.',
    autocomplete: 'name',
  },
  render: (args) => html`
    ${CSS_FIELD}
    <style>
      /* A 48px box: the floated label (12px) and the value (14px) each need a line of their own. */
      .css-float-demo [data-empty-tortilla-component-name='text-field'] {
        position: relative;
        inline-size: min(384px, 100%);
      }
      .css-float-demo label[data-empty-tortilla-component-name='label'] {
        position: absolute;
        inset-block-start: 14px;
        inset-inline-start: 12px;
        font-size: 14px;
        font-weight: 400;
        line-height: 20px;
        color: var(--demo-fg-subtle);
        pointer-events: none;
      }
      .css-float-demo
        [data-empty-tortilla-component-name='text-field']:has(input:focus)
        label[data-empty-tortilla-component-name='label'],
      .css-float-demo
        [data-empty-tortilla-component-name='text-field']:has(input:not(:placeholder-shown))
        label[data-empty-tortilla-component-name='label'] {
        inset-block-start: 6px;
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
      }
      .css-float-demo
        [data-empty-tortilla-component-name='text-field']:has(input:focus)
        label[data-empty-tortilla-component-name='label'] {
        color: var(--demo-accent-fg);
      }
      .css-float-demo [data-part='input-wrapper'] {
        align-items: stretch;
        block-size: 48px;
      }
      .css-float-demo [data-part='input'] {
        inline-size: 100%;
        padding: 20px 12px 6px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-float-demo label[data-empty-tortilla-component-name='label'] {
          transition:
            inset-block-start 0.15s,
            font-size 0.15s,
            line-height 0.15s,
            color 0.15s;
        }
      }
    </style>
    <div class="tf-css css-float-demo">${renderTextField(args)}</div>
  `,
  play: inTestRunner(floatingPlay),
};

// ── Expandable search (Carbon ExpandableSearch) ─────────────────────────────
// CSS only, on the existing parts: collapsed to its magnifier while empty and unfocused, the
// field opens when the input takes focus — by Tab, or by a click on the magnifier, which only
// forwards focus. The input is the one tab stop and keeps its real (visually hidden) label;
// a native `type="search"` clears on Escape. Collapsing waits until the field is empty again.

const SEARCH_ICON = html`<svg
  viewBox="0 0 20 20"
  fill="none"
  stroke="currentColor"
  stroke-width="1.8"
  aria-hidden="true"
>
  <circle cx="8.5" cy="8.5" r="5.5" />
  <path d="m13 13 4 4" stroke-linecap="round" />
</svg>`;

/**
 * The magnifier forwards a press to the input; it is not a control of its own. On `mousedown`,
 * not `click`, so the field starts opening on the press rather than on release — and
 * `preventDefault` keeps an open field from losing focus (and starting to close) mid-press.
 */
const focusSearch = (e: MouseEvent) => {
  if (e.button !== 0) return;
  e.preventDefault();
  (e.currentTarget as HTMLElement)
    .closest('empty-tortilla-text-field')
    ?.querySelector<HTMLInputElement>('input')
    ?.focus();
};

const searchIcon = html`<span slot="prefix" data-search-icon @mousedown=${focusSearch}
  >${SEARCH_ICON}</span
>`;

const expandableSearchArgs = {
  label: 'Search the catalogue',
  type: 'search',
  placeholder: 'Search',
  autocomplete: 'off',
};

const expandablePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const input = canvas.getByRole('searchbox', { name: 'Search the catalogue' });
  const wrapper = canvasElement.querySelector<HTMLElement>('[data-part="input-wrapper"]')!;
  const collapsed = wrapper.getBoundingClientRect().width;
  await userEvent.click(canvasElement.querySelector<HTMLElement>('[data-search-icon]')!);
  expect(input).toHaveFocus();
  await waitFor(() => expect(wrapper.getBoundingClientRect().width).toBeGreaterThan(collapsed));
  await userEvent.type(input, 'lamps');
  input.blur();
  // Holding a query, it stays open.
  await waitFor(() => expect(wrapper.getBoundingClientRect().width).toBeGreaterThan(collapsed));
};

/**
 * Collapsed to its magnifier while empty and unfocused: click the magnifier or Tab to the field
 * and it opens. It stays open while it holds a query, and Escape clears it. Styles only, on the
 * existing parts; the input keeps its real, visually hidden label.
 */
export const TailwindExpandableSearch: Story = {
  name: 'Tailwind — Expandable search',
  parameters: { tailwind: true },
  args: {
    ...expandableSearchArgs,
    labelClass: 'sr-only',
    // Collapsed, a 36px circle; the magnifier fills the inside of the border so it sits centred.
    inputWrapperClass:
      'flex h-9 w-9 max-w-full items-center overflow-clip rounded-full border border-line-strong bg-surface motion-safe:transition-[width] motion-safe:duration-200 focus-within:w-72 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring has-[input:not(:placeholder-shown)]:w-72',
    prefixClass:
      'flex aspect-square h-full shrink-0 cursor-pointer items-center justify-center text-fg-muted [&_svg]:size-4',
    inputClass:
      'h-full min-w-0 flex-1 bg-transparent pe-3 text-sm text-fg outline-hidden placeholder:text-fg-subtle [&::-webkit-search-cancel-button]:cursor-pointer',
  },
  render: (args) => renderTextField(args, searchIcon),
  play: inTestRunner(expandablePlay),
};

/**
 * Collapsed to its magnifier while empty and unfocused: click the magnifier or Tab to the field
 * and it opens. It stays open while it holds a query, and Escape clears it. Styles only, on the
 * existing parts; the input keeps its real, visually hidden label.
 */
export const CSSExpandableSearch: Story = {
  name: 'CSS — Expandable search',
  parameters: { tailwind: false },
  args: { ...expandableSearchArgs, outerClass: 'expandable-search' },
  render: (args) => html`
    <style>
      .expandable-search label[data-empty-tortilla-component-name='label'] {
        position: absolute;
        inline-size: 1px;
        block-size: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      /* Collapsed, a 36px circle; the magnifier fills the inside of the border so it sits centred. */
      .expandable-search [data-part='input-wrapper'] {
        display: flex;
        align-items: center;
        box-sizing: border-box;
        inline-size: 36px;
        max-inline-size: 100%;
        block-size: 36px;
        /* clip, not hidden: hidden makes a scroll container, which scrolls to the focused input and jolts the icon. */
        overflow: clip;
        border: 1px solid var(--demo-line-strong);
        border-radius: 9999px;
        background: var(--demo-surface);
      }
      .expandable-search [data-part='input-wrapper']:focus-within,
      .expandable-search [data-part='input-wrapper']:has(input:not(:placeholder-shown)) {
        inline-size: 18rem;
      }
      .expandable-search [data-part='input-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .expandable-search [data-part='prefix'] {
        display: flex;
        flex: none;
        align-items: center;
        justify-content: center;
        block-size: 100%;
        aspect-ratio: 1;
        color: var(--demo-fg-muted);
        cursor: pointer;
      }
      .expandable-search [data-part='prefix'] svg {
        display: block;
        inline-size: 16px;
        block-size: 16px;
      }
      .expandable-search [data-part='input'] {
        flex: 1;
        box-sizing: border-box;
        block-size: 100%;
        min-inline-size: 0;
        margin: 0;
        padding: 0;
        padding-inline-end: 12px;
        border: none;
        outline: 2px solid transparent;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
      }
      .expandable-search [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      @media (prefers-reduced-motion: no-preference) {
        .expandable-search [data-part='input-wrapper'] {
          transition: inline-size 0.2s ease;
        }
      }
    </style>
    ${renderTextField(args, searchIcon)}
  `,
  play: inTestRunner(expandablePlay),
};

// ── Multi-line ─────────────────────────────────────────────────────────────
// `multiline` swaps the `<input>` for a `<textarea>` inside the same wrapper, prefix and suffix.
// The layout changes with it: the wrapper stretches to the text's height, so the prefix icon
// sits against the first line instead of the middle, and `resize` lets the reader drag the
// field taller.

const multilineArgs = {
  label: 'Delivery instructions',
  multiline: true,
  rows: 3,
  resize: 'vertical',
  placeholder: 'Gate code, floor, where to leave the parcel',
  helperText: 'Shown to the courier on the day.',
  autocomplete: 'off',
};

const pinIcon = html`<empty-tortilla-icon
  slot="prefix"
  icon="lucide:map-pin"
></empty-tortilla-icon>`;

const multilinePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const control = canvas.getByRole('textbox', { name: 'Delivery instructions' });
  expect(control.tagName).toBe('TEXTAREA');
  await userEvent.type(control, 'Gate 4{enter}Leave it with the concierge');
  expect(control).toHaveValue('Gate 4\nLeave it with the concierge');
};

export const TailwindMultiline: Story = {
  name: 'Tailwind — Multi-line',
  parameters: { tailwind: true },
  args: {
    ...multilineArgs,
    outerClass: `w-full max-w-80 ${FIELD_TW}`,
    labelClass: TW_LABEL,
    // The icon's 10px top padding puts its centre on the first line's (1px border + 8px + 10px).
    inputWrapperClass:
      'flex items-start gap-2 rounded-md border border-line-strong bg-surface ps-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring data-[state=invalid]:border-danger data-[state=readonly]:bg-subtle data-[state=disabled]:opacity-50',
    prefixClass: 'flex shrink-0 pt-2.5 text-fg-subtle',
    inputClass:
      'block min-h-16 min-w-0 flex-1 bg-transparent py-2 pe-3 text-sm leading-5 text-fg outline-hidden placeholder:text-fg-subtle disabled:cursor-not-allowed',
    suffixClass: 'hidden',
    helperClass: TW_HELPER,
  },
  render: (args) => renderTextField(args, pinIcon),
  play: inTestRunner(multilinePlay),
};

export const CSSMultiline: Story = {
  name: 'CSS — Multi-line',
  parameters: { tailwind: false },
  args: { ...multilineArgs },
  render: (args) => html`
    ${CSS_FIELD}
    <style>
      /* The icon's 10px top padding puts its centre on the first line's (1px border + 8px + 10px). */
      .tf-css-multiline [data-part='input-wrapper'] {
        align-items: flex-start;
        gap: 8px;
        block-size: auto;
        padding-inline-start: 12px;
      }
      .tf-css-multiline [data-part='prefix'] {
        display: flex;
        flex: none;
        padding-block-start: 10px;
        color: var(--demo-fg-subtle);
      }
      .tf-css-multiline [data-part='prefix'] svg {
        display: block;
      }
      .tf-css-multiline [data-part='suffix'] {
        display: none;
      }
      .tf-css-multiline [data-part='input'] {
        display: block;
        block-size: auto;
        min-block-size: 64px;
        padding-block: 8px;
        padding-inline: 0 12px;
      }
    </style>
    <div class="tf-css tf-css-multiline">${renderTextField(args, pinIcon)}</div>
  `,
  play: inTestRunner(multilinePlay),
};
