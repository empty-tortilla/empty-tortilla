import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner, themeColor } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Select',
  component: 'empty-tortilla-select',
  tags: ['autodocs'],
  args: {
    errorLive: 'polite',
    allSelectedLabel: 'All selected',
    deselectAllLabel: 'Deselect all',
    disabled: false,
    invalid: false,
    label: 'Country',
    multiple: false,
    native: true,
    placeholder: 'Select a country',
    readonly: false,
    required: false,
    requiredMessage: 'Select an option',
    selectAllLabel: 'Select all',
    selectedCountLabel: '{count} of {total} selected',
    placement: 'bottom-start',
    strategy: 'absolute',
    virtualize: false,
    onEmptyTortillaSelectChange: fn(),
    onEmptyTortillaSelectOpen: fn(),
    onEmptyTortillaSelectClose: fn(),
    onEmptyTortillaSelectFocus: fn(),
    onEmptyTortillaSelectBlur: fn(),
  },
  argTypes: {
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    locale: { control: 'text' },
    label: { control: 'text' },
    placeholder: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    required: { control: 'boolean' },
    requiredMessage: { control: 'text' },
    multiple: { control: 'boolean' },
    native: { control: 'boolean' },
    open: { control: 'boolean' },
    defaultOpen: { control: 'boolean' },
    placement: {
      control: 'select',
      options: [
        'top',
        'top-start',
        'top-end',
        'bottom',
        'bottom-start',
        'bottom-end',
        'left',
        'left-start',
        'left-end',
        'right',
        'right-start',
        'right-end',
      ],
    },
    strategy: { control: 'inline-radio', options: ['absolute', 'fixed'] },
    zIndex: { control: 'number' },
    virtualize: { control: 'boolean' },
    selectAllLabel: { control: 'text' },
    deselectAllLabel: { control: 'text' },
    allSelectedLabel: { control: 'text' },
    selectedCountLabel: { control: 'text' },
    listboxClass: { control: 'text' },
    value: { control: 'text' },
    defaultValue: { control: 'text' },
    name: { control: 'text' },
    inputId: { control: 'text' },
    ariaDescribedby: { control: 'text' },
    ariaLabel: { control: 'text' },
    ariaLabelledby: { control: 'text' },
    size: { control: 'number' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
    selectWrapperClass: { control: 'text' },
    selectClass: { control: 'text' },
    triggerButtonClass: { control: 'text' },
    triggerLabelClass: { control: 'text' },
    chevronClass: { control: 'text' },
    panelClass: { control: 'text' },
    selectAllRowClass: { control: 'text' },
    selectAllCheckboxClass: { control: 'text' },
    selectAllLabelClass: { control: 'text' },
    selectAllFieldClass: { control: 'text' },
    optionClass: { control: 'text' },
    groupClass: { control: 'text' },
    groupLabelClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

const COUNTRIES = html`
  <option value="us">United States</option>
  <option value="gb">United Kingdom</option>
  <option value="fr">France</option>
  <option value="de">Germany</option>
  <option value="jp">Japan</option>
`;

/** Every prop bound through args so any story's Controls panel works. */
const renderSelect = (args: Record<string, any>, slot: ReturnType<typeof html> = COUNTRIES) => html`
  <empty-tortilla-select
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label ?? 'Country'}
    .placeholder=${args.placeholder ?? 'Select a country'}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .value=${args.value}
    .defaultValue=${args.defaultValue}
    ?invalid=${Boolean(args.invalid)}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    ?required=${Boolean(args.required)}
    .requiredMessage=${args.requiredMessage}
    ?multiple=${Boolean(args.multiple)}
    .native=${args.native ?? true}
    .open=${args.open}
    .defaultOpen=${args.defaultOpen}
    .placement=${args.placement ?? 'bottom-start'}
    .strategy=${args.strategy ?? 'absolute'}
    .zIndex=${args.zIndex}
    .virtualize=${Boolean(args.virtualize)}
    .selectAllLabel=${args.selectAllLabel}
    .deselectAllLabel=${args.deselectAllLabel}
    .allSelectedLabel=${args.allSelectedLabel}
    .locale=${args.locale}
    .selectedCountLabel=${args.selectedCountLabel}
    .name=${args.name}
    .inputId=${args.inputId}
    .ariaDescribedby=${args.ariaDescribedby}
    .ariaLabel=${args.ariaLabel}
    .ariaLabelledby=${args.ariaLabelledby}
    .size=${args.size}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    .selectWrapperClass=${args.selectWrapperClass}
    .selectClass=${args.selectClass}
    .triggerButtonClass=${args.triggerButtonClass}
    .triggerLabelClass=${args.triggerLabelClass}
    .chevronClass=${args.chevronClass}
    .panelClass=${args.panelClass}
    .listboxClass=${args.listboxClass}
    .selectAllRowClass=${args.selectAllRowClass}
    .selectAllCheckboxClass=${args.selectAllCheckboxClass}
    .selectAllLabelClass=${args.selectAllLabelClass}
    .selectAllFieldClass=${args.selectAllFieldClass}
    .optionClass=${args.optionClass}
    .groupClass=${args.groupClass}
    .groupLabelClass=${args.groupLabelClass}
    @emptyTortillaSelectChange="${args.onEmptyTortillaSelectChange}"
    @emptyTortillaSelectFocus="${args.onEmptyTortillaSelectFocus}"
    @emptyTortillaSelectBlur="${args.onEmptyTortillaSelectBlur}"
    @emptyTortillaSelectOpen="${args.onEmptyTortillaSelectOpen}"
    @emptyTortillaSelectClose="${args.onEmptyTortillaSelectClose}"
  >
    ${slot}
  </empty-tortilla-select>
`;

export const Default: Story = {
  args: { label: 'Country', placeholder: 'Select a country' },
  render: (args) => renderSelect(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const select = canvas.getByRole('combobox');
    await userEvent.selectOptions(select, 'fr');
    expect(args.onEmptyTortillaSelectChange).toHaveBeenCalledOnce();
  }),
};

export const WithHelper: Story = {
  args: {
    label: 'Language',
    placeholder: 'Choose a language',
    helperText: 'This sets the display language for your account.',
  },
  render: (args) =>
    renderSelect(
      args,
      html`
        <option value="en">English</option>
        <option value="fr">Français</option>
        <option value="de">Deutsch</option>
        <option value="es">Español</option>
      `,
    ),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    expect(
      canvas.getByText('This sets the display language for your account.'),
    ).toBeInTheDocument();
    await userEvent.selectOptions(canvas.getByRole('combobox'), 'de');
    expect(args.onEmptyTortillaSelectChange).toHaveBeenCalledOnce();
  }),
};

export const Invalid: Story = {
  args: {
    label: 'Country',
    invalid: true,
    errorText: 'Please select a country.',
  },
  render: (args) =>
    renderSelect(
      args,
      html`
        <option value="us">United States</option>
        <option value="gb">United Kingdom</option>
        <option value="fr">France</option>
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('combobox')).toHaveAttribute('aria-invalid', 'true');
    expect(canvas.getByText('Please select a country.')).toBeInTheDocument();
  }),
};

export const Disabled: Story = {
  args: { label: 'Country', value: 'us', disabled: true },
  render: (args) =>
    renderSelect(
      args,
      html`
        <option value="us">United States</option>
        <option value="gb">United Kingdom</option>
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('combobox')).toBeDisabled();
  }),
};

export const Readonly: Story = {
  args: { label: 'Country', value: 'us', readonly: true },
  render: (args) =>
    renderSelect(
      args,
      html`
        <option value="us">United States</option>
        <option value="gb">United Kingdom</option>
      `,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-select')!;
    // Read-only is not disabled: the value is locked, the control is not switched off.
    expect(host).toHaveAttribute('readonly');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
  }),
};

export const Multiple: Story = {
  // `native: false`: the styled multi-select is the popover + listbox mode (a native
  // `<select multiple>` is what `multiple` alone renders).
  args: { label: 'Countries', placeholder: 'Select countries…', multiple: true, native: false },
  render: (args) => renderSelect(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox', { name: 'Countries' }));
    // Use querySelectorAll (same pattern as checkbox-group stories) since getAllByRole
    // can be unreliable for dynamically-rendered Stencil components in tests.
    const options = await waitFor(
      () => {
        const all = Array.from(canvasElement.querySelectorAll<HTMLElement>('[role="option"]'));
        if (all.length < 4) throw new Error('waiting for listbox options');
        return all;
      },
      { timeout: 5000 },
    );
    await userEvent.click(options[1]);
    await userEvent.click(options[3]);
    expect(args.onEmptyTortillaSelectChange).toHaveBeenCalled();
    // Each click is redrawn on its own, so the second option can still be waiting for its redraw
    // when the first already reads as selected.
    await waitFor(() => {
      expect(options[1]).toHaveAttribute('aria-selected', 'true');
      expect(options[3]).toHaveAttribute('aria-selected', 'true');
    });
  }),
};

// ── Styled: the demo theme ──────────────────────────────────────────────────
// One look for every styled select: the text-control edge on the surface (36px, the height of
// every text control), the popup recipe for the panel and its options (32px rows; the
// keyboard/pointer cursor is the muted fill, a selected option the accent text and a check at
// the end of the row, so selection is never colour alone and nothing reflows), danger for invalid.

/** Helper, error and required mark: the field renders them, these reach them from the outer element. */
const TW_FIELD_TEXT =
  '[&_[data-part=helper]]:text-xs [&_[data-part=helper]]:text-fg-subtle [&_[data-part=error]]:text-xs [&_[data-part=error]]:text-danger-fg [&_[data-part=required-indicator]]:text-danger-fg';
/** The field (label, control, helper) stacks with a gap, as the CSS twins do. */
const TW_STACK =
  '[&_[data-empty-tortilla-component-name=field]]:flex [&_[data-empty-tortilla-component-name=field]]:flex-col [&_[data-empty-tortilla-component-name=field]]:gap-1.5';
const TW_LABEL = 'text-sm font-medium text-fg';
const TW_TRIGGER =
  'flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-line-strong bg-surface px-3 text-start text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=invalid]:border-danger data-[state=readonly]:cursor-default data-[state=readonly]:bg-subtle disabled:cursor-not-allowed disabled:opacity-50';
const TW_TRIGGER_LABEL = 'truncate text-fg-subtle data-[state=selected]:text-fg';
const TW_CHEVRON =
  'size-4 shrink-0 text-fg-subtle motion-safe:transition-transform data-open:rotate-180';
const TW_PANEL =
  'absolute start-0 top-full z-10 w-full overflow-hidden rounded-lg border border-line bg-surface shadow-md';
const TW_LISTBOX = 'm-0 max-h-60 list-none overflow-auto p-1 outline-hidden';
const TW_OPTION = [
  'flex h-8 cursor-pointer items-center gap-2 rounded-md px-2.5 text-sm text-fg [&:hover:not([aria-disabled=true])]:bg-muted aria-selected:text-accent-fg data-[state~=active]:bg-muted aria-disabled:cursor-not-allowed aria-disabled:text-fg-disabled',
  // The check at the end of a selected row: two borders of a small box turned 45 degrees. It is
  // always there, transparent until selected, so selecting moves nothing.
  "after:ms-auto after:box-border after:h-2.5 after:w-1.5 after:shrink-0 after:-translate-y-px after:rotate-45 after:border-r-2 after:border-b-2 after:border-current after:opacity-0 after:content-[''] aria-selected:after:opacity-100",
].join(' ');
/** The select-all box: the checkbox stories' box, drawn on the native input (see checkbox.stories.ts). */
const TW_BOX = [
  'relative grid size-4 shrink-0 cursor-pointer appearance-none place-content-center rounded-sm border border-line-strong bg-surface text-on-accent',
  'before:h-2.5 before:w-1.5 before:-translate-y-px before:rotate-45 before:border-r-2 before:border-b-2 before:border-current before:opacity-0',
  'after:absolute after:-inset-1.5',
  'checked:border-accent checked:bg-accent checked:before:opacity-100',
  'indeterminate:border-accent indeterminate:bg-accent indeterminate:before:h-0 indeterminate:before:w-2 indeterminate:before:translate-y-0 indeterminate:before:rotate-0 indeterminate:before:border-r-0 indeterminate:before:opacity-100',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  'disabled:cursor-not-allowed disabled:opacity-50',
].join(' ');

export const TailwindMultiple: Story = {
  name: 'Tailwind — Multiple (Dropdown)',
  parameters: { tailwind: true },
  args: {
    label: 'Countries',
    placeholder: 'Select countries…',
    multiple: true,
    native: false,
    outerClass: `relative w-full max-w-72 ${TW_STACK} ${TW_FIELD_TEXT}`,
    labelClass: TW_LABEL,
    triggerButtonClass: TW_TRIGGER,
    triggerLabelClass: TW_TRIGGER_LABEL,
    chevronClass: TW_CHEVRON,
    panelClass: TW_PANEL,
    selectAllRowClass: 'cursor-pointer border-b border-line bg-subtle hover:bg-muted',
    // Its box lines up with the options' text: the list's padding plus the option's.
    selectAllFieldClass: 'flex h-9 items-center gap-2 px-3.5',
    selectAllCheckboxClass: TW_BOX,
    selectAllLabelClass:
      'cursor-pointer text-xs font-semibold uppercase tracking-wide text-accent-fg',
    listboxClass: TW_LISTBOX,
    optionClass: TW_OPTION,
  },
  render: (args) =>
    renderSelect(
      args,
      html`
        <option value="us">United States</option>
        <option value="gb">United Kingdom</option>
        <option value="fr">France</option>
        <option value="de">Germany</option>
        <option value="jp">Japan</option>
        <option value="ca">Canada</option>
      `,
    ),
};

/** The native `<select>` (the default, `native: true`), styled: the browser draws the open list. Compare the Custom (single) pair, which draws its own. */
export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    label: 'Country',
    placeholder: 'Select a country',
    helperText: 'We use this to tailor your experience.',
    outerClass: `flex w-full max-w-72 flex-col ${TW_STACK} ${TW_FIELD_TEXT}`,
    labelClass: TW_LABEL,
    // The native select keeps the platform popup; appearance-none drops its arrow, so the
    // wrapper draws one (two borders of a small box turned 45°) in the theme colour, centred
    // where the custom trigger's chevron is.
    selectWrapperClass:
      "relative flex h-9 items-center rounded-md border border-line-strong bg-surface focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring data-[state=invalid]:border-danger data-[state=readonly]:bg-subtle data-[state=disabled]:opacity-50 after:pointer-events-none after:absolute after:end-4 after:size-2 after:-translate-y-0.5 after:rotate-45 after:border-r-2 after:border-b-2 after:border-fg-subtle after:content-['']",
    selectClass:
      'h-full w-full cursor-pointer appearance-none bg-transparent ps-3 pe-9 text-sm text-fg outline-hidden disabled:cursor-not-allowed [&_option]:bg-surface [&_option]:text-fg',
    helperClass: 'text-xs text-fg-subtle',
  },
  render: (args) => renderSelect(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.selectOptions(canvas.getByRole('combobox'), 'jp');
    expect(args.onEmptyTortillaSelectChange).toHaveBeenCalledOnce();
  }),
};

/** The native `<select>` (the default, `native: true`), styled: the browser draws the open list. Compare the Custom (single) pair, which draws its own. */
export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: {
    label: 'Country',
    placeholder: 'Select a country',
    helperText: 'We use this to tailor your experience.',
  },
  render: (args) => html`
    <style>
      /* Scoped by the component name: the field and label inside carry their own names. */
      .css-select-demo [data-empty-tortilla-component-name='select'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
        inline-size: min(18rem, 100%);
      }
      .css-select-demo [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .css-select-demo [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-select-demo [data-part='required-indicator'] {
        color: var(--demo-danger-fg);
      }
      /* The native select keeps the platform popup; appearance: none drops its arrow, so the
         wrapper draws one (two borders of a small box turned 45 degrees) in the theme colour,
         centred where the custom trigger's chevron is. */
      .css-select-demo [data-part='select-wrapper'] {
        position: relative;
        display: flex;
        align-items: center;
        box-sizing: border-box;
        block-size: 36px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
      }
      .css-select-demo [data-part='select-wrapper']::after {
        content: '';
        position: absolute;
        inset-inline-end: 16px;
        box-sizing: border-box;
        inline-size: 8px;
        block-size: 8px;
        border: solid var(--demo-fg-subtle);
        border-width: 0 2px 2px 0;
        translate: 0 -2px;
        rotate: 45deg;
        pointer-events: none;
      }
      .css-select-demo [data-part='select-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-select-demo [data-part='select-wrapper'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-select-demo [data-part='select-wrapper'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .css-select-demo [data-part='select-wrapper'][data-state='disabled'] {
        opacity: 0.5;
      }
      .css-select-demo [data-part='select'] {
        box-sizing: border-box;
        inline-size: 100%;
        block-size: 100%;
        margin: 0;
        padding-block: 0;
        padding-inline: 12px 36px;
        border: none;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        appearance: none;
        outline: 2px solid transparent;
        cursor: pointer;
      }
      .css-select-demo [data-part='select']:disabled {
        cursor: not-allowed;
      }
      .css-select-demo [data-part='select'] option {
        background: var(--demo-surface);
        color: var(--demo-fg);
      }
      .css-select-demo [data-part='helper'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-select-demo [data-part='error'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
    </style>
    <div class="css-select-demo">${renderSelect(args)}</div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.selectOptions(canvas.getByRole('combobox'), 'gb');
    expect(args.onEmptyTortillaSelectChange).toHaveBeenCalledOnce();
  }),
};

export const CSSMultipleDropdown: Story = {
  name: 'CSS — Multiple (Dropdown)',
  // No Tailwind at all: these rules are the whole design.
  parameters: { tailwind: false },
  args: {
    label: 'Countries',
    placeholder: 'Select countries…',
    multiple: true,
    native: false,
    outerClass: 'sel-demo',
  },
  render: (args) => html`
    <style>
      .sel-demo {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 6px;
        inline-size: min(18rem, 100%);
      }
      .sel-demo [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .sel-demo [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .sel-demo [data-part='required-indicator'] {
        color: var(--demo-danger-fg);
      }
      .sel-demo [data-part='helper'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .sel-demo [data-part='error'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
      .sel-demo [data-part='trigger-button'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        box-sizing: border-box;
        inline-size: 100%;
        block-size: 36px;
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
      .sel-demo [data-part='trigger-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .sel-demo [data-part='trigger-button'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .sel-demo [data-part='trigger-button'][data-state='readonly'] {
        background: var(--demo-subtle);
        cursor: default;
      }
      .sel-demo [data-part='trigger-button']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .sel-demo [data-part='chevron'] {
        flex: none;
        inline-size: 16px;
        block-size: 16px;
        color: var(--demo-fg-subtle);
      }
      /* The chevron says it is open (data-open); turning it over is the stylesheet's. */
      .sel-demo [data-part='chevron'][data-open] {
        transform: rotate(180deg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .sel-demo [data-part='chevron'] {
          transition: transform 0.15s;
        }
      }
      /* Placeholder vs a real selection, from the component's own data-state, so the
         subtle placeholder colour never survives a selection. */
      .sel-demo [data-part='trigger-label'] {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: var(--demo-fg-subtle);
      }
      .sel-demo [data-part='trigger-label'][data-state='selected'] {
        color: var(--demo-fg);
      }
      .sel-demo [data-part='panel'] {
        position: absolute;
        z-index: 10;
        inset-block-start: 100%;
        inset-inline-start: 0;
        box-sizing: border-box;
        inline-size: 100%;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .sel-demo [role='listbox'],
      .sel-demo [data-part='group-options'] {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .sel-demo [role='listbox'] {
        box-sizing: border-box;
        max-block-size: 15rem;
        overflow: auto;
        padding: 4px;
        outline: 2px solid transparent;
      }
      .sel-demo [role='option'] {
        display: flex;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        block-size: 32px;
        padding: 0 10px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .sel-demo [role='option']:hover:not([aria-disabled='true']) {
        background: var(--demo-muted);
      }
      .sel-demo [role='option'][aria-selected='true'] {
        color: var(--demo-accent-fg);
      }
      /* The check at the end of a selected row: two borders of a small box turned 45 degrees.
         It is always there, transparent until selected, so selecting moves nothing. */
      .sel-demo [role='option']::after {
        content: '';
        flex-shrink: 0;
        box-sizing: border-box;
        inline-size: 6px;
        block-size: 10px;
        margin-inline-start: auto;
        border: solid currentColor;
        border-width: 0 2px 2px 0;
        translate: 0 -1px;
        rotate: 45deg;
        opacity: 0;
      }
      .sel-demo [role='option'][aria-selected='true']::after {
        opacity: 1;
      }
      /* The cursor (keyboard or pointer): the muted fill, on a selected row too. */
      .sel-demo [role='option'][data-state~='active'] {
        background: var(--demo-muted);
      }
      .sel-demo [role='option'][aria-disabled='true'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .sel-demo [data-part='select-all-row'] {
        border-block-end: 1px solid var(--demo-line);
        background: var(--demo-subtle);
        cursor: pointer;
      }
      .sel-demo [data-part='select-all-row']:hover {
        background: var(--demo-muted);
      }
      /* Its box lines up with the options' text: the list's padding plus the option's. */
      .sel-demo [data-part='select-all-row'] [data-part='field'] {
        display: flex;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        block-size: 36px;
        padding: 0 14px;
      }
      .sel-demo [data-part='select-all-row'] [data-empty-tortilla-component-name='label'] {
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        letter-spacing: 0.025em;
        text-transform: uppercase;
        color: var(--demo-accent-fg);
        cursor: pointer;
      }
      /* The select-all box: the checkbox stories' box, drawn on the native input. */
      .sel-demo [data-part='select-all-row'] [data-part='input'] {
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
      .sel-demo [data-part='select-all-row'] [data-part='input']::before {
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
      .sel-demo [data-part='select-all-row'] [data-part='input']::after {
        content: '';
        position: absolute;
        inset: -6px;
      }
      .sel-demo [data-part='select-all-row'] [data-part='input']:checked,
      .sel-demo [data-part='select-all-row'] [data-part='input']:indeterminate {
        border-color: var(--demo-accent);
        background: var(--demo-accent);
      }
      .sel-demo [data-part='select-all-row'] [data-part='input']:checked::before {
        opacity: 1;
      }
      .sel-demo [data-part='select-all-row'] [data-part='input']:indeterminate::before {
        inline-size: 8px;
        block-size: 0;
        border-width: 0 0 2px;
        translate: none;
        rotate: none;
        opacity: 1;
      }
      .sel-demo [data-part='select-all-row'] [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .sel-demo [data-part='select-all-row'] [data-part='input']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    </style>
    ${renderSelect(
      args,
      html`
        <option value="us">United States</option>
        <option value="gb">United Kingdom</option>
        <option value="fr">France</option>
        <option value="de">Germany</option>
        <option value="jp">Japan</option>
        <option value="ca">Canada</option>
      `,
    )}
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox', { name: 'Countries' }));
    await waitFor(() => expect(canvas.getAllByRole('option').length).toBeGreaterThan(0));
    const panel = canvasElement.querySelector<HTMLElement>('[data-part="panel"]')!;
    expect(getComputedStyle(panel).backgroundColor).toBe(themeColor('--demo-surface'));
  }),
};

// ── Multiple with checkboxes: a checklist in the panel ─────────────────────────────
// The same multi-select, with a box ahead of each option, ticked while it is selected. The box
// is drawn on the option row from its `aria-selected`, which is what a screen reader hears: an
// option cannot hold a real checkbox (it would be a control inside a control). It looks like
// the box of the Select all row, a real `empty-tortilla-checkbox` the select composes, so the
// two read as one list. The trigger says how many through the component's own plural text
// (`selectedCountLabel`), the keys are listed under the field, and the form shows what it
// submitted: one `topics` entry per ticked option, in option order whatever order they were
// ticked in (as a native `<select multiple>` submits), nothing when none is.

const TOPICS = html`
  <option value="comments">Comments</option>
  <option value="mentions">Mentions</option>
  <option value="reviews">Review requests</option>
  <option value="releases">Releases</option>
  <option value="security">Security alerts</option>
  <option value="digest">Weekly digest</option>
`;

const CHECKLIST_ARGS = {
  label: 'Email me about',
  placeholder: 'Nothing yet',
  multiple: true,
  native: false,
  name: 'topics',
  defaultValue: ['mentions', 'security'],
  selectedCountLabel: { one: '{count} topic selected', other: '{count} topics selected' },
  allSelectedLabel: 'Every topic',
};

/** A plural text is an object (one text per plural form), so its control edits JSON. */
const CHECKLIST_ARG_TYPES = { selectedCountLabel: { control: 'object' } } as const;

/** Class names for the parts of the form around the select: Tailwind utilities, or CSS hooks. */
interface ChecklistClasses {
  form: string;
  keys: string;
  key: string;
  kbd: string;
  button: string;
  output: string;
}

/** The form: the select, the keys it answers to, a submit button and what was submitted. */
const checklistForm = (args: Record<string, any>, c: ChecklistClasses) => html`
  <form
    class=${c.form}
    @submit=${(e: SubmitEvent) => {
      e.preventDefault();
      const form = e.currentTarget as HTMLFormElement;
      // One entry per ticked option, under the select's `name`; none at all when none is.
      const { name } = form.querySelector('empty-tortilla-select') as HTMLElement & {
        name?: string;
      };
      const values = name ? new FormData(form).getAll(name) : [];
      form.querySelector('output')!.textContent = values.length
        ? `Submitted ${name}: ${values.join(', ')}`
        : 'Submitted nothing';
    }}
  >
    ${renderSelect(args, TOPICS)}
    <p class=${c.keys}>
      <span class=${c.key}><kbd class=${c.kbd}>↓</kbd> opens</span>
      <span class=${c.key}><kbd class=${c.kbd}>↑</kbd><kbd class=${c.kbd}>↓</kbd> move</span>
      <span class=${c.key}><kbd class=${c.kbd}>Space</kbd> ticks</span>
      <span class=${c.key}><kbd class=${c.kbd}>Ctrl</kbd><kbd class=${c.kbd}>A</kbd> all</span>
      <span class=${c.key}><kbd class=${c.kbd}>Delete</kbd> clears</span>
      <span class=${c.key}><kbd class=${c.kbd}>Esc</kbd> closes</span>
    </p>
    <button class=${c.button} type="submit">Save</button>
    <output class=${c.output} aria-live="polite"></output>
  </form>
`;

/** Opens with the keyboard, ticks one more with Space, and submits. */
const playChecklist = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const trigger = canvas.getByRole('combobox', { name: 'Email me about' });
  await waitFor(() => expect(trigger).toHaveTextContent('2 topics selected'));
  trigger.focus();
  await userEvent.keyboard('{ArrowDown}');
  await waitFor(() => expect(canvas.getAllByRole('option')).toHaveLength(6));
  await waitFor(() => expect(canvas.getByRole('listbox')).toHaveFocus());
  // The ticked box is drawn from aria-selected.
  const mentions = canvas.getByRole('option', { name: 'Mentions' });
  expect(mentions).toHaveAttribute('aria-selected', 'true');
  expect(getComputedStyle(mentions, '::before').backgroundColor).toBe(themeColor('--demo-accent'));
  expect(
    getComputedStyle(canvas.getByRole('option', { name: 'Comments' }), '::after').opacity,
  ).toBe('0');
  // Home puts the cursor on Comments; Space ticks it.
  await userEvent.keyboard('{Home} ');
  await waitFor(() => expect(trigger).toHaveTextContent('3 topics selected'));
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(trigger).toHaveFocus());
  await userEvent.click(canvas.getByRole('button', { name: 'Save' }));
  // Ticked last, Comments still comes first: the entries are in option order.
  expect(
    await canvas.findByText('Submitted topics: comments, mentions, security'),
  ).toBeInTheDocument();
};

/** An option row with a box ahead of its label; the box and its tick come from aria-selected. */
const TW_CHECK_OPTION = [
  'relative flex h-8 cursor-pointer items-center gap-2 rounded-md px-2.5 text-sm text-fg [&:hover:not([aria-disabled=true])]:bg-muted data-[state~=active]:bg-muted',
  "before:box-border before:size-4 before:shrink-0 before:rounded-sm before:border before:border-line-strong before:bg-surface before:content-['']",
  'aria-selected:before:border-accent aria-selected:before:bg-accent',
  // The select-all box's tick: two borders of a small box turned 45 degrees, over the box.
  "after:absolute after:start-[15px] after:top-1/2 after:box-border after:h-2.5 after:w-1.5 after:-translate-y-[calc(50%+1px)] after:rotate-45 after:border-r-2 after:border-b-2 after:border-on-accent after:opacity-0 after:content-['']",
  'aria-selected:after:opacity-100',
  'aria-disabled:cursor-not-allowed aria-disabled:text-fg-disabled aria-disabled:before:opacity-50',
].join(' ');

/**
 * A multi-select whose options read as a checklist: a box ahead of each, ticked while it is
 * selected, under a Select all row with the same box. Open it with ↓, move with the arrows,
 * tick with Space; the trigger counts the picks, and Save shows what the form submitted.
 */
export const TailwindMultipleCheckboxes: Story = {
  name: 'Tailwind — Multiple with checkboxes',
  parameters: { tailwind: true },
  argTypes: CHECKLIST_ARG_TYPES,
  args: {
    ...CHECKLIST_ARGS,
    outerClass: `relative w-full ${TW_STACK} ${TW_FIELD_TEXT}`,
    labelClass: TW_LABEL,
    triggerButtonClass: TW_TRIGGER,
    triggerLabelClass: TW_TRIGGER_LABEL,
    chevronClass: TW_CHEVRON,
    panelClass: TW_PANEL,
    // Its box lines up with the options' boxes: the list's padding plus the option's.
    selectAllRowClass: 'cursor-pointer border-b border-line hover:bg-muted',
    selectAllFieldClass: 'flex h-9 items-center gap-2 px-3.5',
    selectAllCheckboxClass: TW_BOX,
    selectAllLabelClass: 'cursor-pointer text-sm font-medium text-fg',
    listboxClass: TW_LISTBOX,
    optionClass: TW_CHECK_OPTION,
  },
  render: (args) =>
    checklistForm(args, {
      form: 'm-0 flex w-full max-w-72 flex-col gap-3 font-sans',
      keys: 'm-0 flex flex-wrap gap-x-3 gap-y-1 text-xs text-fg-subtle',
      key: 'whitespace-nowrap',
      kbd: 'me-0.5 rounded-sm border border-line-strong bg-subtle px-1 py-px font-sans text-[11px] text-fg',
      button:
        'cursor-pointer self-start rounded-md bg-accent px-3 py-2 text-sm font-medium text-on-accent motion-safe:transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      output: 'min-h-5 text-sm text-fg-muted',
    }),
  play: inTestRunner(playChecklist),
};

/** The same checklist on plain CSS: the boxes, the keys and the submitted readout. */
export const CSSMultipleCheckboxes: Story = {
  name: 'CSS — Multiple with checkboxes',
  parameters: { tailwind: false },
  argTypes: CHECKLIST_ARG_TYPES,
  args: CHECKLIST_ARGS,
  render: (args) => html`
    <style>
      .msc-form {
        display: flex;
        flex-direction: column;
        gap: 12px;
        inline-size: min(18rem, 100%);
        margin: 0;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .msc-form [data-empty-tortilla-component-name='select'] {
        position: relative;
        display: flex;
        flex-direction: column;
        inline-size: 100%;
      }
      .msc-form [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .msc-form [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .msc-form [data-part='helper'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .msc-form [data-part='error'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
      .msc-form [data-part='required-indicator'] {
        color: var(--demo-danger-fg);
      }
      .msc-form [data-part='trigger-button'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        box-sizing: border-box;
        inline-size: 100%;
        block-size: 36px;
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
      .msc-form [data-part='trigger-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .msc-form [data-part='trigger-button'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .msc-form [data-part='trigger-button'][data-state='readonly'] {
        background: var(--demo-subtle);
        cursor: default;
      }
      .msc-form [data-part='trigger-button']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .msc-form [data-part='chevron'] {
        flex: none;
        inline-size: 16px;
        block-size: 16px;
        color: var(--demo-fg-subtle);
      }
      /* The chevron says it is open (data-open); turning it over is the stylesheet's. */
      .msc-form [data-part='chevron'][data-open] {
        transform: rotate(180deg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .msc-form [data-part='chevron'] {
          transition: transform 0.15s;
        }
        .msc-form button[type='submit'] {
          transition: background-color 0.15s;
        }
      }
      /* The count in the trigger, or the placeholder in the subtle colour. */
      .msc-form [data-part='trigger-label'] {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: var(--demo-fg-subtle);
      }
      .msc-form [data-part='trigger-label'][data-state='selected'] {
        color: var(--demo-fg);
      }
      .msc-form [data-part='panel'] {
        position: absolute;
        z-index: 10;
        inset-block-start: 100%;
        inset-inline-start: 0;
        box-sizing: border-box;
        inline-size: 100%;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .msc-form [role='listbox'] {
        box-sizing: border-box;
        max-block-size: 15rem;
        overflow: auto;
        margin: 0;
        padding: 4px;
        list-style: none;
        outline: 2px solid transparent;
      }
      .msc-form [role='option'] {
        position: relative;
        display: flex;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        block-size: 32px;
        padding: 0 10px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .msc-form [role='option']:hover:not([aria-disabled='true']),
      .msc-form [role='option'][data-state~='active'] {
        background: var(--demo-muted);
      }
      /* The box ahead of the label, from aria-selected. */
      .msc-form [role='option']::before {
        content: '';
        flex-shrink: 0;
        box-sizing: border-box;
        inline-size: 16px;
        block-size: 16px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-surface);
      }
      .msc-form [role='option'][aria-selected='true']::before {
        border-color: var(--demo-accent);
        background: var(--demo-accent);
      }
      /* The select-all box's tick: two borders of a small box turned 45 degrees, over the
         box (10px of padding, then centred in the 16px box). */
      .msc-form [role='option']::after {
        content: '';
        position: absolute;
        inset-inline-start: 15px;
        inset-block-start: 50%;
        box-sizing: border-box;
        inline-size: 6px;
        block-size: 10px;
        border: solid var(--demo-on-accent);
        border-width: 0 2px 2px 0;
        translate: 0 calc(-50% - 1px);
        rotate: 45deg;
        opacity: 0;
      }
      .msc-form [role='option'][aria-selected='true']::after {
        opacity: 1;
      }
      .msc-form [role='option'][aria-disabled='true'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .msc-form [role='option'][aria-disabled='true']::before {
        opacity: 0.5;
      }
      /* Its box lines up with the options' boxes: the list's padding plus the option's. */
      .msc-form [data-part='select-all-row'] {
        border-block-end: 1px solid var(--demo-line);
        cursor: pointer;
      }
      .msc-form [data-part='select-all-row']:hover {
        background: var(--demo-muted);
      }
      .msc-form [data-part='select-all-row'] [data-part='field'] {
        display: flex;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        block-size: 36px;
        padding: 0 14px;
      }
      .msc-form [data-part='select-all-row'] [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
        cursor: pointer;
      }
      /* The select-all box: the checkbox stories' box, drawn on the native input. */
      .msc-form [data-part='select-all-row'] [data-part='input'] {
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
      .msc-form [data-part='select-all-row'] [data-part='input']::before {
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
      .msc-form [data-part='select-all-row'] [data-part='input']::after {
        content: '';
        position: absolute;
        inset: -6px;
      }
      .msc-form [data-part='select-all-row'] [data-part='input']:checked,
      .msc-form [data-part='select-all-row'] [data-part='input']:indeterminate {
        border-color: var(--demo-accent);
        background: var(--demo-accent);
      }
      .msc-form [data-part='select-all-row'] [data-part='input']:checked::before {
        opacity: 1;
      }
      .msc-form [data-part='select-all-row'] [data-part='input']:indeterminate::before {
        inline-size: 8px;
        block-size: 0;
        border-width: 0 0 2px;
        translate: none;
        rotate: none;
        opacity: 1;
      }
      .msc-form [data-part='select-all-row'] [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .msc-form [data-part='select-all-row'] [data-part='input']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .msc-keys {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 12px;
        margin: 0;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .msc-key {
        white-space: nowrap;
      }
      .msc-keys kbd {
        margin-inline-end: 2px;
        padding: 1px 4px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius-sm);
        background: var(--demo-subtle);
        color: var(--demo-fg);
        font:
          11px ui-sans-serif,
          system-ui,
          sans-serif;
      }
      .msc-form button[type='submit'] {
        align-self: flex-start;
        margin: 0;
        padding: 8px 12px;
        border: none;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        cursor: pointer;
      }
      .msc-form button[type='submit']:hover {
        background: var(--demo-accent-hover);
      }
      .msc-form button[type='submit']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .msc-form output {
        min-block-size: 20px;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg-muted);
      }
    </style>
    ${checklistForm(args, {
      form: 'msc-form',
      keys: 'msc-keys',
      key: 'msc-key',
      kbd: '',
      button: '',
      output: '',
    })}
  `,
  play: inTestRunner(playChecklist),
};

// ── Custom single select: the trigger + popup listbox, one choice ─────────────────
// `native: false` without `multiple`: the same trigger and panel as the multi-select, no
// select-all row, and choosing an option closes the panel.

const PRIORITIES = html`
  <option value="low">Low</option>
  <option value="medium">Medium</option>
  <option value="high">High</option>
  <option value="urgent">Urgent</option>
  <option value="blocker" disabled>Blocker (admins only)</option>
`;

const playCustomSingle = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  const canvas = within(canvasElement);
  const trigger = canvas.getByRole('combobox', { name: 'Priority' });
  expect(trigger).toHaveTextContent('Medium');
  await userEvent.click(trigger);
  await waitFor(() => expect(canvas.getByRole('option', { name: 'High' })).toBeVisible());
  await userEvent.click(canvas.getByRole('option', { name: 'High' }));
  await waitFor(() => expect(trigger).toHaveTextContent('High'));
  expect(args.onEmptyTortillaSelectChange).toHaveBeenCalled();
};

/**
 * `native: false`: a trigger button and a popup list the library draws, so the open list can be
 * styled too, unlike the native Styled pair. One choice, and choosing it closes the list.
 */
export const TailwindCustom: Story = {
  name: 'Tailwind — Custom (single)',
  parameters: { tailwind: true },
  args: {
    label: 'Priority',
    placeholder: 'Set a priority',
    helperText: 'Urgent issues page the on-call engineer.',
    native: false,
    value: 'medium',
    outerClass: `relative w-full max-w-72 ${TW_STACK} ${TW_FIELD_TEXT}`,
    labelClass: TW_LABEL,
    triggerButtonClass: TW_TRIGGER,
    triggerLabelClass: TW_TRIGGER_LABEL,
    chevronClass: TW_CHEVRON,
    panelClass: TW_PANEL,
    listboxClass: TW_LISTBOX,
    optionClass: TW_OPTION,
  },
  render: (args) => renderSelect(args, PRIORITIES),
  play: inTestRunner(playCustomSingle),
};

/**
 * `native: false`: a trigger button and a popup list the library draws, so the open list can be
 * styled too, unlike the native Styled pair. One choice, and choosing it closes the list.
 */
export const CSSCustom: Story = {
  name: 'CSS — Custom (single)',
  parameters: { tailwind: false },
  args: {
    label: 'Priority',
    placeholder: 'Set a priority',
    helperText: 'Urgent issues page the on-call engineer.',
    native: false,
    value: 'medium',
    outerClass: 'sc-demo',
  },
  render: (args) => html`
    <style>
      .sc-demo {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 6px;
        inline-size: min(18rem, 100%);
      }
      .sc-demo [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .sc-demo [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .sc-demo [data-part='required-indicator'] {
        color: var(--demo-danger-fg);
      }
      .sc-demo [data-part='helper'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .sc-demo [data-part='error'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
      .sc-demo [data-part='trigger-button'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        box-sizing: border-box;
        inline-size: 100%;
        block-size: 36px;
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
      .sc-demo [data-part='trigger-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .sc-demo [data-part='trigger-button'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .sc-demo [data-part='trigger-button'][data-state='readonly'] {
        background: var(--demo-subtle);
        cursor: default;
      }
      .sc-demo [data-part='trigger-button']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .sc-demo [data-part='chevron'] {
        flex: none;
        inline-size: 16px;
        block-size: 16px;
        color: var(--demo-fg-subtle);
      }
      /* The chevron says it is open (data-open); turning it over is the stylesheet's. */
      .sc-demo [data-part='chevron'][data-open] {
        transform: rotate(180deg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .sc-demo [data-part='chevron'] {
          transition: transform 0.15s;
        }
      }
      /* Placeholder vs a real selection, from the component's own data-state. */
      .sc-demo [data-part='trigger-label'] {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: var(--demo-fg-subtle);
      }
      .sc-demo [data-part='trigger-label'][data-state='selected'] {
        color: var(--demo-fg);
      }
      .sc-demo [data-part='panel'] {
        position: absolute;
        z-index: 10;
        inset-block-start: 100%;
        inset-inline-start: 0;
        box-sizing: border-box;
        inline-size: 100%;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .sc-demo [role='listbox'] {
        box-sizing: border-box;
        max-block-size: 15rem;
        overflow: auto;
        margin: 0;
        padding: 4px;
        list-style: none;
        outline: 2px solid transparent;
      }
      .sc-demo [role='option'] {
        display: flex;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        block-size: 32px;
        padding: 0 10px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .sc-demo [role='option']:hover:not([aria-disabled='true']) {
        background: var(--demo-muted);
      }
      .sc-demo [role='option'][aria-selected='true'] {
        color: var(--demo-accent-fg);
      }
      /* The check at the end of a selected row: two borders of a small box turned 45 degrees.
         It is always there, transparent until selected, so selecting moves nothing. */
      .sc-demo [role='option']::after {
        content: '';
        flex-shrink: 0;
        box-sizing: border-box;
        inline-size: 6px;
        block-size: 10px;
        margin-inline-start: auto;
        border: solid currentColor;
        border-width: 0 2px 2px 0;
        translate: 0 -1px;
        rotate: 45deg;
        opacity: 0;
      }
      .sc-demo [role='option'][aria-selected='true']::after {
        opacity: 1;
      }
      /* The cursor (keyboard or pointer): the muted fill, on a selected row too. */
      .sc-demo [role='option'][data-state~='active'] {
        background: var(--demo-muted);
      }
      .sc-demo [role='option'][aria-disabled='true'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
    </style>
    ${renderSelect(args, PRIORITIES)}
  `,
  play: inTestRunner(playCustomSingle),
};

// ── Native list box: size > 1 draws the options inline, no popup ───────────────────
// `size` turns the native select into a scrolling list on the page: the platform still owns
// the keyboard and selection, and the options take a background, colour and padding (the
// chosen row's tint as a gradient and its text as a fill colour: a focused list box paints
// that row in the platform's selection colours otherwise). No placeholder: an inline list has
// no closed state to show one in.

const REGIONS_DC = html`
  <option value="us-east">US East (Virginia)</option>
  <option value="us-west">US West (Oregon)</option>
  <option value="eu-fra">Europe (Frankfurt)</option>
  <option value="eu-dub">Europe (Dublin)</option>
  <option value="ap-tyo">Asia Pacific (Tokyo)</option>
  <option value="ap-sin">Asia Pacific (Singapore)</option>
`;

const playListBox = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  const select = within(canvasElement).getByRole('listbox', { name: 'Data region' });
  expect(select).toHaveAttribute('size', '4');
  await userEvent.selectOptions(select, 'ap-tyo');
  expect(args.onEmptyTortillaSelectChange).toHaveBeenCalledOnce();
};

export const TailwindNativeListBox: Story = {
  name: 'Tailwind — Native list box',
  parameters: { tailwind: true },
  args: {
    label: 'Data region',
    placeholder: '',
    helperText: 'Where your workspace data is stored.',
    size: 4,
    value: 'eu-fra',
    outerClass: `flex w-full max-w-72 flex-col ${TW_STACK} ${TW_FIELD_TEXT}`,
    labelClass: TW_LABEL,
    selectWrapperClass:
      'rounded-md border border-line-strong bg-surface p-1 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring data-[state=invalid]:border-danger data-[state=readonly]:bg-subtle data-[state=disabled]:opacity-50',
    selectClass:
      'block w-full cursor-pointer overflow-auto bg-transparent text-sm text-fg outline-hidden disabled:cursor-not-allowed [&_option]:rounded-sm [&_option]:px-2.5 [&_option]:py-1.5 [&_option:hover]:bg-muted [&_option:checked]:bg-[linear-gradient(var(--demo-accent-soft),var(--demo-accent-soft))] [&_option:checked]:font-semibold [&_option:checked]:text-accent-fg [&_option:checked]:[-webkit-text-fill-color:var(--demo-accent-fg)]',
    helperClass: 'text-xs text-fg-subtle',
  },
  render: (args) => renderSelect(args, REGIONS_DC),
  play: inTestRunner(playListBox),
};

export const CSSNativeListBox: Story = {
  name: 'CSS — Native list box',
  parameters: { tailwind: false },
  args: {
    label: 'Data region',
    placeholder: '',
    helperText: 'Where your workspace data is stored.',
    size: 4,
    value: 'eu-fra',
    outerClass: 'lb-demo',
  },
  render: (args) => html`
    <style>
      .lb-demo,
      .lb-demo [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .lb-demo {
        inline-size: min(18rem, 100%);
      }
      .lb-demo [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .lb-demo [data-part='required-indicator'] {
        color: var(--demo-danger-fg);
      }
      .lb-demo [data-part='select-wrapper'] {
        padding: 4px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
      }
      .lb-demo [data-part='select-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .lb-demo [data-part='select-wrapper'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .lb-demo [data-part='select-wrapper'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .lb-demo [data-part='select-wrapper'][data-state='disabled'] {
        opacity: 0.5;
      }
      .lb-demo [data-part='select'] {
        display: block;
        box-sizing: border-box;
        inline-size: 100%;
        margin: 0;
        padding: 0;
        overflow: auto;
        border: none;
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        outline: 2px solid transparent;
        cursor: pointer;
      }
      .lb-demo [data-part='select']:disabled {
        cursor: not-allowed;
      }
      .lb-demo [data-part='select'] option {
        padding: 6px 10px;
        border-radius: var(--demo-radius-sm);
      }
      .lb-demo [data-part='select'] option:hover {
        background: var(--demo-muted);
      }
      /* The chosen row: the selected tint in a heavier weight, never colour alone. A focused
         list box paints its chosen row in the platform selection colours, which a background
         colour cannot beat: the tint goes on as an image and the text as a fill colour. */
      .lb-demo [data-part='select'] option:checked {
        background: linear-gradient(var(--demo-accent-soft), var(--demo-accent-soft));
        font-weight: 600;
        color: var(--demo-accent-fg);
        -webkit-text-fill-color: var(--demo-accent-fg);
      }
      .lb-demo [data-part='helper'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .lb-demo [data-part='error'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
    </style>
    ${renderSelect(args, REGIONS_DC)}
  `,
  play: inTestRunner(playListBox),
};

// ── <optgroup> in the custom control ────────────────────────────────────────────

const REGIONS = html`
  <option value="any">Anywhere</option>
  <optgroup label="Europe">
    <option value="fr">France</option>
    <option value="de">Germany</option>
    <option value="tn-eu" disabled>Atlantis</option>
  </optgroup>
  <optgroup label="Africa">
    <option value="tn">Tunisia</option>
    <option value="ma">Morocco</option>
  </optgroup>
  <optgroup label="Asia (coming soon)" disabled>
    <option value="jp">Japan</option>
  </optgroup>
`;

const playOptgroups = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvas.getByRole('combobox', { name: 'Shipping region' }));
  await waitFor(() => expect(canvas.getByRole('group', { name: 'Africa' })).toBeInTheDocument());
};

export const TailwindOptgroups: Story = {
  name: 'Tailwind — Option groups',
  parameters: { tailwind: true },
  args: {
    label: 'Shipping region',
    placeholder: 'Select a region',
    native: false,
    outerClass: `relative w-full max-w-72 ${TW_STACK} ${TW_FIELD_TEXT}`,
    labelClass: TW_LABEL,
    triggerButtonClass: TW_TRIGGER,
    triggerLabelClass: TW_TRIGGER_LABEL,
    chevronClass: TW_CHEVRON,
    panelClass: TW_PANEL,
    listboxClass: TW_LISTBOX,
    groupClass:
      'block [&>ul]:m-0 [&>ul]:list-none [&>ul]:p-0 [[data-part=group]+&]:mt-1 [[data-part=group]+&]:border-t [[data-part=group]+&]:border-line',
    groupLabelClass: 'block px-2.5 pb-1 pt-2 text-xs font-medium text-fg-subtle',
    optionClass: TW_OPTION,
  },
  render: (args) => renderSelect(args, REGIONS),
  play: inTestRunner(playOptgroups),
};

export const CSSOptgroups: Story = {
  name: 'CSS — Option groups',
  parameters: { tailwind: false },
  args: {
    label: 'Shipping region',
    placeholder: 'Select a region',
    native: false,
    outerClass: 'og-demo',
  },
  render: (args) => html`
    <style>
      .og-demo {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 6px;
        inline-size: min(18rem, 100%);
      }
      .og-demo [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .og-demo [data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .og-demo [data-part='required-indicator'] {
        color: var(--demo-danger-fg);
      }
      .og-demo [data-part='helper'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .og-demo [data-part='error'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
      .og-demo [data-part='trigger-button'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        box-sizing: border-box;
        inline-size: 100%;
        block-size: 36px;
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
      .og-demo [data-part='trigger-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .og-demo [data-part='trigger-button'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .og-demo [data-part='trigger-button'][data-state='readonly'] {
        background: var(--demo-subtle);
        cursor: default;
      }
      .og-demo [data-part='trigger-button']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .og-demo [data-part='chevron'] {
        flex: none;
        inline-size: 16px;
        block-size: 16px;
        color: var(--demo-fg-subtle);
      }
      /* The chevron says it is open (data-open); turning it over is the stylesheet's. */
      .og-demo [data-part='chevron'][data-open] {
        transform: rotate(180deg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .og-demo [data-part='chevron'] {
          transition: transform 0.15s;
        }
      }
      /* Placeholder vs a real selection, from the component's own data-state, so the
         subtle placeholder colour never survives a selection. */
      .og-demo [data-part='trigger-label'] {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: var(--demo-fg-subtle);
      }
      .og-demo [data-part='trigger-label'][data-state='selected'] {
        color: var(--demo-fg);
      }
      .og-demo [data-part='panel'] {
        position: absolute;
        z-index: 10;
        inset-block-start: 100%;
        inset-inline-start: 0;
        box-sizing: border-box;
        inline-size: 100%;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .og-demo [role='listbox'],
      .og-demo [data-part='group-options'] {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .og-demo [role='listbox'] {
        box-sizing: border-box;
        max-block-size: 15rem;
        overflow: auto;
        padding: 4px;
        outline: 2px solid transparent;
      }
      .og-demo [role='option'] {
        display: flex;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        block-size: 32px;
        padding: 0 10px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .og-demo [role='option']:hover:not([aria-disabled='true']) {
        background: var(--demo-muted);
      }
      .og-demo [role='option'][aria-selected='true'] {
        color: var(--demo-accent-fg);
      }
      /* The check at the end of a selected row: two borders of a small box turned 45 degrees.
         It is always there, transparent until selected, so selecting moves nothing. */
      .og-demo [role='option']::after {
        content: '';
        flex-shrink: 0;
        box-sizing: border-box;
        inline-size: 6px;
        block-size: 10px;
        margin-inline-start: auto;
        border: solid currentColor;
        border-width: 0 2px 2px 0;
        translate: 0 -1px;
        rotate: 45deg;
        opacity: 0;
      }
      .og-demo [role='option'][aria-selected='true']::after {
        opacity: 1;
      }
      /* The cursor (keyboard or pointer): the muted fill, on a selected row too. */
      .og-demo [role='option'][data-state~='active'] {
        background: var(--demo-muted);
      }
      .og-demo [role='option'][aria-disabled='true'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .og-demo [data-part='group'] {
        display: block;
      }
      .og-demo [data-part='group'] + [data-part='group'] {
        margin-block-start: 4px;
        border-block-start: 1px solid var(--demo-line);
      }
      .og-demo [data-part='group-label'] {
        display: block;
        padding: 8px 10px 4px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        color: var(--demo-fg-subtle);
      }
    </style>
    ${renderSelect(args, REGIONS)}
  `,
  play: inTestRunner(playOptgroups),
};
