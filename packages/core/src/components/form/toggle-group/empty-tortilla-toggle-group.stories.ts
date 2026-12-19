import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/ToggleGroup',
  component: 'empty-tortilla-toggle-group',
  tags: ['autodocs'],
  args: {
    disabled: false,
    deselectable: false,
    focusableWhenDisabled: false,
    ariaLabel: 'Text alignment',
    readonly: false,
    name: 'alignment',
    required: false,
    requiredMessage: 'Select an option',
    onEmptyTortillaToggleGroupChange: fn(),
  },
  argTypes: {
    type: { control: 'select', options: ['single', 'multiple'] },
    deselectable: { control: 'boolean' },
    value: { control: 'text' },
    defaultValue: { control: 'text' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    name: { control: 'text' },
    required: { control: 'boolean' },
    requiredMessage: { control: 'text' },
    disabled: { control: 'boolean' },
    focusableWhenDisabled: { control: 'boolean' },
    disabledReason: { control: 'text' },
    readonly: { control: 'boolean' },
    orientation: { control: 'select', options: ['horizontal', 'vertical'] },
    outerClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * Bare by design: three plain buttons in a group; nothing shows which is selected until a
 * stylesheet reads `aria-checked`.
 */
export const Default: Story = {
  name: 'Single — Default',
  args: { ariaLabel: 'Text alignment' },
  render: (args) => html`
    <empty-tortilla-toggle-group
      .type=${args.type}
      .deselectable=${Boolean(args.deselectable)}
      .value=${args.value}
      .defaultValue=${args.defaultValue}
      .ariaLabel=${args.ariaLabel ?? 'Text alignment'}
      .ariaLabelledby=${args.ariaLabelledby}
      .name=${args.name}
      ?required=${Boolean(args.required)}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      ?disabled=${Boolean(args.disabled)}
      .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
      .disabledReason=${args.disabledReason}
      ?readonly=${Boolean(args.readonly)}
      .orientation=${args.orientation}
      .outerClass=${args.outerClass}
      @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
    >
      <empty-tortilla-toggle-group-item
        value="left"
        label="Left"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="center"
        label="Center"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="right"
        label="Right"
      ></empty-tortilla-toggle-group-item>
    </empty-tortilla-toggle-group>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const buttons = canvasElement.querySelectorAll<HTMLButtonElement>(
      'button[data-empty-tortilla-component-name="toggle"]',
    );
    await userEvent.click(buttons[1]); // Center
    expect(args.onEmptyTortillaToggleGroupChange).toHaveBeenCalledOnce();
  }),
};

/** "Center" starts selected through `defaultValue`. */
export const WithDefaultValue: Story = {
  name: 'Single — Pre-selected',
  parameters: { stateMarks: true },
  args: { ariaLabel: 'Text alignment', defaultValue: 'center' },
  render: (args) => html`
    <empty-tortilla-toggle-group
      .type=${args.type}
      .deselectable=${Boolean(args.deselectable)}
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'center'}
      .ariaLabel=${args.ariaLabel ?? 'Text alignment'}
      .ariaLabelledby=${args.ariaLabelledby}
      .name=${args.name}
      ?required=${Boolean(args.required)}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      ?disabled=${Boolean(args.disabled)}
      .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
      .disabledReason=${args.disabledReason}
      ?readonly=${Boolean(args.readonly)}
      .orientation=${args.orientation}
      .outerClass=${args.outerClass}
      @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
    >
      <empty-tortilla-toggle-group-item
        value="left"
        label="Left"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="center"
        label="Center"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="right"
        label="Right"
      ></empty-tortilla-toggle-group-item>
    </empty-tortilla-toggle-group>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const buttons = canvasElement.querySelectorAll<HTMLButtonElement>(
      'button[data-empty-tortilla-component-name="toggle"]',
    );
    expect(buttons[1].getAttribute('aria-checked')).toBe('true');
    expect(buttons[1].getAttribute('data-state')).toBe('on');
  }),
};

export const Disabled: Story = {
  name: 'Single — Disabled',
  args: { ariaLabel: 'Text alignment', disabled: true, defaultValue: 'left' },
  render: (args) => html`
    <empty-tortilla-toggle-group
      .type=${args.type}
      .deselectable=${Boolean(args.deselectable)}
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'left'}
      .ariaLabel=${args.ariaLabel ?? 'Text alignment'}
      .ariaLabelledby=${args.ariaLabelledby}
      .name=${args.name}
      ?required=${Boolean(args.required)}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      ?disabled=${args.disabled ?? true}
      .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
      .disabledReason=${args.disabledReason}
      ?readonly=${Boolean(args.readonly)}
      .orientation=${args.orientation}
      .outerClass=${args.outerClass}
      @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
    >
      <empty-tortilla-toggle-group-item
        value="left"
        label="Left"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="center"
        label="Center"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="right"
        label="Right"
      ></empty-tortilla-toggle-group-item>
    </empty-tortilla-toggle-group>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getAllByRole('radio').forEach((btn) => {
      expect(btn).toBeDisabled();
    });
  }),
};

/** Read-only, not disabled: the buttons stay focusable, but "Left" stays selected. */
export const Readonly: Story = {
  name: 'Read-only',
  parameters: { stateMarks: true },
  args: { ariaLabel: 'Text alignment', readonly: true, defaultValue: 'left' },
  render: (args) => html`
    <empty-tortilla-toggle-group
      .type=${args.type}
      .deselectable=${Boolean(args.deselectable)}
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'left'}
      .ariaLabel=${args.ariaLabel ?? 'Text alignment'}
      .ariaLabelledby=${args.ariaLabelledby}
      .name=${args.name}
      ?required=${Boolean(args.required)}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      ?disabled=${Boolean(args.disabled)}
      .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
      .disabledReason=${args.disabledReason}
      ?readonly=${args.readonly ?? true}
      .orientation=${args.orientation}
      .outerClass=${args.outerClass}
      @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
    >
      <empty-tortilla-toggle-group-item
        value="left"
        label="Left"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="center"
        label="Center"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="right"
        label="Right"
      ></empty-tortilla-toggle-group-item>
    </empty-tortilla-toggle-group>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-toggle-group')!;
    // Read-only is not disabled: the value is locked, the control is not switched off.
    expect(host).toHaveAttribute('readonly');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
  }),
};

/** Multiple mode: each button toggles on its own, so any number can be pressed at once. */
export const Multiple: Story = {
  name: 'Multiple — Formatting',
  parameters: { stateMarks: true },
  args: { type: 'multiple', ariaLabel: 'Text formatting' },
  render: (args) => html`
    <empty-tortilla-toggle-group
      .type=${args.type ?? 'multiple'}
      .deselectable=${Boolean(args.deselectable)}
      .value=${args.value}
      .defaultValue=${args.defaultValue}
      .ariaLabel=${args.ariaLabel ?? 'Text formatting'}
      .ariaLabelledby=${args.ariaLabelledby}
      .name=${args.name}
      ?required=${Boolean(args.required)}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      ?disabled=${Boolean(args.disabled)}
      .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
      .disabledReason=${args.disabledReason}
      ?readonly=${Boolean(args.readonly)}
      .orientation=${args.orientation}
      .outerClass=${args.outerClass}
      @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
    >
      <empty-tortilla-toggle-group-item
        value="bold"
        label="Bold"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="italic"
        label="Italic"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="underline"
        label="Underline"
      ></empty-tortilla-toggle-group-item>
    </empty-tortilla-toggle-group>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const buttons = canvasElement.querySelectorAll<HTMLButtonElement>(
      'button[data-empty-tortilla-component-name="toggle"]',
    );
    await userEvent.click(buttons[0]); // Bold
    await userEvent.click(buttons[1]); // Italic
    expect(args.onEmptyTortillaToggleGroupChange).toHaveBeenCalledTimes(2);
    await waitFor(() => {
      expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
      expect(buttons[1].getAttribute('aria-pressed')).toBe('true');
    });
  }),
};

/**
 * Single mode with `deselectable`: one filter at most, and pressing the pressed one again
 * clears it. The items are toggle buttons here, not radios (a radio cannot be unchecked), so
 * the arrow keys only move focus and Space or Enter toggles.
 */
export const Deselectable: Story = {
  name: 'Single — Deselectable',
  parameters: { stateMarks: true },
  args: {
    deselectable: true,
    defaultValue: 'open',
    ariaLabel: 'Filter by status',
    name: 'status',
  },
  render: (args) => html`
    <empty-tortilla-toggle-group
      .type=${args.type}
      .deselectable=${Boolean(args.deselectable)}
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'open'}
      .ariaLabel=${args.ariaLabel ?? 'Filter by status'}
      .ariaLabelledby=${args.ariaLabelledby}
      .name=${args.name}
      ?required=${Boolean(args.required)}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      ?disabled=${Boolean(args.disabled)}
      .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
      .disabledReason=${args.disabledReason}
      ?readonly=${Boolean(args.readonly)}
      .orientation=${args.orientation}
      .outerClass=${args.outerClass}
      @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
    >
      <empty-tortilla-toggle-group-item
        value="open"
        label="Open"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="closed"
        label="Closed"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="draft"
        label="Draft"
      ></empty-tortilla-toggle-group-item>
    </empty-tortilla-toggle-group>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const open = await canvas.findByRole('button', { name: 'Open' });
    const closed = canvas.getByRole('button', { name: 'Closed' });
    await waitFor(() => expect(open).toHaveAttribute('aria-pressed', 'true'));
    // Another filter takes the selection; the same one again clears it.
    await userEvent.click(closed);
    await waitFor(() => expect(closed).toHaveAttribute('aria-pressed', 'true'));
    expect(open).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(closed);
    await waitFor(() => expect(closed).toHaveAttribute('aria-pressed', 'false'));
    expect(args.onEmptyTortillaToggleGroupChange).toHaveBeenCalledTimes(2);
  }),
};

// A surface pill on a muted track: a 36px track (2px padding, radius 6) holding 32px items
// (radius 4, so the corners stay concentric). The pressed pill also takes the control edge
// (line-strong, 3:1 on the track), so the state is a shape and not a fill tint alone. The
// item is a block-level flex box, so the toggle host around it is exactly its height. The
// focus ring is inset: the items sit 2px apart, so a ring outside one would cover the next.
const BTN_CLASS =
  'flex h-8 cursor-pointer items-center justify-center gap-2 rounded-sm border border-transparent px-3 text-sm font-medium motion-safe:transition-colors data-[state=on]:bg-surface data-[state=on]:border-line-strong data-[state=on]:shadow-sm data-[state=on]:text-fg data-[state=off]:text-fg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:opacity-50 disabled:cursor-not-allowed';
const ROOT_CLASS = 'inline-flex flex-wrap gap-0.5 p-0.5 bg-muted rounded-md';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { ariaLabel: 'Text alignment', defaultValue: 'center', outerClass: ROOT_CLASS },
  render: (args) => html`
    <empty-tortilla-toggle-group
      .type=${args.type}
      .deselectable=${Boolean(args.deselectable)}
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'center'}
      .ariaLabel=${args.ariaLabel ?? 'Text alignment'}
      .ariaLabelledby=${args.ariaLabelledby}
      .name=${args.name}
      ?required=${Boolean(args.required)}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      ?disabled=${Boolean(args.disabled)}
      .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
      .disabledReason=${args.disabledReason}
      ?readonly=${Boolean(args.readonly)}
      .orientation=${args.orientation}
      .outerClass=${args.outerClass ?? ROOT_CLASS}
      @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
    >
      <empty-tortilla-toggle-group-item
        value="left"
        label="Left"
        button-class="${BTN_CLASS}"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="center"
        label="Center"
        button-class="${BTN_CLASS}"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="right"
        label="Right"
        button-class="${BTN_CLASS}"
      ></empty-tortilla-toggle-group-item>
    </empty-tortilla-toggle-group>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const buttons = canvasElement.querySelectorAll<HTMLButtonElement>(
      'button[data-empty-tortilla-component-name="toggle"]',
    );
    expect(buttons[1].getAttribute('data-state')).toBe('on'); // center pre-selected
  }),
};

// ── Segmented control ────────────────────────────────────────────────────────
// "Segmented control" is a purely visual/naming variant of this same component
// (type="single", styled as a full-width, evenly-split pill row with one segment
// always active) — not a separate component. See the class doc comment.

// A segmented control always has exactly one pressed segment, which is what the group's single
// mode is: a radio group, where pressing the selected segment again does nothing.

// The composed toggle's host is a plain inline box, so the button's `w-full` resolves against
// its column: a segment fills it.
const SEGMENT_ROOT_CLASS = 'grid grid-cols-3 gap-0.5 p-0.5 bg-muted rounded-md w-full max-w-80';
const SEGMENT_BTN_CLASS = `w-full ${BTN_CLASS}`;

/**
 * A segmented control is this group in single mode, styled as an evenly split row. One segment
 * is always selected: pressing the selected one again keeps it.
 */
export const SegmentedControl: Story = {
  name: 'Tailwind — Segmented control',
  parameters: { tailwind: true },
  args: { ariaLabel: 'View', defaultValue: 'day', outerClass: SEGMENT_ROOT_CLASS },
  render: (args) => html`
    <empty-tortilla-toggle-group
      .type=${args.type ?? 'single'}
      .deselectable=${Boolean(args.deselectable)}
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'day'}
      .ariaLabel=${args.ariaLabel ?? 'View'}
      .ariaLabelledby=${args.ariaLabelledby}
      .name=${args.name}
      ?required=${Boolean(args.required)}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      ?disabled=${Boolean(args.disabled)}
      .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
      .disabledReason=${args.disabledReason}
      ?readonly=${Boolean(args.readonly)}
      .orientation=${args.orientation}
      .outerClass=${args.outerClass ?? SEGMENT_ROOT_CLASS}
      @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
    >
      <empty-tortilla-toggle-group-item
        value="day"
        label="Day"
        button-class="${SEGMENT_BTN_CLASS}"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="week"
        label="Week"
        button-class="${SEGMENT_BTN_CLASS}"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="month"
        label="Month"
        button-class="${SEGMENT_BTN_CLASS}"
      ></empty-tortilla-toggle-group-item>
    </empty-tortilla-toggle-group>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const buttons = canvasElement.querySelectorAll<HTMLButtonElement>(
      'button[data-empty-tortilla-component-name="toggle"]',
    );
    expect(buttons[0].getAttribute('data-state')).toBe('on'); // day pre-selected
    await userEvent.click(buttons[2]); // switch to month
    await waitFor(() => {
      expect(buttons[2].getAttribute('data-state')).toBe('on');
      expect(buttons[0].getAttribute('data-state')).toBe('off');
    });
    // Pressing the pressed segment again keeps it.
    await userEvent.click(buttons[2]);
    await new Promise((r) => setTimeout(r, 50));
    expect(buttons[2].getAttribute('data-state')).toBe('on');
  }),
};

export const TailwindStyledMultiple: Story = {
  name: 'Tailwind — Multiple Styled',
  parameters: { tailwind: true },
  args: {
    type: 'multiple',
    ariaLabel: 'Text formatting',
    defaultValue: 'bold',
    outerClass: ROOT_CLASS,
  },
  render: (args) => html`
    <empty-tortilla-toggle-group
      .type=${args.type ?? 'multiple'}
      .deselectable=${Boolean(args.deselectable)}
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'bold'}
      .ariaLabel=${args.ariaLabel ?? 'Text formatting'}
      .ariaLabelledby=${args.ariaLabelledby}
      .name=${args.name}
      ?required=${Boolean(args.required)}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      ?disabled=${Boolean(args.disabled)}
      .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
      .disabledReason=${args.disabledReason}
      ?readonly=${Boolean(args.readonly)}
      .orientation=${args.orientation}
      .outerClass=${args.outerClass ?? ROOT_CLASS}
      @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
    >
      <empty-tortilla-toggle-group-item
        value="bold"
        label="Bold"
        button-class="${BTN_CLASS}"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="italic"
        label="Italic"
        button-class="${BTN_CLASS}"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="underline"
        label="Underline"
        button-class="${BTN_CLASS}"
      ></empty-tortilla-toggle-group-item>
    </empty-tortilla-toggle-group>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const buttons = canvasElement.querySelectorAll<HTMLButtonElement>(
      'button[data-empty-tortilla-component-name="toggle"]',
    );
    expect(buttons[0].getAttribute('data-state')).toBe('on'); // bold pre-selected
    await userEvent.click(buttons[1]); // also select italic
    expect(args.onEmptyTortillaToggleGroupChange).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
      expect(buttons[1].getAttribute('aria-pressed')).toBe('true');
    });
  }),
};

/**
 * Shared by the three CSS stories below — the plain-CSS twin of `ROOT_CLASS` +
 * `BTN_CLASS`. Selection is read off the item's own `data-state="on"`, so the
 * stylesheet never has to know which value is current.
 */
const TG_CSS = html`
  <style>
    .tg-root {
      display: inline-flex;
      flex-wrap: wrap;
      gap: 2px;
      padding: 2px;
      background: var(--demo-muted);
      border-radius: var(--demo-radius);
    }
    /* A block-level flex box, so the toggle host around it is exactly its height. */
    .tg-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      box-sizing: border-box;
      block-size: 32px;
      margin: 0;
      padding: 0 12px;
      border: 1px solid transparent;
      border-radius: var(--demo-radius-sm);
      font: inherit;
      font-size: 14px;
      line-height: 20px;
      font-weight: 500;
      cursor: pointer;
      background: transparent;
      color: var(--demo-fg-muted);
    }
    @media (prefers-reduced-motion: no-preference) {
      .tg-btn {
        transition:
          color 0.15s,
          background-color 0.15s,
          border-color 0.15s,
          box-shadow 0.15s;
      }
    }
    /* Inset: the items sit 2px apart, so a ring outside one would cover the next. */
    .tg-btn:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: -2px;
    }
    /* The pressed pill also takes the control edge, so the state is not a fill tint alone. */
    .tg-btn[data-state='on'] {
      background: var(--demo-surface);
      border-color: var(--demo-line-strong);
      box-shadow: var(--demo-shadow-sm);
      color: var(--demo-fg);
    }
    .tg-btn:hover:not([disabled]) {
      color: var(--demo-fg);
    }
    .tg-btn[disabled] {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .tg-segment-root {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      inline-size: min(20rem, 100%);
      box-sizing: border-box;
    }
    /* The composed toggle's host is a plain inline box, so this width resolves against the
       column: a segment fills it. */
    .tg-segment-root .tg-btn {
      inline-size: 100%;
    }
    .tg-stack {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .tg-stack > div {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .tg-stack .tg-caption {
      display: block;
      font-size: 12px;
      line-height: 16px;
      font-weight: 600;
      letter-spacing: 0.025em;
      text-transform: uppercase;
      color: var(--demo-fg-subtle);
    }
  </style>
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: { outerClass: 'tg-root', ariaLabel: 'Text alignment', defaultValue: 'center' },
  render: (args) => html`
    ${TG_CSS}
    <empty-tortilla-toggle-group
      .type=${args.type}
      .deselectable=${Boolean(args.deselectable)}
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'center'}
      .ariaLabel=${args.ariaLabel ?? 'Text alignment'}
      .ariaLabelledby=${args.ariaLabelledby}
      .name=${args.name}
      ?required=${Boolean(args.required)}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      ?disabled=${Boolean(args.disabled)}
      .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
      .disabledReason=${args.disabledReason}
      ?readonly=${Boolean(args.readonly)}
      .orientation=${args.orientation}
      .outerClass=${args.outerClass ?? 'tg-root'}
      @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
    >
      <empty-tortilla-toggle-group-item
        value="left"
        label="Left"
        button-class="tg-btn"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="center"
        label="Center"
        button-class="tg-btn"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="right"
        label="Right"
        button-class="tg-btn"
      ></empty-tortilla-toggle-group-item>
    </empty-tortilla-toggle-group>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const buttons = canvasElement.querySelectorAll<HTMLButtonElement>(
      'button[data-empty-tortilla-component-name="toggle"]',
    );
    expect(buttons[1].getAttribute('data-state')).toBe('on'); // center pre-selected
  }),
};

// ── Focusable when disabled ─────────────────────────────────────────────────

const FOCUSABLE_DISABLED_ARGS = {
  ariaLabel: 'Text alignment',
  defaultValue: 'left',
  focusableWhenDisabled: true,
  disabledReason: 'Justified text needs a fixed column width.',
};

const renderFocusableDisabled = (args: Record<string, any>, btnClass: string) => html`
  <empty-tortilla-toggle-group
    .type=${args.type}
    .deselectable=${Boolean(args.deselectable)}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    .ariaLabel=${args.ariaLabel}
    .ariaLabelledby=${args.ariaLabelledby}
    .name=${args.name}
    ?required=${Boolean(args.required)}
    .requiredMessage=${args.requiredMessage ?? 'Select an option'}
    ?disabled=${Boolean(args.disabled)}
    .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
    .disabledReason=${args.disabledReason}
    ?readonly=${Boolean(args.readonly)}
    .orientation=${args.orientation}
    .outerClass=${args.outerClass}
    @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
  >
    <empty-tortilla-toggle-group-item
      value="left"
      label="Left"
      button-class=${btnClass}
    ></empty-tortilla-toggle-group-item>
    <empty-tortilla-toggle-group-item
      value="center"
      label="Center"
      button-class=${btnClass}
    ></empty-tortilla-toggle-group-item>
    <empty-tortilla-toggle-group-item
      value="justify"
      label="Justify"
      disabled
      button-class=${btnClass}
    ></empty-tortilla-toggle-group-item>
  </empty-tortilla-toggle-group>
`;

const focusableDisabledPlay = async ({
  args,
  canvasElement,
}: {
  args: any;
  canvasElement: HTMLElement;
}) => {
  const canvas = within(canvasElement);
  const justify = canvas.getByRole('radio', { name: 'Justify' });
  // The control itself, not `toBeDisabled()`: jest-dom also counts the host's `disabled`
  // attribute as disabling everything inside, which the browser does not.
  expect((justify as HTMLInputElement).disabled).toBe(false);
  expect(justify).toHaveAttribute('aria-disabled', 'true');
  expect(justify).toHaveAccessibleDescription('Justified text needs a fixed column width.');
  await userEvent.tab();
  // Single mode selects as the arrows move, so go straight from Left to Justify (the arrows
  // wrap): moving onto a soft-disabled item must not select it.
  await userEvent.keyboard('{ArrowLeft}');
  expect(justify).toHaveFocus();
  await userEvent.keyboard(' ');
  await userEvent.click(justify);
  expect(args.onEmptyTortillaToggleGroupChange).not.toHaveBeenCalled();
  expect(justify).not.toHaveAttribute('aria-checked', 'true');
};

/**
 * "Justify" is disabled but still reachable with the arrow keys: it is announced disabled with
 * the group's `disabledReason` as its description, and selecting it does nothing.
 */
export const TailwindFocusableDisabled: Story = {
  name: 'Tailwind — Focusable when disabled',
  parameters: { tailwind: true },
  args: { ...FOCUSABLE_DISABLED_ARGS, outerClass: ROOT_CLASS },
  render: (args) =>
    renderFocusableDisabled(
      args,
      `${BTN_CLASS} aria-disabled:cursor-not-allowed aria-disabled:opacity-50`,
    ),
  play: inTestRunner(focusableDisabledPlay),
};

/**
 * "Justify" is disabled but still reachable with the arrow keys: it is announced disabled with
 * the group's `disabledReason` as its description, and selecting it does nothing.
 */
export const CSSFocusableDisabled: Story = {
  name: 'CSS — Focusable when disabled',
  parameters: { tailwind: false },
  args: { ...FOCUSABLE_DISABLED_ARGS, outerClass: 'tg-root' },
  render: (args) => html`
    ${TG_CSS}
    <style>
      .tg-btn[aria-disabled='true'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
    </style>
    ${renderFocusableDisabled(args, 'tg-btn')}
  `,
  play: inTestRunner(focusableDisabledPlay),
};

export const TwoGroups: Story = {
  name: 'Tailwind — Two Groups (single + multiple)',
  parameters: { tailwind: true },
  // Gallery story: 2 distinct groups (single-select, multiple-select) — that
  // distinction is the whole point, so it can't collapse to one args-driven
  // instance. The first (single-select) group is still fully bound to args, so
  // Controls has a real effect; the second stays fixed as visual context.
  args: { ariaLabel: 'Text alignment', defaultValue: 'left', outerClass: ROOT_CLASS },
  render: (args) => html`
    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-1.5">
        <span class="text-xs font-semibold text-fg-subtle uppercase tracking-wide"
          >Alignment (single)</span
        >
        <empty-tortilla-toggle-group
          .type=${args.type}
          .deselectable=${Boolean(args.deselectable)}
          .value=${args.value}
          .defaultValue=${args.defaultValue ?? 'left'}
          .ariaLabel=${args.ariaLabel ?? 'Text alignment'}
          .ariaLabelledby=${args.ariaLabelledby}
          .name=${args.name}
          ?required=${Boolean(args.required)}
          .requiredMessage=${args.requiredMessage ?? 'Select an option'}
          ?disabled=${Boolean(args.disabled)}
          .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
          .disabledReason=${args.disabledReason}
          ?readonly=${Boolean(args.readonly)}
          .orientation=${args.orientation}
          .outerClass=${args.outerClass ?? ROOT_CLASS}
          @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
        >
          <empty-tortilla-toggle-group-item
            value="left"
            label="Left"
            button-class="${BTN_CLASS}"
          ></empty-tortilla-toggle-group-item>
          <empty-tortilla-toggle-group-item
            value="center"
            label="Center"
            button-class="${BTN_CLASS}"
          ></empty-tortilla-toggle-group-item>
          <empty-tortilla-toggle-group-item
            value="right"
            label="Right"
            button-class="${BTN_CLASS}"
          ></empty-tortilla-toggle-group-item>
        </empty-tortilla-toggle-group>
      </div>
      <div class="flex flex-col gap-1.5">
        <span class="text-xs font-semibold text-fg-subtle uppercase tracking-wide"
          >Formatting (multiple)</span
        >
        <empty-tortilla-toggle-group
          .type=${args.type ?? 'multiple'}
          .deselectable=${Boolean(args.deselectable)}
          aria-label="Text formatting"
          default-value="bold"
          outer-class="${ROOT_CLASS}"
          @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
          .value=${args.value}
          .readonly=${Boolean(args.readonly)}
          .disabled=${Boolean(args.disabled)}
          .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
          .disabledReason=${args.disabledReason}
          .orientation=${args.orientation ?? 'horizontal'}
          .ariaLabelledby=${args.ariaLabelledby}
          .name=${args.name}
          ?required=${Boolean(args.required)}
          .requiredMessage=${args.requiredMessage ?? 'Select an option'}
        >
          <empty-tortilla-toggle-group-item
            value="bold"
            label="Bold"
            button-class="${BTN_CLASS}"
          ></empty-tortilla-toggle-group-item>
          <empty-tortilla-toggle-group-item
            value="italic"
            label="Italic"
            button-class="${BTN_CLASS}"
          ></empty-tortilla-toggle-group-item>
          <empty-tortilla-toggle-group-item
            value="underline"
            label="Underline"
            button-class="${BTN_CLASS}"
          ></empty-tortilla-toggle-group-item>
        </empty-tortilla-toggle-group>
      </div>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const allButtons = canvasElement.querySelectorAll<HTMLButtonElement>(
      'button[data-empty-tortilla-component-name="toggle"]',
    );
    // First 3 are the single group, last 3 are the multiple group
    const [left, , , bold] = Array.from(allButtons);
    expect(left.getAttribute('data-state')).toBe('on');
    expect(bold.getAttribute('data-state')).toBe('on');
  }),
};

// ── The CSS twins of the three Tailwind variants above ─────────────────────

/** The segmented control on plain CSS. One segment is always selected: pressing it again keeps it. */
export const CSSSegmentedControl: Story = {
  name: 'CSS — Segmented control',
  parameters: { tailwind: false },
  args: { outerClass: 'tg-root tg-segment-root', ariaLabel: 'View', defaultValue: 'day' },
  render: (args) => html`
    ${TG_CSS}
    <empty-tortilla-toggle-group
      .type=${args.type ?? 'single'}
      .deselectable=${Boolean(args.deselectable)}
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'day'}
      .ariaLabel=${args.ariaLabel ?? 'View'}
      .ariaLabelledby=${args.ariaLabelledby}
      .name=${args.name}
      ?required=${Boolean(args.required)}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      ?disabled=${Boolean(args.disabled)}
      .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
      .disabledReason=${args.disabledReason}
      ?readonly=${Boolean(args.readonly)}
      .orientation=${args.orientation}
      .outerClass=${args.outerClass ?? 'tg-root tg-segment-root'}
      @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
    >
      <empty-tortilla-toggle-group-item
        value="day"
        label="Day"
        button-class="tg-btn"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="week"
        label="Week"
        button-class="tg-btn"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="month"
        label="Month"
        button-class="tg-btn"
      ></empty-tortilla-toggle-group-item>
    </empty-tortilla-toggle-group>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const buttons = canvasElement.querySelectorAll<HTMLButtonElement>(
      'button[data-empty-tortilla-component-name="toggle"]',
    );
    expect(buttons[0]!.getAttribute('data-state')).toBe('on'); // day pre-selected
    await userEvent.click(buttons[2]!); // switch to month
    await waitFor(() => {
      expect(buttons[2]!.getAttribute('data-state')).toBe('on');
      expect(buttons[0]!.getAttribute('data-state')).toBe('off');
    });
    // Pressing the pressed segment again keeps it.
    await userEvent.click(buttons[2]!);
    await new Promise((r) => setTimeout(r, 50));
    expect(buttons[2]!.getAttribute('data-state')).toBe('on');
  }),
};

export const CSSStyledMultiple: Story = {
  name: 'CSS — Multiple Styled',
  parameters: { tailwind: false },
  args: {
    outerClass: 'tg-root',
    type: 'multiple',
    ariaLabel: 'Text formatting',
    defaultValue: 'bold',
  },
  render: (args) => html`
    ${TG_CSS}
    <empty-tortilla-toggle-group
      .type=${args.type ?? 'multiple'}
      .deselectable=${Boolean(args.deselectable)}
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'bold'}
      .ariaLabel=${args.ariaLabel ?? 'Text formatting'}
      .ariaLabelledby=${args.ariaLabelledby}
      .name=${args.name}
      ?required=${Boolean(args.required)}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      ?disabled=${Boolean(args.disabled)}
      .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
      .disabledReason=${args.disabledReason}
      ?readonly=${Boolean(args.readonly)}
      .orientation=${args.orientation}
      .outerClass=${args.outerClass ?? 'tg-root'}
      @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
    >
      <empty-tortilla-toggle-group-item
        value="bold"
        label="Bold"
        button-class="tg-btn"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="italic"
        label="Italic"
        button-class="tg-btn"
      ></empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item
        value="underline"
        label="Underline"
        button-class="tg-btn"
      ></empty-tortilla-toggle-group-item>
    </empty-tortilla-toggle-group>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const buttons = canvasElement.querySelectorAll<HTMLButtonElement>(
      'button[data-empty-tortilla-component-name="toggle"]',
    );
    expect(buttons[0]!.getAttribute('data-state')).toBe('on'); // bold pre-selected
    // Multiple: turning on a second one leaves the first alone.
    await userEvent.click(buttons[1]!);
    await waitFor(() => {
      expect(buttons[1]!.getAttribute('data-state')).toBe('on');
      expect(buttons[0]!.getAttribute('data-state')).toBe('on');
    });
  }),
};

export const CSSTwoGroups: Story = {
  name: 'CSS — Two Groups (single + multiple)',
  parameters: { tailwind: false },
  // Gallery story, same shape as its Tailwind twin: the first group is bound to
  // args so Controls has a real effect, the second stays fixed as context.
  args: { outerClass: 'tg-root', ariaLabel: 'Text alignment', defaultValue: 'left' },
  render: (args) => html`
    ${TG_CSS}
    <div class="tg-stack">
      <div>
        <span class="tg-caption">Alignment (single)</span>
        <empty-tortilla-toggle-group
          .type=${args.type}
          .deselectable=${Boolean(args.deselectable)}
          .value=${args.value}
          .defaultValue=${args.defaultValue ?? 'left'}
          .ariaLabel=${args.ariaLabel ?? 'Text alignment'}
          .ariaLabelledby=${args.ariaLabelledby}
          .name=${args.name}
          ?required=${Boolean(args.required)}
          .requiredMessage=${args.requiredMessage ?? 'Select an option'}
          ?disabled=${Boolean(args.disabled)}
          .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
          .disabledReason=${args.disabledReason}
          ?readonly=${Boolean(args.readonly)}
          .orientation=${args.orientation}
          .outerClass=${args.outerClass ?? 'tg-root'}
          @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
        >
          <empty-tortilla-toggle-group-item
            value="left"
            label="Left"
            button-class="tg-btn"
          ></empty-tortilla-toggle-group-item>
          <empty-tortilla-toggle-group-item
            value="center"
            label="Center"
            button-class="tg-btn"
          ></empty-tortilla-toggle-group-item>
          <empty-tortilla-toggle-group-item
            value="right"
            label="Right"
            button-class="tg-btn"
          ></empty-tortilla-toggle-group-item>
        </empty-tortilla-toggle-group>
      </div>
      <div>
        <span class="tg-caption">Formatting (multiple)</span>
        <empty-tortilla-toggle-group
          .type=${args.type ?? 'multiple'}
          .deselectable=${Boolean(args.deselectable)}
          aria-label="Text formatting"
          default-value="bold"
          outer-class="tg-root"
          @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
          .value=${args.value}
          .readonly=${Boolean(args.readonly)}
          .disabled=${Boolean(args.disabled)}
          .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
          .disabledReason=${args.disabledReason}
          .orientation=${args.orientation ?? 'horizontal'}
          .ariaLabelledby=${args.ariaLabelledby}
          .name=${args.name}
          ?required=${Boolean(args.required)}
          .requiredMessage=${args.requiredMessage ?? 'Select an option'}
        >
          <empty-tortilla-toggle-group-item
            value="bold"
            label="Bold"
            button-class="tg-btn"
          ></empty-tortilla-toggle-group-item>
          <empty-tortilla-toggle-group-item
            value="italic"
            label="Italic"
            button-class="tg-btn"
          ></empty-tortilla-toggle-group-item>
          <empty-tortilla-toggle-group-item
            value="underline"
            label="Underline"
            button-class="tg-btn"
          ></empty-tortilla-toggle-group-item>
        </empty-tortilla-toggle-group>
      </div>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const groups = canvasElement.querySelectorAll('empty-tortilla-toggle-group');
    expect(groups).toHaveLength(2);
    // Two independent groups: each keeps its own selection.
    expect(groups[0]!.querySelector('button[data-state="on"]')).toHaveTextContent('Left');
    expect(groups[1]!.querySelector('button[data-state="on"]')).toHaveTextContent('Bold');
  }),
};

// ── Data view ──────────────────────────────────────────────────────────────
// A list/grid switcher is a single-select toggle group whose value drives a layout class on
// the dataset beside it. The group owns the state and the roving focus; the layout is CSS.

const FILES = [
  'Q3 report.pdf',
  'Brand guide.fig',
  'Roadmap.md',
  'Budget.xlsx',
  'Logo.svg',
  'Notes.txt',
];

const dataView = (
  args: Record<string, any>,
  cls: { root: string; btn: string; box: string; item: string },
) => html`
  <div class="dv-demo ${cls.box}">
    <empty-tortilla-toggle-group
      .type=${args.type ?? 'single'}
      .deselectable=${Boolean(args.deselectable)}
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'list'}
      .ariaLabel=${args.ariaLabel ?? 'Layout'}
      .ariaLabelledby=${args.ariaLabelledby}
      .name=${args.name}
      ?required=${Boolean(args.required)}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      ?disabled=${Boolean(args.disabled)}
      .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
      .disabledReason=${args.disabledReason}
      ?readonly=${Boolean(args.readonly)}
      .orientation=${args.orientation}
      .outerClass=${args.outerClass ?? cls.root}
      @emptyTortillaToggleGroupChange=${(e: CustomEvent<string[]>) => {
        args.onEmptyTortillaToggleGroupChange?.(e);
        // The group reports the selected values as an array, one entry in single mode.
        const value = e.detail[0];
        if (!value) return;
        const box = (e.currentTarget as HTMLElement).closest('.dv-demo')!;
        box.querySelector<HTMLElement>('[data-view]')!.dataset.view = value;
      }}
    >
      <empty-tortilla-toggle-group-item value="list" button-class="${cls.btn}">
        <empty-tortilla-icon icon="lucide:list" size="16" aria-hidden="true"></empty-tortilla-icon>
        <span>List</span>
      </empty-tortilla-toggle-group-item>
      <empty-tortilla-toggle-group-item value="grid" button-class="${cls.btn}">
        <empty-tortilla-icon
          icon="lucide:layout-grid"
          size="16"
          aria-hidden="true"
        ></empty-tortilla-icon>
        <span>Grid</span>
      </empty-tortilla-toggle-group-item>
    </empty-tortilla-toggle-group>
    <ul data-view=${args.defaultValue ?? 'list'} class="dv-items">
      ${FILES.map((f) => html`<li class="${cls.item}">${f}</li>`)}
    </ul>
  </div>
`;

const dataViewPlay = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const list = canvasElement.querySelector<HTMLElement>('[data-view]')!;
  expect(list.dataset.view).toBe('list');
  const grid = within(canvasElement).getByRole('radio', { name: 'Grid' });
  await userEvent.click(grid);
  await waitFor(() => expect(list.dataset.view).toBe('grid'));
  await waitFor(() => expect(grid).toHaveAttribute('aria-checked', 'true'));
  expect(args.onEmptyTortillaToggleGroupChange).toHaveBeenCalled();
  // Pressing the chosen layout again keeps it.
  await userEvent.click(grid);
  await new Promise((r) => setTimeout(r, 50));
  expect(grid).toHaveAttribute('aria-checked', 'true');
  expect(list.dataset.view).toBe('grid');
};

/** A list/grid switcher: the group's value sets the layout of the files below it. One layout is always chosen. */
export const TailwindDataView: Story = {
  name: 'Tailwind — Data view',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Layout',
    defaultValue: 'list',
    outerClass: 'inline-flex gap-0.5 rounded-md bg-muted p-0.5',
  },
  render: (args) =>
    dataView(args, {
      root: 'inline-flex gap-0.5 rounded-md bg-muted p-0.5',
      btn: 'flex h-8 cursor-pointer items-center gap-2 rounded-sm border border-transparent px-3 text-sm font-medium text-fg-muted motion-safe:transition-colors data-[state=on]:border-line-strong data-[state=on]:bg-surface data-[state=on]:text-fg data-[state=on]:shadow-sm hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
      box: 'grid w-full max-w-96 gap-3 [&_.dv-items]:m-0 [&_.dv-items]:list-none [&_.dv-items]:p-0 [&_.dv-items]:grid [&_.dv-items]:gap-2 [&_.dv-items[data-view=grid]]:grid-cols-3',
      item: 'min-w-0 break-words rounded-lg border border-line bg-surface px-3 py-2 text-sm text-fg [[data-view=grid]_&]:aspect-square [[data-view=grid]_&]:flex [[data-view=grid]_&]:items-end',
    }),
  play: inTestRunner(dataViewPlay),
};

/** The list/grid switcher on plain CSS. One layout is always chosen. */
export const CSSDataView: Story = {
  name: 'CSS — Data view',
  parameters: { tailwind: false },
  args: { ariaLabel: 'Layout', defaultValue: 'list', outerClass: 'dv-group' },
  render: (args) => html`
    <style>
      .dv-demo.css {
        display: grid;
        gap: 12px;
        width: min(384px, 100%);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .dv-demo.css *,
      .dv-demo.css *::before,
      .dv-demo.css *::after {
        box-sizing: border-box;
      }
      .dv-demo.css .dv-group {
        display: inline-flex;
        gap: 2px;
        padding: 2px;
        border-radius: var(--demo-radius);
        background: var(--demo-muted);
        justify-self: start;
      }
      .dv-demo.css .dv-btn {
        display: flex;
        align-items: center;
        gap: 8px;
        block-size: 32px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid transparent;
        border-radius: var(--demo-radius-sm);
        background: transparent;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg-muted);
        cursor: pointer;
      }
      .dv-demo.css .dv-btn:hover {
        color: var(--demo-fg);
      }
      /* The pressed pill also takes the control edge, so the state is not a fill tint alone. */
      .dv-demo.css .dv-btn[data-state='on'] {
        border-color: var(--demo-line-strong);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-sm);
      }
      .dv-demo.css .dv-btn:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* Icons are boxes, not text: no line box to sit on, so they centre on the label. */
      .dv-demo.css .dv-btn empty-tortilla-icon,
      .dv-demo.css .dv-btn svg {
        display: block;
      }
      @media (prefers-reduced-motion: no-preference) {
        .dv-demo.css .dv-btn {
          transition:
            color 0.15s,
            background-color 0.15s,
            border-color 0.15s;
        }
      }
      .dv-demo.css .dv-items {
        display: grid;
        gap: 8px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      /* The switcher's value, mirrored onto the list, is the whole layout change. */
      .dv-demo.css .dv-items[data-view='grid'] {
        grid-template-columns: repeat(3, 1fr);
      }
      .dv-demo.css .dv-item {
        min-width: 0;
        overflow-wrap: break-word;
        padding: 8px 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .dv-demo.css .dv-items[data-view='grid'] .dv-item {
        display: flex;
        align-items: flex-end;
        aspect-ratio: 1;
      }
    </style>
    ${dataView(args, { root: 'dv-group', btn: 'dv-btn', box: 'css', item: 'dv-item' })}
  `,
  play: inTestRunner(dataViewPlay),
};

// ── Sliding indicator and filter chips ───────────────────────────────────────────────────
// A single-select group whose active segment is a highlight that slides: a wrapper-level
// element positioned from the pressed button (CSS anchor positioning where supported, the
// pressed button's offset otherwise). Filter chips are the same group, multiple, styled as
// pressed pills — `data-state="on|off"` on each toggle is the whole state.

const SLIDER_ROOT =
  'relative inline-grid grid-cols-3 gap-0.5 rounded-md bg-muted p-0.5 w-full max-w-80';
const SLIDER_BTN =
  'relative z-10 flex h-8 w-full cursor-pointer items-center justify-center rounded-sm border border-transparent px-3 text-sm font-medium motion-safe:transition-colors data-[state=on]:text-fg data-[state=on]:[anchor-name:--seg] data-[state=off]:text-fg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring';

/**
 * Fallback for browsers without anchor positioning: puts the thumb on the pressed segment and
 * marks it placed (the stylesheet keeps an unplaced thumb hidden, so it never shows unplaced).
 */
const positionSegment = (root: HTMLElement) => {
  if (CSS.supports('anchor-name: --seg')) return;
  const on = root.querySelector<HTMLElement>('button[data-state="on"]');
  const thumb = root.querySelector<HTMLElement>('[data-thumb]');
  if (!on || !thumb) return;
  const host = on.closest<HTMLElement>('empty-tortilla-toggle-group-item')!;
  thumb.style.insetInlineStart = `${host.offsetLeft}px`;
  thumb.style.inlineSize = `${host.offsetWidth}px`;
  thumb.dataset.placed = '';
};

/** Places the thumb once the group has rendered its pressed segment (fallback only). */
const placeWhenReady = (root: Element | undefined, frames = 120) => {
  if (!root || CSS.supports('anchor-name: --seg')) return;
  if (root.querySelector('button[data-state="on"]')) positionSegment(root as HTMLElement);
  else if (frames > 0) requestAnimationFrame(() => placeWhenReady(root, frames - 1));
};

const slidingSegments = (args: Record<string, any>, rootClass: string, btnClass: string) => html`
  <div
    style="display: inline-block"
    ${ref((el) => placeWhenReady(el))}
    @emptyTortillaToggleGroupChange=${(e: Event) =>
      requestAnimationFrame(() => positionSegment(e.currentTarget as HTMLElement))}
  >
    <empty-tortilla-toggle-group
      .type=${args.type ?? 'single'}
      .deselectable=${Boolean(args.deselectable)}
      .value=${args.value}
      .defaultValue=${args.defaultValue ?? 'day'}
      .ariaLabel=${args.ariaLabel ?? 'View'}
      .ariaLabelledby=${args.ariaLabelledby}
      .name=${args.name}
      ?required=${Boolean(args.required)}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      ?disabled=${Boolean(args.disabled)}
      .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
      .disabledReason=${args.disabledReason}
      ?readonly=${Boolean(args.readonly)}
      .orientation=${args.orientation}
      .outerClass=${args.outerClass ?? rootClass}
      @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
    >
      <span data-thumb aria-hidden="true" class=${args.thumbClass ?? ''}></span>
      ${['day', 'week', 'month'].map(
        (v) => html`
          <empty-tortilla-toggle-group-item
            value=${v}
            label=${v[0].toUpperCase() + v.slice(1)}
            button-class=${btnClass}
          ></empty-tortilla-toggle-group-item>
        `,
      )}
    </empty-tortilla-toggle-group>
  </div>
`;

const slidingSegmentsPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const buttons = canvasElement.querySelectorAll<HTMLButtonElement>(
    'button[data-empty-tortilla-component-name="toggle"]',
  );
  expect(buttons[0].getAttribute('data-state')).toBe('on');
  await userEvent.click(buttons[2]);
  await waitFor(() => expect(buttons[2].getAttribute('data-state')).toBe('on'));
  expect(buttons[0].getAttribute('data-state')).toBe('off');
  // Pressing the pressed segment again keeps it: a segmented control is never empty.
  await userEvent.click(buttons[2]);
  await new Promise((r) => setTimeout(r, 50));
  expect(buttons[2].getAttribute('data-state')).toBe('on');
};

export const TailwindSlidingIndicator: Story = {
  name: 'Tailwind — Sliding indicator',
  parameters: { tailwind: true },
  args: { ariaLabel: 'View', defaultValue: 'day', outerClass: SLIDER_ROOT },
  render: (args) => html`
    <style>
      /* The thumb: anchored to the pressed segment where the browser can, else placed by script.
         It is the surface pill of the other segmented stories, control edge included. Until it
         has a segment to sit on it stays hidden, so it never paints unplaced. */
      .tw-thumb {
        position: absolute;
        top: 2px;
        bottom: 2px;
        box-sizing: border-box;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        visibility: hidden;
      }
      @supports (anchor-name: --seg) {
        .tw-thumb {
          inset-inline-start: anchor(--seg left);
          inline-size: anchor-size(--seg width);
        }
        [role='radiogroup']:has(button[data-state='on']) > .tw-thumb {
          visibility: visible;
        }
      }
      .tw-thumb[data-placed] {
        visibility: visible;
      }
      @media (prefers-reduced-motion: no-preference) {
        .tw-thumb {
          transition:
            inset-inline-start 0.3s cubic-bezier(0.4, 0, 0.2, 1),
            inline-size 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
      }
    </style>
    ${slidingSegments({ ...args, thumbClass: 'tw-thumb' }, SLIDER_ROOT, SLIDER_BTN)}
  `,
  play: inTestRunner(slidingSegmentsPlay),
};

export const CSSSlidingIndicator: Story = {
  name: 'CSS — Sliding indicator',
  parameters: { tailwind: false },
  args: { ariaLabel: 'View', defaultValue: 'day', outerClass: 'css-slider-root' },
  render: (args) => html`
    <style>
      .css-slider-root {
        position: relative;
        display: inline-grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 2px;
        width: min(20rem, 100%);
        box-sizing: border-box;
        padding: 2px;
        border-radius: var(--demo-radius);
        background: var(--demo-muted);
      }
      .css-slider-root button {
        position: relative;
        z-index: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 100%;
        block-size: 32px;
        margin: 0;
        border: 1px solid transparent;
        border-radius: var(--demo-radius-sm);
        padding: 0 12px;
        background: transparent;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg-muted);
        cursor: pointer;
      }
      .css-slider-root button:hover {
        color: var(--demo-fg);
      }
      .css-slider-root button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-slider-root button[data-state='on'] {
        color: var(--demo-fg);
        anchor-name: --css-seg;
      }
      /* The surface pill of the other segmented stories, control edge included. Until it has
         a segment to sit on it stays hidden, so it never paints unplaced. */
      .css-slider-root [data-thumb] {
        position: absolute;
        top: 2px;
        bottom: 2px;
        box-sizing: border-box;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        visibility: hidden;
      }
      @supports (anchor-name: --css-seg) {
        .css-slider-root [data-thumb] {
          inset-inline-start: anchor(--css-seg left);
          inline-size: anchor-size(--css-seg width);
        }
        .css-slider-root:has(button[data-state='on']) > [data-thumb] {
          visibility: visible;
        }
      }
      .css-slider-root [data-thumb][data-placed] {
        visibility: visible;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-slider-root [data-thumb] {
          transition:
            inset-inline-start 0.3s cubic-bezier(0.4, 0, 0.2, 1),
            inline-size 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .css-slider-root button {
          transition: color 0.15s;
        }
      }
    </style>
    ${slidingSegments(args, 'css-slider-root', '')}
  `,
  play: inTestRunner(slidingSegmentsPlay),
};

const FILTERS = [
  ['new', 'New'],
  ['sale', 'On sale'],
  ['free-shipping', 'Free shipping'],
  ['in-stock', 'In stock'],
] as const;

const filterChips = (args: Record<string, any>, rootClass: string, btnClass: string) => html`
  <empty-tortilla-toggle-group
    .type=${args.type ?? 'multiple'}
    .deselectable=${Boolean(args.deselectable)}
    .value=${args.value}
    .defaultValue=${args.defaultValue ?? 'sale'}
    .ariaLabel=${args.ariaLabel ?? 'Filters'}
    .ariaLabelledby=${args.ariaLabelledby}
    .name=${args.name}
    ?required=${Boolean(args.required)}
    .requiredMessage=${args.requiredMessage ?? 'Select an option'}
    ?disabled=${Boolean(args.disabled)}
    .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
    .disabledReason=${args.disabledReason}
    ?readonly=${Boolean(args.readonly)}
    .orientation=${args.orientation}
    .outerClass=${args.outerClass ?? rootClass}
    @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
  >
    ${FILTERS.map(
      ([v, label]) => html`
        <empty-tortilla-toggle-group-item
          value=${v}
          label=${label}
          button-class=${btnClass}
        ></empty-tortilla-toggle-group-item>
      `,
    )}
  </empty-tortilla-toggle-group>
`;

const filterChipsPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const buttons = canvasElement.querySelectorAll<HTMLButtonElement>(
    'button[data-empty-tortilla-component-name="toggle"]',
  );
  expect(buttons[1].getAttribute('data-state')).toBe('on');
  await userEvent.click(buttons[3]);
  await waitFor(() => expect(buttons[3].getAttribute('data-state')).toBe('on'));
  expect(buttons[1].getAttribute('data-state')).toBe('on');
  expect(buttons[3]).toHaveAttribute('aria-pressed', 'true');
};

export const TailwindFilterChips: Story = {
  name: 'Tailwind — Filter chips',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Filters',
    type: 'multiple',
    defaultValue: 'sale',
    outerClass: 'flex flex-wrap gap-2',
  },
  render: (args) =>
    filterChips(
      args,
      'flex flex-wrap gap-2',
      // The accent chip when pressed, with a check mark where an unpressed chip has a plus (alt
      // text empty: aria-pressed already says it), so the state is not the tint alone. The mark
      // sits in a fixed 14px box, so pressing a chip never changes its width.
      "flex h-8 cursor-pointer items-center rounded-full border px-3 text-sm font-medium motion-safe:transition-colors before:me-1 before:inline-block before:w-3.5 before:text-center data-[state=off]:border-line-strong data-[state=off]:bg-surface data-[state=off]:text-fg data-[state=off]:hover:bg-muted data-[state=off]:before:content-['+'_/_''] data-[state=on]:border-accent data-[state=on]:bg-accent-soft data-[state=on]:text-accent-fg data-[state=on]:before:content-['✓'_/_''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    ),
  play: inTestRunner(filterChipsPlay),
};

export const CSSFilterChips: Story = {
  name: 'CSS — Filter chips',
  parameters: { tailwind: false },
  args: {
    ariaLabel: 'Filters',
    type: 'multiple',
    defaultValue: 'sale',
    outerClass: 'css-filter-chips',
  },
  render: (args) => html`
    <style>
      .css-filter-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .css-filter-chips button {
        display: flex;
        align-items: center;
        box-sizing: border-box;
        block-size: 32px;
        margin: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: 9999px;
        padding: 0 12px;
        background: var(--demo-surface);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
        cursor: pointer;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-filter-chips button {
          transition:
            background-color 0.15s,
            border-color 0.15s,
            color 0.15s;
        }
      }
      .css-filter-chips button:hover {
        background: var(--demo-muted);
      }
      /* The accent chip when pressed, with a check mark where an unpressed chip has a plus
         (alt text empty: aria-pressed already says it), so the state is not the tint alone.
         The mark sits in a fixed 14px box, so pressing a chip never changes its width. */
      .css-filter-chips button::before {
        content: '+' / '';
        display: inline-block;
        inline-size: 14px;
        margin-inline-end: 4px;
        text-align: center;
      }
      .css-filter-chips button[data-state='on'] {
        border-color: var(--demo-accent);
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
      }
      .css-filter-chips button[data-state='on']::before {
        content: '✓' / '';
      }
      .css-filter-chips button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    ${filterChips(args, 'css-filter-chips', '')}
  `,
  play: inTestRunner(filterChipsPlay),
};

// ── Styled: vertical (Tailwind / CSS pair) ─────────────────────────────────
// A drawing app's tool rail: the same surface pill on a muted track as the Styled pair, the
// items stacked and full width, each an icon and a name. `orientation="vertical"` makes
// ArrowUp / ArrowDown the keys that move between tools.

const TOOLS = [
  ['select', 'Select', 'lucide:mouse-pointer-2'],
  ['hand', 'Pan', 'lucide:hand'],
  ['pen', 'Draw', 'lucide:pencil'],
  ['text', 'Text', 'lucide:type'],
] as const;

const toolRail = (args: Record<string, any>, rootClass: string, btnClass: string) => html`
  <empty-tortilla-toggle-group
    .type=${args.type ?? 'single'}
    .deselectable=${Boolean(args.deselectable)}
    .value=${args.value}
    .defaultValue=${args.defaultValue ?? 'select'}
    .ariaLabel=${args.ariaLabel ?? 'Tool'}
    .ariaLabelledby=${args.ariaLabelledby}
    .name=${args.name}
    ?required=${Boolean(args.required)}
    .requiredMessage=${args.requiredMessage ?? 'Select an option'}
    ?disabled=${Boolean(args.disabled)}
    .focusableWhenDisabled=${Boolean(args.focusableWhenDisabled)}
    .disabledReason=${args.disabledReason}
    ?readonly=${Boolean(args.readonly)}
    .orientation=${args.orientation ?? 'vertical'}
    .outerClass=${args.outerClass ?? rootClass}
    @emptyTortillaToggleGroupChange="${args.onEmptyTortillaToggleGroupChange}"
  >
    ${TOOLS.map(
      ([v, label, icon]) => html`
        <empty-tortilla-toggle-group-item value=${v} button-class=${btnClass}>
          <empty-tortilla-icon icon=${icon} size="16" aria-hidden="true"></empty-tortilla-icon>
          <span>${label}</span>
        </empty-tortilla-toggle-group-item>
      `,
    )}
  </empty-tortilla-toggle-group>
`;

const toolRailPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  expect(canvas.getByRole('radiogroup', { name: 'Tool' })).toHaveAttribute(
    'aria-orientation',
    'vertical',
  );
  const select = canvas.getByRole('radio', { name: 'Select' });
  expect(select).toHaveAttribute('aria-checked', 'true');
  select.focus();
  await userEvent.keyboard('{ArrowDown}');
  await waitFor(() => expect(canvas.getByRole('radio', { name: 'Pan' })).toHaveFocus());
};

const TOOL_RAIL_ROOT = 'inline-flex flex-col gap-0.5 rounded-md bg-muted p-0.5';

export const TailwindVertical: Story = {
  name: 'Tailwind — Vertical',
  parameters: { tailwind: true },
  args: {
    ariaLabel: 'Tool',
    defaultValue: 'select',
    orientation: 'vertical',
    outerClass: TOOL_RAIL_ROOT,
  },
  render: (args) =>
    toolRail(
      args,
      TOOL_RAIL_ROOT,
      // The Styled pair's pill, full width: the pressed tool takes the control edge too, so the
      // state is a shape and not a fill tint alone.
      'flex h-8 w-full cursor-pointer items-center gap-2 rounded-sm border border-transparent px-3 text-start text-sm font-medium motion-safe:transition-colors data-[state=on]:border-line-strong data-[state=on]:bg-surface data-[state=on]:text-fg data-[state=on]:shadow-sm data-[state=off]:text-fg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    ),
  play: inTestRunner(toolRailPlay),
};

export const CSSVertical: Story = {
  name: 'CSS — Vertical',
  parameters: { tailwind: false },
  args: {
    ariaLabel: 'Tool',
    defaultValue: 'select',
    orientation: 'vertical',
    outerClass: 'css-tool-rail',
  },
  render: (args) => html`
    <style>
      .css-tool-rail {
        display: inline-flex;
        flex-direction: column;
        gap: 2px;
        padding: 2px;
        border-radius: var(--demo-radius);
        background: var(--demo-muted);
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      /* The composed toggle's host is a plain inline box, so the button's full width resolves
         against the rail: every tool is as wide as the longest. */
      .css-tool-rail button {
        display: flex;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        inline-size: 100%;
        block-size: 32px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid transparent;
        border-radius: var(--demo-radius-sm);
        background: transparent;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        text-align: start;
        color: var(--demo-fg-muted);
        cursor: pointer;
      }
      .css-tool-rail button:hover:not([disabled]) {
        color: var(--demo-fg);
      }
      /* The pressed tool also takes the control edge, so the state is not a fill tint alone. */
      .css-tool-rail button[data-state='on'] {
        border-color: var(--demo-line-strong);
        background: var(--demo-surface);
        color: var(--demo-fg);
        box-shadow: var(--demo-shadow-sm);
      }
      .css-tool-rail button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      /* Icons are boxes, not text: no line box to sit on, so they centre on the name. */
      .css-tool-rail button empty-tortilla-icon,
      .css-tool-rail button svg {
        display: block;
      }
      .css-tool-rail button[disabled] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-tool-rail button {
          transition:
            color 0.15s,
            background-color 0.15s,
            border-color 0.15s;
        }
      }
    </style>
    ${toolRail(args, 'css-tool-rail', '')}
  `,
  play: inTestRunner(toolRailPlay),
};
