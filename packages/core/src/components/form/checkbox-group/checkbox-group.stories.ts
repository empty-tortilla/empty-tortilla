import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/CheckboxGroup',
  component: 'empty-tortilla-checkbox-group',
  tags: ['autodocs'],
  args: {
    errorLive: 'polite',
    disabled: false,
    invalid: false,
    label: 'Favourite fruits',
    readonly: false,
    required: false,
    requiredMessage: 'Select at least one option',
    requiredText: 'required',
    onEmptyTortillaCheckboxGroupChange: fn(),
  },
  argTypes: {
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    value: { control: 'object' },
    name: { control: 'text' },
    label: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    invalid: { control: 'boolean' },
    required: { control: 'boolean' },
    defaultValue: { control: 'object' },
    requiredMessage: { control: 'text' },
    requiredText: { control: 'text' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    outerClass: { control: 'text' },
    legendClass: { control: 'text' },
    itemsClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * The box of the `Tailwind — …` stories, drawn on the native input itself (`appearance-none`),
 * so checked, indeterminate, invalid and disabled all come from the input's own state:
 * - the box: the theme's control edge on the surface, the accent once checked;
 * - `before:` the mark — two borders of a small box turned 45°, a dash when indeterminate.
 *   Borders rather than a background, so the mark survives forced colours;
 * - `after:` the touch target, grown to 28px around a box that stays 16px.
 * The focus ring is separate (see below): it belongs to the box here and to the card there.
 */
const TW_BOX = [
  'relative grid size-4 shrink-0 cursor-pointer appearance-none place-content-center rounded-sm border border-line-strong bg-surface text-on-accent',
  'before:h-2.5 before:w-1.5 before:-translate-y-px before:rotate-45 before:border-r-2 before:border-b-2 before:border-current before:opacity-0',
  'after:absolute after:-inset-1.5',
  'checked:border-accent checked:bg-accent checked:before:opacity-100',
  'indeterminate:border-accent indeterminate:bg-accent indeterminate:before:h-0 indeterminate:before:w-2 indeterminate:before:translate-y-0 indeterminate:before:rotate-0 indeterminate:before:border-r-0 indeterminate:before:opacity-100',
  'aria-[invalid=true]:border-danger aria-[invalid=true]:text-on-danger aria-[invalid=true]:checked:bg-danger aria-[invalid=true]:indeterminate:bg-danger',
  'disabled:cursor-not-allowed disabled:opacity-50',
].join(' ');

/** Where the focus ring goes: on the box in a plain list, on the whole card in the card stories. */
const TW_BOX_FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const TW_CARD = [
  'relative flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-surface px-4 py-3 motion-safe:transition',
  'hover:border-line-strong',
  'has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:checked]:ring-1 has-[:checked]:ring-accent has-[:checked]:hover:border-accent',
  'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring',
].join(' ');
/** The label covers the whole card (`before:`) and draws the option's hint under its text (`after:`). */
const TW_CARD_LABEL =
  "flex flex-col gap-0.5 text-sm font-medium text-fg before:absolute before:inset-0 before:cursor-pointer before:content-[''] after:text-xs after:font-normal after:text-fg-muted after:content-[attr(data-hint)]";

/**
 * Bare by design: a fieldset with its legend and one native checkbox per fruit, each with its
 * label; Apple starts checked.
 */
export const Default: Story = {
  args: { label: 'Favourite fruits', value: ['apple'] },
  render: (args) => html`
    <empty-tortilla-checkbox-group
      .errorLive=${args.errorLive ?? 'polite'}
      .label=${args.label ?? 'Favourite fruits'}
      .value=${args.value ?? ['apple']}
      .name=${args.name}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?invalid=${Boolean(args.invalid)}
      ?required=${Boolean(args.required)}
      .defaultValue=${args.defaultValue}
      .requiredMessage=${args.requiredMessage ?? 'Select at least one option'}
      .requiredText=${args.requiredText ?? 'required'}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .outerClass=${args.outerClass}
      .legendClass=${args.legendClass}
      .itemsClass=${args.itemsClass}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      @emptyTortillaCheckboxGroupChange="${args.onEmptyTortillaCheckboxGroupChange}"
    >
      <empty-tortilla-checkbox value="apple" label="Apple"></empty-tortilla-checkbox>
      <empty-tortilla-checkbox value="banana" label="Banana"></empty-tortilla-checkbox>
      <empty-tortilla-checkbox value="cherry" label="Cherry"></empty-tortilla-checkbox>
    </empty-tortilla-checkbox-group>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    // checkboxes in order: Apple(0), Banana(1), Cherry(2)
    const checkboxes = canvasElement.querySelectorAll<HTMLInputElement>('[data-part="input"]');
    expect(checkboxes[0]).toBeChecked(); // Apple
    expect(checkboxes[1]).not.toBeChecked(); // Banana
    await userEvent.click(checkboxes[1]); // Banana
    expect(args.onEmptyTortillaCheckboxGroupChange).toHaveBeenCalledOnce();
  }),
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Favourite fruits',
    helperText: 'Select all that apply.',
    outerClass: 'flex min-w-0 flex-col gap-3 rounded-lg border border-line p-4',
    legendClass: 'mb-2 text-sm font-semibold text-fg',
    itemsClass: 'flex flex-col gap-2',
    helperClass: 'text-xs text-fg-subtle',
    errorClass: 'text-xs text-danger-fg',
    value: ['apple', 'cherry'],
  },
  render: (args) => html`
    <empty-tortilla-checkbox-group
      .errorLive=${args.errorLive ?? 'polite'}
      .label=${args.label ?? 'Favourite fruits'}
      .value=${args.value ?? ['apple', 'cherry']}
      .name=${args.name}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?invalid=${Boolean(args.invalid)}
      ?required=${Boolean(args.required)}
      .defaultValue=${args.defaultValue}
      .requiredMessage=${args.requiredMessage ?? 'Select at least one option'}
      .requiredText=${args.requiredText ?? 'required'}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      .helperText=${args.helperText ?? 'Select all that apply.'}
      .errorText=${args.errorText}
      .outerClass=${args.outerClass ??
      'flex min-w-0 flex-col gap-3 rounded-lg border border-line p-4'}
      .legendClass=${args.legendClass ?? 'mb-2 text-sm font-semibold text-fg'}
      .itemsClass=${args.itemsClass ?? 'flex flex-col gap-2'}
      .helperClass=${args.helperClass ?? 'text-xs text-fg-subtle'}
      .errorClass=${args.errorClass ?? 'text-xs text-danger-fg'}
      @emptyTortillaCheckboxGroupChange="${args.onEmptyTortillaCheckboxGroupChange}"
    >
      <empty-tortilla-checkbox
        value="apple"
        label="Apple"
        field-class="flex items-center gap-2"
        input-class=${`${TW_BOX} ${TW_BOX_FOCUS}`}
        label-class="text-sm text-fg data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled"
      ></empty-tortilla-checkbox>
      <empty-tortilla-checkbox
        value="banana"
        label="Banana"
        field-class="flex items-center gap-2"
        input-class=${`${TW_BOX} ${TW_BOX_FOCUS}`}
        label-class="text-sm text-fg data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled"
      ></empty-tortilla-checkbox>
      <empty-tortilla-checkbox
        value="cherry"
        label="Cherry"
        field-class="flex items-center gap-2"
        input-class=${`${TW_BOX} ${TW_BOX_FOCUS}`}
        label-class="text-sm text-fg data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled"
      ></empty-tortilla-checkbox>
    </empty-tortilla-checkbox-group>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    // checkboxes in order: Apple(0), Banana(1), Cherry(2)
    const checkboxes = canvasElement.querySelectorAll<HTMLInputElement>('[data-part="input"]');
    expect(checkboxes[0]).toBeChecked(); // Apple
    expect(checkboxes[2]).toBeChecked(); // Cherry
    expect(checkboxes[1]).not.toBeChecked(); // Banana
    await userEvent.click(checkboxes[1]); // Banana
    expect(args.onEmptyTortillaCheckboxGroupChange).toHaveBeenCalledOnce();
  }),
};

// ── Read-only ──────────────────────────────────────────────────────────────
// Locked, not switched off: every box stays focusable and is announced read-only.

export const Readonly: Story = {
  args: { label: 'Favourite fruits', value: ['apple'], readonly: true },
  render: (args) => html`
    <empty-tortilla-checkbox-group
      .errorLive=${args.errorLive ?? 'polite'}
      .label=${args.label ?? 'Favourite fruits'}
      .value=${args.value ?? ['apple']}
      .name=${args.name}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${args.readonly ?? true}
      ?invalid=${Boolean(args.invalid)}
      ?required=${Boolean(args.required)}
      .defaultValue=${args.defaultValue}
      .requiredMessage=${args.requiredMessage ?? 'Select at least one option'}
      .requiredText=${args.requiredText ?? 'required'}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .outerClass=${args.outerClass}
      .legendClass=${args.legendClass}
      .itemsClass=${args.itemsClass}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      @emptyTortillaCheckboxGroupChange="${args.onEmptyTortillaCheckboxGroupChange}"
    >
      <empty-tortilla-checkbox value="apple" label="Apple"></empty-tortilla-checkbox>
      <empty-tortilla-checkbox value="banana" label="Banana"></empty-tortilla-checkbox>
      <empty-tortilla-checkbox value="cherry" label="Cherry"></empty-tortilla-checkbox>
    </empty-tortilla-checkbox-group>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-checkbox-group')!;
    expect(host).toHaveAttribute('readonly');
    // The group hands read-only down to each box, and nothing is disabled.
    canvasElement.querySelectorAll('empty-tortilla-checkbox').forEach((box) => {
      expect(box).toHaveAttribute('readonly');
    });
    expect(canvasElement.querySelectorAll('input[disabled]')).toHaveLength(0);
  }),
};

// ── Styled: CSS counterpart of `Tailwind — Styled` ─────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: {
    label: 'Favourite fruits',
    helperText: 'Select all that apply.',
    value: ['apple', 'cherry'],
    outerClass: 'cbg-demo',
  },
  render: (args) => html`
    <style>
      /* The fieldset itself: with no reset on the page it still has the browser's groove
         border, margin, padding and min-content floor, so each is set here. */
      .cbg-demo {
        display: flex;
        flex-direction: column;
        gap: 12px;
        min-inline-size: 0;
        margin: 0;
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
      }
      /* A real legend element: the group's name has to be in the accessibility
         tree, not just above it visually. */
      .cbg-demo legend {
        margin-block-end: 8px;
        padding: 0;
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .cbg-demo [data-part='items'] {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .cbg-demo [data-part='field'] {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      /* The box is the native input with its own look switched off; checked, indeterminate,
         invalid and disabled are read from the input itself. */
      .cbg-demo [data-part='input'] {
        position: relative;
        display: grid;
        place-content: center;
        box-sizing: border-box;
        inline-size: 16px;
        block-size: 16px;
        flex-shrink: 0;
        margin: 0;
        padding: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-surface);
        color: var(--demo-on-accent);
        appearance: none;
        cursor: pointer;
      }
      /* The mark: two borders of a small box turned 45 degrees. Borders rather than a
         background, so the mark survives forced colours. */
      .cbg-demo [data-part='input']::before {
        content: '';
        box-sizing: border-box;
        inline-size: 6px;
        block-size: 10px;
        border: solid currentColor;
        border-width: 0 2px 2px 0;
        translate: 0 -1px;
        rotate: 45deg;
        opacity: 0;
      }
      /* The touch target: 28px around a box that stays 16px. */
      .cbg-demo [data-part='input']::after {
        content: '';
        position: absolute;
        inset: -6px;
      }
      .cbg-demo [data-part='input']:checked,
      .cbg-demo [data-part='input']:indeterminate {
        border-color: var(--demo-accent);
        background: var(--demo-accent);
      }
      .cbg-demo [data-part='input']:checked::before {
        opacity: 1;
      }
      .cbg-demo [data-part='input']:indeterminate::before {
        inline-size: 8px;
        block-size: 0;
        border-width: 0 0 2px;
        translate: none;
        rotate: none;
        opacity: 1;
      }
      .cbg-demo [data-part='input'][aria-invalid='true'] {
        border-color: var(--demo-danger);
        color: var(--demo-on-danger);
      }
      .cbg-demo [data-part='input'][aria-invalid='true']:checked,
      .cbg-demo [data-part='input'][aria-invalid='true']:indeterminate {
        background: var(--demo-danger);
      }
      .cbg-demo [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .cbg-demo [data-part='input']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .cbg-demo label {
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .cbg-demo label[data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .cbg-demo > [data-part='helper'],
      .cbg-demo > [data-part='error'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .cbg-demo > [data-part='error'] {
        color: var(--demo-danger-fg);
      }
    </style>
    <empty-tortilla-checkbox-group
      .errorLive=${args.errorLive ?? 'polite'}
      .label=${args.label}
      .value=${args.value}
      .name=${args.name}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?invalid=${Boolean(args.invalid)}
      ?required=${Boolean(args.required)}
      .defaultValue=${args.defaultValue}
      .requiredMessage=${args.requiredMessage ?? 'Select at least one option'}
      .requiredText=${args.requiredText ?? 'required'}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .outerClass=${args.outerClass}
      .legendClass=${args.legendClass}
      .itemsClass=${args.itemsClass}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      @emptyTortillaCheckboxGroupChange="${args.onEmptyTortillaCheckboxGroupChange}"
    >
      <empty-tortilla-checkbox value="apple" label="Apple"></empty-tortilla-checkbox>
      <empty-tortilla-checkbox value="banana" label="Banana"></empty-tortilla-checkbox>
      <empty-tortilla-checkbox value="cherry" label="Cherry"></empty-tortilla-checkbox>
    </empty-tortilla-checkbox-group>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const boxes = canvasElement.querySelectorAll<HTMLInputElement>('[data-part="input"]');
    expect(boxes[0]).toBeChecked();
    expect(boxes[1]).not.toBeChecked();
    expect(boxes[2]).toBeChecked();
    await userEvent.click(boxes[1]!);
    expect(args.onEmptyTortillaCheckboxGroupChange).toHaveBeenCalledOnce();
  }),
};

// ── Cards ───────────────────────────────────────────────────────────────────
// A "checkbox card" is this group with each option's field styled as a card: the label's
// `::before` covers the card, so a click anywhere on it toggles the box, and `:has(:checked)`
// (Tailwind `has-[:checked]:`) draws the selected state from the native input — no state of its
// own, no new component. The box stays visible inside the card, so "selected" is a mark as well
// as a colour, and the focus ring is drawn on the card rather than on the box.

/** The card stories keep each option's hint on its host (`data-hint`), and the card's label
 *  draws it through `attr(data-hint)` on its `::after`; attr() only reads the element it is on,
 *  so once each option has rendered, the attribute is copied onto the label. Story-only. */
const copyCardHints = async (group?: Element) => {
  if (!group) return;
  // The option and its composed label render over the next frames (this build has no
  // componentOnReady): poll for the <label> briefly instead.
  const labelOf = async (host: HTMLElement) => {
    for (let i = 0; i < 120; i += 1) {
      const label = host.querySelector('label');
      if (label) return label;
      await new Promise((r) => requestAnimationFrame(r));
    }
    return null;
  };
  for (const host of Array.from(group.querySelectorAll<HTMLElement>('[data-hint]'))) {
    (await labelOf(host))?.setAttribute('data-hint', host.dataset.hint ?? '');
  }
};

export const TailwindCards: Story = {
  name: 'Tailwind — Cards',
  parameters: { tailwind: true },
  args: {
    label: 'Add-ons',
    value: ['support'],
    outerClass: 'w-full max-w-96 min-w-0',
    legendClass: 'mb-3 text-sm font-semibold text-fg',
    itemsClass: 'grid gap-3',
    helperClass: 'mt-2 block text-xs text-fg-subtle',
    errorClass: 'mt-2 block text-xs text-danger-fg',
  },
  render: (args) => html`
    <empty-tortilla-checkbox-group
      .errorLive=${args.errorLive ?? 'polite'}
      ${ref(copyCardHints)}
      .label=${args.label ?? 'Add-ons'}
      .value=${args.value ?? ['support']}
      .name=${args.name}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?invalid=${Boolean(args.invalid)}
      ?required=${Boolean(args.required)}
      .defaultValue=${args.defaultValue}
      .requiredMessage=${args.requiredMessage ?? 'Select at least one option'}
      .requiredText=${args.requiredText ?? 'required'}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .outerClass=${args.outerClass}
      .legendClass=${args.legendClass}
      .itemsClass=${args.itemsClass}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      @emptyTortillaCheckboxGroupChange="${args.onEmptyTortillaCheckboxGroupChange}"
    >
      <empty-tortilla-checkbox
        value="storage"
        label="Extra storage"
        outer-class="contents"
        field-class=${TW_CARD}
        input-class=${`${TW_BOX} mt-0.5 outline-hidden`}
        label-class=${TW_CARD_LABEL}
        data-hint="Room for large files and backups"
      ></empty-tortilla-checkbox>
      <empty-tortilla-checkbox
        value="support"
        label="Priority support"
        outer-class="contents"
        field-class=${TW_CARD}
        input-class=${`${TW_BOX} mt-0.5 outline-hidden`}
        label-class=${TW_CARD_LABEL}
        data-hint="Answers the same working day"
      ></empty-tortilla-checkbox>
      <empty-tortilla-checkbox
        value="audit"
        label="Audit log"
        outer-class="contents"
        field-class=${TW_CARD}
        input-class=${`${TW_BOX} mt-0.5 outline-hidden`}
        label-class=${TW_CARD_LABEL}
        data-hint="See who changed what, and when"
      ></empty-tortilla-checkbox>
    </empty-tortilla-checkbox-group>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const inputs = canvasElement.querySelectorAll<HTMLInputElement>('[data-part="input"]');
    expect(inputs).toHaveLength(3);
    await userEvent.click(inputs[2]);
    expect(args.onEmptyTortillaCheckboxGroupChange).toHaveBeenCalled();
    expect(inputs[2]).toBeChecked();
  }),
};

export const CSSCards: Story = {
  name: 'CSS — Cards',
  parameters: { tailwind: false },
  args: {
    label: 'Add-ons',
    value: ['support'],
    outerClass: 'cbc-group',
    legendClass: 'cbc-legend',
    itemsClass: 'cbc-items',
  },
  render: (args) => html`
    <style>
      /* The fieldset: no frame of its own here, so the browser's groove border, margin,
         padding and min-content floor are all taken off. */
      .cbc-group {
        inline-size: min(384px, 100%);
        min-inline-size: 0;
        margin: 0;
        padding: 0;
        border: 0;
      }
      .cbc-group .cbc-legend {
        margin-block-end: 12px;
        padding: 0;
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .cbc-group .cbc-items {
        display: grid;
        gap: 12px;
      }
      .cbc-group .cbc-item {
        display: contents;
      }
      /* The card is the option's field: label and input share one bordered box. */
      .cbc-group .cbc-card {
        position: relative;
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 12px 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        cursor: pointer;
      }
      @media (prefers-reduced-motion: no-preference) {
        .cbc-group .cbc-card {
          transition:
            border-color 0.15s ease,
            background-color 0.15s ease,
            box-shadow 0.15s ease;
        }
      }
      .cbc-group .cbc-card:hover {
        border-color: var(--demo-line-strong);
      }
      .cbc-group .cbc-card:has(:checked) {
        border-color: var(--demo-accent);
        background: var(--demo-accent-soft);
        box-shadow: 0 0 0 1px var(--demo-accent);
      }
      /* The ring goes round the card; the box inside keeps a transparent outline, which
         forced colours still paint. */
      .cbc-group .cbc-card:has(:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* The box is the native input with its own look switched off; checked, indeterminate,
         invalid and disabled are read from the input itself. */
      .cbc-group .cbc-input {
        position: relative;
        display: grid;
        place-content: center;
        box-sizing: border-box;
        inline-size: 16px;
        block-size: 16px;
        flex-shrink: 0;
        margin: 0;
        margin-block-start: 2px;
        padding: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-sm);
        outline: 2px solid transparent;
        outline-offset: 2px;
        background: var(--demo-surface);
        color: var(--demo-on-accent);
        appearance: none;
        cursor: pointer;
      }
      /* The mark: two borders of a small box turned 45 degrees. Borders rather than a
         background, so the mark survives forced colours. */
      .cbc-group .cbc-input::before {
        content: '';
        box-sizing: border-box;
        inline-size: 6px;
        block-size: 10px;
        border: solid currentColor;
        border-width: 0 2px 2px 0;
        translate: 0 -1px;
        rotate: 45deg;
        opacity: 0;
      }
      .cbc-group .cbc-input:checked,
      .cbc-group .cbc-input:indeterminate {
        border-color: var(--demo-accent);
        background: var(--demo-accent);
      }
      .cbc-group .cbc-input:checked::before {
        opacity: 1;
      }
      .cbc-group .cbc-input:indeterminate::before {
        inline-size: 8px;
        block-size: 0;
        border-width: 0 0 2px;
        translate: none;
        rotate: none;
        opacity: 1;
      }
      .cbc-group .cbc-input[aria-invalid='true'] {
        border-color: var(--demo-danger);
        color: var(--demo-on-danger);
      }
      .cbc-group .cbc-input[aria-invalid='true']:checked,
      .cbc-group .cbc-input[aria-invalid='true']:indeterminate {
        background: var(--demo-danger);
      }
      .cbc-group .cbc-input:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .cbc-group .cbc-label {
        display: flex;
        flex-direction: column;
        gap: 2px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      /* The label covers the whole card: a click anywhere toggles the box. */
      .cbc-group .cbc-label::before {
        content: '';
        position: absolute;
        inset: 0;
        cursor: pointer;
      }
      .cbc-group .cbc-label::after {
        content: attr(data-hint);
        font-size: 12px;
        line-height: 16px;
        font-weight: 400;
        color: var(--demo-fg-muted);
      }
      .cbc-group > [data-part='helper'],
      .cbc-group > [data-part='error'] {
        display: block;
        margin-block-start: 8px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .cbc-group > [data-part='error'] {
        color: var(--demo-danger-fg);
      }
    </style>
    <empty-tortilla-checkbox-group
      .errorLive=${args.errorLive ?? 'polite'}
      ${ref(copyCardHints)}
      .label=${args.label ?? 'Add-ons'}
      .value=${args.value ?? ['support']}
      .name=${args.name}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?invalid=${Boolean(args.invalid)}
      ?required=${Boolean(args.required)}
      .defaultValue=${args.defaultValue}
      .requiredMessage=${args.requiredMessage ?? 'Select at least one option'}
      .requiredText=${args.requiredText ?? 'required'}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .outerClass=${args.outerClass}
      .legendClass=${args.legendClass}
      .itemsClass=${args.itemsClass}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      @emptyTortillaCheckboxGroupChange="${args.onEmptyTortillaCheckboxGroupChange}"
    >
      <empty-tortilla-checkbox
        value="storage"
        label="Extra storage"
        outer-class="cbc-item"
        field-class="cbc-card"
        input-class="cbc-input"
        label-class="cbc-label"
        data-hint="Room for large files and backups"
      ></empty-tortilla-checkbox>
      <empty-tortilla-checkbox
        value="support"
        label="Priority support"
        outer-class="cbc-item"
        field-class="cbc-card"
        input-class="cbc-input"
        label-class="cbc-label"
        data-hint="Answers the same working day"
      ></empty-tortilla-checkbox>
      <empty-tortilla-checkbox
        value="audit"
        label="Audit log"
        outer-class="cbc-item"
        field-class="cbc-card"
        input-class="cbc-input"
        label-class="cbc-label"
        data-hint="See who changed what, and when"
      ></empty-tortilla-checkbox>
    </empty-tortilla-checkbox-group>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const inputs = canvasElement.querySelectorAll<HTMLInputElement>('[data-part="input"]');
    const cards = canvasElement.querySelectorAll<HTMLElement>('[data-part="field"]');
    expect(inputs).toHaveLength(3);
    // user-event does not hit-test: find what is really under the card's padding and click it.
    const box = cards[0].getBoundingClientRect();
    const under = document.elementFromPoint(box.right - 8, box.bottom - 4) as HTMLElement;
    expect(under).not.toBe(inputs[0]);
    await userEvent.click(under);
    await waitFor(() => expect(inputs[0]).toBeChecked());
    expect(args.onEmptyTortillaCheckboxGroupChange).toHaveBeenCalled();
    // The hint copied onto each label is what the card's ::after draws.
    await waitFor(() =>
      expect(canvasElement.querySelector('label')).toHaveAttribute(
        'data-hint',
        'Room for large files and backups',
      ),
    );
  }),
};

// ── Horizontal: a short set of options in one wrapping row ─────────────────────
// The same group, the items laid out inline instead of stacked: for two to four short options
// (channels, days) where a column wastes the line. It wraps at narrow widths rather than
// overflowing, and the legend stays above the row.

/** Every prop bound through args; the channels are fixed context. */
const renderChannels = (
  args: Record<string, any>,
  child: (c: { value: string; label: string }) => unknown,
) => html`
  <empty-tortilla-checkbox-group
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label}
    .value=${args.value}
    .name=${args.name}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    ?invalid=${Boolean(args.invalid)}
    ?required=${Boolean(args.required)}
    .defaultValue=${args.defaultValue}
    .requiredMessage=${args.requiredMessage ?? 'Select at least one option'}
    .requiredText=${args.requiredText ?? 'required'}
    .ariaLabel=${args.ariaLabel}
    .ariaLabelledby=${args.ariaLabelledby}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .outerClass=${args.outerClass}
    .legendClass=${args.legendClass}
    .itemsClass=${args.itemsClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaCheckboxGroupChange="${args.onEmptyTortillaCheckboxGroupChange}"
  >
    ${CHANNELS.map(child)}
  </empty-tortilla-checkbox-group>
`;

const CHANNELS = [
  { value: 'email', label: 'Email' },
  { value: 'sms', label: 'SMS' },
  { value: 'push', label: 'Push' },
  { value: 'slack', label: 'Slack' },
];

const HORIZONTAL_ARGS = {
  label: 'Notify me by',
  helperText: 'We only message you about your own orders.',
  value: ['email', 'push'],
  name: 'channels',
};

const horizontalPlay = async ({
  args,
  canvasElement,
}: {
  args: any;
  canvasElement: HTMLElement;
}) => {
  const boxes = canvasElement.querySelectorAll<HTMLInputElement>('[data-part="input"]');
  expect(boxes).toHaveLength(4);
  // One row: the second option sits beside the first, not under it.
  const a = boxes[0]!.getBoundingClientRect();
  const b = boxes[1]!.getBoundingClientRect();
  expect(b.left).toBeGreaterThan(a.left);
  expect(Math.abs(b.top - a.top)).toBeLessThan(2);
  await userEvent.click(boxes[1]!);
  expect(args.onEmptyTortillaCheckboxGroupChange).toHaveBeenCalledOnce();
};

export const TailwindHorizontal: Story = {
  name: 'Tailwind — Horizontal',
  parameters: { tailwind: true },
  args: {
    ...HORIZONTAL_ARGS,
    outerClass: 'm-0 min-w-0 border-0 p-0',
    legendClass: 'mb-2 p-0 text-sm font-semibold text-fg',
    itemsClass: 'flex flex-wrap gap-x-6 gap-y-3',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'mt-1.5 block text-xs text-danger-fg',
  },
  render: (args) =>
    renderChannels(
      args,
      (c) => html`
        <empty-tortilla-checkbox
          value=${c.value}
          label=${c.label}
          field-class="flex items-center gap-2"
          input-class=${`${TW_BOX} ${TW_BOX_FOCUS}`}
          label-class="text-sm text-fg data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled"
        ></empty-tortilla-checkbox>
      `,
    ),
  play: inTestRunner(horizontalPlay),
};

export const CSSHorizontal: Story = {
  name: 'CSS — Horizontal',
  parameters: { tailwind: false },
  args: { ...HORIZONTAL_ARGS, outerClass: 'cbg-row' },
  render: (args) => html`
    <style>
      /* The fieldset without a frame: the browser's groove border, margin, padding and
         min-content floor all come off. */
      .cbg-row {
        min-inline-size: 0;
        margin: 0;
        padding: 0;
        border: 0;
      }
      .cbg-row legend {
        margin-block-end: 8px;
        padding: 0;
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      /* The row: wraps rather than overflowing at narrow widths. */
      .cbg-row [data-part='items'] {
        display: flex;
        flex-wrap: wrap;
        gap: 12px 24px;
      }
      .cbg-row [data-part='field'] {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      /* The box is the native input with its own look switched off; checked, indeterminate,
         invalid and disabled are read from the input itself. */
      .cbg-row [data-part='input'] {
        position: relative;
        display: grid;
        place-content: center;
        box-sizing: border-box;
        inline-size: 16px;
        block-size: 16px;
        flex-shrink: 0;
        margin: 0;
        padding: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-surface);
        color: var(--demo-on-accent);
        appearance: none;
        cursor: pointer;
      }
      /* The mark: two borders of a small box turned 45 degrees. */
      .cbg-row [data-part='input']::before {
        content: '';
        box-sizing: border-box;
        inline-size: 6px;
        block-size: 10px;
        border: solid currentColor;
        border-width: 0 2px 2px 0;
        translate: 0 -1px;
        rotate: 45deg;
        opacity: 0;
      }
      /* The touch target: 28px around a box that stays 16px. */
      .cbg-row [data-part='input']::after {
        content: '';
        position: absolute;
        inset: -6px;
      }
      .cbg-row [data-part='input']:checked,
      .cbg-row [data-part='input']:indeterminate {
        border-color: var(--demo-accent);
        background: var(--demo-accent);
      }
      .cbg-row [data-part='input']:checked::before {
        opacity: 1;
      }
      .cbg-row [data-part='input']:indeterminate::before {
        inline-size: 8px;
        block-size: 0;
        border-width: 0 0 2px;
        translate: none;
        rotate: none;
        opacity: 1;
      }
      .cbg-row [data-part='input'][aria-invalid='true'] {
        border-color: var(--demo-danger);
        color: var(--demo-on-danger);
      }
      .cbg-row [data-part='input'][aria-invalid='true']:checked,
      .cbg-row [data-part='input'][aria-invalid='true']:indeterminate {
        background: var(--demo-danger);
      }
      .cbg-row [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .cbg-row [data-part='input']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .cbg-row label {
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .cbg-row label[data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .cbg-row > [data-part='helper'],
      .cbg-row > [data-part='error'] {
        display: block;
        margin-block-start: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .cbg-row > [data-part='error'] {
        color: var(--demo-danger-fg);
      }
    </style>
    ${renderChannels(
      args,
      (c) =>
        html`<empty-tortilla-checkbox value=${c.value} label=${c.label}></empty-tortilla-checkbox>`,
    )}
  `,
  play: inTestRunner(horizontalPlay),
};
