import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner, themeColor } from '../../../story-utils';

const meta: Meta = {
  title: 'Interactive/Split Button',
  component: 'empty-tortilla-split-button',
  tags: ['autodocs'],
  args: {
    disabled: false,
    label: 'Save',
    menuLabel: 'More save options',
    placement: 'bottom-end',
    type: 'button',
    onEmptyTortillaSplitButtonClick: fn(),
    onEmptyTortillaSplitButtonSelect: fn(),
  },
  argTypes: {
    label: { control: 'text' },
    menuLabel: { control: 'text' },
    groupLabel: { control: 'text' },
    menuAriaLabel: { control: 'text' },
    disabled: { control: 'boolean' },
    strategy: { control: 'inline-radio', options: ['absolute', 'fixed'] },
    zIndex: { control: 'number' },
    placement: {
      control: 'select',
      options: ['bottom-start', 'bottom-end', 'top-start', 'top-end'],
    },
    type: { control: 'inline-radio', options: ['button', 'submit', 'reset'] },
    outerClass: { control: 'text' },
    buttonClass: { control: 'text' },
    triggerClass: { control: 'text' },
    panelClass: { control: 'text' },
    menuClass: { control: 'text' },
    itemClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

const ITEMS = html`
  <empty-tortilla-menu-item value="as">Save as…</empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="copy">Save a copy</empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="close">Save and close</empty-tortilla-menu-item>
`;

/** Every prop bound through args so any story's Controls panel works. */
const render = (args: Record<string, any>, items: unknown = ITEMS) => html`
  <empty-tortilla-split-button
    .label=${args.label ?? 'Save'}
    .menuLabel=${args.menuLabel ?? 'More save options'}
    .groupLabel=${args.groupLabel}
    .menuAriaLabel=${args.menuAriaLabel}
    ?disabled=${Boolean(args.disabled)}
    .placement=${args.placement ?? 'bottom-end'}
    .strategy=${args.strategy}
    .zIndex=${args.zIndex}
    .type=${args.type ?? 'button'}
    .outerClass=${args.outerClass}
    .buttonClass=${args.buttonClass}
    .triggerClass=${args.triggerClass}
    .panelClass=${args.panelClass}
    .menuClass=${args.menuClass}
    .itemClass=${args.itemClass}
    @emptyTortillaSplitButtonClick=${args.onEmptyTortillaSplitButtonClick}
    @emptyTortillaSplitButtonSelect=${args.onEmptyTortillaSplitButtonSelect}
  >
    ${items}
  </empty-tortilla-split-button>
`;

// ── Unstyled ───────────────────────────────────────────────────────────────
// Two bare `<button>`s and a menu, exactly as the browser draws them. The two
// halves only *look* like one control once you style them — the behaviour and
// the accessibility tree are already correct here.

/**
 * Bare by design: two native buttons and the menu the second opens, as the browser draws them.
 * They read as one control only once styled.
 */
export const Default: Story = {
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
    expect(args.onEmptyTortillaSplitButtonClick).toHaveBeenCalledTimes(1);
  }),
};

/**
 * The primary and the caret are two separate tab stops, which is what Radix, Ant and Base UI
 * do. A single stop with an arrow to reach the caret would read as a roving-focus widget and
 * set the expectation that arrows move between actions — but there are only two, and one opens
 * a menu that then owns the arrows itself.
 */
export const TwoTabStops: Story = {
  name: 'Two tab stops',
  render: (args) => html`
    <div>
      <button id="sb-before">before</button>
      ${render(args)}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvasElement.querySelector<HTMLElement>('#sb-before')!.focus();
    await userEvent.tab();
    expect(canvas.getByRole('button', { name: 'Save' })).toHaveFocus();
    await userEvent.tab();
    // Distinct names: labelled the same the caret announces as a second "Save"; labelled by
    // its glyph alone it announces as just "button".
    expect(canvas.getByRole('button', { name: 'More save options' })).toHaveFocus();
  }),
};

/**
 * Click the caret ("More save options") and pick an item: the menu closes and the line under
 * the button shows the chosen `value`, read from `emptyTortillaSplitButtonSelect`.
 */
export const MenuSelection: Story = {
  name: 'Choosing from the menu',
  render: (args) => {
    const onSelect = (e: CustomEvent<{ value: string }>) => {
      const out = (e.currentTarget as HTMLElement).querySelector('[data-chosen]');
      if (out) out.textContent = e.detail.value;
    };
    return html`
      <div @emptyTortillaSplitButtonSelect=${onSelect}>
        ${render(args)}
        <p>Chosen: <output data-chosen>nothing yet</output></p>
      </div>
    `;
  },
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'More save options' }));
    await waitFor(() => expect(canvas.getAllByRole('menuitem').length).toBe(3));
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Save a copy' }));
    await waitFor(() =>
      expect(args.onEmptyTortillaSplitButtonSelect).toHaveBeenCalledWith(
        expect.objectContaining({ detail: expect.objectContaining({ value: 'copy' }) }),
      ),
    );
    expect(canvasElement.querySelector('[data-chosen]')).toHaveTextContent('copy');
  }),
};

/**
 * Tab past "Save" to the caret and press ArrowDown: the menu opens with focus on its first
 * item. ArrowUp opens it on the last item; Enter or Space opens it too.
 */
export const KeyboardMenu: Story = {
  name: 'ArrowDown opens the menu',
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole('button', { name: 'More save options' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(canvas.getAllByRole('menuitem')[0]).toHaveFocus());
  }),
};

export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const buttons = canvasElement.querySelectorAll('button');
    // Both halves, not just the primary — a menu of variants on a disabled action is a trap.
    expect(Array.from(buttons).every((b) => (b as HTMLButtonElement).disabled)).toBe(true);
  }),
};

// ── Styled: solid primary (Tailwind / CSS pair) ────────────────────────────
// The same design twice. Five things make two buttons read as one control:
// square off the inner corners, round the outer ones, use a translucent divider
// on the caret's leading edge rather than a second full border, give both
// halves the same hover and focus treatment, and give both the same fixed
// height (36px). Nothing stretches one half to the other (the custom-element
// hosts between them are inline), and a height from content would differ: "▾"
// is not in the body font, and its fallback font has its own line height.

export const TailwindStyled: Story = {
  name: 'Tailwind — Solid',
  parameters: { tailwind: true },
  args: {
    outerClass: 'inline-flex font-sans',
    buttonClass:
      'inline-flex h-9 cursor-pointer items-center rounded-s-md border border-e-0 border-transparent bg-accent px-3 text-sm font-medium text-on-accent motion-safe:transition-colors hover:bg-accent-hover focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    triggerClass:
      'flex h-9 cursor-pointer items-center rounded-e-md border border-transparent border-s-on-accent/30 bg-accent px-2.5 text-sm text-on-accent motion-safe:transition-colors after:content-["▾"] hover:bg-accent-hover focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    panelClass: 'z-20 min-w-48 rounded-lg border border-line bg-surface p-1 shadow-md',
    itemClass:
      'block cursor-pointer rounded-md px-3 py-2 text-sm text-fg hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
  },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Save' }).className).toContain('rounded-s-md');
    await userEvent.click(canvas.getByRole('button', { name: 'More save options' }));
    await waitFor(() => expect(canvas.getAllByRole('menuitem').length).toBe(3));
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Solid',
  // No Tailwind at all: these rules are the whole design, ready to paste into
  // your own stylesheet.
  parameters: { tailwind: false },
  args: { outerClass: 'sb-solid' },
  render: (args) => html`
    <style>
      .sb-solid {
        display: inline-flex;
      }
      .sb-solid button {
        margin: 0;
        border: 1px solid transparent;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        block-size: 36px;
        padding: 0 12px;
        cursor: pointer;
      }
      @media (prefers-reduced-motion: no-preference) {
        .sb-solid button {
          transition: background-color 120ms ease;
        }
      }
      /* Square the joined edges, round the outer ones: one control, not two. */
      .sb-solid [data-part='action'] button {
        border-inline-end: 0;
        border-start-start-radius: var(--demo-radius);
        border-end-start-radius: var(--demo-radius);
      }
      .sb-solid [data-part='trigger-button'] {
        display: flex;
        align-items: center;
        border-start-end-radius: var(--demo-radius);
        border-end-end-radius: var(--demo-radius);
        /* A translucent divider, not a second opaque border — the seam should read
           as a fold in one surface: --demo-on-accent at 30% (the Tailwind twin's
           border-s-on-accent/30). */
        border-inline-start-color: color-mix(in srgb, var(--demo-on-accent) 30%, transparent);
        padding-inline: 10px;
      }
      .sb-solid [data-part='trigger-button']::after {
        content: '▾';
      }
      .sb-solid button:hover:not(:disabled) {
        background: var(--demo-accent-hover);
      }
      .sb-solid button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
        /* Lift the focused half so its ring is not clipped by its neighbour. */
        position: relative;
        z-index: 1;
      }
      .sb-solid button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .sb-solid [data-part='panel'] {
        z-index: 20;
        box-sizing: border-box;
        min-inline-size: 12rem;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .sb-solid [role='menuitem'] {
        display: block;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .sb-solid [role='menuitem']:hover,
      .sb-solid [role='menuitem']:focus {
        background: var(--demo-muted);
      }
      .sb-solid [role='menuitem']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
    </style>
    ${render(args)}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const primary = canvas.getByRole('button', { name: 'Save' });
    expect(getComputedStyle(primary).backgroundColor).toBe(themeColor('--demo-accent'));
    await userEvent.click(canvas.getByRole('button', { name: 'More save options' }));
    await waitFor(() => expect(canvas.getAllByRole('menuitem').length).toBe(3));
  }),
};

// ── Styled: quiet outline (Tailwind / CSS pair) ────────────────────────────
// A secondary treatment for toolbars, where a solid fill would outrank the
// content. Same parts, same seam trick — here the divider is a real border,
// because on a light surface a translucent one disappears.

export const TailwindOutline: Story = {
  name: 'Tailwind — Outline',
  parameters: { tailwind: true },
  args: {
    label: 'Export',
    menuLabel: 'More export options',
    outerClass: 'inline-flex font-sans',
    buttonClass:
      'inline-flex h-9 cursor-pointer items-center rounded-s-md border border-e-0 border-line-strong bg-surface px-3 text-sm font-medium text-fg motion-safe:transition-colors hover:bg-muted focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    triggerClass:
      'flex h-9 cursor-pointer items-center rounded-e-md border border-line-strong bg-surface px-2 text-sm text-fg-muted motion-safe:transition-colors after:content-["▾"] hover:bg-muted focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    panelClass: 'z-20 min-w-44 rounded-lg border border-line bg-surface p-1 shadow-md',
    itemClass:
      'block cursor-pointer rounded-md px-3 py-2 text-sm text-fg hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
  },
  render: (args) =>
    render(
      args,
      html`
        <empty-tortilla-menu-item value="csv">Export as CSV</empty-tortilla-menu-item>
        <empty-tortilla-menu-item value="json">Export as JSON</empty-tortilla-menu-item>
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'More export options' }));
    await waitFor(() => expect(canvas.getAllByRole('menuitem').length).toBe(2));
  }),
};

export const CSSOutline: Story = {
  name: 'CSS — Outline',
  parameters: { tailwind: false },
  args: { label: 'Export', menuLabel: 'More export options', outerClass: 'sb-outline' },
  render: (args) => html`
    <style>
      .sb-outline {
        display: inline-flex;
      }
      .sb-outline button {
        margin: 0;
        border: 1px solid var(--demo-line-strong);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        block-size: 36px;
        padding: 0 12px;
        cursor: pointer;
      }
      @media (prefers-reduced-motion: no-preference) {
        .sb-outline button {
          transition: background-color 120ms ease;
        }
      }
      .sb-outline [data-part='action'] button {
        border-inline-end: 0;
        border-start-start-radius: var(--demo-radius);
        border-end-start-radius: var(--demo-radius);
      }
      .sb-outline [data-part='trigger-button'] {
        display: flex;
        align-items: center;
        border-start-end-radius: var(--demo-radius);
        border-end-end-radius: var(--demo-radius);
        padding-inline: 8px;
        color: var(--demo-fg-muted);
        font-weight: 400;
      }
      .sb-outline [data-part='trigger-button']::after {
        content: '▾';
      }
      .sb-outline button:hover:not(:disabled) {
        background: var(--demo-muted);
      }
      .sb-outline button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
        position: relative;
        z-index: 1;
      }
      .sb-outline button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .sb-outline [data-part='panel'] {
        z-index: 20;
        box-sizing: border-box;
        min-inline-size: 11rem;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .sb-outline [role='menuitem'] {
        display: block;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .sb-outline [role='menuitem']:hover,
      .sb-outline [role='menuitem']:focus {
        background: var(--demo-muted);
      }
      .sb-outline [role='menuitem']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
    </style>
    ${render(
      args,
      html`
        <empty-tortilla-menu-item value="csv">Export as CSV</empty-tortilla-menu-item>
        <empty-tortilla-menu-item value="json">Export as JSON</empty-tortilla-menu-item>
      `,
    )}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'More export options' }));
    await waitFor(() => expect(canvas.getAllByRole('menuitem').length).toBe(2));
  }),
};

// ── Styled: custom trigger (Tailwind / CSS pair) ───────────────────────────
// The `trigger` slot replaces the built-in caret button with one of your own — here an icon
// button with a chevron that turns while the menu is open. The slotted trigger is yours, so
// it carries its own name (`aria-label`; `menuLabel` names only the built-in one), its own
// `aria-haspopup` and its own `disabled`; the component still opens the menu from it and
// writes `aria-expanded` / `aria-controls` onto it, and the chevron keys off the former.
// Same seam as the solid pair; the trigger's padding makes it as tall as the primary.

const MERGE_ITEMS = html`
  <empty-tortilla-menu-item value="squash">Squash and merge</empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="rebase">Rebase and merge</empty-tortilla-menu-item>
`;

const chevronIcon = html`<svg
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <path d="m6 9 6 6 6-6"></path>
</svg>`;

/** The trigger slot filled; every prop still bound through the shared render. */
const renderCustomTrigger = (args: Record<string, any>, trigger = '') =>
  render(
    args,
    html`
      <button
        slot="trigger"
        type="button"
        class=${trigger}
        aria-label="More merge options"
        aria-haspopup="menu"
        ?disabled=${Boolean(args.disabled)}
      >
        ${chevronIcon}
      </button>
      ${MERGE_ITEMS}
    `,
  );

const customTriggerPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const trigger = canvas.getByRole('button', { name: 'More merge options' });
  await userEvent.click(trigger);
  await waitFor(() => expect(canvas.getAllByRole('menuitem').length).toBe(2));
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
};

export const TailwindCustomTrigger: Story = {
  name: 'Tailwind — Custom trigger',
  parameters: { tailwind: true },
  args: {
    label: 'Merge',
    menuAriaLabel: 'Merge options',
    outerClass: 'inline-flex font-sans',
    buttonClass:
      'inline-flex h-9 cursor-pointer items-center rounded-s-md border border-e-0 border-transparent bg-accent px-3 text-sm font-medium text-on-accent motion-safe:transition-colors hover:bg-accent-hover focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    panelClass: 'z-20 min-w-48 rounded-lg border border-line bg-surface p-1 shadow-md',
    itemClass:
      'block cursor-pointer rounded-md px-3 py-2 text-sm text-fg hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
  },
  render: (args) =>
    renderCustomTrigger(
      args,
      'flex h-9 cursor-pointer items-center rounded-e-md border border-transparent border-s-on-accent/30 bg-accent px-2 text-on-accent motion-safe:transition-colors hover:bg-accent-hover focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:h-4 [&_svg]:w-4 motion-safe:[&_svg]:transition-transform aria-expanded:[&_svg]:rotate-180',
    ),
  play: inTestRunner(customTriggerPlay),
};

export const CSSCustomTrigger: Story = {
  name: 'CSS — Custom trigger',
  parameters: { tailwind: false },
  args: { label: 'Merge', menuAriaLabel: 'Merge options', outerClass: 'sb-custom' },
  render: (args) => html`
    <style>
      .sb-custom {
        display: inline-flex;
      }
      .sb-custom button {
        margin: 0;
        border: 1px solid transparent;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        block-size: 36px;
        padding: 0 12px;
        cursor: pointer;
      }
      @media (prefers-reduced-motion: no-preference) {
        .sb-custom button {
          transition: background-color 120ms ease;
        }
        .sb-custom [slot='trigger'] svg {
          transition: transform 150ms ease;
        }
      }
      .sb-custom [data-part='action'] button {
        border-inline-end: 0;
        border-start-start-radius: var(--demo-radius);
        border-end-start-radius: var(--demo-radius);
      }
      .sb-custom svg {
        display: block;
        width: 16px;
        height: 16px;
      }
      /* The slotted trigger: the seam of the solid pair, a chevron in place of the glyph. */
      .sb-custom [slot='trigger'] {
        display: flex;
        align-items: center;
        padding: 0 8px;
        border-start-end-radius: var(--demo-radius);
        border-end-end-radius: var(--demo-radius);
        /* --demo-on-accent at 30% (the Tailwind twin's border-s-on-accent/30). */
        border-inline-start-color: color-mix(in srgb, var(--demo-on-accent) 30%, transparent);
      }
      .sb-custom [slot='trigger'][aria-expanded='true'] svg {
        transform: rotate(180deg);
      }
      .sb-custom button:hover:not(:disabled) {
        background: var(--demo-accent-hover);
      }
      .sb-custom button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
        position: relative;
        z-index: 1;
      }
      .sb-custom button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .sb-custom [data-part='panel'] {
        z-index: 20;
        box-sizing: border-box;
        min-inline-size: 12rem;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .sb-custom [role='menuitem'] {
        display: block;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .sb-custom [role='menuitem']:hover,
      .sb-custom [role='menuitem']:focus {
        background: var(--demo-muted);
      }
      .sb-custom [role='menuitem']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
    </style>
    ${renderCustomTrigger(args)}
  `,
  play: inTestRunner(customTriggerPlay),
};
