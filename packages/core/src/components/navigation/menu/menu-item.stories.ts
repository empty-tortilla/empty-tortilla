import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The item on its own panel: the first of four items is bound to args, the rest are fixed
// context. Styled pairs live in the menu's own stories.
const meta: Meta = {
  title: 'Navigation/MenuItem',
  component: 'empty-tortilla-menu-item',
  tags: ['autodocs'],
  args: {
    value: 'cut',
    type: 'menuitem',
  },
  argTypes: {
    value: { control: 'text' },
    type: { control: 'select', options: ['menuitem', 'menuitemcheckbox', 'menuitemradio'] },
    checked: { control: 'boolean' },
    disabled: { control: 'boolean' },
    href: { control: 'text' },
    outerClass: { control: 'text' },
    iconClass: { control: 'text' },
    shortcutClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Bare by design: four items in a menu with no classes and no stylesheet, so each item is a line
 * of text with its shortcut beside it. Checked, disabled and highlighted show only in the DOM.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-menu aria-label="Edit">
      <empty-tortilla-menu-item
        .value=${args.value}
        .type=${args.type}
        ?checked=${args.checked}
        .disabled=${args.disabled}
        .href=${args.href}
        .outerClass=${args.outerClass}
        .iconClass=${args.iconClass}
        .shortcutClass=${args.shortcutClass}
        >Cut<kbd slot="shortcut">⌘X</kbd></empty-tortilla-menu-item
      >
      <empty-tortilla-menu-item value="copy"
        >Copy<kbd slot="shortcut">⌘C</kbd></empty-tortilla-menu-item
      >
      <empty-tortilla-menu-item value="paste" disabled>Paste</empty-tortilla-menu-item>
      <empty-tortilla-menu-item value="wrap" type="menuitemcheckbox"
        >Word wrap</empty-tortilla-menu-item
      >
    </empty-tortilla-menu>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const item = canvasElement.querySelector('[data-empty-tortilla-component-name="menu-item"]')!;
    expect(item).toHaveAttribute('role', args.type);
    expect(item).toHaveTextContent('Cut');
  }),
};

// ── Styled: Tailwind / CSS pairs ───────────────────────────────────────────
// The item's own parts styled inside the menu's panel, in the look of the menu's styled pair:
// the popup surface, rows with an icon column, the label taking the free space and the
// shortcut hint at the end. The first item is bound to args (its `*Class` props), the rest
// are fixed context with the same classes. The menu's own `itemClass` is left unset — it
// would override every item's `outerClass`.

/** The menu with its first item bound to args; `rest` is the fixed context after it. */
const renderItem = (
  args: Record<string, any>,
  first: { label: unknown; icon?: unknown; shortcut?: unknown },
  rest: unknown,
  menu: { label: string; outerClass: string },
) => html`
  <empty-tortilla-menu aria-label=${menu.label} .outerClass=${menu.outerClass}>
    <empty-tortilla-menu-item
      .value=${args.value}
      .type=${args.type ?? 'menuitem'}
      ?checked=${args.checked}
      .disabled=${args.disabled}
      .href=${args.href}
      .outerClass=${args.outerClass}
      .iconClass=${args.iconClass}
      .shortcutClass=${args.shortcutClass}
      >${first.icon}${first.label}${first.shortcut}</empty-tortilla-menu-item
    >
    ${rest}
  </empty-tortilla-menu>
`;

const icon = (name: string) =>
  html`<empty-tortilla-icon slot="icon" icon=${name} .size=${16}></empty-tortilla-icon>`;

const kbd = (keys: string) => html`<kbd slot="shortcut">${keys}</kbd>`;

// Tailwind classes, shared by the bound item and its fixed siblings.
const TW_PANEL =
  'w-56 max-w-full rounded-lg border border-line bg-surface p-1 shadow-md font-sans [&_[role=separator]]:my-1 [&_[role=separator]]:border-t [&_[role=separator]]:border-line';
const TW_ROW =
  'flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm no-underline [&_[data-part=label]]:flex-1 [&_[data-part=label]]:text-start hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:bg-transparent';
const TW_ITEM = `${TW_ROW} text-fg`;
const TW_DANGER = `${TW_ROW} text-danger-fg`;
const TW_ICON_BOX = 'inline-flex w-4 shrink-0 items-center justify-center leading-none';
const TW_ICON = `${TW_ICON_BOX} text-fg-muted`;
const TW_SHORTCUT = 'text-xs text-fg-subtle [&_kbd]:font-sans';

type RowClasses = { item: string; icon: string; shortcut: string; danger: string };

/** The fixed rows after the bound one; without classes the CSS stories style them by part. */
const ROW_ACTIONS = (cls?: RowClasses) => html`
  <empty-tortilla-menu-item
    value="duplicate"
    outer-class=${cls?.item ?? ''}
    icon-class=${cls?.icon ?? ''}
    shortcut-class=${cls?.shortcut ?? ''}
    >${icon('lucide:copy')}Duplicate${kbd('⌘D')}</empty-tortilla-menu-item
  >
  <empty-tortilla-menu-item
    value="archive"
    disabled
    outer-class=${cls?.item ?? ''}
    icon-class=${cls?.icon ?? ''}
    shortcut-class=${cls?.shortcut ?? ''}
    >${icon('lucide:archive')}Archive</empty-tortilla-menu-item
  >
  <empty-tortilla-separator .decorative=${false}></empty-tortilla-separator>
  <empty-tortilla-menu-item
    value="delete"
    outer-class=${cls?.danger ?? 'danger'}
    icon-class=${cls ? TW_ICON_BOX : ''}
    shortcut-class=${cls?.shortcut ?? ''}
    >${icon('lucide:trash-2')}Delete${kbd('⌫')}</empty-tortilla-menu-item
  >
`;

const styledPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const edit = canvas.getByRole('menuitem', { name: /Edit/ });
  expect(edit.querySelector('[data-part="shortcut"]')).toHaveTextContent('⌘E');
  expect(canvas.getByRole('menuitem', { name: /Archive/ })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    value: 'edit',
    type: 'menuitem',
    outerClass: TW_ITEM,
    iconClass: TW_ICON,
    shortcutClass: TW_SHORTCUT,
  },
  render: (args) =>
    renderItem(
      args,
      { icon: icon('lucide:pencil'), label: 'Edit', shortcut: kbd('⌘E') },
      ROW_ACTIONS({ item: TW_ITEM, icon: TW_ICON, shortcut: TW_SHORTCUT, danger: TW_DANGER }),
      { label: 'Row actions', outerClass: TW_PANEL },
    ),
  play: inTestRunner(styledPlay),
};

/** The menu-item rules both CSS pairs share: the panel, the row, its parts, its states. */
const CSS_ITEM_RULES = html`
  <style>
    .mi-demo {
      box-sizing: border-box;
      inline-size: 14rem;
      max-inline-size: 100%;
      padding: 4px;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
      box-shadow: var(--demo-shadow);
      font-family: ui-sans-serif, system-ui, sans-serif;
    }
    .mi-demo [data-empty-tortilla-component-name='menu-item'] {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      border-radius: var(--demo-radius);
      font-size: 14px;
      line-height: 20px;
      color: var(--demo-fg);
      text-decoration: none;
      cursor: pointer;
    }
    .mi-demo [data-empty-tortilla-component-name='menu-item']:hover,
    .mi-demo [data-empty-tortilla-component-name='menu-item']:focus {
      background: var(--demo-muted);
    }
    .mi-demo [data-empty-tortilla-component-name='menu-item']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: -2px;
    }
    /* Dimmed, but still present and still announced. */
    .mi-demo [data-empty-tortilla-component-name='menu-item'][aria-disabled='true'] {
      background: transparent;
      opacity: 0.5;
      cursor: not-allowed;
    }
    .mi-demo [data-part='icon'] {
      display: inline-flex;
      flex-shrink: 0;
      align-items: center;
      justify-content: center;
      inline-size: 16px;
      line-height: 1;
      color: var(--demo-fg-muted);
    }
    .mi-demo [data-part='icon'] svg {
      display: block;
    }
    .mi-demo [data-part='label'] {
      flex: 1;
      text-align: start;
    }
    .mi-demo [data-part='shortcut'] {
      font-size: 12px;
      line-height: 16px;
      color: var(--demo-fg-subtle);
    }
    .mi-demo [data-part='shortcut'] kbd {
      font: inherit;
    }
    .mi-demo [role='separator'] {
      margin: 4px 0;
      border-block-start: 1px solid var(--demo-line);
    }
  </style>
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { value: 'edit', type: 'menuitem' },
  render: (args) => html`
    ${CSS_ITEM_RULES}
    <style>
      .mi-demo .danger,
      .mi-demo .danger [data-part='icon'] {
        color: var(--demo-danger-fg);
      }
    </style>
    ${renderItem(
      args,
      { icon: icon('lucide:pencil'), label: 'Edit', shortcut: kbd('⌘E') },
      ROW_ACTIONS(),
      { label: 'Row actions', outerClass: 'mi-demo' },
    )}
  `,
  play: inTestRunner(styledPlay),
};

// ── Checkable (Tailwind / CSS pair) ────────────────────────────────────────
// `type="menuitemcheckbox"`: each item toggles on activation and carries `aria-checked`. The
// icon column holds a check that shows only on a checked item, so the state is a mark, not a
// colour. `menuitemradio` items check the same way, and the menu unchecks the other radios of
// their group; this pair keeps to checkboxes.

const check = icon('lucide:check');

const VIEW_TOGGLES = (cls = '', iconCls = '') => html`
  <empty-tortilla-menu-item
    value="status-bar"
    type="menuitemcheckbox"
    outer-class=${cls}
    icon-class=${iconCls}
    >${check}Status bar</empty-tortilla-menu-item
  >
  <empty-tortilla-menu-item
    value="word-wrap"
    type="menuitemcheckbox"
    checked
    outer-class=${cls}
    icon-class=${iconCls}
    >${check}Word wrap</empty-tortilla-menu-item
  >
  <empty-tortilla-menu-item
    value="minimap"
    type="menuitemcheckbox"
    disabled
    outer-class=${cls}
    icon-class=${iconCls}
    >${check}Minimap</empty-tortilla-menu-item
  >
`;

const checkablePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const toolbar = canvas.getByRole('menuitemcheckbox', { name: /Toolbar/ });
  expect(toolbar).toHaveAttribute('aria-checked', 'true');
  const status = canvas.getByRole('menuitemcheckbox', { name: /Status bar/ });
  expect(status).toHaveAttribute('aria-checked', 'false');
  const mark = status.querySelector<HTMLElement>('[data-part="icon"]')!;
  expect(getComputedStyle(mark).visibility).toBe('hidden');
  await userEvent.click(status);
  // The item re-renders on the next frame.
  await waitFor(() => expect(status).toHaveAttribute('aria-checked', 'true'));
  expect(getComputedStyle(mark).visibility).toBe('visible');
};

const TW_CHECK_ICON = `${TW_ICON_BOX} text-accent-fg [[aria-checked=false]>&]:invisible`;

export const TailwindCheckable: Story = {
  name: 'Tailwind — Checkable',
  parameters: { tailwind: true },
  args: {
    value: 'toolbar',
    type: 'menuitemcheckbox',
    checked: true,
    outerClass: TW_ITEM,
    iconClass: TW_CHECK_ICON,
    shortcutClass: TW_SHORTCUT,
  },
  render: (args) =>
    renderItem(
      args,
      { icon: check, label: 'Toolbar', shortcut: kbd('⌘T') },
      VIEW_TOGGLES(TW_ITEM, TW_CHECK_ICON),
      { label: 'View', outerClass: TW_PANEL },
    ),
  play: inTestRunner(checkablePlay),
};

export const CSSCheckable: Story = {
  name: 'CSS — Checkable',
  parameters: { tailwind: false },
  args: { value: 'toolbar', type: 'menuitemcheckbox', checked: true },
  render: (args) => html`
    ${CSS_ITEM_RULES}
    <style>
      .mi-demo [role='menuitemcheckbox'] [data-part='icon'] {
        color: var(--demo-accent-fg);
      }
      .mi-demo [aria-checked='false'] > [data-part='icon'] {
        visibility: hidden;
      }
    </style>
    ${renderItem(args, { icon: check, label: 'Toolbar', shortcut: kbd('⌘T') }, VIEW_TOGGLES(), {
      label: 'View',
      outerClass: 'mi-demo',
    })}
  `,
  play: inTestRunner(checkablePlay),
};
