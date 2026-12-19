import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Field',
  component: 'empty-tortilla-field',
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Generic field wrapper composing `empty-tortilla-label` + a slotted control + ' +
          'helper/error text — for wrapping a control this library ships headless, with no ' +
          'label of its own (e.g. `empty-tortilla-listbox`), or a fully custom control. A ' +
          'single unnamed-slot child with no id gets one generated and wired automatically ' +
          '(label `for` + `aria-describedby`); set `for` explicitly to skip that discovery. ' +
          '`for`/`id` alone isn\'t enough for a control that isn\'t natively "labelable" ' +
          '(e.g. a `role="listbox"` widget): a library widget is named and described through ' +
          'its `ariaLabelledby` / `ariaDescribedby` props instead, which the field sets, and ' +
          "the control's own `aria-labelledby` (as the stories below give it) is kept.",
      },
    },
  },
  args: {
    errorLive: 'polite',
    disabled: false,
    hideLabel: false,
    invalid: false,
    required: false,
  },
  argTypes: {
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    for: { control: 'text' },
    label: { control: 'text' },
    labelClass: { control: 'text' },
    startClass: { control: 'text' },
    endClass: { control: 'text' },
    required: { control: 'boolean' },
    requiredIndicatorText: { control: 'text' },
    requiredIndicatorClass: { control: 'text' },
    disabled: { control: 'boolean' },
    invalid: { control: 'boolean' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    outerClass: { control: 'text' },
    controlWrapperClass: { control: 'text' },
    controlClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
    hideLabel: { control: 'boolean' },
    state: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

const FRUIT_OPTIONS = html`
  <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="banana" label="Banana"></empty-tortilla-listbox-option>
  <empty-tortilla-listbox-option value="cherry" label="Cherry"></empty-tortilla-listbox-option>
`;

/**
 * Every prop bound through args so any story's Controls panel works.
 *
 * `empty-tortilla-listbox` (like every non-form-field library primitive) has no built-in
 * label — a real, representative "wrap an existing headless component" use case for field.
 * Its `role="listbox"` root isn't natively "labelable" via `for`/`id` the way an `<input>`
 * is, so its accessible name is wired explicitly here (`label` slot content with its own
 * `id`, `.ariaLabelledby` pointing to it) rather than through field's `for`-based
 * auto-discovery, which only wires `aria-describedby` — not `aria-label(ledby)` — since it
 * has no way to know a given control needs the latter instead of/as well as the former.
 */
const renderField = (args: Record<string, any>, labelId = 'field-story-fruit-label') => html`
  <empty-tortilla-field
    .errorLive=${args.errorLive ?? 'polite'}
    .for=${args.for}
    .labelClass=${args.labelClass}
    .startClass=${args.startClass}
    .endClass=${args.endClass}
    ?required=${Boolean(args.required)}
    .requiredIndicatorText=${args.requiredIndicatorText}
    .requiredIndicatorClass=${args.requiredIndicatorClass}
    ?disabled=${Boolean(args.disabled)}
    ?invalid=${Boolean(args.invalid)}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .outerClass=${args.outerClass}
    .controlWrapperClass=${args.controlWrapperClass}
    .controlClass=${args.controlClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    .hideLabel=${Boolean(args.hideLabel)}
    .state=${args.state}
  >
    <span slot="label" id=${labelId}>${args.label}</span>
    <empty-tortilla-listbox .ariaLabelledby=${labelId}>${FRUIT_OPTIONS}</empty-tortilla-listbox>
  </empty-tortilla-field>
`;

// A bare listbox is a list of words with nothing to say it is a control. The unstyled state
// stories below give it the least that does: an edge, a pointer and the state marks for the
// chosen row. Default stays bare markup: only the state marks show which row is chosen.
const BARE_LISTBOX = html`<style>
  [data-story-state-marks] [data-empty-tortilla-component-name='listbox'] {
    display: inline-block;
    min-width: 160px;
    margin: 4px 0;
    padding: 4px;
    border: 1px solid var(--demo-line-strong);
    list-style: none;
  }
  [data-story-state-marks] [data-empty-tortilla-component-name='listbox-option'] {
    padding: 2px 6px;
    cursor: pointer;
  }
</style>`;

// ── Default ────────────────────────────────────────────────────────────────

/** A listbox, which has no label of its own, wrapped in a field: a label, helper text and the control. Click a fruit to pick it. */
export const Default: Story = {
  parameters: { stateMarks: true },
  args: { label: 'Favorite fruit', helperText: 'Pick one' },
  render: (args) => renderField(args, 'field-story-default-label'),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Favorite fruit')).toBeInTheDocument();
    const list = canvasElement.querySelector('[data-empty-tortilla-component-name="listbox"]');
    expect(list).toHaveAttribute('aria-labelledby', 'field-story-default-label');
    // The helper reaches the listbox's own role element.
    await waitFor(() => expect(list).toHaveAccessibleDescription('Pick one'));
  }),
};

// ── Invalid ────────────────────────────────────────────────────────────────

export const Invalid: Story = {
  parameters: { stateMarks: true },
  args: {
    label: 'Favorite fruit',
    required: true,
    invalid: true,
    errorText: 'Select a fruit to continue.',
  },
  render: (args) => html`${BARE_LISTBOX}${renderField(args, 'field-story-invalid-label')}`,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="error"]')).toHaveTextContent(
      'Select a fruit to continue.',
    );
    expect(canvasElement.querySelector('[data-part="required-indicator"]')).toHaveTextContent('*');
  }),
};

// ── With start/end content ────────────────────────────────────────────────

/** Content in the `start` and `end` slots goes into the label: an icon before it, a badge after it. */
export const WithStartEndContent: Story = {
  parameters: { stateMarks: true },
  args: { label: 'Favorite fruit' },
  render: (args) => html`
    ${BARE_LISTBOX}
    <empty-tortilla-field
      .errorLive=${args.errorLive ?? 'polite'}
      .for=${args.for}
      .labelClass=${args.labelClass}
      .startClass=${args.startClass}
      .endClass=${args.endClass}
      ?required=${Boolean(args.required)}
      .requiredIndicatorText=${args.requiredIndicatorText}
      .requiredIndicatorClass=${args.requiredIndicatorClass}
      ?disabled=${Boolean(args.disabled)}
      ?invalid=${Boolean(args.invalid)}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .outerClass=${args.outerClass}
      .controlWrapperClass=${args.controlWrapperClass}
      .controlClass=${args.controlClass}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      .hideLabel=${Boolean(args.hideLabel)}
      .state=${args.state}
    >
      <empty-tortilla-icon slot="start" icon="lucide:apple" size="14"></empty-tortilla-icon>
      <span slot="label" id="field-story-start-end-label">${args.label}</span>
      <empty-tortilla-badge slot="end" label="New"></empty-tortilla-badge>
      <empty-tortilla-listbox
        .ariaLabelledby=${args.ariaLabelledby ?? 'field-story-start-end-label'}
        >${FRUIT_OPTIONS}</empty-tortilla-listbox
      >
    </empty-tortilla-field>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelector('empty-tortilla-label [data-part="start"] empty-tortilla-icon'),
    ).toBeInTheDocument();
    expect(
      canvasElement.querySelector('empty-tortilla-label [data-part="end"] empty-tortilla-badge'),
    ).toBeInTheDocument();
  }),
};

// ── Explicit for ───────────────────────────────────────────────────────────
// A control that *is* natively labelable (a plain <input>) can instead just set `for`
// explicitly — auto-discovery is skipped entirely, and the consumer owns id/aria-describedby.

export const ExplicitFor: Story = {
  args: { label: 'Username', for: 'field-story-username' },
  render: (args) => html`
    <empty-tortilla-field
      .errorLive=${args.errorLive ?? 'polite'}
      .for=${args.for}
      .label=${args.label}
      .labelClass=${args.labelClass}
      .startClass=${args.startClass}
      .endClass=${args.endClass}
      ?required=${Boolean(args.required)}
      .requiredIndicatorText=${args.requiredIndicatorText}
      .requiredIndicatorClass=${args.requiredIndicatorClass}
      ?disabled=${Boolean(args.disabled)}
      ?invalid=${Boolean(args.invalid)}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .outerClass=${args.outerClass}
      .controlWrapperClass=${args.controlWrapperClass}
      .controlClass=${args.controlClass}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      .hideLabel=${Boolean(args.hideLabel)}
      .state=${args.state}
    >
      <input id="field-story-username" type="text" />
    </empty-tortilla-field>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const labelRoot = canvasElement.querySelector(
      'empty-tortilla-label [data-empty-tortilla-component-name="label"]',
    )!;
    expect(labelRoot).toHaveAttribute('for', 'field-story-username');
  }),
};

// ── With an input-group ────────────────────────────────────────────────────
// An input-group is a box around the control, so the field looks through it: the label's
// `for`, the helper and the error go to the input inside, where the group's own "$" and "USD"
// already are.

/** A field around an input-group. The label, the helper and the "$" and "USD" addons all reach the input: click the label to focus it. */
export const WithInputGroup: Story = {
  args: { label: 'Amount', helperText: 'Before tax' },
  render: (args) => html`
    <empty-tortilla-field
      .errorLive=${args.errorLive ?? 'polite'}
      .for=${args.for}
      .label=${args.label}
      .labelClass=${args.labelClass}
      .startClass=${args.startClass}
      .endClass=${args.endClass}
      ?required=${Boolean(args.required)}
      .requiredIndicatorText=${args.requiredIndicatorText}
      .requiredIndicatorClass=${args.requiredIndicatorClass}
      ?disabled=${Boolean(args.disabled)}
      ?invalid=${Boolean(args.invalid)}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .outerClass=${args.outerClass}
      .controlWrapperClass=${args.controlWrapperClass}
      .controlClass=${args.controlClass}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass}
      .hideLabel=${Boolean(args.hideLabel)}
      .state=${args.state}
    >
      <empty-tortilla-input-group>
        <span slot="start">$</span>
        <input type="text" inputmode="decimal" />
        <span slot="end">USD</span>
      </empty-tortilla-input-group>
    </empty-tortilla-field>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const input = await within(canvasElement).findByRole('textbox', { name: 'Amount' });
    await waitFor(() => expect(input).toHaveAccessibleDescription(/Before tax/));
    expect(input).toHaveAccessibleDescription(/USD/);
    expect(canvasElement.querySelector('empty-tortilla-input-group')).not.toHaveAttribute('id');
  }),
};

// ── As fieldset ────────────────────────────────────────────────────────────
// Wraps multiple already-labeled empty-tortilla-text-field controls — field's own label
// renders as a <legend> for the group; each child still owns its own individual label.

// ── Tailwind styled ────────────────────────────────────────────────────────
// The listbox itself also needs real styling (outerClass/optionClass) — without it, its
// options render with zero visual affordance (no hover/selected/cursor cues) and read as
// inert/disabled even though they aren't. The options follow the demo theme's option recipe.

/** The listbox is the control (its root is the Tab stop), so it takes the 3:1 control edge. */
const TW_LISTBOX =
  'w-full rounded-lg border border-line-strong bg-surface p-1 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
/** A selected row is the accent tint, heavier; the cursor row is the muted fill, selected or not. */
const TW_OPTION =
  'cursor-pointer rounded-md px-3 py-1.5 text-sm text-fg data-[state=active]:bg-muted data-[state=selected]:bg-accent-soft data-[state=selected_active]:bg-muted data-[state~=selected]:font-semibold data-[state~=selected]:text-accent-fg data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    helperClass: 'text-xs text-fg-subtle',
    labelClass:
      'inline-flex items-center gap-1 text-sm font-medium text-fg [&>[data-part=end]:empty]:hidden [&>[data-part=start]:empty]:hidden',
    outerClass: 'flex flex-col gap-1.5 w-64 max-w-full',
    requiredIndicatorClass: 'text-danger-fg',
    label: 'Favorite fruit',
    required: true,
    helperText: 'Pick one',
  },
  render: (args) => html`
    <empty-tortilla-field
      .errorLive=${args.errorLive ?? 'polite'}
      .outerClass=${args.outerClass ?? 'flex flex-col gap-1.5 w-64 max-w-full'}
      .for=${args.for}
      .labelClass=${args.labelClass ??
      'inline-flex items-center gap-1 text-sm font-medium text-fg [&>[data-part=end]:empty]:hidden [&>[data-part=start]:empty]:hidden'}
      .startClass=${args.startClass}
      .endClass=${args.endClass}
      ?required=${Boolean(args.required)}
      .requiredIndicatorText=${args.requiredIndicatorText}
      .requiredIndicatorClass=${args.requiredIndicatorClass ?? 'text-danger-fg'}
      ?disabled=${Boolean(args.disabled)}
      ?invalid=${Boolean(args.invalid)}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .controlWrapperClass=${args.controlWrapperClass}
      .controlClass=${args.controlClass}
      .helperClass=${args.helperClass ?? 'text-xs text-fg-subtle'}
      .errorClass=${args.errorClass}
      .hideLabel=${Boolean(args.hideLabel)}
      .state=${args.state}
    >
      <span slot="label" id="field-story-tw-label">${args.label}</span>
      <empty-tortilla-listbox
        .ariaLabelledby=${args.ariaLabelledby ?? 'field-story-tw-label'}
        .outerClass=${TW_LISTBOX}
        .optionClass=${TW_OPTION}
        >${FRUIT_OPTIONS}</empty-tortilla-listbox
      >
    </empty-tortilla-field>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Favorite fruit')).toBeInTheDocument();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────
// Every selector below is scoped past its owning component's tag name (not a bare
// [data-empty-tortilla-component-name="field"]) — that attribute is reused by every nested component (field's own
// root, the label's root, the listbox's root), so a bare selector would style all three
// identically instead of each independently, which is what broke this story's layout.
// `display: block` is also set explicitly on each custom-element tag, since none of them
// have any default display — left unset they're `inline`, which squishes this whole layout.

/**
 * The field and its listbox from the demo theme, under one scope class — the same design as
 * the Tailwind stories. Tailwind is off in these stories, so there is no preflight: the list
 * resets and the box sizing are written out.
 */
const FIELD_CSS = (scope: string) => `
      .${scope} {
        display: block;
        width: 256px;
        max-width: 100%;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .${scope} *,
      .${scope} *::before,
      .${scope} *::after {
        box-sizing: border-box;
      }
      .${scope} empty-tortilla-field {
        display: block;
      }
      .${scope} empty-tortilla-field > [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .${scope} empty-tortilla-label [data-empty-tortilla-component-name='label'] {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      /* An empty icon slot takes no gap. */
      .${scope} [data-empty-tortilla-component-name='label'] > [data-part='start']:empty,
      .${scope} [data-empty-tortilla-component-name='label'] > [data-part='end']:empty {
        display: none;
      }
      .${scope} [data-part='required-indicator'] {
        color: var(--demo-danger-fg);
      }
      .${scope} [data-part='helper'],
      .${scope} [data-part='error'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .${scope} [data-part='error'] {
        color: var(--demo-danger-fg);
      }
      .${scope} empty-tortilla-listbox {
        display: block;
      }
      /* The listbox is the control (its root is the Tab stop): the 3:1 control edge. */
      .${scope} [data-empty-tortilla-component-name='listbox'] {
        width: 100%;
        margin: 0;
        padding: 4px;
        list-style: none;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .${scope} [data-empty-tortilla-component-name='listbox']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .${scope} [data-empty-tortilla-component-name='listbox-option'] {
        padding: 6px 12px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      /* A selected row is the accent tint, heavier, in the accent text colour; the cursor row
         (keyboard or pointer) is the muted fill, selected or not. */
      .${scope} [data-empty-tortilla-component-name='listbox-option'][data-state~='selected'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 600;
      }
      .${scope} [data-empty-tortilla-component-name='listbox-option'][data-state~='active'] {
        background: var(--demo-muted);
      }
      .${scope} [data-empty-tortilla-component-name='listbox-option'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { label: 'Favorite fruit', required: true, helperText: 'Pick one' },
  render: (args) => html`
    <style>
      ${FIELD_CSS('css-field-demo')}
    </style>
    <div class="css-field-demo">${renderField(args, 'field-story-css-label')}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Favorite fruit')).toBeInTheDocument();
  }),
};

// ── Invalid, styled (Tailwind) ─────────────────────────────────────────────

const invalidLoadingPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  expect(canvas.getByText('Card number')).toBeInTheDocument();
  expect(
    canvasElement.querySelector('empty-tortilla-label [data-part="start"] empty-tortilla-icon'),
  ).toBeInTheDocument();
  expect(canvasElement.querySelector('empty-tortilla-skeleton')).toBeInTheDocument();
  expect(canvasElement.querySelector('[data-part="error"]')).toHaveTextContent(
    'This card was declined',
  );
};

/**
 * A card number that was turned down: the error under the field and a warning icon in the label.
 * The control is a payment provider's card field that is still loading, so a skeleton stands in
 * for it: a field wraps any content, not only inputs.
 */
export const InvalidTailwindStyled: Story = {
  name: 'Tailwind — Invalid (icon label + loading control)',
  parameters: { tailwind: true },
  args: {
    labelClass:
      'inline-flex items-center gap-1 text-sm font-medium text-fg [&>[data-part=end]:empty]:hidden [&>[data-part=start]:empty]:hidden',
    outerClass: 'flex flex-col gap-1.5 w-full max-w-72',
    requiredIndicatorClass: 'text-danger-fg',
    errorClass: 'text-xs text-danger-fg',
    startClass: 'text-danger-fg',
    label: 'Card number',
    required: true,
    invalid: true,
    errorText: 'This card was declined. Enter a different card.',
  },
  render: (args) => html`
    <empty-tortilla-field
      .errorLive=${args.errorLive ?? 'polite'}
      .outerClass=${args.outerClass ?? 'flex flex-col gap-1.5 w-full max-w-72'}
      .for=${args.for}
      .labelClass=${args.labelClass ??
      'inline-flex items-center gap-1 text-sm font-medium text-fg [&>[data-part=end]:empty]:hidden [&>[data-part=start]:empty]:hidden'}
      .startClass=${args.startClass ?? 'text-danger-fg'}
      .endClass=${args.endClass}
      ?required=${Boolean(args.required)}
      .requiredIndicatorText=${args.requiredIndicatorText}
      .requiredIndicatorClass=${args.requiredIndicatorClass ?? 'text-danger-fg'}
      ?disabled=${Boolean(args.disabled)}
      ?invalid=${Boolean(args.invalid)}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .controlWrapperClass=${args.controlWrapperClass}
      .controlClass=${args.controlClass}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass ?? 'text-xs text-danger-fg'}
      .hideLabel=${Boolean(args.hideLabel)}
      .state=${args.state}
    >
      <empty-tortilla-icon slot="start" icon="lucide:alert-circle" size="16"></empty-tortilla-icon>
      <span slot="label">${args.label}</span>
      <empty-tortilla-skeleton
        variant="rect"
        width="100%"
        height="36px"
        loading-label="Loading the card field"
        outer-class="block rounded-md bg-muted motion-safe:animate-pulse"
      ></empty-tortilla-skeleton>
    </empty-tortilla-field>
  `,
  play: inTestRunner(invalidLoadingPlay),
};

// ── Invalid, styled (CSS) ──────────────────────────────────────────────────
// Same invalid + composed-label-with-icon idea as the Tailwind variant above, but with a
// real, usable component as the control (empty-tortilla-listbox) instead of a loading
// placeholder — and styled with plain CSS instead of Tailwind, reusing CSSStyled's own
// stylesheet plus an invalid-specific danger edge on the listbox.

const invalidListboxPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  expect(canvas.getByText('Favorite fruit')).toBeInTheDocument();
  expect(
    canvasElement.querySelector('empty-tortilla-label [data-part="start"] empty-tortilla-icon'),
  ).toBeInTheDocument();
  expect(canvasElement.querySelector('empty-tortilla-listbox')).toBeInTheDocument();
  expect(canvasElement.querySelector('[data-part="error"]')).toHaveTextContent(
    'Select a fruit to continue.',
  );
};

export const InvalidCSSStyled: Story = {
  name: 'CSS — Invalid (icon label + real control)',
  parameters: { tailwind: false },
  args: {
    label: 'Favorite fruit',
    required: true,
    invalid: true,
    errorText: 'Select a fruit to continue.',
  },
  render: (args) => html`
    <style>
      ${FIELD_CSS(
        'css-field-invalid-demo',
      )}
      /* Invalid: the control edge and the label's icon take the danger colour. */
      .css-field-invalid-demo [data-part='start'] {
        display: inline-flex;
        color: var(--demo-danger-fg);
      }
      /* No preflight here: the icon's svg sits on the text baseline unless it is a block. */
      .css-field-invalid-demo [data-part='start'] svg {
        display: block;
      }
      .css-field-invalid-demo
        [data-empty-tortilla-component-name='field'][data-state='invalid']
        [data-empty-tortilla-component-name='listbox'] {
        border-color: var(--demo-danger);
      }
    </style>
    <div class="css-field-invalid-demo">
      <empty-tortilla-field
        .errorLive=${args.errorLive ?? 'polite'}
        .for=${args.for}
        .labelClass=${args.labelClass}
        .startClass=${args.startClass}
        .endClass=${args.endClass}
        ?required=${Boolean(args.required)}
        .requiredIndicatorText=${args.requiredIndicatorText}
        .requiredIndicatorClass=${args.requiredIndicatorClass}
        ?disabled=${Boolean(args.disabled)}
        ?invalid=${Boolean(args.invalid)}
        .helperText=${args.helperText}
        .errorText=${args.errorText}
        .outerClass=${args.outerClass}
        .controlWrapperClass=${args.controlWrapperClass}
        .controlClass=${args.controlClass}
        .helperClass=${args.helperClass}
        .errorClass=${args.errorClass}
        .hideLabel=${Boolean(args.hideLabel)}
        .state=${args.state}
      >
        <empty-tortilla-icon
          slot="start"
          icon="lucide:alert-circle"
          size="16"
        ></empty-tortilla-icon>
        <span slot="label" id="field-story-invalid-css-label">${args.label}</span>
        <empty-tortilla-listbox
          .ariaLabelledby=${args.ariaLabelledby ?? 'field-story-invalid-css-label'}
          >${FRUIT_OPTIONS}</empty-tortilla-listbox
        >
      </empty-tortilla-field>
    </div>
  `,
  play: inTestRunner(invalidListboxPlay),
};

// ── Invalid twins ──────────────────────────────────────────────────────────
// Each invalid story above has its twin on the other stack: the loading-control design in CSS,
// the real-control design in Tailwind.

/**
 * A card number that was turned down: the error under the field and a warning icon in the label.
 * The control is a payment provider's card field that is still loading, so a skeleton stands in
 * for it: a field wraps any content, not only inputs.
 */
export const CSSInvalidLoading: Story = {
  name: 'CSS — Invalid (icon label + loading control)',
  parameters: { tailwind: false },
  args: {
    label: 'Card number',
    required: true,
    invalid: true,
    errorText: 'This card was declined. Enter a different card.',
  },
  render: (args) => html`
    <style>
      ${FIELD_CSS(
        'css-field-loading-demo',
      )}
      /* Wider than the Styled field, as in the Tailwind twin, and the label's icon and the
         error take the danger colour. */
      .css-field-loading-demo {
        width: 288px;
      }
      .css-field-loading-demo [data-part='start'] {
        display: inline-flex;
        color: var(--demo-danger-fg);
      }
      /* No preflight here: the icon's svg sits on the text baseline unless it is a block. */
      .css-field-loading-demo [data-part='start'] svg {
        display: block;
      }
      .css-field-loading-demo [data-empty-tortilla-component-name='skeleton'] {
        display: block;
        border-radius: var(--demo-radius);
        background: var(--demo-muted);
      }
      @keyframes css-field-loading-pulse {
        50% {
          opacity: 0.5;
        }
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-field-loading-demo [data-empty-tortilla-component-name='skeleton'] {
          animation: css-field-loading-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      }
    </style>
    <div class="css-field-loading-demo">
      <empty-tortilla-field
        .errorLive=${args.errorLive ?? 'polite'}
        .for=${args.for}
        .labelClass=${args.labelClass}
        .startClass=${args.startClass}
        .endClass=${args.endClass}
        ?required=${Boolean(args.required)}
        .requiredIndicatorText=${args.requiredIndicatorText}
        .requiredIndicatorClass=${args.requiredIndicatorClass}
        ?disabled=${Boolean(args.disabled)}
        ?invalid=${Boolean(args.invalid)}
        .helperText=${args.helperText}
        .errorText=${args.errorText}
        .outerClass=${args.outerClass}
        .controlWrapperClass=${args.controlWrapperClass}
        .controlClass=${args.controlClass}
        .helperClass=${args.helperClass}
        .errorClass=${args.errorClass}
        .hideLabel=${Boolean(args.hideLabel)}
        .state=${args.state}
      >
        <empty-tortilla-icon
          slot="start"
          icon="lucide:alert-circle"
          size="16"
        ></empty-tortilla-icon>
        <span slot="label">${args.label}</span>
        <empty-tortilla-skeleton
          variant="rect"
          width="100%"
          height="36px"
          loading-label="Loading the card field"
        ></empty-tortilla-skeleton>
      </empty-tortilla-field>
    </div>
  `,
  play: inTestRunner(invalidLoadingPlay),
};

export const TailwindInvalidListbox: Story = {
  name: 'Tailwind — Invalid (icon label + real control)',
  parameters: { tailwind: true },
  args: {
    labelClass:
      'inline-flex items-center gap-1 text-sm font-medium text-fg [&>[data-part=end]:empty]:hidden [&>[data-part=start]:empty]:hidden',
    outerClass: 'flex flex-col gap-1.5 w-64 max-w-full',
    requiredIndicatorClass: 'text-danger-fg',
    errorClass: 'text-xs text-danger-fg',
    startClass: 'inline-flex text-danger-fg',
    label: 'Favorite fruit',
    required: true,
    invalid: true,
    errorText: 'Select a fruit to continue.',
  },
  render: (args) => html`
    <empty-tortilla-field
      .errorLive=${args.errorLive ?? 'polite'}
      .outerClass=${args.outerClass ?? 'flex flex-col gap-1.5 w-64 max-w-full'}
      .for=${args.for}
      .labelClass=${args.labelClass ??
      'inline-flex items-center gap-1 text-sm font-medium text-fg [&>[data-part=end]:empty]:hidden [&>[data-part=start]:empty]:hidden'}
      .startClass=${args.startClass ?? 'inline-flex text-danger-fg'}
      .endClass=${args.endClass}
      ?required=${Boolean(args.required)}
      .requiredIndicatorText=${args.requiredIndicatorText}
      .requiredIndicatorClass=${args.requiredIndicatorClass ?? 'text-danger-fg'}
      ?disabled=${Boolean(args.disabled)}
      ?invalid=${Boolean(args.invalid)}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .controlWrapperClass=${args.controlWrapperClass}
      .controlClass=${args.controlClass}
      .helperClass=${args.helperClass}
      .errorClass=${args.errorClass ?? 'text-xs text-danger-fg'}
      .hideLabel=${Boolean(args.hideLabel)}
      .state=${args.state}
    >
      <empty-tortilla-icon slot="start" icon="lucide:alert-circle" size="16"></empty-tortilla-icon>
      <span slot="label" id="field-story-invalid-tw-label">${args.label}</span>
      <empty-tortilla-listbox
        .ariaLabelledby=${args.ariaLabelledby ?? 'field-story-invalid-tw-label'}
        .outerClass=${args.invalid
          ? TW_LISTBOX.replace('border-line-strong', 'border-danger')
          : TW_LISTBOX}
        .optionClass=${TW_OPTION}
        >${FRUIT_OPTIONS}</empty-tortilla-listbox
      >
    </empty-tortilla-field>
  `,
  play: inTestRunner(invalidListboxPlay),
};

// ── Native input (explicit for) ────────────────────────────────────────────
// The most common control of all: a plain <input>, labelled through `for` — so the consumer
// owns its id and aria-describedby, and points them at the field's helper and error ids
// (`<for>-helper`, `<for>-error`).

/** The input's own attributes, from the field's args: the field's state is visual only. */
const nativeInput = (args: Record<string, any>, id: string, cls?: string) => html`
  <input
    id=${id}
    class=${cls ?? ''}
    type="text"
    name="username"
    autocomplete="username"
    spellcheck="false"
    aria-describedby=${`${id}-helper${args.invalid ? ` ${id}-error` : ''}`}
    aria-invalid=${args.invalid ? 'true' : 'false'}
    ?required=${Boolean(args.required)}
    ?disabled=${Boolean(args.disabled)}
  />
`;

const nativePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const input = canvas.getByRole('textbox', { name: /Username/ });
  expect(input).toHaveAccessibleDescription(/3–20 letters/);
};

const NATIVE_ARGS = {
  label: 'Username',
  required: true,
  helperText: '3–20 letters, numbers or underscores.',
  errorText: 'That username is taken.',
};

export const TailwindNativeInput: Story = {
  name: 'Tailwind — Native input (explicit for)',
  parameters: { tailwind: true },
  args: {
    ...NATIVE_ARGS,
    for: 'field-story-tw-username',
    outerClass: 'flex flex-col gap-1.5 w-64 max-w-full',
    labelClass:
      'inline-flex items-center gap-1 text-sm font-medium text-fg [&>[data-part=end]:empty]:hidden [&>[data-part=start]:empty]:hidden',
    requiredIndicatorClass: 'text-danger-fg',
    helperClass: 'text-xs text-fg-subtle',
    errorClass: 'text-xs text-danger-fg',
  },
  render: (args) => html`
    <empty-tortilla-field
      .errorLive=${args.errorLive ?? 'polite'}
      .for=${args.for ?? 'field-story-tw-username'}
      .label=${args.label}
      .labelClass=${args.labelClass ??
      'inline-flex items-center gap-1 text-sm font-medium text-fg [&>[data-part=end]:empty]:hidden [&>[data-part=start]:empty]:hidden'}
      .startClass=${args.startClass}
      .endClass=${args.endClass}
      ?required=${Boolean(args.required)}
      .requiredIndicatorText=${args.requiredIndicatorText}
      .requiredIndicatorClass=${args.requiredIndicatorClass ?? 'text-danger-fg'}
      ?disabled=${Boolean(args.disabled)}
      ?invalid=${Boolean(args.invalid)}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .outerClass=${args.outerClass ?? 'flex flex-col gap-1.5 w-64 max-w-full'}
      .controlWrapperClass=${args.controlWrapperClass}
      .controlClass=${args.controlClass}
      .helperClass=${args.helperClass ?? 'text-xs text-fg-subtle'}
      .errorClass=${args.errorClass ?? 'text-xs text-danger-fg'}
      .hideLabel=${Boolean(args.hideLabel)}
      .state=${args.state}
    >
      ${nativeInput(
        args,
        args.for ?? 'field-story-tw-username',
        'h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-danger disabled:cursor-not-allowed disabled:opacity-50',
      )}
    </empty-tortilla-field>
  `,
  play: inTestRunner(nativePlay),
};

export const CSSNativeInput: Story = {
  name: 'CSS — Native input (explicit for)',
  parameters: { tailwind: false },
  args: { ...NATIVE_ARGS, for: 'field-story-css-username' },
  render: (args) => html`
    <style>
      ${FIELD_CSS('css-field-native-demo')} .css-field-native-demo input {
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
      .css-field-native-demo input::placeholder {
        color: var(--demo-fg-subtle);
      }
      .css-field-native-demo input:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-field-native-demo input[aria-invalid='true'] {
        border-color: var(--demo-danger);
      }
      .css-field-native-demo input:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    </style>
    <div class="css-field-native-demo">
      <empty-tortilla-field
        .errorLive=${args.errorLive ?? 'polite'}
        .for=${args.for ?? 'field-story-css-username'}
        .label=${args.label}
        .labelClass=${args.labelClass}
        .startClass=${args.startClass}
        .endClass=${args.endClass}
        ?required=${Boolean(args.required)}
        .requiredIndicatorText=${args.requiredIndicatorText}
        .requiredIndicatorClass=${args.requiredIndicatorClass}
        ?disabled=${Boolean(args.disabled)}
        ?invalid=${Boolean(args.invalid)}
        .helperText=${args.helperText}
        .errorText=${args.errorText}
        .outerClass=${args.outerClass}
        .controlWrapperClass=${args.controlWrapperClass}
        .controlClass=${args.controlClass}
        .helperClass=${args.helperClass}
        .errorClass=${args.errorClass}
        .hideLabel=${Boolean(args.hideLabel)}
        .state=${args.state}
      >
        ${nativeInput(args, args.for ?? 'field-story-css-username')}
      </empty-tortilla-field>
    </div>
  `,
  play: inTestRunner(nativePlay),
};

// ── Hidden label (the control labels itself) ───────────────────────────────
// `hideLabel` drops the field's label row and keeps the helper and error: a checkbox lays its
// own label out beside the box, and the field still carries the chrome under it.

/** A checkbox with its own label beside it; the field's helper and error describe it. */
const termsCheckbox = (args: Record<string, any>, id: string, cls: Record<string, string> = {}) =>
  html`<div class=${cls.row ?? 'terms-row'}>
    <input
      id=${id}
      class=${cls.box ?? ''}
      type="checkbox"
      name="terms"
      aria-describedby=${`${id}-helper${args.invalid ? ` ${id}-error` : ''}`}
      aria-invalid=${args.invalid ? 'true' : 'false'}
      ?required=${Boolean(args.required)}
      ?disabled=${Boolean(args.disabled)}
    />
    <label for=${id} class=${cls.label ?? ''}
      >I agree to the terms of service<span class=${cls.mark ?? 'terms-mark'} aria-hidden="true"
        >${args.required ? ' *' : ''}</span
      ></label
    >
  </div>`;

const hiddenLabelPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  expect(canvasElement.querySelector('empty-tortilla-label')).not.toBeInTheDocument();
  const box = canvas.getByRole('checkbox', { name: /I agree to the terms of service/ });
  expect(box).toHaveAccessibleDescription(/withdraw consent/);
};

const HIDDEN_LABEL_ARGS = {
  hideLabel: true,
  required: true,
  helperText: 'You can withdraw consent at any time in Settings.',
  errorText: 'Accept the terms to continue.',
};

/** The helper and error line up with the label text, past the 20px box and its 8px gap. */
export const TailwindHiddenLabel: Story = {
  name: 'Tailwind — Hidden label (checkbox)',
  parameters: { tailwind: true },
  args: {
    ...HIDDEN_LABEL_ARGS,
    for: 'field-story-tw-terms',
    outerClass: 'flex flex-col gap-1.5 w-80 max-w-full',
    helperClass: 'ps-7 text-xs text-fg-subtle',
    errorClass: 'ps-7 text-xs text-danger-fg',
  },
  render: (args) => html`
    <empty-tortilla-field
      .errorLive=${args.errorLive ?? 'polite'}
      .for=${args.for ?? 'field-story-tw-terms'}
      .label=${args.label}
      .labelClass=${args.labelClass}
      .startClass=${args.startClass}
      .endClass=${args.endClass}
      ?required=${Boolean(args.required)}
      .requiredIndicatorText=${args.requiredIndicatorText}
      .requiredIndicatorClass=${args.requiredIndicatorClass}
      ?disabled=${Boolean(args.disabled)}
      ?invalid=${Boolean(args.invalid)}
      .helperText=${args.helperText}
      .errorText=${args.errorText}
      .outerClass=${args.outerClass ?? 'flex flex-col gap-1.5 w-80 max-w-full'}
      .controlWrapperClass=${args.controlWrapperClass}
      .controlClass=${args.controlClass}
      .helperClass=${args.helperClass ?? 'ps-7 text-xs text-fg-subtle'}
      .errorClass=${args.errorClass ?? 'ps-7 text-xs text-danger-fg'}
      .hideLabel=${args.hideLabel ?? true}
      .state=${args.state}
    >
      ${termsCheckbox(args, args.for ?? 'field-story-tw-terms', {
        row: 'flex items-start gap-2',
        box: 'm-0 size-5 shrink-0 cursor-pointer accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
        label: 'cursor-pointer text-sm text-fg',
        mark: 'text-danger-fg',
      })}
    </empty-tortilla-field>
  `,
  play: inTestRunner(hiddenLabelPlay),
};

export const CSSHiddenLabel: Story = {
  name: 'CSS — Hidden label (checkbox)',
  parameters: { tailwind: false },
  args: { ...HIDDEN_LABEL_ARGS, for: 'field-story-css-terms' },
  render: (args) => html`
    <style>
      ${FIELD_CSS('css-field-terms-demo')} .css-field-terms-demo {
        width: 320px;
      }
      .css-field-terms-demo .terms-row {
        display: flex;
        align-items: flex-start;
        gap: 8px;
      }
      .css-field-terms-demo input[type='checkbox'] {
        flex-shrink: 0;
        width: 20px;
        height: 20px;
        margin: 0;
        accent-color: var(--demo-accent);
        cursor: pointer;
      }
      .css-field-terms-demo input[type='checkbox']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-field-terms-demo input[type='checkbox']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-field-terms-demo .terms-row label {
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .css-field-terms-demo .terms-mark {
        color: var(--demo-danger-fg);
      }
      /* The helper and error line up with the label text, past the box and its gap. */
      .css-field-terms-demo [data-part='helper'],
      .css-field-terms-demo [data-part='error'] {
        padding-inline-start: 28px;
      }
    </style>
    <div class="css-field-terms-demo">
      <empty-tortilla-field
        .errorLive=${args.errorLive ?? 'polite'}
        .for=${args.for ?? 'field-story-css-terms'}
        .label=${args.label}
        .labelClass=${args.labelClass}
        .startClass=${args.startClass}
        .endClass=${args.endClass}
        ?required=${Boolean(args.required)}
        .requiredIndicatorText=${args.requiredIndicatorText}
        .requiredIndicatorClass=${args.requiredIndicatorClass}
        ?disabled=${Boolean(args.disabled)}
        ?invalid=${Boolean(args.invalid)}
        .helperText=${args.helperText}
        .errorText=${args.errorText}
        .outerClass=${args.outerClass}
        .controlWrapperClass=${args.controlWrapperClass}
        .controlClass=${args.controlClass}
        .helperClass=${args.helperClass}
        .errorClass=${args.errorClass}
        .hideLabel=${args.hideLabel ?? true}
        .state=${args.state}
      >
        ${termsCheckbox(args, args.for ?? 'field-story-css-terms')}
      </empty-tortilla-field>
    </div>
  `,
  play: inTestRunner(hiddenLabelPlay),
};
