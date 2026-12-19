import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, within, waitFor } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Listbox',
  component: 'empty-tortilla-listbox',
  tags: ['autodocs'],
  args: {
    busy: false,
    disabled: false,
    managedFocus: true,
    activeIsSelected: false,
    multiple: false,
    readonly: false,
    selectionFollowsFocus: true,
    virtualize: false,
    optionHeight: 36,
    overscan: 6,
    orientation: 'vertical',
    layout: 'list',
    required: false,
    requiredMessage: 'Select an option',
    onEmptyTortillaListboxChange: fn(),
  },
  argTypes: {
    options: { control: 'object' },
    value: { control: 'object' },
    defaultValue: { control: 'object' },
    multiple: { control: 'boolean' },
    name: { control: 'text' },
    required: { control: 'boolean' },
    requiredMessage: { control: 'text' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    outerClass: { control: 'text' },
    optionClass: { control: 'text' },
    selectionFollowsFocus: { control: 'boolean' },
    managedFocus: { control: 'boolean' },
    activeIndex: { control: 'number' },
    activeIsSelected: { control: 'boolean' },
    busy: { control: 'boolean' },
    virtualize: { control: 'boolean' },
    optionHeight: { control: { type: 'number', min: 1 } },
    overscan: { control: { type: 'number', min: 0 } },
    orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] },
    layout: { control: 'inline-radio', options: ['list', 'grid'] },
    columns: { control: { type: 'number', min: 1 } },
  },
};

export default meta;
type Story = StoryObj;

// Options are static content, not args-representable as a single set the
// way the listbox's own top-level props are (like a table's columns and
// data). `.label` is a JS property, not a slotted child, so this never
// risks the phantom-lit-marker bug — that only applies to a real
// `<slot>{fallback}</slot>`, and these options carry their content through
// the `label` prop, not the default slot.
const FRUIT_OPTIONS = html`
  <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="banana" label="Banana"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="cherry" label="Cherry"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option
    value="durian"
    label="Durian (out of stock)"
    disabled
  ></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option
    value="elderberry"
    label="Elderberry"
  ></empty-tortilla-listbox-option>
`;

/**
 * Every prop bound through args so any story's Controls panel works. Takes the
 * options explicitly: Storybook calls `render(args, context)`, so a defaulted second parameter
 * would receive the story context instead of options.
 */
const renderListboxWith = (args: Record<string, any>, slot: ReturnType<typeof html>) => html`
  <empty-tortilla-listbox
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    ?multiple=${Boolean(args.multiple)}
    .name=${args.name}
    ?required=${Boolean(args.required)}
    .requiredMessage=${args.requiredMessage ?? 'Select an option'}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    .ariaLabel=${args.ariaLabel}
    .ariaLabelledby=${args.ariaLabelledby}
    .outerClass=${args.outerClass}
    .optionClass=${args.optionClass}
    @emptyTortillaListboxChange="${args.onEmptyTortillaListboxChange}"
    .selectionFollowsFocus=${args.selectionFollowsFocus ?? true}
    .managedFocus=${args.managedFocus ?? true}
    .activeIndex=${args.activeIndex}
    .activeIsSelected=${Boolean(args.activeIsSelected)}
    .busy=${Boolean(args.busy)}
    .options=${args.options}
    .virtualize=${Boolean(args.virtualize)}
    .optionHeight=${args.optionHeight ?? 36}
    .overscan=${args.overscan ?? 6}
    .orientation=${args.orientation ?? 'vertical'}
    .layout=${args.layout ?? 'list'}
    .columns=${args.columns}
  >
    ${slot}
  </empty-tortilla-listbox>
`;

const renderListbox = (args: Record<string, any>) => renderListboxWith(args, FRUIT_OPTIONS);

// ── Default ────────────────────────────────────────────────────────────────

/**
 * Bare by design: the list and its options as plain text, nothing selected; click an option
 * to select it.
 */
export const Default: Story = {
  args: { ariaLabel: 'Favorite fruit' },
  render: renderListbox,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
    expect(root).toHaveAttribute('role', 'listbox');
    expect(
      canvasElement.querySelectorAll('[data-empty-tortilla-component-name="listbox-option"]'),
    ).toHaveLength(5);
  }),
};

// ── With a selected value ─────────────────────────────────────────────────

/** "Banana" is selected through `value`. */
export const WithValue: Story = {
  parameters: { stateMarks: true },
  args: { ariaLabel: 'Favorite fruit', value: 'banana' },
  render: renderListbox,
  play: inTestRunner(async ({ canvasElement }) => {
    const options = canvasElement.querySelectorAll(
      '[data-empty-tortilla-component-name="listbox-option"]',
    );
    expect(options[1]).toHaveAttribute('aria-selected', 'true');
  }),
};

// ── Keyboard navigation ────────────────────────────────────────────────────

/**
 * The same list, driven from the keyboard: Tab into it, then ArrowUp / ArrowDown move and
 * select at once, Home / End jump to the first and last option, and typing a letter jumps to the
 * next option that starts with it. The disabled Durian is skipped.
 */
export const KeyboardNavigation: Story = {
  parameters: { stateMarks: true },
  args: { ariaLabel: 'Favorite fruit' },
  render: renderListbox,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector(
      '[data-empty-tortilla-component-name="listbox"]',
    ) as HTMLElement;
    const options = canvasElement.querySelectorAll(
      '[data-empty-tortilla-component-name="listbox-option"]',
    );
    // Focus puts the cursor on the first option (nothing is selected yet), so the first
    // ArrowDown moves on from it and selects the second.
    root.focus();
    await waitFor(() => expect(root).toHaveAttribute('aria-activedescendant', options[0].id));
    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await waitFor(() => expect(options[1]).toHaveAttribute('aria-selected', 'true'));
    expect(options[0]).toHaveAttribute('aria-selected', 'false');
  }),
};

// ── Multiple ───────────────────────────────────────────────────────────────

/**
 * `multiple`: click, `Space` or `Enter` toggle one option; `Shift`+click and `Shift`+arrows select
 * a range from the last option acted on; `Ctrl`/`⌘`+`A` selects every enabled option, and clears
 * the selection once they all are.
 */
export const Multiple: Story = {
  parameters: { stateMarks: true },
  args: { ariaLabel: 'Favorite fruits', multiple: true, defaultValue: ['apple', 'cherry'] },
  render: renderListbox,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector<HTMLElement>(
      '[data-empty-tortilla-component-name="listbox"]',
    )!;
    expect(root).toHaveAttribute('aria-multiselectable', 'true');
    const options = canvasElement.querySelectorAll(
      '[data-empty-tortilla-component-name="listbox-option"]',
    );
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    expect(options[2]).toHaveAttribute('aria-selected', 'true');
    expect(options[1]).toHaveAttribute('aria-selected', 'false');
    // Shift+ArrowDown from the active option (apple) selects the range to banana.
    root.focus();
    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
    await waitFor(() => expect(options[1]).toHaveAttribute('aria-selected', 'true'));
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    // Ctrl+A selects every enabled option; the disabled durian stays out.
    await userEvent.keyboard('{Control>}a{/Control}');
    await waitFor(() => expect(options[4]).toHaveAttribute('aria-selected', 'true'));
    expect(options[3]).toHaveAttribute('aria-selected', 'false');
    // Once every enabled option is selected, Ctrl+A clears the selection.
    await userEvent.keyboard('{Control>}a{/Control}');
    await waitFor(() => expect(options[0]).toHaveAttribute('aria-selected', 'false'));
    expect(options[4]).toHaveAttribute('aria-selected', 'false');
  }),
};

// ── Multiple — Tailwind styled ──────────────────────────────────────────────

export const MultipleTailwindStyled: Story = {
  name: 'Tailwind — Multiple',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Favorite fruits',
    multiple: true,
    defaultValue: ['apple', 'cherry'],
    outerClass:
      'group w-56 max-w-full rounded-lg border border-line-strong bg-surface p-1 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=disabled]:opacity-50 data-[state=readonly]:bg-subtle',
    // The active option (the keyboard cursor) is an inset outline while the list has focus,
    // not a background swap: a background would compete with (and can visually mask) the
    // selected background when an item is both selected and active — an outline composes on
    // top of either state. `data-[state~=active]` (not `data-[state=active]`) matches the
    // `active` token even when `data-state` holds both ("selected active") — see listbox.tsx's
    // own JSDoc.
    optionClass:
      'rounded-md px-3 py-2 text-sm text-fg cursor-default [&:hover:not([aria-selected=true],[aria-disabled=true])]:bg-muted aria-selected:bg-accent-soft aria-selected:font-semibold aria-selected:text-accent-fg group-focus:data-[state~=active]:outline-2 group-focus:data-[state~=active]:-outline-offset-2 group-focus:data-[state~=active]:outline-ring aria-disabled:cursor-not-allowed group-data-[state=disabled]:cursor-not-allowed aria-disabled:text-fg-disabled',
  },
  render: renderListbox,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Apple')).toBeInTheDocument();
    const options = canvasElement.querySelectorAll(
      '[data-empty-tortilla-component-name="listbox-option"]',
    );
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    expect(options[2]).toHaveAttribute('aria-selected', 'true');
  }),
};

// ── Multiple — CSS styled ───────────────────────────────────────────────────

export const MultipleCSSStyled: Story = {
  name: 'CSS — Multiple',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Favorite fruits', multiple: true, defaultValue: ['apple', 'cherry'] },
  render: (args) => html`
    <style>
      .css-listbox-multiple-demo [role='listbox'] {
        box-sizing: border-box;
        width: 224px;
        max-inline-size: 100%;
        margin: 0;
        padding: 4px;
        list-style: none;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        font-size: 14px;
        line-height: 20px;
      }
      .css-listbox-multiple-demo [role='listbox'][data-state='disabled'] {
        opacity: 0.5;
      }
      .css-listbox-multiple-demo [role='listbox'][data-state='disabled'] [role='option'] {
        cursor: not-allowed;
      }
      .css-listbox-multiple-demo [role='listbox'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .css-listbox-multiple-demo [role='listbox']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-listbox-multiple-demo [role='option'] {
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg);
        cursor: default;
      }
      .css-listbox-multiple-demo
        [role='option']:hover:not([aria-selected='true'], [aria-disabled='true']) {
        background: var(--demo-muted);
      }
      .css-listbox-multiple-demo [role='option'][aria-selected='true'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 600;
      }
      /* The active option is the keyboard cursor: an inset outline while the list has focus,
         drawn over either state so it never masks the selected fill. The ~= (not =) operator
         matches the active token even when data-state holds both ("selected active") — see
         listbox.tsx's own JSDoc. */
      .css-listbox-multiple-demo [role='listbox']:focus [role='option'][data-state~='active'] {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-listbox-multiple-demo [role='option'][aria-disabled='true'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
    </style>
    <div class="css-listbox-multiple-demo">${renderListbox(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Apple')).toBeInTheDocument();
    const options = canvasElement.querySelectorAll(
      '[data-empty-tortilla-component-name="listbox-option"]',
    );
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    expect(options[2]).toHaveAttribute('aria-selected', 'true');
  }),
};

// ── Disabled ───────────────────────────────────────────────────────────────

/** Disabled: out of the Tab order, faded, and "Apple" cannot be changed. */
export const Disabled: Story = {
  parameters: { stateMarks: true },
  args: { ariaLabel: 'Favorite fruit', value: 'apple', disabled: true },
  render: renderListbox,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="listbox"]')!;
    expect(root).toHaveAttribute('data-state', 'disabled');
    expect(root).toHaveAttribute('tabindex', '-1');
  }),
};

/** Read-only, not disabled: the list stays focusable and its options can be browsed, but "Apple" stays selected. */
export const Readonly: Story = {
  parameters: { stateMarks: true },
  args: { ariaLabel: 'Favorite fruit', value: 'apple', readonly: true },
  render: renderListbox,
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-listbox')!;
    // Read-only is not disabled: the value is locked, the control is not switched off.
    expect(host).toHaveAttribute('readonly');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Favorite fruit',
    value: 'banana',
    outerClass:
      'group w-56 max-w-full rounded-lg border border-line-strong bg-surface p-1 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=disabled]:opacity-50 data-[state=readonly]:bg-subtle',
    // The active option is an inset outline while the list has focus, so it composes with the
    // selected fill. `data-[state~=active]` (not `data-[state=active]`) matches the `active`
    // token even when `data-state` holds both ("selected active") — see listbox.tsx's own JSDoc.
    optionClass:
      'rounded-md px-3 py-2 text-sm text-fg cursor-default [&:hover:not([aria-selected=true],[aria-disabled=true])]:bg-muted aria-selected:bg-accent-soft aria-selected:font-semibold aria-selected:text-accent-fg group-focus:data-[state~=active]:outline-2 group-focus:data-[state~=active]:-outline-offset-2 group-focus:data-[state~=active]:outline-ring aria-disabled:cursor-not-allowed group-data-[state=disabled]:cursor-not-allowed aria-disabled:text-fg-disabled',
  },
  render: renderListbox,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Banana')).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Favorite fruit', value: 'banana' },
  render: (args) => html`
    <style>
      .css-listbox-demo [role='listbox'] {
        box-sizing: border-box;
        width: 224px;
        max-inline-size: 100%;
        margin: 0;
        padding: 4px;
        list-style: none;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        font-size: 14px;
        line-height: 20px;
      }
      .css-listbox-demo [role='listbox'][data-state='disabled'] {
        opacity: 0.5;
      }
      .css-listbox-demo [role='listbox'][data-state='disabled'] [role='option'] {
        cursor: not-allowed;
      }
      .css-listbox-demo [role='listbox'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .css-listbox-demo [role='listbox']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-listbox-demo [role='option'] {
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg);
        cursor: default;
      }
      .css-listbox-demo [role='option']:hover:not([aria-selected='true'], [aria-disabled='true']) {
        background: var(--demo-muted);
      }
      .css-listbox-demo [role='option'][aria-selected='true'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 600;
      }
      /* The active option is the keyboard cursor: an inset outline while the list has focus,
         drawn over either state so it never masks the selected fill. The ~= (not =) operator
         matches the active token even when data-state holds both ("selected active") — see
         listbox.tsx's own JSDoc. */
      .css-listbox-demo [role='listbox']:focus [role='option'][data-state~='active'] {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-listbox-demo [role='option'][aria-disabled='true'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
    </style>
    <div class="css-listbox-demo">${renderListbox(args)}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Banana')).toBeInTheDocument();
  }),
};

// ── Virtualised options ────────────────────────────────────────────────────

/** Ten thousand cities, grouped by first letter: the `options` prop, data mode. */
const CITY_OPTIONS = (() => {
  const rows: Array<{ heading: string } | { value: string; label: string }> = [];
  for (let letter = 0; letter < 26; letter += 1) {
    const initial = String.fromCharCode(65 + letter);
    rows.push({ heading: initial });
    for (let i = 0; i < 385; i += 1) {
      rows.push({ value: `${initial.toLowerCase()}-${i}`, label: `${initial}ville ${i + 1}` });
    }
  }
  return rows;
})();

const virtualizedPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const root = canvasElement.querySelector<HTMLElement>(
    '[data-empty-tortilla-component-name="listbox"]',
  )!;
  // Only a window of the 10 010 rows is in the DOM; the set size still says how many there are.
  await waitFor(() =>
    expect(canvasElement.querySelectorAll('[data-part="option"]').length).toBeLessThan(200),
  );
  expect(canvasElement.querySelector('[data-part="option"]')).toHaveAttribute(
    'aria-setsize',
    '10010',
  );
  expect(canvasElement.querySelector('[data-part="spacer"]')).not.toBeNull();
  root.focus();
  root.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
  // The active option is always rendered, wherever the window is.
  await waitFor(() =>
    expect(
      canvasElement.querySelector('[data-part="option"][aria-posinset="10010"]'),
    ).not.toBeNull(),
  );
};

/**
 * `virtualize` renders only the options that fit the scroll box (plus `overscan` either side),
 * padding the rest with spacers so the scrollbar keeps its length. Data mode (`options` prop)
 * only. `optionHeight` is the estimate until each row is measured. The active option is always
 * in the DOM, so `aria-activedescendant` from an owning combobox always resolves; `aria-setsize`
 * and `aria-posinset` tell assistive tech the real count and position.
 */
export const VirtualizedOptions: Story = {
  name: 'Virtualised options',
  args: {
    ariaLabel: 'City',
    options: CITY_OPTIONS,
    virtualize: true,
    optionHeight: 32,
    overscan: 6,
    outerClass: 'listbox-virtual',
  },
  render: (args) => html`
    <style>
      .listbox-virtual {
        width: min(260px, 100%);
        max-height: 320px;
        overflow-y: auto;
        margin: 0;
        padding: 0;
        list-style: none;
        border: 1px solid var(--demo-line-strong);
        border-radius: 8px;
        font-size: 14px;
      }
      .listbox-virtual [data-part='option'],
      .listbox-virtual [data-part='group'] {
        box-sizing: border-box;
        height: 32px;
        padding: 0 12px;
        line-height: 32px;
      }
    </style>
    ${renderListbox(args)}
  `,
  play: inTestRunner(virtualizedPlay),
};

export const TailwindVirtualizedOptions: Story = {
  name: 'Tailwind — Virtualised options',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'City',
    options: CITY_OPTIONS,
    virtualize: true,
    optionHeight: 32,
    overscan: 6,
    outerClass:
      'group w-64 max-w-full max-h-80 overflow-y-auto rounded-lg border border-line-strong bg-surface p-1 text-sm shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=disabled]:opacity-50 data-[state=readonly]:bg-subtle [&_[data-part=group]]:box-border [&_[data-part=group]]:h-8 [&_[data-part=group]]:px-3 [&_[data-part=group]]:leading-8 [&_[data-part=group]]:text-xs [&_[data-part=group]]:font-medium [&_[data-part=group]]:uppercase [&_[data-part=group]]:text-fg-subtle',
    // The row height is fixed so the estimate is exact and the scrollbar never jumps.
    optionClass:
      'box-border h-8 rounded-md px-3 leading-8 text-fg cursor-default [&:hover:not([aria-selected=true],[aria-disabled=true])]:bg-muted aria-selected:bg-accent-soft aria-selected:font-semibold aria-selected:text-accent-fg group-focus:data-[state~=active]:outline-2 group-focus:data-[state~=active]:-outline-offset-2 group-focus:data-[state~=active]:outline-ring group-data-[state=disabled]:cursor-not-allowed',
  },
  render: renderListbox,
  play: inTestRunner(virtualizedPlay),
};

export const CSSVirtualizedOptions: Story = {
  name: 'CSS — Virtualised options',
  parameters: { tailwind: false },
  args: {
    ariaLabel: 'City',
    options: CITY_OPTIONS,
    virtualize: true,
    optionHeight: 32,
    overscan: 6,
  },
  render: (args) => html`
    <style>
      .css-listbox-virtual-demo [role='listbox'] {
        box-sizing: border-box;
        width: 256px;
        max-inline-size: 100%;
        max-height: 320px;
        overflow-y: auto;
        margin: 0;
        padding: 4px;
        list-style: none;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        font-size: 14px;
      }
      .css-listbox-virtual-demo [role='listbox'][data-state='disabled'] {
        opacity: 0.5;
      }
      .css-listbox-virtual-demo [role='listbox'][data-state='disabled'] [role='option'] {
        cursor: not-allowed;
      }
      .css-listbox-virtual-demo [role='listbox'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .css-listbox-virtual-demo [role='listbox']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* A fixed row height keeps the estimate exact, so the scrollbar never jumps. */
      .css-listbox-virtual-demo [data-part='option'],
      .css-listbox-virtual-demo [data-part='group'] {
        box-sizing: border-box;
        height: 32px;
        padding: 0 12px;
        line-height: 32px;
        color: var(--demo-fg);
      }
      .css-listbox-virtual-demo [data-part='option'] {
        border-radius: var(--demo-radius);
        cursor: default;
      }
      .css-listbox-virtual-demo [data-part='group'] {
        font-size: 12px;
        font-weight: 500;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
      .css-listbox-virtual-demo
        [data-part='option']:hover:not([aria-selected='true'], [aria-disabled='true']) {
        background: var(--demo-muted);
      }
      .css-listbox-virtual-demo [data-part='option'][aria-selected='true'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 600;
      }
      .css-listbox-virtual-demo [role='listbox']:focus [data-part='option'][data-state~='active'] {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
    </style>
    <div class="css-listbox-virtual-demo">${renderListbox(args)}</div>
  `,
  play: inTestRunner(virtualizedPlay),
};

// ── Horizontal and grid layouts ───────────────────────────────────────────

const SIZE_OPTIONS = html`
  ${['XS', 'S', 'M', 'L', 'XL'].map(
    (size) =>
      html`<empty-tortilla-listbox-option
        value=${size.toLowerCase()}
        label=${size}
      ></empty-tortilla-listbox-option>`,
  )}
  <empty-tortilla-listbox-option value="xxl" label="XXL" disabled></empty-tortilla-listbox-option>
`;

const COLOUR_OPTIONS = html`
  ${['Red', 'Orange', 'Amber', 'Green', 'Teal', 'Blue', 'Indigo', 'Pink', 'Slate'].map(
    (colour) =>
      html`<empty-tortilla-listbox-option
        value=${colour.toLowerCase()}
        label=${colour}
        ?disabled=${colour === 'Teal'}
      ></empty-tortilla-listbox-option>`,
  )}
`;

const playHorizontal = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const list = canvasElement.querySelector<HTMLElement>('[role="listbox"]')!;
  expect(list).toHaveAttribute('aria-orientation', 'horizontal');
  list.focus();
  // Home → XS, then two steps along the row → M.
  await userEvent.keyboard('{Home}{ArrowRight}{ArrowRight}');
  await waitFor(() =>
    expect(canvasElement.querySelectorAll('[role="option"]')[2]).toHaveAttribute(
      'aria-selected',
      'true',
    ),
  );
};

const playGrid = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const list = canvasElement.querySelector<HTMLElement>('[role="listbox"]')!;
  expect(list).toHaveAttribute('data-layout', 'grid');
  list.focus();
  // Home → Red, then one row of three down → Green.
  await userEvent.keyboard('{Home}{ArrowDown}');
  await waitFor(() =>
    expect(canvasElement.querySelectorAll('[role="option"]')[3]).toHaveAttribute(
      'aria-selected',
      'true',
    ),
  );
};

export const TailwindHorizontal: Story = {
  name: 'Tailwind — Horizontal (size picker)',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Size',
    orientation: 'horizontal',
    value: 'm',
    outerClass:
      'group m-0 flex flex-wrap list-none gap-2 p-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring data-[state=disabled]:opacity-50',
    optionClass:
      'min-w-11 cursor-pointer rounded-md border border-line-strong bg-surface px-3 py-2 text-center text-sm font-medium text-fg [&:hover:not([aria-selected=true],[aria-disabled=true])]:bg-muted aria-selected:border-accent aria-selected:bg-accent aria-selected:text-on-accent group-focus:data-[state~=active]:outline-2 group-focus:data-[state~=active]:outline-offset-2 group-focus:data-[state~=active]:outline-ring aria-disabled:cursor-not-allowed group-data-[state=disabled]:cursor-not-allowed aria-disabled:text-fg-disabled aria-disabled:line-through',
  },
  render: (args) => renderListboxWith(args, SIZE_OPTIONS),
  play: inTestRunner(playHorizontal),
};

export const CSSHorizontal: Story = {
  name: 'CSS — Horizontal (size picker)',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Size', orientation: 'horizontal', value: 'm' },
  render: (args) => html`
    <style>
      .css-listbox-h [role='listbox'] {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin: 0;
        padding: 0;
        list-style: none;
        border-radius: var(--demo-radius-lg);
      }
      .css-listbox-h [role='listbox'][data-state='disabled'] {
        opacity: 0.5;
      }
      .css-listbox-h [role='listbox'][data-state='disabled'] [role='option'] {
        cursor: not-allowed;
      }
      .css-listbox-h [role='listbox']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 4px;
      }
      .css-listbox-h [role='option'] {
        box-sizing: border-box;
        min-width: 44px;
        padding: 8px 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        text-align: center;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .css-listbox-h [role='option']:hover:not([aria-selected='true'], [aria-disabled='true']) {
        background: var(--demo-muted);
      }
      /* Colour only: a heavier weight would widen the chip and shift the row. */
      .css-listbox-h [role='option'][aria-selected='true'] {
        background: var(--demo-accent);
        border-color: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .css-listbox-h [role='listbox']:focus [role='option'][data-state~='active'] {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-listbox-h [role='option'][aria-disabled='true'] {
        color: var(--demo-fg-disabled);
        text-decoration: line-through;
        cursor: not-allowed;
      }
    </style>
    <div class="css-listbox-h">${renderListboxWith(args, SIZE_OPTIONS)}</div>
  `,
  play: inTestRunner(playHorizontal),
};

export const TailwindGrid: Story = {
  name: 'Tailwind — Grid (colour picker)',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Label colour',
    layout: 'grid',
    // No `columns`: the listbox counts the options on the first row of the CSS grid.
    outerClass:
      'group m-0 grid w-full max-w-72 list-none grid-cols-3 gap-2 p-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring data-[state=disabled]:opacity-50',
    optionClass:
      'cursor-pointer rounded-lg border border-line-strong bg-surface px-3 py-3 text-center text-sm text-fg [&:hover:not([aria-selected=true],[aria-disabled=true])]:bg-muted aria-selected:border-accent aria-selected:bg-accent-soft aria-selected:font-semibold aria-selected:text-accent-fg group-focus:data-[state~=active]:outline-2 group-focus:data-[state~=active]:outline-offset-2 group-focus:data-[state~=active]:outline-ring aria-disabled:cursor-not-allowed group-data-[state=disabled]:cursor-not-allowed aria-disabled:text-fg-disabled',
  },
  render: (args) => renderListboxWith(args, COLOUR_OPTIONS),
  play: inTestRunner(playGrid),
};

export const CSSGrid: Story = {
  name: 'CSS — Grid (colour picker)',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Label colour', layout: 'grid', columns: 3 },
  render: (args) => html`
    <style>
      .css-listbox-grid [role='listbox'] {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;
        width: min(288px, 100%);
        margin: 0;
        padding: 0;
        list-style: none;
        border-radius: var(--demo-radius-lg);
      }
      .css-listbox-grid [role='listbox'][data-state='disabled'] {
        opacity: 0.5;
      }
      .css-listbox-grid [role='listbox'][data-state='disabled'] [role='option'] {
        cursor: not-allowed;
      }
      .css-listbox-grid [role='listbox']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 4px;
      }
      .css-listbox-grid [role='option'] {
        padding: 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        text-align: center;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .css-listbox-grid [role='option']:hover:not([aria-selected='true'], [aria-disabled='true']) {
        background: var(--demo-muted);
      }
      .css-listbox-grid [role='option'][aria-selected='true'] {
        background: var(--demo-accent-soft);
        border-color: var(--demo-accent);
        color: var(--demo-accent-fg);
        font-weight: 600;
      }
      .css-listbox-grid [role='listbox']:focus [role='option'][data-state~='active'] {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-listbox-grid [role='option'][aria-disabled='true'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
    </style>
    <div class="css-listbox-grid">${renderListboxWith(args, COLOUR_OPTIONS)}</div>
  `,
  play: inTestRunner(playGrid),
};

// ── Grouped options ────────────────────────────────────────────────────────
// `{ heading, wrap: true }` rows wrap the options after them in a `<ul role="group">` named by
// the heading (the APG grouped listbox): a nested list, so it gets its own pair.

const TIME_ZONES = (headingClass?: string) => [
  { heading: 'Europe', wrap: true, class: headingClass },
  { value: 'europe/london', label: 'London' },
  { value: 'europe/paris', label: 'Paris' },
  { value: 'europe/berlin', label: 'Berlin' },
  { heading: 'Americas', wrap: true, class: headingClass },
  { value: 'america/new_york', label: 'New York' },
  { value: 'america/chicago', label: 'Chicago' },
  { value: 'america/los_angeles', label: 'Los Angeles' },
  { heading: 'Asia', wrap: true, class: headingClass },
  { value: 'asia/tokyo', label: 'Tokyo' },
  { value: 'asia/singapore', label: 'Singapore', disabled: true },
];

const playGrouped = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const europe = canvas.getByRole('group', { name: 'Europe' });
  expect(within(europe).getAllByRole('option')).toHaveLength(3);
  expect(canvas.getByRole('option', { name: 'Paris' })).toHaveAttribute('aria-selected', 'true');
};

export const TailwindGrouped: Story = {
  name: 'Tailwind — Grouped options',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Time zone',
    value: 'europe/paris',
    // Each heading row carries its own class (the `class` key of a `{ heading }` entry); it
    // holds the group label and the nested `<ul role="group">` of that group's options.
    options: TIME_ZONES(
      'block [&:not(:first-child)]:mt-1 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-line [&:not(:first-child)]:pt-1 [&>[data-part=group-label]]:block [&>[data-part=group-label]]:px-3 [&>[data-part=group-label]]:pb-1 [&>[data-part=group-label]]:pt-2 [&>[data-part=group-label]]:text-xs [&>[data-part=group-label]]:font-medium [&>[data-part=group-label]]:text-fg-subtle [&>[data-part=group-options]]:m-0 [&>[data-part=group-options]]:list-none [&>[data-part=group-options]]:p-0',
    ),
    outerClass:
      'group m-0 w-56 max-w-full list-none rounded-lg border border-line-strong bg-surface p-1 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=disabled]:opacity-50 data-[state=readonly]:bg-subtle',
    optionClass:
      'rounded-md px-3 py-2 text-sm text-fg cursor-default [&:hover:not([aria-selected=true],[aria-disabled=true])]:bg-muted aria-selected:bg-accent-soft aria-selected:font-semibold aria-selected:text-accent-fg group-focus:data-[state~=active]:outline-2 group-focus:data-[state~=active]:-outline-offset-2 group-focus:data-[state~=active]:outline-ring aria-disabled:cursor-not-allowed group-data-[state=disabled]:cursor-not-allowed aria-disabled:text-fg-disabled',
  },
  render: renderListbox,
  play: inTestRunner(playGrouped),
};

export const CSSGrouped: Story = {
  name: 'CSS — Grouped options',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Time zone', value: 'europe/paris', options: TIME_ZONES() },
  render: (args) => html`
    <style>
      .css-listbox-grouped [role='listbox'] {
        box-sizing: border-box;
        width: 224px;
        max-inline-size: 100%;
        margin: 0;
        padding: 4px;
        list-style: none;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        font-size: 14px;
        line-height: 20px;
      }
      .css-listbox-grouped [role='listbox'][data-state='disabled'] {
        opacity: 0.5;
      }
      .css-listbox-grouped [role='listbox'][data-state='disabled'] [role='option'] {
        cursor: not-allowed;
      }
      .css-listbox-grouped [role='listbox'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .css-listbox-grouped [role='listbox']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-listbox-grouped [data-part='group']:not(:first-child) {
        margin-top: 4px;
        padding-top: 4px;
        border-top: 1px solid var(--demo-line);
      }
      .css-listbox-grouped [data-part='group-label'] {
        display: block;
        padding: 8px 12px 4px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        color: var(--demo-fg-subtle);
      }
      .css-listbox-grouped [data-part='group-options'] {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .css-listbox-grouped [role='option'] {
        padding: 8px 12px;
        border-radius: var(--demo-radius);
        color: var(--demo-fg);
        cursor: default;
      }
      .css-listbox-grouped
        [role='option']:hover:not([aria-selected='true'], [aria-disabled='true']) {
        background: var(--demo-muted);
      }
      .css-listbox-grouped [role='option'][aria-selected='true'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 600;
      }
      .css-listbox-grouped [role='listbox']:focus [role='option'][data-state~='active'] {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-listbox-grouped [role='option'][aria-disabled='true'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
    </style>
    <div class="css-listbox-grouped">${renderListbox(args)}</div>
  `,
  play: inTestRunner(playGrouped),
};
