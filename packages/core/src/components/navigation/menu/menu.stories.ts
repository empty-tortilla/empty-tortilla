import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Navigation/Menu',
  component: 'empty-tortilla-menu',
  tags: ['autodocs'],
  args: {
    onEmptyTortillaMenuSelect: fn(),
    orientation: 'vertical',
    ariaLabel: 'Actions',
  },
  argTypes: {
    orientation: { control: 'select', options: ['vertical', 'horizontal'] },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    outerClass: { control: 'text' },
    itemClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Bare by design: a menu with no classes and no stylesheet, so its items, a separator and a link
 * stack as plain lines of text. Arrow keys move the highlight, which shows only in the DOM.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-menu
      .orientation=${args.orientation}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      .outerClass=${args.outerClass}
      .itemClass=${args.itemClass}
      @emptyTortillaMenuSelect=${args.onEmptyTortillaMenuSelect}
    >
      <empty-tortilla-menu-item value="cut"
        >Cut<kbd slot="shortcut">⌘X</kbd></empty-tortilla-menu-item
      >
      <empty-tortilla-menu-item value="copy"
        >Copy<kbd slot="shortcut">⌘C</kbd></empty-tortilla-menu-item
      >
      <empty-tortilla-menu-item value="paste" disabled>Paste</empty-tortilla-menu-item>
      <empty-tortilla-separator .decorative=${false}></empty-tortilla-separator>
      <empty-tortilla-menu-item value="wrap" type="menuitemcheckbox"
        >Word wrap</empty-tortilla-menu-item
      >
      <empty-tortilla-menu-item value="docs" href="#docs">Documentation</empty-tortilla-menu-item>
    </empty-tortilla-menu>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByText('Copy'));
    expect(args.onEmptyTortillaMenuSelect).toHaveBeenCalledOnce();
  }),
};

/** Every menu prop bound through args; the items are each story's demo content. */
const renderMenu = (args: Record<string, any>, items: unknown) => html`
  <empty-tortilla-menu
    .orientation=${args.orientation ?? 'vertical'}
    .ariaLabel=${args.ariaLabel}
    .ariaLabelledby=${args.ariaLabelledby}
    .outerClass=${args.outerClass}
    .itemClass=${args.itemClass}
    @emptyTortillaMenuSelect=${args.onEmptyTortillaMenuSelect}
    >${items}</empty-tortilla-menu
  >
`;

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// A menu panel and its items. `aria-disabled` — not a `disabled` attribute, which
// would drop the item out of the tab order — is what both versions dim, so a
// screen-reader user still hears the item exists. The Word wrap toggle carries a check in
// its icon slot that shows only while it is checked, so every row keeps a 16px icon column
// and the labels line up.

const CHECK = html`<empty-tortilla-icon
  slot="icon"
  icon="lucide:check"
  .size=${16}
></empty-tortilla-icon>`;

/** Default's items, the toggle with a visible check. */
const EDIT_ITEMS = html`
  <empty-tortilla-menu-item value="cut">Cut<kbd slot="shortcut">⌘X</kbd></empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="copy"
    >Copy<kbd slot="shortcut">⌘C</kbd></empty-tortilla-menu-item
  >
  <empty-tortilla-menu-item value="paste" disabled>Paste</empty-tortilla-menu-item>
  <empty-tortilla-separator .decorative=${false}></empty-tortilla-separator>
  <empty-tortilla-menu-item value="wrap" type="menuitemcheckbox" checked
    >${CHECK}Word wrap</empty-tortilla-menu-item
  >
  <empty-tortilla-menu-item value="docs" href="#docs">Documentation</empty-tortilla-menu-item>
`;

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    outerClass:
      'w-56 max-w-full rounded-lg border border-line bg-surface p-1 font-sans shadow-md [&_[role=separator]]:my-1 [&_[role=separator]]:border-t [&_[role=separator]]:border-line',
    // Every row keeps the 16px icon column; the label takes the free space, which keeps it
    // at the start and the shortcut at the end.
    itemClass:
      'flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm text-fg no-underline [&>[data-part=icon]]:inline-flex [&>[data-part=icon]]:w-4 [&>[data-part=icon]]:shrink-0 [&>[data-part=icon]]:justify-center [&>[data-part=icon]]:text-accent-fg [&[aria-checked=false]>[data-part=icon]]:invisible [&_[data-part=label]]:flex-1 [&_[data-part=label]]:text-start [&_[data-part=shortcut]]:text-xs [&_[data-part=shortcut]]:text-fg-subtle [&_kbd]:font-sans hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:bg-transparent',
  },
  render: (args) => renderMenu(args, EDIT_ITEMS),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { outerClass: 'menu-demo' },
  render: (args) => html`
    <style>
      .menu-demo {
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
      /* Every row keeps the 16px icon column; the check shows only on a checked toggle.
         The label takes the free space, which keeps it at the start and the shortcut at
         the end. */
      .menu-demo [data-empty-tortilla-component-name='menu-item'] > [data-part='icon'] {
        display: inline-flex;
        flex-shrink: 0;
        justify-content: center;
        inline-size: 16px;
        color: var(--demo-accent-fg);
      }
      .menu-demo [data-part='icon'] svg {
        display: block;
      }
      .menu-demo [aria-checked='false'] > [data-part='icon'] {
        visibility: hidden;
      }
      .menu-demo [data-empty-tortilla-component-name='menu-item'] [data-part='label'] {
        flex: 1;
        text-align: start;
      }
      .menu-demo [data-empty-tortilla-component-name='menu-item'] {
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
      .menu-demo [data-empty-tortilla-component-name='menu-item']:hover,
      .menu-demo [data-empty-tortilla-component-name='menu-item']:focus {
        background: var(--demo-muted);
      }
      .menu-demo [data-empty-tortilla-component-name='menu-item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* Dimmed, but still present and still announced. */
      .menu-demo [data-empty-tortilla-component-name='menu-item'][aria-disabled='true'] {
        background: transparent;
        opacity: 0.5;
        cursor: not-allowed;
      }
      .menu-demo [data-part='shortcut'] {
        color: var(--demo-fg-subtle);
        font-size: 12px;
        line-height: 16px;
      }
      .menu-demo [data-part='shortcut'] kbd {
        font: inherit;
      }
      .menu-demo [role='separator'] {
        margin: 4px 0;
        border-block-start: 1px solid var(--demo-line);
      }
    </style>
    ${renderMenu(args, EDIT_ITEMS)}
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Copy'));
    expect(args.onEmptyTortillaMenuSelect).toHaveBeenCalledOnce();
    const disabled = canvasElement.querySelector<HTMLElement>('[aria-disabled="true"]')!;
    expect(disabled).toHaveTextContent('Paste');
    expect(getComputedStyle(disabled).opacity).toBe('0.5');
  }),
};

// ── Horizontal (Tailwind / CSS pair) ───────────────────────────────────────
// `orientation="horizontal"`: the same items laid out as a row — a message's action bar —
// moved through with ArrowLeft / ArrowRight. One design twice: a bordered strip of ghost
// actions with a vertical separator between the groups. The row wraps on a narrow screen.

const MESSAGE_ACTIONS = html`
  <empty-tortilla-menu-item value="reply">Reply</empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="reply-all">Reply all</empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="forward">Forward</empty-tortilla-menu-item>
  <empty-tortilla-separator orientation="vertical" .decorative=${false}></empty-tortilla-separator>
  <empty-tortilla-menu-item value="archive">Archive</empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="snooze" disabled>Snooze</empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="delete">Delete</empty-tortilla-menu-item>
`;

const horizontalPlay = async ({
  args,
  canvasElement,
}: {
  args: any;
  canvasElement: HTMLElement;
}) => {
  const menu = within(canvasElement).getByRole('menu');
  expect(menu).toHaveAttribute('aria-orientation', 'horizontal');
  const reply = within(menu).getByRole('menuitem', { name: 'Reply' });
  reply.focus();
  await userEvent.keyboard('{ArrowRight}');
  expect(document.activeElement).toHaveTextContent('Reply all');
  await userEvent.click(within(menu).getByRole('menuitem', { name: 'Archive' }));
  expect(args.onEmptyTortillaMenuSelect).toHaveBeenCalledOnce();
};

export const TailwindHorizontal: Story = {
  name: 'Tailwind — Horizontal',
  parameters: { tailwind: true },
  args: {
    orientation: 'horizontal',
    ariaLabel: 'Message actions',
    outerClass:
      'flex w-fit max-w-full flex-wrap items-center gap-0.5 rounded-lg border border-line bg-surface p-1 shadow-sm font-sans [&_empty-tortilla-separator]:contents [&_[role=separator]]:mx-1 [&_[role=separator]]:w-px [&_[role=separator]]:self-stretch [&_[role=separator]]:bg-line',
    itemClass:
      'flex cursor-pointer items-center rounded-md px-3 py-1.5 text-sm font-medium text-fg no-underline hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:bg-transparent',
  },
  render: (args) => renderMenu(args, MESSAGE_ACTIONS),
  play: inTestRunner(horizontalPlay),
};

export const CSSHorizontal: Story = {
  name: 'CSS — Horizontal',
  parameters: { tailwind: false },
  args: { orientation: 'horizontal', ariaLabel: 'Message actions', outerClass: 'menu-row' },
  render: (args) => html`
    <style>
      .menu-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 2px;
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
      /* flex, not inline-flex: the item host would put an inline box on a line of its own
         and grow taller than the item. */
      .menu-row [data-empty-tortilla-component-name='menu-item'] {
        display: flex;
        align-items: center;
        padding: 6px 12px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
        text-decoration: none;
        cursor: pointer;
      }
      .menu-row [data-empty-tortilla-component-name='menu-item']:hover,
      .menu-row [data-empty-tortilla-component-name='menu-item']:focus {
        background: var(--demo-muted);
      }
      .menu-row [data-empty-tortilla-component-name='menu-item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* Dimmed, but still present and still announced. */
      .menu-row [data-empty-tortilla-component-name='menu-item'][aria-disabled='true'] {
        background: transparent;
        opacity: 0.5;
        cursor: not-allowed;
      }
      /* The separator's host steps out of the way so its line is the row's flex item. */
      .menu-row empty-tortilla-separator {
        display: contents;
      }
      .menu-row [role='separator'] {
        align-self: stretch;
        inline-size: 1px;
        margin-inline: 4px;
        background: var(--demo-line);
      }
    </style>
    ${renderMenu(args, MESSAGE_ACTIONS)}
  `,
  play: inTestRunner(horizontalPlay),
};
