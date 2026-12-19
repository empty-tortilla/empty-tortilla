import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The item on its own panel: the first of three items is bound to args, the other two are
// fixed context. `pressed`, `pressedRole`, `groupDisabled` and `groupFocusableWhenDisabled` are written by the group from
// its own value, type and disabled state, so the panel lists them without a control.
const meta: Meta = {
  title: 'Form/ToggleGroupItem',
  component: 'empty-tortilla-toggle-group-item',
  tags: ['autodocs'],
  args: {
    value: 'left',
    label: 'Left',
  },
  argTypes: {
    value: { control: 'text' },
    label: { control: 'text' },
    ariaLabel: { control: 'text' },
    disabled: { control: 'boolean' },
    outerClass: { control: 'text' },
    buttonClass: { control: 'text' },
    pressed: {
      control: false,
      description: 'Set by the parent group from its value, not by Controls.',
    },
    pressedRole: {
      control: false,
      description: 'Set by the parent group from its type, not by Controls.',
    },
    groupDisabled: {
      control: false,
      description: 'Set by the parent group from its own `disabled`, not by Controls.',
    },
    groupFocusableWhenDisabled: {
      control: false,
      description: 'Set by the parent group from its own `focusableWhenDisabled`, not by Controls.',
    },
  },
};

export default meta;
type Story = StoryObj;

/** The two fixed context items: value, visible name, accessible name and icon. */
const CONTEXT_ITEMS = [
  ['center', 'Center', 'Align center', 'lucide:align-center'],
  ['right', 'Right', 'Align right', 'lucide:align-right'],
] as const;

/**
 * Every item prop bound through args on the first item, inside a group. `look` is the styled
 * stories' side: the group's class, the context items' button class (the bound item takes
 * `args.buttonClass`), a pre-selected value, and an icon per item for the icon-only pair.
 */
const renderItem = (
  args: Record<string, any>,
  look: { root?: string; btn?: string; selected?: string; icons?: boolean } = {},
) => {
  const icon = (name: string) =>
    look.icons
      ? html`<empty-tortilla-icon icon=${name} size="16" aria-hidden="true"></empty-tortilla-icon>`
      : nothing;
  return html`
    <empty-tortilla-toggle-group
      aria-label="Text alignment"
      .defaultValue=${look.selected}
      .outerClass=${look.root}
    >
      <empty-tortilla-toggle-group-item
        .value=${args.value}
        .label=${args.label}
        .ariaLabel=${args.ariaLabel}
        .disabled=${args.disabled}
        .outerClass=${args.outerClass}
        .buttonClass=${args.buttonClass}
        >${icon('lucide:align-left')}</empty-tortilla-toggle-group-item
      >
      ${CONTEXT_ITEMS.map(
        ([value, label, ariaLabel, name]) => html`
          <empty-tortilla-toggle-group-item
            value=${value}
            label=${label}
            .ariaLabel=${look.icons ? ariaLabel : undefined}
            .buttonClass=${look.btn}
            >${icon(name)}</empty-tortilla-toggle-group-item
          >
        `,
      )}
    </empty-tortilla-toggle-group>
  `;
};

/**
 * Bare by design: the items as plain buttons inside their group, the first one bound to
 * Controls; nothing shows which is selected until a stylesheet reads `aria-checked`.
 */
export const Default: Story = {
  render: (args) => renderItem(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    // the group is `single` by default, so the item is a radio; `multiple` makes it a pressed button
    expect(canvas.getByRole('radio', { name: args.label })).toHaveAttribute('aria-checked');
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// The group's own Styled pair, the item's side of it: a surface pill on a muted track, 32px
// items in a 36px track. The pressed item also takes the control edge (line-strong), so the
// state is a shape and not a fill tint alone. The focus ring is inset: the items sit 2px
// apart, so a ring outside one would cover the next.

const TW_ROOT = 'inline-flex flex-wrap gap-0.5 rounded-md bg-muted p-0.5';
const TW_BTN =
  'flex h-8 cursor-pointer items-center justify-center rounded-sm border border-transparent px-3 text-sm font-medium motion-safe:transition-colors data-[state=on]:border-line-strong data-[state=on]:bg-surface data-[state=on]:text-fg data-[state=on]:shadow-sm data-[state=off]:text-fg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50';

const pressedPlay = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const name = args.ariaLabel ?? args.label;
  expect(canvas.getByRole('radio', { name })).toHaveAttribute('data-state', 'on');
  await userEvent.click(canvas.getAllByRole('radio')[1]!);
  await waitFor(() =>
    expect(canvas.getByRole('radio', { name })).toHaveAttribute('data-state', 'off'),
  );
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { buttonClass: TW_BTN },
  render: (args) => renderItem(args, { root: TW_ROOT, btn: TW_BTN, selected: 'left' }),
  play: inTestRunner(pressedPlay),
};

/** The plain-CSS twin of `TW_ROOT` + `TW_BTN`, read off the item's own `data-state`. */
const CSS_STYLE = html`
  <style>
    .tgi-root {
      display: inline-flex;
      flex-wrap: wrap;
      gap: 2px;
      padding: 2px;
      border-radius: var(--demo-radius);
      background: var(--demo-muted);
      font-family: ui-sans-serif, system-ui, sans-serif;
    }
    /* A block-level flex box, so the toggle host around it is exactly its height. */
    .tgi-root button {
      display: flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      block-size: 32px;
      margin: 0;
      padding: 0 12px;
      border: 1px solid transparent;
      border-radius: var(--demo-radius-sm);
      background: transparent;
      font: inherit;
      font-size: 14px;
      line-height: 20px;
      font-weight: 500;
      color: var(--demo-fg-muted);
      cursor: pointer;
    }
    .tgi-root button:hover:not([disabled]) {
      color: var(--demo-fg);
    }
    /* The pressed item also takes the control edge, so the state is not a fill tint alone. */
    .tgi-root button[data-state='on'] {
      border-color: var(--demo-line-strong);
      background: var(--demo-surface);
      color: var(--demo-fg);
      box-shadow: var(--demo-shadow-sm);
    }
    .tgi-root button:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: -2px;
    }
    .tgi-root button[disabled] {
      opacity: 0.5;
      cursor: not-allowed;
    }
    /* Icon only: a square of the same height, the icon centred as a box (no line box). */
    .tgi-root.tgi-icons button {
      inline-size: 32px;
      padding: 0;
    }
    .tgi-root.tgi-icons empty-tortilla-icon,
    .tgi-root.tgi-icons svg {
      display: block;
    }
    @media (prefers-reduced-motion: no-preference) {
      .tgi-root button {
        transition:
          color 0.15s,
          background-color 0.15s,
          border-color 0.15s;
      }
    }
  </style>
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  render: (args) => html`
    ${CSS_STYLE} ${renderItem(args, { root: 'tgi-root', selected: 'left' })}
  `,
  play: inTestRunner(pressedPlay),
};

// ── Styled: icon only (Tailwind / CSS pair) ────────────────────────────────
// The item's content is an icon, so `ariaLabel` names it ("Align left"); the visible `label`
// is not rendered when the item has content. Same pill, square.

const TW_ICON_BTN =
  'flex size-8 cursor-pointer items-center justify-center rounded-sm border border-transparent motion-safe:transition-colors data-[state=on]:border-line-strong data-[state=on]:bg-surface data-[state=on]:text-fg data-[state=on]:shadow-sm data-[state=off]:text-fg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 [&>empty-tortilla-icon]:block';

export const TailwindIconOnly: Story = {
  name: 'Tailwind — Icon only',
  parameters: { tailwind: true },
  args: { ariaLabel: 'Align left', buttonClass: TW_ICON_BTN },
  render: (args) =>
    renderItem(args, { root: TW_ROOT, btn: TW_ICON_BTN, selected: 'left', icons: true }),
  play: inTestRunner(pressedPlay),
};

export const CSSIconOnly: Story = {
  name: 'CSS — Icon only',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Align left' },
  render: (args) => html`
    ${CSS_STYLE} ${renderItem(args, { root: 'tgi-root tgi-icons', selected: 'left', icons: true })}
  `,
  play: inTestRunner(pressedPlay),
};
