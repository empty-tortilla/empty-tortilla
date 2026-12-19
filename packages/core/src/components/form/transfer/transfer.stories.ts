import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner, themeColor } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Transfer',
  component: 'empty-tortilla-transfer',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    disabled: false,
    dragToMove: false,
    itemsMovedLabel: '{count} items moved',
    movedToPaneLabel: '{count} moved to {pane}',
    dragCountLabel: { one: '{count} item', other: '{count} items' },
    countLabel: { one: '{count} item', other: '{count} items' },
    moveAll: false,
    moveAllToSourceLabel: 'Move all to {pane}',
    moveAllToTargetLabel: 'Move all to {pane}',
    moveDownLabel: 'Move down',
    moveUpLabel: 'Move up',
    movedLabel: '{item} moved to position {position} of {total}',
    orderableTarget: false,
    selectAll: false,
    selectAllLabel: 'Select all in {pane}',
    required: false,
    requiredMessage: 'Choose at least one item',
    onEmptyTortillaTransferChange: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    locale: { control: 'text' },
    value: { control: 'object' },
    defaultValue: { control: 'object' },
    sourceLabel: { control: 'text' },
    targetLabel: { control: 'text' },
    moveToTargetLabel: { control: 'text' },
    moveToSourceLabel: { control: 'text' },
    disabled: { control: 'boolean' },
    name: { control: 'text' },
    required: { control: 'boolean' },
    requiredMessage: { control: 'text' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    dragToMove: { control: 'boolean' },
    orderableTarget: { control: 'boolean' },
    moveAll: { control: 'boolean' },
    moveAllToTargetLabel: { control: 'text' },
    moveAllToSourceLabel: { control: 'text' },
    selectAll: { control: 'boolean' },
    selectAllLabel: { control: 'text' },
    moveUpLabel: { control: 'text' },
    moveDownLabel: { control: 'text' },
    movedLabel: { control: 'text' },
    itemsMovedLabel: { control: 'text' },
    movedToPaneLabel: { control: 'text' },
    dragCountLabel: { control: 'object' },
    countLabel: { control: 'object' },
    outerClass: { control: 'text' },
    paneClass: { control: 'text' },
    headerClass: { control: 'text' },
    listboxClass: { control: 'text' },
    optionClass: { control: 'text' },
    controlsClass: { control: 'text' },
    moveButtonClass: { control: 'text' },
    targetControlsClass: { control: 'text' },
    selectAllClass: { control: 'text' },
    dragPreviewClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// The item universe is slotted markup, not a single args-representable set —
// fixed content, like data-table's own columns and data. `.label` is a JS
// property on each option, not slotted content, so this doesn't risk the
// phantom-lit-marker bug (which only applies to a real `<slot>{fallback}</slot>`).
const PEOPLE_ITEMS = html`
  <empty-tortilla-listbox-option value="alice" label="Alice"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="bob" label="Bob"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="carol" label="Carol"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option
    value="dave"
    label="Dave (unavailable)"
    disabled
  ></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="erin" label="Erin"></empty-tortilla-listbox-option>
`;

/** Every top-level prop bound through args so any story's Controls panel works. */
const renderTransfer = (args: Record<string, any>) => html`
  <empty-tortilla-transfer
    .live=${args.live ?? 'polite'}
    .sourceLabel=${args.sourceLabel}
    .targetLabel=${args.targetLabel}
    .moveToTargetLabel=${args.moveToTargetLabel}
    .moveToSourceLabel=${args.moveToSourceLabel}
    ?disabled=${Boolean(args.disabled)}
    .name=${args.name}
    ?required=${Boolean(args.required)}
    .requiredMessage=${args.requiredMessage ?? 'Choose at least one item'}
    .ariaLabel=${args.ariaLabel}
    .ariaLabelledby=${args.ariaLabelledby}
    ?drag-to-move=${Boolean(args.dragToMove)}
    ?orderable-target=${Boolean(args.orderableTarget)}
    ?move-all=${Boolean(args.moveAll)}
    .moveAllToTargetLabel=${args.moveAllToTargetLabel ?? 'Move all to {pane}'}
    .moveAllToSourceLabel=${args.moveAllToSourceLabel ?? 'Move all to {pane}'}
    ?select-all=${Boolean(args.selectAll)}
    .selectAllLabel=${args.selectAllLabel ?? 'Select all in {pane}'}
    .selectAllClass=${args.selectAllClass}
    .moveUpLabel=${args.moveUpLabel ?? 'Move up'}
    .moveDownLabel=${args.moveDownLabel ?? 'Move down'}
    .movedLabel=${args.movedLabel ?? '{item} moved to position {position} of {total}'}
    .itemsMovedLabel=${args.itemsMovedLabel ?? '{count} items moved'}
    .movedToPaneLabel=${args.movedToPaneLabel ?? '{count} moved to {pane}'}
    .dragCountLabel=${args.dragCountLabel ?? { one: '{count} item', other: '{count} items' }}
    .countLabel=${args.countLabel ?? { one: '{count} item', other: '{count} items' }}
    .dragPreviewClass=${args.dragPreviewClass}
    .outerClass=${args.outerClass}
    .locale=${args.locale}
    .paneClass=${args.paneClass}
    .headerClass=${args.headerClass}
    .listboxClass=${args.listboxClass}
    .optionClass=${args.optionClass}
    .controlsClass=${args.controlsClass}
    .moveButtonClass=${args.moveButtonClass}
    .targetControlsClass=${args.targetControlsClass}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    @emptyTortillaTransferChange="${args.onEmptyTortillaTransferChange}"
  >
    ${PEOPLE_ITEMS}
  </empty-tortilla-transfer>
`;

// ── Default ────────────────────────────────────────────────────────────────

export const Default: Story = {
  args: { sourceLabel: 'Available', targetLabel: 'Selected' },
  render: renderTransfer,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="transfer"]')!;
    expect(root).not.toBeNull();
    expect(
      canvasElement.querySelectorAll(
        '[data-part="source-pane"] [data-empty-tortilla-component-name="listbox-option"]',
      ),
    ).toHaveLength(5);
    expect(
      canvasElement.querySelectorAll(
        '[data-part="target-pane"] [data-empty-tortilla-component-name="listbox-option"]',
      ),
    ).toHaveLength(0);
  }),
};

// ── Checking and moving an item ───────────────────────────────────────────

/**
 * Click Bob to check him, then press "Move to Selected" (the arrow between the panes): he moves
 * to the right. The arrow stays focusable but does nothing while no item is checked.
 */
export const MoveOneItem: Story = {
  args: { sourceLabel: 'Available', targetLabel: 'Selected' },
  render: renderTransfer,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const moveToTarget = canvasElement.querySelector<HTMLButtonElement>(
      '[data-part="move-to-target"]',
    )!;
    // Nothing to move: inert but focusable.
    expect(moveToTarget).toHaveAttribute('aria-disabled', 'true');

    const bobOption = canvas.getByRole('option', { name: 'Bob' });
    await userEvent.click(bobOption);
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="move-to-target"]')).not.toHaveAttribute(
        'aria-disabled',
      );
    });

    await userEvent.click(canvasElement.querySelector('[data-part="move-to-target"]')!);
    await waitFor(() => {
      expect(
        canvasElement.querySelectorAll(
          '[data-part="target-pane"] [data-empty-tortilla-component-name="listbox-option"]',
        ),
      ).toHaveLength(1);
    });
  }),
};

// ── Disabled ───────────────────────────────────────────────────────────────

export const Disabled: Story = {
  args: { sourceLabel: 'Available', targetLabel: 'Selected', disabled: true },
  render: renderTransfer,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="transfer"]')!;
    expect(root).toHaveAttribute('data-state', 'disabled');
    expect(canvasElement.querySelector('[data-part="move-to-target"]')).toHaveAttribute('disabled');
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

// One class set and one stylesheet, shared by every styled story below — the orderable
// and drag-to-move variants are the same design with two more buttons, or a drop highlight.
const TW_ARGS = {
  sourceLabel: 'Available',
  targetLabel: 'Selected',
  // `items-stretch` + a min height on the list: an empty target pane collapses to
  // its header, which left the two sides at different heights and the arrow column
  // floating against nothing.
  // Draggable options get a grab cursor; the target option a within-pane drag would land on
  // (`data-drag-over`, orderable + drag-to-move) gets a top edge on its rendered row.
  outerClass:
    'flex flex-wrap items-stretch gap-4 font-sans [&_empty-tortilla-listbox-option[draggable=true]]:cursor-grab [&_empty-tortilla-listbox-option[data-drag-over=true]_[role=option]]:shadow-[inset_0_2px_0_0_var(--demo-accent)]',
  // A dashed outline while a dragged item is over the pane (`data-drag-over`, drag-to-move).
  paneClass:
    'flex w-48 max-w-full flex-col rounded-lg border border-line bg-surface shadow-sm data-[drag-over=true]:outline-dashed data-[drag-over=true]:outline-2 data-[drag-over=true]:-outline-offset-2 data-[drag-over=true]:outline-accent',
  // The same height (40px) whether or not a header carries the reorder buttons.
  headerClass:
    'flex min-h-10 items-center justify-between px-3 py-1.5 border-b border-line text-sm font-medium text-fg',
  // The list is the Tab stop (the options are its active descendants): an inset outline.
  listboxClass:
    'block max-h-48 min-h-40 flex-1 overflow-auto rounded-b-lg py-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
  // A checked item is the accent tint and a check mark (alt text empty: aria-selected says
  // it), so the state is not the tint alone. The option under the keyboard cursor is the
  // muted fill, or — on a checked one — an inset accent ring, which composes with the tint.
  // `data-[state~=active]` (not `data-[state=active]`) matches the `active` token even
  // when `data-state` holds both ("selected active") — see listbox.tsx's own JSDoc.
  optionClass:
    "flex items-center px-3 py-1.5 text-sm text-fg cursor-default before:me-2 before:w-3 before:shrink-0 before:content-[''] aria-selected:bg-accent-soft aria-selected:text-accent-fg aria-selected:before:content-['✓'_/_''] data-[state=active]:bg-muted data-[state~=active]:aria-selected:ring-2 data-[state~=active]:aria-selected:ring-inset data-[state~=active]:aria-selected:ring-accent aria-disabled:cursor-not-allowed aria-disabled:text-fg-disabled",
  controlsClass: 'flex flex-col justify-center gap-2',
  // The secondary button, icon-only: a compact (32px) square. The arrows are text on a 1em
  // line; → and ← draw on the maths axis, 2px under the em box's centre, so 4px of bottom
  // padding lifts them onto the button's centre line (⇉, ⇇, ↑ and ↓ are centred as drawn).
  // A move button with nothing to move stays focusable (`aria-disabled`, not `disabled`), so
  // the faded look and the dead hover hang off both.
  moveButtonClass:
    'flex size-8 cursor-pointer items-center justify-center rounded-md border border-line-strong bg-surface text-sm leading-none text-fg data-[part=move-to-source]:pb-1 data-[part=move-to-target]:pb-1 motion-safe:transition-colors hover:enabled:not-aria-disabled:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
  // The reorder buttons live in the target header (`orderableTarget`); the header is already
  // a flex row, so the group only needs its own gap. Smaller than the arrows, via the group.
  targetControlsClass: 'flex gap-1 [&>button]:size-7',
  // What a drag of several items shows under the pointer (drag-to-move): an accent pill.
  dragPreviewClass:
    'whitespace-nowrap rounded-full bg-accent px-3 py-1 text-sm font-medium text-on-accent shadow-md',
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: TW_ARGS,
  render: renderTransfer,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Alice')).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

/**
 * The same design as `TW_ARGS`, from the demo theme's custom properties. Tailwind is off in
 * the CSS stories, so there is no preflight: every reset the design relies on is written out,
 * under the wrapper class.
 */
const CSS_STYLE = html`
  <style>
    .css-transfer-demo *,
    .css-transfer-demo *::before,
    .css-transfer-demo *::after {
      box-sizing: border-box;
    }
    .css-transfer-demo [data-empty-tortilla-component-name='transfer'] {
      display: flex;
      flex-wrap: wrap;
      align-items: stretch;
      gap: 16px;
      font-family: ui-sans-serif, system-ui, sans-serif;
      font-size: 14px;
      line-height: 20px;
    }
    .css-transfer-demo [data-part='source-pane'],
    .css-transfer-demo [data-part='target-pane'] {
      display: flex;
      flex-direction: column;
      width: 192px;
      max-width: 100%;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
      box-shadow: var(--demo-shadow-sm);
    }
    /* A dashed outline while a dragged item is over the pane (drag-to-move). */
    .css-transfer-demo [data-part='source-pane'][data-drag-over='true'],
    .css-transfer-demo [data-part='target-pane'][data-drag-over='true'] {
      outline: 2px dashed var(--demo-accent);
      outline-offset: -2px;
    }
    .css-transfer-demo [data-part='source-header'],
    .css-transfer-demo [data-part='target-header'] {
      display: flex;
      align-items: center;
      justify-content: space-between;
      /* The same height (40px) whether or not a header carries the reorder buttons. */
      min-height: 40px;
      padding: 6px 12px;
      border-bottom: 1px solid var(--demo-line);
      color: var(--demo-fg);
      font-weight: 500;
    }
    /* The list is the Tab stop (the options are its active descendants): an inset outline.
       It keeps the browser's own margin and 40px padding-inline-start otherwise. */
    .css-transfer-demo [data-empty-tortilla-component-name='listbox'] {
      display: block;
      flex: 1;
      min-height: 160px;
      max-height: 192px;
      overflow: auto;
      margin: 0;
      padding: 4px 0;
      list-style: none;
      border-radius: 0 0 var(--demo-radius-lg) var(--demo-radius-lg);
    }
    .css-transfer-demo [data-empty-tortilla-component-name='listbox']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: -2px;
    }
    .css-transfer-demo [data-empty-tortilla-component-name='listbox-option'] {
      display: flex;
      align-items: center;
      padding: 6px 12px;
      color: var(--demo-fg);
      cursor: default;
    }
    .css-transfer-demo [data-empty-tortilla-component-name='listbox-option']::before {
      content: '';
      flex-shrink: 0;
      width: 12px;
      margin-inline-end: 8px;
    }
    .css-transfer-demo [data-empty-tortilla-component-name='listbox-option'][aria-disabled='true'] {
      color: var(--demo-fg-disabled);
      cursor: not-allowed;
    }
    /* draggable is set on the outer empty-tortilla-listbox-option element itself. */
    .css-transfer-demo empty-tortilla-listbox-option[draggable='true'] {
      cursor: grab;
    }
    /* The target option a within-pane drag would land on (orderable + drag-to-move). */
    .css-transfer-demo empty-tortilla-listbox-option[data-drag-over='true'] [role='option'] {
      box-shadow: inset 0 2px 0 0 var(--demo-accent);
    }
    /* A checked item is the accent tint and a check mark (alt text empty: aria-selected
       says it), so the state is not the tint alone. */
    .css-transfer-demo [data-empty-tortilla-component-name='listbox-option'][aria-selected='true'] {
      background: var(--demo-accent-soft);
      color: var(--demo-accent-fg);
    }
    .css-transfer-demo
      [data-empty-tortilla-component-name='listbox-option'][aria-selected='true']::before {
      content: '✓' / '';
    }
    /* The option under the keyboard cursor: the muted fill, or on a checked one an inset
       accent ring, which composes with the tint. The ~= (not =) operator matches the
       active token even when data-state holds both ("selected active") — see listbox.tsx's
       own JSDoc. */
    .css-transfer-demo [data-empty-tortilla-component-name='listbox-option'][data-state='active'] {
      background: var(--demo-muted);
    }
    .css-transfer-demo
      [data-empty-tortilla-component-name='listbox-option'][data-state~='active'][aria-selected='true'] {
      box-shadow: inset 0 0 0 2px var(--demo-accent);
    }
    .css-transfer-demo [data-part='controls'] {
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 8px;
    }
    .css-transfer-demo [data-part='target-controls'] {
      display: flex;
      gap: 4px;
    }
    /* The secondary button, icon-only: a compact (32px) square. The arrows are text on a 1em
       line; the right and left arrows draw on the maths axis, 2px under the em box's centre,
       so 4px of bottom padding lifts them onto the button's centre line. */
    .css-transfer-demo [data-part='controls'] button,
    .css-transfer-demo [data-part='target-controls'] button {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      margin: 0;
      padding: 0;
      border-radius: var(--demo-radius);
      border: 1px solid var(--demo-line-strong);
      background: var(--demo-surface);
      color: var(--demo-fg);
      font: inherit;
      line-height: 1;
      cursor: pointer;
    }
    .css-transfer-demo [data-part='target-controls'] button {
      width: 28px;
      height: 28px;
    }
    .css-transfer-demo [data-part='controls'] [data-part='move-to-target'],
    .css-transfer-demo [data-part='controls'] [data-part='move-to-source'] {
      padding-block-end: 4px;
    }
    .css-transfer-demo [data-part='controls'] button:hover:enabled:not([aria-disabled='true']),
    .css-transfer-demo
      [data-part='target-controls']
      button:hover:enabled:not([aria-disabled='true']) {
      background: var(--demo-muted);
    }
    .css-transfer-demo [data-part='controls'] button:focus-visible,
    .css-transfer-demo [data-part='target-controls'] button:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    /* A move button with nothing to move stays focusable (aria-disabled, not disabled): it
       fades like a disabled one. */
    .css-transfer-demo [data-part='controls'] button:is(:disabled, [aria-disabled='true']),
    .css-transfer-demo [data-part='target-controls'] button:is(:disabled, [aria-disabled='true']) {
      opacity: 0.5;
      cursor: not-allowed;
    }
    /* What a drag of several items shows under the pointer (drag-to-move): an accent pill.
       The component keeps it off screen; only its look is styled here. */
    .css-transfer-demo [data-part='drag-preview'] {
      padding: 4px 12px;
      border-radius: 999px;
      background: var(--demo-accent);
      color: var(--demo-on-accent);
      font-weight: 500;
      white-space: nowrap;
      box-shadow: var(--demo-shadow);
    }
    @media (prefers-reduced-motion: no-preference) {
      .css-transfer-demo [data-part='controls'] button,
      .css-transfer-demo [data-part='target-controls'] button {
        transition: background-color 0.15s;
      }
    }
  </style>
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { sourceLabel: 'Available', targetLabel: 'Selected' },
  render: (args) => html`
    ${CSS_STYLE}
    <div class="css-transfer-demo">${renderTransfer(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Carol')).toBeInTheDocument();
  }),
};

// ── Drag to move (opt-in) ────────────────────────────────────────────────────

/**
 * Drag an item onto the other pane. Check several first and drag one of them: they all move
 * together, and the drag says how many.
 */
export const DragToMove: Story = {
  name: 'Drag to move (opt-in)',
  args: { sourceLabel: 'Available', targetLabel: 'Selected', dragToMove: true },
  render: (args) => html`
    <style>
      .drag-to-move-demo [data-part='source-pane'],
      .drag-to-move-demo [data-part='target-pane'] {
        width: 200px;
        max-width: 100%;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
      }
      /* Drag-and-drop is a real-browser-only interaction (native HTML5 dragstart/dragover/
         drop) — this story's own play() can only verify the static setup (which items are
         draggable), not simulate an actual drag; see transfer.e2e.ts's Playwright coverage
         for that. */
      .drag-to-move-demo [data-part='source-pane'][data-drag-over='true'],
      .drag-to-move-demo [data-part='target-pane'][data-drag-over='true'] {
        outline: 2px dashed var(--demo-accent);
        outline-offset: -2px;
      }
      /* draggable is set on the outer empty-tortilla-listbox-option element itself, not on
         its own rendered inner li — target the tag directly. */
      .drag-to-move-demo empty-tortilla-listbox-option[draggable='true'] {
        cursor: grab;
      }
    </style>
    <div class="drag-to-move-demo">${renderTransfer(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    // `draggable` is a real property on the outer empty-tortilla-listbox-option custom
    // element (not on its own inner <li>, and not reliably queryable as a CSS attribute
    // selector) — check `.draggable` directly, same as transfer.e2e.ts's own assertions.
    const options = Array.from(
      canvasElement.querySelectorAll<HTMLElement & { draggable: boolean }>(
        'empty-tortilla-listbox-option',
      ),
    );
    const draggableOptions = options.filter((el) => el.draggable);
    // 4 of the 5 demo items are enabled (Dave is disabled and must stay non-draggable).
    expect(draggableOptions).toHaveLength(4);
    const daveOption = options.find((el) => el.textContent?.includes('Dave'))!;
    expect(daveOption.draggable).toBe(false);
  }),
};

// ── Orderable target ───────────────────────────────────────────────────────

/** The three people the orderable stories start with on the right, in this order. */
const ORDERED = ['alice', 'bob', 'carol'];

/**
 * A "pick list": the chosen side can also be put in order. `value` is the order. Check an item
 * on the right, then press Move up or Move down; each move is announced. With drag-to-move on,
 * as here, you can also drag an item onto the one it should land on.
 */
export const OrderableTarget: Story = {
  name: 'Orderable target (pick list)',
  args: {
    sourceLabel: 'Available',
    targetLabel: 'Selected',
    orderableTarget: true,
    dragToMove: true,
    defaultValue: ORDERED,
  },
  render: (args) => renderTransfer(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const transfer = canvasElement.querySelector('empty-tortilla-transfer') as HTMLElement & {
      value: string[];
    };
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Move up' })).toBeDisabled());
    // Check the second target item, move it up, and it becomes first.
    const target = canvasElement.querySelector('[data-part="target-pane"]')!;
    await waitFor(() => expect(target.querySelectorAll('[role="option"]').length).toBe(3));
    await userEvent.click(target.querySelectorAll('[role="option"]')[1]);
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Move up' })).toBeEnabled());
    await userEvent.click(canvas.getByRole('button', { name: 'Move up' }));
    await waitFor(() => expect(transfer.value).toEqual(['bob', 'alice', 'carol']));
    await waitFor(() =>
      expect(canvasElement.querySelector('[data-part="status"]')).toHaveTextContent(
        'moved to position 1 of 3',
      ),
    );
  }),
};

// ── Styled: orderable target (Tailwind / CSS pair) ─────────────────────────

/**
 * The pick list styled: two small round buttons in the target header (they act on that pane
 * alone, so they sit with it), and the target pane in `value` order. Check an item on the right
 * and move it with the buttons, or drag it onto the item it should land on.
 */
export const TailwindOrderable: Story = {
  name: 'Tailwind — Orderable target',
  parameters: { tailwind: true },
  args: {
    ...TW_ARGS,
    targetLabel: 'Selected',
    orderableTarget: true,
    dragToMove: true,
    defaultValue: ORDERED,
  },
  render: renderTransfer,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Move up' })).toBeDisabled());
    expect(canvas.getByRole('button', { name: 'Move down' }).className).toContain('rounded-md');
  }),
};

/** The same pick list on plain CSS: check an item on the right and move it up or down, or drag it. */
export const CSSOrderable: Story = {
  name: 'CSS — Orderable target',
  parameters: { tailwind: false },
  args: {
    sourceLabel: 'Available',
    targetLabel: 'Selected',
    orderableTarget: true,
    dragToMove: true,
    defaultValue: ORDERED,
  },
  render: (args) => html`
    ${CSS_STYLE}
    <div class="css-transfer-demo">${renderTransfer(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Move up' })).toBeDisabled());
    expect(getComputedStyle(canvas.getByRole('button', { name: 'Move down' })).borderRadius).toBe(
      '6px',
    );
  }),
};

// ── Styled: drag to move (Tailwind / CSS pair) ─────────────────────────────
// Items show a grab cursor, and the pane a dragged item is over gets a dashed outline from
// its `data-drag-over` attribute. Check several items and drag one of them: they all move, in
// their order, and the pill under the pointer says how many ("3 items", `dragCountLabel`).

/**
 * The drag itself is native HTML5 drag-and-drop, which the test runner cannot move a pointer
 * through: the play dispatches the drag events a real drag fires (transfer.e2e.ts drags with a
 * real pointer).
 */
const playDragSeveral = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const draggable = Array.from(
    canvasElement.querySelectorAll<HTMLElement & { draggable: boolean }>(
      'empty-tortilla-listbox-option',
    ),
  ).filter((el) => el.draggable);
  expect(draggable).toHaveLength(4);
  expect(getComputedStyle(draggable[0]).cursor).toBe('grab');

  await userEvent.click(canvas.getByRole('option', { name: 'Alice' }));
  await userEvent.click(canvas.getByRole('option', { name: 'Carol' }));
  await waitFor(() =>
    expect(
      canvasElement.querySelectorAll('[data-part="source-pane"] [aria-selected="true"]'),
    ).toHaveLength(2),
  );
  const dataTransfer = new DataTransfer();
  const drag = (type: string, el: Element) =>
    el.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer }));
  drag('dragstart', canvas.getByRole('option', { name: 'Carol' }));
  const preview = canvasElement.querySelector<HTMLElement>('[data-part="drag-preview"]')!;
  expect(preview).toHaveTextContent('2 items');
  expect(getComputedStyle(preview).backgroundColor).toBe(themeColor('--demo-accent'));
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="status"]')).toHaveTextContent('2 items'),
  );
  const target = canvasElement.querySelector('[data-part="target-pane"]')!;
  drag('dragover', target);
  drag('drop', target);
  await waitFor(() =>
    expect(
      Array.from(canvasElement.querySelectorAll('[data-part="target-pane"] [role="option"]')).map(
        (el) => el.textContent,
      ),
    ).toEqual(['Alice', 'Carol']),
  );
};

export const TailwindDragToMove: Story = {
  name: 'Tailwind — Drag to move',
  parameters: { tailwind: true },
  args: { ...TW_ARGS, dragToMove: true },
  render: renderTransfer,
  play: inTestRunner(playDragSeveral),
};

export const CSSDragToMove: Story = {
  name: 'CSS — Drag to move',
  parameters: { tailwind: false },
  args: { sourceLabel: 'Available', targetLabel: 'Selected', dragToMove: true },
  render: (args) => html`
    ${CSS_STYLE}
    <div class="css-transfer-demo">${renderTransfer(args)}</div>
  `,
  play: inTestRunner(playDragSeveral),
};

// ── Styled: move all and select all (Tailwind / CSS pair) ──────────────────
// `moveAll` adds ⇉ / ⇇ to the middle column; `selectAll` puts a checkbox in each pane header
// (mixed while only some are checked). "Dave (unavailable)" is disabled, so neither moves or
// checks him.

/**
 * The select-all box: the checkbox stories' box, drawn on the native input (a block box, so it
 * sits on the header's centre line instead of a text baseline); mixed while only some are checked.
 */
const TW_SELECT_ALL_BOX = [
  'relative m-0 grid size-4 shrink-0 cursor-pointer appearance-none place-content-center rounded-sm border border-line-strong bg-surface text-on-accent',
  'before:h-2.5 before:w-1.5 before:-translate-y-px before:rotate-45 before:border-r-2 before:border-b-2 before:border-current before:opacity-0',
  'checked:border-accent checked:bg-accent checked:before:opacity-100',
  'indeterminate:border-accent indeterminate:bg-accent indeterminate:before:h-0 indeterminate:before:w-2 indeterminate:before:translate-y-0 indeterminate:before:rotate-0 indeterminate:before:border-r-0 indeterminate:before:opacity-100',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  'disabled:cursor-not-allowed disabled:opacity-50',
].join(' ');

const playMoveAll = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'Move all to Selected' }));
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="target-count"]')).toHaveTextContent('4'),
  );
  await userEvent.click(canvas.getByRole('checkbox', { name: 'Select all in Selected' }));
  await waitFor(() =>
    expect(canvas.getByRole('button', { name: 'Move to Available' })).toBeEnabled(),
  );
};

export const TailwindMoveAll: Story = {
  name: 'Tailwind — Move all, select all',
  parameters: { tailwind: true },
  args: {
    ...TW_ARGS,
    moveAll: true,
    selectAll: true,
    headerClass:
      'flex min-h-10 items-center gap-2 px-3 py-1.5 border-b border-line text-sm font-medium text-fg [&>[data-part$=count]]:ms-auto [&>[data-part$=count]]:tabular-nums [&>[data-part$=count]]:text-fg-subtle',
    selectAllClass: TW_SELECT_ALL_BOX,
  },
  render: renderTransfer,
  play: inTestRunner(playMoveAll),
};

export const CSSMoveAll: Story = {
  name: 'CSS — Move all, select all',
  parameters: { tailwind: false },
  args: { sourceLabel: 'Available', targetLabel: 'Selected', moveAll: true, selectAll: true },
  render: (args) => html`
    ${CSS_STYLE}
    <style>
      /* The select-all box: the checkbox stories' box, drawn on the native input (a block
         box, so it sits on the header's centre line); mixed while only some are checked. */
      .css-transfer-demo [data-part='select-all'] [data-part='input'] {
        position: relative;
        display: grid;
        place-content: center;
        box-sizing: border-box;
        inline-size: 16px;
        block-size: 16px;
        flex-shrink: 0;
        margin: 0;
        padding: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-surface);
        color: var(--demo-on-accent);
        appearance: none;
        cursor: pointer;
      }
      .css-transfer-demo [data-part='select-all'] [data-part='input']::before {
        content: '';
        box-sizing: border-box;
        inline-size: 6px;
        block-size: 10px;
        border: solid currentColor;
        border-width: 0 2px 2px 0;
        translate: 0 -1px;
        rotate: 45deg;
        opacity: 0;
      }
      .css-transfer-demo [data-part='select-all'] [data-part='input']:checked,
      .css-transfer-demo [data-part='select-all'] [data-part='input']:indeterminate {
        border-color: var(--demo-accent);
        background: var(--demo-accent);
      }
      .css-transfer-demo [data-part='select-all'] [data-part='input']:checked::before {
        opacity: 1;
      }
      .css-transfer-demo [data-part='select-all'] [data-part='input']:indeterminate::before {
        inline-size: 8px;
        block-size: 0;
        border-width: 0 0 2px;
        translate: none;
        rotate: none;
        opacity: 1;
      }
      .css-transfer-demo [data-part='select-all'] [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-transfer-demo [data-part='select-all'] [data-part='input']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-transfer-demo [data-part='source-header'],
      .css-transfer-demo [data-part='target-header'] {
        justify-content: flex-start;
        gap: 8px;
      }
      .css-transfer-demo [data-part$='-count'] {
        margin-inline-start: auto;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg-subtle);
      }
    </style>
    <div class="css-transfer-demo">${renderTransfer(args)}</div>
  `,
  play: inTestRunner(playMoveAll),
};
