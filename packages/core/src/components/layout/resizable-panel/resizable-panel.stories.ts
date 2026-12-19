import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, svg } from 'lit';
import { expect, userEvent, waitFor } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The panel on its own panel: the first of two panels is bound to args, the second takes the
// rest. The styled pairs below reuse the resizable group's look (line-strong handle, accent on
// hover and focus, a subtle sidebar beside a surface main panel).

const meta: Meta = {
  title: 'Layout/ResizablePanel',
  component: 'empty-tortilla-resizable-panel',
  tags: ['autodocs'],
  args: {
    defaultSize: 30,
    minSize: 10,
    maxSize: 70,
    collapsible: false,
    collapsedSize: 0,
  },
  argTypes: {
    defaultSize: { control: { type: 'number', min: 0, max: 100 } },
    minSize: { control: { type: 'number', min: 0, max: 100 } },
    maxSize: { control: { type: 'number', min: 0, max: 100 } },
    collapsible: { control: 'boolean' },
    collapsedSize: { control: { type: 'number', min: 0, max: 100 } },
    outerClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Bare by design: two panels of plain text with a handle between them, whose only content is a
 * "↔" character that also gives it a width to grab. The first panel is bound to the controls:
 * drag the handle, or focus it and use the arrow keys, and it stays between its limits.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-resizable-group>
      <empty-tortilla-resizable-panel
        .defaultSize=${args.defaultSize}
        .minSize=${args.minSize}
        .maxSize=${args.maxSize}
        ?collapsible=${Boolean(args.collapsible)}
        .collapsedSize=${args.collapsedSize ?? 0}
        .outerClass=${args.outerClass}
      >
        Sidebar (controllable)
      </empty-tortilla-resizable-panel>
      <empty-tortilla-resizable-handle
        ><span aria-hidden="true">↔</span></empty-tortilla-resizable-handle
      >
      <empty-tortilla-resizable-panel>Main content</empty-tortilla-resizable-panel>
    </empty-tortilla-resizable-group>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const panel = canvasElement.querySelector(
      '[data-empty-tortilla-component-name="resizable-panel"]',
    )!;
    expect(panel).toBeInTheDocument();
    expect(panel).toHaveTextContent('Sidebar (controllable)');
  }),
};

// ── Styled (Tailwind / CSS pairs) ──────────────────────────────────────────

/**
 * Geometry only: a split view needs a height and a handle needs a width, or there is nothing
 * to see or drag. Kept out of the Tailwind path so both flavours share it. The handle is an 8px
 * strip that overlaps the panels by 4px on each side, so it takes no room of its own and its
 * hairline sits on their seam; the focus ring is drawn inside it, where the frame's rounded clip
 * cannot cut it.
 */
const GEOMETRY = html`
  <style>
    .rpp-frame {
      box-sizing: border-box;
      inline-size: 560px;
      max-inline-size: 100%;
      block-size: 240px;
    }
    .rpp-frame empty-tortilla-resizable-group {
      block-size: 100%;
    }
    .rpp-frame empty-tortilla-resizable-handle {
      position: relative;
      z-index: 1;
      flex-shrink: 0;
      inline-size: 8px;
      margin-inline: -4px;
      cursor: col-resize;
    }
  </style>
`;

/** The first panel, bound to args; the story supplies its content. */
const renderPanel = (args: Record<string, any>, content: unknown) => html`
  <empty-tortilla-resizable-panel
    .defaultSize=${args.defaultSize}
    .minSize=${args.minSize}
    .maxSize=${args.maxSize}
    ?collapsible=${Boolean(args.collapsible)}
    .collapsedSize=${args.collapsedSize ?? 0}
    .outerClass=${args.outerClass}
  >
    ${content}
  </empty-tortilla-resizable-panel>
`;

/**
 * The handle's look, on its separator (`outer-class`): a hairline in the control-edge colour on
 * the seam, accent while hovered, dragged or focused, and an inset ring round the strip.
 */
const TW_HANDLE =
  'relative before:absolute before:inset-0 before:m-auto before:w-px before:bg-line-strong hover:before:bg-accent data-[state=dragging]:before:bg-accent focus-visible:before:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-safe:before:transition-colors';
const TW_LABEL = 'block text-xs font-medium uppercase tracking-wider text-fg-subtle';

/** The CSS look for both CSS stories, scoped under `.rpp-css`. */
const PANEL_CSS = html`
  <style>
    .rpp-css {
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      overflow: hidden;
      font-family: ui-sans-serif, system-ui, sans-serif;
      font-size: 14px;
      line-height: 20px;
    }
    .rpp-css [data-empty-tortilla-component-name='resizable-panel'] {
      box-sizing: border-box;
      padding: 12px 16px;
      background: var(--demo-surface);
      color: var(--demo-fg);
    }
    .rpp-css
      empty-tortilla-resizable-panel:first-of-type
      [data-empty-tortilla-component-name='resizable-panel'] {
      background: var(--demo-subtle);
    }
    .rpp-css .label {
      display: block;
      font-size: 12px;
      line-height: 16px;
      font-weight: 500;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--demo-fg-subtle);
    }
    .rpp-css p {
      margin: 4px 0 0;
      color: var(--demo-fg-muted);
    }
    /* The hairline on the seam, centred in the strip. */
    .rpp-css [data-empty-tortilla-component-name='resizable-handle'] {
      position: relative;
    }
    .rpp-css [data-empty-tortilla-component-name='resizable-handle']::before {
      content: '';
      position: absolute;
      inset: 0;
      inline-size: 1px;
      margin: auto;
      background: var(--demo-line-strong);
    }
    .rpp-css [data-empty-tortilla-component-name='resizable-handle']:hover::before,
    .rpp-css [data-empty-tortilla-component-name='resizable-handle'][data-state='dragging']::before,
    .rpp-css [data-empty-tortilla-component-name='resizable-handle']:focus-visible::before {
      background: var(--demo-accent);
    }
    .rpp-css [data-empty-tortilla-component-name='resizable-handle']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: -2px;
    }
    @media (prefers-reduced-motion: no-preference) {
      .rpp-css [data-empty-tortilla-component-name='resizable-handle']::before {
        transition: background-color 0.15s;
      }
    }
  </style>
`;

const styledPlay = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  const panel = canvasElement.querySelector<HTMLElement>('empty-tortilla-resizable-panel')!;
  // The group lays the panel out at its property-bound `defaultSize` (no attribute is written),
  // and the handle reports that size.
  await waitFor(() => expect(panel.style.flexBasis).toBe(`${args.defaultSize}%`));
  const separator = canvasElement.querySelector<HTMLElement>('[role="separator"]')!;
  expect(`${separator.getAttribute('aria-valuenow')}%`).toBe(
    `${Math.round(parseFloat(panel.style.flexBasis))}%`,
  );
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { outerClass: 'block bg-subtle px-4 py-3 text-sm text-fg' },
  render: (args) => html`
    ${GEOMETRY}
    <div class="rpp-frame overflow-hidden rounded-lg border border-line font-sans">
      <empty-tortilla-resizable-group>
        ${renderPanel(
          args,
          html`<span class=${TW_LABEL}>Outline</span>
            <p class="mt-1 text-fg-muted">Introduction</p>`,
        )}
        <empty-tortilla-resizable-handle outer-class=${TW_HANDLE}></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel outer-class="block bg-surface px-4 py-3 text-sm text-fg">
          <span class=${TW_LABEL}>Document</span>
          <p class="mt-1 text-fg-muted">The outline keeps 10% to 70% of the width.</p>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
  play: inTestRunner(styledPlay),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  render: (args) => html`
    ${GEOMETRY} ${PANEL_CSS}
    <div class="rpp-frame rpp-css">
      <empty-tortilla-resizable-group>
        ${renderPanel(
          args,
          html`<span class="label">Outline</span>
            <p>Introduction</p>`,
        )}
        <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel>
          <span class="label">Document</span>
          <p>The outline keeps 10% to 70% of the width.</p>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
  play: inTestRunner(styledPlay),
};

// ── Styled: collapsible (Tailwind / CSS pair) ──────────────────────────────
// With `collapsible` the panel folds to `collapsedSize` instead of stopping at `minSize`, and
// carries `data-state="collapsed"` or `"expanded"` on its host: the folder list turns into a
// rail of icons, the names stay for screen readers. Fold it with the button (the panel's own
// collapse() / expand()), Enter on the handle, or a drag far to the start.

type PanelEl = HTMLElement & { collapse(): Promise<void>; expand(): Promise<void> };

const togglePanel = async (e: Event) => {
  const panel = (e.currentTarget as HTMLElement)
    .closest('empty-tortilla-resizable-group')!
    .querySelector<PanelEl>('empty-tortilla-resizable-panel')!;
  if (panel.getAttribute('data-state') === 'collapsed') await panel.expand();
  else await panel.collapse();
};

/** Path fragments for an `<svg>` parent: built with lit's `svg` tag so they get its namespace. */
const ICONS = {
  inbox: svg`<path d="M3 13h5l1.5 2.5h5L16 13h5" /><path d="M5 5h14l2 8v6H3v-6Z" />`,
  drafts: svg`<path d="M7 3h7l5 5v13H7Z" /><path d="M14 3v5h5" />`,
  sent: svg`<path d="M21 3 3 10.5l7 3 3 7.5Z" /><path d="m10 13.5 5-5" />`,
};

const FOLDERS = [
  ['inbox', 'Inbox'],
  ['drafts', 'Drafts'],
  ['sent', 'Sent'],
] as const;

const folderIcon = (name: keyof typeof ICONS) =>
  html`<svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linejoin="round"
    stroke-linecap="round"
  >
    ${ICONS[name]}
  </svg>`;

const collapsiblePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const panel = canvasElement.querySelector('empty-tortilla-resizable-panel')!;
  const button = canvasElement.querySelector<HTMLButtonElement>('button')!;
  await waitFor(() => expect(panel).toHaveAttribute('data-state', 'expanded'));
  await userEvent.click(button);
  await waitFor(() => expect(panel).toHaveAttribute('data-state', 'collapsed'));
  await userEvent.click(button);
  await waitFor(() => expect(panel).toHaveAttribute('data-state', 'expanded'));
};

const COLLAPSIBLE_ARGS = {
  defaultSize: 30,
  minSize: 20,
  maxSize: 50,
  collapsible: true,
  collapsedSize: 10,
};

export const TailwindCollapsible: Story = {
  name: 'Tailwind — Collapsible',
  parameters: { tailwind: true },
  args: {
    ...COLLAPSIBLE_ARGS,
    // The state is on the panel host, the class on its inner element: [data-state]>&.
    outerClass:
      'block bg-subtle p-2 text-sm text-fg [[data-state=collapsed]>&_.folder]:justify-center [[data-state=collapsed]>&_.folder-name]:sr-only',
  },
  render: (args) => html`
    ${GEOMETRY}
    <div class="rpp-frame overflow-hidden rounded-lg border border-line font-sans">
      <empty-tortilla-resizable-group>
        ${renderPanel(
          args,
          html`<ul aria-label="Folders" class="m-0 flex list-none flex-col gap-1 p-0">
            ${FOLDERS.map(
              ([icon, name], i) =>
                html`<li
                  class="folder flex items-center gap-2 rounded-md px-2 py-1.5 [&_svg]:size-4 [&_svg]:shrink-0 ${i ===
                  0
                    ? 'bg-emphasis font-semibold text-fg'
                    : 'text-fg-muted'}"
                >
                  ${folderIcon(icon)}<span class="folder-name truncate">${name}</span>
                </li>`,
            )}
          </ul>`,
        )}
        <empty-tortilla-resizable-handle outer-class=${TW_HANDLE}></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel
          outer-class="flex flex-col items-start gap-3 bg-surface p-4 text-sm text-fg"
        >
          <button
            type="button"
            class="inline-flex h-9 items-center rounded-md border border-line-strong bg-surface px-3 font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            @click=${togglePanel}
          >
            Toggle folders
          </button>
          <p class="m-0 text-fg-muted">Or press Enter on the divider.</p>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
  play: inTestRunner(collapsiblePlay),
};

export const CSSCollapsible: Story = {
  name: 'CSS — Collapsible',
  parameters: { tailwind: false },
  args: { ...COLLAPSIBLE_ARGS },
  render: (args) => html`
    ${GEOMETRY} ${PANEL_CSS}
    <style>
      .rpp-css.rail
        empty-tortilla-resizable-panel:first-of-type
        [data-empty-tortilla-component-name='resizable-panel'] {
        padding: 8px;
      }
      .rpp-css.rail
        empty-tortilla-resizable-panel:last-of-type
        [data-empty-tortilla-component-name='resizable-panel'] {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;
        padding: 16px;
      }
      .rpp-css.rail ul {
        display: flex;
        flex-direction: column;
        gap: 4px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .rpp-css.rail .folder {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 8px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg-muted);
      }
      .rpp-css.rail .folder.current {
        background: var(--demo-emphasis);
        color: var(--demo-fg);
        font-weight: 600;
      }
      .rpp-css.rail .folder svg {
        flex-shrink: 0;
        inline-size: 16px;
        block-size: 16px;
      }
      .rpp-css.rail .folder-name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .rpp-css.rail empty-tortilla-resizable-panel[data-state='collapsed'] .folder {
        justify-content: center;
      }
      .rpp-css.rail empty-tortilla-resizable-panel[data-state='collapsed'] .folder-name {
        position: absolute;
        inline-size: 1px;
        block-size: 1px;
        overflow: hidden;
        clip: rect(0 0 0 0);
        white-space: nowrap;
      }
      .rpp-css.rail button {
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
      .rpp-css.rail button:hover {
        background: var(--demo-muted);
      }
      .rpp-css.rail button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .rpp-css.rail p {
        margin: 0;
      }
    </style>
    <div class="rpp-frame rpp-css rail">
      <empty-tortilla-resizable-group>
        ${renderPanel(
          args,
          html`<ul aria-label="Folders">
            ${FOLDERS.map(
              ([icon, name], i) =>
                html`<li class="folder ${i === 0 ? 'current' : ''}">
                  ${folderIcon(icon)}<span class="folder-name">${name}</span>
                </li>`,
            )}
          </ul>`,
        )}
        <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
        <empty-tortilla-resizable-panel>
          <button type="button" @click=${togglePanel}>Toggle folders</button>
          <p>Or press Enter on the divider.</p>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
  play: inTestRunner(collapsiblePlay),
};
