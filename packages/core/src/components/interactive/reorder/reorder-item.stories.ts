import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The item on its own panel: the first of three items is bound to args, the other two are
// fixed context. `dragState` and `groupDisabled` are written by the parent list during a drag
// and when it is disabled, so the panel lists them without a control.
const meta: Meta = {
  title: 'Interactive/ReorderItem',
  component: 'empty-tortilla-reorder-item',
  tags: ['autodocs'],
  args: {
    value: 'intro',
    label: 'Intro',
  },
  argTypes: {
    value: { control: 'text' },
    label: { control: 'text' },
    disabled: { control: 'boolean' },
    handleLabel: { control: 'text' },
    outerClass: { control: 'text' },
    handleClass: { control: 'text' },
    contentClass: { control: 'text' },
    moveBtnClass: { control: 'text' },
    moveButtons: {
      control: false,
      description: 'Set by the parent list from its own `moveButtons`, not by Controls.',
    },
    handleHint: {
      control: false,
      description: 'Set by the parent list from its own `handleHint`, not by Controls.',
    },
    dragState: {
      control: false,
      description: 'Set by the parent list during a drag, not by Controls.',
    },
    groupDisabled: {
      control: false,
      description: 'Set by the parent list from its own `disabled`, not by Controls.',
    },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Bare by design: three list items, each with its handle button, in the browser's own look. The
 * first item is bound to the controls.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-reorder aria-label="Track order">
      <empty-tortilla-reorder-item
        .value=${args.value}
        .label=${args.label}
        .disabled=${args.disabled}
        .handleLabel=${args.handleLabel}
        .outerClass=${args.outerClass}
        .handleClass=${args.handleClass}
        .moveBtnClass=${args.moveBtnClass}
        .contentClass=${args.contentClass}
      ></empty-tortilla-reorder-item>
      <empty-tortilla-reorder-item value="verse" label="Verse"></empty-tortilla-reorder-item>
      <empty-tortilla-reorder-item value="chorus" label="Chorus"></empty-tortilla-reorder-item>
    </empty-tortilla-reorder>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('list', { name: 'Track order' })).toBeInTheDocument();
    expect(canvas.getByRole('button', { name: `Reorder ${args.label}` })).toBeInTheDocument();
  }),
};

// ── Styled: Tailwind / CSS pair ────────────────────────────────────────────
// The item's own parts, styled inside its list with the look of the Reorder pair: a card per
// item, a grip that reads as draggable, the two drag states the list writes onto the item (the
// one being moved fades, the one it would land on gets a top edge), and a disabled item whose
// handle is dimmed. The class props follow Controls on every item; the first item's value and
// label are the args. The grip is the handle's slot fallback, which Stencil wraps in a
// `<slot-fb>` — so size it as a descendant (`[&_svg]`, `[data-part='handle'] svg`).

const CONTEXT = [
  ['verse', 'Verse', false],
  ['chorus', 'Chorus', false],
  ['outro', 'Outro (locked)', true],
] as const;

/** The list with the bound item first and the context items after it, all on the same classes. */
const renderItems = (args: Record<string, any>, listClass = '', outerClass = '') => html`
  <empty-tortilla-reorder
    aria-label="Track order"
    .listClass=${listClass}
    .outerClass=${outerClass}
  >
    <empty-tortilla-reorder-item
      .value=${args.value}
      .label=${args.label}
      .disabled=${args.disabled}
      .handleLabel=${args.handleLabel}
      .outerClass=${args.outerClass}
      .handleClass=${args.handleClass}
      .moveBtnClass=${args.moveBtnClass}
      .contentClass=${args.contentClass}
    ></empty-tortilla-reorder-item>
    ${CONTEXT.map(
      ([value, label, disabled]) => html`
        <empty-tortilla-reorder-item
          value=${value}
          label=${label}
          ?disabled=${disabled}
          .outerClass=${args.outerClass}
          .handleClass=${args.handleClass}
          .moveBtnClass=${args.moveBtnClass}
          .contentClass=${args.contentClass}
        ></empty-tortilla-reorder-item>
      `,
    )}
  </empty-tortilla-reorder>
`;

const order = (root: HTMLElement) =>
  Array.from(root.querySelectorAll('empty-tortilla-reorder-item')).map(
    (el) => (el as HTMLElement & { value: string }).value,
  );

const styledPlay = async ({ canvasElement, args }: { canvasElement: HTMLElement; args: any }) => {
  const canvas = within(canvasElement);
  const handle = canvas.getByRole('button', { name: `Reorder ${args.label}` });
  expect(getComputedStyle(handle).cursor).toBe('grab');
  expect(canvas.getByRole('button', { name: 'Reorder Outro (locked)' })).toBeDisabled();
  handle.focus();
  await userEvent.keyboard('{ArrowDown}');
  await waitFor(() => expect(order(canvasElement)).toEqual(['verse', 'intro', 'chorus', 'outro']));
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    outerClass:
      'flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2 shadow-sm data-[state=dragging]:opacity-50 data-[state=drag-over]:border-t-accent data-[state=drag-over]:shadow-[inset_0_1px_0_0_var(--color-accent)] data-[state=disabled]:bg-subtle data-[state=disabled]:shadow-none',
    handleClass:
      'flex h-7 w-7 cursor-grab items-center justify-center rounded-sm text-fg-subtle hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent [&_svg]:h-4 [&_svg]:w-4',
    contentClass: 'text-sm text-fg [[data-state=disabled]_&]:text-fg-muted',
  },
  render: (args) => renderItems(args, 'flex flex-col gap-2', 'block w-72 max-w-full font-sans'),
  play: inTestRunner(styledPlay),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { outerClass: 'roi-item', handleClass: 'roi-handle', contentClass: 'roi-content' },
  render: (args) => html`
    <style>
      .roi-css {
        display: block;
        inline-size: 288px;
        max-inline-size: 100%;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .roi-css [data-part='list'] {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .roi-css .roi-item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      /* The two states the list writes onto the item while a pointer drag is in progress. */
      .roi-css .roi-item[data-state='dragging'] {
        opacity: 0.5;
      }
      /* A 2px accent edge from the border's colour and a 1px inset shadow: the border keeps its
         width, so nothing in the row moves. */
      .roi-css .roi-item[data-state='drag-over'] {
        border-top-color: var(--demo-accent);
        box-shadow: inset 0 1px 0 0 var(--demo-accent);
      }
      .roi-css .roi-item[data-state='disabled'] {
        background: var(--demo-subtle);
        box-shadow: none;
      }
      .roi-css .roi-handle {
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        inline-size: 28px;
        block-size: 28px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius-sm);
        background: transparent;
        color: var(--demo-fg-subtle);
        font: inherit;
        cursor: grab;
      }
      .roi-css .roi-handle svg {
        /* Block, as Tailwind's preflight makes it: an inline svg sits on the text baseline. */
        display: block;
        inline-size: 16px;
        block-size: 16px;
      }
      .roi-css .roi-handle:hover:not(:disabled) {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .roi-css .roi-handle:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .roi-css .roi-handle:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }
      .roi-css .roi-content {
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .roi-css [data-state='disabled'] .roi-content {
        color: var(--demo-fg-muted);
      }
    </style>
    ${renderItems(args, '', 'roi-css')}
  `,
  play: inTestRunner(styledPlay),
};

// ── Rich content with a trailing handle ────────────────────────────────────
// The other layout an item supports: real content in the default slot (a name and a meta
// line) and a custom glyph in the `handle` slot, moved to the end of the row the way phone
// settings lists put it. The handle stays the same `<button>` — only its place and glyph change,
// so the keyboard and pointer model is untouched. The order is visual (flex `order`): the
// handle still comes first in the Tab sequence of its row.

const SECTIONS: Record<string, [string, string]> = {
  intro: ['Intro', '8 bars · 0:16'],
  verse: ['Verse', '16 bars · 0:32'],
  chorus: ['Chorus', '8 bars · 0:16'],
  bridge: ['Bridge', '4 bars · 0:08'],
};

type RichClasses = { name?: string; meta?: string; glyph?: string };

const richContent = (value: string, label: string, c: RichClasses) => html`
  <span class=${c.name ?? ''}>${label}</span>
  <span class=${c.meta ?? ''}>${SECTIONS[value]?.[1] ?? ''}</span>
  <empty-tortilla-icon
    slot="handle"
    class=${c.glyph ?? ''}
    icon="lucide:menu"
    size="20px"
  ></empty-tortilla-icon>
`;

const renderRich = (
  args: Record<string, any>,
  c: RichClasses,
  listClass = '',
  outerClass = '',
) => html`
  <empty-tortilla-reorder
    aria-label="Song sections"
    .listClass=${listClass}
    .outerClass=${outerClass}
  >
    <empty-tortilla-reorder-item
      .value=${args.value}
      .label=${args.label}
      .disabled=${args.disabled}
      .handleLabel=${args.handleLabel}
      .outerClass=${args.outerClass}
      .handleClass=${args.handleClass}
      .moveBtnClass=${args.moveBtnClass}
      .contentClass=${args.contentClass}
      >${richContent(args.value, args.label, c)}</empty-tortilla-reorder-item
    >
    ${(['verse', 'chorus', 'bridge'] as const).map(
      (value) => html`
        <empty-tortilla-reorder-item
          value=${value}
          label=${SECTIONS[value][0]}
          .outerClass=${args.outerClass}
          .handleClass=${args.handleClass}
          .moveBtnClass=${args.moveBtnClass}
          .contentClass=${args.contentClass}
          >${richContent(value, SECTIONS[value][0], c)}</empty-tortilla-reorder-item
        >
      `,
    )}
  </empty-tortilla-reorder>
`;

const richPlay = async ({ canvasElement, args }: { canvasElement: HTMLElement; args: any }) => {
  const canvas = within(canvasElement);
  const handle = canvas.getByRole('button', { name: `Reorder ${args.label}` });
  // The custom glyph replaced the built-in grip, inside the same button.
  expect(handle.querySelector('empty-tortilla-icon')).toHaveAttribute('icon', 'lucide:menu');
  expect(handle.querySelector('[data-part="grip"]')).not.toBeVisible();
  // The handle sits at the end of the row.
  const row = handle.closest('[data-empty-tortilla-component-name="reorder-item"]')!;
  const content = row.querySelector('[data-part="content"]')!;
  expect(handle.getBoundingClientRect().left).toBeGreaterThan(content.getBoundingClientRect().left);
  handle.focus();
  await userEvent.keyboard('{End}');
  await waitFor(() => expect(order(canvasElement)).toEqual(['verse', 'chorus', 'bridge', 'intro']));
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="status"]')).toHaveTextContent(
      'Intro moved to position 4 of 4',
    ),
  );
};

export const TailwindRichContent: Story = {
  name: 'Tailwind — Rich content',
  parameters: { tailwind: true },
  args: {
    outerClass:
      'flex items-center gap-3 border-line bg-surface py-2.5 ps-4 pe-2 [empty-tortilla-reorder-item:not(:last-of-type)_&]:border-b data-[state=dragging]:opacity-50 data-[state=drag-over]:shadow-[inset_0_2px_0_0_var(--color-accent)]',
    handleClass:
      'order-last flex h-10 w-10 shrink-0 cursor-grab items-center justify-center rounded-md text-fg-subtle hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    contentClass: 'grid min-w-0 flex-1',
  },
  render: (args) =>
    renderRich(
      args,
      {
        name: 'text-sm font-medium text-fg',
        meta: 'text-xs text-fg-subtle',
        glyph: 'flex',
      },
      'flex flex-col',
      'block w-80 max-w-full overflow-hidden rounded-lg border border-line bg-surface font-sans',
    ),
  play: inTestRunner(richPlay),
};

export const CSSRichContent: Story = {
  name: 'CSS — Rich content',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { outerClass: 'roi-row', handleClass: 'roi-row-handle', contentClass: 'roi-row-content' },
  render: (args) => html`
    <style>
      .roi-rich {
        display: block;
        box-sizing: border-box;
        inline-size: 320px;
        max-inline-size: 100%;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .roi-rich [data-part='list'] {
        display: flex;
        flex-direction: column;
      }
      .roi-rich .roi-row {
        display: flex;
        align-items: center;
        gap: 12px;
        padding-block: 10px;
        padding-inline: 16px 8px;
        border-block-end: 1px solid var(--demo-line);
        background: var(--demo-surface);
      }
      .roi-rich empty-tortilla-reorder-item:last-of-type .roi-row {
        border-block-end: 0;
      }
      .roi-rich .roi-row[data-state='dragging'] {
        opacity: 0.5;
      }
      .roi-rich .roi-row[data-state='drag-over'] {
        box-shadow: inset 0 2px 0 0 var(--demo-accent);
      }
      /* The handle moves to the end of the row; it is still the first stop in it. */
      .roi-rich .roi-row-handle {
        order: 1;
        display: flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        inline-size: 40px;
        block-size: 40px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-subtle);
        font: inherit;
        cursor: grab;
      }
      .roi-rich .roi-row-handle empty-tortilla-icon {
        display: flex;
      }
      .roi-rich .roi-row-handle:hover:not(:disabled) {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .roi-rich .roi-row-handle:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .roi-rich .roi-row-handle:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }
      .roi-rich .roi-row-content {
        display: grid;
        flex: 1;
        min-inline-size: 0;
      }
      .roi-rich .roi-name {
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .roi-rich .roi-meta {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
    </style>
    ${renderRich(args, { name: 'roi-name', meta: 'roi-meta' }, '', 'roi-rich')}
  `,
  play: inTestRunner(richPlay),
};
