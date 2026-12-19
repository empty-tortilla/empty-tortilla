import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The option on its own panel: the first of four options is bound to args, the rest are fixed
// context. Styled pairs live in the listbox's own stories.
const meta: Meta = {
  title: 'Form/ListboxOption',
  component: 'empty-tortilla-listbox-option',
  tags: ['autodocs'],
  args: {
    value: 'apple',
    label: 'Apple',
  },
  argTypes: {
    value: { control: 'text' },
    label: { control: 'text' },
    disabled: { control: 'boolean' },
    current: { control: 'boolean' },
    itemClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Bare by design: the options as plain text inside their list, the first one bound to Controls;
 * click an option to select it.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-listbox aria-label="Favorite fruit">
      <empty-tortilla-listbox-option
        .value=${args.value}
        .label=${args.label}
        .disabled=${args.disabled}
        .current=${args.current}
        .itemClass=${args.itemClass}
      ></empty-tortilla-listbox-option>
      <empty-tortilla-listbox-option value="banana" label="Banana"></empty-tortilla-listbox-option>
      <empty-tortilla-listbox-option value="cherry" label="Cherry"></empty-tortilla-listbox-option>
      <empty-tortilla-listbox-option
        value="durian"
        label="Durian (out of stock)"
        disabled
      ></empty-tortilla-listbox-option>
    </empty-tortilla-listbox>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('option', { name: args.label })).toBeInTheDocument();
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// The option styled through its own `itemClass` (the listbox has none, so it does not override
// it), inside a listbox that wears the panel of the listbox's own styled pair.

const LISTBOX_PANEL_CLASS =
  'group m-0 w-56 max-w-full list-none rounded-lg border border-line-strong bg-surface p-1 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/** The bound option plus fixed context, every option sharing the bound `itemClass`. */
const renderStyledOptions = (args: Record<string, any>, outerClass?: string) => html`
  <empty-tortilla-listbox aria-label="Favorite fruit" value="banana" .outerClass=${outerClass}>
    <empty-tortilla-listbox-option
      .value=${args.value}
      .label=${args.label}
      .disabled=${args.disabled}
      .current=${args.current}
      .itemClass=${args.itemClass}
    ></empty-tortilla-listbox-option>
    <empty-tortilla-listbox-option
      value="banana"
      label="Banana"
      .itemClass=${args.itemClass}
    ></empty-tortilla-listbox-option>
    <empty-tortilla-listbox-option
      value="cherry"
      label="Cherry"
      .itemClass=${args.itemClass}
    ></empty-tortilla-listbox-option>
    <empty-tortilla-listbox-option
      value="durian"
      label="Durian (out of stock)"
      disabled
      .itemClass=${args.itemClass}
    ></empty-tortilla-listbox-option>
  </empty-tortilla-listbox>
`;

const playStyled = async ({
  canvasElement,
  args,
}: {
  canvasElement: HTMLElement;
  args: Record<string, any>;
}) => {
  const canvas = within(canvasElement);
  expect(canvas.getByRole('option', { name: args.label })).toBeInTheDocument();
  expect(canvas.getByRole('option', { name: 'Banana' })).toHaveAttribute('aria-selected', 'true');
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    itemClass:
      'rounded-md px-3 py-2 text-sm text-fg cursor-default [&:hover:not([aria-selected=true],[aria-disabled=true])]:bg-muted aria-selected:bg-accent-soft aria-selected:font-semibold aria-selected:text-accent-fg group-focus:data-[state~=active]:outline-2 group-focus:data-[state~=active]:-outline-offset-2 group-focus:data-[state~=active]:outline-ring aria-disabled:cursor-not-allowed aria-disabled:text-fg-disabled',
  },
  render: (args) => renderStyledOptions(args, LISTBOX_PANEL_CLASS),
  play: inTestRunner(playStyled),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  render: (args) => html`
    <style>
      .css-listbox-option-demo [role='listbox'] {
        box-sizing: border-box;
        width: 224px;
        max-inline-size: 100%;
        margin: 0;
        padding: 4px;
        list-style: none;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        font-size: 14px;
        line-height: 20px;
      }
      .css-listbox-option-demo [role='listbox']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-listbox-option-demo [data-empty-tortilla-component-name='listbox-option'] {
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg);
        cursor: default;
      }
      .css-listbox-option-demo
        [data-empty-tortilla-component-name='listbox-option']:hover:not(
          [aria-selected='true'],
          [aria-disabled='true']
        ) {
        background: var(--demo-muted);
      }
      .css-listbox-option-demo
        [data-empty-tortilla-component-name='listbox-option'][data-state~='selected'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 600;
      }
      /* The active option is the keyboard cursor: an inset outline while the list has focus. */
      .css-listbox-option-demo
        [role='listbox']:focus
        [data-empty-tortilla-component-name='listbox-option'][data-state~='active'] {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-listbox-option-demo
        [data-empty-tortilla-component-name='listbox-option'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
    </style>
    <div class="css-listbox-option-demo">${renderStyledOptions(args)}</div>
  `,
  play: inTestRunner(playStyled),
};

// ── Rich content (Tailwind / CSS pair) ─────────────────────────────────────
// The option's default slot replaces the `label` text with any markup — a title, a line of
// description and a check mark — which changes the row's layout, so it gets its own pair.

const PLANS = [
  { value: 'starter', label: 'Starter', description: 'For personal projects' },
  { value: 'team', label: 'Team', description: 'Shared workspaces and roles' },
  { value: 'business', label: 'Business', description: 'SSO and audit logs' },
  {
    value: 'enterprise',
    label: 'Enterprise',
    description: 'Talk to sales first',
    disabled: true,
  },
];

/** Rich rows: the first is bound to args (its title is the `label` arg), the rest are context. */
const renderRichOptions = (
  args: Record<string, any>,
  cls: { outer?: string; title?: string; desc?: string; check?: string } = {},
) => html`
  <empty-tortilla-listbox aria-label="Plan" value="team" .outerClass=${cls.outer}>
    ${PLANS.map((plan, i) => {
      const bound = i === 0;
      const label = bound ? args.label : plan.label;
      return html`<empty-tortilla-listbox-option
        .value=${bound ? args.value : plan.value}
        .label=${label}
        .disabled=${bound ? args.disabled : plan.disabled}
        .current=${bound ? args.current : undefined}
        .itemClass=${args.itemClass}
        ><span class="${cls.title ?? 'title'}">${label}</span
        ><span class="${cls.desc ?? 'desc'}">${plan.description}</span
        ><empty-tortilla-icon
          class="${cls.check ?? 'check'}"
          icon="lucide:check"
          size="16"
        ></empty-tortilla-icon
      ></empty-tortilla-listbox-option>`;
    })}
  </empty-tortilla-listbox>
`;

const playRich = async ({
  canvasElement,
  args,
}: {
  canvasElement: HTMLElement;
  args: Record<string, any>;
}) => {
  const canvas = within(canvasElement);
  expect(canvas.getByRole('option', { name: new RegExp(args.label) })).toBeInTheDocument();
  expect(canvas.getByRole('option', { name: /Team/ })).toHaveAttribute('aria-selected', 'true');
};

export const TailwindRichContent: Story = {
  name: 'Tailwind — Rich content',
  parameters: { tailwind: true },
  args: {
    value: 'starter',
    label: 'Starter',
    itemClass:
      'group/option grid grid-cols-[1fr_auto] items-center gap-x-3 rounded-md px-3 py-2 text-sm text-fg cursor-default [&:hover:not([aria-selected=true],[aria-disabled=true])]:bg-muted aria-selected:bg-accent-soft aria-selected:text-accent-fg group-focus:data-[state~=active]:outline-2 group-focus:data-[state~=active]:-outline-offset-2 group-focus:data-[state~=active]:outline-ring aria-disabled:cursor-not-allowed aria-disabled:text-fg-disabled',
  },
  render: (args) =>
    renderRichOptions(args, {
      outer:
        'group m-0 w-64 max-w-full list-none rounded-lg border border-line-strong bg-surface p-1 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      title: 'col-start-1 font-medium group-aria-selected/option:font-semibold',
      desc: 'col-start-1 text-xs text-fg-subtle group-aria-disabled/option:text-fg-disabled',
      check:
        'col-start-2 row-span-2 row-start-1 invisible text-accent-fg group-aria-selected/option:visible',
    }),
  play: inTestRunner(playRich),
};

export const CSSRichContent: Story = {
  name: 'CSS — Rich content',
  parameters: { tailwind: false },
  args: { value: 'starter', label: 'Starter' },
  render: (args) => html`
    <style>
      .css-listbox-option-rich [role='listbox'] {
        box-sizing: border-box;
        width: 256px;
        max-inline-size: 100%;
        margin: 0;
        padding: 4px;
        list-style: none;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        font-size: 14px;
        line-height: 20px;
      }
      .css-listbox-option-rich [role='listbox']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-listbox-option-rich [role='option'] {
        display: grid;
        grid-template-columns: 1fr auto;
        align-items: center;
        column-gap: 12px;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg);
        cursor: default;
      }
      .css-listbox-option-rich
        [role='option']:hover:not([aria-selected='true'], [aria-disabled='true']) {
        background: var(--demo-muted);
      }
      .css-listbox-option-rich [role='option'][aria-selected='true'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .css-listbox-option-rich [role='listbox']:focus [role='option'][data-state~='active'] {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-listbox-option-rich [role='option'][aria-disabled='true'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .css-listbox-option-rich .title {
        grid-column: 1;
        font-weight: 500;
      }
      .css-listbox-option-rich [aria-selected='true'] .title {
        font-weight: 600;
      }
      .css-listbox-option-rich .desc {
        grid-column: 1;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-listbox-option-rich [aria-disabled='true'] .desc {
        color: var(--demo-fg-disabled);
      }
      .css-listbox-option-rich .check {
        grid-column: 2;
        grid-row: 1 / span 2;
        visibility: hidden;
        color: var(--demo-accent-fg);
      }
      .css-listbox-option-rich [aria-selected='true'] .check {
        visibility: visible;
      }
      /* An inline svg sits on the text baseline, above the centre; a block one does not. */
      .css-listbox-option-rich .check svg {
        display: block;
      }
    </style>
    <div class="css-listbox-option-rich">${renderRichOptions(args)}</div>
  `,
  play: inTestRunner(playRich),
};
