import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The option on its own panel: the first of four fruit options is bound to args, the rest are
// fixed context. The styled pairs render it inside a combobox with the look of the combobox's
// own pairs (Styled, Groups); the option has no parts of its own, so its rows are styled
// through the combobox's optionClass / groupClass, or by part in CSS.
const meta: Meta = {
  title: 'Form/ComboboxOption',
  component: 'empty-tortilla-combobox-option',
  tags: ['autodocs'],
  args: {
    value: 'apple',
    label: 'Apple',
    disabled: false,
  },
  argTypes: {
    value: { control: 'text' },
    label: { control: 'text' },
    disabled: { control: 'boolean' },
    group: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-combobox label="Fruit" placeholder="Choose a fruit">
      <empty-tortilla-combobox-option
        .value=${args.value}
        .label=${args.label}
        .disabled=${args.disabled}
        .group=${args.group}
      ></empty-tortilla-combobox-option>
      <empty-tortilla-combobox-option
        value="banana"
        label="Banana"
      ></empty-tortilla-combobox-option>
      <empty-tortilla-combobox-option
        value="cherry"
        label="Cherry"
      ></empty-tortilla-combobox-option>
      <empty-tortilla-combobox-option
        value="durian"
        label="Durian (out of stock)"
        disabled
      ></empty-tortilla-combobox-option>
    </empty-tortilla-combobox>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox'));
    await waitFor(() => expect(canvas.getByRole('option', { name: args.label })).toBeVisible());
  }),
};

// ── Styled pairs ───────────────────────────────────────────────────────────
// The same field, popup and row looks as the combobox's own pairs: a row under the cursor is
// the muted fill; a selected row is the accent tint, heavier, in the accent text colour (so
// selection never rests on colour alone); a disabled row is the disabled text colour.

type Opt = { value: string; label: string; group?: string; disabled?: boolean };

/** The first option is the args-bound one; the rest are fixed context. */
const renderOptions = (
  args: Record<string, any>,
  rest: Opt[],
  field: Record<string, string>,
) => html`
  <empty-tortilla-combobox
    label=${field.label}
    placeholder=${field.placeholder}
    .outerClass=${field.outerClass}
    .labelClass=${field.labelClass}
    .inputWrapperClass=${field.inputWrapperClass}
    .inputClass=${field.inputClass}
    .triggerButtonClass=${field.triggerButtonClass}
    .panelClass=${field.panelClass}
    .optionClass=${field.optionClass}
    .groupClass=${field.groupClass}
    .emptyClass=${field.emptyClass}
  >
    <empty-tortilla-combobox-option
      .value=${args.value}
      .label=${args.label}
      ?disabled=${Boolean(args.disabled)}
      .group=${args.group}
    ></empty-tortilla-combobox-option>
    ${rest.map(
      (o) => html`
        <empty-tortilla-combobox-option
          value=${o.value}
          label=${o.label}
          .group=${o.group}
          ?disabled=${Boolean(o.disabled)}
        ></empty-tortilla-combobox-option>
      `,
    )}
  </empty-tortilla-combobox>
`;

const FRUIT_REST: Opt[] = [
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
  { value: 'durian', label: 'Durian (out of stock)', disabled: true },
  { value: 'fig', label: 'Fig' },
];

const GROUPED_REST: Opt[] = [
  { value: 'banana', label: 'Banana', group: 'Fruit' },
  { value: 'cherry', label: 'Cherry', group: 'Fruit' },
  { value: 'carrot', label: 'Carrot', group: 'Vegetables' },
  { value: 'leek', label: 'Leek (out of stock)', group: 'Vegetables', disabled: true },
  { value: 'cheddar', label: 'Cheddar', group: 'Cheese' },
  { value: 'comte', label: 'Comté', group: 'Cheese' },
];

const TW_FIELD = {
  label: 'Fruit',
  placeholder: 'Search fruits…',
  outerClass: 'relative inline-flex w-full max-w-72 flex-col gap-1.5',
  labelClass: 'mb-1.5 block text-sm font-medium text-fg',
  inputWrapperClass:
    'flex h-9 items-center rounded-md border border-line-strong bg-surface focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring',
  inputClass:
    'h-full min-w-0 flex-1 border-none bg-transparent px-3 text-sm text-fg outline-hidden placeholder:text-fg-subtle',
  triggerButtonClass:
    'inline-flex min-h-6 min-w-6 cursor-pointer items-center justify-center self-stretch border-none bg-transparent px-2 text-fg-muted hover:text-fg',
  panelClass:
    'min-w-full rounded-lg border border-line bg-surface p-1 shadow-md [&_[role=listbox]]:max-h-70 [&_[role=listbox]]:overflow-y-auto [&_[role=listbox]]:overscroll-contain',
  optionClass:
    'cursor-pointer rounded-md px-3 py-2 text-sm text-fg data-[state=active]:bg-muted data-[state=selected]:bg-accent-soft data-[state=selected_active]:bg-muted data-[state~=selected]:font-semibold data-[state~=selected]:text-accent-fg data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled',
  // A rule between groups; the heading is the popup's group label.
  groupClass:
    'block border-line [&:not(:first-child)]:mt-1 [&:not(:first-child)]:border-t [&:not(:first-child)]:pt-1 [&>[data-part=group-label]]:block [&>[data-part=group-label]]:px-3 [&>[data-part=group-label]]:pb-1 [&>[data-part=group-label]]:pt-2 [&>[data-part=group-label]]:text-xs [&>[data-part=group-label]]:font-medium [&>[data-part=group-label]]:text-fg-subtle [&>ul]:m-0 [&>ul]:list-none [&>ul]:p-0',
  emptyClass: 'px-3 py-2 text-sm text-fg-subtle',
};

/** The CSS half: the same looks through the demo theme's custom properties, scoped by class. */
const CSS_FIELD = html`
  <style>
    .cbo-demo [data-empty-tortilla-component-name='combobox'] {
      position: relative;
      display: inline-flex;
      flex-direction: column;
      gap: 6px;
      box-sizing: border-box;
      width: min(288px, 100%);
      line-height: calc(20 / 14);
    }
    .cbo-demo [data-empty-tortilla-component-name='label'] {
      display: block;
      margin-bottom: 6px;
      font-size: 14px;
      line-height: 20px;
      font-weight: 500;
      color: var(--demo-fg);
    }
    /* The bordered box around the input: the focus outline sits here. */
    .cbo-demo [data-part='input-wrapper'] {
      display: flex;
      align-items: center;
      box-sizing: border-box;
      height: 36px;
      border: 1px solid var(--demo-line-strong);
      border-radius: var(--demo-radius);
      background: var(--demo-surface);
    }
    .cbo-demo [data-part='input-wrapper']:focus-within {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .cbo-demo [data-part='input'] {
      flex: 1;
      min-width: 0;
      box-sizing: border-box;
      height: 100%;
      margin: 0;
      padding: 0 12px;
      border: none;
      outline: 2px solid transparent;
      background: transparent;
      color: var(--demo-fg);
      font: inherit;
      font-size: 14px;
    }
    .cbo-demo [data-part='input']::placeholder {
      color: var(--demo-fg-subtle);
      opacity: 1;
    }
    /* Open/close: a 24 px target at least, as tall as the field. */
    .cbo-demo [data-part='trigger-button'] {
      display: inline-flex;
      align-items: center;
      align-self: stretch;
      justify-content: center;
      box-sizing: border-box;
      min-width: 24px;
      min-height: 24px;
      margin: 0;
      padding: 0 8px;
      border: none;
      background: none;
      color: var(--demo-fg-muted);
      font: inherit;
      cursor: pointer;
    }
    .cbo-demo [data-part='trigger-button']:hover {
      color: var(--demo-fg);
    }
    .cbo-demo [data-part='listbox'] [data-part='panel'] {
      box-sizing: border-box;
      min-width: 100%;
      padding: 4px;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
      box-shadow: var(--demo-shadow);
    }
    /* The listbox, not the panel, scrolls: the scroller is the widget the arrow keys drive. */
    .cbo-demo [role='listbox'] {
      max-height: 280px;
      overflow-y: auto;
      overscroll-behavior: contain;
    }
    .cbo-demo [data-part='listbox'] ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .cbo-demo [data-part='option'] {
      padding: 8px 12px;
      border-radius: var(--demo-radius);
      font-size: 14px;
      color: var(--demo-fg);
      cursor: pointer;
    }
    .cbo-demo [data-part='option'][data-state~='selected'] {
      background: var(--demo-accent-soft);
      color: var(--demo-accent-fg);
      font-weight: 600;
    }
    .cbo-demo [data-part='option'][data-state~='active'] {
      background: var(--demo-muted);
    }
    .cbo-demo [data-part='option'][data-state='disabled'] {
      color: var(--demo-fg-disabled);
      cursor: not-allowed;
    }
    .cbo-demo [data-part='empty'] {
      padding: 8px 12px;
      font-size: 14px;
      color: var(--demo-fg-subtle);
    }
    .cbo-demo [data-part='group'] {
      display: block;
    }
    /* A rule between groups. */
    .cbo-demo [data-part='group']:not(:first-child) {
      margin-top: 4px;
      padding-top: 4px;
      border-top: 1px solid var(--demo-line);
    }
    .cbo-demo [data-part='group-label'] {
      display: block;
      padding: 8px 12px 4px;
      font-size: 12px;
      line-height: calc(16 / 12);
      font-weight: 500;
      color: var(--demo-fg-subtle);
    }
  </style>
`;

const CSS_FIELD_PROPS = { label: 'Fruit', placeholder: 'Search fruits…' };

const openAndFind =
  (name: string) =>
  async ({ canvasElement, args }: { canvasElement: HTMLElement; args: any }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox'));
    await waitFor(() => expect(canvas.getByRole('option', { name: args.label })).toBeVisible());
    if (name) expect(canvas.getByRole('group', { name })).toBeInTheDocument();
    // The disabled row is announced as such, not only greyed.
    expect(canvas.getByRole('option', { name: /out of stock/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  };

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  render: (args) => renderOptions(args, FRUIT_REST, TW_FIELD),
  play: inTestRunner(openAndFind('')),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  render: (args) =>
    html`${CSS_FIELD}
      <div class="cbo-demo">${renderOptions(args, FRUIT_REST, CSS_FIELD_PROPS)}</div>`,
  play: inTestRunner(openAndFind('')),
};

// Grouped: options sharing a group are listed under a heading, in a role=group labelled by it.

export const TailwindGroups: Story = {
  name: 'Tailwind — Groups',
  parameters: { tailwind: true },
  args: { group: 'Fruit' },
  render: (args) =>
    renderOptions(args, GROUPED_REST, {
      ...TW_FIELD,
      label: 'Ingredient',
      placeholder: 'Search ingredients…',
    }),
  play: inTestRunner(openAndFind('Fruit')),
};

export const CSSGroups: Story = {
  name: 'CSS — Groups',
  parameters: { tailwind: false },
  args: { group: 'Fruit' },
  render: (args) =>
    html`${CSS_FIELD}
      <div class="cbo-demo">
        ${renderOptions(args, GROUPED_REST, {
          label: 'Ingredient',
          placeholder: 'Search ingredients…',
        })}
      </div>`,
  play: inTestRunner(openAndFind('Fruit')),
};
