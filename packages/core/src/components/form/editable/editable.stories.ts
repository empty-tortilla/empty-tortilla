import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Editable',
  component: 'empty-tortilla-editable',
  tags: ['autodocs'],
  args: {
    errorLive: 'polite',
    cancelLabel: 'Cancel',
    confirmLabel: 'Save',
    disabled: false,
    invalid: false,
    keepOpenOnBlur: false,
    multiline: false,
    showActions: false,
    readonly: false,
    required: false,
    requiredText: 'Required',
    onEmptyTortillaEditableChange: fn(),
    onEmptyTortillaEditableEdit: fn(),
  },
  argTypes: {
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    value: { control: 'text' },
    defaultValue: { control: 'text' },
    placeholder: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    editing: { control: 'boolean' },
    defaultEditing: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    invalid: { control: 'boolean' },
    required: { control: 'boolean' },
    requiredMessage: { control: 'text' },
    requiredText: { control: 'text' },
    name: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    ariaLabel: { control: 'text' },
    ariaDescribedby: { control: 'text' },
    outerClass: { control: 'text' },
    displayClass: { control: 'text' },
    inputClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
    label: { control: 'text' },
    labelClass: { control: 'text' },
    showActions: { control: 'boolean' },
    keepOpenOnBlur: { control: 'boolean' },
    multiline: { control: 'boolean' },
    rows: { control: 'number' },
    confirmLabel: { control: 'text' },
    cancelLabel: { control: 'text' },
    actionsClass: { control: 'text' },
    confirmButtonClass: { control: 'text' },
    cancelButtonClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderEditable = (args: Record<string, any>) => html`
  <empty-tortilla-editable
    .errorLive=${args.errorLive ?? 'polite'}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .placeholder=${args.placeholder}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    ?editing=${Boolean(args.editing)}
    .defaultEditing=${args.defaultEditing}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    ?invalid=${Boolean(args.invalid)}
    ?required=${Boolean(args.required)}
    .requiredMessage=${args.requiredMessage}
    .requiredText=${args.requiredText ?? 'Required'}
    .name=${args.name}
    .ariaLabel=${args.ariaLabel ?? null}
    .ariaLabelledby=${args.ariaLabelledby}
    .ariaDescribedby=${args.ariaDescribedby}
    .outerClass=${args.outerClass}
    .displayClass=${args.displayClass}
    .inputClass=${args.inputClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaEditableChange="${args.onEmptyTortillaEditableChange}"
    @emptyTortillaEditableEdit="${args.onEmptyTortillaEditableEdit}"
    .label=${args.label}
    .labelClass=${args.labelClass}
    ?show-actions=${Boolean(args.showActions)}
    ?keep-open-on-blur=${Boolean(args.keepOpenOnBlur)}
    ?multiline=${Boolean(args.multiline)}
    .rows=${args.rows}
    .confirmLabel=${args.confirmLabel ?? 'Save'}
    .cancelLabel=${args.cancelLabel ?? 'Cancel'}
    .actionsClass=${args.actionsClass}
    .confirmButtonClass=${args.confirmButtonClass}
    .cancelButtonClass=${args.cancelButtonClass}
  ></empty-tortilla-editable>
`;

// Every story sets an `ariaLabel` describing *what the field is* (its accessible
// name), separate from its current *value* (the button's visible text) — a real
// aria-label always wins accessible-name computation over an element's own text
// content, so assertions below query by that name and check text separately.

/**
 * Bare by design: the value as a plain button; activate it to edit the text in a native input,
 * then press Enter to keep it or Escape to cancel.
 */
export const Default: Story = {
  args: { value: 'Q3 Roadmap', ariaLabel: 'Document title' },
  render: (args) => renderEditable(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: /^Document title/ })).toHaveTextContent('Q3 Roadmap');
  }),
};

/**
 * Click the title (or Tab to it and press Enter) to turn it into a text box. Type a new title and
 * press Enter, or click away, to save it.
 */
export const ClickToEdit: Story = {
  name: 'Click to edit',
  args: { value: 'Q3 Roadmap', ariaLabel: 'Document title' },
  render: (args) => renderEditable(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /^Document title/ }));
    let input: HTMLInputElement;
    await waitFor(() => {
      input = canvas.getByRole('textbox') as HTMLInputElement;
      expect(input).toBeInTheDocument();
    });
    await userEvent.clear(input!);
    await userEvent.type(input!, 'Q4 Roadmap{Enter}');
    await waitFor(() => {
      expect(canvas.getByRole('button', { name: /^Document title/ })).toHaveTextContent(
        'Q4 Roadmap',
      );
    });
    expect(args.onEmptyTortillaEditableChange).toHaveBeenCalledWith(
      expect.objectContaining({ detail: 'Q4 Roadmap' }),
    );
  }),
};

/**
 * Click the title, type something, then press Escape: the edit is thrown away and the old
 * title, "Q3 Roadmap", comes back. Nothing is reported as changed.
 */
export const EscapeCancels: Story = {
  name: 'Escape cancels',
  args: { value: 'Q3 Roadmap', ariaLabel: 'Document title' },
  render: (args) => renderEditable(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /^Document title/ }));
    let input: HTMLInputElement;
    await waitFor(() => {
      input = canvas.getByRole('textbox') as HTMLInputElement;
      expect(input).toBeInTheDocument();
    });
    await userEvent.type(input!, ' — discarded{Escape}');
    await waitFor(() => {
      expect(canvas.getByRole('button', { name: /^Document title/ })).toHaveTextContent(
        'Q3 Roadmap',
      );
    });
    expect(args.onEmptyTortillaEditableChange).not.toHaveBeenCalled();
  }),
};

export const Empty: Story = {
  args: { placeholder: 'Click to add a title', ariaLabel: 'Document title' },
  render: (args) => renderEditable(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: /^Document title/ })).toHaveTextContent(
      'Click to add a title',
    );
  }),
};

export const Disabled: Story = {
  args: { value: 'Locked title', ariaLabel: 'Document title', disabled: true },
  render: (args) => renderEditable(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: /^Document title/ })).toBeDisabled();
  }),
};

// ── Read-only ──────────────────────────────────────────────────────────────
// Locked, not switched off: the display stays focusable and tabbable, but
// clicking/activating it never enters edit mode. Inherited from an ancestor
// fieldset with `readonly` set.

export const Readonly: Story = {
  args: { value: 'Locked title', ariaLabel: 'Document title', readonly: true },
  render: (args) => renderEditable(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const display = canvas.getByRole('button', { name: /^Document title/ });
    await userEvent.click(display);
    expect(canvas.queryByRole('textbox')).not.toBeInTheDocument();
  }),
};

// ── Validation chrome ────────────────────────────────────────────────────────
// invalid/errorText/helperText/required are built directly into this component —
// activable without wrapping it in empty-tortilla-field.

export const WithHelper: Story = {
  name: 'With helper text',
  args: { value: 'Q3 Roadmap', ariaLabel: 'Document title', helperText: 'Click to rename.' },
  render: (args) => renderEditable(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Click to rename.')).toBeInTheDocument();
  }),
};

export const Invalid: Story = {
  args: {
    value: '',
    ariaLabel: 'Document title',
    placeholder: 'Untitled',
    invalid: true,
    required: true,
    errorText: 'A title is required.',
  },
  render: (args) => renderEditable(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('A title is required.')).toBeInTheDocument();
    const display = canvas.getByRole('button', { name: /^Document title/ });
    expect(display).toHaveAttribute('aria-invalid', 'true');
    // ARIA allows no aria-required on a button, so "required" is on the editor once it opens.
    expect(display).not.toHaveAttribute('aria-required');
    await userEvent.click(display);
    const editor = await canvas.findByRole('textbox', { name: 'Document title' });
    expect(editor).toHaveAttribute('aria-required', 'true');
    expect(editor).toBeRequired();
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    value: 'Draft',
    ariaLabel: 'Document title',
    invalid: true,
    required: true,
    helperText: 'Click to rename.',
    errorText: 'This title is already taken.',
    // No visible label here (ariaLabel names it), so the label row holds only the required mark.
    outerClass:
      'inline-block [&_[data-empty-tortilla-component-name=label]]:text-sm [&_[data-part=required-indicator]]:text-danger-fg',
    displayClass:
      'h-9 cursor-pointer rounded-md border border-transparent px-2 text-lg font-semibold text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=empty]:font-normal data-[state=empty]:text-fg-subtle data-[state=readonly]:cursor-default data-[state=readonly]:hover:bg-transparent data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50 data-[state=invalid]:ring-2 data-[state=invalid]:ring-danger',
    inputClass:
      'h-9 rounded-md border border-line-strong bg-surface px-2 text-lg font-semibold text-fg placeholder:font-normal placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=invalid]:border-danger',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'mt-1.5 block text-xs text-danger-fg',
  },
  render: (args) => renderEditable(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const display = canvas.getByRole('button', { name: /^Document title/ });
    expect(display).toHaveTextContent('Draft');
    expect(display).toHaveAttribute('aria-invalid', 'true');
    expect(canvas.getByText('This title is already taken.')).toBeInTheDocument();
    expect(canvas.getByText('Click to rename.')).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: {
    value: 'Draft',
    ariaLabel: 'Document title',
    invalid: true,
    required: true,
    helperText: 'Click to rename.',
    errorText: 'This title is already taken.',
  },
  render: (args) => html`
    <style>
      .css-editable-demo {
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .css-editable-demo [data-empty-tortilla-component-name='editable'] {
        display: inline-block;
      }
      /* No visible label here (ariaLabel names it), so the label row holds only the
         required mark. */
      .css-editable-demo empty-tortilla-label [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        line-height: 20px;
      }
      .css-editable-demo [data-part='required-indicator'] {
        color: var(--demo-danger-fg);
      }
      /* The display and the input are the same 36px box, so the swap does not move the line. */
      .css-editable-demo [data-part='display'],
      .css-editable-demo [data-part='input'] {
        box-sizing: border-box;
        height: 36px;
        margin: 0;
        padding: 0 8px;
        border: 1px solid transparent;
        border-radius: var(--demo-radius);
        font: inherit;
        font-size: 18px;
        line-height: 28px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .css-editable-demo [data-part='display'] {
        background: transparent;
        cursor: pointer;
      }
      .css-editable-demo [data-part='display']:hover {
        background: var(--demo-muted);
      }
      .css-editable-demo [data-part='display']:focus-visible,
      .css-editable-demo [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-editable-demo [data-part='display'][data-state='empty'] {
        color: var(--demo-fg-subtle);
        font-weight: 400;
      }
      .css-editable-demo [data-part='display'][data-state='readonly'] {
        cursor: default;
      }
      .css-editable-demo [data-part='display'][data-state='readonly']:hover {
        background: transparent;
      }
      .css-editable-demo [data-part='display'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-editable-demo [data-part='display'][data-state='invalid'] {
        box-shadow: 0 0 0 2px var(--demo-danger);
      }
      .css-editable-demo [data-part='input'] {
        border: 1px solid var(--demo-line-strong);
        background: var(--demo-surface);
      }
      .css-editable-demo [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
        font-weight: 400;
      }
      .css-editable-demo [data-part='input'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-editable-demo [data-part='helper'],
      .css-editable-demo [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-editable-demo [data-part='error'] {
        color: var(--demo-danger-fg);
      }
    </style>
    <div class="css-editable-demo">${renderEditable(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const display = canvas.getByRole('button', { name: /^Document title/ });
    expect(display).toHaveTextContent('Draft');
    expect(display).toHaveAttribute('aria-invalid', 'true');
    expect(canvas.getByText('This title is already taken.')).toBeInTheDocument();
    expect(canvas.getByText('Click to rename.')).toBeInTheDocument();
  }),
};

// ── R18: confirm/cancel, keep open on blur, multiline ──────────────────────

const descriptionArgs = {
  label: 'Description',
  value: 'Quarterly planning notes.\nOwners confirm by Friday.',
  placeholder: 'Add a description…',
  helperText: 'Enter adds a line; Ctrl/⌘+Enter or Save confirms; Escape cancels.',
  multiline: true,
  rows: 4,
  showActions: true,
  keepOpenOnBlur: true,
};

const playDescription = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: /Description/ }));
  const area = await waitFor(() => canvas.getByRole('textbox', { name: /Description/ }));
  await userEvent.type(area, '{End}\nAgenda attached.');
  // Leaving the editor keeps it open (keepOpenOnBlur): nothing is committed yet.
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.tab();
  expect(canvas.getByRole('textbox', { name: /Description/ })).toBeInTheDocument();
  await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
  await waitFor(() =>
    expect(canvas.getByRole('button', { name: /Description/ })).toHaveTextContent(
      'Agenda attached.',
    ),
  );
};

export const TailwindDescription: Story = {
  name: 'Tailwind — Description (multiline, Save/Cancel, stays open)',
  parameters: { tailwind: true },
  args: {
    ...descriptionArgs,
    outerClass:
      'flex max-w-md flex-col gap-1.5 [&_[data-empty-tortilla-component-name=field]]:flex [&_[data-empty-tortilla-component-name=field]]:flex-col [&_[data-empty-tortilla-component-name=field]]:gap-1.5',
    labelClass: 'text-sm font-medium text-fg',
    displayClass:
      'w-full cursor-pointer whitespace-pre-wrap rounded-md px-2 py-1.5 text-start text-sm text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=empty]:text-fg-subtle',
    inputClass:
      'block w-full resize-y rounded-md border border-line-strong bg-surface px-2 py-1.5 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=invalid]:border-danger',
    actionsClass: 'mt-2 flex flex-wrap justify-end gap-2',
    confirmButtonClass:
      'h-8 cursor-pointer rounded-md border border-transparent bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    cancelButtonClass:
      'h-8 cursor-pointer rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    helperClass: 'text-xs text-fg-subtle',
  },
  render: (args) => renderEditable(args),
  play: inTestRunner(playDescription),
};

export const CSSDescription: Story = {
  name: 'CSS — Description (multiline, Save/Cancel, stays open)',
  parameters: { tailwind: false },
  args: { ...descriptionArgs, outerClass: 'description-edit' },
  render: (args) => html`
    <style>
      .description-edit {
        display: flex;
        flex-direction: column;
        gap: 6px;
        max-width: 28rem;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .description-edit *,
      .description-edit *::before,
      .description-edit *::after {
        box-sizing: border-box;
      }
      .description-edit [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .description-edit empty-tortilla-label [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .description-edit [data-part='display'],
      .description-edit [data-part='input'] {
        inline-size: 100%;
        margin: 0;
        padding: 6px 8px;
        border-radius: var(--demo-radius);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .description-edit [data-part='display'] {
        text-align: start;
        white-space: pre-wrap;
        border: none;
        background: transparent;
        cursor: pointer;
      }
      .description-edit [data-part='display']:hover {
        background: var(--demo-muted);
      }
      .description-edit [data-part='display'][data-state='empty'] {
        color: var(--demo-fg-subtle);
      }
      .description-edit [data-part='input'] {
        display: block;
        border: 1px solid var(--demo-line-strong);
        background: var(--demo-surface);
        resize: vertical;
      }
      .description-edit [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
      }
      .description-edit [data-part='input'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .description-edit [data-part='actions'] {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
        margin-block-start: 8px;
      }
      .description-edit [data-part='confirm-button'],
      .description-edit [data-part='cancel-button'] {
        height: 32px;
        margin: 0;
        padding: 0 12px;
        border-radius: var(--demo-radius);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        cursor: pointer;
      }
      .description-edit [data-part='confirm-button'] {
        border: 1px solid transparent;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .description-edit [data-part='confirm-button']:hover {
        background: var(--demo-accent-hover);
      }
      .description-edit [data-part='cancel-button'] {
        border: 1px solid var(--demo-line-strong);
        background: var(--demo-surface);
        color: var(--demo-fg);
      }
      .description-edit [data-part='cancel-button']:hover {
        background: var(--demo-muted);
      }
      .description-edit [data-part='display']:focus-visible,
      .description-edit [data-part='input']:focus-visible,
      .description-edit [data-part='confirm-button']:focus-visible,
      .description-edit [data-part='cancel-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .description-edit [data-part='helper'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
    </style>
    ${renderEditable(args)}
  `,
  play: inTestRunner(playDescription),
};

// ── Inline, single line with Save/Cancel ───────────────────────────────────
// `showActions` on a one-line field: the input and its two buttons share one row, which
// wraps on a narrow screen. The display keeps a transparent border the size of the input's,
// so swapping one for the other does not move the row.

const inlineArgs = {
  label: 'Display name',
  value: 'Ada Lovelace',
  placeholder: 'Add a display name',
  helperText: 'Shown on your profile and next to your comments.',
  showActions: true,
};

const playInline = async ({ canvasElement, args }: { canvasElement: HTMLElement; args: any }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: /Display name/ }));
  const input = await waitFor(() => canvas.getByRole('textbox', { name: /Display name/ }));
  await userEvent.clear(input);
  await userEvent.type(input, 'Ada King');
  await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
  await waitFor(() =>
    expect(canvas.getByRole('button', { name: /Display name/ })).toHaveTextContent('Ada King'),
  );
  expect(args.onEmptyTortillaEditableChange).toHaveBeenCalledWith(
    expect.objectContaining({ detail: 'Ada King' }),
  );
};

export const TailwindInline: Story = {
  name: 'Tailwind — Inline with Save/Cancel',
  parameters: { tailwind: true },
  args: {
    ...inlineArgs,
    outerClass:
      'block w-full max-w-md [&_[data-empty-tortilla-component-name=field]]:flex [&_[data-empty-tortilla-component-name=field]]:flex-col [&_[data-empty-tortilla-component-name=field]]:gap-1.5 [&_[data-part=control]]:flex [&_[data-part=control]]:flex-wrap [&_[data-part=control]]:items-center [&_[data-part=control]]:gap-2',
    labelClass: 'text-sm font-medium text-fg',
    displayClass:
      'h-9 w-full cursor-pointer truncate rounded-md border border-transparent px-3 text-start text-sm text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=empty]:text-fg-subtle data-[state=readonly]:cursor-default data-[state=readonly]:hover:bg-transparent data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50 data-[state=invalid]:border-danger',
    inputClass:
      'h-9 min-w-0 flex-1 basis-48 rounded-md border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=invalid]:border-danger',
    actionsClass: 'flex shrink-0 gap-2',
    confirmButtonClass:
      'h-9 cursor-pointer rounded-md border border-transparent bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    cancelButtonClass:
      'h-9 cursor-pointer rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    helperClass: 'text-xs text-fg-subtle',
    errorClass: 'text-xs text-danger-fg',
  },
  render: (args) => renderEditable(args),
  play: inTestRunner(playInline),
};

export const CSSInline: Story = {
  name: 'CSS — Inline with Save/Cancel',
  parameters: { tailwind: false },
  args: { ...inlineArgs, outerClass: 'inline-edit' },
  render: (args) => html`
    <style>
      .inline-edit {
        display: block;
        inline-size: 100%;
        max-inline-size: 28rem;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .inline-edit *,
      .inline-edit *::before,
      .inline-edit *::after {
        box-sizing: border-box;
      }
      .inline-edit [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .inline-edit empty-tortilla-label [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      /* The input and its buttons share one row, which wraps on a narrow screen. */
      .inline-edit [data-part='control'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .inline-edit [data-part='display'],
      .inline-edit [data-part='input'] {
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid transparent;
        border-radius: var(--demo-radius);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .inline-edit [data-part='display'] {
        inline-size: 100%;
        overflow: hidden;
        text-align: start;
        text-overflow: ellipsis;
        white-space: nowrap;
        background: transparent;
        cursor: pointer;
      }
      .inline-edit [data-part='display']:hover {
        background: var(--demo-muted);
      }
      .inline-edit [data-part='display'][data-state='empty'] {
        color: var(--demo-fg-subtle);
      }
      .inline-edit [data-part='display'][data-state='readonly'] {
        cursor: default;
      }
      .inline-edit [data-part='display'][data-state='readonly']:hover {
        background: transparent;
      }
      .inline-edit [data-part='display'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .inline-edit [data-part='display'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .inline-edit [data-part='input'] {
        flex: 1 1 192px;
        min-inline-size: 0;
        border-color: var(--demo-line-strong);
        background: var(--demo-surface);
      }
      .inline-edit [data-part='input']::placeholder {
        color: var(--demo-fg-subtle);
      }
      .inline-edit [data-part='input'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .inline-edit [data-part='actions'] {
        display: flex;
        flex-shrink: 0;
        gap: 8px;
      }
      .inline-edit [data-part='confirm-button'],
      .inline-edit [data-part='cancel-button'] {
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border-radius: var(--demo-radius);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        cursor: pointer;
      }
      .inline-edit [data-part='confirm-button'] {
        border: 1px solid transparent;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .inline-edit [data-part='confirm-button']:hover {
        background: var(--demo-accent-hover);
      }
      .inline-edit [data-part='cancel-button'] {
        border: 1px solid var(--demo-line-strong);
        background: var(--demo-surface);
        color: var(--demo-fg);
      }
      .inline-edit [data-part='cancel-button']:hover {
        background: var(--demo-muted);
      }
      .inline-edit [data-part='display']:focus-visible,
      .inline-edit [data-part='input']:focus-visible,
      .inline-edit [data-part='confirm-button']:focus-visible,
      .inline-edit [data-part='cancel-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .inline-edit [data-part='helper'],
      .inline-edit [data-part='error'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .inline-edit [data-part='error'] {
        color: var(--demo-danger-fg);
      }
    </style>
    ${renderEditable(args)}
  `,
  play: inTestRunner(playInline),
};
