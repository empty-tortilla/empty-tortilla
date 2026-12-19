import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner, themeColor } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Checkbox',
  component: 'empty-tortilla-checkbox',
  tags: ['autodocs'],
  args: {
    errorLive: 'polite',
    disabled: false,
    invalid: false,
    readonly: false,
    required: false,
    requiredMessage: 'Check this box to continue',
    onEmptyTortillaCheckboxChange: fn(),
    onEmptyTortillaCheckboxFocus: fn(),
    onEmptyTortillaCheckboxBlur: fn(),
  },
  argTypes: {
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    label: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    checked: { control: 'boolean' },
    indeterminate: { control: 'boolean' },
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    required: { control: 'boolean' },
    defaultChecked: { control: 'boolean' },
    requiredMessage: { control: 'text' },
    value: { control: 'text' },
    name: { control: 'text' },
    inputId: { control: 'text' },
    ariaDescribedby: { control: 'text' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    outerClass: { control: 'text' },
    fieldClass: { control: 'text' },
    inputClass: { control: 'text' },
    labelClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderCheckbox = (args: Record<string, any>) => html`
  <empty-tortilla-checkbox
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .value=${args.value}
    ?checked=${Boolean(args.checked)}
    ?indeterminate=${Boolean(args.indeterminate)}
    ?invalid=${Boolean(args.invalid)}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    ?required=${Boolean(args.required)}
    .defaultChecked=${args.defaultChecked}
    .requiredMessage=${args.requiredMessage ?? 'Check this box to continue'}
    .name=${args.name}
    .inputId=${args.inputId}
    .ariaDescribedby=${args.ariaDescribedby}
    .ariaLabel=${args.ariaLabel}
    .ariaLabelledby=${args.ariaLabelledby}
    .outerClass=${args.outerClass}
    .fieldClass=${args.fieldClass}
    .inputClass=${args.inputClass}
    .labelClass=${args.labelClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaCheckboxChange="${args.onEmptyTortillaCheckboxChange}"
    @emptyTortillaCheckboxFocus="${args.onEmptyTortillaCheckboxFocus}"
    @emptyTortillaCheckboxBlur="${args.onEmptyTortillaCheckboxBlur}"
  ></empty-tortilla-checkbox>
`;

/**
 * The box of the `Tailwind — …` stories, drawn on the native input itself (`appearance-none`),
 * so checked, indeterminate, invalid and disabled all come from the input's own state and
 * nothing has to be kept in step:
 * - the box: the theme's control edge on the surface, the accent once checked;
 * - `before:` the mark — two borders of a small box turned 45°, a dash when indeterminate.
 *   Borders rather than a background, so the mark survives forced colours;
 * - `after:` the touch target, grown to 28px around a box that stays 16px;
 * - `aria-[invalid=true]:` the danger colours, read from what the component already sets.
 */
const TW_BOX = [
  'relative grid size-4 shrink-0 cursor-pointer appearance-none place-content-center rounded-sm border border-line-strong bg-surface text-on-accent',
  'before:h-2.5 before:w-1.5 before:-translate-y-px before:rotate-45 before:border-r-2 before:border-b-2 before:border-current before:opacity-0',
  'after:absolute after:-inset-1.5',
  'checked:border-accent checked:bg-accent checked:before:opacity-100',
  'indeterminate:border-accent indeterminate:bg-accent indeterminate:before:h-0 indeterminate:before:w-2 indeterminate:before:translate-y-0 indeterminate:before:rotate-0 indeterminate:before:border-r-0 indeterminate:before:opacity-100',
  'aria-[invalid=true]:border-danger aria-[invalid=true]:text-on-danger aria-[invalid=true]:checked:bg-danger aria-[invalid=true]:indeterminate:bg-danger',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  'disabled:cursor-not-allowed disabled:opacity-50',
].join(' ');

/**
 * Bare by design: a native checkbox with its label; click either to check it.
 */
export const Default: Story = {
  args: { label: 'Accept terms', checked: false },
  render: renderCheckbox,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('checkbox'));
    expect(args.onEmptyTortillaCheckboxChange).toHaveBeenCalledOnce();
  }),
};

export const WithHelper: Story = {
  args: {
    label: 'Subscribe to newsletter',
    helperText: 'You can unsubscribe at any time.',
  },
  render: renderCheckbox,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('You can unsubscribe at any time.')).toBeInTheDocument();
    expect(canvas.getByRole('checkbox')).not.toBeChecked();
  }),
};

export const Invalid: Story = {
  args: {
    label: 'Accept terms',
    invalid: true,
    errorText: 'You must accept the terms to continue.',
  },
  render: renderCheckbox,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('You must accept the terms to continue.')).toBeInTheDocument();
    expect(canvas.getByRole('checkbox')).toHaveAttribute('aria-invalid', 'true');
  }),
};

export const Disabled: Story = {
  args: { label: 'Accept terms', disabled: true },
  render: renderCheckbox,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('checkbox')).toBeDisabled();
  }),
};

/** Ticked and locked: focusable and announced, but a click or Space does not change it. */
export const Readonly: Story = {
  args: { label: 'Accept terms', readonly: true, checked: true },
  render: renderCheckbox,
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-checkbox')!;
    // Read-only is not disabled: the value is locked, the control is not switched off.
    expect(host).toHaveAttribute('readonly');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
  }),
};

export const Indeterminate: Story = {
  args: { label: 'Select all', indeterminate: true },
  render: renderCheckbox,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const checkbox = canvas.getByRole('checkbox') as HTMLInputElement;
    expect(checkbox.indeterminate).toBe(true);
  }),
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Accept terms and conditions',
    helperText: 'Read our terms before accepting.',
    outerClass: 'flex flex-col gap-1',
    fieldClass: 'flex items-center gap-2',
    inputClass: TW_BOX,
    labelClass:
      'text-sm text-fg data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled',
    helperClass: 'ms-6 mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'ms-6 mt-1.5 block text-xs text-danger-fg',
  },
  render: renderCheckbox,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Read our terms before accepting.')).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('checkbox'));
    expect(args.onEmptyTortillaCheckboxChange).toHaveBeenCalledOnce();
  }),
};

export const TailwindInvalid: Story = {
  name: 'Tailwind — Invalid state',
  parameters: { tailwind: true },
  args: {
    label: 'Accept terms and conditions',
    invalid: true,
    errorText: 'You must accept the terms to continue.',
    outerClass: 'flex flex-col gap-1',
    fieldClass: 'flex items-center gap-2',
    // The same classes as the valid story: the danger look hangs off `aria-invalid`.
    inputClass: TW_BOX,
    labelClass:
      'text-sm text-fg data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled',
    errorClass: 'ms-6 mt-1.5 block text-xs text-danger-fg',
  },
  render: renderCheckbox,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('You must accept the terms to continue.')).toBeInTheDocument();
    expect(canvas.getByRole('checkbox')).toHaveAttribute('aria-invalid', 'true');
  }),
};

/**
 * The whole design of the `CSS — …` stories, every state included, so the two of them cannot
 * drift apart: the box is the native input with its own look switched off, and checked,
 * indeterminate, invalid and disabled are read from the input itself.
 */
const CSS_STYLES = html`
  <style>
    .cb-demo {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .cb-demo [data-part='field'] {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .cb-demo [data-part='input'] {
      position: relative;
      display: grid;
      place-content: center;
      box-sizing: border-box;
      inline-size: 16px;
      block-size: 16px;
      flex-shrink: 0;
      margin: 0;
      padding: 0;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius-sm);
      background: var(--demo-surface);
      color: var(--demo-on-accent);
      appearance: none;
      cursor: pointer;
    }
    /* The mark: two borders of a small box turned 45 degrees. Borders rather than a
       background, so the mark survives forced colours. */
    .cb-demo [data-part='input']::before {
      content: '';
      box-sizing: border-box;
      inline-size: 6px;
      block-size: 10px;
      border: solid currentColor;
      border-width: 0 2px 2px 0;
      translate: 0 -1px;
      rotate: 45deg;
      opacity: 0;
    }
    /* The touch target: 28px around a box that stays 16px. */
    .cb-demo [data-part='input']::after {
      content: '';
      position: absolute;
      inset: -6px;
    }
    .cb-demo [data-part='input']:checked,
    .cb-demo [data-part='input']:indeterminate {
      border-color: var(--demo-accent);
      background: var(--demo-accent);
    }
    .cb-demo [data-part='input']:checked::before {
      opacity: 1;
    }
    .cb-demo [data-part='input']:indeterminate::before {
      inline-size: 8px;
      block-size: 0;
      border-width: 0 0 2px;
      translate: none;
      rotate: none;
      opacity: 1;
    }
    /* The colour is decoration; aria-invalid is what carries the state, so the rules read
       it from there. */
    .cb-demo [data-part='input'][aria-invalid='true'] {
      border-color: var(--demo-danger);
      color: var(--demo-on-danger);
    }
    .cb-demo [data-part='input'][aria-invalid='true']:checked,
    .cb-demo [data-part='input'][aria-invalid='true']:indeterminate {
      background: var(--demo-danger);
    }
    .cb-demo [data-part='input']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .cb-demo [data-part='input']:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .cb-demo [data-empty-tortilla-component-name='label'] {
      font-size: 14px;
      line-height: 20px;
      color: var(--demo-fg);
    }
    /* A disabled box's label is the disabled text colour too, not only the box. */
    .cb-demo [data-empty-tortilla-component-name='label'][data-state='disabled'] {
      color: var(--demo-fg-disabled);
      cursor: not-allowed;
    }
    /* Indented to the label's text, not the box, so the hint reads as belonging
       to the label rather than to the control. */
    .cb-demo [data-part='helper'],
    .cb-demo [data-part='error'] {
      display: block;
      margin-block-start: 6px;
      margin-inline-start: 24px;
      font-size: 12px;
      line-height: 16px;
    }
    .cb-demo [data-part='helper'] {
      color: var(--demo-fg-subtle);
    }
    .cb-demo [data-part='error'] {
      color: var(--demo-danger-fg);
    }
  </style>
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: {
    label: 'Accept terms and conditions',
    helperText: 'Read our terms before accepting.',
    outerClass: 'cb-demo',
  },
  render: (args) => html`${CSS_STYLES}${renderCheckbox(args)}`,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Read our terms before accepting.')).toBeInTheDocument();
    const box = canvas.getByRole('checkbox');
    // Drawn by the story's rules alone: the edge of the box is the theme's control edge.
    expect(getComputedStyle(box).borderTopColor).toBe(themeColor('--demo-line-strong'));
    await userEvent.click(box);
    expect(args.onEmptyTortillaCheckboxChange).toHaveBeenCalledOnce();
  }),
};

export const CSSInvalid: Story = {
  name: 'CSS — Invalid state',
  parameters: { tailwind: false },
  args: {
    label: 'Accept terms and conditions',
    invalid: true,
    errorText: 'You must accept the terms to continue.',
    outerClass: 'cb-demo',
  },
  render: (args) => html`${CSS_STYLES}${renderCheckbox(args)}`,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('You must accept the terms to continue.')).toBeInTheDocument();
    // The colour is decoration; `aria-invalid` is what actually carries the state.
    expect(canvas.getByRole('checkbox')).toHaveAttribute('aria-invalid', 'true');
  }),
};

// ── Select all: a tri-state parent over nested children ─────────────────────
// The parent is the args-bound checkbox; its children are fixed context, indented to the
// parent's label so the hierarchy reads without a line. The parent is indeterminate while
// some but not all children are checked; checking it checks them all. That sync is the
// consumer's (a few lines on emptyTortillaCheckboxChange, below): the checkbox only renders the
// tri-state it is given.

const SELECT_ALL_CHILDREN = [
  { value: 'comments', label: 'Comments', checked: true },
  { value: 'mentions', label: 'Mentions', checked: false },
  { value: 'digest', label: 'Weekly digest', checked: false },
];

/** Story-only: keeps the parent and its children in step, the way a consumer would. */
const wired = new WeakSet<Element>();
const wireSelectAll = (root?: Element) => {
  if (!root || wired.has(root)) return;
  wired.add(root);
  type Box = HTMLElement & { checked: boolean; indeterminate: boolean };
  root.addEventListener('emptyTortillaCheckboxChange', (event) => {
    const parent = root.querySelector<Box>('[data-select-all] empty-tortilla-checkbox');
    const children = Array.from(
      root.querySelectorAll<Box>('[data-children] empty-tortilla-checkbox'),
    );
    if (!parent) return;
    if (event.target === parent) {
      for (const child of children) child.checked = parent.checked;
      return;
    }
    const on = children.filter((child) => child.checked).length;
    parent.checked = on === children.length;
    parent.indeterminate = on > 0 && on < children.length;
  });
};

const selectAllPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const parent = canvas.getByRole('checkbox', { name: 'All notifications' }) as HTMLInputElement;
  expect(parent.indeterminate).toBe(true);
  await userEvent.click(parent);
  for (const child of SELECT_ALL_CHILDREN) {
    await waitFor(() => expect(canvas.getByRole('checkbox', { name: child.label })).toBeChecked());
  }
};

const SELECT_ALL_ARGS = {
  label: 'All notifications',
  indeterminate: true,
  checked: false,
};

export const TailwindSelectAll: Story = {
  name: 'Tailwind — Select all',
  parameters: { tailwind: true },
  args: {
    ...SELECT_ALL_ARGS,
    fieldClass: 'flex items-center gap-2',
    inputClass: TW_BOX,
    labelClass:
      'text-sm font-medium text-fg data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled',
  },
  render: (args) => html`
    <div class="flex flex-col gap-2" ${ref(wireSelectAll)}>
      <div data-select-all>${renderCheckbox(args)}</div>
      <div
        data-children
        role="group"
        aria-label="Notification types"
        class="ms-6 flex flex-col gap-2"
      >
        ${SELECT_ALL_CHILDREN.map(
          (child) => html`
            <empty-tortilla-checkbox
              .errorLive=${args.errorLive ?? 'polite'}
              value=${child.value}
              label=${child.label}
              ?checked=${child.checked}
              field-class="flex items-center gap-2"
              input-class=${TW_BOX}
              label-class="text-sm text-fg data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled"
            ></empty-tortilla-checkbox>
          `,
        )}
      </div>
    </div>
  `,
  play: inTestRunner(selectAllPlay),
};

export const CSSSelectAll: Story = {
  name: 'CSS — Select all',
  parameters: { tailwind: false },
  args: { ...SELECT_ALL_ARGS, outerClass: 'cb-demo cb-parent' },
  render: (args) => html`
    ${CSS_STYLES}
    <style>
      .cb-select-all {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      /* No helper text on these rows, but the field still renders its (empty) helper span:
         without its top margin it takes no room, so the rows keep the Tailwind twin's rhythm. */
      .cb-select-all [data-part='helper'] {
        margin-block-start: 0;
      }
      .cb-select-all .cb-parent [data-empty-tortilla-component-name='label'] {
        font-weight: 500;
      }
      /* Indented to the parent's label text: the 16px box plus its 8px gap. */
      .cb-select-all [data-children] {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-inline-start: 24px;
      }
    </style>
    <div class="cb-select-all" ${ref(wireSelectAll)}>
      <div data-select-all>${renderCheckbox(args)}</div>
      <div data-children role="group" aria-label="Notification types">
        ${SELECT_ALL_CHILDREN.map(
          (child) => html`
            <empty-tortilla-checkbox
              .errorLive=${args.errorLive ?? 'polite'}
              value=${child.value}
              label=${child.label}
              ?checked=${child.checked}
              outer-class="cb-demo"
            ></empty-tortilla-checkbox>
          `,
        )}
      </div>
    </div>
  `,
  play: inTestRunner(selectAllPlay),
};
