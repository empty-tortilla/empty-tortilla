import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Interactive/Reorder',
  component: 'empty-tortilla-reorder',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    disabled: false,
    dragToReorder: true,
    handleLabel: 'Reorder {item}',
    ariaLabel: 'Track order',
    manual: false,
    moveButtons: false,
    movedLabel: '{item} moved to position {position} of {total}',
    movedToListLabel: '{item} moved to {list}, position {position} of {total}',
    orientation: 'vertical',
    onEmptyTortillaReorderChange: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    group: { control: 'text' },
    movedToListLabel: { control: 'text' },
    locale: { control: 'text' },
    orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] },
    disabled: { control: 'boolean' },
    dragToReorder: { control: 'boolean' },
    manual: { control: 'boolean' },
    // The single-pointer alternative to dragging (WCAG 2.5.7): four move buttons per item.
    moveButtons: { control: 'boolean' },
    // Unset: "Move {item} up/down/to top/to bottom", or back/forward/to start/to end horizontally.
    movePreviousLabel: { control: 'text' },
    moveNextLabel: { control: 'text' },
    moveFirstLabel: { control: 'text' },
    moveLastLabel: { control: 'text' },
    ariaLabel: { control: 'text' },
    handleLabel: { control: 'text' },
    // Unset: "Use the up and down arrow keys to move it", or left and right horizontally.
    handleHint: { control: 'text' },
    movedLabel: { control: 'text' },
    outerClass: { control: 'text' },
    listClass: { control: 'text' },
  },
};
export default meta;
type Story = StoryObj;

const TRACKS = [
  ['intro', 'Intro'],
  ['verse', 'Verse'],
  ['chorus', 'Chorus'],
  ['bridge', 'Bridge'],
] as const;

const items = (itemClass = '', handleClass = '', contentClass = '') =>
  TRACKS.map(
    ([value, label]) => html`
      <empty-tortilla-reorder-item
        value=${value}
        label=${label}
        outer-class=${itemClass}
        handle-class=${handleClass}
        content-class=${contentClass}
      ></empty-tortilla-reorder-item>
    `,
  );

/** Every prop bound through args so any story's Controls panel works. */
const render = (args: Record<string, any>, children: unknown = items()) => html`
  <empty-tortilla-reorder
    .live=${args.live ?? 'polite'}
    .orientation=${args.orientation ?? 'vertical'}
    ?disabled=${Boolean(args.disabled)}
    .dragToReorder=${args.dragToReorder ?? true}
    .manual=${Boolean(args.manual)}
    .ariaLabel=${args.ariaLabel ?? 'Track order'}
    .handleLabel=${args.handleLabel ?? 'Reorder {item}'}
    .handleHint=${args.handleHint}
    .movedLabel=${args.movedLabel ?? '{item} moved to position {position} of {total}'}
    .outerClass=${args.outerClass}
    .locale=${args.locale}
    .listClass=${args.listClass}
    .group=${args.group}
    .moveButtons=${Boolean(args.moveButtons)}
    .movePreviousLabel=${args.movePreviousLabel}
    .moveNextLabel=${args.moveNextLabel}
    .moveFirstLabel=${args.moveFirstLabel}
    .moveLastLabel=${args.moveLastLabel}
    .movedToListLabel=${args.movedToListLabel ??
    '{item} moved to {list}, position {position} of {total}'}
    @emptyTortillaReorderChange=${args.onEmptyTortillaReorderChange}
  >
    ${children}
  </empty-tortilla-reorder>
`;

const order = (root: HTMLElement) =>
  Array.from(root.querySelectorAll('empty-tortilla-reorder-item')).map(
    (el) => (el as HTMLElement & { value: string }).value,
  );

// ── Unstyled ───────────────────────────────────────────────────────────────
// A list, its items, a handle button on each with a grip glyph, and a live region. The
// roles and the keyboard model are the whole of what the component contributes.

/**
 * Bare by design: four list items, each with a handle button carrying a grip glyph, and a live
 * region, all in the browser's own look. Focus a handle and press an arrow key to move its item.
 */
export const Default: Story = {
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('list', { name: 'Track order' })).toBeInTheDocument();
    const handle = canvas.getByRole('button', { name: 'Reorder Intro' });
    handle.focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(order(canvasElement)).toEqual(['verse', 'intro', 'chorus', 'bridge']),
    );
    expect(args.onEmptyTortillaReorderChange).toHaveBeenCalledTimes(1);
    // The handle keeps focus across the move, and the move is announced.
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Reorder Intro' })).toHaveFocus(),
    );
    expect(canvasElement.querySelector('[data-part="status"]')).toHaveTextContent(
      'Intro moved to position 2 of 4',
    );
  }),
};

/** `Home`/`End` send an item straight to either end. */
export const HomeAndEnd: Story = {
  name: 'Home and End',
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole('button', { name: 'Reorder Intro' }).focus();
    await userEvent.keyboard('{End}');
    await waitFor(() =>
      expect(order(canvasElement)).toEqual(['verse', 'chorus', 'bridge', 'intro']),
    );
    // Focus is restored to the moved handle after the render; press again only once it is.
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Reorder Intro' })).toHaveFocus(),
    );
    await userEvent.keyboard('{Home}');
    await waitFor(() =>
      expect(order(canvasElement)).toEqual(['intro', 'verse', 'chorus', 'bridge']),
    );
  }),
};

/**
 * A horizontal list: focus a handle and press ArrowLeft or ArrowRight to move the item. Under
 * a right-to-left layout the two arrows swap, so the item still moves the way the arrow points.
 */
export const Horizontal: Story = {
  args: { orientation: 'horizontal', listClass: 'row' },
  render: (args) => html`
    <style>
      .row {
        display: flex;
        gap: 8px;
      }
    </style>
    ${render(args)}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole('button', { name: 'Reorder Intro' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() =>
      expect(order(canvasElement)).toEqual(['verse', 'intro', 'chorus', 'bridge']),
    );
  }),
};

/**
 * `manual`: the event still reports the new order, but the DOM is left alone — for a framework
 * that renders the items from its own array and will re-render them.
 */
export const Manual: Story = {
  args: { manual: true },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    canvas.getByRole('button', { name: 'Reorder Intro' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(args.onEmptyTortillaReorderChange).toHaveBeenCalledTimes(1));
    expect(order(canvasElement)).toEqual(['intro', 'verse', 'chorus', 'bridge']);
  }),
};

export const Disabled: Story = {
  args: { disabled: true },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Reorder Intro' })).toBeDisabled();
  }),
};

/** One item that cannot move: its handle is disabled and it is never a drop target. */
export const DisabledItem: Story = {
  name: 'Disabled item',
  render: (args) =>
    render(
      args,
      html`
        <empty-tortilla-reorder-item value="intro" label="Intro"></empty-tortilla-reorder-item>
        <empty-tortilla-reorder-item
          value="verse"
          label="Verse"
          disabled
        ></empty-tortilla-reorder-item>
        <empty-tortilla-reorder-item value="chorus" label="Chorus"></empty-tortilla-reorder-item>
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Reorder Verse' })).toBeDisabled();
    expect(canvas.getByRole('button', { name: 'Reorder Intro' })).toBeEnabled();
  }),
};

// ── Styled: Tailwind / CSS pair ────────────────────────────────────────────
// The same design twice: a card per item, a grip that reads as draggable, and the two drag
// states the component publishes — the item being moved fades, the one it would land on
// gets a top edge. The grip is the handle's slot fallback, which Stencil wraps in a
// `<slot-fb>` — so size it as a descendant (`[&_svg]`, `[data-part='handle'] svg`), never as
// a direct child.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    outerClass: 'w-72 max-w-full font-sans',
    listClass: 'flex flex-col gap-2',
  },
  render: (args) =>
    render(
      args,
      items(
        'flex items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2 shadow-sm data-[state=dragging]:opacity-50 data-[state=drag-over]:border-t-accent data-[state=drag-over]:shadow-[inset_0_1px_0_0_var(--color-accent)]',
        'flex h-7 w-7 cursor-grab items-center justify-center rounded-sm text-fg-subtle hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:h-4 [&_svg]:w-4',
        'text-sm text-fg',
      ),
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('list', { name: 'Track order' })).toBeInTheDocument();
    expect(canvas.getByRole('button', { name: 'Reorder Intro' }).className).toContain(
      'cursor-grab',
    );
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design, ready to paste into your own
  // stylesheet.
  parameters: { tailwind: false },
  args: { outerClass: 'ro-demo' },
  render: (args) => html`
    <style>
      .ro-demo {
        inline-size: 288px;
        max-inline-size: 100%;
      }
      .ro-demo [data-part='list'] {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .ro-demo [data-empty-tortilla-component-name='reorder-item'] {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      /* The two states the component publishes while a pointer drag is in progress. */
      .ro-demo [data-empty-tortilla-component-name='reorder-item'][data-state='dragging'] {
        opacity: 0.5;
      }
      /* A 2px accent edge from the border's colour and a 1px inset shadow: the border keeps its
         width, so nothing in the row moves. */
      .ro-demo [data-empty-tortilla-component-name='reorder-item'][data-state='drag-over'] {
        border-top-color: var(--demo-accent);
        box-shadow: inset 0 1px 0 0 var(--demo-accent);
      }
      .ro-demo [data-part='handle'] {
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 28px;
        height: 28px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius-sm);
        background: transparent;
        color: var(--demo-fg-subtle);
        font: inherit;
        cursor: grab;
      }
      .ro-demo [data-part='handle'] svg {
        /* Block, as Tailwind's preflight makes it: an inline svg sits on the text baseline. */
        display: block;
        width: 16px;
        height: 16px;
      }
      .ro-demo [data-part='handle']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .ro-demo [data-part='handle']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .ro-demo [data-part='handle']:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }
      .ro-demo [data-part='content'] {
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
    </style>
    ${render(args)}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const handle = canvas.getByRole('button', { name: 'Reorder Intro' });
    expect(getComputedStyle(handle).cursor).toBe('grab');
    handle.focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(order(canvasElement)).toEqual(['verse', 'intro', 'chorus', 'bridge']),
    );
  }),
};

// ── Styled: horizontal (Tailwind / CSS pair) ───────────────────────────────
// `orientation="horizontal"`: the items sit in a row and move with Left/Right (mirrored under
// RTL). The same cards as the vertical pair, as pills. The row never wraps — a drag reads only
// the pointer's inline position, so a second row would land a drop in the first — and it
// scrolls inside its own box instead when it is wider than the page. The list's padding keeps
// a handle's focus outline clear of that scroll box's clip. The item a drag would land on
// gets an inline-start edge, the horizontal twin of the vertical pair's top edge.

const horizontalPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  canvas.getByRole('button', { name: 'Reorder Intro' }).focus();
  await userEvent.keyboard('{ArrowRight}');
  await waitFor(() => expect(order(canvasElement)).toEqual(['verse', 'intro', 'chorus', 'bridge']));
};

export const TailwindHorizontal: Story = {
  name: 'Tailwind — Horizontal',
  parameters: { tailwind: true },
  args: {
    orientation: 'horizontal',
    outerClass: 'block max-w-full font-sans',
    listClass: 'flex gap-2 overflow-x-auto p-1',
  },
  render: (args) =>
    render(
      args,
      items(
        'flex shrink-0 items-center gap-1 rounded-full border border-line bg-surface py-1 ps-1 pe-3 shadow-sm data-[state=dragging]:opacity-50 data-[state=drag-over]:border-s-accent data-[state=drag-over]:shadow-[inset_1px_0_0_0_var(--color-accent)] rtl:data-[state=drag-over]:shadow-[inset_-1px_0_0_0_var(--color-accent)]',
        'flex h-6 w-6 cursor-grab items-center justify-center rounded-full text-fg-subtle hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:h-4 [&_svg]:w-4',
        'whitespace-nowrap text-sm text-fg',
      ),
    ),
  play: inTestRunner(horizontalPlay),
};

export const CSSHorizontal: Story = {
  name: 'CSS — Horizontal',
  parameters: { tailwind: false },
  args: { orientation: 'horizontal', outerClass: 'ro-row' },
  render: (args) => html`
    <style>
      .ro-row {
        max-inline-size: 100%;
      }
      .ro-row [data-part='list'] {
        display: flex;
        gap: 8px;
        overflow-x: auto;
        padding: 4px;
      }
      .ro-row [data-empty-tortilla-component-name='reorder-item'] {
        display: flex;
        flex-shrink: 0;
        align-items: center;
        gap: 4px;
        padding-block: 4px;
        padding-inline: 4px 12px;
        border: 1px solid var(--demo-line);
        border-radius: 9999px;
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      /* The two states the component publishes while a pointer drag is in progress. */
      .ro-row [data-empty-tortilla-component-name='reorder-item'][data-state='dragging'] {
        opacity: 0.5;
      }
      /* A 2px accent edge from the border's colour and a 1px inset shadow on the start side:
         the border keeps its width, so nothing in the row moves. */
      .ro-row [data-empty-tortilla-component-name='reorder-item'][data-state='drag-over'] {
        border-inline-start-color: var(--demo-accent);
        box-shadow: inset 1px 0 0 0 var(--demo-accent);
      }
      .ro-row [data-empty-tortilla-component-name='reorder-item'][data-state='drag-over']:dir(rtl) {
        box-shadow: inset -1px 0 0 0 var(--demo-accent);
      }
      .ro-row [data-part='handle'] {
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 24px;
        height: 24px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 9999px;
        background: transparent;
        color: var(--demo-fg-subtle);
        font: inherit;
        cursor: grab;
      }
      .ro-row [data-part='handle'] svg {
        display: block;
        width: 16px;
        height: 16px;
      }
      .ro-row [data-part='handle']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .ro-row [data-part='handle']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .ro-row [data-part='handle']:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }
      .ro-row [data-part='content'] {
        white-space: nowrap;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
    </style>
    ${render(args)}
  `,
  play: inTestRunner(horizontalPlay),
};

// ── Between lists: two lists sharing a `group` ──────────────────────────────
// A two-column board. Drag a card onto the other column, or Ctrl/⌘ + Left/Right on its handle
// (the axis across a vertical list). The first list is bound to args; the second is the same
// group, fixed. The column a drag hovers gets `data-drag-over` on its host; an emptied column
// keeps a "Drop here" target so there is always somewhere to land.

type BoardClasses = {
  root?: string;
  column?: string;
  header?: string;
  title?: string;
  hint?: string;
  item?: string;
  handle?: string;
  content?: string;
};

const DONE = (c: BoardClasses) => html`
  <empty-tortilla-reorder-item
    value="mix"
    label="Mix"
    outer-class=${c.item ?? ''}
    handle-class=${c.handle ?? ''}
    content-class=${c.content ?? ''}
  ></empty-tortilla-reorder-item>
`;

const board = (args: Record<string, any>, c: BoardClasses) => html`
  <div class=${`ro-board ${c.root ?? ''}`.trim()}>
    <section class=${c.column ?? ''} data-column="todo">
      <header class=${c.header ?? ''}>
        <h3 class=${c.title ?? ''}>Todo</h3>
      </header>
      ${render(args, items(c.item, c.handle, c.content))}
    </section>
    <section class=${c.column ?? ''} data-column="done">
      <header class=${c.header ?? ''}>
        <h3 class=${c.title ?? ''}>Done</h3>
      </header>
      <empty-tortilla-reorder
        .live=${args.live ?? 'polite'}
        group=${args.group}
        aria-label="Done"
        .outerClass=${args.outerClass}
        .listClass=${args.listClass}
        .moveButtons=${Boolean(args.moveButtons)}
        .handleHint=${args.handleHint}
        .movePreviousLabel=${args.movePreviousLabel}
        .moveNextLabel=${args.moveNextLabel}
        .moveFirstLabel=${args.moveFirstLabel}
        .moveLastLabel=${args.moveLastLabel}
        .movedToListLabel=${args.movedToListLabel}
        >${DONE(c)}</empty-tortilla-reorder
      >
    </section>
    <p class=${c.hint ?? ''} data-hint>
      Drag a card to the other column, or press Ctrl + ← / → on its handle.
    </p>
  </div>
`;

const betweenListsPlay = async ({
  args,
  canvasElement,
}: {
  args: any;
  canvasElement: HTMLElement;
}) => {
  const lists = canvasElement.querySelectorAll('empty-tortilla-reorder');
  const orderOf = (list: Element) =>
    Array.from(list.querySelectorAll('empty-tortilla-reorder-item')).map(
      (el) => (el as HTMLElement & { value: string }).value,
    );
  const handle = lists[0].querySelector<HTMLElement>(
    'empty-tortilla-reorder-item[value="verse"] [data-part="handle"]',
  )!;
  handle.focus();
  await userEvent.keyboard('{Control>}{ArrowRight}{/Control}');
  await waitFor(() => expect(orderOf(lists[1])).toEqual(['mix', 'verse']));
  expect(orderOf(lists[0])).toEqual(['intro', 'chorus', 'bridge']);
  expect(args.onEmptyTortillaReorderChange).toHaveBeenCalled();
  await waitFor(() =>
    expect(lists[1].querySelector('[data-part="status"]')).toHaveTextContent('Verse moved to Done'),
  );
};

// Scoped to `.ro-css` (added by the stories that use it) so that on a docs page, where every
// story shares one document, these rules never reach the Tailwind board.
const BOARD_CSS = html`<style>
  .ro-board.ro-css {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 13rem));
    gap: 16px;
    font-size: 14px;
    line-height: 20px;
  }
  .ro-css [data-column] {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    border-radius: var(--demo-radius-xl);
    background: var(--demo-muted);
  }
  .ro-css header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 4px;
  }
  .ro-css h3 {
    margin: 0;
    font-size: 12px;
    line-height: 16px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--demo-fg-muted);
  }
  .ro-css [data-hint] {
    grid-column: 1 / -1;
    margin: 0;
    font-size: 12px;
    line-height: 16px;
    color: var(--demo-fg-subtle);
  }
  .ro-css [data-part='list'] {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-height: 9rem;
    padding: 4px;
    border: 2px dashed transparent;
    border-radius: var(--demo-radius-lg);
  }
  /* The column a drag from the other list hovers. */
  .ro-css empty-tortilla-reorder[data-drag-over='true'] [data-part='list'] {
    border-color: var(--demo-accent);
    background: var(--demo-accent-soft);
  }
  /* An emptied column keeps a target to land on. */
  .ro-css [data-part='list']:not(:has(empty-tortilla-reorder-item))::after {
    content: 'Drop here';
    display: grid;
    flex: 1;
    place-items: center;
    border: 2px dashed var(--demo-line-strong);
    border-radius: var(--demo-radius-lg);
    color: var(--demo-fg-subtle);
    font-size: 12px;
    line-height: 16px;
  }
  .ro-css [data-empty-tortilla-component-name='reorder-item'] {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-block: 8px;
    padding-inline: 4px 8px;
    border-radius: var(--demo-radius-lg);
    background: var(--demo-surface);
    box-shadow:
      0 0 0 1px var(--demo-line),
      var(--demo-shadow-sm);
  }
  .ro-css [data-empty-tortilla-component-name='reorder-item'][data-state='dragging'] {
    opacity: 0.6;
    transform: scale(1.02);
    box-shadow:
      0 0 0 1px var(--demo-accent),
      var(--demo-shadow-lg);
  }
  .ro-css [data-empty-tortilla-component-name='reorder-item'][data-state='drag-over'] {
    box-shadow:
      0 0 0 1px var(--demo-line),
      0 -2px 0 0 var(--demo-accent);
  }
  @media (prefers-reduced-motion: no-preference) {
    .ro-css [data-part='list'] {
      transition:
        border-color 0.15s,
        background 0.15s;
    }
    .ro-css [data-empty-tortilla-component-name='reorder-item'] {
      transition:
        box-shadow 0.15s,
        opacity 0.15s,
        transform 0.15s;
    }
  }
  .ro-css [data-part='handle'] {
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: 28px;
    height: 28px;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: var(--demo-radius);
    background: transparent;
    color: var(--demo-fg-subtle);
    font: inherit;
    cursor: grab;
  }
  .ro-css [data-part='handle'] svg {
    display: block;
    width: 16px;
    height: 16px;
  }
  .ro-css [data-part='handle']:hover {
    background: var(--demo-muted);
    color: var(--demo-fg);
  }
  .ro-css [data-part='handle']:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: 2px;
  }
  .ro-css [data-part='content'] {
    flex: 1;
    font-size: 14px;
  }
</style>`;

export const TailwindBetweenLists: Story = {
  name: 'Tailwind — Between lists',
  parameters: { tailwind: true },
  args: {
    group: 'playlist',
    ariaLabel: 'Todo',
    outerClass: 'block',
    // The column a drag from the other list hovers lights up; an emptied column keeps a
    // "Drop here" target so there is always somewhere to land.
    listClass:
      "flex min-h-36 flex-col gap-2 rounded-lg border-2 border-dashed border-transparent p-1 motion-safe:transition-colors [empty-tortilla-reorder[data-drag-over=true]_&]:border-accent [empty-tortilla-reorder[data-drag-over=true]_&]:bg-accent-soft after:grid after:flex-1 after:place-items-center after:rounded-lg after:border-2 after:border-dashed after:border-line-strong after:text-xs after:text-fg-subtle after:content-['Drop_here'] has-[empty-tortilla-reorder-item]:after:hidden",
  },
  render: (args) =>
    board(args, {
      root: 'grid grid-cols-[repeat(2,minmax(0,13rem))] gap-4 text-sm text-fg',
      column: 'flex flex-col gap-2 rounded-xl bg-muted p-3',
      header: 'flex items-center justify-between px-1',
      title: 'text-xs font-semibold uppercase tracking-widest text-fg-muted',
      hint: 'col-span-full text-xs text-fg-subtle',
      item: 'flex items-center gap-2 rounded-lg bg-surface py-2 ps-1 pe-2 shadow-sm ring-1 ring-line motion-safe:transition data-[state=dragging]:scale-[1.02] data-[state=dragging]:opacity-60 data-[state=dragging]:shadow-lg data-[state=dragging]:ring-accent data-[state=drag-over]:shadow-[0_-2px_0_0_var(--color-accent)]',
      handle:
        'flex h-7 w-7 cursor-grab items-center justify-center rounded-md text-fg-subtle hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:h-4 [&_svg]:w-4',
      content: 'flex-1 text-sm',
    }),
  play: inTestRunner(betweenListsPlay),
};

export const CSSBetweenLists: Story = {
  name: 'CSS — Between lists',
  parameters: { tailwind: false },
  args: { group: 'playlist', ariaLabel: 'Todo' },
  render: (args) => html`${BOARD_CSS}${board(args, { root: 'ro-css' })}`,
  play: inTestRunner(betweenListsPlay),
};

/**
 * `moveButtons`: four tap targets per item — up, down, to top, to bottom — for a pointer user
 * who cannot drag (WCAG 2.5.7). Separate from the drag and the handle; disabled at the ends.
 */
export const MoveButtons: Story = {
  name: 'Move buttons',
  args: { moveButtons: true },
  render: (args) => render(args),
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Move Intro up' })).toBeDisabled();
    await userEvent.click(canvas.getByRole('button', { name: 'Move Intro to bottom' }));
    await waitFor(() =>
      expect(order(canvasElement)).toEqual(['verse', 'chorus', 'bridge', 'intro']),
    );
    expect(args.onEmptyTortillaReorderChange).toHaveBeenCalledTimes(1);
  }),
};
