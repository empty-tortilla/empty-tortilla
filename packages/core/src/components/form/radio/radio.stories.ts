import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, within } from 'storybook/test';
import { inTestRunner, themeColor } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Radio',
  component: 'empty-tortilla-radio',
  tags: ['autodocs'],
  args: {
    disabled: false,
    label: 'Option A',
    readonly: false,
    required: false,
    requiredMessage: 'Select an option',
    value: 'a',
    onEmptyTortillaRadioChange: fn(),
    onEmptyTortillaRadioFocus: fn(),
    onEmptyTortillaRadioBlur: fn(),
    onEmptyTortillaRadioGroupChange: fn(),
  },
  argTypes: {
    label: { control: 'text' },
    value: { control: 'text' },
    checked: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    required: { control: 'boolean' },
    defaultChecked: { control: 'boolean' },
    requiredMessage: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    name: { control: 'text' },
    inputId: { control: 'text' },
    ariaLabel: { control: 'text' },
    outerClass: { control: 'text' },
    fieldClass: { control: 'text' },
    inputClass: { control: 'text' },
    labelClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/**
 * The circle of the `Tailwind — …` story, drawn on the native input itself (`appearance-none`),
 * so checked and disabled come from the input's own state:
 * - the circle: the theme's control edge on the surface, the accent once checked;
 * - `before:` the dot — a small box whose border fills it, so it survives forced colours;
 * - `after:` the touch target, grown to 28px around a circle that stays 16px.
 */
const TW_RADIO = [
  'relative grid size-4 shrink-0 cursor-pointer appearance-none place-content-center rounded-full border border-line-strong bg-surface text-on-accent',
  'before:size-1.5 before:rounded-full before:border-[3px] before:border-current before:opacity-0',
  'after:absolute after:-inset-1.5',
  'checked:border-accent checked:bg-accent checked:before:opacity-100',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  'disabled:cursor-not-allowed disabled:opacity-50',
].join(' ');

export const Default: Story = {
  args: { label: 'Option A', value: 'a' },
  render: (args) => html`
    <empty-tortilla-radio
      .label=${args.label ?? 'Option A'}
      .value=${args.value ?? 'a'}
      ?checked=${Boolean(args.checked)}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?required=${Boolean(args.required)}
      .defaultChecked=${args.defaultChecked}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      .ariaLabelledby=${args.ariaLabelledby}
      .name=${args.name}
      .inputId=${args.inputId}
      .ariaLabel=${args.ariaLabel}
      .outerClass=${args.outerClass}
      .fieldClass=${args.fieldClass}
      .inputClass=${args.inputClass}
      .labelClass=${args.labelClass}
      @emptyTortillaRadioChange="${args.onEmptyTortillaRadioChange}"
      @emptyTortillaRadioFocus="${args.onEmptyTortillaRadioFocus}"
      @emptyTortillaRadioBlur="${args.onEmptyTortillaRadioBlur}"
    ></empty-tortilla-radio>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('radio'));
    expect(args.onEmptyTortillaRadioChange).toHaveBeenCalledOnce();
  }),
};

export const Checked: Story = {
  args: { label: 'Option A', value: 'a', checked: true },
  render: (args) => html`
    <empty-tortilla-radio
      .label=${args.label ?? 'Option A'}
      .value=${args.value ?? 'a'}
      ?checked=${args.checked ?? true}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?required=${Boolean(args.required)}
      .defaultChecked=${args.defaultChecked}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      .ariaLabelledby=${args.ariaLabelledby}
      .name=${args.name}
      .inputId=${args.inputId}
      .ariaLabel=${args.ariaLabel}
      .outerClass=${args.outerClass}
      .fieldClass=${args.fieldClass}
      .inputClass=${args.inputClass}
      .labelClass=${args.labelClass}
      @emptyTortillaRadioChange="${args.onEmptyTortillaRadioChange}"
      @emptyTortillaRadioFocus="${args.onEmptyTortillaRadioFocus}"
      @emptyTortillaRadioBlur="${args.onEmptyTortillaRadioBlur}"
    ></empty-tortilla-radio>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('radio')).toBeChecked();
  }),
};

export const Disabled: Story = {
  args: { label: 'Option A', value: 'a', disabled: true },
  render: (args) => html`
    <empty-tortilla-radio
      .label=${args.label ?? 'Option A'}
      .value=${args.value ?? 'a'}
      ?checked=${Boolean(args.checked)}
      ?disabled=${args.disabled ?? true}
      ?readonly=${Boolean(args.readonly)}
      ?required=${Boolean(args.required)}
      .defaultChecked=${args.defaultChecked}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      .ariaLabelledby=${args.ariaLabelledby}
      .name=${args.name}
      .inputId=${args.inputId}
      .ariaLabel=${args.ariaLabel}
      .outerClass=${args.outerClass}
      .fieldClass=${args.fieldClass}
      .inputClass=${args.inputClass}
      .labelClass=${args.labelClass}
      @emptyTortillaRadioChange="${args.onEmptyTortillaRadioChange}"
      @emptyTortillaRadioFocus="${args.onEmptyTortillaRadioFocus}"
      @emptyTortillaRadioBlur="${args.onEmptyTortillaRadioBlur}"
    ></empty-tortilla-radio>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('radio')).toBeDisabled();
  }),
};

/** Read-only, not disabled: the radio stays focusable and announces "checked", but clicking it changes nothing. */
export const Readonly: Story = {
  args: { label: 'Option A', value: 'a', readonly: true, checked: true },
  render: (args) => html`
    <empty-tortilla-radio
      .label=${args.label ?? 'Option A'}
      .value=${args.value ?? 'a'}
      ?checked=${Boolean(args.checked)}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${args.readonly ?? true}
      ?required=${Boolean(args.required)}
      .defaultChecked=${args.defaultChecked}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      .ariaLabelledby=${args.ariaLabelledby}
      .name=${args.name}
      .inputId=${args.inputId}
      .ariaLabel=${args.ariaLabel}
      .outerClass=${args.outerClass}
      .fieldClass=${args.fieldClass}
      .inputClass=${args.inputClass}
      .labelClass=${args.labelClass}
      @emptyTortillaRadioChange="${args.onEmptyTortillaRadioChange}"
      @emptyTortillaRadioFocus="${args.onEmptyTortillaRadioFocus}"
      @emptyTortillaRadioBlur="${args.onEmptyTortillaRadioBlur}"
    ></empty-tortilla-radio>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-radio')!;
    // Read-only is not disabled: the value is locked, the control is not switched off.
    expect(host).toHaveAttribute('readonly');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
  }),
};

/**
 * Two standalone radios of one set: they share a `name`, as native radios must (unnamed, each
 * radio is a set of its own, and both could be checked at once). The `name` control renames
 * both, so they stay one set.
 */
export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  // Gallery story: 2 instances for comparison. The first is bound to args so
  // Controls has a real effect; the second stays fixed as visual context, in the same set.
  args: {
    name: 'tw-demo',
    label: 'Option A',
    value: 'a',
    checked: true,
    outerClass: 'flex',
    fieldClass: 'flex items-center gap-2',
    inputClass: TW_RADIO,
    labelClass: 'text-sm text-fg',
  },
  render: (args) => html`
    <div class="flex flex-col gap-2">
      <empty-tortilla-radio
        .label=${args.label ?? 'Option A'}
        .value=${args.value ?? 'a'}
        ?checked=${args.checked ?? true}
        ?disabled=${Boolean(args.disabled)}
        ?readonly=${Boolean(args.readonly)}
        ?required=${Boolean(args.required)}
        .defaultChecked=${args.defaultChecked}
        .requiredMessage=${args.requiredMessage ?? 'Select an option'}
        .ariaLabelledby=${args.ariaLabelledby}
        .name=${args.name ?? 'tw-demo'}
        .inputId=${args.inputId}
        .ariaLabel=${args.ariaLabel}
        .outerClass=${args.outerClass ?? 'flex'}
        .fieldClass=${args.fieldClass ?? 'flex items-center gap-2'}
        .inputClass=${args.inputClass ?? TW_RADIO}
        .labelClass=${args.labelClass ?? 'text-sm text-fg'}
        @emptyTortillaRadioChange="${args.onEmptyTortillaRadioChange}"
        @emptyTortillaRadioFocus="${args.onEmptyTortillaRadioFocus}"
        @emptyTortillaRadioBlur="${args.onEmptyTortillaRadioBlur}"
      ></empty-tortilla-radio>
      <empty-tortilla-radio
        label="Option B"
        value="b"
        .name=${args.name ?? 'tw-demo'}
        outer-class="flex"
        field-class="flex items-center gap-2"
        input-class=${TW_RADIO}
        label-class="text-sm text-fg"
        @emptyTortillaRadioChange="${args.onEmptyTortillaRadioChange}"
        @emptyTortillaRadioFocus="${args.onEmptyTortillaRadioFocus}"
        @emptyTortillaRadioBlur="${args.onEmptyTortillaRadioBlur}"
      ></empty-tortilla-radio>
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const radios = canvas.getAllByRole('radio');
    expect(radios[0]).toBeChecked();
    await userEvent.click(radios[1]!);
    expect(args.onEmptyTortillaRadioChange).toHaveBeenCalledOnce();
    // One set: picking B unchecks A.
    expect(radios[1]).toBeChecked();
    expect(radios[0]).not.toBeChecked();
  }),
};

// ── Styled: CSS counterpart of `Tailwind — Styled` ─────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: {
    name: 'css-demo',
    label: 'Option A',
    value: 'a',
    checked: true,
    outerClass: 'radio-demo',
  },
  render: (args) => html`
    <style>
      .radio-stack {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .radio-demo [data-part='field'] {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      /* The circle is the native input with its own look switched off; checked and
         disabled are read from the input itself. */
      .radio-demo [data-part='input'] {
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
        border-radius: 9999px;
        background: var(--demo-surface);
        color: var(--demo-on-accent);
        accent-color: var(--demo-accent);
        appearance: none;
        cursor: pointer;
      }
      /* The dot: a small box whose border fills it, so it survives forced colours. */
      .radio-demo [data-part='input']::before {
        content: '';
        box-sizing: border-box;
        inline-size: 6px;
        block-size: 6px;
        border: 3px solid currentColor;
        border-radius: 9999px;
        opacity: 0;
      }
      /* The touch target: 28px around a circle that stays 16px. */
      .radio-demo [data-part='input']::after {
        content: '';
        position: absolute;
        inset: -6px;
      }
      .radio-demo [data-part='input']:checked {
        border-color: var(--demo-accent);
        background: var(--demo-accent);
      }
      .radio-demo [data-part='input']:checked::before {
        opacity: 1;
      }
      .radio-demo [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .radio-demo [data-part='input']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .radio-demo [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
    </style>
    <div class="radio-stack">
      <empty-tortilla-radio
        .label=${args.label}
        .value=${args.value}
        ?checked=${Boolean(args.checked)}
        ?disabled=${Boolean(args.disabled)}
        ?readonly=${Boolean(args.readonly)}
        ?required=${Boolean(args.required)}
        .defaultChecked=${args.defaultChecked}
        .requiredMessage=${args.requiredMessage ?? 'Select an option'}
        .ariaLabelledby=${args.ariaLabelledby}
        .name=${args.name ?? 'css-demo'}
        .inputId=${args.inputId}
        .ariaLabel=${args.ariaLabel}
        .outerClass=${args.outerClass}
        .fieldClass=${args.fieldClass}
        .inputClass=${args.inputClass}
        .labelClass=${args.labelClass}
        @emptyTortillaRadioChange="${args.onEmptyTortillaRadioChange}"
        @emptyTortillaRadioFocus="${args.onEmptyTortillaRadioFocus}"
        @emptyTortillaRadioBlur="${args.onEmptyTortillaRadioBlur}"
      ></empty-tortilla-radio>
      <empty-tortilla-radio
        label="Option B"
        value="b"
        .name=${args.name ?? 'css-demo'}
        outer-class="radio-demo"
        @emptyTortillaRadioChange="${args.onEmptyTortillaRadioChange}"
      ></empty-tortilla-radio>
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const radios = canvas.getAllByRole('radio');
    expect(radios[0]).toBeChecked();
    // Drawn by the story's rules alone: the checked circle is the theme's accent.
    expect(getComputedStyle(radios[0]!).accentColor).toBe(themeColor('--demo-accent'));
    expect(getComputedStyle(radios[0]!).backgroundColor).toBe(themeColor('--demo-accent'));
    await userEvent.click(radios[1]!);
    expect(args.onEmptyTortillaRadioChange).toHaveBeenCalledOnce();
    // One set: picking B unchecks A.
    expect(radios[1]).toBeChecked();
    expect(radios[0]).not.toBeChecked();
  }),
};

// ── With description ───────────────────────────────────────────────────────
// Each option's `label` slot holds a title and a line of description, so the radio sits at
// the top of a two-line label instead of centred on one. Rendered inside its parent group,
// as a radio is used: the first radio is bound to args (its `label` is the title), the other
// two stay fixed. The group sets every radio's `checked` from its own `value` on load, so the
// group's value follows the bound radio's `checked`. The group stops each radio's own change
// event and emits its own, so the change action is bound on the group.

const descGroupValue = (args: Record<string, any>) =>
  args.checked ? (args.value ?? 'all') : undefined;

const descPlay = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const radios = canvas.getAllByRole('radio');
  expect(radios[0]).toBeChecked();
  // The description is part of the option's label, so it is read with it.
  expect(radios[1]).toHaveAccessibleName(/Mentions only.*Only when someone @-mentions you/);
  await userEvent.click(canvas.getByText('Only when someone @-mentions you.'));
  expect(radios[1]).toBeChecked();
  expect(args.onEmptyTortillaRadioGroupChange).toHaveBeenCalled();
};

const TW_DESC_FIELD = 'flex items-start gap-3';
const TW_DESC_INPUT = `mt-0.5 ${TW_RADIO}`;
const TW_DESC_LABEL = 'block cursor-pointer text-sm';
const twDescLabel = (title: string, description: string) => html`
  <span slot="label" class="flex flex-col gap-0.5">
    <span class="font-medium text-fg">${title}</span>
    <span class="text-xs text-fg-muted">${description}</span>
  </span>
`;

export const TailwindWithDescription: Story = {
  name: 'Tailwind — With description',
  parameters: { tailwind: true },
  args: {
    label: 'All new messages',
    value: 'all',
    checked: true,
    outerClass: 'flex',
    fieldClass: TW_DESC_FIELD,
    inputClass: TW_DESC_INPUT,
    labelClass: TW_DESC_LABEL,
  },
  render: (args) => html`
    <empty-tortilla-radio-group
      label="Email notifications"
      .name=${args.name}
      .value=${descGroupValue(args)}
      outer-class="min-w-0 max-w-96"
      legend-class="mb-1.5 text-sm font-medium text-fg"
      @emptyTortillaRadioGroupChange="${args.onEmptyTortillaRadioGroupChange}"
      items-class="flex flex-col gap-4"
    >
      <empty-tortilla-radio
        .label=${args.label ?? 'All new messages'}
        .value=${args.value ?? 'all'}
        ?checked=${args.checked ?? true}
        ?disabled=${Boolean(args.disabled)}
        ?readonly=${Boolean(args.readonly)}
        ?required=${Boolean(args.required)}
        .defaultChecked=${args.defaultChecked}
        .requiredMessage=${args.requiredMessage ?? 'Select an option'}
        .ariaLabelledby=${args.ariaLabelledby}
        .name=${args.name}
        .inputId=${args.inputId}
        .ariaLabel=${args.ariaLabel}
        .outerClass=${args.outerClass ?? 'flex'}
        .fieldClass=${args.fieldClass ?? TW_DESC_FIELD}
        .inputClass=${args.inputClass ?? TW_DESC_INPUT}
        .labelClass=${args.labelClass ?? TW_DESC_LABEL}
        @emptyTortillaRadioFocus="${args.onEmptyTortillaRadioFocus}"
        @emptyTortillaRadioBlur="${args.onEmptyTortillaRadioBlur}"
      >
        ${twDescLabel(args.label ?? 'All new messages', 'Every message in every channel.')}
      </empty-tortilla-radio>
      <empty-tortilla-radio
        value="mentions"
        outer-class="flex"
        field-class=${TW_DESC_FIELD}
        input-class=${TW_DESC_INPUT}
        label-class=${TW_DESC_LABEL}
      >
        ${twDescLabel('Mentions only', 'Only when someone @-mentions you.')}
      </empty-tortilla-radio>
      <empty-tortilla-radio
        value="none"
        outer-class="flex"
        field-class=${TW_DESC_FIELD}
        input-class=${TW_DESC_INPUT}
        label-class=${TW_DESC_LABEL}
      >
        ${twDescLabel('Nothing', 'Check the app when it suits you.')}
      </empty-tortilla-radio>
    </empty-tortilla-radio-group>
  `,
  play: inTestRunner(descPlay),
};

const cssDescLabel = (title: string, description: string) => html`
  <span slot="label" class="radio-desc-text">
    <span class="radio-desc-title">${title}</span>
    <span class="radio-desc-hint">${description}</span>
  </span>
`;

export const CSSWithDescription: Story = {
  name: 'CSS — With description',
  parameters: { tailwind: false },
  args: {
    label: 'All new messages',
    value: 'all',
    checked: true,
  },
  render: (args) => html`
    <style>
      /* The group is a <fieldset>: with no Tailwind preflight it brings its own margin,
         padding, border and min-content width, and its legend its own padding. */
      .radio-desc fieldset {
        box-sizing: border-box;
        min-inline-size: 0;
        max-inline-size: 384px;
        margin: 0;
        padding: 0;
        border: 0;
        line-height: 1.5;
      }
      .radio-desc legend {
        margin-block-end: 6px;
        padding: 0;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .radio-desc [data-part='items'] {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .radio-desc [data-part='field'] {
        display: flex;
        align-items: flex-start;
        gap: 12px;
      }
      /* The circle, as in CSS — Styled, nudged down to the title's first line. */
      .radio-desc [data-part='input'] {
        position: relative;
        display: grid;
        place-content: center;
        box-sizing: border-box;
        inline-size: 16px;
        block-size: 16px;
        flex-shrink: 0;
        margin: 2px 0 0;
        padding: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: 9999px;
        background: var(--demo-surface);
        color: var(--demo-on-accent);
        appearance: none;
        cursor: pointer;
      }
      .radio-desc [data-part='input']::before {
        content: '';
        box-sizing: border-box;
        inline-size: 6px;
        block-size: 6px;
        border: 3px solid currentColor;
        border-radius: 9999px;
        opacity: 0;
      }
      .radio-desc [data-part='input']::after {
        content: '';
        position: absolute;
        inset: -6px;
      }
      .radio-desc [data-part='input']:checked {
        border-color: var(--demo-accent);
        background: var(--demo-accent);
      }
      .radio-desc [data-part='input']:checked::before {
        opacity: 1;
      }
      .radio-desc [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .radio-desc [data-part='input']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .radio-desc label[data-empty-tortilla-component-name='label'] {
        display: block;
        font-size: 14px;
        line-height: 20px;
        cursor: pointer;
      }
      .radio-desc .radio-desc-text {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .radio-desc .radio-desc-title {
        font-weight: 500;
        color: var(--demo-fg);
      }
      .radio-desc .radio-desc-hint {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-muted);
      }
    </style>
    <div class="radio-desc">
      <empty-tortilla-radio-group
        label="Email notifications"
        .name=${args.name}
        .value=${descGroupValue(args)}
        @emptyTortillaRadioGroupChange="${args.onEmptyTortillaRadioGroupChange}"
      >
        <empty-tortilla-radio
          .label=${args.label}
          .value=${args.value}
          ?checked=${Boolean(args.checked)}
          ?disabled=${Boolean(args.disabled)}
          ?readonly=${Boolean(args.readonly)}
          ?required=${Boolean(args.required)}
          .defaultChecked=${args.defaultChecked}
          .requiredMessage=${args.requiredMessage ?? 'Select an option'}
          .ariaLabelledby=${args.ariaLabelledby}
          .name=${args.name}
          .inputId=${args.inputId}
          .ariaLabel=${args.ariaLabel}
          .outerClass=${args.outerClass}
          .fieldClass=${args.fieldClass}
          .inputClass=${args.inputClass}
          .labelClass=${args.labelClass}
          @emptyTortillaRadioFocus="${args.onEmptyTortillaRadioFocus}"
          @emptyTortillaRadioBlur="${args.onEmptyTortillaRadioBlur}"
        >
          ${cssDescLabel(args.label ?? 'All new messages', 'Every message in every channel.')}
        </empty-tortilla-radio>
        <empty-tortilla-radio value="mentions">
          ${cssDescLabel('Mentions only', 'Only when someone @-mentions you.')}
        </empty-tortilla-radio>
        <empty-tortilla-radio value="none">
          ${cssDescLabel('Nothing', 'Check the app when it suits you.')}
        </empty-tortilla-radio>
      </empty-tortilla-radio-group>
    </div>
  `,
  play: inTestRunner(descPlay),
};
