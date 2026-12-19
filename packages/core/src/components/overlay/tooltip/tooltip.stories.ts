import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Overlay/Tooltip',
  component: 'empty-tortilla-tooltip',
  tags: ['autodocs'],
  args: {
    closeDelay: 100,
    disableAnimations: false,
    offset: 8,
    openDelay: 0,
    placement: 'top',
    strategy: 'absolute',
    touchDelay: 700,
    touchCloseDelay: 1500,
    onEmptyTortillaTooltipOpen: fn(),
    onEmptyTortillaTooltipClose: fn(),
  },
  argTypes: {
    placement: {
      control: 'select',
      options: [
        'top',
        'top-start',
        'top-end',
        'bottom',
        'bottom-start',
        'bottom-end',
        'left',
        'left-start',
        'left-end',
        'right',
        'right-start',
        'right-end',
        'start',
        'start-start',
        'start-end',
        'end',
        'end-start',
        'end-end',
      ],
    },
    offset: { control: 'number' },
    openDelay: { control: 'number' },
    closeDelay: { control: 'number' },
    showArrow: { control: 'boolean' },
    disableAnimations: { control: 'boolean' },
    outerClass: { control: 'text' },
    panelClass: { control: 'text' },
    arrowClass: { control: 'text' },
    strategy: { control: 'inline-radio', options: ['absolute', 'fixed'] },
    zIndex: { control: 'number' },
    touchDelay: { control: { type: 'number', min: 0, step: 100 } },
    touchCloseDelay: { control: { type: 'number', min: 0, step: 100 } },
    open: { control: 'boolean' },
    defaultOpen: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderTooltip = (
  args: Record<string, any>,
  trigger: ReturnType<typeof html>,
  body: ReturnType<typeof html>,
) => html`
  <empty-tortilla-tooltip
    .open=${args.open}
    .defaultOpen=${args.defaultOpen}
    .placement=${args.placement ?? 'top'}
    .offset=${args.offset}
    .openDelay=${args.openDelay ?? 0}
    .closeDelay=${args.closeDelay}
    .showArrow=${args.showArrow ?? true}
    ?disable-animations=${Boolean(args.disableAnimations)}
    .outerClass=${args.outerClass}
    .panelClass=${args.panelClass}
    .arrowClass=${args.arrowClass}
    @emptyTortillaTooltipOpen="${args.onEmptyTortillaTooltipOpen}"
    @emptyTortillaTooltipClose="${args.onEmptyTortillaTooltipClose}"
    .strategy=${args.strategy ?? 'absolute'}
    .zIndex=${args.zIndex}
    .touchDelay=${args.touchDelay ?? 700}
    .touchCloseDelay=${args.touchCloseDelay ?? 1500}
  >
    ${trigger} ${body}
  </empty-tortilla-tooltip>
`;

// ── Default (unstyled) ─────────────────────────────────────────────────────

/**
 * Bare by design: a button and, on hover or focus, the tooltip's text placed above it, with no
 * classes and no stylesheet. The arrow element is in the DOM (`data-part="arrow"`) but has no
 * size until a stylesheet gives it one.
 */
export const Default: Story = {
  args: { placement: 'top', openDelay: 0, showArrow: true },
  render: (args) =>
    renderTooltip(
      args,
      html`<button slot="trigger">Hover or focus me</button>`,
      html`This is a tooltip`,
    ),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByText('Hover or focus me');
    await userEvent.hover(trigger);
    await waitFor(() => {
      expect(args.onEmptyTortillaTooltipOpen).toHaveBeenCalledOnce();
    });
    await userEvent.unhover(trigger);
    await waitFor(() => {
      expect(args.onEmptyTortillaTooltipClose).toHaveBeenCalledOnce();
    });
  }),
};

// ── Controlled ─────────────────────────────────────────────────────────────

export const Controlled: Story = {
  args: { placement: 'top', openDelay: 0, closeDelay: 0 },
  render: (args) => {
    const showTooltip = (e: Event) => {
      const el = (e.target as HTMLElement)
        .closest('div')!
        .parentElement!.querySelector('empty-tortilla-tooltip') as any;
      if (el) el.show();
    };
    const hideTooltip = (e: Event) => {
      const el = (e.target as HTMLElement)
        .closest('div')!
        .parentElement!.querySelector('empty-tortilla-tooltip') as any;
      if (el) el.hide();
    };
    return html`
      <div style="display:flex;flex-direction:column;gap:16px;align-items:flex-start;padding:80px;">
        <div style="display:flex;gap:8px;">
          <button @click="${showTooltip}">Show tooltip</button>
          <button @click="${hideTooltip}">Hide tooltip</button>
        </div>
        ${renderTooltip(
          { ...args, openDelay: args.openDelay ?? 0, closeDelay: args.closeDelay ?? 0 },
          html`<button slot="trigger">Trigger (hover/focus still works)</button>`,
          html`Controlled tooltip`,
        )}
      </div>
    `;
  },
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Show tooltip'));
    await waitFor(() => {
      expect(args.onEmptyTortillaTooltipOpen).toHaveBeenCalledOnce();
    });
    await userEvent.click(canvas.getByText('Hide tooltip'));
    await waitFor(() => {
      expect(args.onEmptyTortillaTooltipClose).toHaveBeenCalledOnce();
    });
  }),
};

// ── All Placements ─────────────────────────────────────────────────────────
// Renders all 4 placements side-by-side for visual comparison — deliberately
// not args-driven since there's no single arg set representing 4 different
// placements at once (a multi-instance gallery).

export const AllPlacements: Story = {
  // `placement` is what this gallery varies across instances on purpose —
  // excluded via a story-local argTypes override, same reasoning as popover's
  // AllPlacements. Every other prop is still bound onto all four.
  argTypes: {
    placement: {
      control: false,
      description: 'Driven by this story itself (one of each), not by Controls.',
    },
  },
  render: (args) => html`
    <div style="display:flex;gap:32px;padding:80px;align-items:center;flex-wrap:wrap;">
      ${(['top', 'bottom', 'left', 'right'] as const).map(
        (placement) => html`
          <empty-tortilla-tooltip
            placement="${placement}"
            .open=${args.open}
            .defaultOpen=${args.defaultOpen}
            .offset=${args.offset}
            .openDelay=${args.openDelay ?? 0}
            .closeDelay=${args.closeDelay}
            .showArrow=${args.showArrow ?? true}
            ?disable-animations=${Boolean(args.disableAnimations)}
            .outerClass=${args.outerClass}
            .panelClass=${args.panelClass}
            .arrowClass=${args.arrowClass}
            .strategy=${args.strategy ?? 'absolute'}
            .zIndex=${args.zIndex}
            .touchDelay=${args.touchDelay ?? 700}
            .touchCloseDelay=${args.touchCloseDelay ?? 1500}
          >
            <button slot="trigger">${placement}</button>
            Tooltip — ${placement}
          </empty-tortilla-tooltip>
        `,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const topBtn = canvas.getByText('top');
    await userEvent.hover(topBtn);
    await waitFor(() => {
      expect(canvas.getByText('Tooltip — top')).toBeInTheDocument();
    });
    await userEvent.unhover(topBtn);
  }),
};

// ── Custom Delay ───────────────────────────────────────────────────────────

export const CustomDelay: Story = {
  name: 'Custom Delay (1000ms show / 500ms hide)',
  args: { placement: 'top', openDelay: 1000, closeDelay: 500 },
  render: (args) =>
    renderTooltip(
      args,
      html`<button slot="trigger">Slow tooltip</button>`,
      html`Takes 1s to appear`,
    ),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.hover(canvas.getByText('Slow tooltip'));
    await waitFor(
      () => {
        expect(args.onEmptyTortillaTooltipOpen).toHaveBeenCalledOnce();
      },
      { timeout: 2000 },
    );
  }),
};

// ── No Arrow ───────────────────────────────────────────────────────────────

/**
 * The same tooltip as Default with `showArrow` off: the bubble renders no arrow element. Bare,
 * the two look alike; the difference is in the DOM.
 */
export const NoArrow: Story = {
  args: { placement: 'top', showArrow: false, openDelay: 0 },
  render: (args) =>
    renderTooltip(args, html`<button slot="trigger">Hover me</button>`, html`No arrow here`),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.hover(canvas.getByText('Hover me'));
    await waitFor(() => {
      expect(args.onEmptyTortillaTooltipOpen).toHaveBeenCalledOnce();
    });
    expect(canvasElement.querySelector('[data-part="arrow"]')).toBeNull();
  }),
};

// ── Styled (Tailwind / CSS pairs) ──────────────────────────────────────────
// The entrance (a 150ms fade and grow) is on the panel, the element that holds the bubble and
// its arrow, so the two appear together; on the bubble it would leave the arrow showing alone.
// It is off under reduced motion and with `disableAnimations`. The offset is 12px so the arrow's
// tip stays clear of the trigger's focus ring, which shows together with the tooltip.

/** The panel's entrance, shared by the Tailwind stories. */
const TW_PANEL =
  'transition-[opacity,scale] duration-150 ease-out starting:scale-95 starting:opacity-0 motion-reduce:transition-none data-[no-animation]:transition-none';

/** The same entrance for the CSS stories, on any demo root with the `css-tooltip-motion` class. */
const CSS_PANEL = html`<style>
  .css-tooltip-motion [data-part='panel'] {
    transition:
      opacity 150ms cubic-bezier(0, 0, 0.2, 1),
      scale 150ms cubic-bezier(0, 0, 0.2, 1);
  }
  @starting-style {
    .css-tooltip-motion [data-part='panel'] {
      opacity: 0;
      scale: 0.95;
    }
  }
  .css-tooltip-motion [data-part='panel'][data-no-animation] {
    transition: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .css-tooltip-motion [data-part='panel'] {
      transition: none;
    }
  }
</style>`;

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    placement: 'top',
    offset: 12,
    openDelay: 0,
    outerClass:
      'rounded-md bg-fg px-2 py-1 text-xs font-medium text-canvas shadow-md whitespace-nowrap',
    panelClass: TW_PANEL,
    arrowClass: 'absolute h-2 w-2 rotate-45 bg-fg',
  },
  render: (args) => html`
    <div class="inline-block p-20">
      ${renderTooltip(
        args,
        html`<button
          slot="trigger"
          class="inline-flex h-9 cursor-pointer items-center rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Hover me
        </button>`,
        html`Tailwind styled tooltip`,
      )}
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.hover(canvas.getByText('Hover me'));
    await waitFor(() => {
      expect(args.onEmptyTortillaTooltipOpen).toHaveBeenCalledOnce();
    });
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { placement: 'top', offset: 12, openDelay: 0 },
  render: (args) => html`
    ${CSS_PANEL}
    <style>
      .css-tooltip-demo [data-empty-tortilla-component-name='tooltip'] {
        background: var(--demo-fg);
        color: var(--demo-bg);
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
        padding: 4px 8px;
        border-radius: var(--demo-radius);
        box-shadow: var(--demo-shadow);
        white-space: nowrap;
      }
      .css-tooltip-demo [data-part='arrow'] {
        position: absolute;
        width: 8px;
        height: 8px;
        background: var(--demo-fg);
        transform: rotate(45deg);
      }
      .css-tooltip-demo button[slot='trigger'] {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: none;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .css-tooltip-demo button[slot='trigger']:hover {
        background: var(--demo-accent-hover);
      }
      .css-tooltip-demo button[slot='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="css-tooltip-demo css-tooltip-motion" style="padding: 80px; display: inline-block;">
      ${renderTooltip(
        args,
        html`<button slot="trigger">Hover me</button>`,
        html`CSS styled tooltip`,
      )}
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.hover(canvas.getByText('Hover me'));
    await waitFor(() => {
      expect(args.onEmptyTortillaTooltipOpen).toHaveBeenCalledOnce();
    });
  }),
};

// ── Hoverable bubble (WCAG 1.4.13) and long press ──────────────────────────

const hoverablePlay = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  const canvas = within(canvasElement);
  const trigger = canvas.getByRole('button', { name: 'Keyboard shortcuts' });
  await userEvent.hover(trigger);
  await waitFor(() => expect(args.onEmptyTortillaTooltipOpen).toHaveBeenCalledOnce());
  const bubble = canvasElement.querySelector<HTMLElement>(
    '[data-empty-tortilla-component-name="tooltip"]',
  )!;
  await userEvent.unhover(trigger);
  await userEvent.hover(bubble);
  await new Promise((r) => setTimeout(r, 300));
  expect(bubble).toHaveAttribute('data-state', 'open');
  await userEvent.unhover(bubble);
  await waitFor(() => expect(bubble).toHaveAttribute('data-state', 'closed'));
};

const HOVERABLE_ARGS = { placement: 'bottom', offset: 12, openDelay: 200, closeDelay: 150 };

const SHORTCUTS = html`<span data-shortcuts>
  Press <kbd>Ctrl</kbd> + <kbd>K</kbd> to search, <kbd>G</kbd> then <kbd>I</kbd> for the inbox, and
  <kbd>?</kbd> to list every shortcut.
</span>`;

/**
 * A longer tooltip a reader may need to move onto, to magnify it or just to keep it up while
 * reading. Move the pointer from the button across the gap onto the bubble and it stays open;
 * leaving the bubble closes it; Escape dismisses it from anywhere. On a touch screen, press and
 * hold the button to open it.
 */
export const TailwindHoverable: Story = {
  name: 'Tailwind — Hoverable bubble',
  parameters: { tailwind: true },
  args: {
    ...HOVERABLE_ARGS,
    outerClass:
      'max-w-64 rounded-md bg-fg px-3 py-2 text-xs leading-[18px] text-canvas shadow-md [&_kbd]:rounded-sm [&_kbd]:bg-fg-muted [&_kbd]:px-1 [&_kbd]:font-mono [&_kbd]:text-[11px] [&_kbd]:leading-none',
    panelClass: TW_PANEL,
    arrowClass: 'absolute h-2 w-2 rotate-45 bg-fg',
  },
  render: (args) => html`
    <div class="p-16">
      ${renderTooltip(
        args,
        html`<button
          slot="trigger"
          class="inline-flex h-9 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Keyboard shortcuts
        </button>`,
        SHORTCUTS,
      )}
    </div>
  `,
  play: inTestRunner(hoverablePlay),
};

/**
 * A longer tooltip a reader may need to move onto, to magnify it or just to keep it up while
 * reading. Move the pointer from the button across the gap onto the bubble and it stays open;
 * leaving the bubble closes it; Escape dismisses it from anywhere. On a touch screen, press and
 * hold the button to open it.
 */
export const CSSHoverable: Story = {
  name: 'CSS — Hoverable bubble',
  parameters: { tailwind: false },
  args: { ...HOVERABLE_ARGS },
  render: (args) => html`
    ${CSS_PANEL}
    <style>
      .css-hoverable-demo {
        padding: 64px;
      }
      .css-hoverable-demo [data-empty-tortilla-component-name='tooltip'] {
        box-sizing: border-box;
        max-width: 256px;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        background: var(--demo-fg);
        color: var(--demo-bg);
        font-size: 12px;
        line-height: 18px;
        box-shadow: var(--demo-shadow);
      }
      .css-hoverable-demo kbd {
        padding: 0 4px;
        border-radius: var(--demo-radius-sm);
        background: var(--demo-fg-muted);
        color: var(--demo-bg);
        font-family:
          ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New',
          monospace;
        font-size: 11px;
        line-height: 1;
      }
      .css-hoverable-demo [data-part='arrow'] {
        position: absolute;
        width: 8px;
        height: 8px;
        background: var(--demo-fg);
        transform: rotate(45deg);
      }
      .css-hoverable-demo button[slot='trigger'] {
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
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
      .css-hoverable-demo button[slot='trigger']:hover {
        background: var(--demo-muted);
      }
      .css-hoverable-demo button[slot='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="css-hoverable-demo css-tooltip-motion">
      ${renderTooltip(args, html`<button slot="trigger">Keyboard shortcuts</button>`, SHORTCUTS)}
    </div>
  `,
  play: inTestRunner(hoverablePlay),
};
