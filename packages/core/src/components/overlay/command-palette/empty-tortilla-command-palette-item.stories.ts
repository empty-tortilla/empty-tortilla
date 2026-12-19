import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The item on its own panel: the palette opens at once (`defaultOpen`) with the first of three
// items bound to args. The styled pair dresses the item's own parts — `item-label`,
// `item-description`, and the option row's active and disabled states — inside the command
// palette's styled look. The `shortcut` slot is shown in the palette's WithShortcuts story and
// its Keyboard shortcut pair.
const meta: Meta = {
  title: 'Overlay/CommandPaletteItem',
  component: 'empty-tortilla-command-palette-item',
  tags: ['autodocs'],
  // Every story opens its palette on load: each gets its own iframe on the docs page, so the
  // overlay, focus trap and scroll lock stay inside it.
  parameters: { docs: { story: { inline: false, height: '480px' } } },
  args: {
    value: 'new-file',
    label: 'New File',
    description: 'Create an empty file',
    keywords: 'create,file',
    group: 'Files',
    disabled: false,
  },
  argTypes: {
    value: { control: 'text' },
    label: { control: 'text' },
    description: { control: 'text' },
    keywords: { control: 'text' },
    group: { control: 'text' },
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Bare by design: an open palette with three items in two groups, no classes and no stylesheet, so
 * each item is its label (and description) in a plain list.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-command-palette label="Command palette" .defaultOpen=${true}>
      <button slot="trigger">Open palette</button>
      <empty-tortilla-command-palette-item
        .value=${args.value}
        .label=${args.label}
        .description=${args.description}
        .keywords=${args.keywords}
        .group=${args.group}
        .disabled=${args.disabled}
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="open-file"
        label="Open File"
        group="Files"
      ></empty-tortilla-command-palette-item>
      <empty-tortilla-command-palette-item
        value="go-line"
        label="Go to Line"
        group="Navigation"
      ></empty-tortilla-command-palette-item>
    </empty-tortilla-command-palette>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText(args.label)).toBeVisible());
    expect(canvas.getByText(args.description)).toBeInTheDocument();
  }),
};

// ── Styled pair ────────────────────────────────────────────────────────────
// The pair wears the command palette's styled look (overlay, panel, search field, group
// headings); what it styles is the item. The first item is bound to args.

/** The bound item. */
const boundItem = (args: Record<string, any>) => html`
  <empty-tortilla-command-palette-item
    .value=${args.value}
    .label=${args.label}
    .description=${args.description}
    .keywords=${args.keywords}
    .group=${args.group}
    .disabled=${Boolean(args.disabled)}
  ></empty-tortilla-command-palette-item>
`;

/** The palette's Tailwind look; `list-class` is passed per story. */
const TW_PALETTE = {
  overlay: 'fixed inset-0 z-50 flex items-start justify-center bg-overlay px-4 pt-[10vh]',
  panel: 'flex w-[560px] max-w-full flex-col rounded-xl border border-line bg-surface shadow-lg',
  inputWrapper:
    'flex items-center gap-2 rounded-t-xl border-b border-line px-4 py-3 focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ring [&_[data-part=clear-button]]:inline-flex [&_[data-part=clear-button]]:size-6 [&_[data-part=clear-button]]:shrink-0 [&_[data-part=clear-button]]:cursor-pointer [&_[data-part=clear-button]]:items-center [&_[data-part=clear-button]]:justify-center [&_[data-part=clear-button]]:rounded-md [&_[data-part=clear-button]]:text-sm [&_[data-part=clear-button]]:leading-none [&_[data-part=clear-button]]:text-fg-subtle [&_[data-part=clear-button]:hover]:bg-muted [&_[data-part=clear-button]:hover]:text-fg',
  input:
    'min-w-0 flex-1 bg-transparent text-base text-fg outline-hidden placeholder:text-fg-subtle',
  empty: 'px-4 py-8 text-center text-sm text-fg-subtle',
};

/** Rows, active row, disabled row and group headings — the palette's part of list-class. */
const TW_ROWS =
  'max-h-[min(20rem,60vh)] overflow-y-auto p-1 [&_[data-part=option]]:flex [&_[data-part=option]]:cursor-pointer [&_[data-part=option]]:flex-wrap [&_[data-part=option]]:items-center [&_[data-part=option]]:gap-x-3 [&_[data-part=option]]:rounded-md [&_[data-part=option]]:px-2.5 [&_[data-part=option]]:py-1.5 [&_[data-part=option]]:text-sm [&_[data-part=option]]:text-fg [&_[data-part=option][data-state~=active]]:bg-muted [&_[data-part=option][data-state=disabled]]:cursor-not-allowed [&_[data-part=option][data-state=disabled]]:text-fg-disabled [&_[data-part=item-label]]:min-w-0 [&_[data-part=item-label]]:flex-1 [&_[data-part=group-label]]:px-2.5 [&_[data-part=group-label]]:pt-2 [&_[data-part=group-label]]:pb-1 [&_[data-part=group-label]]:text-xs [&_[data-part=group-label]]:font-semibold [&_[data-part=group-label]]:uppercase [&_[data-part=group-label]]:tracking-wide [&_[data-part=group-label]]:text-fg-subtle [&_[data-part=group-label]]:block [&_[data-part=group]]:list-none [&_[data-part=group-options]]:m-0 [&_[data-part=group-options]]:list-none [&_[data-part=group-options]]:p-0';

const twTrigger = html`
  <button
    slot="trigger"
    aria-haspopup="dialog"
    class="inline-flex h-9 items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg-muted hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
  >
    Search commands…
    <kbd class="rounded-sm border border-line-strong bg-subtle px-1.5 font-sans text-xs text-fg"
      >⌘K</kbd
    >
  </button>
`;

const twPalette = (listClass: string, body: unknown) => html`
  <empty-tortilla-command-palette
    label="Command palette"
    placeholder="Type a command or search…"
    .defaultOpen=${true}
    overlay-class=${TW_PALETTE.overlay}
    panel-class=${TW_PALETTE.panel}
    input-wrapper-class=${TW_PALETTE.inputWrapper}
    input-class=${TW_PALETTE.input}
    list-class=${listClass}
    empty-class=${TW_PALETTE.empty}
  >
    ${twTrigger} ${body}
  </empty-tortilla-command-palette>
`;

/** The palette's styled look in plain CSS, scoped under a wrapper class; the item rules follow it. */
const cssPalette = (scope: string) => `
  .${scope} *,
  .${scope} *::before,
  .${scope} *::after {
    box-sizing: border-box;
  }
  .${scope} [slot='trigger'] {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 36px;
    margin: 0;
    padding: 0 12px;
    border: 1px solid var(--demo-line-strong);
    border-radius: var(--demo-radius);
    background: var(--demo-surface);
    color: var(--demo-fg-muted);
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    line-height: 20px;
    cursor: pointer;
  }
  .${scope} [slot='trigger']:hover {
    background: var(--demo-muted);
  }
  .${scope} [slot='trigger']:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: 2px;
  }
  .${scope} kbd {
    padding: 0 6px;
    border: 1px solid var(--demo-line-strong);
    border-radius: var(--demo-radius-sm);
    background: var(--demo-subtle);
    color: var(--demo-fg);
    font: inherit;
    font-size: 12px;
    line-height: 16px;
  }
  .${scope} [data-part='overlay']:not([hidden]) {
    position: fixed;
    inset: 0;
    z-index: 50;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: 10vh 16px 0;
    background: var(--demo-overlay);
  }
  .${scope} [data-part='panel'] {
    display: flex;
    flex-direction: column;
    inline-size: 560px;
    max-inline-size: 100%;
    border: 1px solid var(--demo-line);
    border-radius: var(--demo-radius-xl);
    background: var(--demo-surface);
    box-shadow: var(--demo-shadow-lg);
  }
  .${scope} [data-part='input-wrapper'] {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 16px;
    border-block-end: 1px solid var(--demo-line);
    border-start-start-radius: var(--demo-radius-xl);
    border-start-end-radius: var(--demo-radius-xl);
  }
  .${scope} [data-part='input-wrapper']:focus-within {
    outline: 2px solid var(--demo-ring);
    outline-offset: -2px;
  }
  .${scope} [data-part='input'] {
    flex: 1;
    min-inline-size: 0;
    margin: 0;
    padding: 0;
    border: none;
    outline: 2px solid transparent;
    background: transparent;
    color: var(--demo-fg);
    font: inherit;
    font-size: 16px;
    line-height: 24px;
  }
  .${scope} [data-part='input']::placeholder {
    color: var(--demo-fg-subtle);
    opacity: 1;
  }
  .${scope} [data-part='clear-button'] {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    inline-size: 24px;
    block-size: 24px;
    margin: 0;
    padding: 0;
    border: none;
    border-radius: var(--demo-radius);
    background: transparent;
    color: var(--demo-fg-subtle);
    font: inherit;
    font-size: 14px;
    line-height: 1;
    cursor: pointer;
  }
  .${scope} [data-part='clear-button']:hover {
    background: var(--demo-muted);
    color: var(--demo-fg);
  }
  .${scope} [data-part='list'] [role='listbox'] {
    max-block-size: min(20rem, 60vh);
    margin: 0;
    padding: 4px;
    overflow-y: auto;
    list-style: none;
  }
  .${scope} [data-part='option'] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    column-gap: 12px;
    padding: 6px 10px;
    border-radius: var(--demo-radius);
    font-size: 14px;
    line-height: 20px;
    color: var(--demo-fg);
    cursor: pointer;
  }
  .${scope} [data-part='option'][data-state~='active'] {
    background: var(--demo-muted);
  }
  .${scope} [data-part='option'][data-state='disabled'] {
    color: var(--demo-fg-disabled);
    cursor: not-allowed;
  }
  .${scope} [data-part='item-label'] {
    flex: 1;
    min-inline-size: 0;
  }
  .${scope} [data-part='group'],
  .${scope} [data-part='group-options'] {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .${scope} [data-part='group-label'] {
    display: block;
    padding: 8px 10px 4px;
    font-size: 12px;
    line-height: 16px;
    font-weight: 600;
    color: var(--demo-fg-subtle);
    text-transform: uppercase;
    letter-spacing: 0.025em;
    list-style: none;
  }
  .${scope} [data-part='empty'] {
    padding: 32px 16px;
    text-align: center;
    font-size: 14px;
    line-height: 20px;
    color: var(--demo-fg-subtle);
  }
`;

// ── Rich rows: label and description ──────────────────────────────────────
// Two-line rows: the label, and a muted description under it. A disabled item stays in the list
// with its reason in the description, so the dimmed row is never colour alone.

const richItems = (args: Record<string, any>) => html`
  ${boundItem(args)}
  <empty-tortilla-command-palette-item
    value="billing"
    label="Manage billing"
    description="Only workspace owners can change billing"
    group="Workspace"
    disabled
  ></empty-tortilla-command-palette-item>
  <empty-tortilla-command-palette-item
    value="profile"
    label="Edit profile"
    description="Name, photo and time zone"
    keywords="account,avatar"
    group="Account"
  ></empty-tortilla-command-palette-item>
  <empty-tortilla-command-palette-item
    value="sign-out"
    label="Sign out"
    group="Account"
  ></empty-tortilla-command-palette-item>
`;

const richPlay = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  const canvas = within(canvasElement);
  await waitFor(() => expect(canvas.getByText(args.label)).toBeVisible());
  const row = canvas.getByText(args.label).closest('[data-part="option"]')!;
  expect(row.querySelector('[data-part="item-description"]')).toHaveTextContent(args.description);
  const billing = canvas.getByText('Manage billing').closest('[data-part="option"]')!;
  expect(billing).toHaveAttribute('aria-disabled', 'true');
  // No description, no description part: the row stays one line.
  const signOut = canvas.getByText('Sign out').closest('[data-part="option"]')!;
  expect(signOut.querySelector('[data-part="item-description"]')).toBeNull();
};

const RICH_ARGS = {
  value: 'invite',
  label: 'Invite teammates',
  description: 'Send an invite link by email',
  keywords: 'members,people',
  group: 'Workspace',
  disabled: false,
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: RICH_ARGS,
  render: (args) =>
    twPalette(
      `${TW_ROWS} [&_[data-part=item-label]]:font-medium [&_[data-part=item-description]]:order-last [&_[data-part=item-description]]:basis-full [&_[data-part=item-description]]:text-xs [&_[data-part=item-description]]:text-fg-muted [&_[data-part=option][data-state=disabled]_[data-part=item-description]]:text-fg-disabled`,
      richItems(args),
    ),
  play: inTestRunner(richPlay),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: RICH_ARGS,
  render: (args) => html`
    <style>
      ${cssPalette('cpi-rich')} .cpi-rich [data-part='item-label'] {
        font-weight: 500;
      }
      .cpi-rich [data-part='item-description'] {
        order: 1;
        flex-basis: 100%;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-muted);
      }
      .cpi-rich [data-part='option'][data-state='disabled'] [data-part='item-description'] {
        color: var(--demo-fg-disabled);
      }
    </style>
    <div class="cpi-rich">
      <empty-tortilla-command-palette
        label="Command palette"
        placeholder="Type a command or search…"
        .defaultOpen=${true}
      >
        <button slot="trigger" aria-haspopup="dialog">Search commands… <kbd>⌘K</kbd></button>
        ${richItems(args)}
      </empty-tortilla-command-palette>
    </div>
  `,
  play: inTestRunner(richPlay),
};
