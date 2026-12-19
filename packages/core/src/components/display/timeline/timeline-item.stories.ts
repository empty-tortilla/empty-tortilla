import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The item on its own panel: the first of three events is bound to args, the other two are
// fixed context. The styled pairs render the item inside its timeline, in the same look as the
// timeline's own vertical pair, and style the item's parts.
const meta: Meta = {
  title: 'Display/TimelineItem',
  component: 'empty-tortilla-timeline-item',
  tags: ['autodocs'],
  args: {
    value: 'ordered',
    label: 'Ordered',
    disabled: false,
    selected: false,
  },
  argTypes: {
    value: { control: 'text' },
    label: { control: 'text' },
    disabled: { control: 'boolean' },
    selected: { control: 'boolean' },
    outerClass: { control: 'text' },
    itemClass: { control: 'text' },
    markerClass: { control: 'text' },
    connectorClass: { control: 'text' },
    contentClass: { control: 'text' },
    labelClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderItem = (args: Record<string, any>, slotted: unknown) => html`
  <empty-tortilla-timeline-item
    .value=${args.value}
    .label=${args.label}
    .disabled=${Boolean(args.disabled)}
    .selected=${Boolean(args.selected)}
    .outerClass=${args.outerClass}
    .itemClass=${args.itemClass}
    .markerClass=${args.markerClass}
    .connectorClass=${args.connectorClass}
    .contentClass=${args.contentClass}
    .labelClass=${args.labelClass}
  >
    ${slotted}
  </empty-tortilla-timeline-item>
`;

/**
 * Bare by design: three events in a timeline as plain lines, with no styles. The Controls panel
 * drives the first one ("Ordered"), the other two are fixed context.
 */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-timeline aria-label="Order history">
      ${renderItem(args, html`<span slot="time">09:12</span>`)}
      <empty-tortilla-timeline-item value="shipped" label="Shipped">
        <span slot="time">14:40</span>
      </empty-tortilla-timeline-item>
      <empty-tortilla-timeline-item value="delivered" label="Delivered">
        <span slot="time">Tomorrow</span>
      </empty-tortilla-timeline-item>
    </empty-tortilla-timeline>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: new RegExp(args.label) })).toBeInTheDocument();
  }),
};

// ── Styled (Tailwind / CSS pair) ───────────────────────────────────────────
// The timeline's own vertical look, applied from the item's side: a dot inside the button's
// start padding, a connector absolutely positioned against the item's root and stretched to
// its bottom edge (the last item publishes `data-last` and renders no connector), and the
// current event marked by a second ring round its dot and a bolder label — a change of shape
// and weight, never colour alone. The bound item is the current one.

const TW_ITEM = {
  outerClass: 'relative pb-6 data-[last]:pb-0',
  itemClass:
    'block w-full cursor-pointer rounded-sm border-0 bg-transparent p-0 ps-8 text-start disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  markerClass:
    'absolute start-1 top-1 z-10 size-3 rounded-full bg-accent [[data-state=selected]_&]:ring-2 [[data-state=selected]_&]:ring-accent [[data-state=selected]_&]:ring-offset-2 [[data-state=selected]_&]:ring-offset-canvas',
  connectorClass: 'absolute start-[9px] top-4 -bottom-1.5 w-0.5 bg-line',
  contentClass:
    'block text-sm [[data-state=selected]_&]:font-semibold [[data-state=selected]_&]:text-accent-fg',
};
const TW_TIME = 'block text-xs font-normal text-fg-subtle';

const twItem = (value: string, label: string, time: string) => html`
  <empty-tortilla-timeline-item
    value=${value}
    label=${label}
    outer-class=${TW_ITEM.outerClass}
    item-class=${TW_ITEM.itemClass}
    marker-class=${TW_ITEM.markerClass}
    connector-class=${TW_ITEM.connectorClass}
    content-class=${TW_ITEM.contentClass}
  >
    <span slot="time" class=${TW_TIME}>${time}</span>
  </empty-tortilla-timeline-item>
`;

const styledPlay = async ({
  canvasElement,
  args,
}: {
  canvasElement: HTMLElement;
  args: Record<string, any>;
}) => {
  const items = canvasElement.querySelectorAll<HTMLElement>('[data-part="item"]');
  expect(items).toHaveLength(3);
  expect(items[1]).toHaveAttribute('aria-current', String(Boolean(args.selected)));
  // Three items, two connectors: the last one has nothing to connect to.
  expect(canvasElement.querySelectorAll('[data-part="connector"]')).toHaveLength(2);
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { value: 'shipped', label: 'Shipped', selected: true, ...TW_ITEM },
  render: (args) => html`
    <div class="max-w-xs font-sans text-fg">
      <empty-tortilla-timeline aria-label="Order history">
        ${twItem('ordered', 'Ordered', 'Mon 09:12')}
        ${renderItem(args, html`<span slot="time" class=${TW_TIME}>Tue 14:40</span>`)}
        ${twItem('delivered', 'Delivered', 'Tomorrow')}
      </empty-tortilla-timeline>
    </div>
  `,
  play: inTestRunner(styledPlay),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { value: 'shipped', label: 'Shipped', selected: true },
  render: (args) => html`
    <style>
      .css-titem-demo {
        max-inline-size: 20rem;
        font-family: ui-sans-serif, system-ui, sans-serif;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .css-titem-demo [data-empty-tortilla-component-name='timeline-item'] {
        position: relative;
        padding-block-end: 24px;
      }
      .css-titem-demo [data-empty-tortilla-component-name='timeline-item'][data-last] {
        padding-block-end: 0;
      }
      /* The item is a real <button>: with no preflight, reset all of its native chrome. The
         indent that makes room for the dot is the button's own padding, so the focus outline
         goes round the dot and the text together. */
      .css-titem-demo [data-part='item'] {
        display: block;
        box-sizing: border-box;
        inline-size: 100%;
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
      .css-titem-demo [data-part='item']:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }
      .css-titem-demo [data-part='item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-titem-demo [data-part='marker'] {
        position: absolute;
        inset-inline-start: 4px;
        top: 4px;
        z-index: 1;
        display: block;
        inline-size: 12px;
        block-size: 12px;
        border-radius: 9999px;
        background: var(--demo-accent);
      }
      /* The current item: a second ring round the dot, a gap away from it in the page colour,
         so the connector stops at the ring instead of running through it. */
      .css-titem-demo [data-part='item'][data-state='selected'] [data-part='marker'] {
        box-shadow:
          0 0 0 2px var(--demo-bg),
          0 0 0 4px var(--demo-accent);
      }
      .css-titem-demo [data-part='connector'] {
        position: absolute;
        inset-inline-start: 9px;
        top: 16px;
        bottom: -6px;
        display: block;
        inline-size: 2px;
        background: var(--demo-line);
      }
      .css-titem-demo [data-part='content'] {
        display: block;
      }
      .css-titem-demo [data-part='item'][data-state='selected'] [data-part='content'] {
        font-weight: 600;
        color: var(--demo-accent-fg);
      }
      .css-titem-demo [data-part='content'] > [slot='time'] {
        display: block;
        font-size: 12px;
        line-height: 16px;
        font-weight: 400;
        color: var(--demo-fg-subtle);
      }
    </style>
    <div class="css-titem-demo">
      <empty-tortilla-timeline aria-label="Order history">
        <empty-tortilla-timeline-item value="ordered" label="Ordered">
          <span slot="time">Mon 09:12</span>
        </empty-tortilla-timeline-item>
        ${renderItem(args, html`<span slot="time">Tue 14:40</span>`)}
        <empty-tortilla-timeline-item value="delivered" label="Delivered">
          <span slot="time">Tomorrow</span>
        </empty-tortilla-timeline-item>
      </empty-tortilla-timeline>
    </div>
  `,
  play: inTestRunner(styledPlay),
};

// ── Styled, icon markers (Tailwind / CSS pair) ─────────────────────────────
// The `marker` slot replaces the plain dot with content of its own: a filled badge with a
// check for the steps already done, the current one ringed, and a hollow one for the step
// still to come — so done, current and pending differ in fill and glyph, not just in hue.

const TW_ICON_ITEM = {
  outerClass: 'relative pb-5 data-[last]:pb-0',
  itemClass:
    'block w-full cursor-pointer rounded-sm border-0 bg-transparent p-0 ps-9 text-start disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  markerClass:
    'absolute start-0 top-0 z-10 grid size-6 place-items-center rounded-full bg-accent text-on-accent [[data-state=selected]_&]:ring-2 [[data-state=selected]_&]:ring-accent [[data-state=selected]_&]:ring-offset-2 [[data-state=selected]_&]:ring-offset-canvas',
  connectorClass: 'absolute start-[11px] top-6 -bottom-0.5 w-0.5 bg-line',
  contentClass:
    'block pt-0.5 text-sm [[data-state=selected]_&]:font-semibold [[data-state=selected]_&]:text-accent-fg',
};
const TW_PENDING_MARKER =
  'absolute start-0 top-0 z-10 grid size-6 place-items-center rounded-full border-2 border-line-strong bg-canvas text-fg-subtle';

const icon = (name: string) =>
  html`<empty-tortilla-icon
    slot="marker"
    icon="lucide:${name}"
    size="14"
    aria-hidden="true"
  ></empty-tortilla-icon>`;

export const TailwindIconMarkers: Story = {
  name: 'Tailwind — Icon markers',
  parameters: { tailwind: true },
  args: { value: 'shipped', label: 'Shipped', selected: true, ...TW_ICON_ITEM },
  render: (args) => html`
    <div class="max-w-xs font-sans text-fg">
      <empty-tortilla-timeline aria-label="Order history">
        <empty-tortilla-timeline-item
          value="ordered"
          label="Ordered"
          outer-class=${TW_ICON_ITEM.outerClass}
          item-class=${TW_ICON_ITEM.itemClass}
          marker-class=${TW_ICON_ITEM.markerClass}
          connector-class=${TW_ICON_ITEM.connectorClass}
          content-class=${TW_ICON_ITEM.contentClass}
        >
          ${icon('check')}
          <span slot="time" class=${TW_TIME}>Mon 09:12</span>
        </empty-tortilla-timeline-item>
        ${renderItem(
          args,
          html`${icon('truck')}<span slot="time" class=${TW_TIME}>Tue 14:40</span>`,
        )}
        <empty-tortilla-timeline-item
          value="delivered"
          label="Delivered"
          outer-class=${TW_ICON_ITEM.outerClass}
          item-class=${TW_ICON_ITEM.itemClass}
          marker-class=${TW_PENDING_MARKER}
          connector-class=${TW_ICON_ITEM.connectorClass}
          content-class="block pt-0.5 text-sm text-fg-muted"
        >
          ${icon('package')}
          <span slot="time" class=${TW_TIME}>Tomorrow</span>
        </empty-tortilla-timeline-item>
      </empty-tortilla-timeline>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    await styledPlay({ canvasElement, args });
    // The slotted glyph lands inside the marker part, which stays the positioned element.
    const markers = canvasElement.querySelectorAll('[data-part="marker"]');
    markers.forEach((m) => expect(m.querySelector('empty-tortilla-icon')).not.toBeNull());
  }),
};

export const CSSIconMarkers: Story = {
  name: 'CSS — Icon markers',
  parameters: { tailwind: false },
  args: { value: 'shipped', label: 'Shipped', selected: true },
  render: (args) => html`
    <style>
      .css-titem-icons {
        max-inline-size: 20rem;
        font-family: ui-sans-serif, system-ui, sans-serif;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .css-titem-icons [data-empty-tortilla-component-name='timeline-item'] {
        position: relative;
        padding-block-end: 20px;
      }
      .css-titem-icons [data-empty-tortilla-component-name='timeline-item'][data-last] {
        padding-block-end: 0;
      }
      /* The item is a real <button>: with no preflight, reset all of its native chrome. */
      .css-titem-icons [data-part='item'] {
        display: block;
        box-sizing: border-box;
        inline-size: 100%;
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
      .css-titem-icons [data-part='item']:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }
      .css-titem-icons [data-part='item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* A done step: a filled badge carrying its glyph. */
      .css-titem-icons [data-part='marker'] {
        position: absolute;
        inset-inline-start: 0;
        top: 0;
        z-index: 1;
        display: grid;
        place-items: center;
        box-sizing: border-box;
        inline-size: 24px;
        block-size: 24px;
        border-radius: 9999px;
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      /* The glyph is a block, so it sits in the middle of the badge. */
      .css-titem-icons [data-part='marker'] [data-empty-tortilla-component-name='icon'] {
        display: block;
      }
      .css-titem-icons [data-part='item'][data-state='selected'] [data-part='marker'] {
        box-shadow:
          0 0 0 2px var(--demo-bg),
          0 0 0 4px var(--demo-accent);
      }
      /* The step still to come: hollow, its glyph in the quiet text colour. */
      .css-titem-icons [data-part='item'][data-value='delivered'] [data-part='marker'] {
        border: 2px solid var(--demo-line-strong);
        background: var(--demo-bg);
        color: var(--demo-fg-subtle);
      }
      .css-titem-icons [data-part='connector'] {
        position: absolute;
        inset-inline-start: 11px;
        top: 24px;
        bottom: -2px;
        display: block;
        inline-size: 2px;
        background: var(--demo-line);
      }
      .css-titem-icons [data-part='content'] {
        display: block;
        padding-block-start: 2px;
      }
      .css-titem-icons [data-part='item'][data-value='delivered'] [data-part='content'] {
        color: var(--demo-fg-muted);
      }
      .css-titem-icons [data-part='item'][data-state='selected'] [data-part='content'] {
        font-weight: 600;
        color: var(--demo-accent-fg);
      }
      .css-titem-icons [data-part='content'] > [slot='time'] {
        display: block;
        font-size: 12px;
        line-height: 16px;
        font-weight: 400;
        color: var(--demo-fg-subtle);
      }
    </style>
    <div class="css-titem-icons">
      <empty-tortilla-timeline aria-label="Order history">
        <empty-tortilla-timeline-item value="ordered" label="Ordered">
          ${icon('check')}
          <span slot="time">Mon 09:12</span>
        </empty-tortilla-timeline-item>
        ${renderItem(args, html`${icon('truck')}<span slot="time">Tue 14:40</span>`)}
        <empty-tortilla-timeline-item value="delivered" label="Delivered">
          ${icon('package')}
          <span slot="time">Tomorrow</span>
        </empty-tortilla-timeline-item>
      </empty-tortilla-timeline>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    await styledPlay({ canvasElement, args });
    const markers = canvasElement.querySelectorAll('[data-part="marker"]');
    markers.forEach((m) => expect(m.querySelector('empty-tortilla-icon')).not.toBeNull());
  }),
};
