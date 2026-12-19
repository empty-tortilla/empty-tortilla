import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { ref } from 'lit/directives/ref.js';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/RadioGroup',
  component: 'empty-tortilla-radio-group',
  tags: ['autodocs'],
  args: {
    errorLive: 'polite',
    disabled: false,
    invalid: false,
    label: 'Pick a plan',
    readonly: false,
    required: false,
    requiredMessage: 'Select an option',
    onEmptyTortillaRadioGroupChange: fn(),
  },
  argTypes: {
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    label: { control: 'text' },
    value: { control: 'text' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    required: { control: 'boolean' },
    defaultValue: { control: 'text' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    requiredMessage: { control: 'text' },
    name: { control: 'text' },
    invalid: { control: 'boolean' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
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
 * The radio of the `Tailwind — …` stories (the same circle as `Form/Radio`), drawn on the
 * native input itself (`appearance-none`), so checked and disabled come from the input:
 * - the circle: the theme's control edge on the surface, the accent once checked;
 * - `before:` the dot — a small box whose border fills it, so it survives forced colours;
 * - `after:` the touch target, grown to 28px around a circle that stays 16px.
 */
const TW_RADIO_CIRCLE = [
  'relative grid size-4 shrink-0 cursor-pointer appearance-none place-content-center rounded-full border border-line-strong bg-surface text-on-accent',
  'before:size-1.5 before:rounded-full before:border-[3px] before:border-current before:opacity-0',
  'after:absolute after:-inset-1.5',
  'checked:border-accent checked:bg-accent checked:before:opacity-100',
  'disabled:cursor-not-allowed disabled:opacity-50',
].join(' ');
const TW_RADIO = `${TW_RADIO_CIRCLE} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`;

/**
 * The legend of a bordered group: a `<fieldset>` draws its first legend across its top border,
 * so the card's legend is floated, which makes it an ordinary first item inside the card
 * (a flex item here, so the group's gap spaces it like a field's label).
 */
const TW_CARD_LEGEND = 'float-left w-full text-sm font-medium text-fg';

/** The helper part is always rendered; empty, it must not take a gap of the card. */
const TW_NO_EMPTY_HELPER = '[&>[data-part=helper]:empty]:hidden';

/**
 * The radio of the `CSS — …` stories: the same circle as `TW_RADIO`, scoped to the two
 * stories' groups so nothing leaks on the docs page.
 */
const CSS_RADIO = html`
  <style>
    :is(.rg-demo, .rdc-group, .rgh-group) [data-part='input'] {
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
      appearance: none;
      cursor: pointer;
    }
    :is(.rg-demo, .rdc-group, .rgh-group) [data-part='input']::before {
      content: '';
      box-sizing: border-box;
      inline-size: 6px;
      block-size: 6px;
      border: 3px solid currentColor;
      border-radius: 9999px;
      opacity: 0;
    }
    :is(.rg-demo, .rdc-group, .rgh-group) [data-part='input']::after {
      content: '';
      position: absolute;
      inset: -6px;
    }
    :is(.rg-demo, .rdc-group, .rgh-group) [data-part='input']:checked {
      border-color: var(--demo-accent);
      background: var(--demo-accent);
    }
    :is(.rg-demo, .rdc-group, .rgh-group) [data-part='input']:checked::before {
      opacity: 1;
    }
    :is(.rg-demo, .rdc-group, .rgh-group) [data-part='input']:focus-visible {
      outline: 2px solid var(--demo-ring);
      outline-offset: 2px;
    }
    :is(.rg-demo, .rdc-group, .rgh-group) [data-part='input']:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  </style>
`;

export const Default: Story = {
  args: { label: 'Pick a plan' },
  render: (args) => html`
    <empty-tortilla-radio-group
      .errorLive=${args.errorLive ?? 'polite'}
      .label=${args.label ?? 'Pick a plan'}
      .value=${args.value}
      .name=${args.name}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?required=${Boolean(args.required)}
      .defaultValue=${args.defaultValue}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      ?invalid=${Boolean(args.invalid)}
      .outerClass=${args.outerClass}
      .legendClass=${args.legendClass}
      .itemsClass=${args.itemsClass}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      @emptyTortillaRadioGroupChange="${args.onEmptyTortillaRadioGroupChange}"
    >
      <empty-tortilla-radio value="free" label="Free"></empty-tortilla-radio>
      <empty-tortilla-radio value="pro" label="Pro"></empty-tortilla-radio>
      <empty-tortilla-radio value="enterprise" label="Enterprise"></empty-tortilla-radio>
    </empty-tortilla-radio-group>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    // radios in order: Free(0), Pro(1), Enterprise(2)
    const radios = canvasElement.querySelectorAll<HTMLInputElement>('[data-part="input"]');
    await userEvent.click(radios[1]); // Pro
    expect(args.onEmptyTortillaRadioGroupChange).toHaveBeenCalledOnce();
  }),
};

export const WithDefaultValue: Story = {
  name: 'With pre-selected value',
  args: { label: 'Pick a plan', value: 'pro' },
  render: (args) => html`
    <empty-tortilla-radio-group
      .errorLive=${args.errorLive ?? 'polite'}
      .label=${args.label ?? 'Pick a plan'}
      .value=${args.value ?? 'pro'}
      .name=${args.name}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?required=${Boolean(args.required)}
      .defaultValue=${args.defaultValue}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      ?invalid=${Boolean(args.invalid)}
      .outerClass=${args.outerClass}
      .legendClass=${args.legendClass}
      .itemsClass=${args.itemsClass}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      @emptyTortillaRadioGroupChange="${args.onEmptyTortillaRadioGroupChange}"
    >
      <empty-tortilla-radio value="free" label="Free"></empty-tortilla-radio>
      <empty-tortilla-radio value="pro" label="Pro"></empty-tortilla-radio>
      <empty-tortilla-radio value="enterprise" label="Enterprise"></empty-tortilla-radio>
    </empty-tortilla-radio-group>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    // radios in order: Free(0), Pro(1), Enterprise(2)
    const radios = canvasElement.querySelectorAll<HTMLInputElement>('[data-part="input"]');
    expect(radios[1]).toBeChecked(); // Pro
  }),
};

export const Disabled: Story = {
  args: { label: 'Pick a plan', disabled: true },
  render: (args) => html`
    <empty-tortilla-radio-group
      .errorLive=${args.errorLive ?? 'polite'}
      .label=${args.label ?? 'Pick a plan'}
      .value=${args.value}
      .name=${args.name}
      ?disabled=${args.disabled ?? true}
      ?readonly=${Boolean(args.readonly)}
      ?required=${Boolean(args.required)}
      .defaultValue=${args.defaultValue}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      ?invalid=${Boolean(args.invalid)}
      .outerClass=${args.outerClass}
      .legendClass=${args.legendClass}
      .itemsClass=${args.itemsClass}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      @emptyTortillaRadioGroupChange="${args.onEmptyTortillaRadioGroupChange}"
    >
      <empty-tortilla-radio value="free" label="Free"></empty-tortilla-radio>
      <empty-tortilla-radio value="pro" label="Pro" checked></empty-tortilla-radio>
      <empty-tortilla-radio value="enterprise" label="Enterprise"></empty-tortilla-radio>
    </empty-tortilla-radio-group>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getAllByRole('radio').forEach((radio) => {
      expect(radio).toBeDisabled();
    });
  }),
};

/** Read-only, not disabled: the radios stay focusable and can be read, but "Pro" stays selected. */
export const Readonly: Story = {
  args: { label: 'Pick a plan', readonly: true, value: 'pro' },
  render: (args) => html`
    <empty-tortilla-radio-group
      .errorLive=${args.errorLive ?? 'polite'}
      .label=${args.label ?? 'Pick a plan'}
      .value=${args.value}
      .name=${args.name}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${args.readonly ?? true}
      ?required=${Boolean(args.required)}
      .defaultValue=${args.defaultValue}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      ?invalid=${Boolean(args.invalid)}
      .outerClass=${args.outerClass}
      .legendClass=${args.legendClass}
      .itemsClass=${args.itemsClass}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      @emptyTortillaRadioGroupChange="${args.onEmptyTortillaRadioGroupChange}"
    >
      <empty-tortilla-radio value="free" label="Free"></empty-tortilla-radio>
      <empty-tortilla-radio value="pro" label="Pro" checked></empty-tortilla-radio>
      <empty-tortilla-radio value="enterprise" label="Enterprise"></empty-tortilla-radio>
    </empty-tortilla-radio-group>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-radio-group')!;
    // Read-only is not disabled: the value is locked, the control is not switched off.
    expect(host).toHaveAttribute('readonly');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
  }),
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Pick a plan',
    value: 'pro',
    outerClass: `flex flex-col gap-1.5 rounded-lg border border-line p-4 ${TW_NO_EMPTY_HELPER}`,
    legendClass: TW_CARD_LEGEND,
    itemsClass: 'flex flex-col gap-2',
  },
  render: (args) => html`
    <empty-tortilla-radio-group
      .errorLive=${args.errorLive ?? 'polite'}
      .label=${args.label ?? 'Pick a plan'}
      .value=${args.value ?? 'pro'}
      .name=${args.name}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?required=${Boolean(args.required)}
      .defaultValue=${args.defaultValue}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      ?invalid=${Boolean(args.invalid)}
      .outerClass=${args.outerClass ??
      `flex flex-col gap-1.5 rounded-lg border border-line p-4 ${TW_NO_EMPTY_HELPER}`}
      .legendClass=${args.legendClass ?? TW_CARD_LEGEND}
      .itemsClass=${args.itemsClass ?? 'flex flex-col gap-2'}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      @emptyTortillaRadioGroupChange="${args.onEmptyTortillaRadioGroupChange}"
    >
      <empty-tortilla-radio
        value="free"
        label="Free"
        outer-class="flex"
        field-class="flex items-center gap-2"
        input-class=${TW_RADIO}
        label-class="text-sm text-fg"
      ></empty-tortilla-radio>
      <empty-tortilla-radio
        value="pro"
        label="Pro"
        outer-class="flex"
        field-class="flex items-center gap-2"
        input-class=${TW_RADIO}
        label-class="text-sm text-fg"
      ></empty-tortilla-radio>
      <empty-tortilla-radio
        value="enterprise"
        label="Enterprise"
        outer-class="flex"
        field-class="flex items-center gap-2"
        input-class=${TW_RADIO}
        label-class="text-sm text-fg"
      ></empty-tortilla-radio>
    </empty-tortilla-radio-group>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    // radios in order: Free(0), Pro(1), Enterprise(2)
    const radios = canvasElement.querySelectorAll<HTMLInputElement>('[data-part="input"]');
    expect(radios[1]).toBeChecked(); // Pro
    await userEvent.click(radios[2]); // Enterprise
    expect(args.onEmptyTortillaRadioGroupChange).toHaveBeenCalledOnce();
  }),
};

// ── Styled: CSS counterpart of `Tailwind — Styled` ─────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { label: 'Pick a plan', value: 'pro', outerClass: 'rg-demo' },
  render: (args) => html`
    ${CSS_RADIO}
    <style>
      /* The group is a <fieldset>: with no Tailwind preflight it brings its own margin,
         padding and min-content width, and its legend its own padding. */
      .rg-demo {
        display: flex;
        flex-direction: column;
        gap: 6px;
        box-sizing: border-box;
        min-inline-size: 0;
        margin: 0;
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
      }
      /* Floated, the legend is an ordinary first item inside the card instead of sitting
         across its top border. */
      .rg-demo legend {
        float: left;
        inline-size: 100%;
        padding: 0;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      /* The helper part is always rendered; empty, it must not take a gap of the card. */
      .rg-demo > [data-part='helper']:empty {
        display: none;
      }
      .rg-demo [data-part='items'] {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .rg-demo [data-part='field'] {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .rg-demo [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
    </style>
    <empty-tortilla-radio-group
      .errorLive=${args.errorLive ?? 'polite'}
      .label=${args.label}
      .value=${args.value}
      .name=${args.name}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?required=${Boolean(args.required)}
      .defaultValue=${args.defaultValue}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      ?invalid=${Boolean(args.invalid)}
      .outerClass=${args.outerClass}
      .legendClass=${args.legendClass}
      .itemsClass=${args.itemsClass}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      @emptyTortillaRadioGroupChange="${args.onEmptyTortillaRadioGroupChange}"
    >
      <empty-tortilla-radio value="free" label="Free"></empty-tortilla-radio>
      <empty-tortilla-radio value="pro" label="Pro"></empty-tortilla-radio>
      <empty-tortilla-radio value="enterprise" label="Enterprise"></empty-tortilla-radio>
    </empty-tortilla-radio-group>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const radios = canvasElement.querySelectorAll<HTMLInputElement>('[data-part="input"]');
    expect(radios[1]).toBeChecked();
    await userEvent.click(radios[2]!);
    expect(args.onEmptyTortillaRadioGroupChange).toHaveBeenCalledOnce();
  }),
};

// ── Cards ───────────────────────────────────────────────────────────────────
// A "radio card" is this group with each option's field styled as a card: the label's `::before`
// covers the card, so a click anywhere on it checks the radio, and `:has(:checked)` (Tailwind
// `has-checked:`) draws the selected state from the native input — no state of its own, no
// new component. Both variants draw the radio's own circle on the native input.

/** Clicks the card's padding, away from the control and the text, and expects the check. */
const cardsPlay = async ({ args, canvasElement }: { args: any; canvasElement: HTMLElement }) => {
  const inputs = canvasElement.querySelectorAll<HTMLInputElement>('[data-part="input"]');
  const cards = canvasElement.querySelectorAll<HTMLElement>('[data-part="field"]');
  expect(inputs).toHaveLength(3);
  // user-event does not hit-test: find what is really under the card's padding and click it.
  const box = cards[2].getBoundingClientRect();
  const under = document.elementFromPoint(box.right - 8, box.bottom - 4) as HTMLElement;
  expect(under).not.toBe(inputs[2]);
  await userEvent.click(under);
  await waitFor(() => expect(inputs[2]).toBeChecked());
  expect(args.onEmptyTortillaRadioGroupChange).toHaveBeenCalled();
};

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

/**
 * The card of `Tailwind — Cards`: a card on the surface whose edge is the theme's control
 * edge (the card is the hit area). Selected adds the accent edge, a second accent ring and
 * the accent tint on top of the radio's own dot; focus is the outline on the whole card.
 */
const TW_CARD =
  'relative flex items-start gap-3 rounded-lg border border-line-strong bg-surface px-4 py-3 cursor-pointer motion-safe:transition hover:not-has-checked:border-fg-subtle has-checked:border-accent has-checked:bg-accent-soft has-checked:ring-1 has-checked:ring-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring';
/** The card draws the focus ring, so the circle inside it draws none of its own. */
const TW_CARD_RADIO = `mt-0.5 ${TW_RADIO_CIRCLE} focus-visible:outline-none`;
/**
 * The label covers the whole card (`before:`), and draws the option's hint on a line of its
 * own (`after:`). A block, not a flex column: the label's empty start and end parts would
 * each take a gap and push the title off the circle's line.
 */
const TW_CARD_LABEL =
  "block text-sm font-medium text-fg before:absolute before:inset-0 before:cursor-pointer before:content-[''] after:mt-0.5 after:block after:text-xs after:font-normal after:text-fg-muted after:content-[attr(data-hint)]";

export const TailwindCards: Story = {
  name: 'Tailwind — Cards',
  parameters: { tailwind: true },
  args: {
    label: 'Plan',
    outerClass: 'w-96 min-w-0 max-w-full',
    legendClass: 'mb-1.5 text-sm font-medium text-fg',
    itemsClass: 'grid gap-3',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle empty:hidden',
  },
  render: (args) => html`
    <empty-tortilla-radio-group
      .errorLive=${args.errorLive ?? 'polite'}
      ${ref(copyCardHints)}
      .label=${args.label ?? 'Plan'}
      .value=${args.value ?? 'team'}
      .name=${args.name}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?invalid=${Boolean(args.invalid)}
      ?required=${Boolean(args.required)}
      .defaultValue=${args.defaultValue}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      .outerClass=${args.outerClass}
      .legendClass=${args.legendClass}
      .itemsClass=${args.itemsClass}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      @emptyTortillaRadioGroupChange="${args.onEmptyTortillaRadioGroupChange}"
    >
      <empty-tortilla-radio
        value="starter"
        label="Starter"
        outer-class="contents"
        field-class=${TW_CARD}
        input-class=${TW_CARD_RADIO}
        label-class=${TW_CARD_LABEL}
        data-hint="1 project · 2 GB"
      ></empty-tortilla-radio>
      <empty-tortilla-radio
        value="team"
        label="Team"
        outer-class="contents"
        field-class=${TW_CARD}
        input-class=${TW_CARD_RADIO}
        label-class=${TW_CARD_LABEL}
        data-hint="Unlimited projects · 100 GB"
      ></empty-tortilla-radio>
      <empty-tortilla-radio
        value="business"
        label="Business"
        outer-class="contents"
        field-class=${TW_CARD}
        input-class=${TW_CARD_RADIO}
        label-class=${TW_CARD_LABEL}
        data-hint="SSO · audit log · 1 TB"
      ></empty-tortilla-radio>
    </empty-tortilla-radio-group>
  `,
  play: inTestRunner(cardsPlay),
};

export const CSSCards: Story = {
  name: 'CSS — Cards',
  parameters: { tailwind: false },
  args: {
    label: 'Plan',
    outerClass: 'rdc-group',
    legendClass: 'rdc-legend',
    itemsClass: 'rdc-items',
  },
  render: (args) => html`
    ${CSS_RADIO}
    <style>
      .rdc-group {
        width: 384px;
        /* The group is a <fieldset> (min-content by default): let it shrink at 320 px. With
           no Tailwind preflight it also brings its own margin, padding and border. */
        box-sizing: border-box;
        min-inline-size: 0;
        max-inline-size: 100%;
        margin: 0;
        padding: 0;
        border: 0;
      }
      .rdc-legend {
        margin-block-end: 6px;
        padding: 0;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .rdc-items {
        display: grid;
        gap: 12px;
      }
      .rdc-item {
        display: contents;
      }
      /* The card is the option's field: label and input share one bordered box, and the
         card (the hit area) takes the theme's control edge. */
      .rdc-card {
        position: relative;
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 12px 16px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        cursor: pointer;
      }
      @media (prefers-reduced-motion: no-preference) {
        .rdc-card {
          transition:
            border-color 0.15s ease,
            background-color 0.15s ease,
            box-shadow 0.15s ease;
        }
      }
      .rdc-card:hover:not(:has(:checked)) {
        border-color: var(--demo-fg-subtle);
      }
      /* Selected: the accent edge, a second accent ring and the tint, on top of the
         radio's own dot. */
      .rdc-card:has(:checked) {
        border-color: var(--demo-accent);
        box-shadow: 0 0 0 1px var(--demo-accent);
        background: var(--demo-accent-soft);
      }
      .rdc-card:has(:focus-visible) {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .rdc-group .rdc-input {
        margin-block-start: 2px;
      }
      /* The card draws the focus ring, so the circle inside it draws none of its own. */
      .rdc-group .rdc-input:focus-visible {
        outline: none;
      }
      /* A block, not a flex column: the label's empty start and end parts would each take
         a gap and push the title off the circle's line. */
      .rdc-label {
        display: block;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      /* The label covers the whole card: a click anywhere checks the radio. */
      .rdc-label::before {
        content: '';
        position: absolute;
        inset: 0;
        cursor: pointer;
      }
      .rdc-label::after {
        content: attr(data-hint);
        display: block;
        margin-block-start: 2px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 400;
        color: var(--demo-fg-muted);
      }
    </style>
    <empty-tortilla-radio-group
      .errorLive=${args.errorLive ?? 'polite'}
      ${ref(copyCardHints)}
      .label=${args.label ?? 'Plan'}
      .value=${args.value ?? 'team'}
      .name=${args.name}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?invalid=${Boolean(args.invalid)}
      ?required=${Boolean(args.required)}
      .defaultValue=${args.defaultValue}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      .outerClass=${args.outerClass}
      .legendClass=${args.legendClass}
      .itemsClass=${args.itemsClass}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      @emptyTortillaRadioGroupChange="${args.onEmptyTortillaRadioGroupChange}"
    >
      <empty-tortilla-radio
        value="starter"
        label="Starter"
        outer-class="rdc-item"
        field-class="rdc-card"
        input-class="rdc-input"
        label-class="rdc-label"
        data-hint="1 project · 2 GB"
      ></empty-tortilla-radio>
      <empty-tortilla-radio
        value="team"
        label="Team"
        outer-class="rdc-item"
        field-class="rdc-card"
        input-class="rdc-input"
        label-class="rdc-label"
        data-hint="Unlimited projects · 100 GB"
      ></empty-tortilla-radio>
      <empty-tortilla-radio
        value="business"
        label="Business"
        outer-class="rdc-item"
        field-class="rdc-card"
        input-class="rdc-input"
        label-class="rdc-label"
        data-hint="SSO · audit log · 1 TB"
      ></empty-tortilla-radio>
    </empty-tortilla-radio-group>
  `,
  play: inTestRunner(async (ctx) => {
    await cardsPlay(ctx);
    // The hint copied onto each label is what the card's ::after draws.
    await waitFor(() =>
      expect(ctx.canvasElement.querySelector('label')).toHaveAttribute(
        'data-hint',
        '1 project · 2 GB',
      ),
    );
  }),
};

// ── Horizontal ──────────────────────────────────────────────────────────────
// Short options side by side, as on a checkout or a settings row. The group has no
// orientation of its own: arrow keys move through the radios in DOM order either way (the
// browser's own radio-group navigation), so the row is the items' layout alone. It wraps
// onto a second line on a narrow screen rather than overflowing.

export const TailwindHorizontal: Story = {
  name: 'Tailwind — Horizontal',
  parameters: { tailwind: true },
  args: {
    label: 'Contact me by',
    value: 'email',
    helperText: 'Only used for updates about this order.',
    outerClass: `flex min-w-0 flex-col gap-1.5 rounded-lg border border-line p-4 ${TW_NO_EMPTY_HELPER}`,
    legendClass: TW_CARD_LEGEND,
    itemsClass: 'flex flex-wrap gap-x-6 gap-y-2',
    helperClass: 'text-xs text-fg-subtle',
  },
  render: (args) => html`
    <empty-tortilla-radio-group
      .errorLive=${args.errorLive ?? 'polite'}
      .label=${args.label ?? 'Contact me by'}
      .value=${args.value ?? 'email'}
      .name=${args.name}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?required=${Boolean(args.required)}
      .defaultValue=${args.defaultValue}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      ?invalid=${Boolean(args.invalid)}
      .outerClass=${args.outerClass}
      .legendClass=${args.legendClass}
      .itemsClass=${args.itemsClass}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      @emptyTortillaRadioGroupChange="${args.onEmptyTortillaRadioGroupChange}"
    >
      <empty-tortilla-radio
        value="email"
        label="Email"
        outer-class="flex"
        field-class="flex items-center gap-2"
        input-class=${TW_RADIO}
        label-class="text-sm text-fg"
      ></empty-tortilla-radio>
      <empty-tortilla-radio
        value="phone"
        label="Phone call"
        outer-class="flex"
        field-class="flex items-center gap-2"
        input-class=${TW_RADIO}
        label-class="text-sm text-fg"
      ></empty-tortilla-radio>
      <empty-tortilla-radio
        value="sms"
        label="Text message"
        outer-class="flex"
        field-class="flex items-center gap-2"
        input-class=${TW_RADIO}
        label-class="text-sm text-fg"
      ></empty-tortilla-radio>
    </empty-tortilla-radio-group>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const radios = canvasElement.querySelectorAll<HTMLInputElement>('[data-part="input"]');
    expect(radios[0]).toBeChecked();
    // One row: the three options share a line at this width.
    const tops = Array.from(radios, (r) => Math.round(r.getBoundingClientRect().top));
    expect(new Set(tops).size).toBe(1);
    await userEvent.click(radios[2]!);
    expect(args.onEmptyTortillaRadioGroupChange).toHaveBeenCalledOnce();
  }),
};

export const CSSHorizontal: Story = {
  name: 'CSS — Horizontal',
  parameters: { tailwind: false },
  args: {
    label: 'Contact me by',
    value: 'email',
    helperText: 'Only used for updates about this order.',
    outerClass: 'rgh-group',
  },
  render: (args) => html`
    ${CSS_RADIO}
    <style>
      /* The group is a <fieldset>: with no Tailwind preflight it brings its own margin,
         padding and min-content width, and its legend its own padding. */
      .rgh-group {
        display: flex;
        flex-direction: column;
        gap: 6px;
        box-sizing: border-box;
        min-inline-size: 0;
        margin: 0;
        padding: 16px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        line-height: 1.5;
      }
      /* Floated, the legend is an ordinary first item inside the card instead of sitting
         across its top border. */
      .rgh-group legend {
        float: left;
        inline-size: 100%;
        padding: 0;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .rgh-group > [data-part='helper']:empty {
        display: none;
      }
      .rgh-group [data-part='items'] {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 24px;
      }
      .rgh-group [data-part='field'] {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .rgh-group [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
      }
      .rgh-group [data-part='helper'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
    </style>
    <empty-tortilla-radio-group
      .errorLive=${args.errorLive ?? 'polite'}
      .label=${args.label ?? 'Contact me by'}
      .value=${args.value ?? 'email'}
      .name=${args.name}
      ?disabled=${Boolean(args.disabled)}
      ?readonly=${Boolean(args.readonly)}
      ?required=${Boolean(args.required)}
      .defaultValue=${args.defaultValue}
      .ariaLabel=${args.ariaLabel}
      .ariaLabelledby=${args.ariaLabelledby}
      ?invalid=${Boolean(args.invalid)}
      .outerClass=${args.outerClass}
      .legendClass=${args.legendClass}
      .itemsClass=${args.itemsClass}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .requiredMessage=${args.requiredMessage ?? 'Select an option'}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      @emptyTortillaRadioGroupChange="${args.onEmptyTortillaRadioGroupChange}"
    >
      <empty-tortilla-radio value="email" label="Email"></empty-tortilla-radio>
      <empty-tortilla-radio value="phone" label="Phone call"></empty-tortilla-radio>
      <empty-tortilla-radio value="sms" label="Text message"></empty-tortilla-radio>
    </empty-tortilla-radio-group>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const radios = canvasElement.querySelectorAll<HTMLInputElement>('[data-part="input"]');
    expect(radios[0]).toBeChecked();
    const tops = Array.from(radios, (r) => Math.round(r.getBoundingClientRect().top));
    expect(new Set(tops).size).toBe(1);
    await userEvent.click(radios[2]!);
    expect(args.onEmptyTortillaRadioGroupChange).toHaveBeenCalledOnce();
  }),
};
