import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Overlay/FloatingPanel',
  component: 'empty-tortilla-floating-panel',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    heading: 'Inspector',
    x: 24,
    y: 24,
    width: 320,
    height: 240,
    minWidth: 160,
    minHeight: 120,
    strategy: 'fixed',
    boundary: 'viewport',
    keyboardStep: 10,
    movable: true,
    resizable: true,
    closeOnEscape: true,
    hideCloseButton: false,
    closeLabel: 'Close panel',
    moveHandleLabel: 'Move panel',
    resizeHandleLabel: 'Resize panel',
    moveAnnouncement: 'Panel at {x}, {y}',
    resizeAnnouncement: 'Panel {width} by {height}',
    stepControls: false,
    stepControlsLabel: 'Move and resize',
    moveLeftLabel: 'Move left',
    moveUpLabel: 'Move up',
    moveDownLabel: 'Move down',
    moveRightLabel: 'Move right',
    narrowerLabel: 'Narrower',
    widerLabel: 'Wider',
    shorterLabel: 'Shorter',
    tallerLabel: 'Taller',
    onEmptyTortillaFloatingPanelOpen: fn(),
    onEmptyTortillaFloatingPanelClose: fn(),
    onEmptyTortillaFloatingPanelMove: fn(),
    onEmptyTortillaFloatingPanelResize: fn(),
    onEmptyTortillaFloatingPanelChange: fn(),
  },
  argTypes: {
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    open: { control: 'boolean' },
    defaultOpen: { control: 'boolean' },
    x: { control: 'number' },
    y: { control: 'number' },
    width: { control: 'number' },
    height: { control: 'number' },
    minWidth: { control: 'number' },
    minHeight: { control: 'number' },
    maxWidth: { control: 'number' },
    maxHeight: { control: 'number' },
    strategy: { control: 'inline-radio', options: ['fixed', 'absolute'] },
    boundary: { control: 'inline-radio', options: ['viewport', 'none'] },
    keyboardStep: { control: 'number' },
    movable: { control: 'boolean' },
    resizable: { control: 'boolean' },
    stepControls: { control: 'boolean' },
    stepControlsLabel: { control: 'text' },
    moveLeftLabel: { control: 'text' },
    moveUpLabel: { control: 'text' },
    moveDownLabel: { control: 'text' },
    moveRightLabel: { control: 'text' },
    narrowerLabel: { control: 'text' },
    widerLabel: { control: 'text' },
    shorterLabel: { control: 'text' },
    tallerLabel: { control: 'text' },
    closeOnEscape: { control: 'boolean' },
    zIndex: { control: 'number' },
    heading: { control: 'text' },
    label: { control: 'text' },
    hideCloseButton: { control: 'boolean' },
    closeLabel: { control: 'text' },
    moveHandleLabel: { control: 'text' },
    resizeHandleLabel: { control: 'text' },
    moveAnnouncement: { control: 'text' },
    resizeAnnouncement: { control: 'text' },
    locale: { control: 'text' },
    panelClass: { control: 'text' },
    headerClass: { control: 'text' },
    titleClass: { control: 'text' },
    moveHandleClass: { control: 'text' },
    closeButtonClass: { control: 'text' },
    bodyClass: { control: 'text' },
    footerClass: { control: 'text' },
    resizeHandleClass: { control: 'text' },
    stepControlsClass: { control: 'text' },
    stepControlClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderPanel = (args: Record<string, any>, slot: ReturnType<typeof html>) => html`
  <empty-tortilla-floating-panel
    .live=${args.live ?? 'polite'}
    .open=${args.open}
    .defaultOpen=${args.defaultOpen}
    .x=${args.x ?? 24}
    .y=${args.y ?? 24}
    .width=${args.width ?? 320}
    .height=${args.height ?? 240}
    .minWidth=${args.minWidth ?? 160}
    .minHeight=${args.minHeight ?? 120}
    .maxWidth=${args.maxWidth}
    .maxHeight=${args.maxHeight}
    .strategy=${args.strategy ?? 'fixed'}
    .boundary=${args.boundary ?? 'viewport'}
    .keyboardStep=${args.keyboardStep ?? 10}
    .movable=${args.movable ?? true}
    .resizable=${args.resizable ?? true}
    .stepControls=${Boolean(args.stepControls)}
    .stepControlsLabel=${args.stepControlsLabel ?? 'Move and resize'}
    .moveLeftLabel=${args.moveLeftLabel ?? 'Move left'}
    .moveUpLabel=${args.moveUpLabel ?? 'Move up'}
    .moveDownLabel=${args.moveDownLabel ?? 'Move down'}
    .moveRightLabel=${args.moveRightLabel ?? 'Move right'}
    .narrowerLabel=${args.narrowerLabel ?? 'Narrower'}
    .widerLabel=${args.widerLabel ?? 'Wider'}
    .shorterLabel=${args.shorterLabel ?? 'Shorter'}
    .tallerLabel=${args.tallerLabel ?? 'Taller'}
    .closeOnEscape=${args.closeOnEscape ?? true}
    .zIndex=${args.zIndex}
    .heading=${args.heading}
    .label=${args.label}
    ?hide-close-button=${Boolean(args.hideCloseButton)}
    .closeLabel=${args.closeLabel ?? 'Close panel'}
    .moveHandleLabel=${args.moveHandleLabel ?? 'Move panel'}
    .resizeHandleLabel=${args.resizeHandleLabel ?? 'Resize panel'}
    .moveAnnouncement=${args.moveAnnouncement ?? 'Panel at {x}, {y}'}
    .resizeAnnouncement=${args.resizeAnnouncement ?? 'Panel {width} by {height}'}
    .locale=${args.locale}
    .panelClass=${args.panelClass}
    .headerClass=${args.headerClass}
    .titleClass=${args.titleClass}
    .moveHandleClass=${args.moveHandleClass}
    .closeButtonClass=${args.closeButtonClass}
    .bodyClass=${args.bodyClass}
    .footerClass=${args.footerClass}
    .resizeHandleClass=${args.resizeHandleClass}
    .stepControlsClass=${args.stepControlsClass}
    .stepControlClass=${args.stepControlClass}
    @emptyTortillaFloatingPanelOpen=${args.onEmptyTortillaFloatingPanelOpen}
    @emptyTortillaFloatingPanelClose=${args.onEmptyTortillaFloatingPanelClose}
    @emptyTortillaFloatingPanelMove=${args.onEmptyTortillaFloatingPanelMove}
    @emptyTortillaFloatingPanelResize=${args.onEmptyTortillaFloatingPanelResize}
    @emptyTortillaFloatingPanelChange=${args.onEmptyTortillaFloatingPanelChange}
    >${slot}</empty-tortilla-floating-panel
  >
`;

const BODY = html`
  <button slot="trigger" type="button">Open inspector</button>
  <p>Drag the header or its grip to move the panel; drag an edge or corner to resize it.</p>
  <p>With the keyboard: Tab to the move handle or the corner handle and use the arrow keys.</p>
  <div slot="footer"><button type="button">Apply</button></div>
`;

/** Opens the panel, moves it with the keyboard and checks the box followed. */
const play = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const panel = canvasElement.querySelector<HTMLElement>('[data-part="panel"]')!;
  // Closed is the panel's `data-state`: `hidden` is on the dialog's overlay around it.
  const startsClosed = panel.dataset.state !== 'open';
  if (startsClosed) await userEvent.click(canvas.getByText('Open inspector'));
  await waitFor(() => expect(panel).toHaveAttribute('data-state', 'open'));
  await waitFor(() => expect(panel).toBeVisible());
  // Opening is announced; a panel that starts open (`defaultOpen`) says nothing on load.
  if (startsClosed) expect(args.onEmptyTortillaFloatingPanelOpen).toHaveBeenCalledOnce();
  const before = panel.style.left;
  const handle = canvasElement.querySelector<HTMLElement>('[data-part="move-handle"]')!;
  handle.focus();
  await userEvent.keyboard('{ArrowRight}');
  await waitFor(() => expect(panel.style.left).not.toBe(before));
  expect(args.onEmptyTortillaFloatingPanelChange).toHaveBeenCalled();
};

// Minimal geometry so the plain behaviour stories below can be operated with a pointer: the
// edge handles need a size. The Default goes without it.
const BASE_CSS = html`<style>
  .fp-base [data-part='panel'] {
    background: var(--demo-surface);
    border: 1px solid var(--demo-line-strong);
    box-sizing: border-box;
  }
  .fp-base [data-part='header'] {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px 8px;
    background: var(--demo-muted);
    cursor: move;
  }
  .fp-base [data-part='move-handle'] {
    cursor: move;
  }
  .fp-base [data-part='title'] {
    flex: 1;
    margin: 0;
    font-size: 14px;
  }
  .fp-base [data-part='body'] {
    padding: 8px;
  }
  .fp-base [data-part='resize-handle'] {
    position: absolute;
    width: 10px;
    height: 10px;
  }
  .fp-base [data-edge='n'] {
    top: -5px;
    left: 5px;
    right: 5px;
    width: auto;
    cursor: ns-resize;
  }
  .fp-base [data-edge='s'] {
    bottom: -5px;
    left: 5px;
    right: 5px;
    width: auto;
    cursor: ns-resize;
  }
  .fp-base [data-edge='e'] {
    right: -5px;
    top: 5px;
    bottom: 5px;
    height: auto;
    cursor: ew-resize;
  }
  .fp-base [data-edge='w'] {
    left: -5px;
    top: 5px;
    bottom: 5px;
    height: auto;
    cursor: ew-resize;
  }
  .fp-base [data-edge='nw'] {
    top: -5px;
    left: -5px;
    cursor: nwse-resize;
  }
  .fp-base [data-edge='se'] {
    bottom: -5px;
    right: -5px;
    cursor: nwse-resize;
    border: 0;
    padding: 0;
    background: transparent;
  }
  .fp-base [data-edge='ne'] {
    top: -5px;
    right: -5px;
    cursor: nesw-resize;
  }
  .fp-base [data-edge='sw'] {
    bottom: -5px;
    left: -5px;
    cursor: nesw-resize;
  }
</style>`;

/**
 * Bare by design: the trigger and, once open, a fixed-position panel with a header, the body
 * and the footer, no classes and no stylesheet. Drag the header to move it. The edge handles
 * have no size bare, so resize with the arrow keys on the corner button, or turn on
 * `stepControls`.
 */
export const Default: Story = {
  render: (args) => renderPanel(args, BODY),
  play: inTestRunner(play),
};

/** With `resizable` off no resize handles are rendered: the panel keeps its own size and only moves. */
export const FixedSize: Story = {
  name: 'Fixed size (not resizable)',
  args: { resizable: false, heading: 'Now playing', width: 280, height: 120 },
  render: (args) =>
    html`${BASE_CSS}
      <div class="fp-base">
        ${renderPanel(
          args,
          html`
            <button slot="trigger" type="button">Open player</button>
            <p style="margin: 0;">
              Moves only: drag the header, or use the arrow keys on its move handle.
            </p>
          `,
        )}
      </div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByText('Open player'));
    expect(canvasElement.querySelectorAll('[data-part="resize-handle"]').length).toBe(0);
  }),
};

/**
 * `strategy="absolute"` positions the panel against its nearest positioned ancestor, the striped
 * box, so a drag stops at the box's edges. It starts open; after a close, "Show panel" brings it
 * back.
 */
export const Absolute: Story = {
  name: 'Absolute (inside a container)',
  args: { strategy: 'absolute', x: 20, y: 20, width: 240, height: 160, defaultOpen: true },
  render: (args) => html`
    ${BASE_CSS}
    <div
      class="fp-base"
      style="position: relative; height: 360px; background: repeating-linear-gradient(45deg, var(--demo-subtle) 0 12px, var(--demo-muted) 12px 24px);"
    >
      ${renderPanel(
        args,
        html`
          <button slot="trigger" type="button">Show panel</button>
          <p>Bounded by this container: a drag stops at its edges.</p>
        `,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const panel = canvasElement.querySelector<HTMLElement>('[data-part="panel"]')!;
    await waitFor(() => expect(panel).not.toHaveAttribute('hidden'));
    expect(panel.style.position).toBe('absolute');
  }),
};

/**
 * The close glyph the styled panels slot in: a 16px stroke icon in a block box, so it centres
 * in its square button (the default text glyph sits on the text baseline instead).
 */
const CLOSE_ICON = html`<svg
  slot="close-icon"
  aria-hidden="true"
  viewBox="0 0 16 16"
  width="16"
  height="16"
  fill="none"
  stroke="currentColor"
  stroke-width="1.5"
  stroke-linecap="round"
  style="display:block"
>
  <path d="M4 4l8 8M12 4l-8 8" />
</svg>`;

/** Where the styled panels open: under their trigger, which they would otherwise cover. */
const STYLED_AT = { x: 16, y: 64 };

/**
 * The Tailwind look every styled panel shares: header, handles, body, footer. The header's
 * square buttons are 32px with an inset focus ring (the panel clips what lies outside it), and
 * the corner handle sits inside the panel's rounded corner, so its ring is never cut off.
 */
const FP_TW = {
  panelClass:
    'flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[dragging=true]:border-accent data-[resizing=true]:border-accent',
  headerClass:
    'flex cursor-move select-none items-center gap-1 border-b border-line bg-subtle px-2 py-1',
  // The grip: it drags like the header (same cursor, no button hover) and is the Tab stop for
  // moving with the arrow keys.
  moveHandleClass:
    'grid size-8 shrink-0 cursor-move place-items-center rounded-md text-fg-subtle hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&_svg]:block [&_svg]:size-4',
  titleClass: 'm-0 min-w-0 flex-1 truncate text-sm/5 font-semibold text-fg',
  closeButtonClass:
    'grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-fg-subtle hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
  bodyClass: 'flex-1 overflow-auto p-3 text-sm text-fg-muted',
  footerClass: 'flex justify-end gap-2 border-t border-line py-2 pl-3 pr-6 empty:hidden',
  resizeHandleClass:
    'absolute data-[edge=n]:inset-x-2 data-[edge=n]:-top-1 data-[edge=n]:h-2 data-[edge=n]:cursor-ns-resize data-[edge=s]:inset-x-2 data-[edge=s]:-bottom-1 data-[edge=s]:h-2 data-[edge=s]:cursor-ns-resize data-[edge=e]:inset-y-2 data-[edge=e]:-right-1 data-[edge=e]:w-2 data-[edge=e]:cursor-ew-resize data-[edge=w]:inset-y-2 data-[edge=w]:-left-1 data-[edge=w]:w-2 data-[edge=w]:cursor-ew-resize data-[edge=ne]:-top-1 data-[edge=ne]:-right-1 data-[edge=ne]:h-3 data-[edge=ne]:w-3 data-[edge=ne]:cursor-nesw-resize data-[edge=nw]:-top-1 data-[edge=nw]:-left-1 data-[edge=nw]:h-3 data-[edge=nw]:w-3 data-[edge=nw]:cursor-nwse-resize data-[edge=sw]:-bottom-1 data-[edge=sw]:-left-1 data-[edge=sw]:h-3 data-[edge=sw]:w-3 data-[edge=sw]:cursor-nesw-resize data-[edge=se]:bottom-0 data-[edge=se]:right-0 data-[edge=se]:h-4 data-[edge=se]:w-4 data-[edge=se]:cursor-nwse-resize data-[edge=se]:rounded-tl-sm data-[edge=se]:rounded-br-[calc(var(--demo-radius-xl)-1px)] data-[edge=se]:border-0 data-[edge=se]:bg-transparent data-[edge=se]:p-0 data-[edge=se]:focus-visible:bg-accent-soft data-[edge=se]:focus-visible:outline-2 data-[edge=se]:focus-visible:-outline-offset-2 data-[edge=se]:focus-visible:outline-ring',
};

/** The footer's action: a compact 32px button, the same in both twins. */
const TW_FOOTER_BUTTON =
  'inline-flex h-8 items-center justify-center rounded-md bg-accent px-2.5 text-[13px]/5 font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/** The trigger that opens a styled panel: a 36px button. */
const TW_TRIGGER =
  'inline-flex h-9 items-center justify-center rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { ...FP_TW, ...STYLED_AT },
  render: (args) =>
    renderPanel(
      args,
      html`
        <button slot="trigger" type="button" class=${TW_TRIGGER}>Open inspector</button>
        ${CLOSE_ICON}
        <p class="mb-2">
          Drag the header or its grip to move the panel; drag an edge or corner to resize it.
        </p>
        <p>
          With the keyboard: Tab to the move handle or the corner handle and use the arrow keys.
        </p>
        <div slot="footer" class="contents">
          <button type="button" class=${TW_FOOTER_BUTTON}>Apply</button>
        </div>
      `,
    ),
  play: inTestRunner(play),
};

/** The CSS look every styled panel shares, scoped under `.fp-css`. */
const FP_CSS = html`
  <style>
    .fp-css {
      font-family: ui-sans-serif, system-ui, sans-serif;
    }
    .fp-css [data-part='panel'] {
      display: flex;
      flex-direction: column;
      overflow: hidden;
      border-radius: var(--demo-radius-xl);
      border: 1px solid var(--demo-line);
      background: var(--demo-surface);
      box-shadow: var(--demo-shadow-lg);
      box-sizing: border-box;
    }
    /* The panel takes focus when it opens: the same ring as every control. */
    .fp-css [data-part='panel']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    .fp-css [data-part='move-handle'] svg,
    .fp-css [data-part='close-button'] svg {
      display: block;
      width: 16px;
      height: 16px;
    }
    .fp-css [data-part='panel'][data-dragging='true'],
    .fp-css [data-part='panel'][data-resizing='true'] {
      border-color: var(--demo-accent);
    }
    .fp-css [data-part='header'] {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 4px 8px;
      border-bottom: 1px solid var(--demo-line);
      background: var(--demo-subtle);
      cursor: move;
      user-select: none;
    }
    /* Square 32px buttons; their focus ring is inset, as the panel clips what lies outside it. */
    .fp-css [data-part='move-handle'],
    .fp-css [data-part='close-button'] {
      display: grid;
      flex-shrink: 0;
      place-items: center;
      box-sizing: border-box;
      width: 32px;
      height: 32px;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: var(--demo-radius);
      background: transparent;
      color: var(--demo-fg-subtle);
      font: inherit;
      cursor: pointer;
    }
    /* The grip drags like the header (same cursor, no button hover); it is also the Tab stop
       for moving with the arrow keys. */
    .fp-css [data-part='move-handle'] {
      cursor: move;
    }
    .fp-css [data-part='move-handle']:hover {
      color: var(--demo-fg);
    }
    .fp-css [data-part='close-button']:hover {
      background: var(--demo-muted);
      color: var(--demo-fg);
    }
    .fp-css [data-part='move-handle']:focus-visible,
    .fp-css [data-part='close-button']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: -2px;
    }
    /* Inset: the panel clips what lies outside it. */
    .fp-css [data-part='resize-handle']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: -2px;
    }
    .fp-css [data-part='title'] {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      margin: 0;
      font-size: 14px;
      font-weight: 600;
      line-height: 20px;
      color: var(--demo-fg);
    }
    .fp-css [data-part='body'] {
      flex: 1;
      overflow: auto;
      padding: 12px;
      font-size: 14px;
      line-height: 20px;
      color: var(--demo-fg-muted);
    }
    .fp-css [data-part='body'] p {
      margin: 0 0 8px;
    }
    .fp-css [data-part='body'] p:last-child {
      margin-bottom: 0;
    }
    .fp-css [data-part='footer'] {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      /* Physical, like the panel's geometry: the corner handle is bottom-right in RTL too. */
      padding: 8px 24px 8px 12px;
      border-top: 1px solid var(--demo-line);
    }
    .fp-css [data-part='footer']:empty {
      display: none;
    }
    /* The footer's action is a compact 32px button; the trigger a 36px one. */
    .fp-css [data-part='footer'] button,
    .fp-css [slot='trigger'] {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      height: 32px;
      margin: 0;
      border: 0;
      border-radius: var(--demo-radius);
      padding: 0 10px;
      font: inherit;
      font-size: 13px;
      font-weight: 500;
      line-height: 20px;
      color: var(--demo-on-accent);
      background: var(--demo-accent);
      cursor: pointer;
    }
    .fp-css [slot='trigger'] {
      height: 36px;
      padding: 0 12px;
      font-size: 14px;
    }
    .fp-css [data-part='footer'] button:hover,
    .fp-css [slot='trigger']:hover {
      background: var(--demo-accent-hover);
    }
    .fp-css [data-part='footer'] button:focus-visible,
    .fp-css [slot='trigger']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    /* The eight handles: thin strips on the sides, squares on the corners. */
    .fp-css [data-part='resize-handle'] {
      position: absolute;
      border: 0;
      padding: 0;
      background: transparent;
    }
    .fp-css [data-edge='n'],
    .fp-css [data-edge='s'] {
      left: 8px;
      right: 8px;
      height: 8px;
      cursor: ns-resize;
    }
    .fp-css [data-edge='n'] {
      top: -4px;
    }
    .fp-css [data-edge='s'] {
      bottom: -4px;
    }
    .fp-css [data-edge='e'],
    .fp-css [data-edge='w'] {
      top: 8px;
      bottom: 8px;
      width: 8px;
      cursor: ew-resize;
    }
    .fp-css [data-edge='e'] {
      right: -4px;
    }
    .fp-css [data-edge='w'] {
      left: -4px;
    }
    .fp-css [data-edge='ne'],
    .fp-css [data-edge='nw'],
    .fp-css [data-edge='se'],
    .fp-css [data-edge='sw'] {
      width: 12px;
      height: 12px;
    }
    .fp-css [data-edge='ne'] {
      top: -4px;
      right: -4px;
      cursor: nesw-resize;
    }
    .fp-css [data-edge='nw'] {
      top: -4px;
      left: -4px;
      cursor: nwse-resize;
    }
    .fp-css [data-edge='sw'] {
      bottom: -4px;
      left: -4px;
      cursor: nesw-resize;
    }
    /* The corner handle sits inside the panel's rounded corner (its own corner follows the
       curve), so its inset ring is never cut off. */
    .fp-css [data-edge='se'] {
      bottom: 0;
      right: 0;
      width: 16px;
      height: 16px;
      cursor: nwse-resize;
      border-radius: var(--demo-radius-sm) 0 calc(var(--demo-radius-xl) - 1px) 0;
    }
    .fp-css [data-edge='se']:focus-visible {
      background: var(--demo-accent-soft);
    }
  </style>
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { ...STYLED_AT },
  render: (args) => html`
    ${FP_CSS}
    <div class="fp-css">${renderPanel(args, html`${BODY}${CLOSE_ICON}`)}</div>
  `,
  play: inTestRunner(play),
};

// ── Inside a container (strategy="absolute") ───────────────────────────────
// A layers palette over a design canvas: positioned against the canvas, not the viewport, so a
// drag or a keyboard move stops at the canvas edges and the panel scrolls away with the page.
// It starts open (`defaultOpen`); the toolbar button brings it back after a close.

const LAYERS = [
  { kind: 'Txt', name: 'Headline', current: true },
  { kind: 'Img', name: 'Hero photo', current: false },
  { kind: 'Btn', name: 'Call to action', current: false },
  { kind: 'Bg', name: 'Background', current: false },
];

const boardPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const panel = canvasElement.querySelector<HTMLElement>('[data-part="panel"]')!;
  await waitFor(() => expect(panel).not.toHaveAttribute('hidden'));
  expect(panel.style.position).toBe('absolute');
  // Shift+Left moves 100 px: the canvas edge stops it at 0.
  canvasElement.querySelector<HTMLElement>('[data-part="move-handle"]')!.focus();
  await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}');
  await waitFor(() => expect(panel.style.left).toBe('0px'));
};

const board = (
  args: Record<string, any>,
  c: {
    board: string;
    trigger: string;
    artboard: string;
    list: string;
    item: string;
    current: string;
    idle: string;
    kind: string;
  },
) => html`
  <div class=${c.board}>
    <div class=${c.artboard} aria-hidden="true">Spring sale</div>
    ${renderPanel(
      args,
      html`
        <button slot="trigger" type="button" class=${c.trigger}>Layers</button>
        ${CLOSE_ICON}
        <ul class=${c.list}>
          ${LAYERS.map(
            (l) => html`
              <li class=${`${c.item} ${l.current ? c.current : c.idle}`}>
                <span class=${c.kind} aria-hidden="true">${l.kind}</span>${l.name}
              </li>
            `,
          )}
        </ul>
      `,
    )}
  </div>
`;

const BOARD_ARGS = {
  strategy: 'absolute',
  defaultOpen: true,
  x: 12,
  y: 60,
  width: 224,
  height: 220,
  minWidth: 180,
  minHeight: 140,
  heading: 'Layers',
  closeLabel: 'Close layers',
  moveHandleLabel: 'Move layers panel',
  resizeHandleLabel: 'Resize layers panel',
};

export const TailwindInContainer: Story = {
  name: 'Tailwind — In a container',
  parameters: { tailwind: true },
  args: { ...FP_TW, ...BOARD_ARGS },
  render: (args) =>
    board(args, {
      board:
        'relative flex h-[360px] max-w-xl flex-col items-start overflow-hidden rounded-lg border border-line bg-subtle p-3 font-sans',
      trigger:
        'inline-flex h-9 items-center justify-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      artboard:
        'absolute end-6 top-1/2 grid h-48 w-40 -translate-y-1/2 place-items-center rounded-md border border-dashed border-line-strong bg-surface text-sm text-fg-subtle',
      list: 'm-0 flex list-none flex-col gap-0.5 p-0',
      item: 'flex items-center gap-2 rounded-md px-2 py-1.5 text-sm',
      current: 'bg-accent-soft font-semibold text-accent-fg',
      idle: 'text-fg',
      kind: 'w-8 shrink-0 text-xs font-medium text-fg-subtle',
    }),
  play: inTestRunner(boardPlay),
};

export const CSSInContainer: Story = {
  name: 'CSS — In a container',
  parameters: { tailwind: false },
  args: { ...BOARD_ARGS },
  render: (args) => html`
    ${FP_CSS}
    <style>
      .fp-board {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        box-sizing: border-box;
        height: 360px;
        max-width: 36rem;
        overflow: hidden;
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
      }
      .fp-board [slot='trigger'] {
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
      .fp-board [slot='trigger']:hover {
        background: var(--demo-muted);
      }
      .fp-board .fp-artboard {
        position: absolute;
        inset-inline-end: 24px;
        top: 50%;
        display: grid;
        place-items: center;
        box-sizing: border-box;
        width: 160px;
        height: 192px;
        transform: translateY(-50%);
        border: 1px dashed var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-subtle);
      }
      .fp-board ul {
        display: flex;
        flex-direction: column;
        gap: 2px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .fp-board li {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 8px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .fp-board li.fp-current {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 600;
      }
      .fp-board .fp-kind {
        flex-shrink: 0;
        width: 32px;
        font-size: 12px;
        font-weight: 500;
        color: var(--demo-fg-subtle);
      }
    </style>
    <div class="fp-css">
      ${board(args, {
        board: 'fp-board',
        trigger: '',
        artboard: 'fp-artboard',
        list: '',
        item: '',
        current: 'fp-current',
        idle: '',
        kind: 'fp-kind',
      })}
    </div>
  `,
  play: inTestRunner(boardPlay),
};

// ── Fixed size: a mini player (resizable={false}) ──────────────────────────
// A compact window that only moves: no resize handles are rendered at all, so the panel has a
// size of its own design and the footer needs no room for the corner handle.

const PLAYER_ICON = {
  prev: html`<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
    <path d="M3 3h2v10H3zM13 3v10L6 8z" />
  </svg>`,
  pause: html`<svg
    aria-hidden="true"
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="currentColor"
  >
    <path d="M4 3h3v10H4zM9 3h3v10H9z" />
  </svg>`,
  next: html`<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
    <path d="M11 3h2v10h-2zM3 3v10l7-5z" />
  </svg>`,
};

const playerPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'Open player' }));
  const panel = await waitFor(() => canvas.getByRole('dialog', { name: 'Now playing' }));
  await waitFor(() => expect(panel).toBeVisible());
  expect(panel.querySelectorAll('[data-part="resize-handle"]')).toHaveLength(0);
  expect(canvas.getByRole('button', { name: 'Pause' })).toBeVisible();
};

const player = (
  args: Record<string, any>,
  c: {
    trigger: string;
    track: string;
    artist: string;
    bar: string;
    fill: string;
    times: string;
    btn: string;
    main: string;
  },
) =>
  renderPanel(
    args,
    html`
      <button slot="trigger" type="button" aria-haspopup="dialog" class=${c.trigger}>
        Open player
      </button>
      ${CLOSE_ICON}
      <div class=${c.track}>Weightless</div>
      <div class=${c.artist}>Marconi Union</div>
      <div class=${c.bar} aria-hidden="true"><div class=${c.fill}></div></div>
      <div class=${c.times}><span>1:24</span><span>3:30</span></div>
      <div slot="footer" class="fp-player-controls">
        <button type="button" class=${c.btn} aria-label="Previous track">
          ${PLAYER_ICON.prev}
        </button>
        <button type="button" class=${c.main} aria-label="Pause">${PLAYER_ICON.pause}</button>
        <button type="button" class=${c.btn} aria-label="Next track">${PLAYER_ICON.next}</button>
      </div>
    `,
  );

const PLAYER_ARGS = {
  resizable: false,
  heading: 'Now playing',
  ...STYLED_AT,
  width: 288,
  height: 196,
  closeLabel: 'Close player',
  moveHandleLabel: 'Move player',
};

export const TailwindMiniPlayer: Story = {
  name: 'Tailwind — Mini player',
  parameters: { tailwind: true },
  args: {
    ...FP_TW,
    ...PLAYER_ARGS,
    bodyClass: 'flex-1 overflow-auto px-4 pb-2 pt-3 text-sm',
    footerClass:
      'border-t border-line px-3 py-2 [&_.fp-player-controls]:flex [&_.fp-player-controls]:items-center [&_.fp-player-controls]:justify-center [&_.fp-player-controls]:gap-3',
  },
  render: (args) =>
    player(args, {
      trigger: TW_TRIGGER,
      track: 'truncate font-semibold text-fg',
      artist: 'truncate text-xs text-fg-subtle',
      bar: 'mt-3 h-1 overflow-hidden rounded-full bg-muted',
      fill: 'h-full w-2/5 rounded-full bg-accent',
      times: 'mt-1 flex justify-between text-xs tabular-nums text-fg-subtle',
      btn: 'grid h-8 w-8 cursor-pointer place-items-center rounded-full text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      main: 'grid h-10 w-10 cursor-pointer place-items-center rounded-full bg-accent text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    }),
  play: inTestRunner(playerPlay),
};

export const CSSMiniPlayer: Story = {
  name: 'CSS — Mini player',
  parameters: { tailwind: false },
  args: { ...PLAYER_ARGS },
  render: (args) => html`
    ${FP_CSS}
    <style>
      .fp-player [data-part='body'] {
        padding: 12px 16px 8px;
      }
      .fp-player .fp-track,
      .fp-player .fp-artist {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .fp-player .fp-track {
        font-weight: 600;
        color: var(--demo-fg);
      }
      .fp-player .fp-artist {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .fp-player .fp-bar {
        height: 4px;
        margin-top: 12px;
        overflow: hidden;
        border-radius: 9999px;
        background: var(--demo-muted);
      }
      .fp-player .fp-fill {
        width: 40%;
        height: 100%;
        border-radius: 9999px;
        background: var(--demo-accent);
      }
      .fp-player .fp-times {
        display: flex;
        justify-content: space-between;
        margin-top: 4px;
        font-size: 12px;
        line-height: 16px;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg-subtle);
      }
      .fp-player [data-part='footer'] {
        display: block;
        padding: 8px 12px;
      }
      .fp-player .fp-player-controls {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 12px;
      }
      .fp-player .fp-player-controls button {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 9999px;
        background: transparent;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .fp-player .fp-player-controls button:hover {
        background: var(--demo-muted);
      }
      .fp-player .fp-player-controls .fp-main {
        width: 40px;
        height: 40px;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .fp-player .fp-player-controls .fp-main:hover {
        background: var(--demo-accent-hover);
      }
      .fp-player .fp-player-controls button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="fp-css fp-player">
      ${player(args, {
        trigger: '',
        track: 'fp-track',
        artist: 'fp-artist',
        bar: 'fp-bar',
        fill: 'fp-fill',
        times: 'fp-times',
        btn: '',
        main: 'fp-main',
      })}
    </div>
  `,
  play: inTestRunner(playerPlay),
};
