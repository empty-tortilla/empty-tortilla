import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, svg } from 'lit';
import { useArgs } from 'storybook/preview-api';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Display/Timeline',
  component: 'empty-tortilla-timeline',
  tags: ['autodocs'],
  args: {
    disabled: false,
    orientation: 'vertical',
    live: 'polite',
    selectedAnnouncement: '{label} selected',
    onEmptyTortillaTimelineChange: fn(),
  },
  argTypes: {
    orientation: { control: 'select', options: ['vertical', 'horizontal'] },
    disabled: { control: 'boolean' },
    ariaLabel: { control: 'text' },
    outerClass: { control: 'text' },
    listClass: { control: 'text' },
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    selectedAnnouncement: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// Items are data (not the timeline's own top-level args) so each story can
// drive per-item `selected` independently: content, like a table's columns and
// data, is not one controllable value.
const ORDER_EVENTS_DATA = [
  { value: 'placed', label: 'Order placed', time: 'Mon 9:41 AM' },
  { value: 'confirmed', label: 'Payment confirmed', time: 'Mon 9:42 AM' },
  { value: 'shipped', label: 'Shipped', time: 'Tue 2:15 PM' },
  { value: 'delivered', label: 'Delivered', time: 'Wed 11:03 AM' },
];

/**
 * Renders `ORDER_EVENTS_DATA` as timeline items, with `selected` bound
 * per-item against whichever value the *caller* considers current — this
 * component never decides that itself, see the component's own doc comment.
 */
const renderOrderEvents = (selectedValue?: string, only?: string[]) => html`
  ${ORDER_EVENTS_DATA.filter((item) => !only || only.includes(item.value)).map(
    (item) => html`
      <empty-tortilla-timeline-item
        value=${item.value}
        label=${item.label}
        ?selected=${item.value === selectedValue}
      >
        <span slot="time">${item.time}</span>
      </empty-tortilla-timeline-item>
    `,
  )}
`;

/** Every prop bound through args so any story's Controls panel works. */
const renderTimeline = (args: Record<string, any>, selectedValue?: string) => html`
  <empty-tortilla-timeline
    .orientation=${args.orientation}
    ?disabled=${Boolean(args.disabled)}
    .ariaLabel=${args.ariaLabel}
    .outerClass=${args.outerClass}
    .listClass=${args.listClass}
    .live=${args.live ?? 'polite'}
    .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
    @emptyTortillaTimelineChange="${args.onEmptyTortillaTimelineChange}"
  >
    ${renderOrderEvents(selectedValue)}
  </empty-tortilla-timeline>
`;

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: four events as plain lines, each time run straight into its label.
 */
export const Default: Story = {
  args: { ariaLabel: 'Order history' },
  render: (args) => renderTimeline(args),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelectorAll(
        '[data-empty-tortilla-component-name="timeline"] > [data-part="list"] > *',
      ),
    ).toHaveLength(4);
    // 3 connectors for 4 items — the last item gets none.
    expect(canvasElement.querySelectorAll('[data-part="connector"]')).toHaveLength(3);
    // Every item renders as a real, focusable button.
    const buttons = canvasElement.querySelectorAll('[data-part="item"]');
    expect(buttons).toHaveLength(4);
    buttons.forEach((btn) => expect(btn.tagName).toBe('BUTTON'));
  }),
};

// ── Selectable ─────────────────────────────────────────────────────────────
// Selection is fully consumer-controlled (see the component's own doc
// comment) — this story stands in for a real consuming app: it owns
// "which item is current" as its own state (via Storybook's `updateArgs`,
// the CSF3 idiom for story-local reactive state) and updates it in
// response to `emptyTortillaTimelineChange`. The component itself never touches
// `selected`; clicking (or Tab + Enter/Space — free native <button>
// activation) only emits. Arrow keys move focus between items without
// selecting — see the component's "## Keyboard" doc comment.

/**
 * Click an event (or Tab to it and press Enter) to make it the current one; the current event
 * is outlined. The timeline only reports the click — your app sets `selected` on the item, as
 * this story does. Arrow keys move focus between events without selecting.
 */
export const Selectable: Story = {
  parameters: { stateMarks: true },
  args: { ariaLabel: 'Order history', selectedValue: 'confirmed' },
  argTypes: {
    // Story-only "consumer state" standing in for a real app's own
    // selection state — not a prop on the timeline itself.
    selectedValue: {
      control: 'text',
      description:
        'Story-level state (not a component prop) — which item this demo currently treats as selected.',
    },
  },
  render: () => {
    // `useArgs()` (from `storybook/preview-api`) is the CSF3 hook for
    // story-local reactive state — this is what actually stands in for a
    // real consuming app's own "which item is selected" state, updated
    // here in response to `emptyTortillaTimelineChange`. The timeline/timeline-item
    // components never touch `selected` themselves.
    const [args, updateArgs] = useArgs();
    const handleChange = (event: CustomEvent<{ value: string; label: string }>) => {
      args.onEmptyTortillaTimelineChange(event);
      updateArgs({ selectedValue: event.detail.value });
    };
    return html`
      <empty-tortilla-timeline
        .orientation=${args.orientation}
        ?disabled=${Boolean(args.disabled)}
        .ariaLabel=${args.ariaLabel}
        .outerClass=${args.outerClass}
        .listClass=${args.listClass}
        .live=${args.live ?? 'polite'}
        .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
        @emptyTortillaTimelineChange=${handleChange}
      >
        ${renderOrderEvents(args.selectedValue)}
      </empty-tortilla-timeline>
    `;
  },
  play: inTestRunner(async ({ canvasElement, args }) => {
    const buttons = canvasElement.querySelectorAll('[data-part="item"]');
    expect(buttons[1]).toHaveAttribute('aria-current', 'true');
    // Confirms the actual contract this story demonstrates: clicking only
    // emits — the component never sets `selected`/`aria-current` itself.
    // The full round-trip (this handler calling `updateArgs`, which then
    // re-renders the story with the new `selected` bound to the clicked
    // item — verified manually in a live Storybook browser) isn't
    // exercised here: addon-vitest's portable-stories test harness runs
    // `play()` without wiring `useArgs()`'s `updateArgs` back into a real
    // re-render, so asserting on the post-click DOM in this environment
    // would be asserting on Storybook's test harness, not this component.
    await userEvent.click(buttons[2]);
    await waitFor(() => expect(args.onEmptyTortillaTimelineChange).toHaveBeenCalledTimes(1));
    expect(args.onEmptyTortillaTimelineChange).toHaveBeenCalledWith(
      expect.objectContaining({ detail: { value: 'shipped', label: 'Shipped' } }),
    );
    expect(buttons[2]).toHaveAttribute('aria-current', 'false');
  }),
};

// ── Horizontal ─────────────────────────────────────────────────────────────

export const Horizontal: Story = {
  args: { ariaLabel: 'Order history', orientation: 'horizontal' },
  render: (args) => renderTimeline(args),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelector('[data-empty-tortilla-component-name="timeline"]'),
    ).toHaveAttribute('data-orientation', 'horizontal');
  }),
};

// ── Disabled ───────────────────────────────────────────────────────────────
// One story showing both disabled levels: the whole timeline (all items),
// and — on the plain enabled Default story's data — a single disabled item
// mixed with enabled ones, to prove skip-when-navigating without needing a
// second story.

export const Disabled: Story = {
  args: { ariaLabel: 'Order history', disabled: true },
  render: (args) => renderTimeline(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const buttons = Array.from(canvasElement.querySelectorAll('[data-part="item"]'));
    buttons.forEach((btn) => {
      expect(btn).toBeDisabled();
      expect(btn).toHaveAttribute('data-state', 'disabled');
    });
  }),
};

export const OneItemDisabled: Story = {
  args: { ariaLabel: 'Order history' },
  render: (args) => html`
    <empty-tortilla-timeline
      .orientation=${args.orientation}
      ?disabled=${Boolean(args.disabled)}
      .ariaLabel=${args.ariaLabel ?? 'Order history'}
      .outerClass=${args.outerClass}
      .listClass=${args.listClass}
      .live=${args.live ?? 'polite'}
      .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
      @emptyTortillaTimelineChange="${args.onEmptyTortillaTimelineChange}"
    >
      <empty-tortilla-timeline-item value="placed" label="Order placed">
        <span slot="time">Mon 9:41 AM</span>
      </empty-tortilla-timeline-item>
      <empty-tortilla-timeline-item value="shipped" label="Shipped" disabled>
        <span slot="time">Tue 2:15 PM</span>
      </empty-tortilla-timeline-item>
      <empty-tortilla-timeline-item value="delivered" label="Delivered">
        <span slot="time">Wed 11:03 AM</span>
      </empty-tortilla-timeline-item>
    </empty-tortilla-timeline>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const buttons = canvasElement.querySelectorAll('[data-part="item"]');
    expect(buttons[1]).toBeDisabled();
    expect(buttons[0]).not.toBeDisabled();
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

// Marker + connector are separate sibling parts (not nested inside each
// other), so the classic "dot + connecting line" look uses a `relative`
// root with the marker and connector both absolutely positioned against
// it, rather than CSS Grid/subgrid — grid auto-placement puts sibling
// parts into separate cells by default, which needs far more explicit
// row/column wiring than this deserves for a simple line. The connector
// stays a sibling of the item's <button> (not inside it) since it's purely
// decorative; the marker sits *inside* the button alongside the content.
// `top`+`bottom` set together (rather than a fixed height) makes the
// connector stretch to exactly this item's own bottom edge regardless of
// content height, then the negative `bottom` overlaps a few px past that
// edge into the next item's dot — closing the gap so the line actually
// touches every dot instead of stopping just short of it.
//
// The item is now a real `<button>` — headless means no default styles, so
// every styled demo below resets the native button chrome (background,
// border, font, alignment) the same way `empty-tortilla-stepper`'s own
// styled stories do for its `[data-part="item"]` button.
// No `position: relative` here — the marker/connector inside must resolve
// against the item's own [data-empty-tortilla-component-name="timeline"] (already `relative`), not this
// button; making the button *also* relative would make it the nearer
// positioned ancestor instead and silently shift the marker's coordinate
// origin, overlapping it with the content text.
// The indent that makes room for the dot is the button's own padding, so the dot sits inside
// the button's box: the focus outline goes around the dot and the text together.
const ITEM_RESET_V =
  'block w-full text-start bg-transparent border-0 p-0 ps-8 m-0 cursor-pointer rounded-sm disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

// The dot of each event, and the same dot on the last one ("Delivered"), which is a success.
// The current item gets a second ring around its dot, a gap away from it (the gap is the page
// colour, so the connector stops at the ring instead of running through it) — a change of
// shape, next to the bolder label, so the state is never carried by colour alone.
const MARKER_BASE = 'absolute z-10 size-3 rounded-full';
const MARKER_SELECTED =
  '[[data-state=selected]_&]:ring-2 [[data-state=selected]_&]:ring-offset-2 [[data-state=selected]_&]:ring-offset-canvas';
const MARKER = `${MARKER_BASE} bg-accent ${MARKER_SELECTED} [[data-state=selected]_&]:ring-accent`;
const MARKER_SUCCESS = `${MARKER_BASE} bg-success ${MARKER_SELECTED} [[data-state=selected]_&]:ring-success`;
const CONTENT =
  'block text-sm [[data-state=selected]_&]:font-semibold [[data-state=selected]_&]:text-accent-fg';
const CONTENT_SUCCESS =
  'block text-sm [[data-state=selected]_&]:font-semibold [[data-state=selected]_&]:text-success-fg';
const TIME = 'block text-xs font-normal text-fg-subtle';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { ariaLabel: 'Order history', selectedValue: 'shipped' },
  argTypes: {
    selectedValue: {
      control: 'text',
      description:
        'Story-level state (not a component prop) — which item this demo currently treats as selected.',
    },
  },
  render: () => {
    const [args, updateArgs] = useArgs();
    const handleChange = (event: CustomEvent<{ value: string; label: string }>) => {
      args.onEmptyTortillaTimelineChange(event);
      updateArgs({ selectedValue: event.detail.value });
    };
    return html`
      <empty-tortilla-timeline
        .orientation=${args.orientation}
        ?disabled=${Boolean(args.disabled)}
        .ariaLabel=${args.ariaLabel ?? 'Order history'}
        .outerClass=${args.outerClass}
        .listClass=${args.listClass}
        .live=${args.live ?? 'polite'}
        .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
        @emptyTortillaTimelineChange=${handleChange}
      >
        <empty-tortilla-timeline-item
          value="placed"
          label="Order placed"
          ?selected=${args.selectedValue === 'placed'}
          outer-class="relative pb-6"
          item-class="${ITEM_RESET_V}"
          marker-class="start-1 top-1 ${MARKER}"
          connector-class="absolute start-[9px] top-4 -bottom-1.5 w-0.5 bg-line"
          content-class="${CONTENT}"
        >
          <span slot="time" class="${TIME}">Mon 9:41 AM</span>
        </empty-tortilla-timeline-item>
        <empty-tortilla-timeline-item
          value="confirmed"
          label="Payment confirmed"
          ?selected=${args.selectedValue === 'confirmed'}
          outer-class="relative pb-6"
          item-class="${ITEM_RESET_V}"
          marker-class="start-1 top-1 ${MARKER}"
          connector-class="absolute start-[9px] top-4 -bottom-1.5 w-0.5 bg-line"
          content-class="${CONTENT}"
        >
          <span slot="time" class="${TIME}">Mon 9:42 AM</span>
        </empty-tortilla-timeline-item>
        <empty-tortilla-timeline-item
          value="shipped"
          label="Shipped"
          ?selected=${args.selectedValue === 'shipped'}
          outer-class="relative pb-6"
          item-class="${ITEM_RESET_V}"
          marker-class="start-1 top-1 ${MARKER}"
          connector-class="absolute start-[9px] top-4 -bottom-1.5 w-0.5 bg-line"
          content-class="${CONTENT}"
        >
          <span slot="time" class="${TIME}">Tue 2:15 PM</span>
        </empty-tortilla-timeline-item>
        <empty-tortilla-timeline-item
          value="delivered"
          label="Delivered"
          ?selected=${args.selectedValue === 'delivered'}
          outer-class="relative"
          item-class="${ITEM_RESET_V}"
          marker-class="start-1 top-1 ${MARKER_SUCCESS}"
          content-class="${CONTENT_SUCCESS}"
        >
          <span slot="time" class="${TIME}">Wed 11:03 AM</span>
        </empty-tortilla-timeline-item>
      </empty-tortilla-timeline>
    `;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Delivered')).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="item"][data-value="shipped"]')).toHaveAttribute(
      'aria-current',
      'true',
    );
  }),
};

// Horizontal variant of the same technique: the list becomes a flex row
// instead of the default block stack, and each item's marker/connector
// flip from a vertical line below the dot to a horizontal one beside it,
// with content pushed below via padding-top instead of indented via
// padding-left. `left`+`right` set together (instead of a fixed width)
// stretches the connector to exactly this item's own right edge regardless
// of its content's text width (flex items size to content, so a fixed
// width would under/overshoot depending on the label), then the negative
// `right` overlaps a few px into the next item's dot.
// Same "no relative here" note as ITEM_RESET_V above.
// Both horizontal twins show three events, not four: four labels side by side do not fit a
// 320 px viewport once text spacing grows, and a row of events cannot wrap without breaking
// the line between them. The row is three equal columns rather than items sized to their
// text, so the current label turning semibold cannot push the events after it along.
const HORIZONTAL_EVENTS = ['placed', 'shipped', 'delivered'];
const ITEM_RESET_H =
  'block text-start bg-transparent border-0 p-0 m-0 cursor-pointer rounded-sm disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export const TailwindStyledHorizontal: Story = {
  name: 'Tailwind — Styled, Horizontal',
  parameters: { tailwind: true },
  args: {
    outerClass: 'max-w-md',
    listClass: 'grid grid-cols-3',
    ariaLabel: 'Order history',
    orientation: 'horizontal',
    selectedValue: 'shipped',
  },
  argTypes: {
    selectedValue: {
      control: 'text',
      description:
        'Story-level state (not a component prop) — which item this demo currently treats as selected.',
    },
  },
  render: () => {
    const [args, updateArgs] = useArgs();
    const handleChange = (event: CustomEvent<{ value: string; label: string }>) => {
      args.onEmptyTortillaTimelineChange(event);
      updateArgs({ selectedValue: event.detail.value });
    };
    return html`
      <empty-tortilla-timeline
        .orientation=${args.orientation ?? 'horizontal'}
        ?disabled=${Boolean(args.disabled)}
        .ariaLabel=${args.ariaLabel ?? 'Order history'}
        .outerClass=${args.outerClass}
        .listClass=${args.listClass ?? 'grid grid-cols-3'}
        .live=${args.live ?? 'polite'}
        .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
        @emptyTortillaTimelineChange=${handleChange}
      >
        <empty-tortilla-timeline-item
          value="placed"
          label="Order placed"
          ?selected=${args.selectedValue === 'placed'}
          outer-class="relative min-w-0 pt-1"
          item-class="${ITEM_RESET_H}"
          marker-class="start-1 top-1 ${MARKER}"
          connector-class="absolute start-5 top-[9px] -end-1.5 h-0.5 bg-line"
          content-class="pt-6 ${CONTENT}"
        >
          <span slot="time" class="${TIME}">Mon 9:41 AM</span>
        </empty-tortilla-timeline-item>
        <empty-tortilla-timeline-item
          value="shipped"
          label="Shipped"
          ?selected=${args.selectedValue === 'shipped'}
          outer-class="relative min-w-0 pt-1"
          item-class="${ITEM_RESET_H}"
          marker-class="start-1 top-1 ${MARKER}"
          connector-class="absolute start-5 top-[9px] -end-1.5 h-0.5 bg-line"
          content-class="pt-6 ${CONTENT}"
        >
          <span slot="time" class="${TIME}">Tue 2:15 PM</span>
        </empty-tortilla-timeline-item>
        <empty-tortilla-timeline-item
          value="delivered"
          label="Delivered"
          ?selected=${args.selectedValue === 'delivered'}
          outer-class="relative min-w-0 pt-1"
          item-class="${ITEM_RESET_H}"
          marker-class="start-1 top-1 ${MARKER_SUCCESS}"
          content-class="pt-6 ${CONTENT_SUCCESS}"
        >
          <span slot="time" class="${TIME}">Wed 11:03 AM</span>
        </empty-tortilla-timeline-item>
      </empty-tortilla-timeline>
    `;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Delivered')).toBeInTheDocument();
    expect(
      canvasElement.querySelector('[data-empty-tortilla-component-name="timeline"]'),
    ).toHaveAttribute('data-orientation', 'horizontal');
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Order history', selectedValue: 'shipped' },
  argTypes: {
    selectedValue: {
      control: 'text',
      description:
        'Story-level state (not a component prop) — which item this demo currently treats as selected.',
    },
  },
  render: () => {
    const [args, updateArgs] = useArgs();
    const handleChange = (event: CustomEvent<{ value: string; label: string }>) => {
      args.onEmptyTortillaTimelineChange(event);
      updateArgs({ selectedValue: event.detail.value });
    };
    return html`
      <style>
        /* Marker + connector are separate sibling parts (not nested), so the
           line is drawn by absolutely positioning both against a relative
           root rather than CSS Grid — see the Tailwind story for the longer
           version of this note. Setting top and bottom together stretches
           the connector to exactly this item's own bottom edge; the negative
           bottom then overlaps a few px into the next item's dot so the
           line actually touches it instead of stopping just short.
           Scoped by component-name below, not bare [data-empty-tortilla-component-name='timeline']: this
           positioning is per-item, but timeline's own outer root also
           carries [data-empty-tortilla-component-name='timeline'] and would otherwise pick up the same
           padding/position unintentionally. */
        .css-timeline-demo {
          font-size: 14px;
          line-height: 20px;
        }
        .css-timeline-demo [data-empty-tortilla-component-name='timeline-item'] {
          position: relative;
          padding-block-end: 24px;
        }
        .css-timeline-demo [data-empty-tortilla-component-name='timeline-item'][data-last] {
          padding-block-end: 0;
        }
        /* The item is a real <button>: with no preflight, reset all of its native chrome.
           The indent that makes room for the dot is the button's own padding, so the dot
           sits inside the button's box and the focus outline goes around both. */
        .css-timeline-demo [data-part='item'] {
          display: block;
          box-sizing: border-box;
          width: 100%;
          margin: 0;
          padding: 0;
          padding-inline-start: 32px;
          border: 0;
          border-radius: var(--demo-radius-sm);
          background: none;
          color: inherit;
          font: inherit;
          text-align: start;
          cursor: pointer;
        }
        .css-timeline-demo [data-part='item']:disabled {
          cursor: not-allowed;
          opacity: 0.5;
        }
        .css-timeline-demo [data-part='item']:focus-visible {
          outline: 2px solid var(--demo-ring);
          outline-offset: 2px;
        }
        .css-timeline-demo [data-part='marker'] {
          position: absolute;
          inset-inline-start: 4px;
          top: 4px;
          z-index: 1;
          display: block;
          width: 12px;
          height: 12px;
          border-radius: 9999px;
          background: var(--demo-accent);
        }
        /* The current item: a second ring around the dot, a gap away from it. The gap is the
           page colour, so the connector stops at the ring instead of running through it. */
        .css-timeline-demo [data-part='item'][data-state='selected'] [data-part='marker'] {
          box-shadow:
            0 0 0 2px var(--demo-bg),
            0 0 0 4px var(--demo-accent);
        }
        .css-timeline-demo [data-part='connector'] {
          position: absolute;
          inset-inline-start: 9px;
          top: 16px;
          bottom: -6px;
          display: block;
          width: 2px;
          background: var(--demo-line);
        }
        .css-timeline-demo [data-part='content'] {
          display: block;
        }
        .css-timeline-demo [data-part='item'][data-state='selected'] [data-part='content'] {
          color: var(--demo-accent-fg);
          font-weight: 600;
        }
        .css-timeline-demo [data-part='content'] > [slot='time'] {
          display: block;
          color: var(--demo-fg-subtle);
          font-size: 12px;
          line-height: 16px;
          font-weight: 400;
        }
        /* The last event is a success: its dot, ring and current label say so. */
        .css-timeline-demo [data-part='item'][data-value='delivered'] [data-part='marker'] {
          background: var(--demo-success);
        }
        .css-timeline-demo
          [data-part='item'][data-value='delivered'][data-state='selected']
          [data-part='marker'] {
          box-shadow:
            0 0 0 2px var(--demo-bg),
            0 0 0 4px var(--demo-success);
        }
        .css-timeline-demo
          [data-part='item'][data-value='delivered'][data-state='selected']
          [data-part='content'] {
          color: var(--demo-success-fg);
        }
      </style>
      <div class="css-timeline-demo">
        <empty-tortilla-timeline
          .orientation=${args.orientation}
          ?disabled=${Boolean(args.disabled)}
          .ariaLabel=${args.ariaLabel}
          .outerClass=${args.outerClass}
          .listClass=${args.listClass}
          .live=${args.live ?? 'polite'}
          .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
          @emptyTortillaTimelineChange=${handleChange}
        >
          ${renderOrderEvents(args.selectedValue)}
        </empty-tortilla-timeline>
      </div>
    `;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Order placed')).toBeInTheDocument();
  }),
};

export const CSSStyledHorizontal: Story = {
  name: 'CSS — Styled, Horizontal',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Order history', orientation: 'horizontal', selectedValue: 'shipped' },
  argTypes: {
    selectedValue: {
      control: 'text',
      description:
        'Story-level state (not a component prop) — which item this demo currently treats as selected.',
    },
  },
  render: () => {
    const [args, updateArgs] = useArgs();
    const handleChange = (event: CustomEvent<{ value: string; label: string }>) => {
      args.onEmptyTortillaTimelineChange(event);
      updateArgs({ selectedValue: event.detail.value });
    };
    return html`
      <style>
        .css-timeline-h-demo {
          font-size: 14px;
          line-height: 20px;
        }
        .css-timeline-h-demo [data-empty-tortilla-component-name='timeline'] {
          max-width: 28rem;
        }
        /* Three equal columns rather than items sized to their text, so the current label
           turning semibold cannot push the events after it along. */
        .css-timeline-h-demo [data-part='list'] {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
        /* Component-name scoped (see the vertical CSS story above for why:
           timeline's own outer root also carries [data-empty-tortilla-component-name='timeline']). */
        .css-timeline-h-demo [data-empty-tortilla-component-name='timeline-item'] {
          position: relative;
          min-width: 0;
          padding-block-start: 4px;
        }
        /* The item is a real <button>: with no preflight, reset all of its native chrome. */
        .css-timeline-h-demo [data-part='item'] {
          display: block;
          margin: 0;
          padding: 0;
          border: 0;
          border-radius: var(--demo-radius-sm);
          background: none;
          color: inherit;
          font: inherit;
          text-align: start;
          cursor: pointer;
        }
        .css-timeline-h-demo [data-part='item']:disabled {
          cursor: not-allowed;
          opacity: 0.5;
        }
        .css-timeline-h-demo [data-part='item']:focus-visible {
          outline: 2px solid var(--demo-ring);
          outline-offset: 2px;
        }
        .css-timeline-h-demo [data-part='marker'] {
          position: absolute;
          inset-inline-start: 4px;
          top: 4px;
          z-index: 1;
          display: block;
          width: 12px;
          height: 12px;
          border-radius: 9999px;
          background: var(--demo-accent);
        }
        /* The current item: a second ring around the dot, a gap away from it. The gap is the
           page colour, so the connector stops at the ring instead of running through it. */
        .css-timeline-h-demo [data-part='item'][data-state='selected'] [data-part='marker'] {
          box-shadow:
            0 0 0 2px var(--demo-bg),
            0 0 0 4px var(--demo-accent);
        }
        .css-timeline-h-demo [data-part='connector'] {
          /* Both inline edges set (not a fixed width) stretches to this item's own end
             edge regardless of its label's text width, then the negative end overlaps into
             the next item's dot. */
          position: absolute;
          inset-inline-start: 20px;
          inset-inline-end: -6px;
          top: 9px;
          display: block;
          height: 2px;
          background: var(--demo-line);
        }
        .css-timeline-h-demo [data-part='content'] {
          display: block;
          padding-block-start: 24px;
        }
        .css-timeline-h-demo [data-part='item'][data-state='selected'] [data-part='content'] {
          color: var(--demo-accent-fg);
          font-weight: 600;
        }
        .css-timeline-h-demo [data-part='content'] > [slot='time'] {
          display: block;
          color: var(--demo-fg-subtle);
          font-size: 12px;
          line-height: 16px;
          font-weight: 400;
        }
        /* The last event is a success: its dot, ring and current label say so. */
        .css-timeline-h-demo [data-part='item'][data-value='delivered'] [data-part='marker'] {
          background: var(--demo-success);
        }
        .css-timeline-h-demo
          [data-part='item'][data-value='delivered'][data-state='selected']
          [data-part='marker'] {
          box-shadow:
            0 0 0 2px var(--demo-bg),
            0 0 0 4px var(--demo-success);
        }
        .css-timeline-h-demo
          [data-part='item'][data-value='delivered'][data-state='selected']
          [data-part='content'] {
          color: var(--demo-success-fg);
        }
      </style>
      <div class="css-timeline-h-demo">
        <empty-tortilla-timeline
          .orientation=${args.orientation ?? 'horizontal'}
          ?disabled=${Boolean(args.disabled)}
          .ariaLabel=${args.ariaLabel}
          .outerClass=${args.outerClass}
          .listClass=${args.listClass}
          .live=${args.live ?? 'polite'}
          .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
          @emptyTortillaTimelineChange=${handleChange}
        >
          ${renderOrderEvents(args.selectedValue, HORIZONTAL_EVENTS)}
        </empty-tortilla-timeline>
      </div>
    `;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Order placed')).toBeInTheDocument();
    expect(
      canvasElement.querySelector('[data-empty-tortilla-component-name="timeline"]'),
    ).toHaveAttribute('data-orientation', 'horizontal');
  }),
};

// ── Activity feed (Tailwind / CSS pair) ────────────────────────────────────
// The other shape a timeline takes: an icon in each marker (the `marker` slot) and a title
// with a detail line as the event's content (the default slot) instead of the `label` prop.
// The marker grows from a 12 px dot to a 24 px disc holding the icon; the rest is the same
// design as the pairs above — a line between the markers, a ring around the current one, a
// heavier accent label, the last event a success.

/** Lucide paths (MIT), drawn in the marker's text colour. */
const ACTIVITY_ICONS: Record<string, ReturnType<typeof svg>> = {
  opened: svg`<circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="1" />`,
  assigned: svg`<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle
      cx="12"
      cy="7"
      r="4"
    />`,
  commented: svg`<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />`,
  resolved: svg`<path d="M20 6 9 17l-5-5" />`,
};

const ACTIVITY_DATA = [
  {
    value: 'opened',
    title: 'Ticket opened',
    detail: 'Checkout fails on Safari 17',
    time: 'Mon 9:41 AM',
  },
  { value: 'assigned', title: 'Assigned to Leo', detail: 'Payments team', time: 'Mon 10:05 AM' },
  {
    value: 'commented',
    title: 'Leo commented',
    detail: 'Reproduced: the card form never loads',
    time: 'Tue 2:15 PM',
  },
  { value: 'resolved', title: 'Resolved', detail: 'Fixed in release 4.12', time: 'Wed 11:03 AM' },
];

/** The classes one flavour puts on the items' parts and slotted content; CSS passes hooks only. */
type ActivityClasses = {
  outer?: string;
  item?: string;
  marker?: string;
  markerSuccess?: string;
  connector?: string;
  content?: string;
  icon?: string;
  time?: string;
  title?: string;
  titleSuccess?: string;
  detail?: string;
};

/** Story-level selection state, shared by both activity stories' Controls. */
const SELECTED_VALUE_ARG: Meta['argTypes'] = {
  selectedValue: {
    control: 'text',
    description:
      'Story-level state (not a component prop) — which item this demo currently treats as selected.',
  },
};

/**
 * The activity timeline, every timeline prop bound through args. Like the stories above, the
 * demo owns which event is current and moves it on `emptyTortillaTimelineChange`.
 */
const renderActivity = (
  args: Record<string, any>,
  updateArgs: (next: Record<string, unknown>) => void,
  c: ActivityClasses,
) => {
  const handleChange = (event: CustomEvent<{ value: string; label: string }>) => {
    args.onEmptyTortillaTimelineChange(event);
    updateArgs({ selectedValue: event.detail.value });
  };
  return html`
    <empty-tortilla-timeline
      .orientation=${args.orientation}
      ?disabled=${Boolean(args.disabled)}
      .ariaLabel=${args.ariaLabel ?? 'Ticket activity'}
      .outerClass=${args.outerClass}
      .listClass=${args.listClass}
      .live=${args.live ?? 'polite'}
      .selectedAnnouncement=${args.selectedAnnouncement ?? '{label} selected'}
      @emptyTortillaTimelineChange=${handleChange}
    >
      ${ACTIVITY_DATA.map((event, i) => {
        const last = i === ACTIVITY_DATA.length - 1;
        return html`
          <empty-tortilla-timeline-item
            value=${event.value}
            label=${event.title}
            ?selected=${args.selectedValue === event.value}
            outer-class=${c.outer ?? ''}
            item-class=${c.item ?? ''}
            marker-class=${(last ? c.markerSuccess : c.marker) ?? ''}
            connector-class=${c.connector ?? ''}
            content-class=${c.content ?? ''}
          >
            <svg
              slot="marker"
              class=${c.icon ?? ''}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              ${ACTIVITY_ICONS[event.value]}
            </svg>
            <span slot="time" class=${c.time ?? ''}>${event.time}</span>
            <span class=${(last ? c.titleSuccess : c.title) ?? ''}>${event.title}</span>
            <span class=${c.detail ?? ''}>${event.detail}</span>
          </empty-tortilla-timeline-item>
        `;
      })}
    </empty-tortilla-timeline>
  `;
};

const activityPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  // The default slot replaces the label; the marker slot holds an icon.
  expect(canvas.getByText('Reproduced: the card form never loads')).toBeInTheDocument();
  expect(canvasElement.querySelectorAll('[data-part="marker"] svg')).toHaveLength(4);
  expect(canvasElement.querySelector('[data-part="item"][data-value="commented"]')).toHaveAttribute(
    'aria-current',
    'true',
  );
};

/** Tailwind: the current event's marker ring and label, in the accent or the success colour. */
const ACTIVITY_RING =
  '[[data-state=selected]_&]:ring-2 [[data-state=selected]_&]:ring-offset-2 [[data-state=selected]_&]:ring-offset-canvas';
const ACTIVITY_MARKER =
  'absolute start-0 top-0 z-10 grid size-6 place-items-center rounded-full text-fg-muted';
const ACTIVITY_TITLE = 'block font-medium [[data-state=selected]_&]:font-semibold';

export const TailwindActivityFeed: Story = {
  name: 'Tailwind — Activity feed',
  parameters: { tailwind: true },
  args: { ariaLabel: 'Ticket activity', outerClass: 'max-w-sm', selectedValue: 'commented' },
  argTypes: SELECTED_VALUE_ARG,
  render: () => {
    const [args, updateArgs] = useArgs();
    return renderActivity(args, updateArgs, {
      outer: 'relative pb-5 [&[data-last]]:pb-0',
      item: 'block w-full text-start bg-transparent border-0 p-0 ps-9 m-0 cursor-pointer rounded-sm disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      marker: `${ACTIVITY_MARKER} bg-muted ${ACTIVITY_RING} [[data-state=selected]_&]:ring-accent [[data-state=selected]_&]:text-accent-fg`,
      markerSuccess: `${ACTIVITY_MARKER} bg-success-soft text-success-fg ${ACTIVITY_RING} [[data-state=selected]_&]:ring-success`,
      connector: 'absolute start-[11px] top-6 -bottom-1 w-0.5 bg-line',
      content: 'block text-sm',
      icon: 'block size-3.5',
      time: 'block text-xs leading-6 text-fg-subtle',
      title: `${ACTIVITY_TITLE} [[data-state=selected]_&]:text-accent-fg`,
      titleSuccess: `${ACTIVITY_TITLE} [[data-state=selected]_&]:text-success-fg`,
      detail: 'block text-fg-muted',
    });
  },
  play: inTestRunner(activityPlay),
};

export const CSSActivityFeed: Story = {
  name: 'CSS — Activity feed',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Ticket activity', selectedValue: 'commented' },
  argTypes: SELECTED_VALUE_ARG,
  render: () => {
    const [args, updateArgs] = useArgs();
    return html`
      <style>
        .css-activity-demo {
          max-inline-size: 24rem;
          font-size: 14px;
          line-height: 20px;
        }
        .css-activity-demo [data-empty-tortilla-component-name='timeline-item'] {
          position: relative;
          padding-block-end: 20px;
        }
        .css-activity-demo [data-empty-tortilla-component-name='timeline-item'][data-last] {
          padding-block-end: 0;
        }
        /* The item is a real button: with no preflight, reset all of its native chrome. The
         indent is the button's own padding, so the marker sits inside the focus outline. */
        .css-activity-demo [data-part='item'] {
          display: block;
          box-sizing: border-box;
          width: 100%;
          margin: 0;
          padding: 0;
          padding-inline-start: 36px;
          border: 0;
          border-radius: var(--demo-radius-sm);
          background: none;
          color: inherit;
          font: inherit;
          text-align: start;
          cursor: pointer;
        }
        .css-activity-demo [data-part='item']:disabled {
          cursor: not-allowed;
          opacity: 0.5;
        }
        .css-activity-demo [data-part='item']:focus-visible {
          outline: 2px solid var(--demo-ring);
          outline-offset: 2px;
        }
        /* A 24 px disc holding the slotted icon. */
        .css-activity-demo [data-part='marker'] {
          position: absolute;
          inset-inline-start: 0;
          top: 0;
          z-index: 1;
          display: grid;
          place-items: center;
          width: 24px;
          height: 24px;
          border-radius: 9999px;
          background: var(--demo-muted);
          color: var(--demo-fg-muted);
        }
        .css-activity-demo [data-part='marker'] svg {
          display: block;
          width: 14px;
          height: 14px;
        }
        /* The current event: a ring a gap away from its disc (the gap is the page colour, so
         the line stops at the ring), and a heavier accent title. */
        .css-activity-demo [data-part='item'][data-state='selected'] [data-part='marker'] {
          color: var(--demo-accent-fg);
          box-shadow:
            0 0 0 2px var(--demo-bg),
            0 0 0 4px var(--demo-accent);
        }
        .css-activity-demo [data-part='connector'] {
          position: absolute;
          inset-inline-start: 11px;
          top: 24px;
          bottom: -4px;
          display: block;
          width: 2px;
          background: var(--demo-line);
        }
        .css-activity-demo [data-part='content'] {
          display: block;
        }
        .css-activity-demo [slot='time'] {
          display: block;
          color: var(--demo-fg-subtle);
          font-size: 12px;
          line-height: 24px;
        }
        .css-activity-demo .activity-title {
          display: block;
          font-weight: 500;
        }
        .css-activity-demo [data-part='item'][data-state='selected'] .activity-title {
          color: var(--demo-accent-fg);
          font-weight: 600;
        }
        .css-activity-demo .activity-detail {
          display: block;
          color: var(--demo-fg-muted);
        }
        /* The last event is a success: its disc, ring and current title say so. */
        .css-activity-demo [data-part='item'][data-value='resolved'] [data-part='marker'] {
          background: var(--demo-success-soft);
          color: var(--demo-success-fg);
        }
        .css-activity-demo
          [data-part='item'][data-value='resolved'][data-state='selected']
          [data-part='marker'] {
          box-shadow:
            0 0 0 2px var(--demo-bg),
            0 0 0 4px var(--demo-success);
        }
        .css-activity-demo
          [data-part='item'][data-value='resolved'][data-state='selected']
          .activity-title {
          color: var(--demo-success-fg);
        }
      </style>
      <div class="css-activity-demo">
        ${renderActivity(args, updateArgs, {
          title: 'activity-title',
          titleSuccess: 'activity-title',
          detail: 'activity-detail',
        })}
      </div>
    `;
  },
  play: inTestRunner(activityPlay),
};
