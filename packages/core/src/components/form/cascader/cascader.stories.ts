import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Cascader',
  component: 'empty-tortilla-cascader',
  tags: ['autodocs'],
  args: {
    errorLive: 'polite',
    changeOnSelect: false,
    disabled: false,
    invalid: false,
    orientation: 'horizontal',
    readonly: false,
    required: false,
    requiredMessage: 'Select an option',
    popupLabel: 'Options',
    branchText: 'has sub-options',
    placement: 'bottom-start',
    strategy: 'absolute',
    onEmptyTortillaCascaderChange: fn(),
    onEmptyTortillaCascaderOpen: fn(),
    onEmptyTortillaCascaderClose: fn(),
  },
  argTypes: {
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    value: { control: 'object' },
    defaultValue: { control: 'object' },
    label: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    placeholder: { control: 'text' },
    separator: { control: 'text' },
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    changeOnSelect: { control: 'boolean' },
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
    required: { control: 'boolean' },
    requiredMessage: { control: 'text' },
    popupLabel: { control: 'text' },
    branchText: { control: 'text' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    placement: {
      control: 'select',
      options: ['bottom-start', 'bottom', 'bottom-end', 'top-start', 'top', 'top-end'],
    },
    strategy: { control: 'inline-radio', options: ['absolute', 'fixed'] },
    zIndex: { control: 'number' },
    readonly: { control: 'boolean' },
    name: { control: 'text' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    popoverClass: { control: 'text' },
    triggerButtonClass: { control: 'text' },
    triggerLabelClass: { control: 'text' },
    chevronClass: { control: 'text' },
    panelClass: { control: 'text' },
    panelColumnsClass: { control: 'text' },
    treeClass: { control: 'text' },
    treeItemClass: { control: 'text' },
    columnClass: { control: 'text' },
    listboxClass: { control: 'text' },
    optionClass: { control: 'text' },
    optionLabelClass: { control: 'text' },
    branchIndicatorClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
    open: { control: 'boolean' },
    defaultOpen: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj;

// The option tree is nested, declarative slotted markup, not a single args-representable
// value — fixed content, like data-table's own columns and data and transfer.stories.ts's
// own PEOPLE_ITEMS. `.label` is a JS property on each option, not slotted content, so this
// doesn't risk the phantom-lit-marker bug (which only applies to a real
// `<slot>{fallback}</slot>`).
const LOCATIONS = html`
  <empty-tortilla-cascader-option value="ny" label="New York">
    <empty-tortilla-cascader-option value="nyc" label="New York City">
      <empty-tortilla-cascader-option
        value="manhattan"
        label="Manhattan"
      ></empty-tortilla-cascader-option>
      <empty-tortilla-cascader-option
        value="brooklyn"
        label="Brooklyn"
      ></empty-tortilla-cascader-option>
    </empty-tortilla-cascader-option>
  </empty-tortilla-cascader-option>
  <empty-tortilla-cascader-option value="ca" label="California">
    <empty-tortilla-cascader-option value="la" label="Los Angeles"></empty-tortilla-cascader-option>
    <empty-tortilla-cascader-option
      value="sf"
      label="San Francisco"
    ></empty-tortilla-cascader-option>
  </empty-tortilla-cascader-option>
  <empty-tortilla-cascader-option
    value="tx"
    label="Texas (unavailable)"
    disabled
  ></empty-tortilla-cascader-option>
`;

/** Every top-level prop bound through args so any story's Controls panel works. */
const renderCascader = (args: Record<string, any>) => html`
  <empty-tortilla-cascader
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .placeholder=${args.placeholder}
    .separator=${args.separator}
    .orientation=${args.orientation ?? 'horizontal'}
    ?change-on-select=${Boolean(args.changeOnSelect)}
    ?invalid=${Boolean(args.invalid)}
    ?disabled=${Boolean(args.disabled)}
    ?required=${Boolean(args.required)}
    .requiredMessage=${args.requiredMessage}
    .popupLabel=${args.popupLabel}
    .branchText=${args.branchText ?? 'has sub-options'}
    .ariaLabel=${args.ariaLabel}
    .ariaLabelledby=${args.ariaLabelledby}
    .placement=${args.placement ?? 'bottom-start'}
    .strategy=${args.strategy ?? 'absolute'}
    .zIndex=${args.zIndex}
    ?readonly=${Boolean(args.readonly)}
    .name=${args.name}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .popoverClass=${args.popoverClass}
    .triggerButtonClass=${args.triggerButtonClass}
    .triggerLabelClass=${args.triggerLabelClass}
    .chevronClass=${args.chevronClass}
    .panelClass=${args.panelClass}
    .panelColumnsClass=${args.panelColumnsClass}
    .treeClass=${args.treeClass}
    .treeItemClass=${args.treeItemClass}
    .columnClass=${args.columnClass}
    .listboxClass=${args.listboxClass}
    .optionClass=${args.optionClass}
    .optionLabelClass=${args.optionLabelClass}
    .branchIndicatorClass=${args.branchIndicatorClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaCascaderChange=${args.onEmptyTortillaCascaderChange}
    @emptyTortillaCascaderOpen=${args.onEmptyTortillaCascaderOpen}
    @emptyTortillaCascaderClose=${args.onEmptyTortillaCascaderClose}
    .open=${args.open}
    .defaultOpen=${args.defaultOpen}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
  >
    ${LOCATIONS}
  </empty-tortilla-cascader>
`;

// ── Default ────────────────────────────────────────────────────────────────

export const Default: Story = {
  args: { label: 'Location', placeholder: 'Select a location' },
  render: renderCascader,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="cascader"]')!;
    expect(root).not.toBeNull();
    const trigger = canvasElement.querySelector('[data-part="trigger-button"]')!;
    expect(trigger).toHaveTextContent('Select a location');
  }),
};

// ── Selecting a full path ─────────────────────────────────────────────────

/**
 * Open the list, pick California, then Los Angeles: picking a state opens its cities in a new
 * column, and picking a city closes the panel with the whole path in the trigger.
 */
export const SelectFullPath: Story = {
  name: 'Select a full path',
  args: { label: 'Location', placeholder: 'Select a location' },
  render: renderCascader,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvasElement.querySelector('[data-part="trigger-button"]')!);
    // findByText (not getByText) — the panel opens asynchronously, one Stencil render tick
    // after the click, so the root column's options aren't in the DOM yet on the very next
    // synchronous line.
    await userEvent.click(await canvas.findByText('California'));
    await waitFor(() => {
      expect(canvasElement.querySelectorAll('[data-part="column"]')).toHaveLength(2);
    });
    await userEvent.click(await canvas.findByText('Los Angeles'));
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="trigger-label"]')).toHaveTextContent(
        'California / Los Angeles',
      );
    });
  }),
};

// ── changeOnSelect ─────────────────────────────────────────────────────────

export const ChangeOnSelect: Story = {
  args: { label: 'Location', changeOnSelect: true },
  render: renderCascader,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvasElement.querySelector('[data-part="trigger-button"]')!);
    await userEvent.click(await canvas.findByText('California'));
    // A branch commits its own partial path immediately with changeOnSelect, and the
    // panel stays open with the next column revealed.
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="trigger-label"]')).toHaveTextContent(
        'California',
      );
      expect(canvasElement.querySelectorAll('[data-part="column"]')).toHaveLength(2);
    });
  }),
};

// ── Disabled ───────────────────────────────────────────────────────────────

export const Disabled: Story = {
  args: { label: 'Location', disabled: true },
  render: renderCascader,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="trigger-button"]')).toBeDisabled();
  }),
};

// ── Readonly ───────────────────────────────────────────────────────────────

/** A chosen path you can focus and read, but not change: the panel does not open. */
export const Readonly: Story = {
  args: { label: 'Location', readonly: true, defaultValue: ['ca', 'la'] },
  render: renderCascader,
  play: inTestRunner(async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector('[data-part="trigger-button"]')!;
    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  }),
};

// ── Invalid ────────────────────────────────────────────────────────────────

export const Invalid: Story = {
  args: { label: 'Location', invalid: true, errorText: 'Please choose a location.' },
  render: renderCascader,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="error"]')).toHaveTextContent(
      'Please choose a location.',
    );
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

// Miller columns from the demo theme: the trigger is the text-control recipe, the panel the
// popup recipe, and each column a plain surface separated from the next by a hairline.
//
// The columns are not tinted by depth: a cascader column holds as many rows as that branch
// has children, so a one-child branch would be a large tinted empty block, and the tint would
// draw the eye straight to the emptiness. Depth is already unambiguous from position.
//
// Each column carries its own padding so rows never touch a divider, and the branch chevron
// sits at the row's trailing edge (the Miller-column convention — macOS Finder does the
// same), muted, taking its colour from the row's state, mirrored in RTL.
//
// Four row states, each on its own channel so no two read alike:
// - selected (aria-selected, the committed path): a solid accent fill;
// - browsed (aria-current, the branch open in the next column but not the value): the soft
//   accent tint, so walking away from the value never looks like changing it;
// - active (data-state~=active, the cursor): an inset outline that composes on either fill,
//   light on the solid one. Scoped to the column that has focus: every revealed column keeps
//   its own cursor, so an unscoped cue paints one in all of them at once and nothing on
//   screen says where the keyboard is;
// - hover: a neutral tint, only on rows that are neither selected nor browsed.
// The listbox itself is the column's tab stop (it moves the cursor with
// aria-activedescendant), so its own outline is hidden: the cue on the active option is the
// closer-fitting one.
//
// Three columns are wider than a phone: the panel stops 16 px short of either edge of the
// viewport and the columns scroll sideways inside it.
//
// Deliberately NO transition utilities on the option rows: cascader re-renders each column's
// option elements on every navigation click, and the parent listbox writes aria-selected/
// data-state onto each fresh <li> one tick after it mounts — an animated selected-state
// property replays that one-frame gap as a visible wipe on every single click.
export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Location',
    placeholder: 'Choose a location',
    labelClass: 'mb-1.5 block text-sm font-medium text-fg',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'mt-1.5 block text-xs text-danger-fg',
    triggerButtonClass:
      'flex min-w-[220px] max-w-full h-9 cursor-pointer items-center gap-2.5 rounded-md border border-line-strong bg-surface px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=invalid]:border-danger data-[state=readonly]:cursor-default data-[state=readonly]:bg-subtle disabled:cursor-not-allowed disabled:opacity-50',
    triggerLabelClass: 'min-w-0 flex-1 truncate text-start data-[state=empty]:text-fg-subtle',
    // The chevron says it is open (data-open); the story turns it over and eases it.
    chevronClass:
      'h-4 w-4 shrink-0 text-fg-subtle motion-safe:transition-transform motion-safe:duration-200 data-open:rotate-180',
    panelClass:
      'max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-line bg-surface shadow-md',
    // divide-x draws one hairline between adjacent columns without needing a border on each
    // (which would leave a stray edge on the last one).
    panelColumnsClass: 'flex divide-x divide-line overflow-x-auto',
    columnClass: 'w-44 shrink-0 p-1.5',
    // See the note above on why the listbox's own outline is hidden.
    listboxClass: 'block max-h-72 overflow-auto outline-hidden',
    // The four row states — see the note above.
    optionClass: [
      'group flex cursor-default items-center gap-2 rounded-md px-3 py-2 text-sm text-fg',
      'hover:not-aria-selected:not-aria-[current=true]:not-aria-disabled:bg-muted',
      'aria-[current=true]:not-aria-selected:bg-accent-soft aria-[current=true]:not-aria-selected:font-medium aria-[current=true]:not-aria-selected:text-accent-fg',
      'aria-selected:bg-accent aria-selected:font-medium aria-selected:text-on-accent',
      '[[data-part=column]:focus-within_&]:data-[state~=active]:outline-2 [[data-part=column]:focus-within_&]:data-[state~=active]:-outline-offset-2 [[data-part=column]:focus-within_&]:data-[state~=active]:outline-ring',
      '[[data-part=column]:focus-within_&]:data-[state~=active]:aria-selected:-outline-offset-4 [[data-part=column]:focus-within_&]:data-[state~=active]:aria-selected:outline-on-accent',
      'aria-disabled:cursor-not-allowed aria-disabled:text-fg-disabled',
    ].join(' '),
    optionLabelClass: 'min-w-0 flex-1 truncate',
    // ms-auto rather than justify-between on the row: a leaf has no indicator at all, and
    // ms-auto keeps the label's own alignment identical whether or not one is present.
    branchIndicatorClass:
      'ms-auto inline-flex h-3 w-3 shrink-0 items-center justify-center text-fg-subtle [[aria-current=true]:not([aria-selected=true])_&]:text-accent-fg group-aria-selected:text-on-accent rtl:-scale-x-100',
  },
  render: renderCascader,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Choose a location')).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

// The same design as the Tailwind story, from the demo theme's custom properties. Tailwind is
// off here, so there is no preflight: every reset the design relies on is written out under
// the wrapper class. Like the Tailwind story, option rows deliberately carry NO transitions —
// see that story's comment for the re-render/attribute-lag flash they would replay.
export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { label: 'Location', placeholder: 'Choose a location' },
  render: (args) => html`
    <style>
      .css-cascader-demo *,
      .css-cascader-demo *::before,
      .css-cascader-demo *::after {
        box-sizing: border-box;
      }
      .css-cascader-demo [data-empty-tortilla-component-name='label'] {
        display: block;
        margin: 0 0 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-cascader-demo [data-part='helper'],
      .css-cascader-demo [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-cascader-demo [data-part='error'] {
        color: var(--demo-danger-fg);
      }
      .css-cascader-demo [data-part='trigger-button'] {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 220px;
        max-width: 100%;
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
        text-align: start;
        cursor: pointer;
      }
      .css-cascader-demo [data-part='trigger-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-cascader-demo [data-part='trigger-button'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-cascader-demo [data-part='trigger-button'][data-state='readonly'] {
        background: var(--demo-subtle);
        cursor: default;
      }
      .css-cascader-demo [data-part='trigger-button']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-cascader-demo [data-part='trigger-label'] {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .css-cascader-demo [data-part='trigger-label'][data-state='empty'] {
        color: var(--demo-fg-subtle);
      }
      .css-cascader-demo [data-part='chevron'] {
        width: 16px;
        height: 16px;
        flex-shrink: 0;
        color: var(--demo-fg-subtle);
      }
      /* The chevron says it is open (data-open); turning it over is the stylesheet's. */
      .css-cascader-demo [data-part='chevron'][data-open] {
        transform: rotate(180deg);
      }
      /* Three columns are wider than a phone: the panel stops 16 px short of either edge of
         the viewport and the columns scroll sideways inside it. */
      .css-cascader-demo [data-part='panel'] {
        max-width: calc(100vw - 32px);
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .css-cascader-demo [data-part='panel-columns'] {
        display: flex;
        overflow-x: auto;
      }
      /* Plain columns separated by a hairline, not tinted by depth: a column holds only as
         many rows as its branch has children, so a tint would turn a one-child branch into a
         large tinted empty block. Position already says how deep you are. */
      .css-cascader-demo [data-part='column'] {
        flex-shrink: 0;
        width: 176px;
        padding: 6px;
        border-inline-end: 1px solid var(--demo-line);
      }
      .css-cascader-demo [data-part='column']:last-child {
        border-inline-end: none;
      }
      /* The listbox's own rendered root is a list: reset the UA bullet, indent and margin.
         Matched by its component name (the library's own disambiguation convention), never
         by a broader descendant selector that would also reach every option and out-specify
         the option rule below.
         Its outline is hidden on purpose: this list is the column's tab stop (it moves the
         cursor with aria-activedescendant), so the browser's ring would flash around the
         whole column each time focus moves between columns. The cue on the active option
         below is the closer-fitting one. Transparent rather than none so forced colors
         still paint an outline. */
      .css-cascader-demo [data-empty-tortilla-component-name='listbox'] {
        display: block;
        max-height: 288px;
        margin: 0;
        padding: 0;
        overflow: auto;
        list-style: none;
        outline: 2px solid transparent;
      }
      .css-cascader-demo [data-empty-tortilla-component-name='listbox-option'] {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0;
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: default;
      }
      .css-cascader-demo
        [data-empty-tortilla-component-name='listbox-option']:not([aria-selected='true']):not(
          [aria-current='true']
        ):not([aria-disabled='true']):hover {
        background: var(--demo-muted);
      }
      /* Browsed: the branch open in the next column that is not the value. The soft tint,
         so walking away from the value never looks like changing it. */
      .css-cascader-demo
        [data-empty-tortilla-component-name='listbox-option'][aria-current='true']:not(
          [aria-selected='true']
        ) {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 500;
      }
      /* Selected: the committed path, a solid fill. */
      .css-cascader-demo
        [data-empty-tortilla-component-name='listbox-option'][aria-selected='true'] {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-weight: 500;
      }
      /* Active, the cursor: an inset outline, not a background swap, so it composes on either
         fill (light on the solid one). The ~= operator matches the active token even when
         data-state holds both ("selected active"). Scoped to the column that has focus: every
         revealed column keeps its own cursor, so an unscoped cue paints one in all of them at
         once and nothing on screen says where the keyboard is. */
      .css-cascader-demo
        [data-part='column']:focus-within
        [data-empty-tortilla-component-name='listbox-option'][data-state~='active'] {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-cascader-demo
        [data-part='column']:focus-within
        [data-empty-tortilla-component-name='listbox-option'][data-state~='active'][aria-selected='true'] {
        outline-color: var(--demo-on-accent);
        outline-offset: -4px;
      }
      .css-cascader-demo
        [data-empty-tortilla-component-name='listbox-option'][aria-disabled='true'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .css-cascader-demo [data-part='option-label'] {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      /* Trailing edge, the Miller-column convention (macOS Finder does the same), muted and
         taking its colour from the row's state. margin-inline-start: auto rather
         than justify-content on the row: a leaf has no indicator at all, and this keeps the
         label's alignment identical whether or not one is present. */
      .css-cascader-demo [data-part='branch-indicator'] {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 12px;
        height: 12px;
        margin-inline-start: auto;
        color: var(--demo-fg-subtle);
      }
      .css-cascader-demo [data-part='branch-indicator']:dir(rtl) {
        transform: scaleX(-1);
      }
      .css-cascader-demo
        [data-empty-tortilla-component-name='listbox-option'][aria-current='true']
        [data-part='branch-indicator'] {
        color: var(--demo-accent-fg);
      }
      .css-cascader-demo
        [data-empty-tortilla-component-name='listbox-option'][aria-selected='true']
        [data-part='branch-indicator'] {
        color: var(--demo-on-accent);
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-cascader-demo [data-part='chevron'] {
          transition: transform 0.2s;
        }
      }
    </style>
    <div class="css-cascader-demo">${renderCascader(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Choose a location')).toBeInTheDocument();
  }),
};

// ── Change on select (a branch is a value too) ─────────────────────────────
// The other selection model: with `changeOnSelect` a state is an answer on its own, so the
// trigger can hold a partial path ("California") and the panel stays open on the next column
// for a deeper pick. The design is the Styled pair's; the seed shows a partial path committed.

const changeOnSelectPlay = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  const canvas = within(canvasElement);
  const label = canvasElement.querySelector('[data-part="trigger-label"]')!;
  expect(label).toHaveTextContent('California');
  await userEvent.click(canvasElement.querySelector('[data-part="trigger-button"]')!);
  await userEvent.click(await canvas.findByText('New York'));
  await waitFor(() => {
    expect(label).toHaveTextContent('New York');
    expect(canvasElement.querySelectorAll('[data-part="column"]')).toHaveLength(2);
  });
  expect(args.onEmptyTortillaCascaderChange).toHaveBeenCalled();
};

export const TailwindChangeOnSelect: Story = {
  name: 'Tailwind — Change on select',
  parameters: { tailwind: true },
  args: { ...TailwindStyled.args, changeOnSelect: true, defaultValue: ['ca'] },
  render: renderCascader,
  play: inTestRunner(changeOnSelectPlay),
};

export const CSSChangeOnSelect: Story = {
  name: 'CSS — Change on select',
  parameters: { tailwind: false },
  args: { ...CSSStyled.args, changeOnSelect: true, defaultValue: ['ca'] },
  render: CSSStyled.render,
  play: inTestRunner(changeOnSelectPlay),
};

// ── Tailwind vertical ──────────────────────────────────────────────────────

// The vertical cascader: `orientation="vertical"` swaps the Miller columns for a single
// composed `empty-tortilla-tree`, so each level nests *directly underneath* its parent row
// instead of opening a new column to the right, and navigation collapses onto ArrowUp/Down
// (which walk every visible row across all levels); Enter opens and closes a branch, and
// ArrowRight/Left step into an open one and back out — the composed tree's own map.
//
// The rows are tree-items here, not listbox options, so the styling hooks differ from the
// horizontal stories: `treeClass` dresses the tree root and `treeItemClass` each item, whose
// own `>` children are its row (`[data-part=item]`) and its nested group
// (`[data-part=children]`). Because `treeItemClass` lands on EVERY item at every depth, the
// child combinator is what keeps each rule on that item's own row rather than leaking into
// its descendants' rows — the hover rule included, which matches the row itself, not the
// item (hovering a child row would otherwise light up every ancestor's row too).
//
// Indentation compounds naturally: each level's `[data-part=children]` adds its own margin
// and guide rail, so depth is expressed by nesting rather than by a per-level rule.
//
// The rows are the tree's roving tab stops, so the focus cue is an inset outline on the row
// itself, light on the selected row's solid fill (the horizontal stories' selected look; the
// hover tint stays neutral, so a pointer highlight never reads as the value). Unlike the
// horizontal stories, a transition here is safe. That flashing bug came from option elements
// being re-created on every navigation click and having their state attributes written one
// tick later; the tree renders its rows once when the panel opens, already in their state,
// and only toggles attributes afterwards, so nothing remounts mid-interaction to replay it.
/**
 * Each level opens underneath its parent row instead of in a new column. Keyboard: ArrowUp and
 * ArrowDown walk every visible row across all levels, Enter opens or closes a branch (and picks
 * a city), ArrowRight steps into an open branch and ArrowLeft back out.
 */
export const TailwindVertical: Story = {
  name: 'Tailwind — Vertical',
  parameters: { tailwind: true },
  args: {
    label: 'Location',
    placeholder: 'Choose a location',
    orientation: 'vertical',
    labelClass: 'mb-1.5 block text-sm font-medium text-fg',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'mt-1.5 block text-xs text-danger-fg',
    triggerButtonClass:
      'flex min-w-[260px] max-w-full h-9 cursor-pointer items-center gap-2.5 rounded-md border border-line-strong bg-surface px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=invalid]:border-danger data-[state=readonly]:cursor-default data-[state=readonly]:bg-subtle disabled:cursor-not-allowed disabled:opacity-50',
    triggerLabelClass: 'min-w-0 flex-1 truncate text-start data-[state=empty]:text-fg-subtle',
    // The chevron says it is open (data-open); the story turns it over and eases it.
    chevronClass:
      'h-4 w-4 shrink-0 text-fg-subtle motion-safe:transition-transform motion-safe:duration-200 data-open:rotate-180',
    // A fixed width: with everything in one stack there are no columns to establish one, so
    // the panel would otherwise resize as each level reveals labels of differing length.
    panelClass:
      'w-full max-w-[260px] overflow-hidden rounded-lg border border-line bg-surface shadow-md',
    treeClass: 'block max-h-80 overflow-auto p-1.5 outline-hidden',
    treeItemClass: [
      '[&>[data-part=item]]:flex [&>[data-part=item]]:cursor-default [&>[data-part=item]]:items-center [&>[data-part=item]]:gap-2',
      '[&>[data-part=item]]:rounded-md [&>[data-part=item]]:px-2.5 [&>[data-part=item]]:py-2',
      '[&>[data-part=item]]:text-sm [&>[data-part=item]]:text-fg [&>[data-part=item]]:outline-hidden',
      '[&>[data-part=item]:not([aria-selected=true]):not([aria-disabled=true]):hover]:bg-muted',
      '[&>[data-part=item][aria-selected=true]]:bg-accent [&>[data-part=item][aria-selected=true]]:font-medium [&>[data-part=item][aria-selected=true]]:text-on-accent',
      // outline-solid too: outline-hidden above zeroes the outline-style variable outline-2 reads.
      '[&>[data-part=item]:focus-visible]:outline-2 [&>[data-part=item]:focus-visible]:outline-solid [&>[data-part=item]:focus-visible]:-outline-offset-2 [&>[data-part=item]:focus-visible]:outline-ring',
      '[&>[data-part=item][aria-selected=true]:focus-visible]:-outline-offset-4 [&>[data-part=item][aria-selected=true]:focus-visible]:outline-on-accent',
      '[&>[data-part=item][aria-disabled=true]]:cursor-not-allowed [&>[data-part=item][aria-disabled=true]]:text-fg-disabled',
      // The guide rail: one per level, so the indent and the line both compound with depth.
      '[&>[data-part=children]]:ms-3 [&>[data-part=children]]:border-s [&>[data-part=children]]:border-line [&>[data-part=children]]:ps-2',
    ].join(' '),
    // Points to the inline end when closed, down when open — "deeper is downwards" in this
    // layout. The rotation keys off the tree's own indicator state, one level up from this
    // span. inline-flex + a square box, not inline-block: a bare inline glyph rotates about
    // its text box and ends up sitting high and off-centre once turned 90°.
    branchIndicatorClass:
      'inline-flex h-3 w-3 shrink-0 items-center justify-center text-fg-subtle motion-safe:transition-transform motion-safe:duration-150 [[data-part=indicator][data-state=open]_&]:rotate-90 rtl:[[data-part=indicator][data-state=closed]_&]:-scale-x-100 [[data-part=item][aria-selected=true]_&]:text-on-accent',
  },
  render: renderCascader,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvasElement.querySelector('[data-part="trigger-button"]')!);
    const parent = await canvas.findByText('New York');
    await userEvent.click(parent);

    // The point of the story, asserted rather than eyeballed: the revealed child sits inside
    // its parent's own group, below the parent's row and above the next top-level row.
    await waitFor(() => {
      expect(canvas.getByText('New York City')).toBeVisible();
    });
    const parentRow = canvasElement.querySelectorAll('[role="treeitem"]')[0] as HTMLElement;
    const childRow = canvas.getByText('New York City').closest('[role="treeitem"]') as HTMLElement;
    const siblingRow = canvas.getByText('California').closest('[role="treeitem"]') as HTMLElement;
    expect(parentRow.getAttribute('aria-expanded')).toBe('true');
    expect(childRow.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      parentRow.getBoundingClientRect().bottom - 1,
    );
    expect(childRow.getBoundingClientRect().top).toBeLessThan(
      siblingRow.getBoundingClientRect().top,
    );
    // Nested, not beside: the child is indented past its parent, never to its right in a
    // second column.
    expect(childRow.getBoundingClientRect().left).toBeGreaterThan(
      parentRow.getBoundingClientRect().left,
    );
  }),
};

// ── CSS vertical ───────────────────────────────────────────────────────────

// The same vertical tree in plain CSS. The wrapper class is deliberately distinct from the
// horizontal CSS story's `.css-cascader-demo`: both stories' <style> blocks are live at once
// on the autodocs page, so a shared wrapper would let one restyle the other's cascader.
/**
 * Each level opens underneath its parent row instead of in a new column. Keyboard: ArrowUp and
 * ArrowDown walk every visible row across all levels, Enter opens or closes a branch (and picks
 * a city), ArrowRight steps into an open branch and ArrowLeft back out.
 */
export const CSSVertical: Story = {
  name: 'CSS — Vertical',
  parameters: { tailwind: false },
  args: { label: 'Location', placeholder: 'Choose a location', orientation: 'vertical' },
  render: (args) => html`
    <style>
      .css-cascader-vertical-demo *,
      .css-cascader-vertical-demo *::before,
      .css-cascader-vertical-demo *::after {
        box-sizing: border-box;
      }
      .css-cascader-vertical-demo [data-empty-tortilla-component-name='label'] {
        display: block;
        margin: 0 0 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-cascader-vertical-demo [data-part='helper'],
      .css-cascader-vertical-demo [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-cascader-vertical-demo [data-part='error'] {
        color: var(--demo-danger-fg);
      }
      .css-cascader-vertical-demo [data-part='trigger-button'] {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 260px;
        max-width: 100%;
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
        text-align: start;
        cursor: pointer;
      }
      .css-cascader-vertical-demo [data-part='trigger-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-cascader-vertical-demo [data-part='trigger-button'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-cascader-vertical-demo [data-part='trigger-button'][data-state='readonly'] {
        background: var(--demo-subtle);
        cursor: default;
      }
      .css-cascader-vertical-demo [data-part='trigger-button']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-cascader-vertical-demo [data-part='trigger-label'] {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .css-cascader-vertical-demo [data-part='trigger-label'][data-state='empty'] {
        color: var(--demo-fg-subtle);
      }
      .css-cascader-vertical-demo [data-part='chevron'] {
        width: 16px;
        height: 16px;
        flex-shrink: 0;
        color: var(--demo-fg-subtle);
      }
      /* The chevron says it is open (data-open); turning it over is the stylesheet's. */
      .css-cascader-vertical-demo [data-part='chevron'][data-open] {
        transform: rotate(180deg);
      }
      /* Fixed width: one stack, so no columns establish the panel's width and it would
         otherwise resize as each level reveals labels of differing length. */
      .css-cascader-vertical-demo [data-part='panel'] {
        width: 100%;
        max-width: 260px;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .css-cascader-vertical-demo [data-empty-tortilla-component-name='tree'] {
        display: block;
        max-height: 320px;
        margin: 0;
        padding: 6px;
        overflow: auto;
        outline: 2px solid transparent;
      }
      /* The row. Matched by data-part within the tree rather than by role so it reads the
         same as every other part selector in these stories. It is the tree's roving tab
         stop, so the focus cue is an inset outline on the row itself. */
      .css-cascader-vertical-demo [data-part='item'] {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 10px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: default;
        outline: 2px solid transparent;
      }
      /* The row itself, not the item: hovering a child row must not light up its ancestors. */
      .css-cascader-vertical-demo
        [data-part='item']:not([aria-selected='true']):not([aria-disabled='true']):hover {
        background: var(--demo-muted);
      }
      /* Selected: a solid fill, the horizontal stories' selected look. */
      .css-cascader-vertical-demo [data-part='item'][aria-selected='true'] {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-weight: 500;
      }
      .css-cascader-vertical-demo [data-part='item']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* Light on the solid fill, where the ring colour would vanish. */
      .css-cascader-vertical-demo [data-part='item'][aria-selected='true']:focus-visible {
        outline-color: var(--demo-on-accent);
        outline-offset: -4px;
      }
      .css-cascader-vertical-demo [data-part='item'][aria-disabled='true'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      /* One guide rail per level: because this rule matches at every depth, the indent and
         the line compound with nesting on their own — no per-level rule needed. */
      .css-cascader-vertical-demo [data-part='children'] {
        margin-inline-start: 12px;
        padding-inline-start: 8px;
        border-inline-start: 1px solid var(--demo-line);
      }
      /* Points to the inline end when closed, down when open — "deeper" is downwards in
         this layout. inline-flex over a square box, not inline-block: a bare inline glyph
         rotates about its text box and ends up sitting high and off-centre once turned. */
      .css-cascader-vertical-demo [data-part='branch-indicator'] {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 12px;
        height: 12px;
        color: var(--demo-fg-subtle);
      }
      .css-cascader-vertical-demo
        [data-part='indicator'][data-state='open']
        [data-part='branch-indicator'] {
        transform: rotate(90deg);
      }
      .css-cascader-vertical-demo
        [data-part='indicator'][data-state='closed']
        [data-part='branch-indicator']:dir(rtl) {
        transform: scaleX(-1);
      }
      .css-cascader-vertical-demo
        [data-part='item'][aria-selected='true']
        [data-part='branch-indicator'] {
        color: var(--demo-on-accent);
      }
      /* Safe to transition: the tree renders its rows once when the panel opens and only
         toggles attributes afterwards, so nothing remounts mid-interaction to replay it. */
      @media (prefers-reduced-motion: no-preference) {
        .css-cascader-vertical-demo [data-part='chevron'] {
          transition: transform 0.2s;
        }
        .css-cascader-vertical-demo [data-part='branch-indicator'] {
          transition: transform 0.15s;
        }
      }
    </style>
    <div class="css-cascader-vertical-demo">${renderCascader(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvasElement.querySelector('[data-part="trigger-button"]')!);
    await userEvent.click(await canvas.findByText('California'));
    await waitFor(() => {
      expect(canvas.getByText('Los Angeles')).toBeVisible();
    });
    const parentRow = canvas.getByText('California').closest('[role="treeitem"]') as HTMLElement;
    const childRow = canvas.getByText('Los Angeles').closest('[role="treeitem"]') as HTMLElement;
    expect(childRow.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      parentRow.getBoundingClientRect().bottom - 1,
    );
    expect(childRow.getBoundingClientRect().left).toBeGreaterThan(
      parentRow.getBoundingClientRect().left,
    );
  }),
};
