import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// The option on its own panel: the first top-level option of a small location tree is bound to
// args, the rest is fixed context. The option renders nothing itself — the cascader reads it
// and draws its row — so the styled pair dresses those rows, with the look of the cascader's own
// Styled pair.
const meta: Meta = {
  title: 'Form/CascaderOption',
  component: 'empty-tortilla-cascader-option',
  tags: ['autodocs'],
  args: {
    value: 'ny',
    label: 'New York',
  },
  argTypes: {
    value: { control: 'text' },
    label: { control: 'text' },
    disabled: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj;

/** The first option, New York, follows the Controls panel: rename it or disable it, then open the list. */
export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-cascader label="Location" placeholder="Select a location">
      <empty-tortilla-cascader-option
        .value=${args.value}
        .label=${args.label}
        .disabled=${args.disabled}
      >
        <empty-tortilla-cascader-option
          value="nyc"
          label="New York City"
        ></empty-tortilla-cascader-option>
      </empty-tortilla-cascader-option>
      <empty-tortilla-cascader-option value="ca" label="California">
        <empty-tortilla-cascader-option
          value="la"
          label="Los Angeles"
        ></empty-tortilla-cascader-option>
      </empty-tortilla-cascader-option>
    </empty-tortilla-cascader>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!);
    await waitFor(() => expect(canvas.getByText(args.label)).toBeInTheDocument());
  }),
};

// ── Styled ─────────────────────────────────────────────────────────────────
// The bound option is a branch (New York, with two cities under it), seeded as the start of the
// committed path, so its label leads the trigger and its row is the selected one in the
// first column. Its siblings show a plain branch and a disabled row. The classes and the
// stylesheet are the cascader's own Styled pair (see that file for the reasoning behind each
// rule: the four row states, no row transitions, the column-scoped active cue, the trailing
// chevron).

/** The bound option inside a cascader, the parent's styling props passed through. */
const renderStyled = (args: Record<string, any>, parent: Record<string, string> = {}) => html`
  <empty-tortilla-cascader
    label="Location"
    placeholder="Choose a location"
    .defaultValue=${[args.value ?? 'ny', 'nyc']}
    .labelClass=${parent.labelClass}
    .triggerButtonClass=${parent.triggerButtonClass}
    .triggerLabelClass=${parent.triggerLabelClass}
    .chevronClass=${parent.chevronClass}
    .panelClass=${parent.panelClass}
    .panelColumnsClass=${parent.panelColumnsClass}
    .columnClass=${parent.columnClass}
    .listboxClass=${parent.listboxClass}
    .optionClass=${parent.optionClass}
    .optionLabelClass=${parent.optionLabelClass}
    .branchIndicatorClass=${parent.branchIndicatorClass}
  >
    <empty-tortilla-cascader-option
      .value=${args.value}
      .label=${args.label}
      .disabled=${args.disabled}
    >
      <empty-tortilla-cascader-option
        value="nyc"
        label="New York City"
      ></empty-tortilla-cascader-option>
      <empty-tortilla-cascader-option value="buf" label="Buffalo"></empty-tortilla-cascader-option>
    </empty-tortilla-cascader-option>
    <empty-tortilla-cascader-option value="ca" label="California">
      <empty-tortilla-cascader-option
        value="la"
        label="Los Angeles"
      ></empty-tortilla-cascader-option>
    </empty-tortilla-cascader-option>
    <empty-tortilla-cascader-option
      value="tx"
      label="Texas (unavailable)"
      disabled
    ></empty-tortilla-cascader-option>
  </empty-tortilla-cascader>
`;

const styledPlay = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  const canvas = within(canvasElement);
  const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger-button"]')!;
  await waitFor(() => expect(trigger).toHaveTextContent(args.label));
  await userEvent.click(trigger);
  // The listbox writes the row's role and selection a render after its text is there.
  const row = await waitFor(() => {
    const option = canvas.getByText(args.label).closest('[role="option"]');
    expect(option).toHaveAttribute('aria-selected', 'true');
    return option!;
  });
  expect(row.querySelector('[data-part="branch-indicator"]')).toBeTruthy();
};

const TW_PARENT = {
  labelClass: 'mb-1.5 block text-sm font-medium text-fg',
  triggerButtonClass:
    'flex min-w-[220px] max-w-full h-9 cursor-pointer items-center gap-2.5 rounded-md border border-line-strong bg-surface px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=invalid]:border-danger data-[state=readonly]:cursor-default data-[state=readonly]:bg-subtle disabled:cursor-not-allowed disabled:opacity-50',
  triggerLabelClass: 'min-w-0 flex-1 truncate text-start data-[state=empty]:text-fg-subtle',
  chevronClass:
    'h-4 w-4 shrink-0 text-fg-subtle motion-safe:transition-transform motion-safe:duration-200 data-open:rotate-180',
  panelClass:
    'max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-line bg-surface shadow-md',
  panelColumnsClass: 'flex divide-x divide-line overflow-x-auto',
  columnClass: 'w-44 shrink-0 p-1.5',
  listboxClass: 'block max-h-72 overflow-auto outline-hidden',
  // Selected (the committed path) is a solid fill, browsed (aria-current) the soft tint, active
  // an inset outline in the focused column, hover a neutral tint.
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
  branchIndicatorClass:
    'ms-auto inline-flex h-3 w-3 shrink-0 items-center justify-center text-fg-subtle [[aria-current=true]:not([aria-selected=true])_&]:text-accent-fg group-aria-selected:text-on-accent rtl:-scale-x-100',
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  render: (args) => renderStyled(args, TW_PARENT),
  play: inTestRunner(styledPlay),
};

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  render: (args) => html`
    <style>
      .css-cascader-option-demo *,
      .css-cascader-option-demo *::before,
      .css-cascader-option-demo *::after {
        box-sizing: border-box;
      }
      .css-cascader-option-demo [data-empty-tortilla-component-name='label'] {
        display: block;
        margin: 0 0 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-cascader-option-demo [data-part='trigger-button'] {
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
      .css-cascader-option-demo [data-part='trigger-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-cascader-option-demo [data-part='trigger-button'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-cascader-option-demo [data-part='trigger-button'][data-state='readonly'] {
        background: var(--demo-subtle);
        cursor: default;
      }
      .css-cascader-option-demo [data-part='trigger-button']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-cascader-option-demo [data-part='trigger-label'] {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .css-cascader-option-demo [data-part='trigger-label'][data-state='empty'] {
        color: var(--demo-fg-subtle);
      }
      .css-cascader-option-demo [data-part='chevron'] {
        width: 16px;
        height: 16px;
        flex-shrink: 0;
        color: var(--demo-fg-subtle);
      }
      /* The chevron says it is open (data-open); turning it over is the stylesheet's. */
      .css-cascader-option-demo [data-part='chevron'][data-open] {
        transform: rotate(180deg);
      }
      /* Three columns are wider than a phone: the panel stops 16 px short of either edge of
         the viewport and the columns scroll sideways inside it. */
      .css-cascader-option-demo [data-part='panel'] {
        max-width: calc(100vw - 32px);
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .css-cascader-option-demo [data-part='panel-columns'] {
        display: flex;
        overflow-x: auto;
      }
      /* Plain columns separated by a hairline, not tinted by depth: a column holds only as
         many rows as its branch has children, so a tint would turn a one-child branch into a
         large tinted empty block. Position already says how deep you are. */
      .css-cascader-option-demo [data-part='column'] {
        flex-shrink: 0;
        width: 176px;
        padding: 6px;
        border-inline-end: 1px solid var(--demo-line);
      }
      .css-cascader-option-demo [data-part='column']:last-child {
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
      .css-cascader-option-demo [data-empty-tortilla-component-name='listbox'] {
        display: block;
        max-height: 288px;
        margin: 0;
        padding: 0;
        overflow: auto;
        list-style: none;
        outline: 2px solid transparent;
      }
      .css-cascader-option-demo [data-empty-tortilla-component-name='listbox-option'] {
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
      .css-cascader-option-demo
        [data-empty-tortilla-component-name='listbox-option']:not([aria-selected='true']):not(
          [aria-current='true']
        ):not([aria-disabled='true']):hover {
        background: var(--demo-muted);
      }
      /* Browsed: the branch open in the next column that is not the value. The soft tint,
         so walking away from the value never looks like changing it. */
      .css-cascader-option-demo
        [data-empty-tortilla-component-name='listbox-option'][aria-current='true']:not(
          [aria-selected='true']
        ) {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 500;
      }
      /* Selected: the committed path, a solid fill. */
      .css-cascader-option-demo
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
      .css-cascader-option-demo
        [data-part='column']:focus-within
        [data-empty-tortilla-component-name='listbox-option'][data-state~='active'] {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-cascader-option-demo
        [data-part='column']:focus-within
        [data-empty-tortilla-component-name='listbox-option'][data-state~='active'][aria-selected='true'] {
        outline-color: var(--demo-on-accent);
        outline-offset: -4px;
      }
      .css-cascader-option-demo
        [data-empty-tortilla-component-name='listbox-option'][aria-disabled='true'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .css-cascader-option-demo [data-part='option-label'] {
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
      .css-cascader-option-demo [data-part='branch-indicator'] {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        width: 12px;
        height: 12px;
        margin-inline-start: auto;
        color: var(--demo-fg-subtle);
      }
      .css-cascader-option-demo [data-part='branch-indicator']:dir(rtl) {
        transform: scaleX(-1);
      }
      .css-cascader-option-demo
        [data-empty-tortilla-component-name='listbox-option'][aria-current='true']
        [data-part='branch-indicator'] {
        color: var(--demo-accent-fg);
      }
      .css-cascader-option-demo
        [data-empty-tortilla-component-name='listbox-option'][aria-selected='true']
        [data-part='branch-indicator'] {
        color: var(--demo-on-accent);
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-cascader-option-demo [data-part='chevron'] {
          transition: transform 0.2s;
        }
      }
    </style>
    <div class="css-cascader-option-demo">${renderStyled(args)}</div>
  `,
  play: inTestRunner(styledPlay),
};
