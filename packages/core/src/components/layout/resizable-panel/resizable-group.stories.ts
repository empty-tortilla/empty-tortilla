import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner, themeColor } from '../../../story-utils';

/**
 * Geometry only — sizes and cursors, no colour. A split pane with no height and
 * a zero-width handle has nothing to drag, so this much is structure rather than
 * styling; the look lives in the Tailwind/CSS pair at the bottom.
 */
const BASE = html`
  <style>
    .demo {
      width: 700px;
      max-width: 100%;
      height: 320px;
    }
    empty-tortilla-resizable-group {
      width: 100%;
      height: 100%;
    }
    empty-tortilla-resizable-handle {
      flex-shrink: 0;
      outline: 2px solid transparent;
    }
    empty-tortilla-resizable-handle[data-orientation='horizontal'] {
      width: 5px;
      height: 100%;
      cursor: col-resize;
    }
    empty-tortilla-resizable-handle[data-orientation='vertical'] {
      width: 100%;
      height: 5px;
      cursor: row-resize;
    }
  </style>
`;

/**
 * The styled pairs' geometry, on top of BASE: the handle is an 8px strip that overlaps the
 * panels by 4px on each side, so it takes no room of its own (the panels' percentages fill the
 * group exactly) and its hairline sits on their seam. The focus ring is drawn inside the strip,
 * so the frame's rounded clip never cuts it. Plain CSS in both flavours: BASE is unlayered, so a
 * Tailwind width would lose to it.
 */
const STYLED_BASE = html`
  ${BASE}
  <style>
    .split-styled empty-tortilla-resizable-handle {
      position: relative;
      z-index: 1;
    }
    .split-styled empty-tortilla-resizable-handle[data-orientation='horizontal'] {
      width: 8px;
      margin-inline: -4px;
    }
    .split-styled empty-tortilla-resizable-handle[data-orientation='vertical'] {
      height: 8px;
      margin-block: -4px;
    }
  </style>
`;

/**
 * The handle's look, on its separator (`outer-class`): a hairline in the control-edge colour on
 * the seam, accent while hovered, dragged or focused, and an inset ring round the strip.
 */
const TW_HANDLE =
  'relative before:absolute before:inset-0 before:m-auto before:bg-line-strong data-[orientation=horizontal]:before:w-px data-[orientation=vertical]:before:h-px hover:before:bg-accent data-[state=dragging]:before:bg-accent focus-visible:before:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-safe:before:transition-colors';

const TW_EYEBROW = 'text-xs font-medium uppercase tracking-wider text-fg-subtle';
/** The args-bound first panel renders its label as `[data-panel-label]`: give it the eyebrow look. */
const TW_PRIMARY_LABEL =
  '[&_[data-panel-label]]:block [&_[data-panel-label]]:text-xs [&_[data-panel-label]]:font-medium [&_[data-panel-label]]:uppercase [&_[data-panel-label]]:tracking-wider [&_[data-panel-label]]:text-fg-subtle';

/** The same look for the CSS stories, scoped under `.split-styled`. */
const HANDLE_CSS = html`
  <style>
    .split-styled [data-empty-tortilla-component-name='resizable-handle'] {
      position: relative;
    }
    .split-styled [data-empty-tortilla-component-name='resizable-handle']::before {
      content: '';
      position: absolute;
      inset: 0;
      margin: auto;
      background: var(--demo-line-strong);
    }
    .split-styled
      [data-empty-tortilla-component-name='resizable-handle'][data-orientation='horizontal']::before {
      width: 1px;
    }
    .split-styled
      [data-empty-tortilla-component-name='resizable-handle'][data-orientation='vertical']::before {
      height: 1px;
    }
    .split-styled [data-empty-tortilla-component-name='resizable-handle']:hover::before,
    .split-styled
      [data-empty-tortilla-component-name='resizable-handle'][data-state='dragging']::before,
    .split-styled [data-empty-tortilla-component-name='resizable-handle']:focus-visible::before {
      background: var(--demo-accent);
    }
    .split-styled [data-empty-tortilla-component-name='resizable-handle']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: -2px;
    }
    @media (prefers-reduced-motion: no-preference) {
      .split-styled [data-empty-tortilla-component-name='resizable-handle']::before {
        transition: background-color 0.15s;
      }
    }
  </style>
`;

const meta: Meta = {
  title: 'Layout/ResizableGroup',
  component: 'empty-tortilla-resizable-group',
  tags: ['autodocs'],
  args: {
    orientation: 'horizontal',
    resetOnDoubleClick: true,
    collapsible: false,
    collapsedSize: 0,
  },
  argTypes: {
    defaultSize: { control: 'number' },
    minSize: { control: 'number' },
    maxSize: { control: 'number' },
    outerClass: { control: 'text' },
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    resetOnDoubleClick: { control: 'boolean' },
    collapsible: { control: 'boolean' },
    collapsedSize: { control: { type: 'number', min: 0, max: 100 } },
  },
};
export default meta;

type Story = StoryObj;

/**
 * Every story below binds its first/primary panel's props through args so
 * Controls has a real effect; the rest of the group (other panels, handles,
 * orientation) is each story's fixed demo structure — same first-instance
 * pattern used for gallery stories elsewhere.
 */
const renderPrimaryPanel = (
  args: Record<string, any>,
  defaults: { defaultSize: number; minSize?: number; maxSize?: number },
  label: string,
) => html`
  <empty-tortilla-resizable-panel
    .defaultSize=${args.defaultSize ?? defaults.defaultSize}
    .minSize=${args.minSize ?? defaults.minSize}
    .maxSize=${args.maxSize ?? defaults.maxSize}
    ?collapsible=${Boolean(args.collapsible)}
    .collapsedSize=${args.collapsedSize ?? 0}
    .outerClass=${args.outerClass}
  >
    <span data-panel-label>${label}</span>
  </empty-tortilla-resizable-panel>
`;

// ── Default (Sidebar panel props are controllable) ─────────────────────────

/**
 * Bare by design: two panels of plain text with the handle between them. The handle's only
 * content is a "↔" character, which also gives it a width to grab, so nothing here is
 * styled. Drag it, or focus it and use the arrow keys (Shift for bigger steps, Home and End for
 * the limits); double-click it to reset. The sidebar is held between 10 % and 60 %.
 */
export const Default: Story = {
  args: { defaultSize: 25, minSize: 10, maxSize: 60 },
  render: (args) => html`
    <empty-tortilla-resizable-group
      .orientation=${args.orientation ?? 'horizontal'}
      .resetOnDoubleClick=${args.resetOnDoubleClick ?? true}
    >
      ${renderPrimaryPanel(
        args,
        { defaultSize: 25, minSize: 10, maxSize: 60 },
        'Sidebar (controllable)',
      )}
      <empty-tortilla-resizable-handle
        ><span aria-hidden="true">↔</span></empty-tortilla-resizable-handle
      >
      <empty-tortilla-resizable-panel>Main content</empty-tortilla-resizable-panel>
    </empty-tortilla-resizable-group>
  `,
};

/**
 * The same side-by-side split with no `minSize` or `maxSize`: the sidebar drags all the way to
 * either edge. Compare with Vertical, which stacks the panels.
 */
export const Horizontal: Story = {
  args: { defaultSize: 25 },
  render: (args) => html`
    ${BASE}
    <div class="demo">
      <empty-tortilla-resizable-group
        .orientation=${args.orientation ?? 'horizontal'}
        .resetOnDoubleClick=${args.resetOnDoubleClick ?? true}
      >
        ${renderPrimaryPanel(args, { defaultSize: 25 }, 'Sidebar')}
        <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel>
          <span data-panel-label>Main Content</span>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
};

export const Vertical: Story = {
  args: { orientation: 'vertical', defaultSize: 40 },
  render: (args) => html`
    ${BASE}
    <div class="demo">
      <empty-tortilla-resizable-group
        .orientation=${args.orientation ?? 'vertical'}
        .resetOnDoubleClick=${args.resetOnDoubleClick ?? true}
      >
        ${renderPrimaryPanel(args, { defaultSize: 40 }, 'Top')}
        <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel>
          <span data-panel-label>Bottom</span>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
};

export const ThreePanels: Story = {
  args: { defaultSize: 20 },
  render: (args) => html`
    ${BASE}
    <div class="demo">
      <empty-tortilla-resizable-group
        .orientation=${args.orientation ?? 'horizontal'}
        .resetOnDoubleClick=${args.resetOnDoubleClick ?? true}
      >
        ${renderPrimaryPanel(args, { defaultSize: 20 }, 'Files')}
        <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel default-size="55">
          <span data-panel-label>Editor</span>
        </empty-tortilla-resizable-panel>
        <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel>
          <span data-panel-label>Terminal</span>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
};

export const WithConstraints: Story = {
  args: { defaultSize: 30, minSize: 15, maxSize: 50 },
  render: (args) => html`
    ${BASE}
    <div class="demo">
      <empty-tortilla-resizable-group
        .orientation=${args.orientation ?? 'horizontal'}
        .resetOnDoubleClick=${args.resetOnDoubleClick ?? true}
      >
        ${renderPrimaryPanel(
          args,
          { defaultSize: 30, minSize: 15, maxSize: 50 },
          'Sidebar (15%–50%)',
        )}
        <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel min-size="40">
          <span data-panel-label>Main (min 40%)</span>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
};

export const DisabledHandle: Story = {
  args: { defaultSize: 40 },
  render: (args) => html`
    ${BASE}
    <div class="demo">
      <empty-tortilla-resizable-group
        .orientation=${args.orientation ?? 'horizontal'}
        .resetOnDoubleClick=${args.resetOnDoubleClick ?? true}
      >
        ${renderPrimaryPanel(args, { defaultSize: 40 }, 'Left (fixed)')}
        <empty-tortilla-resizable-handle disabled></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel>
          <span data-panel-label>Right (fixed)</span>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
};

export const CustomHandle: Story = {
  args: { defaultSize: 35 },
  render: (args) => html`
    ${BASE}
    <style>
      .grip {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        color: var(--demo-fg-subtle);
        font-size: 10px;
      }
      empty-tortilla-resizable-handle[data-orientation='horizontal'] .grip {
        flex-direction: column;
        gap: 3px;
      }
    </style>
    <div class="demo">
      <empty-tortilla-resizable-group
        .orientation=${args.orientation ?? 'horizontal'}
        .resetOnDoubleClick=${args.resetOnDoubleClick ?? true}
      >
        ${renderPrimaryPanel(args, { defaultSize: 35 }, 'Panel A')}
        <empty-tortilla-resizable-handle>
          <span class="grip">⠿</span>
        </empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel>
          <span data-panel-label>Panel B</span>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
};

/**
 * Setting the split from outside: the buttons call the group's `resizeBy()`, and the readout
 * follows `emptyTortillaResizableGroupChange`. Drag after pressing one and the drag carries on
 * from the size the button set.
 */
export const Controlled: Story = {
  args: { defaultSize: 50 },
  render: (args) => {
    const first = args.defaultSize ?? 50;
    const pct = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 0 });
    const readout = (sizes: number[]) => sizes.map((s) => pct.format(s / 100)).join(' | ');
    const onResize = (e: Event) => {
      const sizes = (e as CustomEvent<number[]>).detail;
      const root = (e.currentTarget as HTMLElement).closest('.controlled-demo');
      const el = root?.querySelector('[data-sizes]');
      if (el) el.textContent = readout(sizes);
    };

    /** Moves the first handle so the first panel ends up at `target` % (within its limits). */
    const setFirst = (target: number) => (e: Event) => {
      const root = (e.currentTarget as HTMLElement).closest('.controlled-demo')!;
      const group = root.querySelector('empty-tortilla-resizable-group') as HTMLElement & {
        resizeBy(handleIndex: number, deltaPct: number): Promise<void>;
      };
      const handle = root.querySelector('empty-tortilla-resizable-handle') as HTMLElement & {
        value?: number;
      };
      void group.resizeBy(0, target - (handle.value ?? first));
    };

    return html`
      ${BASE}
      <style>
        .controlled-demo {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .controlled-actions {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          font-family: system-ui;
          font-size: 14px;
          color: var(--demo-fg-muted);
        }
        .controlled-actions button {
          padding: 4px 12px;
          border: 1px solid var(--demo-line-strong);
          border-radius: var(--demo-radius);
          background: var(--demo-surface);
          color: var(--demo-fg);
          font: inherit;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
        }
        .controlled-actions button:hover {
          background: var(--demo-muted);
        }
        .controlled-actions button:focus-visible {
          outline: 2px solid var(--demo-ring);
          outline-offset: 2px;
        }
        @media (prefers-reduced-motion: no-preference) {
          .controlled-actions button {
            transition: background-color 0.1s;
          }
        }
        .controlled-actions [data-sizes] {
          font-weight: 600;
          color: var(--demo-accent-fg);
        }
      </style>
      <div class="controlled-demo">
        <div class="demo">
          <empty-tortilla-resizable-group
            @emptyTortillaResizableGroupChange=${onResize}
            .orientation=${args.orientation ?? 'horizontal'}
            .resetOnDoubleClick=${args.resetOnDoubleClick ?? true}
          >
            ${renderPrimaryPanel(args, { defaultSize: 50 }, 'Left')}
            <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
            <empty-tortilla-resizable-panel>
              <span data-panel-label>Right</span>
            </empty-tortilla-resizable-panel>
          </empty-tortilla-resizable-group>
        </div>
        <div class="controlled-actions">
          <span>Sizes: <span data-sizes>${readout([first, 100 - first])}</span></span>
          <button type="button" @click=${setFirst(50)}>Set 50/50</button>
          <button type="button" @click=${setFirst(30)}>Set 30/70</button>
        </div>
      </div>
    `;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const readout = canvasElement.querySelector('[data-sizes]')!;
    const first = canvasElement.querySelector<HTMLElement>('empty-tortilla-resizable-panel')!;
    const separator = canvasElement.querySelector<HTMLElement>('[role="separator"]')!;
    await waitFor(() => expect(separator).toHaveAttribute('aria-valuenow', '50'));
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Set 30/70' }));
    await waitFor(() => expect(readout).toHaveTextContent('30% | 70%'));
    expect(first.style.flexBasis).toBe('30%');
    // The group's own sizes moved too: a key press steps on from 30, not from 50.
    separator.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(readout).toHaveTextContent('31% | 69%'));
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// The handle is the part that needs the most attention: it is a real tab stop
// with `role="separator"`, so it needs a visible focus state as well as a hover
// one, or a keyboard user cannot tell which divider the arrows will move.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { defaultSize: 25, minSize: 10, maxSize: 60 },
  render: (args) => html`
    ${STYLED_BASE}
    <div class="demo split-styled overflow-hidden rounded-lg border border-line font-sans">
      <empty-tortilla-resizable-group
        orientation="horizontal"
        .orientation=${args.orientation ?? 'horizontal'}
        .resetOnDoubleClick=${args.resetOnDoubleClick ?? true}
      >
        ${renderPrimaryPanel(
          { ...args, outerClass: 'flex items-center justify-center bg-subtle text-sm text-fg' },
          { defaultSize: 25, minSize: 10, maxSize: 60 },
          'Sidebar',
        )}
        <empty-tortilla-resizable-handle outer-class=${TW_HANDLE}></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel
          outer-class="flex items-center justify-center bg-surface text-sm text-fg"
        >
          <span class="font-semibold text-fg-muted">Content</span>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const separator = canvasElement.querySelector<HTMLElement>('[role="separator"]')!;
    expect(separator.className).toContain('hover:before:bg-accent');
    // A real tab stop, which is why it needs a focus style at all.
    expect(separator.tabIndex).toBe(0);
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { defaultSize: 25, minSize: 10, maxSize: 60 },
  render: (args) => html`
    ${STYLED_BASE} ${HANDLE_CSS}
    <style>
      .rp-demo {
        box-sizing: border-box;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        overflow: hidden;
        font-family: ui-sans-serif, system-ui, sans-serif;
        font-size: 14px;
        line-height: 20px;
      }
      .rp-demo empty-tortilla-resizable-panel {
        background: var(--demo-surface);
        color: var(--demo-fg);
      }
      .rp-demo [data-empty-tortilla-component-name='resizable-panel'] {
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .rp-demo empty-tortilla-resizable-panel:first-of-type {
        background: var(--demo-subtle);
      }
      .rp-demo empty-tortilla-resizable-panel:last-of-type [data-panel-label] {
        font-weight: 600;
        color: var(--demo-fg-muted);
      }
    </style>
    <div class="demo split-styled rp-demo">
      <empty-tortilla-resizable-group
        orientation="horizontal"
        .orientation=${args.orientation ?? 'horizontal'}
        .resetOnDoubleClick=${args.resetOnDoubleClick ?? true}
      >
        ${renderPrimaryPanel(args, { defaultSize: 25, minSize: 10, maxSize: 60 }, 'Sidebar')}
        <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel>
          <span data-panel-label>Content</span>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const separator = canvasElement.querySelector<HTMLElement>('[role="separator"]')!;
    // The idle hairline is the 3:1 control edge of the theme, whichever theme is on.
    expect(getComputedStyle(separator, '::before').backgroundColor).toBe(
      themeColor('--demo-line-strong'),
    );
  }),
};

// ── Collapsible panels ──────────────────────────────────────────────────────
// The sidebar folds to a rail: drag it past halfway below its minimum, press Enter on the
// handle, or use the button (the panel's own `collapse()`/`expand()`). Double-click the handle
// to put both panels back.

const toggleSidebar = async (e: Event) => {
  const group = (e.currentTarget as HTMLElement)
    .closest('.collapse-demo')!
    .querySelector('empty-tortilla-resizable-group')!;
  const sidebar = group.querySelector<
    HTMLElement & { collapse(): Promise<void>; expand(): Promise<void> }
  >('empty-tortilla-resizable-panel')!;
  if (sidebar.getAttribute('data-state') === 'collapsed') await sidebar.expand();
  else await sidebar.collapse();
};

const collapsiblePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const sidebar = canvasElement.querySelector('empty-tortilla-resizable-panel')!;
  const separator = canvasElement.querySelector<HTMLElement>('[role="separator"]')!;
  await waitFor(() => expect(sidebar).toHaveAttribute('data-state', 'expanded'));
  separator.focus();
  await userEvent.keyboard('{Enter}');
  await waitFor(() => expect(sidebar).toHaveAttribute('data-state', 'collapsed'));
  await userEvent.keyboard('{Enter}');
  await waitFor(() => expect(sidebar).toHaveAttribute('data-state', 'expanded'));
};

export const TailwindCollapsible: Story = {
  name: 'Tailwind — Collapsible panels',
  parameters: { tailwind: true },
  args: { defaultSize: 28, minSize: 20, maxSize: 50, collapsible: true, collapsedSize: 6 },
  render: (args) => html`
    ${STYLED_BASE}
    <div
      class="collapse-demo demo split-styled overflow-hidden rounded-lg border border-line font-sans"
    >
      <empty-tortilla-resizable-group
        .orientation=${args.orientation ?? 'horizontal'}
        .resetOnDoubleClick=${args.resetOnDoubleClick ?? true}
      >
        ${renderPrimaryPanel(
          {
            ...args,
            outerClass:
              // The state is on the panel host, the class on its inner element: `[data-state]>&`.
              `block bg-subtle px-4 py-3 text-sm text-fg ${TW_PRIMARY_LABEL} [[data-state=collapsed]>&_[data-panel-label]]:sr-only`,
          },
          { defaultSize: 28, minSize: 20, maxSize: 50 },
          'Explorer',
        )}
        <empty-tortilla-resizable-handle outer-class=${TW_HANDLE}></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel
          outer-class="flex flex-col gap-3 bg-surface px-4 py-3 text-sm text-fg"
        >
          <button
            type="button"
            class="self-start inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-3 font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            @click=${toggleSidebar}
          >
            Toggle sidebar
          </button>
          <p class="m-0 text-fg-muted">
            Drag the divider far left, press Enter on it, or double-click it to reset.
          </p>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
  play: inTestRunner(collapsiblePlay),
};

export const CSSCollapsible: Story = {
  name: 'CSS — Collapsible panels',
  parameters: { tailwind: false },
  args: { defaultSize: 28, minSize: 20, maxSize: 50, collapsible: true, collapsedSize: 6 },
  render: (args) => html`
    ${STYLED_BASE} ${HANDLE_CSS}
    <style>
      .collapse-demo.css {
        box-sizing: border-box;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        overflow: hidden;
        font-family: ui-sans-serif, system-ui, sans-serif;
        font-size: 14px;
        line-height: 20px;
      }
      .collapse-demo.css empty-tortilla-resizable-panel {
        background: var(--demo-surface);
        color: var(--demo-fg);
      }
      .collapse-demo.css empty-tortilla-resizable-panel:first-of-type {
        background: var(--demo-subtle);
      }
      .collapse-demo.css [data-empty-tortilla-component-name='resizable-panel'] {
        display: flex;
        box-sizing: border-box;
      }
      .collapse-demo.css
        empty-tortilla-resizable-panel:first-of-type
        [data-empty-tortilla-component-name='resizable-panel'] {
        display: block;
        padding: 12px 16px;
      }
      .collapse-demo.css [data-panel-label] {
        display: block;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
      .collapse-demo.css
        empty-tortilla-resizable-panel:last-of-type
        [data-empty-tortilla-component-name='resizable-panel'] {
        flex-direction: column;
        gap: 12px;
        padding: 12px 16px;
      }
      .collapse-demo.css empty-tortilla-resizable-panel[data-state='collapsed'] [data-panel-label] {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0 0 0 0);
        white-space: nowrap;
      }
      .collapse-demo.css button {
        align-self: flex-start;
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        height: 36px;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .collapse-demo.css button:hover {
        background: var(--demo-muted);
      }
      .collapse-demo.css button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .collapse-demo.css p {
        margin: 0;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
    </style>
    <div class="collapse-demo css demo split-styled">
      <empty-tortilla-resizable-group
        .orientation=${args.orientation ?? 'horizontal'}
        .resetOnDoubleClick=${args.resetOnDoubleClick ?? true}
      >
        ${renderPrimaryPanel(args, { defaultSize: 28, minSize: 20, maxSize: 50 }, 'Explorer')}
        <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel>
          <button type="button" @click=${toggleSidebar}>Toggle sidebar</button>
          <p>Drag the divider far left, press Enter on it, or double-click it to reset.</p>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
  play: inTestRunner(collapsiblePlay),
};

// ── Styled: vertical and nested (Tailwind / CSS pairs) ─────────────────────
// `orientation="vertical"` stacks the panels and turns the handle into a horizontal bar that
// drags up and down; nesting a vertical group inside a horizontal one's panel gives the
// editor layout (files | editor over terminal). Same look as the pairs above: line-strong
// handle, accent on hover and focus, a ring-coloured outline on the focused separator.

/** The CSS look shared by the vertical and nested CSS stories, scoped under `.rp-pane`. */
const PANE_CSS = html`
  <style>
    .rp-pane {
      box-sizing: border-box;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      overflow: hidden;
      font-family: ui-sans-serif, system-ui, sans-serif;
      font-size: 14px;
      line-height: 20px;
    }
    .rp-pane empty-tortilla-resizable-panel {
      background: var(--demo-surface);
      color: var(--demo-fg);
    }
    .rp-pane empty-tortilla-resizable-panel.well {
      background: var(--demo-subtle);
    }
    .rp-pane [data-empty-tortilla-component-name='resizable-panel'] {
      box-sizing: border-box;
      padding: 12px 16px;
    }
    .rp-pane [data-panel-label],
    .rp-pane .eyebrow {
      display: block;
      margin: 0 0 4px;
      font-size: 12px;
      line-height: 16px;
      font-weight: 500;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--demo-fg-subtle);
    }
    .rp-pane code {
      font-family:
        ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
        monospace;
      font-size: 13px;
      color: var(--demo-fg-muted);
    }
  </style>
`;

const orientationPlay =
  (expected: string[]) =>
  async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const separators = canvasElement.querySelectorAll<HTMLElement>('[role="separator"]');
    // aria-orientation is the separator's own axis: across the group's orientation.
    await waitFor(() =>
      expect(Array.from(separators).map((s) => s.getAttribute('aria-orientation'))).toEqual(
        expected,
      ),
    );
  };

export const TailwindVertical: Story = {
  name: 'Tailwind — Vertical',
  parameters: { tailwind: true },
  args: { orientation: 'vertical', defaultSize: 60, minSize: 25, maxSize: 80 },
  render: (args) => html`
    ${STYLED_BASE}
    <div class="demo split-styled overflow-hidden rounded-lg border border-line font-sans">
      <empty-tortilla-resizable-group
        .orientation=${args.orientation ?? 'vertical'}
        .resetOnDoubleClick=${args.resetOnDoubleClick ?? true}
      >
        ${renderPrimaryPanel(
          { ...args, outerClass: `block bg-surface px-4 py-3 text-sm text-fg ${TW_PRIMARY_LABEL}` },
          { defaultSize: 60, minSize: 25, maxSize: 80 },
          'Preview',
        )}
        <empty-tortilla-resizable-handle
          outer-class=${TW_HANDLE}
          resize-label="Resize preview and console"
        ></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel outer-class="block bg-subtle px-4 py-3 text-sm text-fg">
          <span class="${TW_EYEBROW} mb-1 block">Console</span>
          <code class="font-mono text-[13px] text-fg-muted">Compiled in 412 ms</code>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
  play: inTestRunner(orientationPlay(['horizontal'])),
};

export const CSSVertical: Story = {
  name: 'CSS — Vertical',
  parameters: { tailwind: false },
  args: { orientation: 'vertical', defaultSize: 60, minSize: 25, maxSize: 80 },
  render: (args) => html`
    ${STYLED_BASE} ${HANDLE_CSS} ${PANE_CSS}
    <div class="demo split-styled rp-pane">
      <empty-tortilla-resizable-group
        .orientation=${args.orientation ?? 'vertical'}
        .resetOnDoubleClick=${args.resetOnDoubleClick ?? true}
      >
        ${renderPrimaryPanel(args, { defaultSize: 60, minSize: 25, maxSize: 80 }, 'Preview')}
        <empty-tortilla-resizable-handle
          resize-label="Resize preview and console"
        ></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel class="well">
          <span class="eyebrow">Console</span>
          <code>Compiled in 412 ms</code>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
  play: inTestRunner(orientationPlay(['horizontal'])),
};

export const TailwindNested: Story = {
  name: 'Tailwind — Nested groups',
  parameters: { tailwind: true },
  args: { orientation: 'horizontal', defaultSize: 25, minSize: 15, maxSize: 45 },
  render: (args) => html`
    ${STYLED_BASE}
    <div class="demo split-styled overflow-hidden rounded-lg border border-line font-sans">
      <empty-tortilla-resizable-group
        .orientation=${args.orientation ?? 'horizontal'}
        .resetOnDoubleClick=${args.resetOnDoubleClick ?? true}
      >
        ${renderPrimaryPanel(
          { ...args, outerClass: `block bg-subtle px-4 py-3 text-sm text-fg ${TW_PRIMARY_LABEL}` },
          { defaultSize: 25, minSize: 15, maxSize: 45 },
          'Files',
        )}
        <empty-tortilla-resizable-handle
          outer-class=${TW_HANDLE}
          resize-label="Resize files and editor"
        ></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel>
          <empty-tortilla-resizable-group orientation="vertical">
            <empty-tortilla-resizable-panel
              default-size="65"
              outer-class="block bg-surface px-4 py-3 text-sm text-fg"
            >
              <span class="${TW_EYEBROW} mb-1 block">Editor</span>
              <code class="font-mono text-[13px] text-fg-muted"
                >export const app = createApp();</code
              >
            </empty-tortilla-resizable-panel>
            <empty-tortilla-resizable-handle
              outer-class=${TW_HANDLE}
              resize-label="Resize editor and terminal"
            ></empty-tortilla-resizable-handle>
            <empty-tortilla-resizable-panel outer-class="block bg-subtle px-4 py-3 text-sm text-fg">
              <span class="${TW_EYEBROW} mb-1 block">Terminal</span>
              <code class="font-mono text-[13px] text-fg-muted">$ pnpm dev</code>
            </empty-tortilla-resizable-panel>
          </empty-tortilla-resizable-group>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
  play: inTestRunner(orientationPlay(['vertical', 'horizontal'])),
};

export const CSSNested: Story = {
  name: 'CSS — Nested groups',
  parameters: { tailwind: false },
  args: { orientation: 'horizontal', defaultSize: 25, minSize: 15, maxSize: 45 },
  render: (args) => html`
    ${STYLED_BASE} ${HANDLE_CSS} ${PANE_CSS}
    <style>
      /* The group's slot moves its panels into its own inner element. */
      .rp-pane.nested
        > empty-tortilla-resizable-group
        > [data-empty-tortilla-component-name='resizable-group']
        > empty-tortilla-resizable-panel:first-of-type {
        background: var(--demo-subtle);
      }
      /* The panel that holds the inner group has no padding of its own. */
      .rp-pane empty-tortilla-resizable-panel.host > [data-empty-tortilla-component-name] {
        padding: 0;
      }
    </style>
    <div class="demo split-styled rp-pane nested">
      <empty-tortilla-resizable-group
        .orientation=${args.orientation ?? 'horizontal'}
        .resetOnDoubleClick=${args.resetOnDoubleClick ?? true}
      >
        ${renderPrimaryPanel(args, { defaultSize: 25, minSize: 15, maxSize: 45 }, 'Files')}
        <empty-tortilla-resizable-handle
          resize-label="Resize files and editor"
        ></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel class="host">
          <empty-tortilla-resizable-group orientation="vertical">
            <empty-tortilla-resizable-panel default-size="65">
              <span class="eyebrow">Editor</span>
              <code>export const app = createApp();</code>
            </empty-tortilla-resizable-panel>
            <empty-tortilla-resizable-handle
              resize-label="Resize editor and terminal"
            ></empty-tortilla-resizable-handle>
            <empty-tortilla-resizable-panel class="well">
              <span class="eyebrow">Terminal</span>
              <code>$ pnpm dev</code>
            </empty-tortilla-resizable-panel>
          </empty-tortilla-resizable-group>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
  play: inTestRunner(orientationPlay(['vertical', 'horizontal'])),
};
