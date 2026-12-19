import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Chip',
  component: 'empty-tortilla-chip',
  tags: ['autodocs'],
  args: {
    disabled: false,
    removable: false,
    removeUntabbable: false,
    onEmptyTortillaChipRemove: fn(),
  },
  argTypes: {
    label: { control: 'text' },
    removable: { control: 'boolean' },
    removeUntabbable: { control: 'boolean' },
    disabled: { control: 'boolean' },
    removeAriaLabel: { control: 'text' },
    outerClass: { control: 'text' },
    closeButtonClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Every prop bound through args so any story's Controls panel works. Deliberately has NO
 * child/slot expression: a shared helper must never unconditionally interpolate an
 * (even empty) `${slot}` child position on a component with a real
 * `<slot>{fallback}</slot>`: the phantom lit comment-marker node it leaves
 * behind tricks Stencil's slot-fill detection into hiding its own fallback
 * with nothing real to show in its place.
 */
const renderChip = (args: Record<string, any>) => html`
  <empty-tortilla-chip
    .label=${args.label}
    ?removable=${Boolean(args.removable)}
    ?remove-untabbable=${Boolean(args.removeUntabbable)}
    ?disabled=${Boolean(args.disabled)}
    .removeAriaLabel=${args.removeAriaLabel}
    .outerClass=${args.outerClass}
    .closeButtonClass=${args.closeButtonClass}
    @emptyTortillaChipRemove="${args.onEmptyTortillaChipRemove}"
  ></empty-tortilla-chip>
`;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: with no styles a chip is its label as plain text.
 */
export const Default: Story = {
  args: { label: 'Design' },
  render: renderChip,
  play: inTestRunner(async ({ canvasElement }) => {
    // label is rendered via the fallback-content path, so assert via
    // [data-empty-tortilla-component-name="chip"] rather than getByText(...).tagName, which
    // would resolve to Stencil's <slot-fb>.
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="chip"]')!;
    expect(root.textContent).toContain('Design');
    expect(canvasElement.querySelector('[data-part="close-button"]')).toBeNull();
  }),
};

// ── Removable ──────────────────────────────────────────────────────────────

/**
 * The chip only asks to be removed: its × emits `emptyTortillaChipRemove` (see the Actions
 * panel) and your app takes it out. Here the story does that, so pressing × hides the chip;
 * Restore brings it back.
 */
export const Removable: Story = {
  args: { label: 'Design', removable: true },
  render: (args) => html`
    <div
      @emptyTortillaChipRemove=${(e: Event) => {
        const chip = (e.target as HTMLElement).closest('empty-tortilla-chip');
        const restore = (e.currentTarget as HTMLElement).querySelector('button[data-restore]');
        if (chip) chip.hidden = true;
        if (restore) (restore as HTMLElement).hidden = false;
      }}
    >
      ${renderChip(args)}
      <button
        type="button"
        data-restore
        hidden
        @click=${(e: Event) => {
          const btn = e.currentTarget as HTMLElement;
          btn.parentElement!.querySelector('empty-tortilla-chip')!.hidden = false;
          btn.hidden = true;
        }}
      >
        Restore
      </button>
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const closeButton = canvasElement.querySelector<HTMLElement>('[data-part="close-button"]')!;
    expect(closeButton).toHaveAttribute('aria-label', 'Remove Design');
    await userEvent.click(closeButton);
    await waitFor(() => expect(args.onEmptyTortillaChipRemove).toHaveBeenCalled());
    expect(canvasElement.querySelector('empty-tortilla-chip')).toHaveAttribute('hidden');
    await userEvent.click(canvas.getByRole('button', { name: 'Restore' }));
    expect(canvasElement.querySelector('empty-tortilla-chip')).not.toHaveAttribute('hidden');
  }),
};

// ── Disabled ───────────────────────────────────────────────────────────────

export const Disabled: Story = {
  args: { label: 'Design', removable: true, disabled: true },
  render: renderChip,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="chip"]')!;
    expect(root).toHaveAttribute('data-state', 'disabled');
    expect(canvasElement.querySelector('[data-part="close-button"]')).toHaveAttribute('disabled');
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────
// Gallery story: a small row of chips for comparison. The first is bound to
// args so Controls has a real effect; the rest stay fixed as visual context.

/**
 * The first chip's × emits `emptyTortillaChipRemove` (see the Actions panel) and leaves the
 * chip in place: removing it is your app's job, as the Removable story shows.
 */
export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Design',
    removable: true,
    outerClass:
      'inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-sm font-medium text-accent-fg data-[state=disabled]:bg-muted data-[state=disabled]:text-fg-disabled',
    // The glyph stays 16 px; the ::after grows the button's hit area to 24 px (WCAG 2.5.8).
    closeButtonClass:
      'relative inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-[10px] leading-none after:absolute after:-inset-1 enabled:hover:bg-accent enabled:hover:text-on-accent motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed',
  },
  render: (args) => html`
    <div class="flex flex-wrap items-center gap-2">
      ${renderChip(args)}
      <empty-tortilla-chip
        label="Marketing"
        outer-class="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-sm font-medium text-fg"
      ></empty-tortilla-chip>
      <empty-tortilla-chip
        label="Archived"
        disabled
        outer-class="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-sm font-medium text-fg-disabled"
      ></empty-tortilla-chip>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Marketing')).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────
// Gallery story: same first-instance-bound pattern as TailwindStyled above.

/**
 * The first chip's × emits `emptyTortillaChipRemove` (see the Actions panel) and leaves the
 * chip in place: removing it is your app's job, as the Removable story shows.
 */
export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { label: 'Design', removable: true },
  render: (args) => html`
    <style>
      .css-chip-demo {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .css-chip-demo [data-empty-tortilla-component-name='chip'] {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border-radius: 9999px;
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
      }
      .css-chip-demo .neutral [data-empty-tortilla-component-name='chip'] {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .css-chip-demo [data-empty-tortilla-component-name='chip'][data-state='disabled'] {
        background: var(--demo-muted);
        color: var(--demo-fg-disabled);
      }
      .css-chip-demo [data-part='close-button'] {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 16px;
        margin: 0;
        padding: 0;
        border: none;
        border-radius: 9999px;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 10px;
        line-height: 1;
        cursor: pointer;
      }
      /* The glyph stays 16 px; this grows the button's hit area to 24 px (WCAG 2.5.8). */
      .css-chip-demo [data-part='close-button']::after {
        content: '';
        position: absolute;
        inset: -4px;
      }
      .css-chip-demo [data-part='close-button']:enabled:hover {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .css-chip-demo [data-part='close-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-chip-demo [data-part='close-button']:disabled {
        cursor: not-allowed;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-chip-demo [data-part='close-button'] {
          transition:
            background-color 0.15s,
            color 0.15s;
        }
      }
    </style>
    <div class="css-chip-demo">
      ${renderChip(args)}
      <empty-tortilla-chip class="neutral" label="Marketing"></empty-tortilla-chip>
      <empty-tortilla-chip label="Archived" disabled></empty-tortilla-chip>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Marketing')).toBeInTheDocument();
  }),
};

// ── Filter chip as a dropdown-menu trigger ───────────────────────────────────────────────
// The chip sits inside the dropdown-menu's `trigger` slot on a plain button, so the menu
// keeps its keyboard model (Enter/Space/arrows); the picked value is written back into the
// chip's label by the story. The button is the pill, so the chevron sits inside it, after
// the label.

const STATUSES = [
  ['any', 'Any status'],
  ['open', 'Open'],
  ['closed', 'Closed'],
  ['draft', 'Draft'],
] as const;

const chipMenu = (args: Record<string, any>, classes: Record<string, string>) => html`
  <empty-tortilla-dropdown-menu
    label="Status"
    menu-label="Status filter"
    .panelClass=${classes.panel ?? ''}
    .menuClass=${classes.menu ?? ''}
    .itemClass=${classes.item ?? ''}
    @emptyTortillaDropdownMenuSelect=${(e: CustomEvent<{ value: string }>) => {
      const chip = (e.currentTarget as HTMLElement).querySelector('empty-tortilla-chip') as
        | (HTMLElement & { label?: string })
        | null;
      const picked = STATUSES.find(([v]) => v === e.detail.value);
      if (chip && picked) chip.label = `Status: ${picked[1]}`;
    }}
  >
    <button slot="trigger" type="button" class=${classes.triggerButton ?? ''} aria-haspopup="menu">
      <empty-tortilla-chip
        .label=${args.label ?? 'Status: Any status'}
        ?removable=${Boolean(args.removable)}
        ?remove-untabbable=${Boolean(args.removeUntabbable)}
        ?disabled=${Boolean(args.disabled)}
        .removeAriaLabel=${args.removeAriaLabel}
        .outerClass=${args.outerClass}
        .closeButtonClass=${args.closeButtonClass}
        @emptyTortillaChipRemove="${args.onEmptyTortillaChipRemove}"
      ></empty-tortilla-chip>
      <empty-tortilla-icon
        class=${classes.caret ?? ''}
        icon="lucide:chevron-down"
        size="16px"
      ></empty-tortilla-icon>
    </button>
    ${STATUSES.map(
      ([v, label]) =>
        html`<empty-tortilla-menu-item value=${v}>${label}</empty-tortilla-menu-item>`,
    )}
  </empty-tortilla-dropdown-menu>
`;

const chipMenuPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvasElement.querySelector<HTMLElement>('[slot="trigger"]')!);
  await userEvent.click(await canvas.findByText('Closed'));
  await waitFor(() => expect(canvas.getByText('Status: Closed')).toBeInTheDocument());
};

export const TailwindFilterChip: Story = {
  name: 'Tailwind — Filter chip menu',
  parameters: { tailwind: true },
  args: {
    label: 'Status: Any status',
    outerClass: 'inline-flex items-center gap-1.5 text-sm font-medium',
  },
  render: (args) =>
    chipMenu(args, {
      triggerButton:
        'inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border-0 bg-accent-soft ps-3 pe-2 text-accent-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      caret: 'flex',
      panel: 'z-50',
      menu: 'mt-1 min-w-40 rounded-lg border border-line bg-surface p-1 shadow-md',
      // The ring is inset so it stays inside the panel's padding.
      item: 'flex cursor-pointer items-center rounded-md px-3 py-2 text-sm text-fg hover:bg-muted focus:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
    }),
  play: inTestRunner(chipMenuPlay),
};

export const CSSFilterChip: Story = {
  name: 'CSS — Filter chip menu',
  parameters: { tailwind: false },
  args: { label: 'Status: Any status' },
  render: (args) => html`
    <style>
      /* The button is the pill: the chip's label and the chevron sit inside it. */
      .css-chip-menu [slot='trigger'] {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        box-sizing: border-box;
        height: 32px;
        margin: 0;
        padding-block: 0;
        padding-inline: 12px 8px;
        border: 0;
        border-radius: 9999px;
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font: inherit;
        cursor: pointer;
      }
      .css-chip-menu [slot='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-chip-menu [data-empty-tortilla-component-name='chip'] {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
      }
      .css-chip-menu .caret {
        display: flex;
      }
      .css-chip-menu [data-part='panel'] {
        z-index: 50;
      }
      .css-chip-menu [data-empty-tortilla-component-name='menu'] {
        box-sizing: border-box;
        min-inline-size: 10rem;
        margin-top: 4px;
        padding: 4px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .css-chip-menu [data-empty-tortilla-component-name='menu-item'] {
        display: flex;
        align-items: center;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg);
        font-size: 14px;
        line-height: 20px;
        cursor: pointer;
      }
      .css-chip-menu [data-empty-tortilla-component-name='menu-item']:hover,
      .css-chip-menu [data-empty-tortilla-component-name='menu-item']:focus {
        background: var(--demo-muted);
      }
      /* The ring is inset so it stays inside the panel's padding. */
      .css-chip-menu [data-empty-tortilla-component-name='menu-item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
    </style>
    <div class="css-chip-menu">${chipMenu(args, { caret: 'caret' })}</div>
  `,
  play: inTestRunner(chipMenuPlay),
};
