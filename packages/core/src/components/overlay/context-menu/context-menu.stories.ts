import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Overlay/ContextMenu',
  component: 'empty-tortilla-context-menu',
  tags: ['autodocs'],
  args: {
    longPressDelay: 500,
    onEmptyTortillaContextMenuSelect: fn(),
    onEmptyTortillaContextMenuOpen: fn(),
    onEmptyTortillaContextMenuClose: fn(),
    triggerHint: 'Press Shift+F10 or the Menu key for actions',
  },
  argTypes: {
    open: { control: 'boolean' },
    outerClass: { control: 'text' },
    triggerClass: { control: 'text' },
    ariaLabel: { control: 'text' },
    triggerLabel: { control: 'text' },
    triggerHint: { control: 'text' },
    defaultOpen: { control: 'boolean' },
    panelClass: { control: 'text' },
    menuClass: { control: 'text' },
    itemClass: { control: 'text' },
    longPressDelay: { control: 'number' },
  },
};

export default meta;
type Story = StoryObj;

// ── Unstyled ───────────────────────────────────────────────────────────────

/**
 * A trigger area and a bare menu. Right-click the area to open the menu at the pointer. From
 * the keyboard, Tab to the area and press Shift+F10 (or the Menu key); on a touch screen, press
 * and hold. Only the panel chrome is missing.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-context-menu
      .open=${args.open}
      .outerClass=${args.outerClass}
      .triggerClass=${args.triggerClass}
      .ariaLabel=${args.ariaLabel}
      .panelClass=${args.panelClass}
      .menuClass=${args.menuClass}
      .itemClass=${args.itemClass}
      .longPressDelay=${args.longPressDelay ?? 500}
      @emptyTortillaContextMenuSelect="${args.onEmptyTortillaContextMenuSelect}"
      @emptyTortillaContextMenuOpen="${args.onEmptyTortillaContextMenuOpen}"
      @emptyTortillaContextMenuClose="${args.onEmptyTortillaContextMenuClose}"
      .triggerLabel=${args.triggerLabel}
      .triggerHint=${args.triggerHint ?? 'Press Shift+F10 or the Menu key for actions'}
      .defaultOpen=${args.defaultOpen}
    >
      <div slot="trigger">Right-click anywhere in this area to open the context menu</div>
      <empty-tortilla-menu-item value="edit">Edit</empty-tortilla-menu-item>
      <empty-tortilla-menu-item value="duplicate">Duplicate</empty-tortilla-menu-item>
      <empty-tortilla-separator .decorative=${false}></empty-tortilla-separator>
      <empty-tortilla-menu-item value="delete">Delete</empty-tortilla-menu-item>
    </empty-tortilla-context-menu>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const triggerArea = canvasElement.querySelector<HTMLElement>('[slot="trigger"]')!;
    await userEvent.pointer({ target: triggerArea, keys: '[MouseRight]' });
    // Reported once the composed menu has opened, after its render.
    await waitFor(() => expect(args.onEmptyTortillaContextMenuOpen).toHaveBeenCalledOnce());
    await waitFor(() => {
      expect(within(canvasElement).getByText('Edit')).toBeInTheDocument();
    });
    await userEvent.click(within(canvasElement).getByText('Edit'));
    expect(args.onEmptyTortillaContextMenuSelect).toHaveBeenCalledOnce();
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// The panel needs its own stacking context or it renders under whatever follows
// it in the document, and the destructive item is coloured on both the row and
// its icon so the warning is not carried by a single 4px glyph.

/** One 32px row (Tailwind side); the item's shortcut part hides while nothing fills it. */
const CM_TW_ITEM =
  'flex h-8 cursor-pointer items-center gap-2 rounded-md px-2.5 text-sm text-fg hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled [&_[data-part=shortcut]:empty]:hidden';
/** The destructive row: its text, its icon and its highlight all say so. */
const CM_TW_DANGER_ITEM =
  'flex h-8 cursor-pointer items-center gap-2 rounded-md px-2.5 text-sm text-danger-fg hover:bg-danger-soft focus:bg-danger-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled [&_[data-part=shortcut]:empty]:hidden';
/** The icon part: a 16px box the glyph fills. */
const CM_TW_ICON = 'inline-flex size-4 shrink-0 text-fg-subtle [&_svg]:block [&_svg]:size-4';
const CM_TW_DANGER_ICON = 'inline-flex size-4 shrink-0 text-danger-fg [&_svg]:block [&_svg]:size-4';

/**
 * Right-click the area to open the menu; Shift+F10 (or the Menu key) on the focused area, or a
 * long press on a touch screen, opens it too.
 */
export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    triggerClass:
      'block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    panelClass: 'z-50',
    menuClass:
      'min-w-40 max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-surface p-1 shadow-md',
  },
  render: (args) => html`
    <empty-tortilla-context-menu
      .open=${args.open}
      .outerClass=${args.outerClass}
      .triggerClass=${args.triggerClass ??
      'block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'}
      .panelClass=${args.panelClass ?? 'z-50'}
      .menuClass=${args.menuClass ??
      'min-w-40 max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-surface p-1 shadow-md'}
      @emptyTortillaContextMenuSelect="${args.onEmptyTortillaContextMenuSelect}"
      @emptyTortillaContextMenuOpen="${args.onEmptyTortillaContextMenuOpen}"
      @emptyTortillaContextMenuClose="${args.onEmptyTortillaContextMenuClose}"
      .triggerLabel=${args.triggerLabel}
      .triggerHint=${args.triggerHint ?? 'Press Shift+F10 or the Menu key for actions'}
      .defaultOpen=${args.defaultOpen}
      .ariaLabel=${args.ariaLabel}
      .itemClass=${args.itemClass}
      .longPressDelay=${args.longPressDelay ?? 500}
    >
      <div
        slot="trigger"
        class="rounded-lg border-2 border-dashed border-line-strong p-8 text-center text-sm text-fg-muted select-none hover:border-accent hover:bg-accent-soft motion-safe:transition-colors"
      >
        Right-click anywhere in this area
      </div>
      <empty-tortilla-menu-item value="edit" outer-class=${CM_TW_ITEM} icon-class=${CM_TW_ICON}>
        <empty-tortilla-icon slot="icon" icon="lucide:pencil"></empty-tortilla-icon>
        Edit
      </empty-tortilla-menu-item>
      <empty-tortilla-menu-item
        value="duplicate"
        outer-class=${CM_TW_ITEM}
        icon-class=${CM_TW_ICON}
      >
        <empty-tortilla-icon slot="icon" icon="lucide:copy"></empty-tortilla-icon>
        Duplicate
      </empty-tortilla-menu-item>
      <empty-tortilla-separator
        .decorative=${false}
        outer-class="my-1 border-t border-line"
      ></empty-tortilla-separator>
      <empty-tortilla-menu-item
        value="delete"
        outer-class=${CM_TW_DANGER_ITEM}
        icon-class=${CM_TW_DANGER_ICON}
      >
        <empty-tortilla-icon slot="icon" icon="lucide:trash-2"></empty-tortilla-icon>
        Delete
      </empty-tortilla-menu-item>
    </empty-tortilla-context-menu>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const triggerArea = canvasElement.querySelector<HTMLElement>('[slot="trigger"]')!;
    await userEvent.pointer({ target: triggerArea, keys: '[MouseRight]' });
    // Reported once the composed menu has opened, after its render.
    await waitFor(() => expect(args.onEmptyTortillaContextMenuOpen).toHaveBeenCalledOnce());
    await waitFor(() => {
      expect(within(canvasElement).getByText('Edit')).toBeInTheDocument();
    });
  }),
};

/**
 * Right-click the area to open the menu; Shift+F10 (or the Menu key) on the focused area, or a
 * long press on a touch screen, opens it too.
 */
export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { outerClass: 'cm-demo' },
  render: (args) => html`
    <style>
      .cm-demo {
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .cm-demo *,
      .cm-demo *::before,
      .cm-demo *::after {
        box-sizing: border-box;
      }
      .cm-demo [data-part='trigger'] {
        display: block;
        border-radius: var(--demo-radius-lg);
      }
      .cm-demo [data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .cm-demo [data-part='trigger'] > div {
        padding: 32px;
        border: 2px dashed var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        text-align: center;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
        user-select: none;
      }
      .cm-demo [data-part='trigger'] > div:hover {
        border-color: var(--demo-accent);
        background: var(--demo-accent-soft);
      }
      @media (prefers-reduced-motion: no-preference) {
        .cm-demo [data-part='trigger'] > div {
          transition:
            border-color 0.15s,
            background-color 0.15s;
        }
      }
      .cm-demo [data-part='panel'] {
        z-index: 50;
      }
      .cm-demo [data-empty-tortilla-component-name='menu'] {
        min-inline-size: 10rem;
        max-inline-size: calc(100vw - 32px);
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .cm-demo [role='menuitem'] {
        display: flex;
        align-items: center;
        gap: 8px;
        height: 32px;
        padding: 0 10px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .cm-demo [role='menuitem']:hover,
      .cm-demo [role='menuitem']:focus {
        background: var(--demo-muted);
        outline: 2px solid transparent;
      }
      .cm-demo [role='menuitem']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .cm-demo [role='menuitem'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .cm-demo [role='menuitem'] [data-part='icon'] {
        display: inline-flex;
        flex-shrink: 0;
        inline-size: 16px;
        block-size: 16px;
        color: var(--demo-fg-subtle);
      }
      .cm-demo [role='menuitem'] [data-part='icon'] svg {
        display: block;
        inline-size: 16px;
        block-size: 16px;
      }
      /* The item renders its shortcut part even when nothing fills it. */
      .cm-demo [role='menuitem'] [data-part='shortcut']:empty {
        display: none;
      }
      /* Both the row and its icon, so the warning is not left to one small glyph. */
      .cm-demo [data-danger] [role='menuitem'],
      .cm-demo [data-danger] [role='menuitem'] [data-part='icon'] {
        color: var(--demo-danger-fg);
      }
      .cm-demo [data-danger] [role='menuitem']:hover,
      .cm-demo [data-danger] [role='menuitem']:focus {
        background: var(--demo-danger-soft);
      }
      .cm-demo [role='separator'] {
        margin: 4px 0;
        border-block-start: 1px solid var(--demo-line);
      }
    </style>
    <empty-tortilla-context-menu
      .open=${args.open}
      .outerClass=${args.outerClass}
      .triggerClass=${args.triggerClass}
      .ariaLabel=${args.ariaLabel}
      .panelClass=${args.panelClass}
      .menuClass=${args.menuClass}
      .itemClass=${args.itemClass}
      .longPressDelay=${args.longPressDelay ?? 500}
      @emptyTortillaContextMenuSelect="${args.onEmptyTortillaContextMenuSelect}"
      @emptyTortillaContextMenuOpen="${args.onEmptyTortillaContextMenuOpen}"
      @emptyTortillaContextMenuClose="${args.onEmptyTortillaContextMenuClose}"
      .triggerLabel=${args.triggerLabel}
      .triggerHint=${args.triggerHint ?? 'Press Shift+F10 or the Menu key for actions'}
      .defaultOpen=${args.defaultOpen}
    >
      <div slot="trigger">Right-click anywhere in this area</div>
      <empty-tortilla-menu-item value="edit">
        <empty-tortilla-icon slot="icon" icon="lucide:pencil"></empty-tortilla-icon>
        Edit
      </empty-tortilla-menu-item>
      <empty-tortilla-menu-item value="duplicate">
        <empty-tortilla-icon slot="icon" icon="lucide:copy"></empty-tortilla-icon>
        Duplicate
      </empty-tortilla-menu-item>
      <empty-tortilla-separator .decorative=${false}></empty-tortilla-separator>
      <empty-tortilla-menu-item value="delete" data-danger>
        <empty-tortilla-icon slot="icon" icon="lucide:trash-2"></empty-tortilla-icon>
        Delete
      </empty-tortilla-menu-item>
    </empty-tortilla-context-menu>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const triggerArea = canvasElement.querySelector<HTMLElement>('[slot="trigger"]')!;
    await userEvent.pointer({ target: triggerArea, keys: '[MouseRight]' });
    // Reported once the composed menu has opened, after its render.
    await waitFor(() => expect(args.onEmptyTortillaContextMenuOpen).toHaveBeenCalledOnce());
    await waitFor(() => expect(within(canvasElement).getByText('Edit')).toBeInTheDocument());
    const panel = canvasElement.querySelector<HTMLElement>('[data-part="panel"]')!;
    expect(getComputedStyle(panel).zIndex).toBe('50');
  }),
};

// ── Checkable items (Tailwind / CSS pair) ──────────────────────────────────────
// A different interaction model: the rows are view settings, not commands. Checkbox items
// (`type="menuitemcheckbox"`) toggle on their own; radio items (`type="menuitemradio"`) only
// check themselves, so the story keeps the set exclusive from the select event — that is the
// consumer's side, as in the dropdown menu's language switcher. The state is a mark in the icon
// slot, a shape and never colour alone; every row keeps the mark's column, so checking a row
// moves nothing.

type CheckableItem = HTMLElement & { checked?: boolean; value?: string };

/** Keeps the "Sort by" radio items exclusive: the chosen one checked, its siblings not. */
const syncSortRadios = (e: CustomEvent<{ value: string; checked?: boolean }>) => {
  const { value } = e.detail;
  if (!value.startsWith('sort-')) return;
  (e.currentTarget as HTMLElement)
    .querySelectorAll<CheckableItem>('empty-tortilla-menu-item[type="menuitemradio"]')
    .forEach((item) => {
      item.checked = item.value === value;
    });
};

const CHECKABLE_TW_ITEM =
  'group flex h-8 cursor-pointer items-center gap-2 rounded-md px-2.5 text-sm text-fg hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled [&_[data-part=icon]]:inline-flex [&_[data-part=icon]]:size-4 [&_[data-part=icon]]:shrink-0 [&_[data-part=label]]:flex-1 [&_[data-part=shortcut]]:text-xs [&_[data-part=shortcut]]:text-fg-subtle [&_[data-part=shortcut]:empty]:hidden';
const CHECKABLE_TW_ICON =
  'invisible block size-4 text-accent-fg group-data-[state=checked]:visible';

export const TailwindCheckable: Story = {
  name: 'Tailwind — Checkable items',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'View options',
    triggerClass:
      'block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    panelClass: 'z-50',
    menuClass:
      'min-w-56 max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-surface p-1 shadow-md',
    itemClass: CHECKABLE_TW_ITEM,
  },
  render: (args) => html`
    <empty-tortilla-context-menu
      .open=${args.open}
      .outerClass=${args.outerClass}
      .ariaLabel=${args.ariaLabel ?? 'View options'}
      .triggerClass=${args.triggerClass ??
      'block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'}
      .panelClass=${args.panelClass ?? 'z-50'}
      .menuClass=${args.menuClass ??
      'min-w-56 max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-surface p-1 shadow-md'}
      .itemClass=${args.itemClass ?? CHECKABLE_TW_ITEM}
      .longPressDelay=${args.longPressDelay ?? 500}
      @emptyTortillaContextMenuSelect=${(e: CustomEvent<{ value: string; checked?: boolean }>) => {
        args.onEmptyTortillaContextMenuSelect(e);
        syncSortRadios(e);
      }}
      @emptyTortillaContextMenuOpen="${args.onEmptyTortillaContextMenuOpen}"
      @emptyTortillaContextMenuClose="${args.onEmptyTortillaContextMenuClose}"
      .triggerLabel=${args.triggerLabel}
      .triggerHint=${args.triggerHint ?? 'Press Shift+F10 or the Menu key for actions'}
      .defaultOpen=${args.defaultOpen}
    >
      <div
        slot="trigger"
        class="rounded-lg border border-line bg-subtle p-4 text-sm text-fg-muted select-none"
      >
        <p class="m-0 mb-3 font-medium text-fg">Documents</p>
        <ul class="m-0 grid list-none gap-1 p-0">
          <li class="rounded-md bg-surface px-3 py-2">Quarterly report.pdf</li>
          <li class="rounded-md bg-surface px-3 py-2">Roadmap.key</li>
          <li class="rounded-md bg-surface px-3 py-2">Invoices</li>
        </ul>
        <p class="m-0 mt-3 text-xs text-fg-subtle">Right-click the folder, or press Shift+F10</p>
      </div>
      <empty-tortilla-menu-item value="hidden-files" type="menuitemcheckbox">
        <empty-tortilla-icon
          slot="icon"
          icon="lucide:check"
          outer-class=${CHECKABLE_TW_ICON}
        ></empty-tortilla-icon>
        Show hidden files
        <span slot="shortcut">Ctrl+H</span>
      </empty-tortilla-menu-item>
      <empty-tortilla-menu-item value="extensions" type="menuitemcheckbox" checked>
        <empty-tortilla-icon
          slot="icon"
          icon="lucide:check"
          outer-class=${CHECKABLE_TW_ICON}
        ></empty-tortilla-icon>
        Show file extensions
      </empty-tortilla-menu-item>
      <empty-tortilla-separator
        .decorative=${false}
        outer-class="my-1 border-t border-line"
      ></empty-tortilla-separator>
      <empty-tortilla-menu-item value="sort-name" type="menuitemradio" checked>
        <empty-tortilla-icon
          slot="icon"
          icon="mdi:circle-medium"
          outer-class=${CHECKABLE_TW_ICON}
        ></empty-tortilla-icon>
        Sort by name
      </empty-tortilla-menu-item>
      <empty-tortilla-menu-item value="sort-date" type="menuitemradio">
        <empty-tortilla-icon
          slot="icon"
          icon="mdi:circle-medium"
          outer-class=${CHECKABLE_TW_ICON}
        ></empty-tortilla-icon>
        Sort by date modified
      </empty-tortilla-menu-item>
      <empty-tortilla-menu-item value="sort-size" type="menuitemradio">
        <empty-tortilla-icon
          slot="icon"
          icon="mdi:circle-medium"
          outer-class=${CHECKABLE_TW_ICON}
        ></empty-tortilla-icon>
        Sort by size
      </empty-tortilla-menu-item>
    </empty-tortilla-context-menu>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const triggerArea = canvasElement.querySelector<HTMLElement>('[slot="trigger"]')!;
    await userEvent.pointer({ target: triggerArea, keys: '[MouseRight]' });
    await waitFor(() =>
      expect(within(canvasElement).getByText('Sort by size')).toBeInTheDocument(),
    );
    await userEvent.click(within(canvasElement).getByText('Sort by size'));
    expect(args.onEmptyTortillaContextMenuSelect).toHaveBeenCalledOnce();
    const radios = canvasElement.querySelectorAll('[role="menuitemradio"]');
    // The story's handler moves `checked` between the radios; the attributes follow on each
    // item's next render.
    await waitFor(() => expect(radios[0]).toHaveAttribute('aria-checked', 'false'));
    await waitFor(() => expect(radios[2]).toHaveAttribute('aria-checked', 'true'));
  }),
};

export const CSSCheckable: Story = {
  name: 'CSS — Checkable items',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { outerClass: 'cm-check-demo', ariaLabel: 'View options' },
  render: (args) => html`
    <style>
      .cm-check-demo {
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .cm-check-demo *,
      .cm-check-demo *::before,
      .cm-check-demo *::after {
        box-sizing: border-box;
      }
      .cm-check-demo [data-part='trigger'] {
        display: block;
        border-radius: var(--demo-radius-lg);
      }
      .cm-check-demo [data-part='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .cm-check-demo .folder {
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
        user-select: none;
      }
      .cm-check-demo .folder-title {
        margin: 0 0 12px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .cm-check-demo .folder ul {
        display: grid;
        gap: 4px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .cm-check-demo .folder li {
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
      }
      .cm-check-demo .folder-hint {
        margin: 12px 0 0;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .cm-check-demo [data-part='panel'] {
        z-index: 50;
      }
      .cm-check-demo [data-empty-tortilla-component-name='menu'] {
        min-inline-size: 14rem;
        max-inline-size: calc(100vw - 32px);
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .cm-check-demo [data-empty-tortilla-component-name='menu-item'] {
        display: flex;
        align-items: center;
        gap: 8px;
        height: 32px;
        padding: 0 10px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .cm-check-demo [data-empty-tortilla-component-name='menu-item']:hover,
      .cm-check-demo [data-empty-tortilla-component-name='menu-item']:focus {
        background: var(--demo-muted);
        outline: 2px solid transparent;
      }
      .cm-check-demo [data-empty-tortilla-component-name='menu-item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .cm-check-demo [data-empty-tortilla-component-name='menu-item'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .cm-check-demo [data-part='icon'] {
        display: inline-flex;
        flex-shrink: 0;
        inline-size: 16px;
        block-size: 16px;
        color: var(--demo-accent-fg);
        visibility: hidden;
      }
      .cm-check-demo [data-part='icon'] svg {
        display: block;
        inline-size: 16px;
        block-size: 16px;
      }
      /* The mark is what shows the state; its column stays when it is hidden. */
      .cm-check-demo [data-state='checked'] [data-part='icon'] {
        visibility: visible;
      }
      .cm-check-demo [data-part='label'] {
        flex: 1;
      }
      .cm-check-demo [data-part='shortcut'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .cm-check-demo [data-part='shortcut']:empty {
        display: none;
      }
      .cm-check-demo [role='separator'] {
        margin: 4px 0;
        border-block-start: 1px solid var(--demo-line);
      }
    </style>
    <empty-tortilla-context-menu
      .open=${args.open}
      .outerClass=${args.outerClass}
      .ariaLabel=${args.ariaLabel ?? 'View options'}
      .triggerClass=${args.triggerClass}
      .panelClass=${args.panelClass}
      .menuClass=${args.menuClass}
      .itemClass=${args.itemClass}
      .longPressDelay=${args.longPressDelay ?? 500}
      @emptyTortillaContextMenuSelect=${(e: CustomEvent<{ value: string; checked?: boolean }>) => {
        args.onEmptyTortillaContextMenuSelect(e);
        syncSortRadios(e);
      }}
      @emptyTortillaContextMenuOpen="${args.onEmptyTortillaContextMenuOpen}"
      @emptyTortillaContextMenuClose="${args.onEmptyTortillaContextMenuClose}"
      .triggerLabel=${args.triggerLabel}
      .triggerHint=${args.triggerHint ?? 'Press Shift+F10 or the Menu key for actions'}
      .defaultOpen=${args.defaultOpen}
    >
      <div slot="trigger" class="folder">
        <p class="folder-title">Documents</p>
        <ul>
          <li>Quarterly report.pdf</li>
          <li>Roadmap.key</li>
          <li>Invoices</li>
        </ul>
        <p class="folder-hint">Right-click the folder, or press Shift+F10</p>
      </div>
      <empty-tortilla-menu-item value="hidden-files" type="menuitemcheckbox">
        <empty-tortilla-icon slot="icon" icon="lucide:check"></empty-tortilla-icon>
        Show hidden files
        <span slot="shortcut">Ctrl+H</span>
      </empty-tortilla-menu-item>
      <empty-tortilla-menu-item value="extensions" type="menuitemcheckbox" checked>
        <empty-tortilla-icon slot="icon" icon="lucide:check"></empty-tortilla-icon>
        Show file extensions
      </empty-tortilla-menu-item>
      <empty-tortilla-separator .decorative=${false}></empty-tortilla-separator>
      <empty-tortilla-menu-item value="sort-name" type="menuitemradio" checked>
        <empty-tortilla-icon slot="icon" icon="mdi:circle-medium"></empty-tortilla-icon>
        Sort by name
      </empty-tortilla-menu-item>
      <empty-tortilla-menu-item value="sort-date" type="menuitemradio">
        <empty-tortilla-icon slot="icon" icon="mdi:circle-medium"></empty-tortilla-icon>
        Sort by date modified
      </empty-tortilla-menu-item>
      <empty-tortilla-menu-item value="sort-size" type="menuitemradio">
        <empty-tortilla-icon slot="icon" icon="mdi:circle-medium"></empty-tortilla-icon>
        Sort by size
      </empty-tortilla-menu-item>
    </empty-tortilla-context-menu>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const triggerArea = canvasElement.querySelector<HTMLElement>('[slot="trigger"]')!;
    await userEvent.pointer({ target: triggerArea, keys: '[MouseRight]' });
    await waitFor(() =>
      expect(within(canvasElement).getByText('Show hidden files')).toBeInTheDocument(),
    );
    const marks = canvasElement.querySelectorAll<HTMLElement>('[data-part="icon"]');
    // Only the checked rows show their mark: extensions (1) and sort by name (2).
    expect(getComputedStyle(marks[0]).visibility).toBe('hidden');
    expect(getComputedStyle(marks[1]).visibility).toBe('visible');
    expect(getComputedStyle(marks[2]).visibility).toBe('visible');
  }),
};
