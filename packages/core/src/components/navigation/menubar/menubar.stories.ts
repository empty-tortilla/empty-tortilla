import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, within, userEvent } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Navigation/Menubar',
  component: 'empty-tortilla-menubar',
  tags: ['autodocs'],
  args: {
    ariaLabel: 'Main menu',
  },
  argTypes: {
    ariaLabel: { control: 'text' },
    // The open menu's value; the menubar writes it as menus open and close.
    value: { control: 'text' },
    defaultValue: { control: 'text' },
    outerClass: { control: 'text' },
    listClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Every top-level prop bound through args; menu/item structure is each
 * story's demo content, kept as fixed markup (as in the card and tree stories).
 */
const renderMenubarRoot = (args: Record<string, any>, slot: ReturnType<typeof html>) => html`
  <empty-tortilla-menubar
    .ariaLabel=${args.ariaLabel ?? 'Main menu'}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .outerClass=${args.outerClass}
    .listClass=${args.listClass}
    >${slot}</empty-tortilla-menubar
  >
`;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: four menus with no classes and no stylesheet, so the triggers are plain buttons
 * in a row and an open menu is a plain list of items.
 */
export const Default: Story = {
  args: { ariaLabel: 'Main menu' },
  render: (args) =>
    renderMenubarRoot(
      args,
      html`
        <empty-tortilla-menubar-menu value="file" trigger-text="File">
          <empty-tortilla-menu-item value="new">New File</empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="open">Open…</empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="save">Save</empty-tortilla-menu-item>
        </empty-tortilla-menubar-menu>
        <empty-tortilla-menubar-menu value="edit" trigger-text="Edit">
          <empty-tortilla-menu-item value="undo">Undo</empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="redo">Redo</empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="cut">Cut</empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="copy">Copy</empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="paste">Paste</empty-tortilla-menu-item>
        </empty-tortilla-menubar-menu>
        <empty-tortilla-menubar-menu value="view" trigger-text="View">
          <empty-tortilla-menu-item value="zoom-in">Zoom In</empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="zoom-out">Zoom Out</empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="fullscreen">Full Screen</empty-tortilla-menu-item>
        </empty-tortilla-menubar-menu>
        <empty-tortilla-menubar-menu value="help" trigger-text="Help">
          <empty-tortilla-menu-item value="docs">Documentation</empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="about">About</empty-tortilla-menu-item>
        </empty-tortilla-menubar-menu>
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const fileTrigger = canvas.getByText('File');
    expect(fileTrigger).toBeInTheDocument();
    expect(canvas.queryByText('New File')).not.toBeVisible();
  }),
};

// ── Open menu ──────────────────────────────────────────────────────────────

/**
 * The bar starts closed: click **File** to open its menu (Save is disabled). From the keyboard,
 * Tab to the bar and press Enter or ArrowDown; with a menu open, ArrowLeft and ArrowRight open
 * the neighbouring menu, and Escape closes it.
 */
export const OpenMenu: Story = {
  name: 'Open menu',
  render: (args) =>
    renderMenubarRoot(
      args,
      html`
        <empty-tortilla-menubar-menu value="file" trigger-text="File">
          <empty-tortilla-menu-item value="new">New File</empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="open">Open…</empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="save" disabled>Save</empty-tortilla-menu-item>
        </empty-tortilla-menubar-menu>
        <empty-tortilla-menubar-menu value="edit" trigger-text="Edit">
          <empty-tortilla-menu-item value="undo">Undo</empty-tortilla-menu-item>
        </empty-tortilla-menubar-menu>
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('File'));
    expect(canvas.getByText('New File')).toBeInTheDocument();
  }),
};

// ── With disabled menu ─────────────────────────────────────────────────────

export const WithDisabledMenu: Story = {
  name: 'With disabled menu',
  render: (args) =>
    renderMenubarRoot(
      args,
      html`
        <empty-tortilla-menubar-menu value="file" trigger-text="File">
          <empty-tortilla-menu-item value="new">New</empty-tortilla-menu-item>
        </empty-tortilla-menubar-menu>
        <empty-tortilla-menubar-menu value="edit" trigger-text="Edit" disabled>
          <empty-tortilla-menu-item value="undo">Undo</empty-tortilla-menu-item>
        </empty-tortilla-menubar-menu>
        <empty-tortilla-menubar-menu value="view" trigger-text="View">
          <empty-tortilla-menu-item value="zoom">Zoom</empty-tortilla-menu-item>
        </empty-tortilla-menubar-menu>
      `,
    ),
};

// ── Tailwind styled ────────────────────────────────────────────────────────
// The two styled stories are one design: a bordered strip of ghost triggers, the open one
// tinted, and the shared popup recipe for the menu. Disabled items are dimmed but stay
// announced.

// 32px (compact) triggers; the ring is inset because the next trigger sits 4px away.
const twTrigger =
  'inline-flex h-8 items-center rounded-md px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent [&[aria-expanded=true]]:bg-accent-soft [&[aria-expanded=true]]:text-accent-fg';
const twContent = 'absolute z-50 min-w-40 rounded-lg border border-line bg-surface p-1 shadow-md';
const twItem =
  'block w-full cursor-pointer rounded-md px-3 py-2 text-start text-sm text-fg hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-transparent';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Application menu',
    listClass:
      'flex flex-wrap items-center gap-1 rounded-lg border border-line bg-surface p-1 shadow-sm',
  },
  render: (args) =>
    renderMenubarRoot(
      args,
      html`
        <empty-tortilla-menubar-menu
          value="file"
          trigger-text="File"
          trigger-button-class=${twTrigger}
          panel-class=${twContent}
        >
          <empty-tortilla-menu-item value="new" outer-class=${twItem}>New</empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="open" outer-class=${twItem}
            >Open…</empty-tortilla-menu-item
          >
          <empty-tortilla-menu-item value="save" disabled outer-class=${twItem}
            >Save</empty-tortilla-menu-item
          >
        </empty-tortilla-menubar-menu>
        <empty-tortilla-menubar-menu
          value="edit"
          trigger-text="Edit"
          trigger-button-class=${twTrigger}
          panel-class=${twContent}
        >
          <empty-tortilla-menu-item value="undo" outer-class=${twItem}
            >Undo</empty-tortilla-menu-item
          >
          <empty-tortilla-menu-item value="redo" outer-class=${twItem}
            >Redo</empty-tortilla-menu-item
          >
        </empty-tortilla-menubar-menu>
        <empty-tortilla-menubar-menu
          value="view"
          trigger-text="View"
          disabled
          trigger-button-class=${twTrigger}
          panel-class=${twContent}
        >
          <empty-tortilla-menu-item value="zoom" outer-class=${twItem}
            >Zoom</empty-tortilla-menu-item
          >
        </empty-tortilla-menubar-menu>
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('File')).toBeInTheDocument();
    expect(canvas.getByText('Edit')).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Application' },
  render: (args) => html`
    <style>
      .css-menubar [data-part='list'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        padding: 4px;
        background: var(--demo-surface);
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        box-shadow: var(--demo-shadow-sm);
      }
      .css-menubar [data-empty-tortilla-component-name='menubar'][role='presentation'] {
        position: relative;
      }
      /* 32px (compact) triggers; the ring is inset because the next trigger sits 4px away. */
      .css-menubar button[data-part='trigger-button'] {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        height: 32px;
        margin: 0;
        padding: 0 12px;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
        background: transparent;
        border: none;
        border-radius: var(--demo-radius);
        cursor: pointer;
      }
      .css-menubar button[data-part='trigger-button']:hover {
        background: var(--demo-muted);
      }
      .css-menubar button[data-part='trigger-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-menubar button[data-part='trigger-button'][aria-expanded='true'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .css-menubar button[data-part='trigger-button']:disabled {
        background: transparent;
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* data-part=panel, not content: menubar-menu composes empty-tortilla-dropdown-menu,
         and the composed popover's part is named panel. The old selector matched
         nothing, so the open menu had no surface and pushed the page down. */
      .css-menubar [data-part='panel'] {
        position: absolute;
        z-index: 50;
        box-sizing: border-box;
        min-inline-size: 160px;
        padding: 4px;
        background: var(--demo-surface);
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        box-shadow: var(--demo-shadow);
      }
      .css-menubar [data-empty-tortilla-component-name='menu-item'] {
        display: block;
        box-sizing: border-box;
        inline-size: 100%;
        padding: 8px 12px;
        font-size: 14px;
        line-height: 20px;
        text-align: start;
        color: var(--demo-fg);
        border-radius: var(--demo-radius);
        cursor: pointer;
      }
      .css-menubar [data-empty-tortilla-component-name='menu-item']:hover,
      .css-menubar [data-empty-tortilla-component-name='menu-item']:focus {
        background: var(--demo-muted);
      }
      .css-menubar [data-empty-tortilla-component-name='menu-item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-menubar [data-empty-tortilla-component-name='menu-item'][aria-disabled='true'] {
        background: transparent;
        opacity: 0.5;
        cursor: not-allowed;
      }
    </style>
    <div class="css-menubar">
      ${renderMenubarRoot(
        args,
        html`
          <empty-tortilla-menubar-menu value="file" trigger-text="File">
            <empty-tortilla-menu-item value="new">New</empty-tortilla-menu-item>
            <empty-tortilla-menu-item value="open">Open…</empty-tortilla-menu-item>
            <empty-tortilla-menu-item value="save" disabled>Save</empty-tortilla-menu-item>
          </empty-tortilla-menubar-menu>
          <empty-tortilla-menubar-menu value="edit" trigger-text="Edit">
            <empty-tortilla-menu-item value="undo">Undo</empty-tortilla-menu-item>
            <empty-tortilla-menu-item value="redo">Redo</empty-tortilla-menu-item>
          </empty-tortilla-menubar-menu>
          <empty-tortilla-menubar-menu value="view" trigger-text="View" disabled>
            <empty-tortilla-menu-item value="zoom">Zoom</empty-tortilla-menu-item>
          </empty-tortilla-menubar-menu>
        `,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('File'));
    expect(canvas.getByText('New')).toBeInTheDocument();
  }),
};

// ── Grouped menus (Tailwind / CSS pair) ────────────────────────────────────
// An editor's menubar with real menu content: separators between groups, shortcut hints at
// the end of a row, and a View menu of `menuitemcheckbox` toggles whose check sits in the
// icon column (a mark, not a colour, shows what is on). Same strip, triggers and popup as the
// styled pair; the rows gain an icon column and a shortcut.

const SHORTCUT = (keys: string) => html`<kbd slot="shortcut">${keys}</kbd>`;
const CHECK = html`<empty-tortilla-icon
  slot="icon"
  icon="lucide:check"
  .size=${16}
></empty-tortilla-icon>`;

const groupedMenus = (cls: { trigger?: string; content?: string; item?: string } = {}) => html`
  <empty-tortilla-menubar-menu
    value="file"
    trigger-text="File"
    trigger-button-class=${cls.trigger ?? ''}
    panel-class=${cls.content ?? ''}
    item-class=${cls.item ?? ''}
  >
    <empty-tortilla-menu-item value="new">New file${SHORTCUT('⌘N')}</empty-tortilla-menu-item>
    <empty-tortilla-menu-item value="open">Open…${SHORTCUT('⌘O')}</empty-tortilla-menu-item>
    <empty-tortilla-separator .decorative=${false}></empty-tortilla-separator>
    <empty-tortilla-menu-item value="save">Save${SHORTCUT('⌘S')}</empty-tortilla-menu-item>
    <empty-tortilla-menu-item value="export" disabled>Export as PDF</empty-tortilla-menu-item>
  </empty-tortilla-menubar-menu>
  <empty-tortilla-menubar-menu
    value="view"
    trigger-text="View"
    trigger-button-class=${cls.trigger ?? ''}
    panel-class=${cls.content ?? ''}
    item-class=${cls.item ?? ''}
  >
    <empty-tortilla-menu-item value="toolbar" type="menuitemcheckbox" checked
      >${CHECK}Toolbar</empty-tortilla-menu-item
    >
    <empty-tortilla-menu-item value="status-bar" type="menuitemcheckbox"
      >${CHECK}Status bar</empty-tortilla-menu-item
    >
    <empty-tortilla-menu-item value="word-wrap" type="menuitemcheckbox" checked
      >${CHECK}Word wrap${SHORTCUT('⌥Z')}</empty-tortilla-menu-item
    >
    <empty-tortilla-separator .decorative=${false}></empty-tortilla-separator>
    <empty-tortilla-menu-item value="zoom-in">Zoom in${SHORTCUT('⌘+')}</empty-tortilla-menu-item>
    <empty-tortilla-menu-item value="zoom-out">Zoom out${SHORTCUT('⌘−')}</empty-tortilla-menu-item>
  </empty-tortilla-menubar-menu>
  <empty-tortilla-menubar-menu
    value="help"
    trigger-text="Help"
    trigger-button-class=${cls.trigger ?? ''}
    panel-class=${cls.content ?? ''}
    item-class=${cls.item ?? ''}
  >
    <empty-tortilla-menu-item value="docs">Documentation</empty-tortilla-menu-item>
    <empty-tortilla-menu-item value="about">About</empty-tortilla-menu-item>
  </empty-tortilla-menubar-menu>
`;

const groupedPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('menuitem', { name: 'View' }));
  const wrap = await canvas.findByRole('menuitemcheckbox', { name: /Word wrap/ });
  expect(wrap).toHaveAttribute('aria-checked', 'true');
  const status = canvas.getByRole('menuitemcheckbox', { name: /Status bar/ });
  const mark = status.querySelector<HTMLElement>('[data-part="icon"]')!;
  expect(getComputedStyle(mark).visibility).toBe('hidden');
};

// A menu with no toggles hides the empty icon column, so its labels start at the padding.
const twGroupedContent =
  'absolute z-50 w-56 max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-surface p-1 shadow-md [&_[role=separator]]:my-1 [&_[role=separator]]:border-t [&_[role=separator]]:border-line [&:not(:has([aria-checked]))_[data-part=icon]:empty]:hidden';
const twGroupedItem =
  'flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-start text-sm text-fg hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-transparent [&>[data-part=icon]]:inline-flex [&>[data-part=icon]]:w-4 [&>[data-part=icon]]:shrink-0 [&>[data-part=icon]]:items-center [&>[data-part=icon]]:justify-center [&>[data-part=icon]]:leading-none [&>[data-part=icon]]:text-accent-fg [&[aria-checked=false]>[data-part=icon]]:invisible [&>[data-part=label]]:flex-1 [&>[data-part=shortcut]]:text-xs [&>[data-part=shortcut]]:text-fg-subtle [&_kbd]:font-sans';

export const TailwindGroupedMenus: Story = {
  name: 'Tailwind — Grouped menus',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Editor menu',
    listClass:
      'flex w-fit max-w-full flex-wrap items-center gap-1 rounded-lg border border-line bg-surface p-1 shadow-sm font-sans',
  },
  render: (args) =>
    renderMenubarRoot(
      args,
      groupedMenus({ trigger: twTrigger, content: twGroupedContent, item: twGroupedItem }),
    ),
  play: inTestRunner(groupedPlay),
};

export const CSSGroupedMenus: Story = {
  name: 'CSS — Grouped menus',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Editor menu' },
  render: (args) => html`
    <style>
      .css-menubar-grouped [data-part='list'] {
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
      .css-menubar-grouped button[data-part='trigger-button'] {
        display: inline-flex;
        align-items: center;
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
      .css-menubar-grouped button[data-part='trigger-button']:hover {
        background: var(--demo-muted);
      }
      .css-menubar-grouped button[data-part='trigger-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-menubar-grouped button[data-part='trigger-button'][aria-expanded='true'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .css-menubar-grouped [data-part='panel'] {
        position: absolute;
        z-index: 50;
        box-sizing: border-box;
        inline-size: 14rem;
        max-inline-size: calc(100vw - 2rem);
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .css-menubar-grouped [data-empty-tortilla-component-name='menu-item'] {
        display: flex;
        align-items: center;
        gap: 8px;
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
      .css-menubar-grouped [data-empty-tortilla-component-name='menu-item']:hover,
      .css-menubar-grouped [data-empty-tortilla-component-name='menu-item']:focus {
        background: var(--demo-muted);
      }
      .css-menubar-grouped [data-empty-tortilla-component-name='menu-item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* Dimmed, but still present and still announced. */
      .css-menubar-grouped [data-empty-tortilla-component-name='menu-item'][aria-disabled='true'] {
        background: transparent;
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-menubar-grouped [data-empty-tortilla-component-name='menu-item'] > [data-part='icon'] {
        display: inline-flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        inline-size: 16px;
        line-height: 1;
        color: var(--demo-accent-fg);
      }
      .css-menubar-grouped [data-part='icon'] svg {
        display: block;
      }
      /* A menu with no toggles hides the empty icon column. */
      .css-menubar-grouped [data-part='panel']:not(:has([aria-checked])) [data-part='icon']:empty {
        display: none;
      }
      /* The check shows only on a checked toggle. */
      .css-menubar-grouped [aria-checked='false'] > [data-part='icon'] {
        visibility: hidden;
      }
      .css-menubar-grouped [data-empty-tortilla-component-name='menu-item'] > [data-part='label'] {
        flex: 1;
      }
      .css-menubar-grouped [data-part='shortcut'] {
        color: var(--demo-fg-subtle);
        font-size: 12px;
        line-height: 16px;
      }
      .css-menubar-grouped [data-part='shortcut'] kbd {
        font: inherit;
      }
      .css-menubar-grouped [role='separator'] {
        margin: 4px 0;
        border-block-start: 1px solid var(--demo-line);
      }
    </style>
    <div class="css-menubar-grouped">${renderMenubarRoot(args, groupedMenus())}</div>
  `,
  play: inTestRunner(groupedPlay),
};
