import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Overlay/DropdownMenu',
  component: 'empty-tortilla-dropdown-menu',
  tags: ['autodocs'],
  args: {
    disableAnimations: false,
    disabled: false,
    focusOnOpen: 'first',
    openOn: 'click',
    onEmptyTortillaDropdownMenuSelect: fn(),
    onEmptyTortillaDropdownMenuOpen: fn(),
    onEmptyTortillaDropdownMenuClose: fn(),
    label: 'Options',
    placement: 'bottom-start',
    closeOnSelect: true,
  },
  argTypes: {
    open: { control: 'boolean' },
    label: { control: 'text' },
    triggerAriaLabel: { control: 'text' },
    menuLabel: { control: 'text' },
    disabled: { control: 'boolean' },
    placement: {
      control: 'select',
      options: ['bottom-start', 'bottom', 'bottom-end', 'top-start', 'top', 'top-end'],
    },
    closeOnSelect: { control: 'boolean' },
    disableAnimations: { control: 'boolean' },
    outerClass: { control: 'text' },
    triggerButtonClass: { control: 'text' },
    panelClass: { control: 'text' },
    menuClass: { control: 'text' },
    itemClass: { control: 'text' },
    defaultOpen: { control: 'boolean' },
    focusOnOpen: { control: 'inline-radio', options: ['first', 'none'] },
    openOn: { control: 'inline-radio', options: ['click', 'manual'] },
    zIndex: { control: 'number' },
    strategy: { control: 'inline-radio', options: ['absolute', 'fixed'] },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Bare by design: a trigger button and, once open, a plain list of menu items under it, with no
 * classes and no stylesheet.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-dropdown-menu
      .open=${args.open}
      .label=${args.label}
      .triggerAriaLabel=${args.triggerAriaLabel}
      .menuLabel=${args.menuLabel}
      ?disabled=${Boolean(args.disabled)}
      .placement=${args.placement}
      .closeOnSelect=${args.closeOnSelect}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .outerClass=${args.outerClass}
      .triggerButtonClass=${args.triggerButtonClass}
      .panelClass=${args.panelClass}
      .menuClass=${args.menuClass}
      .itemClass=${args.itemClass}
      @emptyTortillaDropdownMenuSelect=${args.onEmptyTortillaDropdownMenuSelect}
      @emptyTortillaDropdownMenuOpen=${args.onEmptyTortillaDropdownMenuOpen}
      @emptyTortillaDropdownMenuClose=${args.onEmptyTortillaDropdownMenuClose}
      .defaultOpen=${args.defaultOpen}
      .focusOnOpen=${args.focusOnOpen ?? 'first'}
      .openOn=${args.openOn ?? 'click'}
      .zIndex=${args.zIndex}
      .strategy=${args.strategy}
    >
      <empty-tortilla-menu-item value="edit">Edit</empty-tortilla-menu-item>
      <empty-tortilla-menu-item value="duplicate">Duplicate</empty-tortilla-menu-item>
      <empty-tortilla-separator .decorative=${false}></empty-tortilla-separator>
      <empty-tortilla-menu-item value="delete">Delete</empty-tortilla-menu-item>
    </empty-tortilla-dropdown-menu>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Options' }));
    expect(args.onEmptyTortillaDropdownMenuOpen).toHaveBeenCalledOnce();
    await waitFor(() => expect(within(canvasElement).getByText('Edit')).toBeVisible());
    await userEvent.click(within(canvasElement).getByText('Edit'));
    expect(args.onEmptyTortillaDropdownMenuSelect).toHaveBeenCalledOnce();
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// Trigger, panel and items. The panel needs a stacking context of its own
// (`z-50` / `z-index: 50`) or it renders beneath whatever comes after it in the
// document — the one rule people leave out and then blame on the positioning.
// Every menu in this file shares one look: a 36px trigger, 32px rows, and the item's unused
// `icon` / `shortcut` parts hidden while empty, so they take no gap.

/** The trigger button every built-in trigger in this file wears (Tailwind side). */
const TW_TRIGGER =
  'inline-flex h-9 items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg enabled:hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50';

/** The menu surface (Tailwind side); separators are a 1px rule with 4px around it. */
const TW_MENU =
  'min-w-44 max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-surface p-1 shadow-md [&_[role=separator]]:my-1 [&_[role=separator]]:border-t [&_[role=separator]]:border-line';

/** One row (Tailwind side): 32px, highlighted on hover and keyboard focus. */
const TW_ITEM =
  'flex h-8 cursor-pointer items-center gap-2 rounded-md px-2.5 text-sm text-fg hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&_[data-part=label]]:flex-1 [&_[data-part=icon]:empty]:hidden [&_[data-part=shortcut]:empty]:hidden';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    triggerButtonClass: TW_TRIGGER,
    panelClass: 'z-50',
    menuClass: TW_MENU,
    itemClass: TW_ITEM,
  },
  render: Default.render,
};

/**
 * The same look in plain CSS, scoped under a class: trigger, panel, menu, rows and separators.
 * Each CSS story adds its own rules after it. `hideEmptyIcon: false` keeps an empty icon part
 * (the checkbox items draw their box on it).
 */
const cssMenu = (scope: string, { hideEmptyIcon = true } = {}) => `
  .${scope} {
    font-family: ui-sans-serif, system-ui, sans-serif;
  }
  .${scope} *,
  .${scope} *::before,
  .${scope} *::after {
    box-sizing: border-box;
  }
  .${scope} [data-part='trigger-button'] {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 36px;
    margin: 0;
    padding: 0 12px;
    border: 1px solid var(--demo-line-strong);
    border-radius: var(--demo-radius);
    background: var(--demo-surface);
    color: var(--demo-fg);
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
    cursor: pointer;
  }
  .${scope} [data-part='trigger-button']:enabled:hover {
    background: var(--demo-muted);
  }
  .${scope} [data-part='trigger-button']:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: 2px;
  }
  .${scope} [data-part='trigger-button']:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .${scope} [data-part='panel'] {
    z-index: 50;
  }
  .${scope} [data-empty-tortilla-component-name='menu'] {
    min-inline-size: 11rem;
    max-inline-size: calc(100vw - 32px);
    padding: 4px;
    border: 1px solid var(--demo-line);
    border-radius: var(--demo-radius-lg);
    background: var(--demo-surface);
    box-shadow: var(--demo-shadow);
  }
  .${scope} [data-empty-tortilla-component-name='menu-item'] {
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
  .${scope} [data-empty-tortilla-component-name='menu-item']:hover,
  .${scope} [data-empty-tortilla-component-name='menu-item']:focus {
    background: var(--demo-muted);
    outline: 2px solid transparent;
  }
  .${scope} [data-empty-tortilla-component-name='menu-item']:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: -2px;
  }
  .${scope} [data-empty-tortilla-component-name='menu-item'] [data-part='label'] {
    flex: 1;
  }
  /* The item renders its icon and shortcut parts even when nothing fills them. */
  ${hideEmptyIcon ? `.${scope} [data-empty-tortilla-component-name='menu-item'] [data-part='icon']:empty,` : ''}
  .${scope} [data-empty-tortilla-component-name='menu-item'] [data-part='shortcut']:empty {
    display: none;
  }
  .${scope} [role='separator'] {
    margin: 4px 0;
    border-block-start: 1px solid var(--demo-line);
  }
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { outerClass: 'dd-demo' },
  render: (args) => html`
    <style>
      ${cssMenu('dd-demo')}
    </style>
    ${Default.render!(args, {} as any)}
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Options' }));
    await waitFor(() => expect(canvas.getByText('Edit')).toBeVisible());
    expect(getComputedStyle(canvasElement.querySelector('[data-part="panel"]')!).zIndex).toBe('50');
    await userEvent.click(canvas.getByText('Edit'));
    expect(args.onEmptyTortillaDropdownMenuSelect).toHaveBeenCalledOnce();
  }),
};

// ── Language switcher (radio items in a dropdown menu) ────────────────────────────────────
// A language menu: `menuitemradio` items, the current one checked, each carrying `lang` so a
// screen reader pronounces the language name in that language. Choosing one changes the
// current language in place — the trigger's label and the checked item — and a composed toast
// provider confirms it; nothing navigates.

const LANGUAGES = [
  { code: 'en', name: 'English', changed: 'Language changed to English' },
  { code: 'fr', name: 'Français', changed: 'Langue changée en français' },
  { code: 'de', name: 'Deutsch', changed: 'Sprache auf Deutsch geändert' },
  { code: 'ja', name: '日本語', changed: '言語を日本語に変更しました' },
];

const selectLanguage = async (e: CustomEvent<{ value: string }>) => {
  const menu = e.currentTarget as HTMLElement & { label?: string };
  const chosen = LANGUAGES.find((l) => l.code === e.detail.value);
  if (!chosen) return;
  menu
    .querySelectorAll<
      HTMLElement & { checked?: boolean; value?: string }
    >('empty-tortilla-menu-item')
    .forEach((item) => {
      item.checked = item.value === chosen.code;
    });
  menu.label = chosen.name;
  const provider = menu
    .closest('[data-lang-demo]')
    ?.querySelector('empty-tortilla-toast-provider') as
    | (HTMLElement & { add(o: Record<string, unknown>): Promise<string> })
    | null;
  if (!provider) return;
  await (provider as any).componentOnReady?.();
  await provider.add({ variant: 'success', heading: chosen.changed, description: chosen.name });
};

/** The composed toast provider and the stylesheet its toasts need (there is no Tailwind hook
 *  into the provider's own children). */
const LANG_TOAST = html`
  <style>
    [data-lang-demo] [data-empty-tortilla-component-name='toast-provider'] {
      position: fixed;
      inset-inline-end: 16px;
      bottom: 16px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: 300px;
      max-inline-size: calc(100vw - 32px);
    }
    [data-lang-demo] empty-tortilla-toast [data-empty-tortilla-component-name='toast'] {
      box-sizing: border-box;
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 12px 16px;
      border: 1px solid var(--demo-success);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-success-soft);
      box-shadow: var(--demo-shadow);
      font-family: ui-sans-serif, system-ui, sans-serif;
      font-size: 14px;
      color: var(--demo-fg);
    }
    @media (prefers-reduced-motion: no-preference) {
      [data-lang-demo] empty-tortilla-toast [data-empty-tortilla-component-name='toast'] {
        transition:
          opacity 0.2s,
          transform 0.2s;
      }
    }
    [data-lang-demo] empty-tortilla-toast [data-empty-tortilla-component-name='alert'] {
      display: grid;
      flex: 1;
      grid-template-columns: auto 1fr auto;
      gap: 2px 12px;
      align-items: start;
    }
    [data-lang-demo] empty-tortilla-toast [data-part='icon'] {
      display: grid;
      grid-row: 1 / span 2;
      place-items: center;
      width: 22px;
      height: 22px;
      border-radius: 999px;
      background: var(--demo-success);
      color: var(--demo-on-success);
      font-size: 12px;
      font-weight: 700;
    }
    [data-lang-demo] empty-tortilla-toast [data-part='icon']::before {
      content: '✓';
    }
    [data-lang-demo] empty-tortilla-toast [data-part='title'] {
      grid-column: 2;
      font-weight: 600;
      line-height: 22px;
      color: var(--demo-success-fg);
    }
    [data-lang-demo] empty-tortilla-toast [data-part='description'] {
      grid-column: 2;
      font-size: 13px;
      color: var(--demo-fg-muted);
    }
    [data-lang-demo] empty-tortilla-toast [data-part='actions'] {
      display: none;
    }
    [data-lang-demo] empty-tortilla-toast [data-part='close-button'] {
      grid-column: 3;
      grid-row: 1;
      display: grid;
      place-items: center;
      min-inline-size: 24px;
      min-block-size: 24px;
      margin-block: -1px 0;
      margin-inline: 0 -6px;
      padding: 0;
      border: 0;
      border-radius: var(--demo-radius-sm);
      background: none;
      color: var(--demo-fg-muted);
      font: inherit;
      line-height: 1;
      cursor: pointer;
    }
    [data-lang-demo] empty-tortilla-toast [data-part='close-button']:hover {
      background: var(--demo-muted);
      color: var(--demo-fg);
    }
    [data-lang-demo] empty-tortilla-toast [data-part='close-button']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    [data-lang-demo]
      empty-tortilla-toast[data-state='entering']
      [data-empty-tortilla-component-name='toast'] {
      opacity: 0;
      transform: translateY(8px);
    }
    [data-lang-demo]
      empty-tortilla-toast[data-state='leaving']
      [data-empty-tortilla-component-name='toast'] {
      opacity: 0;
      transform: translateY(-4px);
    }
  </style>
  <empty-tortilla-toast-provider
    placement="bottom-right"
    region-label="Notifications"
  ></empty-tortilla-toast-provider>
`;

const languageMenu = (args: Record<string, any>, current = 'en') => html`
  <div data-lang-demo>
    <empty-tortilla-dropdown-menu
      .open=${args.open}
      .label=${args.label}
      .triggerAriaLabel=${args.triggerAriaLabel}
      .menuLabel=${args.menuLabel}
      ?disabled=${Boolean(args.disabled)}
      .placement=${args.placement}
      .closeOnSelect=${args.closeOnSelect}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .outerClass=${args.outerClass}
      .triggerButtonClass=${args.triggerButtonClass}
      .panelClass=${args.panelClass}
      .menuClass=${args.menuClass}
      .itemClass=${args.itemClass}
      @emptyTortillaDropdownMenuSelect=${(e: CustomEvent<{ value: string }>) => {
        args.onEmptyTortillaDropdownMenuSelect?.(e);
        void selectLanguage(e);
      }}
      @emptyTortillaDropdownMenuOpen=${args.onEmptyTortillaDropdownMenuOpen}
      @emptyTortillaDropdownMenuClose=${args.onEmptyTortillaDropdownMenuClose}
      .defaultOpen=${args.defaultOpen}
      .focusOnOpen=${args.focusOnOpen ?? 'first'}
      .openOn=${args.openOn ?? 'click'}
      .zIndex=${args.zIndex}
      .strategy=${args.strategy}
    >
      ${LANGUAGES.map(
        (l) => html`
          <empty-tortilla-menu-item
            value=${l.code}
            type="menuitemradio"
            lang=${l.code}
            ?checked=${l.code === current}
          >
            <span slot="icon" aria-hidden="true">${l.code.toUpperCase()}</span>
            ${l.name}
          </empty-tortilla-menu-item>
        `,
      )}
    </empty-tortilla-dropdown-menu>
    ${LANG_TOAST}
  </div>
`;

const languagePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const trigger = canvas.getByRole('button', { name: 'Change language' });
  expect(trigger).toHaveTextContent('English');
  await userEvent.click(trigger);
  const items = await canvas.findAllByRole('menuitemradio');
  await waitFor(() => expect(items[0]).toBeVisible());
  expect(items).toHaveLength(4);
  expect(items[0]).toHaveAttribute('aria-checked', 'true');
  expect(items[1]).toHaveAttribute('aria-checked', 'false');
  expect(items[1].closest('empty-tortilla-menu-item')).toHaveAttribute('lang', 'fr');
  await userEvent.click(items[1]);
  // The choice lands in place: the trigger relabels, the menu closes, a toast confirms.
  await waitFor(() => expect(trigger).toHaveTextContent('Français'));
  await waitFor(() => expect(canvas.queryByRole('menuitemradio')).toBeNull());
  await waitFor(() => expect(canvas.getByText('Langue changée en français')).toBeVisible());
  await userEvent.click(trigger);
  const again = await canvas.findAllByRole('menuitemradio');
  expect(again[1]).toHaveAttribute('aria-checked', 'true');
  expect(again[0]).toHaveAttribute('aria-checked', 'false');
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(canvas.queryByRole('menuitemradio')).toBeNull());
};

export const TailwindLanguageSwitcher: Story = {
  name: 'Tailwind — Language switcher',
  parameters: { tailwind: true },
  args: {
    label: 'English',
    triggerAriaLabel: 'Change language',
    menuLabel: 'Languages',
    triggerButtonClass: `${TW_TRIGGER} before:content-["🌐"]`,
    panelClass: 'z-50',
    menuClass: TW_MENU,
    // The current language is the accent colour and a check mark, whose column every row
    // keeps, so checking another row moves nothing.
    itemClass: `${TW_ITEM} no-underline data-[state=checked]:text-accent-fg [&_[data-part=icon]]:w-6 [&_[data-part=icon]]:text-xs [&_[data-part=icon]]:font-semibold [&_[data-part=icon]]:text-fg-muted data-[state=checked]:[&_[data-part=icon]]:text-accent-fg after:w-4 after:shrink-0 after:text-center data-[state=checked]:after:content-["✓"]`,
  },
  render: (args) => languageMenu(args),
  play: inTestRunner(languagePlay),
};

export const CSSLanguageSwitcher: Story = {
  name: 'CSS — Language switcher',
  parameters: { tailwind: false },
  args: {
    label: 'English',
    triggerAriaLabel: 'Change language',
    menuLabel: 'Languages',
    outerClass: 'css-lang',
  },
  render: (args) => html`
    <style>
      ${cssMenu('css-lang')} .css-lang [data-part='trigger-button']::before {
        content: '🌐';
      }
      .css-lang [data-empty-tortilla-component-name='menu-item'] {
        text-decoration: none;
      }
      .css-lang [data-empty-tortilla-component-name='menu-item'] [data-part='icon'] {
        width: 24px;
        color: var(--demo-fg-muted);
        font-size: 12px;
        font-weight: 600;
        line-height: 16px;
      }
      /* The current language is the accent colour and a check mark, whose column every row
         keeps, so checking another row moves nothing. */
      .css-lang [data-empty-tortilla-component-name='menu-item']::after {
        content: '';
        flex-shrink: 0;
        width: 16px;
        text-align: center;
      }
      .css-lang [data-empty-tortilla-component-name='menu-item'][data-state='checked'] {
        color: var(--demo-accent-fg);
      }
      .css-lang
        [data-empty-tortilla-component-name='menu-item'][data-state='checked']
        [data-part='icon'] {
        color: var(--demo-accent-fg);
      }
      .css-lang [data-empty-tortilla-component-name='menu-item'][data-state='checked']::after {
        content: '✓';
      }
    </style>
    ${languageMenu(args)}
  `,
  play: inTestRunner(languagePlay),
};

/** Every prop bound through args, around whatever the story slots in. */
const renderMenu = (
  args: Record<string, any>,
  slot: ReturnType<typeof html>,
  onSelect?: (e: CustomEvent<{ value: string; checked?: boolean }>) => void,
) => html`
  <empty-tortilla-dropdown-menu
    .open=${args.open}
    .label=${args.label}
    .triggerAriaLabel=${args.triggerAriaLabel}
    .menuLabel=${args.menuLabel}
    ?disabled=${Boolean(args.disabled)}
    .placement=${args.placement}
    .closeOnSelect=${args.closeOnSelect}
    ?disable-animations=${Boolean(args.disableAnimations)}
    .outerClass=${args.outerClass}
    .triggerButtonClass=${args.triggerButtonClass}
    .panelClass=${args.panelClass}
    .menuClass=${args.menuClass}
    .itemClass=${args.itemClass}
    @emptyTortillaDropdownMenuSelect=${(e: CustomEvent<{ value: string; checked?: boolean }>) => {
      args.onEmptyTortillaDropdownMenuSelect?.(e);
      onSelect?.(e);
    }}
    @emptyTortillaDropdownMenuOpen=${args.onEmptyTortillaDropdownMenuOpen}
    @emptyTortillaDropdownMenuClose=${args.onEmptyTortillaDropdownMenuClose}
    .defaultOpen=${args.defaultOpen}
    .focusOnOpen=${args.focusOnOpen ?? 'first'}
    .openOn=${args.openOn ?? 'click'}
    .zIndex=${args.zIndex}
    .strategy=${args.strategy}
  >
    ${slot}
  </empty-tortilla-dropdown-menu>
`;

// ── Custom trigger (row actions) ───────────────────────────────────────────
// The `trigger` slot replaces the built-in button: here an icon-only "more" button at the end
// of a file row, so `triggerButtonClass` has nothing to style and the button carries its own classes
// and `aria-label`. The popover writes `aria-expanded` onto it; the menu is named by `label`.
// The destructive item is picked out by its `value`, since `itemClass` dresses every item.

const MORE_ICON = html`<svg
  aria-hidden="true"
  width="16"
  height="16"
  viewBox="0 0 16 16"
  fill="currentColor"
>
  <circle cx="8" cy="3" r="1.5" />
  <circle cx="8" cy="8" r="1.5" />
  <circle cx="8" cy="13" r="1.5" />
</svg>`;

const ROW_ACTIONS = [
  { value: 'rename', label: 'Rename', shortcut: 'F2' },
  { value: 'duplicate', label: 'Duplicate', shortcut: '' },
  { value: 'download', label: 'Download', shortcut: '' },
];

const rowActions = (
  args: Record<string, any>,
  c: { row: string; name: string; meta: string; trigger: string },
) => html`
  <div class=${c.row}>
    <div>
      <div class=${c.name}>Q3 report.pdf</div>
      <div class=${c.meta}>Edited yesterday</div>
    </div>
    ${renderMenu(
      args,
      html`
        <button
          slot="trigger"
          type="button"
          aria-label="Actions for Q3 report.pdf"
          class=${c.trigger}
        >
          ${MORE_ICON}
        </button>
        ${ROW_ACTIONS.map(
          (a) => html`
            <empty-tortilla-menu-item value=${a.value}>
              ${a.label}${a.shortcut
                ? html`<kbd slot="shortcut">${a.shortcut}</kbd>`
                : ''}</empty-tortilla-menu-item
            >
          `,
        )}
        <empty-tortilla-separator .decorative=${false}></empty-tortilla-separator>
        <empty-tortilla-menu-item value="delete">Delete</empty-tortilla-menu-item>
      `,
    )}
  </div>
`;

const rowActionsPlay = async ({
  args,
  canvasElement,
}: {
  args: any;
  canvasElement: HTMLElement;
}) => {
  const canvas = within(canvasElement);
  const trigger = canvas.getByRole('button', { name: 'Actions for Q3 report.pdf' });
  // Written by the component: the slotted trigger is announced as a menu button.
  expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
  await userEvent.click(trigger);
  await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
  const menu = await canvas.findByRole('menu', { name: 'File actions' });
  await waitFor(() => expect(menu).toBeVisible());
  await userEvent.click(canvas.getByRole('menuitem', { name: /Rename/ }));
  expect(args.onEmptyTortillaDropdownMenuSelect).toHaveBeenCalledWith(
    expect.objectContaining({ detail: { value: 'rename', checked: undefined } }),
  );
};

const ROW_ARGS = { label: 'File actions', placement: 'bottom-end' };

export const TailwindCustomTrigger: Story = {
  name: 'Tailwind — Custom trigger',
  parameters: { tailwind: true },
  args: {
    ...ROW_ARGS,
    panelClass: 'z-50',
    menuClass: `${TW_MENU} [&_empty-tortilla-menu-item[value=delete]>*]:text-danger-fg [&_empty-tortilla-menu-item[value=delete]>*]:hover:bg-danger-soft [&_empty-tortilla-menu-item[value=delete]>*]:focus:bg-danger-soft`,
    itemClass: `${TW_ITEM} [&_[data-part=shortcut]]:text-xs [&_[data-part=shortcut]]:text-fg-subtle [&_kbd]:font-sans`,
  },
  render: (args) =>
    rowActions(args, {
      row: 'flex max-w-sm items-center justify-between gap-3 rounded-lg border border-line bg-surface py-2 ps-4 pe-2 font-sans',
      name: 'text-sm font-medium text-fg',
      meta: 'text-xs text-fg-subtle',
      trigger:
        'grid size-8 cursor-pointer place-items-center rounded-md text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-expanded:bg-muted aria-expanded:text-fg [&>svg]:block',
    }),
  play: inTestRunner(rowActionsPlay),
};

export const CSSCustomTrigger: Story = {
  name: 'CSS — Custom trigger',
  parameters: { tailwind: false },
  args: { ...ROW_ARGS },
  render: (args) => html`
    <style>
      .dd-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        box-sizing: border-box;
        max-width: 24rem;
        padding-block: 8px;
        padding-inline: 16px 8px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
      }
      .dd-row .dd-row-name {
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .dd-row .dd-row-meta {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .dd-row [slot='trigger'] {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        cursor: pointer;
      }
      .dd-row [slot='trigger']:hover,
      .dd-row [slot='trigger'][aria-expanded='true'] {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .dd-row [slot='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .dd-row [slot='trigger'] > svg {
        display: block;
      }
      ${cssMenu('dd-row')} .dd-row [data-part='shortcut'] {
        font-size: 12px;
        color: var(--demo-fg-subtle);
      }
      .dd-row kbd {
        font-family: inherit;
      }
      .dd-row empty-tortilla-menu-item[value='delete'] > * {
        color: var(--demo-danger-fg);
      }
      .dd-row empty-tortilla-menu-item[value='delete'] > :is(:hover, :focus) {
        background: var(--demo-danger-soft);
      }
    </style>
    ${rowActions(args, {
      row: 'dd-row',
      name: 'dd-row-name',
      meta: 'dd-row-meta',
      trigger: '',
    })}
  `,
  play: inTestRunner(rowActionsPlay),
};

// ── Checkbox items (multiple selection) ────────────────────────────────────
// `menuitemcheckbox` items toggle independently, so the menu stays open while the reader picks
// several (`closeOnSelect: false`). The check box is drawn on the item's `icon` part from its
// `data-state`; the checked state is also the `aria-checked` the item carries.

const COLUMNS = [
  { value: 'name', label: 'Name', checked: true },
  { value: 'status', label: 'Status', checked: true },
  { value: 'owner', label: 'Owner', checked: false },
  { value: 'updated', label: 'Last updated', checked: true },
];

const columnsMenu = (args: Record<string, any>) =>
  renderMenu(
    args,
    html`${COLUMNS.map(
      (c) => html`
        <empty-tortilla-menu-item value=${c.value} type="menuitemcheckbox" ?checked=${c.checked}
          >${c.label}</empty-tortilla-menu-item
        >
      `,
    )}`,
  );

const columnsPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'Columns' }));
  const owner = await canvas.findByRole('menuitemcheckbox', { name: 'Owner' });
  await waitFor(() => expect(owner).toBeVisible());
  expect(owner).toHaveAttribute('aria-checked', 'false');
  await userEvent.click(owner);
  // The item re-renders on the next frame.
  await waitFor(() => expect(owner).toHaveAttribute('aria-checked', 'true'));
  // Still open: several columns can be toggled in one go.
  expect(canvas.getByRole('menu')).toBeVisible();
};

const COLUMNS_ARGS = { label: 'Columns', menuLabel: 'Visible columns', closeOnSelect: false };

export const TailwindCheckboxItems: Story = {
  name: 'Tailwind — Checkbox items',
  parameters: { tailwind: true },
  args: {
    ...COLUMNS_ARGS,
    triggerButtonClass: `${TW_TRIGGER} after:text-xs after:text-fg-subtle after:content-["▾"]`,
    panelClass: 'z-50',
    menuClass: `${TW_MENU} min-w-48`,
    // The box is drawn on the item's icon part, empty or not: the shortcut part alone hides.
    itemClass:
      'flex h-8 cursor-pointer items-center gap-2 rounded-md px-2.5 text-sm text-fg hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&_[data-part=label]]:flex-1 [&_[data-part=shortcut]:empty]:hidden [&_[data-part=icon]]:grid [&_[data-part=icon]]:h-4 [&_[data-part=icon]]:w-4 [&_[data-part=icon]]:shrink-0 [&_[data-part=icon]]:place-items-center [&_[data-part=icon]]:rounded-sm [&_[data-part=icon]]:border [&_[data-part=icon]]:border-line-strong [&_[data-part=icon]]:bg-surface [&_[data-part=icon]]:text-[11px] [&_[data-part=icon]]:leading-none data-[state=checked]:[&_[data-part=icon]]:border-accent data-[state=checked]:[&_[data-part=icon]]:bg-accent data-[state=checked]:[&_[data-part=icon]]:text-on-accent data-[state=checked]:[&_[data-part=icon]]:before:content-["✓"]',
  },
  render: (args) => columnsMenu(args),
  play: inTestRunner(columnsPlay),
};

export const CSSCheckboxItems: Story = {
  name: 'CSS — Checkbox items',
  parameters: { tailwind: false },
  args: { ...COLUMNS_ARGS, outerClass: 'dd-cols' },
  render: (args) => html`
    <style>
      ${cssMenu('dd-cols', { hideEmptyIcon: false })} .dd-cols [data-part='trigger-button']::after {
        content: '▾';
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .dd-cols [data-empty-tortilla-component-name='menu'] {
        min-inline-size: 12rem;
      }
      /* The box is drawn on the item's icon part, empty or not. */
      .dd-cols [data-part='icon'] {
        display: grid;
        flex-shrink: 0;
        place-items: center;
        width: 16px;
        height: 16px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-surface);
        font-size: 11px;
        line-height: 1;
      }
      .dd-cols [data-state='checked'] [data-part='icon'] {
        border-color: var(--demo-accent);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .dd-cols [data-state='checked'] [data-part='icon']::before {
        content: '✓';
      }
    </style>
    ${columnsMenu(args)}
  `,
  play: inTestRunner(columnsPlay),
};
