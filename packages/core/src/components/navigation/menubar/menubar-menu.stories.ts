import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The menu on its own panel: the first of two menubar menus is bound to args, the second is
// fixed context. Styled pairs live in the menubar's own stories.
const meta: Meta = {
  title: 'Navigation/MenubarMenu',
  component: 'empty-tortilla-menubar-menu',
  tags: ['autodocs'],
  args: {
    value: 'file',
    triggerText: 'File',
  },
  argTypes: {
    value: { control: 'text' },
    triggerText: { control: 'text' },
    disabled: { control: 'boolean' },
    open: { control: 'boolean' },
    strategy: { control: 'select', options: [undefined, 'absolute', 'fixed'] },
    zIndex: { control: 'number' },
    outerClass: { control: 'text' },
    triggerButtonClass: { control: 'text' },
    menuClass: { control: 'text' },
    panelClass: { control: 'text' },
    itemClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** The first menubar menu bound to args; `rest` is the fixed context after it. */
const renderMenu = (
  args: Record<string, any>,
  items: unknown,
  rest: unknown,
  bar: { label: string; listClass?: string } = { label: 'Main menu' },
) => html`
  <empty-tortilla-menubar aria-label=${bar.label} .listClass=${bar.listClass}>
    <empty-tortilla-menubar-menu
      .value=${args.value}
      .triggerText=${args.triggerText}
      .disabled=${args.disabled}
      ?open=${args.open}
      .strategy=${args.strategy}
      .zIndex=${args.zIndex}
      .outerClass=${args.outerClass}
      .triggerButtonClass=${args.triggerButtonClass}
      .menuClass=${args.menuClass}
      .panelClass=${args.panelClass}
      .itemClass=${args.itemClass}
      >${items}</empty-tortilla-menubar-menu
    >
    ${rest}
  </empty-tortilla-menubar>
`;

/**
 * Bare by design: two menus in a menubar with no classes and no stylesheet, so each trigger is a
 * plain button and an open menu a plain list of items under it.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-menubar aria-label="Main menu">
      <empty-tortilla-menubar-menu
        .value=${args.value}
        .triggerText=${args.triggerText}
        .disabled=${args.disabled}
        ?open=${args.open}
        .strategy=${args.strategy}
        .zIndex=${args.zIndex}
        .outerClass=${args.outerClass}
        .triggerButtonClass=${args.triggerButtonClass}
        .menuClass=${args.menuClass}
        .panelClass=${args.panelClass}
        .itemClass=${args.itemClass}
      >
        <empty-tortilla-menu-item value="new">New File</empty-tortilla-menu-item>
        <empty-tortilla-menu-item value="open">Open…</empty-tortilla-menu-item>
        <empty-tortilla-menu-item value="save">Save</empty-tortilla-menu-item>
      </empty-tortilla-menubar-menu>
      <empty-tortilla-menubar-menu value="edit" trigger-text="Edit">
        <empty-tortilla-menu-item value="undo">Undo</empty-tortilla-menu-item>
        <empty-tortilla-menu-item value="redo">Redo</empty-tortilla-menu-item>
      </empty-tortilla-menubar-menu>
    </empty-tortilla-menubar>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByText(args.triggerText);
    await userEvent.click(trigger);
    await waitFor(() => expect(canvas.getByText('New File')).toBeVisible());
  }),
};

// ── Styled: Tailwind / CSS pair ────────────────────────────────────────────
// The menu's own parts — the trigger, the floating panel, the items — in the look of the
// menubar's styled pair: ghost triggers on a bordered strip, the open one tinted, the shared
// popup recipe for the panel. The menu's `itemClass` reaches every item, so the items carry
// no classes of their own. The last menu fills the `trigger` slot (an icon and a label)
// instead of `triggerText`: the same trigger, richer content.

// 32px (compact) triggers; the ring is inset because the next trigger sits 4px away.
const TW_TRIGGER =
  'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent [&[aria-expanded=true]]:bg-accent-soft [&[aria-expanded=true]]:text-accent-fg';
const TW_CONTENT = 'absolute z-50 min-w-40 rounded-lg border border-line bg-surface p-1 shadow-md';
const TW_ITEM =
  'block w-full cursor-pointer rounded-md px-3 py-2 text-start text-sm text-fg hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-transparent';

const FILE_ITEMS = html`
  <empty-tortilla-menu-item value="new">New file</empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="open">Open…</empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="save" disabled>Save</empty-tortilla-menu-item>
`;

const OTHER_MENUS = (cls: Record<string, string> = {}) => html`
  <empty-tortilla-menubar-menu
    value="edit"
    trigger-text="Edit"
    trigger-button-class=${cls.trigger ?? ''}
    panel-class=${cls.content ?? ''}
    item-class=${cls.item ?? ''}
  >
    <empty-tortilla-menu-item value="undo">Undo</empty-tortilla-menu-item>
    <empty-tortilla-menu-item value="redo">Redo</empty-tortilla-menu-item>
  </empty-tortilla-menubar-menu>
  <empty-tortilla-menubar-menu
    value="help"
    trigger-button-class=${cls.trigger ?? ''}
    panel-class=${cls.content ?? ''}
    item-class=${cls.item ?? ''}
  >
    <span slot="trigger" class="trigger-slot"
      ><empty-tortilla-icon icon="lucide:info" .size=${16}></empty-tortilla-icon>Help</span
    >
    <empty-tortilla-menu-item value="docs">Documentation</empty-tortilla-menu-item>
    <empty-tortilla-menu-item value="shortcuts">Keyboard shortcuts</empty-tortilla-menu-item>
  </empty-tortilla-menubar-menu>
`;

const styledPlay = async ({ canvasElement, args }: { canvasElement: HTMLElement; args: any }) => {
  const canvas = within(canvasElement);
  const file = canvas.getByRole('menuitem', { name: args.triggerText });
  await userEvent.click(file);
  await waitFor(() => expect(canvas.getByText('New file')).toBeVisible());
  expect(file).toHaveAttribute('aria-expanded', 'true');
  expect(canvas.getByRole('menuitem', { name: 'Help' })).toBeInTheDocument();
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    triggerButtonClass: TW_TRIGGER,
    panelClass: TW_CONTENT,
    itemClass: TW_ITEM,
  },
  render: (args) =>
    renderMenu(
      args,
      FILE_ITEMS,
      OTHER_MENUS({ trigger: TW_TRIGGER, content: TW_CONTENT, item: TW_ITEM }),
      {
        label: 'Application menu',
        listClass:
          'flex w-fit max-w-full flex-wrap items-center gap-1 rounded-lg border border-line bg-surface p-1 shadow-sm font-sans [&_.trigger-slot]:inline-flex [&_.trigger-slot]:items-center [&_.trigger-slot]:gap-1.5',
      },
    ),
  play: inTestRunner(styledPlay),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  render: (args) => html`
    <style>
      .css-mbm [data-part='list'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        box-sizing: border-box;
        inline-size: fit-content;
        max-inline-size: 100%;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      /* 32px (compact) triggers; the ring is inset because the next trigger sits 4px away. */
      .css-mbm button[data-part='trigger-button'] {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        box-sizing: border-box;
        height: 32px;
        margin: 0;
        padding: 0 12px;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        cursor: pointer;
      }
      .css-mbm button[data-part='trigger-button']:hover {
        background: var(--demo-muted);
      }
      .css-mbm button[data-part='trigger-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-mbm button[data-part='trigger-button'][aria-expanded='true'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .css-mbm button[data-part='trigger-button']:disabled {
        background: transparent;
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-mbm .trigger-slot {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .css-mbm .trigger-slot svg {
        display: block;
      }
      /* The composed dropdown's popover names its floating part panel. */
      .css-mbm [data-part='panel'] {
        position: absolute;
        z-index: 50;
        box-sizing: border-box;
        min-inline-size: 160px;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .css-mbm [data-empty-tortilla-component-name='menu-item'] {
        display: block;
        box-sizing: border-box;
        inline-size: 100%;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg);
        font-size: 14px;
        line-height: 20px;
        text-align: start;
        cursor: pointer;
      }
      .css-mbm [data-empty-tortilla-component-name='menu-item']:hover,
      .css-mbm [data-empty-tortilla-component-name='menu-item']:focus {
        background: var(--demo-muted);
      }
      .css-mbm [data-empty-tortilla-component-name='menu-item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* Dimmed, but still present and still announced. */
      .css-mbm [data-empty-tortilla-component-name='menu-item'][aria-disabled='true'] {
        background: transparent;
        opacity: 0.5;
        cursor: not-allowed;
      }
    </style>
    <div class="css-mbm">
      ${renderMenu(args, FILE_ITEMS, OTHER_MENUS(), { label: 'Application menu' })}
    </div>
  `,
  play: inTestRunner(styledPlay),
};
