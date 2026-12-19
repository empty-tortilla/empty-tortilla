import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';
import { formatNumber } from '../../../utils/number-format';

const meta: Meta = {
  title: 'Overlay/Popover',
  component: 'empty-tortilla-popover',
  tags: ['autodocs'],
  args: {
    closeDelay: 200,
    closeOnEscape: true,
    focusOnOpen: true,
    closeOnOutsideClick: true,
    disableAnimations: false,
    offset: 8,
    openDelay: 300,
    openOn: 'click',
    placement: 'bottom',
    showArrow: false,
    strategy: 'absolute',
    onEmptyTortillaPopoverOpen: fn(),
    onEmptyTortillaPopoverClose: fn(),
  },
  argTypes: {
    openOn: {
      control: 'select',
      options: ['click', 'dblclick', 'hover', 'manual'],
    },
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
    openDelay: { control: 'number' },
    closeDelay: { control: 'number' },
    offset: { control: 'number' },
    closeOnOutsideClick: { control: 'boolean' },
    closeOnEscape: { control: 'boolean' },
    focusOnOpen: { control: 'boolean' },
    showArrow: { control: 'boolean' },
    open: { control: 'boolean' },
    defaultOpen: { control: 'boolean' },
    label: { control: 'text' },
    disableAnimations: { control: 'boolean' },
    outerClass: { control: 'text' },
    triggerClass: { control: 'text' },
    panelClass: { control: 'text' },
    arrowClass: { control: 'text' },
    strategy: { control: 'inline-radio', options: ['absolute', 'fixed'] },
    zIndex: { control: 'number' },
  },
};

export default meta;
type Story = StoryObj;

// ── Default (unstyled) ─────────────────────────────────────────────────────

/**
 * Bare by design: a trigger button and, once open, the panel and its text placed below it, with
 * no classes and no stylesheet.
 */
export const Default: Story = {
  args: { placement: 'bottom', closeOnOutsideClick: true, closeOnEscape: true },
  render: (args) => html`
    <empty-tortilla-popover
      .open=${args.open}
      .defaultOpen=${args.defaultOpen}
      .openOn=${args.openOn ?? 'click'}
      .placement=${args.placement ?? 'bottom'}
      .openDelay=${args.openDelay}
      .closeDelay=${args.closeDelay}
      .offset=${args.offset}
      .closeOnOutsideClick=${args.closeOnOutsideClick ?? true}
      .closeOnEscape=${args.closeOnEscape ?? true}
      .focusOnOpen=${args.focusOnOpen ?? true}
      ?show-arrow=${Boolean(args.showArrow)}
      .label=${args.label}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .outerClass=${args.outerClass}
      .triggerClass=${args.triggerClass}
      .panelClass=${args.panelClass}
      .arrowClass=${args.arrowClass}
      @emptyTortillaPopoverOpen="${args.onEmptyTortillaPopoverOpen}"
      @emptyTortillaPopoverClose="${args.onEmptyTortillaPopoverClose}"
      .strategy=${args.strategy ?? 'absolute'}
      .zIndex=${args.zIndex}
    >
      <button slot="trigger">Open popover</button>
      <p>Popover panel content goes here.</p>
    </empty-tortilla-popover>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open popover'));
    await waitFor(() => {
      expect(args.onEmptyTortillaPopoverOpen).toHaveBeenCalledOnce();
      expect(canvas.getByText('Popover panel content goes here.')).toBeVisible();
    });
  }),
};

// ── Controlled ─────────────────────────────────────────────────────────────

/**
 * Open and Close call the popover's `show()` and `hide()` methods from outside; the popover's
 * own trigger still toggles it on click.
 */
export const Controlled: Story = {
  args: { placement: 'bottom' },
  render: (args) => {
    const showPopover = (e: Event) => {
      const el = (e.target as HTMLElement)
        .closest('div')!
        .parentElement!.querySelector('empty-tortilla-popover') as any;
      if (el) el.show();
    };
    const hidePopover = (e: Event) => {
      const el = (e.target as HTMLElement)
        .closest('div')!
        .parentElement!.querySelector('empty-tortilla-popover') as any;
      if (el) el.hide();
    };
    return html`
      <div style="display:flex;flex-direction:column;gap:8px;align-items:flex-start;">
        <div style="display:flex;gap:8px;">
          <button
            @click="${(e: Event) => {
              e.stopPropagation();
              showPopover(e);
            }}"
          >
            Open
          </button>
          <button
            @click="${(e: Event) => {
              e.stopPropagation();
              hidePopover(e);
            }}"
          >
            Close
          </button>
        </div>
        <empty-tortilla-popover
          .open=${args.open}
          .defaultOpen=${args.defaultOpen}
          .openOn=${args.openOn ?? 'click'}
          .placement=${args.placement ?? 'bottom'}
          .openDelay=${args.openDelay}
          .closeDelay=${args.closeDelay}
          .offset=${args.offset}
          .closeOnOutsideClick=${args.closeOnOutsideClick ?? true}
          .closeOnEscape=${args.closeOnEscape ?? true}
          .focusOnOpen=${args.focusOnOpen ?? true}
          ?show-arrow=${Boolean(args.showArrow)}
          .label=${args.label}
          ?disable-animations=${Boolean(args.disableAnimations)}
          .outerClass=${args.outerClass}
          .triggerClass=${args.triggerClass}
          .panelClass=${args.panelClass}
          .arrowClass=${args.arrowClass}
          @emptyTortillaPopoverOpen="${args.onEmptyTortillaPopoverOpen}"
          @emptyTortillaPopoverClose="${args.onEmptyTortillaPopoverClose}"
          .strategy=${args.strategy ?? 'absolute'}
          .zIndex=${args.zIndex}
        >
          <button slot="trigger">Trigger (click still works)</button>
          <p>Opened from outside, or by its own trigger.</p>
        </empty-tortilla-popover>
      </div>
    `;
  },
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open'));
    await waitFor(() => {
      expect(args.onEmptyTortillaPopoverOpen).toHaveBeenCalledOnce();
    });
    await userEvent.click(canvas.getByText('Close'));
    await waitFor(() => {
      expect(args.onEmptyTortillaPopoverClose).toHaveBeenCalledOnce();
    });
  }),
};

// ── All Placements ─────────────────────────────────────────────────────────

export const AllPlacements: Story = {
  // `placement` is what this gallery varies across instances on purpose — one
  // args value can't drive four different placements at once — so it is the one
  // prop excluded here, via a story-local argTypes override (Storybook merges
  // this on top of meta's). Every other prop is still bound onto all four.
  argTypes: {
    placement: {
      control: false,
      description: 'Driven by this story itself (one of each), not by Controls.',
    },
  },
  render: (args) => html`
    <div style="display:flex;flex-wrap:wrap;gap:32px;padding:120px;">
      ${(['top', 'bottom', 'left', 'right'] as const).map(
        (placement) => html`
          <empty-tortilla-popover
            .open=${args.open}
            .defaultOpen=${args.defaultOpen}
            .openOn=${args.openOn ?? 'click'}
            placement="${placement}"
            .openDelay=${args.openDelay}
            .closeDelay=${args.closeDelay}
            .offset=${args.offset}
            .closeOnOutsideClick=${args.closeOnOutsideClick ?? true}
            .closeOnEscape=${args.closeOnEscape ?? true}
            .focusOnOpen=${args.focusOnOpen ?? true}
            ?show-arrow=${Boolean(args.showArrow)}
            .label=${args.label}
            ?disable-animations=${Boolean(args.disableAnimations)}
            .outerClass=${args.outerClass}
            .triggerClass=${args.triggerClass}
            .panelClass=${args.panelClass}
            .arrowClass=${args.arrowClass}
            .strategy=${args.strategy ?? 'absolute'}
            .zIndex=${args.zIndex}
          >
            <button slot="trigger">${placement}</button>
            <p style="margin:0;padding:8px;">Panel — ${placement}</p>
          </empty-tortilla-popover>
        `,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('bottom'));
    await waitFor(() => {
      expect(canvas.getByText('Panel — bottom')).toBeVisible();
    });
  }),
};

// ── No Outside Close ───────────────────────────────────────────────────────

export const NoOutsideClose: Story = {
  name: 'No Outside-Click Close',
  args: { placement: 'bottom', closeOnOutsideClick: false },
  render: (args) => html`
    <empty-tortilla-popover
      .open=${args.open}
      .defaultOpen=${args.defaultOpen}
      .openOn=${args.openOn ?? 'click'}
      .placement=${args.placement ?? 'bottom'}
      .openDelay=${args.openDelay}
      .closeDelay=${args.closeDelay}
      .offset=${args.offset}
      .closeOnOutsideClick=${args.closeOnOutsideClick ?? false}
      .closeOnEscape=${args.closeOnEscape ?? true}
      .focusOnOpen=${args.focusOnOpen ?? true}
      ?show-arrow=${Boolean(args.showArrow)}
      .label=${args.label}
      ?disable-animations=${Boolean(args.disableAnimations)}
      .outerClass=${args.outerClass}
      .triggerClass=${args.triggerClass}
      .panelClass=${args.panelClass}
      .arrowClass=${args.arrowClass}
      @emptyTortillaPopoverOpen="${args.onEmptyTortillaPopoverOpen}"
      @emptyTortillaPopoverClose="${args.onEmptyTortillaPopoverClose}"
      .strategy=${args.strategy ?? 'absolute'}
      .zIndex=${args.zIndex}
    >
      <button slot="trigger">Open (stays open on outside click)</button>
      <p>Only closes on Escape or trigger click.</p>
    </empty-tortilla-popover>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open (stays open on outside click)'));
    await waitFor(() => {
      expect(args.onEmptyTortillaPopoverOpen).toHaveBeenCalledOnce();
      expect(canvas.getByText('Only closes on Escape or trigger click.')).toBeVisible();
    });
  }),
};

// ── Tailwind Styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    placement: 'bottom-start',
    panelClass: 'min-w-[200px] rounded-lg border border-line bg-surface p-4 shadow-md',
  },
  render: (args) => html`
    <div class="inline-block p-20">
      <empty-tortilla-popover
        .open=${args.open}
        .defaultOpen=${args.defaultOpen}
        .openOn=${args.openOn ?? 'click'}
        .placement=${args.placement ?? 'bottom-start'}
        .openDelay=${args.openDelay}
        .closeDelay=${args.closeDelay}
        .offset=${args.offset}
        .closeOnOutsideClick=${args.closeOnOutsideClick ?? true}
        .closeOnEscape=${args.closeOnEscape ?? true}
        .focusOnOpen=${args.focusOnOpen ?? true}
        ?show-arrow=${Boolean(args.showArrow)}
        .label=${args.label}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .outerClass=${args.outerClass}
        .triggerClass=${args.triggerClass}
        .panelClass=${args.panelClass ??
        'min-w-[200px] rounded-lg border border-line bg-surface p-4 shadow-md'}
        .arrowClass=${args.arrowClass}
        @emptyTortillaPopoverOpen="${args.onEmptyTortillaPopoverOpen}"
        @emptyTortillaPopoverClose="${args.onEmptyTortillaPopoverClose}"
        .strategy=${args.strategy ?? 'absolute'}
        .zIndex=${args.zIndex}
      >
        <button
          slot="trigger"
          class="inline-flex h-9 cursor-pointer items-center justify-center rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Open popover
        </button>
        <div>
          <p class="mb-1 text-sm font-semibold text-fg">Tailwind Popover</p>
          <p class="text-sm text-fg-muted">Panel content styled with Tailwind classes.</p>
        </div>
      </empty-tortilla-popover>
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open popover'));
    await waitFor(() => {
      expect(args.onEmptyTortillaPopoverOpen).toHaveBeenCalledOnce();
      expect(canvas.getByText('Tailwind Popover')).toBeVisible();
    });
  }),
};

// ── DblClick Trigger ───────────────────────────────────────────────────────

export const DblClickTrigger: Story = {
  name: 'Trigger — Double-click',
  args: { openOn: 'dblclick', placement: 'bottom', label: 'Details' },
  render: (args) => html`
    <div style="padding: 80px; display: inline-block;">
      <empty-tortilla-popover
        .open=${args.open}
        .defaultOpen=${args.defaultOpen}
        .openOn=${args.openOn ?? 'dblclick'}
        .placement=${args.placement ?? 'bottom'}
        .openDelay=${args.openDelay}
        .closeDelay=${args.closeDelay}
        .offset=${args.offset}
        .closeOnOutsideClick=${args.closeOnOutsideClick ?? true}
        .closeOnEscape=${args.closeOnEscape ?? true}
        .focusOnOpen=${args.focusOnOpen ?? true}
        ?show-arrow=${Boolean(args.showArrow)}
        .label=${args.label ?? 'Details'}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .outerClass=${args.outerClass}
        .triggerClass=${args.triggerClass}
        .panelClass=${args.panelClass}
        .arrowClass=${args.arrowClass}
        @emptyTortillaPopoverOpen="${args.onEmptyTortillaPopoverOpen}"
        @emptyTortillaPopoverClose="${args.onEmptyTortillaPopoverClose}"
        .strategy=${args.strategy ?? 'absolute'}
        .zIndex=${args.zIndex}
      >
        <button slot="trigger">Double-click me</button>
        <div
          style="padding: 12px; border: 1px solid var(--demo-line); border-radius: var(--demo-radius-lg); background: var(--demo-surface); box-shadow: var(--demo-shadow); min-width: 200px;"
        >
          <p style="margin: 0; font-weight: 600;">Opened via double-click</p>
          <p style="margin: 4px 0 0; font-size: 14px; color: var(--demo-fg-muted);">
            Single click does nothing.
          </p>
        </div>
      </empty-tortilla-popover>
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.dblClick(canvas.getByText('Double-click me'));
    await waitFor(() => {
      expect(args.onEmptyTortillaPopoverOpen).toHaveBeenCalledOnce();
    });
  }),
};

// ── Hover Trigger ──────────────────────────────────────────────────────────

export const HoverTrigger: Story = {
  name: 'Trigger — Hover',
  args: {
    openOn: 'hover',
    openDelay: 0,
    placement: 'bottom',
    label: 'User profile',
    closeOnOutsideClick: false,
  },
  render: (args) => html`
    <div style="padding: 80px; display: inline-block;">
      <empty-tortilla-popover
        .open=${args.open}
        .defaultOpen=${args.defaultOpen}
        .openOn=${args.openOn ?? 'hover'}
        .placement=${args.placement ?? 'bottom'}
        .openDelay=${args.openDelay ?? 0}
        .closeDelay=${args.closeDelay}
        .offset=${args.offset}
        .closeOnOutsideClick=${args.closeOnOutsideClick ?? false}
        .closeOnEscape=${args.closeOnEscape ?? true}
        .focusOnOpen=${args.focusOnOpen ?? true}
        ?show-arrow=${Boolean(args.showArrow)}
        .label=${args.label ?? 'User profile'}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .outerClass=${args.outerClass}
        .triggerClass=${args.triggerClass}
        .panelClass=${args.panelClass}
        .arrowClass=${args.arrowClass}
        @emptyTortillaPopoverOpen="${args.onEmptyTortillaPopoverOpen}"
        @emptyTortillaPopoverClose="${args.onEmptyTortillaPopoverClose}"
        .strategy=${args.strategy ?? 'absolute'}
        .zIndex=${args.zIndex}
      >
        <button
          slot="trigger"
          style="padding: 4px 2px; text-decoration: underline; cursor: pointer; background: none; border: none; color: inherit; font: inherit; font-size: 14px;"
        >
          Jane Doe
        </button>
        <div
          style="padding: 16px; border: 1px solid var(--demo-line); border-radius: var(--demo-radius-lg); background: var(--demo-surface); box-shadow: var(--demo-shadow); width: 240px;"
        >
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
            <div
              style="width:40px;height:40px;border-radius:50%;background:var(--demo-accent);display:flex;align-items:center;justify-content:center;color:var(--demo-on-accent);font-weight:600;font-size:14px;flex-shrink:0;"
            >
              JD
            </div>
            <div>
              <p style="margin:0;font-weight:600;font-size:14px;">Jane Doe</p>
              <p style="margin:2px 0 0;font-size:12px;color:var(--demo-fg-subtle);">
                Frontend Engineer
              </p>
            </div>
          </div>
          <p style="margin:0;font-size:13px;color:var(--demo-fg-muted);line-height:1.5;">
            Building accessible design systems. Open source contributor. Coffee enthusiast.
          </p>
        </div>
      </empty-tortilla-popover>
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Jane Doe' });
    await userEvent.hover(trigger);
    await waitFor(() => {
      expect(args.onEmptyTortillaPopoverOpen).toHaveBeenCalledOnce();
    });
    await userEvent.unhover(trigger);
    await waitFor(() => {
      expect(args.onEmptyTortillaPopoverClose).toHaveBeenCalledOnce();
    });
  }),
};

// ── CSS Styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { placement: 'bottom-start' },
  render: (args) => html`
    <style>
      .css-popover-demo [data-part='panel'] {
        box-sizing: border-box;
        min-width: 200px;
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .css-popover-demo [data-part='panel'] p {
        margin: 0;
        font-size: 14px;
        line-height: 20px;
      }
      .css-popover-demo [data-part='panel'] .css-popover-title {
        margin-bottom: 4px;
        font-weight: 600;
      }
      .css-popover-demo .css-popover-body {
        color: var(--demo-fg-muted);
      }
      .css-popover-demo [data-part='trigger'] button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 0;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .css-popover-demo [data-part='trigger'] button:hover {
        background: var(--demo-accent-hover);
      }
      .css-popover-demo [data-part='trigger'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="css-popover-demo" style="padding: 80px; display: inline-block;">
      <empty-tortilla-popover
        .open=${args.open}
        .defaultOpen=${args.defaultOpen}
        .openOn=${args.openOn ?? 'click'}
        .placement=${args.placement ?? 'bottom-start'}
        .openDelay=${args.openDelay}
        .closeDelay=${args.closeDelay}
        .offset=${args.offset}
        .closeOnOutsideClick=${args.closeOnOutsideClick ?? true}
        .closeOnEscape=${args.closeOnEscape ?? true}
        .focusOnOpen=${args.focusOnOpen ?? true}
        ?show-arrow=${Boolean(args.showArrow)}
        .label=${args.label}
        ?disable-animations=${Boolean(args.disableAnimations)}
        .outerClass=${args.outerClass}
        .triggerClass=${args.triggerClass}
        .panelClass=${args.panelClass}
        .arrowClass=${args.arrowClass}
        @emptyTortillaPopoverOpen="${args.onEmptyTortillaPopoverOpen}"
        @emptyTortillaPopoverClose="${args.onEmptyTortillaPopoverClose}"
        .strategy=${args.strategy ?? 'absolute'}
        .zIndex=${args.zIndex}
      >
        <button slot="trigger">Open popover</button>
        <div>
          <p class="css-popover-title">CSS Popover</p>
          <p class="css-popover-body">Panel content styled with CSS.</p>
        </div>
      </empty-tortilla-popover>
    </div>
  `,

  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Open popover'));
    await waitFor(() => {
      expect(args.onEmptyTortillaPopoverOpen).toHaveBeenCalledOnce();
      expect(canvas.getByText('CSS Popover')).toBeVisible();
    });
  }),
};

// ── Toggle tip ─────────────────────────────────────────────────────────────

/**
 * The "toggle tip" pattern: the little "?" beside a form label that explains what a field
 * means. It is a popover, not a tooltip, and the distinction is not cosmetic.
 *
 * - **A tooltip** is `role="tooltip"` referenced by `aria-describedby`, so it is read as part
 *   of its trigger. That is wrong here — the trigger is a button called "What is a slug?",
 *   and the content is a separate thing the user asked to see. Use `role="status"` on the
 *   content instead, so it is announced when it appears without being welded onto the
 *   trigger's accessible name.
 * - **Hover-only content is unreachable** by touch and by keyboard-only users. Use a real
 *   `<button>` trigger and the default `openOn="click"`, which is what this gives you.
 * - **Name the trigger.** It is usually a bare glyph, so without an `aria-label` it announces
 *   as an unnamed button.
 *
 * No separate component is needed: popover already opens on click and wires `aria-expanded`
 * and `aria-controls` onto the slotted trigger, so a named `<button>` and a `role="status"`
 * on the content are all you add.
 */
export const ToggleTip: Story = {
  name: 'Toggle tip pattern',
  args: { placement: 'top' },
  render: (args) => html`
    <style>
      .toggletip-demo {
        padding: 80px 24px 24px;
        font-size: 14px;
        color: var(--demo-fg);
      }
      .toggletip-demo label {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .toggletip-trigger {
        box-sizing: border-box;
        width: 24px;
        height: 24px;
        margin: 0;
        padding: 0;
        border-radius: 50%;
        border: 1px solid var(--demo-line-strong);
        background: var(--demo-surface);
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 12px;
        line-height: 1;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .toggletip-trigger:hover {
        background: var(--demo-muted);
      }
      .toggletip-trigger:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .toggletip-content {
        box-sizing: border-box;
        width: 224px;
        padding: 8px 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font-size: 12px;
        line-height: 1.625;
        box-shadow: var(--demo-shadow);
      }
    </style>
    <div class="toggletip-demo">
      <label>
        Slug
        <empty-tortilla-popover
          .placement=${args.placement ?? 'top'}
          .offset=${args.offset ?? 8}
          @emptyTortillaPopoverOpen="${args.onEmptyTortillaPopoverOpen}"
          @emptyTortillaPopoverClose="${args.onEmptyTortillaPopoverClose}"
          .strategy=${args.strategy ?? 'absolute'}
          .zIndex=${args.zIndex}
          .open=${args.open}
          .defaultOpen=${args.defaultOpen}
          .openOn=${args.openOn ?? 'click'}
          .openDelay=${args.openDelay ?? 300}
          .closeDelay=${args.closeDelay ?? 200}
          .closeOnOutsideClick=${args.closeOnOutsideClick ?? true}
          .closeOnEscape=${args.closeOnEscape ?? true}
          .focusOnOpen=${args.focusOnOpen ?? true}
          .showArrow=${Boolean(args.showArrow)}
          .outerClass=${args.outerClass}
          .triggerClass=${args.triggerClass}
          .panelClass=${args.panelClass}
          .arrowClass=${args.arrowClass}
          .label=${args.label}
          .disableAnimations=${Boolean(args.disableAnimations)}
        >
          <!-- A real button, named: the glyph alone has no accessible name. openOn defaults
               to "click", and the popover wires aria-expanded/aria-controls onto it. -->
          <button slot="trigger" class="toggletip-trigger" aria-label="What is a slug?">?</button>
          <!-- role="status", never role="tooltip" — see this story's description. -->
          <div class="toggletip-content" role="status">
            The URL-safe version of the title, used in the page address.
          </div>
        </empty-tortilla-popover>
      </label>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[slot="trigger"]')!;
    expect(trigger.tagName.toLowerCase()).toBe('button');
    expect(trigger).toHaveAttribute('aria-label', 'What is a slug?');
    // Popover wires this itself — the pattern needs no extra ARIA from the consumer.
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(trigger);
    await waitFor(() => {
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
    });
    expect(canvasElement.querySelector('.toggletip-content')).toHaveAttribute('role', 'status');
  }),
};

// ── Pairs: toggletip, info label, citation ──────────────────────────────────────────
// Every prop bound through args, as the stories above; only the slotted trigger and panel
// content differ. The behaviours (Escape, hover, roles) are the popover's own.

// No whitespace around the host: inline in running text (the citation), a space before or after
// it would sit between the word and its mark.
const renderPopoverPair = (args: Record<string, any>, slot: ReturnType<typeof html>) =>
  html`<empty-tortilla-popover
    .open=${args.open}
    .defaultOpen=${args.defaultOpen}
    .openOn=${args.openOn ?? 'click'}
    .placement=${args.placement ?? 'top'}
    .openDelay=${args.openDelay ?? 300}
    .closeDelay=${args.closeDelay ?? 200}
    .offset=${args.offset ?? 8}
    .closeOnOutsideClick=${args.closeOnOutsideClick ?? true}
    .closeOnEscape=${args.closeOnEscape ?? true}
    .focusOnOpen=${args.focusOnOpen ?? true}
    ?show-arrow=${Boolean(args.showArrow)}
    .label=${args.label}
    ?disable-animations=${Boolean(args.disableAnimations)}
    .outerClass=${args.outerClass}
    .triggerClass=${args.triggerClass}
    .panelClass=${args.panelClass}
    .arrowClass=${args.arrowClass}
    @emptyTortillaPopoverOpen="${args.onEmptyTortillaPopoverOpen}"
    @emptyTortillaPopoverClose="${args.onEmptyTortillaPopoverClose}"
    .strategy=${args.strategy ?? 'absolute'}
    .zIndex=${args.zIndex}
    .anchor=${args.anchor}
  >
    ${slot}
  </empty-tortilla-popover>`;

/** Click opens, Escape closes, the content is a status region — never a tooltip. */
const toggletipPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const trigger = canvasElement.querySelector<HTMLElement>('[slot="trigger"]')!;
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await userEvent.click(trigger);
  await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
  expect(canvasElement.querySelector('[role="status"]')).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
};

/**
 * A glyph button beside plain text whose content is a `role="status"` region, announced when
 * it opens. Compare Info label, where the button sits beside a real field label and the content
 * is plain guidance read when the reader moves into it.
 */
export const TailwindToggletip: Story = {
  name: 'Tailwind — Toggletip',
  parameters: { tailwind: true },
  args: {
    placement: 'top',
    outerClass: 'inline-flex',
    panelClass:
      'w-56 rounded-lg border border-line bg-surface px-3 py-2 text-xs leading-relaxed text-fg shadow-md',
  },
  render: (args) => html`
    <div class="flex items-center gap-1.5 pt-20 text-sm text-fg">
      <span>Slug</span>
      ${renderPopoverPair(
        args,
        html`
          <button
            slot="trigger"
            type="button"
            class="grid h-6 w-6 cursor-pointer place-items-center rounded-full border border-line-strong bg-surface text-xs leading-none text-fg-muted hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            aria-label="What is a slug?"
          >
            ?
          </button>
          <div role="status">The URL-safe version of the title, used in the page address.</div>
        `,
      )}
    </div>
  `,
  play: inTestRunner(toggletipPlay),
};

/**
 * A glyph button beside plain text whose content is a `role="status"` region, announced when
 * it opens. Compare Info label, where the button sits beside a real field label and the content
 * is plain guidance read when the reader moves into it.
 */
export const CSSToggletip: Story = {
  name: 'CSS — Toggletip',
  parameters: { tailwind: false },
  args: { placement: 'top', outerClass: 'tt-pop' },
  render: (args) => html`
    <style>
      .tt-demo {
        display: flex;
        align-items: center;
        gap: 6px;
        padding-top: 80px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .tt-demo .tt-pop {
        display: inline-flex;
      }
      .tt-demo [slot='trigger'] {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 24px;
        height: 24px;
        margin: 0;
        padding: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: 50%;
        background: var(--demo-surface);
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 12px;
        line-height: 1;
        cursor: pointer;
      }
      .tt-demo [slot='trigger']:hover {
        background: var(--demo-muted);
      }
      .tt-demo [slot='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .tt-demo [data-part='panel'] {
        box-sizing: border-box;
        width: 224px;
        padding: 8px 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font-size: 12px;
        line-height: 1.625;
        box-shadow: var(--demo-shadow);
      }
    </style>
    <div class="tt-demo">
      <span>Slug</span>
      ${renderPopoverPair(
        args,
        html`
          <button slot="trigger" type="button" aria-label="What is a slug?">?</button>
          <div role="status">The URL-safe version of the title, used in the page address.</div>
        `,
      )}
    </div>
  `,
  play: inTestRunner(toggletipPlay),
};

/** A help icon-button after the label opens a popover with the field's guidance. */
const infoLabelPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const help = canvas.getByRole('button', { name: 'About the company name' });
  await userEvent.click(help);
  await waitFor(() => expect(canvas.getByText(/Use the registered name/)).toBeVisible());
  expect(canvas.getByRole('textbox', { name: 'Company name' })).toBeInTheDocument();
};

/**
 * A help button beside a field's real `<label>`; the content is plain guidance, not a live
 * region, read when the reader moves into it. Compare Toggletip, whose content is a
 * `role="status"` region announced as soon as it opens.
 */
export const TailwindInfoLabel: Story = {
  name: 'Tailwind — Info label',
  parameters: { tailwind: true },
  args: {
    placement: 'right',
    outerClass: 'inline-flex',
    panelClass: 'w-56 rounded-lg border border-line bg-surface p-3 text-sm text-fg-muted shadow-md',
  },
  render: (args) => html`
    <div class="flex w-80 max-w-full flex-col gap-1.5 pt-6">
      <div class="flex items-center gap-1.5 leading-5">
        <empty-tortilla-label
          for="il-tw"
          label="Company name"
          outer-class="text-sm font-medium text-fg"
        ></empty-tortilla-label>
        ${renderPopoverPair(
          args,
          html`
            <button
              slot="trigger"
              type="button"
              class="grid h-6 w-6 cursor-pointer place-items-center rounded-full text-fg-subtle hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              aria-label="About the company name"
            >
              <empty-tortilla-icon icon="lucide:info" size="14"></empty-tortilla-icon>
            </button>
            <p class="m-0">Use the registered name as it appears on your tax documents.</p>
          `,
        )}
      </div>
      <input
        id="il-tw"
        type="text"
        autocomplete="organization"
        class="h-9 rounded-md border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      />
    </div>
  `,
  play: inTestRunner(infoLabelPlay),
};

/**
 * A help button beside a field's real `<label>`; the content is plain guidance, not a live
 * region, read when the reader moves into it. Compare Toggletip, whose content is a
 * `role="status"` region announced as soon as it opens.
 */
export const CSSInfoLabel: Story = {
  name: 'CSS — Info label',
  parameters: { tailwind: false },
  args: { placement: 'right', outerClass: 'il-pop' },
  render: (args) => html`
    <style>
      .il-demo {
        display: flex;
        flex-direction: column;
        gap: 6px;
        width: 320px;
        max-width: 100%;
        padding-top: 24px;
      }
      .il-demo .il-row {
        display: flex;
        align-items: center;
        gap: 6px;
        line-height: 20px;
      }
      .il-demo [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .il-demo .il-pop {
        display: inline-flex;
      }
      /* The trigger hugs its icon: no UA padding, border-box, no inline gap under the svg. */
      .il-demo [slot='trigger'] {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 24px;
        height: 24px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: transparent;
        color: var(--demo-fg-subtle);
        line-height: 0;
        cursor: pointer;
      }
      .il-demo [slot='trigger'] empty-tortilla-icon {
        display: inline-flex;
      }
      .il-demo [slot='trigger']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .il-demo [slot='trigger']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .il-demo [data-part='panel'] {
        box-sizing: border-box;
        width: 224px;
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
        box-shadow: var(--demo-shadow);
      }
      .il-demo [data-part='panel'] p {
        margin: 0;
      }
      .il-demo input {
        box-sizing: border-box;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
      }
      .il-demo input::placeholder {
        color: var(--demo-fg-subtle);
      }
      .il-demo input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="il-demo">
      <div class="il-row">
        <empty-tortilla-label for="il-css" label="Company name"></empty-tortilla-label>
        ${renderPopoverPair(
          args,
          html`
            <button slot="trigger" type="button" aria-label="About the company name">
              <empty-tortilla-icon icon="lucide:info" size="14"></empty-tortilla-icon>
            </button>
            <p>Use the registered name as it appears on your tax documents.</p>
          `,
        )}
      </div>
      <input id="il-css" type="text" autocomplete="organization" />
    </div>
  `,
  play: inTestRunner(infoLabelPlay),
};

/** Hovering a citation mark previews the source: its title and a link to it. */
const citationPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const mark = canvasElement.querySelector<HTMLElement>('[slot="trigger"]')!;
  await userEvent.hover(mark);
  await waitFor(() => expect(canvas.getByText('Headless UI patterns')).toBeVisible(), {
    timeout: 2000,
  });
  // A fragment, not the site: a story link never takes the canvas away from the story.
  expect(canvas.getByRole('link', { name: /example\.org/ })).toHaveAttribute(
    'href',
    '#headless-ui-patterns',
  );
};

export const TailwindCitation: Story = {
  name: 'Tailwind — Citation',
  parameters: { tailwind: true },
  args: {
    openOn: 'hover',
    placement: 'top',
    outerClass: 'inline-flex align-super',
    panelClass: 'w-64 rounded-lg border border-line bg-surface p-3 text-xs leading-[1.4] shadow-md',
  },
  render: (args) => html`
    <p class="max-w-md pt-24 text-sm leading-relaxed text-fg">
      Headless components ship behaviour and leave every pixel to the
      consumer${renderPopoverPair(
        args,
        html`
          <button
            slot="trigger"
            type="button"
            class="mx-0.5 cursor-pointer rounded-sm px-1 text-[11px] font-semibold text-accent-fg hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
            aria-label="Source 1"
          >
            [1]
          </button>
          <p class="m-0 font-semibold text-fg">Headless UI patterns</p>
          <a
            href="#headless-ui-patterns"
            class="mt-1.5 block w-fit max-w-full truncate rounded-sm text-accent-fg underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >example.org/headless-ui-patterns</a
          >
        `,
      )}.
      That is the whole contract.
    </p>
  `,
  play: inTestRunner(citationPlay),
};

export const CSSCitation: Story = {
  name: 'CSS — Citation',
  parameters: { tailwind: false },
  args: { openOn: 'hover', placement: 'top', outerClass: 'cite-pop' },
  render: (args) => html`
    <style>
      .cite-demo {
        max-width: 28rem;
        margin: 0;
        padding-top: 96px;
        font-size: 14px;
        line-height: 1.625;
        color: var(--demo-fg);
      }
      .cite-demo .cite-pop {
        display: inline-flex;
        vertical-align: super;
      }
      .cite-demo [slot='trigger'] {
        margin: 0 2px;
        padding: 0 4px;
        border: 0;
        border-radius: var(--demo-radius-sm);
        background: transparent;
        color: var(--demo-accent-fg);
        font: inherit;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }
      .cite-demo [slot='trigger']:hover {
        background: var(--demo-accent-soft);
      }
      .cite-demo [slot='trigger']:focus-visible,
      .cite-demo [data-part='panel'] a:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* In running text the ring sits in the mark's 2px margins, clear of the word and the
         full stop on either side. */
      .cite-demo [slot='trigger']:focus-visible {
        outline-offset: 0;
      }
      .cite-demo [data-part='panel'] {
        box-sizing: border-box;
        width: 256px;
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        font-size: 12px;
        line-height: 1.4;
        box-shadow: var(--demo-shadow);
      }
      .cite-demo [data-part='panel'] p {
        margin: 0;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .cite-demo [data-part='panel'] a {
        display: block;
        width: fit-content;
        max-width: 100%;
        margin-top: 6px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        border-radius: var(--demo-radius-sm);
        color: var(--demo-accent-fg);
      }
    </style>
    <p class="cite-demo">
      Headless components ship behaviour and leave every pixel to the
      consumer${renderPopoverPair(
        args,
        html`
          <button slot="trigger" type="button" aria-label="Source 1">[1]</button>
          <p>Headless UI patterns</p>
          <a href="#headless-ui-patterns">example.org/headless-ui-patterns</a>
        `,
      )}.
      That is the whole contract.
    </p>
  `,
  play: inTestRunner(citationPlay),
};

// ── Notifications panel (Carbon) ──────────────────────────────────────────
//
// A bell trigger whose name carries the unread count, a panel listing the notifications with an
// unread marker each, and "Mark all as read" — composed from popover and a plain list, no new tag.

const NOTIFICATIONS = [
  { title: 'Deployment finished', body: 'site-preview is live.', time: '2 min ago', unread: true },
  { title: 'New comment', body: 'Sam replied to your review.', time: '1 h ago', unread: true },
  { title: 'Invoice ready', body: 'September is available.', time: 'Yesterday', unread: true },
  { title: 'Password changed', body: 'From a new device.', time: 'Mon', unread: false },
];

/**
 * Clears every unread marker in the demo and rewrites the bell's count and name. The button
 * then has nothing left to do, and says so with `aria-disabled`: it was just pressed and holds
 * focus, which a native `disabled` would drop to the page.
 */
const markAllRead = (e: Event) => {
  const button = e.currentTarget as HTMLButtonElement;
  if (button.getAttribute('aria-disabled') === 'true') return;
  const root = button.closest<HTMLElement>('[data-notif-demo]')!;
  root.querySelectorAll('[data-unread]').forEach((li) => li.removeAttribute('data-unread'));
  root.querySelectorAll('[data-unread-label]').forEach((el) => el.remove());
  root.querySelector('[data-notif-count]')?.remove();
  root.querySelector('[slot="trigger"]')!.setAttribute('aria-label', 'Notifications, none unread');
  button.setAttribute('aria-disabled', 'true');
};

const unreadCount = NOTIFICATIONS.filter((n) => n.unread).length;
const bellLabel = `Notifications, ${formatNumber(unreadCount)} unread`;

const bellIcon = html`<svg
  viewBox="0 0 24 24"
  width="20"
  height="20"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
</svg>`;

/** Opens on click, lists three unread, and "Mark all as read" clears them and the count. */
const notificationsPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const bell = canvas.getByRole('button', { name: /Notifications, 3 unread/ });
  await userEvent.click(bell);
  await waitFor(() => expect(canvas.getByText('Deployment finished')).toBeVisible());
  expect(canvasElement.querySelectorAll('[data-unread]')).toHaveLength(3);
  const markAll = canvas.getByRole('button', { name: 'Mark all as read' });
  await userEvent.click(markAll);
  expect(canvasElement.querySelectorAll('[data-unread]')).toHaveLength(0);
  expect(bell).toHaveAttribute('aria-label', 'Notifications, none unread');
  // Nothing left to mark: the button says so and keeps the focus it was pressed with.
  expect(markAll).toHaveAttribute('aria-disabled', 'true');
  expect(markAll).toHaveFocus();
};

export const TailwindNotificationsPanel: Story = {
  name: 'Tailwind — Notifications panel',
  parameters: { tailwind: true },
  args: {
    placement: 'bottom-end',
    label: 'Notifications',
    outerClass: 'inline-flex',
    panelClass:
      'w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-line bg-surface shadow-md',
  },
  render: (args) => html`
    <div data-notif-demo class="flex justify-end p-4 pb-96" style="max-width: 28rem">
      ${renderPopoverPair(
        args,
        html`
          <button
            slot="trigger"
            type="button"
            aria-label=${bellLabel}
            class="relative grid h-10 w-10 cursor-pointer place-items-center rounded-full text-fg-muted hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            ${bellIcon}
            <!-- On the button's corner, ringed off from the bell: further in, it covered the
                 bell's right shoulder and the bell read as off-centre. -->
            <span
              data-notif-count
              aria-hidden="true"
              class="absolute -end-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-semibold leading-none text-on-danger ring-2 ring-surface"
              >${formatNumber(unreadCount)}</span
            >
          </button>
          <div class="flex items-center justify-between gap-2 border-b border-line py-2 ps-4 pe-2">
            <h2 class="m-0 text-sm font-semibold text-fg">Notifications</h2>
            <button
              type="button"
              class="inline-flex h-8 cursor-pointer items-center rounded-md px-2.5 text-[13px] leading-5 font-medium text-accent-fg hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-transparent"
              @click=${markAllRead}
            >
              Mark all as read
            </button>
          </div>
          <!-- A scrolling list holds no focusable item, so it takes focus itself (keyboard scrolling). -->
          <ul
            class="m-0 max-h-80 list-none overflow-auto p-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
            tabindex="0"
            aria-label="Notifications"
          >
            ${NOTIFICATIONS.map(
              (n) => html`
                <li
                  ?data-unread=${n.unread}
                  class="group flex gap-3 border-b border-line px-4 py-3 last:border-0 data-[unread]:bg-accent-soft"
                >
                  <span
                    aria-hidden="true"
                    class="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-transparent group-data-[unread]:bg-accent"
                  ></span>
                  <div class="min-w-0 flex-1">
                    <p class="m-0 text-sm font-medium text-fg">
                      ${n.unread
                        ? html`<span data-unread-label class="sr-only">Unread: </span>`
                        : null}${n.title}
                    </p>
                    <p class="m-0 text-sm text-fg-muted">${n.body}</p>
                    <p class="m-0 mt-1 text-xs text-fg-subtle">${n.time}</p>
                  </div>
                </li>
              `,
            )}
          </ul>
        `,
      )}
    </div>
  `,
  play: inTestRunner(notificationsPlay),
};

export const CSSNotificationsPanel: Story = {
  name: 'CSS — Notifications panel',
  parameters: { tailwind: false },
  args: { placement: 'bottom-end', label: 'Notifications', outerClass: 'np-pop' },
  render: (args) => html`
    <style>
      .np-demo {
        display: flex;
        justify-content: flex-end;
        box-sizing: border-box;
        max-width: 28rem;
        padding: 16px 16px 384px;
      }
      .np-demo .np-pop {
        display: inline-flex;
      }
      .np-demo [slot='trigger'] {
        position: relative;
        display: grid;
        place-items: center;
        box-sizing: border-box;
        width: 40px;
        height: 40px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        cursor: pointer;
      }
      .np-demo [slot='trigger'] svg {
        display: block;
      }
      .np-demo [slot='trigger']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .np-demo [slot='trigger']:focus-visible,
      .np-demo .np-mark:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* On the button's corner, ringed off from the bell: further in, it covered the bell's
         right shoulder and the bell read as off-centre. */
      .np-demo [data-notif-count] {
        position: absolute;
        top: -2px;
        inset-inline-end: -2px;
        box-shadow: 0 0 0 2px var(--demo-surface);
        min-width: 16px;
        height: 16px;
        padding: 0 4px;
        box-sizing: border-box;
        border-radius: 9999px;
        background: var(--demo-danger);
        color: var(--demo-on-danger);
        display: grid;
        place-items: center;
        font-size: 10px;
        font-weight: 600;
        line-height: 1;
      }
      .np-demo [data-part='panel'] {
        box-sizing: border-box;
        width: 320px;
        max-width: calc(100vw - 32px);
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .np-demo .np-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding-block: 8px;
        padding-inline: 16px 8px;
        border-bottom: 1px solid var(--demo-line);
      }
      .np-demo h2 {
        margin: 0;
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .np-demo .np-mark {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        height: 32px;
        margin: 0;
        padding: 0 10px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-accent-fg);
        font: inherit;
        font-size: 13px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .np-demo .np-mark:hover {
        background: var(--demo-accent-soft);
      }
      .np-demo .np-mark[aria-disabled='true'] {
        background: transparent;
        opacity: 0.5;
        cursor: not-allowed;
      }
      .np-demo ul {
        max-height: 320px;
        margin: 0;
        padding: 0;
        overflow: auto;
        list-style: none;
      }
      .np-demo ul:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .np-demo li {
        display: flex;
        gap: 12px;
        padding: 12px 16px;
        border-bottom: 1px solid var(--demo-line);
      }
      .np-demo li:last-child {
        border-bottom: 0;
      }
      .np-demo li[data-unread] {
        background: var(--demo-accent-soft);
      }
      .np-demo .np-dot {
        flex: none;
        width: 8px;
        height: 8px;
        margin-top: 6px;
        border-radius: 50%;
      }
      .np-demo li[data-unread] .np-dot {
        background: var(--demo-accent);
      }
      .np-demo .np-body {
        flex: 1;
        min-width: 0;
      }
      .np-demo p {
        margin: 0;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .np-demo .np-title {
        font-weight: 500;
        color: var(--demo-fg);
      }
      .np-demo .np-time {
        margin-top: 4px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .np-demo .np-sr {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        padding: 0;
        border: 0;
        overflow: hidden;
        clip: rect(0 0 0 0);
        white-space: nowrap;
      }
    </style>
    <div class="np-demo" data-notif-demo>
      ${renderPopoverPair(
        args,
        html`
          <button slot="trigger" type="button" aria-label=${bellLabel}>
            ${bellIcon}
            <span data-notif-count aria-hidden="true">${formatNumber(unreadCount)}</span>
          </button>
          <div class="np-head">
            <h2>Notifications</h2>
            <button type="button" class="np-mark" @click=${markAllRead}>Mark all as read</button>
          </div>
          <ul tabindex="0" aria-label="Notifications">
            ${NOTIFICATIONS.map(
              (n) => html`
                <li ?data-unread=${n.unread}>
                  <span class="np-dot" aria-hidden="true"></span>
                  <div class="np-body">
                    <p class="np-title">
                      ${n.unread
                        ? html`<span data-unread-label class="np-sr">Unread: </span>`
                        : null}${n.title}
                    </p>
                    <p>${n.body}</p>
                    <p class="np-time">${n.time}</p>
                  </div>
                </li>
              `,
            )}
          </ul>
        `,
      )}
    </div>
  `,
  play: inTestRunner(notificationsPlay),
};

// ── Variation pairs (2026-11-15): arrow, double-click, manual, external anchor ────────
//
// Each big variation of the popover gets its own styled pair, drawn with the same popup recipe
// as the pairs above. They all render through renderPopoverPair, so every control stays live.

type PopoverEl = HTMLElement & { show(): Promise<void>; hide(): Promise<void> };
const popoverOf = (el: EventTarget | null) =>
  (el as Element | null)?.closest<PopoverEl>('empty-tortilla-popover') ?? null;

// ── With arrow ──
//
// The arrow is a rotated square the popover places on whichever side the panel resolved to.
// The popover does not say which side that is, so the arrow carries a full border and the
// panel content sits in a wrapper painted over the arrow's inner half: what stays visible is
// the outer half, whose fill covers the panel border at its base. That joins cleanly on all
// four sides, flips included, with no per-side rule.

/** Click opens a labelled panel with an arrow placed against the trigger. */
const withArrowPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('button', { name: 'Pro plan' }));
  const dialog = await canvas.findByRole('dialog', { name: 'Pro plan' });
  const arrow = dialog.querySelector<HTMLElement>('[data-part="arrow"]')!;
  expect(arrow).toBeInTheDocument();
  await waitFor(() => expect(arrow.style.left).not.toBe(''));
};

const PLAN_FEATURES = ['Unlimited projects', `${formatNumber(50)} GB storage`, 'Priority support'];

export const TailwindWithArrow: Story = {
  name: 'Tailwind — With arrow',
  parameters: { tailwind: true },
  args: {
    placement: 'bottom',
    showArrow: true,
    label: 'Pro plan',
    outerClass: 'inline-flex',
    panelClass:
      'isolate w-64 max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-surface shadow-md',
    arrowClass: 'absolute size-2 rotate-45 border border-line bg-surface',
  },
  render: (args) => html`
    <div class="px-4 pb-56 pt-4">
      ${renderPopoverPair(
        args,
        html`
          <button
            slot="trigger"
            type="button"
            class="inline-flex h-9 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Pro plan
          </button>
          <div class="relative z-10 rounded-[7px] bg-surface p-4">
            <p class="m-0 text-sm font-semibold text-fg">Pro plan</p>
            <ul class="m-0 mt-2 flex list-none flex-col gap-1 p-0 text-sm text-fg-muted">
              ${PLAN_FEATURES.map((f) => html`<li>${f}</li>`)}
            </ul>
            <a
              href="#pricing"
              class="mt-3 block w-fit rounded-sm text-sm font-medium text-accent-fg underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >Compare plans</a
            >
          </div>
        `,
      )}
    </div>
  `,
  play: inTestRunner(withArrowPlay),
};

export const CSSWithArrow: Story = {
  name: 'CSS — With arrow',
  parameters: { tailwind: false },
  args: {
    placement: 'bottom',
    showArrow: true,
    label: 'Pro plan',
    outerClass: 'wa-pop',
    arrowClass: 'wa-arrow',
  },
  render: (args) => html`
    <style>
      .wa-demo {
        padding: 16px 16px 224px;
      }
      .wa-demo .wa-pop {
        display: inline-flex;
      }
      .wa-demo [slot='trigger'] {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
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
      .wa-demo [slot='trigger']:hover {
        background: var(--demo-muted);
      }
      .wa-demo [slot='trigger']:focus-visible,
      .wa-demo [data-part='panel'] a:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .wa-demo [data-part='panel'] {
        isolation: isolate;
        box-sizing: border-box;
        width: 256px;
        max-width: calc(100vw - 32px);
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      /* Painted over the arrow's inner half; see the comment above the Tailwind twin. */
      .wa-demo .wa-body {
        position: relative;
        z-index: 10;
        padding: 16px;
        border-radius: 7px;
        background: var(--demo-surface);
      }
      .wa-demo .wa-arrow {
        position: absolute;
        box-sizing: border-box;
        width: 8px;
        height: 8px;
        border: 1px solid var(--demo-line);
        background: var(--demo-surface);
        transform: rotate(45deg);
      }
      .wa-demo .wa-title {
        margin: 0;
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .wa-demo ul {
        display: flex;
        flex-direction: column;
        gap: 4px;
        margin: 8px 0 0;
        padding: 0;
        list-style: none;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .wa-demo [data-part='panel'] a {
        display: block;
        width: fit-content;
        margin-top: 12px;
        border-radius: var(--demo-radius-sm);
        color: var(--demo-accent-fg);
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
      }
    </style>
    <div class="wa-demo">
      ${renderPopoverPair(
        args,
        html`
          <button slot="trigger" type="button">Pro plan</button>
          <div class="wa-body">
            <p class="wa-title">Pro plan</p>
            <ul>
              ${PLAN_FEATURES.map((f) => html`<li>${f}</li>`)}
            </ul>
            <a href="#pricing">Compare plans</a>
          </div>
        `,
      )}
    </div>
  `,
  play: inTestRunner(withArrowPlay),
};

// ── Double-click: rename in place ──
//
// openOn="dblclick" suits an object that a single click already selects, such as a file in a
// list. The popover also opens on Enter, so the visible hint, placed above the file where the
// open panel cannot cover it, names both. Focus moves to the
// field when the panel opens, Save writes the name back and the popover returns focus to the
// file.

/** Seeds the field with the current name and focuses it once the panel has rendered. */
const prepareRename = (e: Event) => {
  const pop = e.target as PopoverEl;
  const input = pop.querySelector<HTMLInputElement>('input[name="filename"]');
  const current = pop.querySelector('[data-file-name]');
  if (!input || !current) return;
  input.value = current.textContent?.trim() ?? '';
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      input.focus();
      input.select();
    }),
  );
};

const saveRename = (e: Event) => {
  e.preventDefault();
  const form = e.currentTarget as HTMLFormElement;
  const pop = popoverOf(form);
  const name = (form.elements.namedItem('filename') as HTMLInputElement).value.trim();
  const current = pop?.querySelector('[data-file-name]');
  if (name && current) current.textContent = name;
  void pop?.hide();
};

const cancelRename = (e: Event) => void popoverOf(e.currentTarget)?.hide();

const fileIcon = html`<svg
  viewBox="0 0 24 24"
  width="16"
  height="16"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
  <path d="M14 3v6h6" />
</svg>`;

/** One click does nothing; a double-click opens the form, and Enter in it saves the new name. */
const renamePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const file = canvas.getByRole('button', { name: 'Q3 report.pdf' });
  await userEvent.click(file);
  expect(canvas.queryByRole('dialog', { name: 'Rename file' })).toBeNull();
  await userEvent.dblClick(file);
  const input = await canvas.findByRole('textbox', { name: 'File name' });
  await waitFor(() => expect(input).toHaveFocus());
  await userEvent.clear(input);
  await userEvent.type(input, 'Q4 report.pdf{Enter}');
  await waitFor(() => expect(canvas.getByRole('button', { name: 'Q4 report.pdf' })).toHaveFocus());
};

export const TailwindDoubleClickRename: Story = {
  name: 'Tailwind — Double-click rename',
  parameters: { tailwind: true },
  args: {
    openOn: 'dblclick',
    placement: 'bottom-start',
    label: 'Rename file',
    panelClass:
      'w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-surface p-3 shadow-md',
  },
  render: (args) => html`
    <div class="flex flex-col items-start gap-1 pb-52" @emptyTortillaPopoverOpen=${prepareRename}>
      <p id="rename-hint-tw" class="m-0 ps-2 text-xs text-fg-subtle">
        Double-click or press Enter to rename
      </p>
      ${renderPopoverPair(
        args,
        html`
          <button
            slot="trigger"
            type="button"
            aria-describedby="rename-hint-tw"
            class="inline-flex h-8 cursor-pointer items-center gap-2 rounded-md px-2 text-sm text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span class="text-fg-subtle">${fileIcon}</span>
            <span data-file-name>Q3 report.pdf</span>
          </button>
          <form class="m-0 flex flex-col gap-3" @submit=${saveRename}>
            <label class="flex flex-col gap-1.5 text-sm font-medium text-fg">
              File name
              <input
                name="filename"
                type="text"
                autocomplete="off"
                spellcheck="false"
                class="h-9 rounded-md border border-line-strong bg-surface px-3 text-sm font-normal text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
            </label>
            <div class="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                class="inline-flex h-9 cursor-pointer items-center rounded-md px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                @click=${cancelRename}
              >
                Cancel
              </button>
              <button
                type="submit"
                class="inline-flex h-9 cursor-pointer items-center rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Save
              </button>
            </div>
          </form>
        `,
      )}
    </div>
  `,
  play: inTestRunner(renamePlay),
};

export const CSSDoubleClickRename: Story = {
  name: 'CSS — Double-click rename',
  parameters: { tailwind: false },
  args: { openOn: 'dblclick', placement: 'bottom-start', label: 'Rename file' },
  render: (args) => html`
    <style>
      .rn-demo {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
        padding-bottom: 208px;
      }
      .rn-demo button {
        margin: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        cursor: pointer;
      }
      .rn-demo button:hover {
        background: var(--demo-muted);
      }
      .rn-demo button:focus-visible,
      .rn-demo input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .rn-demo [slot='trigger'] {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        height: 32px;
        padding: 0 8px;
        font-weight: 400;
      }
      .rn-demo .rn-icon {
        display: inline-flex;
        color: var(--demo-fg-subtle);
      }
      .rn-demo [data-part='panel'] {
        box-sizing: border-box;
        width: 288px;
        max-width: calc(100vw - 32px);
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .rn-demo form {
        display: flex;
        flex-direction: column;
        gap: 12px;
        margin: 0;
      }
      .rn-demo label {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .rn-demo input {
        box-sizing: border-box;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        font-weight: 400;
        line-height: 20px;
      }
      .rn-demo .rn-actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
      }
      .rn-demo .rn-actions button {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
        height: 36px;
        padding: 0 12px;
      }
      .rn-demo .rn-actions button[type='submit'] {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .rn-demo .rn-actions button[type='submit']:hover {
        background: var(--demo-accent-hover);
      }
      .rn-demo .rn-hint {
        margin: 0;
        padding-inline-start: 8px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
    </style>
    <div class="rn-demo" @emptyTortillaPopoverOpen=${prepareRename}>
      <p id="rename-hint-css" class="rn-hint">Double-click or press Enter to rename</p>
      ${renderPopoverPair(
        args,
        html`
          <button slot="trigger" type="button" aria-describedby="rename-hint-css">
            <span class="rn-icon">${fileIcon}</span>
            <span data-file-name>Q3 report.pdf</span>
          </button>
          <form @submit=${saveRename}>
            <label>
              File name
              <input name="filename" type="text" autocomplete="off" spellcheck="false" />
            </label>
            <div class="rn-actions">
              <button type="button" @click=${cancelRename}>Cancel</button>
              <button type="submit">Save</button>
            </div>
          </form>
        `,
      )}
    </div>
  `,
  play: inTestRunner(renamePlay),
};

// ── Manual: password rules ──
//
// openOn="manual" wires nothing to the trigger and writes no ARIA onto it, which is what a
// text field needs: a click places the caret and must never toggle a panel. The story drives
// the popover itself (focus shows it, blur hides it, typing re-shows it after Escape) and owns
// the field's semantics: the rules are its description, and each one says met or not met in
// text as well as with its icon.

const PASSWORD_RULES = [
  {
    id: 'length',
    text: `At least ${formatNumber(12)} characters`,
    test: (v: string) => v.length >= 12,
  },
  { id: 'number', text: 'One number', test: (v: string) => /\d/.test(v) },
  { id: 'symbol', text: 'One symbol', test: (v: string) => /[^\p{L}\p{N}\s]/u.test(v) },
];

const showPasswordRules = (e: Event) => void popoverOf(e.currentTarget)?.show();
const hidePasswordRules = (e: Event) => void popoverOf(e.currentTarget)?.hide();

/** Marks each rule met or not as the user types, and re-shows the panel after an Escape. */
const checkPasswordRules = (e: Event) => {
  const input = e.currentTarget as HTMLInputElement;
  const pop = popoverOf(input);
  if (!pop) return;
  for (const rule of PASSWORD_RULES) {
    const item = pop.querySelector(`[data-rule="${rule.id}"]`);
    const met = rule.test(input.value);
    item?.toggleAttribute('data-met', met);
    const state = item?.querySelector('[data-rule-state]');
    if (state) state.textContent = met ? 'Met: ' : 'Not met: ';
  }
  void pop.show();
};

const ruleUnmetIcon = html`<svg
  viewBox="0 0 24 24"
  width="16"
  height="16"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  aria-hidden="true"
>
  <circle cx="12" cy="12" r="8" />
</svg>`;

const ruleMetIcon = html`<svg
  viewBox="0 0 24 24"
  width="16"
  height="16"
  fill="none"
  stroke="currentColor"
  stroke-width="2.5"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <path d="M5 12.5l4.5 4.5L19 7.5" />
</svg>`;

/** Focus shows the rules, typing marks them, and leaving the field hides them; no ARIA added. */
const passwordRulesPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const input = canvas.getByLabelText('New password');
  await userEvent.click(input);
  await waitFor(() => expect(canvas.getByText('Your password needs')).toBeVisible());
  expect(input).not.toHaveAttribute('aria-expanded');
  await userEvent.type(input, 'tortilla7');
  expect(canvasElement.querySelector('[data-rule="number"]')).toHaveAttribute('data-met');
  expect(canvasElement.querySelector('[data-rule="length"]')).not.toHaveAttribute('data-met');
  await userEvent.tab();
  await waitFor(() => expect(canvas.getByText('Your password needs')).not.toBeVisible());
};

export const TailwindPasswordRules: Story = {
  name: 'Tailwind — Password rules (manual)',
  parameters: { tailwind: true },
  args: {
    openOn: 'manual',
    placement: 'bottom-start',
    panelClass:
      'w-64 max-w-[calc(100vw-2rem)] rounded-lg border border-line bg-surface p-3 shadow-md',
  },
  render: (args) => html`
    <div class="flex w-80 max-w-full flex-col gap-1.5 pb-40">
      <label for="pw-tw" class="text-sm font-medium text-fg">New password</label>
      ${renderPopoverPair(
        args,
        html`
          <input
            slot="trigger"
            id="pw-tw"
            type="password"
            autocomplete="new-password"
            aria-describedby="pw-rules-tw"
            class="box-border h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            @focus=${showPasswordRules}
            @blur=${hidePasswordRules}
            @input=${checkPasswordRules}
          />
          <div id="pw-rules-tw">
            <p class="m-0 text-xs font-medium text-fg-subtle">Your password needs</p>
            <ul class="m-0 mt-2 flex list-none flex-col gap-1.5 p-0">
              ${PASSWORD_RULES.map(
                (r) => html`
                  <li
                    data-rule=${r.id}
                    class="group flex items-center gap-2 text-sm text-fg-muted data-[met]:text-success-fg"
                  >
                    <span class="inline-flex group-data-[met]:hidden">${ruleUnmetIcon}</span>
                    <span class="hidden group-data-[met]:inline-flex">${ruleMetIcon}</span>
                    <span><span data-rule-state class="sr-only">Not met: </span>${r.text}</span>
                  </li>
                `,
              )}
            </ul>
          </div>
        `,
      )}
    </div>
  `,
  play: inTestRunner(passwordRulesPlay),
};

export const CSSPasswordRules: Story = {
  name: 'CSS — Password rules (manual)',
  parameters: { tailwind: false },
  args: { openOn: 'manual', placement: 'bottom-start' },
  render: (args) => html`
    <style>
      .pw-demo {
        display: flex;
        flex-direction: column;
        gap: 6px;
        width: 320px;
        max-width: 100%;
        padding-bottom: 160px;
      }
      .pw-demo label {
        font-size: 14px;
        font-weight: 500;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .pw-demo input {
        box-sizing: border-box;
        width: 100%;
        height: 36px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
      }
      .pw-demo input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .pw-demo [data-part='panel'] {
        box-sizing: border-box;
        width: 256px;
        max-width: calc(100vw - 32px);
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .pw-demo .pw-head {
        margin: 0;
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .pw-demo ul {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin: 8px 0 0;
        padding: 0;
        list-style: none;
      }
      .pw-demo li {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
      .pw-demo li[data-met] {
        color: var(--demo-success-fg);
      }
      .pw-demo .pw-icon {
        display: inline-flex;
      }
      .pw-demo li .pw-icon-met,
      .pw-demo li[data-met] .pw-icon-unmet {
        display: none;
      }
      .pw-demo li[data-met] .pw-icon-met {
        display: inline-flex;
      }
      .pw-demo .pw-sr {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        padding: 0;
        border: 0;
        overflow: hidden;
        clip: rect(0 0 0 0);
        white-space: nowrap;
      }
    </style>
    <div class="pw-demo">
      <label for="pw-css">New password</label>
      ${renderPopoverPair(
        args,
        html`
          <input
            slot="trigger"
            id="pw-css"
            type="password"
            autocomplete="new-password"
            aria-describedby="pw-rules-css"
            @focus=${showPasswordRules}
            @blur=${hidePasswordRules}
            @input=${checkPasswordRules}
          />
          <div id="pw-rules-css">
            <p class="pw-head">Your password needs</p>
            <ul>
              ${PASSWORD_RULES.map(
                (r) => html`
                  <li data-rule=${r.id}>
                    <span class="pw-icon pw-icon-unmet">${ruleUnmetIcon}</span>
                    <span class="pw-icon pw-icon-met">${ruleMetIcon}</span>
                    <span><span data-rule-state class="pw-sr">Not met: </span>${r.text}</span>
                  </li>
                `,
              )}
            </ul>
          </div>
        `,
      )}
    </div>
  `,
  play: inTestRunner(passwordRulesPlay),
};

// ── Anchored callout: no trigger slot ──
//
// A feature callout points at a control the popover does not contain, so it slots no trigger
// and positions against an anchor selector instead, with openOn="manual" so nothing is wired
// to a trigger that is not there. It opens with the page, stays put on outside clicks and
// leaves on "Got it" or Escape. On the accent fill the focus outline takes the on-accent
// colour: the ring colour would vanish against it.

const dismissCallout = (e: Event) => void popoverOf(e.currentTarget)?.hide();

/** Brings the callout back once it has been dismissed. */
const reshowCallout = (e: Event) =>
  void (e.currentTarget as Element)
    .closest('[data-callout-demo]')
    ?.querySelector<PopoverEl>('empty-tortilla-popover')
    ?.show();

/** Open on load, pointing at the anchor; "Got it" dismisses it and "Show the tip" brings it back. */
const calloutPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const callout = await canvas.findByRole('dialog', { name: 'New feature' });
  await waitFor(() => expect(callout).toBeVisible());
  expect(callout.querySelector('[data-part="arrow"]')).toBeInTheDocument();
  await userEvent.click(canvas.getByRole('button', { name: 'Got it' }));
  await waitFor(() => expect(callout).not.toBeVisible());
  await userEvent.click(canvas.getByRole('button', { name: 'Show the tip' }));
  await waitFor(() => expect(callout).toBeVisible());
};

/**
 * A feature callout pointing at the Comment button, which the popover does not contain: it
 * opens with the page, stays put on outside clicks and leaves on "Got it" or Escape. "Show
 * the tip" brings it back.
 */

export const TailwindAnchoredCallout: Story = {
  name: 'Tailwind — Anchored callout',
  parameters: { tailwind: true },
  args: {
    openOn: 'manual',
    anchor: '#callout-anchor-tw',
    defaultOpen: true,
    closeOnOutsideClick: false,
    placement: 'bottom',
    showArrow: true,
    label: 'New feature',
    panelClass: 'w-64 max-w-[calc(100vw-2rem)] rounded-lg bg-accent p-4 text-on-accent shadow-lg',
    arrowClass: 'absolute size-2 rotate-45 bg-accent',
  },
  render: (args) => html`
    <div class="pb-56" data-callout-demo>
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="inline-flex h-9 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Bold
        </button>
        <button
          type="button"
          class="inline-flex h-9 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Italic
        </button>
        <button
          id="callout-anchor-tw"
          type="button"
          class="inline-flex h-9 cursor-pointer items-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Comment
        </button>
        <button
          type="button"
          class="ms-auto inline-flex h-9 cursor-pointer items-center rounded-md border border-transparent px-3 text-sm font-medium text-accent-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          @click=${reshowCallout}
        >
          Show the tip
        </button>
      </div>
      ${renderPopoverPair(
        args,
        html`
          <p class="m-0 text-xs font-semibold uppercase tracking-wide">New</p>
          <p class="m-0 mt-1 text-sm font-semibold">Comments are here</p>
          <p class="m-0 mt-1 text-sm">Select any text, then press Comment to start a thread.</p>
          <div class="mt-3 flex justify-end">
            <button
              type="button"
              class="inline-flex h-8 cursor-pointer items-center rounded-md bg-surface px-2.5 text-[13px] leading-5 font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-accent"
              @click=${dismissCallout}
            >
              Got it
            </button>
          </div>
        `,
      )}
    </div>
  `,
  play: inTestRunner(calloutPlay),
};

/**
 * A feature callout pointing at the Comment button, which the popover does not contain: it
 * opens with the page, stays put on outside clicks and leaves on "Got it" or Escape. "Show
 * the tip" brings it back.
 */
export const CSSAnchoredCallout: Story = {
  name: 'CSS — Anchored callout',
  parameters: { tailwind: false },
  args: {
    openOn: 'manual',
    anchor: '#callout-anchor-css',
    defaultOpen: true,
    closeOnOutsideClick: false,
    placement: 'bottom',
    showArrow: true,
    label: 'New feature',
    arrowClass: 'co-arrow',
  },
  render: (args) => html`
    <style>
      .co-demo {
        padding-bottom: 224px;
      }
      .co-demo .co-tools {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .co-demo button {
        display: inline-flex;
        align-items: center;
        box-sizing: border-box;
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
      .co-demo button:hover {
        background: var(--demo-muted);
      }
      .co-demo button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .co-demo [data-part='panel'] {
        box-sizing: border-box;
        width: 256px;
        max-width: calc(100vw - 32px);
        padding: 16px;
        border-radius: var(--demo-radius-lg);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        box-shadow: var(--demo-shadow-lg);
      }
      .co-demo .co-arrow {
        position: absolute;
        width: 8px;
        height: 8px;
        background: var(--demo-accent);
        transform: rotate(45deg);
      }
      .co-demo [data-part='panel'] p {
        margin: 4px 0 0;
        font-size: 14px;
        line-height: 20px;
      }
      .co-demo [data-part='panel'] .co-eyebrow {
        margin: 0;
        font-size: 12px;
        font-weight: 600;
        line-height: 16px;
        letter-spacing: 0.025em;
        text-transform: uppercase;
      }
      .co-demo [data-part='panel'] .co-title {
        font-weight: 600;
      }
      .co-demo .co-reshow {
        margin-inline-start: auto;
        border-color: transparent;
        background: transparent;
        color: var(--demo-accent-fg);
      }
      .co-demo .co-reshow:hover {
        background: var(--demo-muted);
      }
      .co-demo .co-actions {
        display: flex;
        justify-content: flex-end;
        margin-top: 12px;
      }
      .co-demo .co-actions button {
        height: 32px;
        padding: 0 10px;
        border: 0;
        font-size: 13px;
      }
      .co-demo .co-actions button:focus-visible {
        outline-color: var(--demo-on-accent);
      }
    </style>
    <div class="co-demo" data-callout-demo>
      <div class="co-tools">
        <button type="button">Bold</button>
        <button type="button">Italic</button>
        <button id="callout-anchor-css" type="button">Comment</button>
        <button type="button" class="co-reshow" @click=${reshowCallout}>Show the tip</button>
      </div>
      ${renderPopoverPair(
        args,
        html`
          <p class="co-eyebrow">New</p>
          <p class="co-title">Comments are here</p>
          <p>Select any text, then press Comment to start a thread.</p>
          <div class="co-actions">
            <button type="button" @click=${dismissCallout}>Got it</button>
          </div>
        `,
      )}
    </div>
  `,
  play: inTestRunner(calloutPlay),
};
