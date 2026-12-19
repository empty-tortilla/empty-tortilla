import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The handle on its own panel, between two panels. `orientation` and `value` are written by
// the parent group (its axis, the position it reports), so the panel lists them without a
// control. The styled pairs below give the handle a grip: a hairline with a pill in the middle,
// the same line-strong / accent / ring look as the resizable group's own pairs.

const meta: Meta = {
  title: 'Layout/ResizableHandle',
  component: 'empty-tortilla-resizable-handle',
  tags: ['autodocs'],
  args: {
    disabled: false,
    resizeLabel: 'Resize',
  },
  argTypes: {
    disabled: { control: 'boolean' },
    resizeLabel: { control: 'text' },
    outerClass: { control: 'text' },
    orientation: { control: false, description: 'Set by the parent group, not by Controls.' },
    value: {
      control: false,
      description: 'Set by the parent group as the handle moves, not by Controls.',
    },
    valueMin: { control: false, description: 'Set by the parent group, not by Controls.' },
    valueMax: { control: false, description: 'Set by the parent group, not by Controls.' },
    controls: { control: false, description: 'Set by the parent group, not by Controls.' },
    dragging: { control: false, description: 'Set by the parent group while dragging.' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Bare by design: two panels of plain text with the handle between them. Its only content is a
 * "↔" character, which also gives it a width to grab, so nothing here is styled. Drag it, or
 * focus it and use the arrow keys.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-resizable-group>
      <empty-tortilla-resizable-panel default-size="30">Sidebar</empty-tortilla-resizable-panel>
      <empty-tortilla-resizable-handle
        .disabled=${args.disabled}
        .resizeLabel=${args.resizeLabel}
        .outerClass=${args.outerClass}
        ><span aria-hidden="true">↔</span></empty-tortilla-resizable-handle
      >
      <empty-tortilla-resizable-panel>Main content</empty-tortilla-resizable-panel>
    </empty-tortilla-resizable-group>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('separator', { name: args.resizeLabel })).toBeInTheDocument();
  }),
};

// ── Styled (Tailwind / CSS pairs) ──────────────────────────────────────────
// The handle is the only tab stop in a split view, so it carries the whole look: a hairline
// in the control-edge colour, a grip pill in its middle that says "drag me", accent on hover
// and focus, and the ring-coloured outline on the focused separator. Disabled dims it and
// drops the resize cursor. The slot holds the grip; the group sets the orientation.

/** The handle bound to args; `hostClass` is its geometry, `grip` the slotted content. */
const renderHandle = (args: Record<string, any>, hostClass: string, grip: unknown) => html`
  <empty-tortilla-resizable-handle
    class=${hostClass}
    .disabled=${Boolean(args.disabled)}
    .resizeLabel=${args.resizeLabel ?? 'Resize'}
    .outerClass=${args.outerClass}
  >
    ${grip}
  </empty-tortilla-resizable-handle>
`;

const handlePlay = async ({
  canvasElement,
  args,
}: {
  canvasElement: HTMLElement;
  args: Record<string, any>;
}) => {
  const separator = within(canvasElement).getByRole('separator', { name: args.resizeLabel });
  // The grip is decoration: the separator's name is the label, not the dots.
  expect(separator.querySelector('[aria-hidden="true"]')).toBeTruthy();
};

/**
 * The separator's look. The ring is drawn inside the 16px strip (`-outline-offset-2`), just
 * clear of the 12px grip, so the frame's rounded clip never cuts it.
 */
const TW_HANDLE_OUTER =
  'group/handle relative flex items-center justify-center before:absolute before:inset-0 before:m-auto before:bg-line-strong hover:before:bg-accent data-[state=dragging]:before:bg-accent focus-visible:before:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[orientation=horizontal]:before:w-px data-[orientation=vertical]:before:h-px data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50 motion-safe:before:transition-colors';

const twGrip = (vertical: boolean) =>
  html`<span
    aria-hidden="true"
    class="relative flex items-center justify-center gap-0.5 rounded-full border border-line-strong bg-surface group-hover/handle:border-accent group-data-[state=dragging]/handle:border-accent group-focus-visible/handle:border-accent motion-safe:transition-colors ${vertical
      ? 'h-3 w-8 flex-row'
      : 'h-8 w-3 flex-col'}"
    >${[0, 1, 2].map(() => html`<span class="size-0.5 rounded-full bg-fg-muted"></span>`)}</span
  >`;

const TW_PANEL_LABEL = 'block text-xs font-medium uppercase tracking-wider text-fg-subtle';

export const TailwindStyled: Story = {
  name: 'Tailwind — Grip handle',
  parameters: { tailwind: true },
  args: { outerClass: TW_HANDLE_OUTER },
  render: (args) => html`
    <div
      class="h-[200px] w-[560px] max-w-full overflow-hidden rounded-lg border border-line bg-surface font-sans"
    >
      <empty-tortilla-resizable-group class="block h-full">
        <empty-tortilla-resizable-panel
          default-size="35"
          outer-class="block bg-subtle px-4 py-3 text-sm"
        >
          <span class=${TW_PANEL_LABEL}>Mailboxes</span>
        </empty-tortilla-resizable-panel>
        ${renderHandle(args, 'relative z-10 -mx-2 w-4 shrink-0 cursor-col-resize', twGrip(false))}
        <empty-tortilla-resizable-panel outer-class="block bg-surface px-4 py-3 text-sm">
          <span class=${TW_PANEL_LABEL}>Message</span>
          <p class="mt-1 text-fg-muted">Drag the grip, or focus it and use the arrow keys.</p>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
  play: inTestRunner(handlePlay),
};

/** The CSS look shared by both CSS stories, scoped under `.rh-demo`. */
const HANDLE_CSS = html`
  <style>
    .rh-demo {
      box-sizing: border-box;
      inline-size: 560px;
      max-inline-size: 100%;
      overflow: hidden;
      border: 1px solid var(--demo-line);
      border-radius: var(--demo-radius-lg);
      background: var(--demo-surface);
      font-family: ui-sans-serif, system-ui, sans-serif;
      font-size: 14px;
      line-height: 20px;
    }
    .rh-demo empty-tortilla-resizable-group {
      block-size: 100%;
    }
    .rh-demo [data-empty-tortilla-component-name='resizable-panel'] {
      box-sizing: border-box;
      padding: 12px 16px;
      background: var(--demo-surface);
    }
    .rh-demo
      empty-tortilla-resizable-panel:first-of-type
      [data-empty-tortilla-component-name='resizable-panel'] {
      background: var(--demo-subtle);
    }
    .rh-demo .label {
      display: block;
      font-size: 12px;
      line-height: 16px;
      font-weight: 500;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--demo-fg-subtle);
    }
    .rh-demo p {
      margin: 4px 0 0;
      color: var(--demo-fg-muted);
    }
    /* Geometry: a 16px strip along the group's axis that overlaps each panel by 8px, so it
       takes no room of its own and its hairline sits on their seam. */
    .rh-demo empty-tortilla-resizable-handle {
      position: relative;
      z-index: 1;
      flex-shrink: 0;
    }
    .rh-demo empty-tortilla-resizable-handle[data-orientation='horizontal'] {
      inline-size: 16px;
      margin-inline: -8px;
      cursor: col-resize;
    }
    .rh-demo empty-tortilla-resizable-handle[data-orientation='vertical'] {
      block-size: 16px;
      margin-block: -8px;
      cursor: row-resize;
    }
    .rh-demo [data-empty-tortilla-component-name='resizable-handle'] {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    /* The hairline, centred in the strip. */
    .rh-demo [data-empty-tortilla-component-name='resizable-handle']::before {
      content: '';
      position: absolute;
      inset: 0;
      margin: auto;
      background: var(--demo-line-strong);
    }
    .rh-demo
      [data-empty-tortilla-component-name='resizable-handle'][data-orientation='horizontal']::before {
      inline-size: 1px;
    }
    .rh-demo
      [data-empty-tortilla-component-name='resizable-handle'][data-orientation='vertical']::before {
      block-size: 1px;
    }
    .rh-demo .grip {
      position: relative;
      box-sizing: border-box;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 2px;
      inline-size: 12px;
      block-size: 32px;
      flex-direction: column;
      border: 1px solid var(--demo-line-strong);
      border-radius: 9999px;
      background: var(--demo-surface);
    }
    .rh-demo [data-orientation='vertical'] .grip {
      inline-size: 32px;
      block-size: 12px;
      flex-direction: row;
    }
    .rh-demo .grip span {
      inline-size: 2px;
      block-size: 2px;
      border-radius: 9999px;
      background: var(--demo-fg-muted);
    }
    .rh-demo [data-empty-tortilla-component-name='resizable-handle']:hover::before,
    .rh-demo [data-empty-tortilla-component-name='resizable-handle'][data-state='dragging']::before,
    .rh-demo [data-empty-tortilla-component-name='resizable-handle']:focus-visible::before {
      background: var(--demo-accent);
    }
    .rh-demo [data-empty-tortilla-component-name='resizable-handle']:hover .grip,
    .rh-demo [data-empty-tortilla-component-name='resizable-handle'][data-state='dragging'] .grip,
    .rh-demo [data-empty-tortilla-component-name='resizable-handle']:focus-visible .grip {
      border-color: var(--demo-accent);
    }
    /* Inside the strip, just clear of the grip: the frame's rounded clip never cuts it. */
    .rh-demo [data-empty-tortilla-component-name='resizable-handle']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: -2px;
    }
    .rh-demo [data-empty-tortilla-component-name='resizable-handle'][data-state='disabled'] {
      cursor: not-allowed;
      opacity: 0.5;
    }
    @media (prefers-reduced-motion: no-preference) {
      .rh-demo [data-empty-tortilla-component-name='resizable-handle']::before,
      .rh-demo .grip {
        transition:
          background-color 0.15s,
          border-color 0.15s;
      }
    }
  </style>
`;

const cssGrip = html`<span class="grip" aria-hidden="true"
  ><span></span><span></span><span></span
></span>`;

export const CSSStyled: Story = {
  name: 'CSS — Grip handle',
  parameters: { tailwind: false },
  render: (args) => html`
    ${HANDLE_CSS}
    <div class="rh-demo" style="block-size: 200px">
      <empty-tortilla-resizable-group>
        <empty-tortilla-resizable-panel default-size="35">
          <span class="label">Mailboxes</span>
        </empty-tortilla-resizable-panel>
        ${renderHandle(args, '', cssGrip)}
        <empty-tortilla-resizable-panel>
          <span class="label">Message</span>
          <p>Drag the grip, or focus it and use the arrow keys.</p>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
  play: inTestRunner(handlePlay),
};

export const TailwindVertical: Story = {
  name: 'Tailwind — Grip handle, vertical group',
  parameters: { tailwind: true },
  args: { outerClass: TW_HANDLE_OUTER, resizeLabel: 'Resize preview and console' },
  render: (args) => html`
    <div
      class="h-[260px] w-[560px] max-w-full overflow-hidden rounded-lg border border-line bg-surface font-sans"
    >
      <empty-tortilla-resizable-group class="block h-full" orientation="vertical">
        <empty-tortilla-resizable-panel
          default-size="60"
          outer-class="block bg-surface px-4 py-3 text-sm"
        >
          <span class=${TW_PANEL_LABEL}>Preview</span>
          <p class="mt-1 text-fg-muted">Drag the grip up or down, or use the arrow keys.</p>
        </empty-tortilla-resizable-panel>
        ${renderHandle(args, 'relative z-10 -my-2 h-4 shrink-0 cursor-row-resize', twGrip(true))}
        <empty-tortilla-resizable-panel outer-class="block bg-subtle px-4 py-3 text-sm">
          <span class=${TW_PANEL_LABEL}>Console</span>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
  play: inTestRunner(handlePlay),
};

export const CSSVertical: Story = {
  name: 'CSS — Grip handle, vertical group',
  parameters: { tailwind: false },
  args: { resizeLabel: 'Resize preview and console' },
  render: (args) => html`
    ${HANDLE_CSS}
    <style>
      .rh-demo.stacked
        empty-tortilla-resizable-panel:first-of-type
        [data-empty-tortilla-component-name='resizable-panel'] {
        background: var(--demo-surface);
      }
      .rh-demo.stacked
        empty-tortilla-resizable-panel:last-of-type
        [data-empty-tortilla-component-name='resizable-panel'] {
        background: var(--demo-subtle);
      }
    </style>
    <div class="rh-demo stacked" style="block-size: 260px">
      <empty-tortilla-resizable-group orientation="vertical">
        <empty-tortilla-resizable-panel default-size="60">
          <span class="label">Preview</span>
          <p>Drag the grip up or down, or use the arrow keys.</p>
        </empty-tortilla-resizable-panel>
        ${renderHandle(args, '', cssGrip)}
        <empty-tortilla-resizable-panel>
          <span class="label">Console</span>
        </empty-tortilla-resizable-panel>
      </empty-tortilla-resizable-group>
    </div>
  `,
  play: inTestRunner(handlePlay),
};
