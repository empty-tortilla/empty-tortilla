import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, nothing, type TemplateResult } from 'lit';
import { expect, fn, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/Fieldset',
  component: 'empty-tortilla-fieldset',
  tags: ['autodocs'],
  args: {
    errorLive: 'polite',
    requiredText: 'required',
    disabled: false,
    invalid: false,
    readonly: false,
    required: false,
    onEmptyTortillaDatePickerChange: fn(),
    onEmptyTortillaTimePickerChange: fn(),
    onEmptyTortillaCalendarChange: fn(),
  },
  argTypes: {
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    label: { control: 'text' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    outerClass: { control: 'text' },
    legendClass: { control: 'text' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    required: { control: 'boolean' },
    requiredIndicatorText: { control: 'text' },
    requiredText: { control: 'text' },
    groupRole: { control: 'text' },
    invalid: { control: 'boolean' },
    startClass: { control: 'text' },
    endClass: { control: 'text' },
    requiredIndicatorClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// The grouped controls are this library's own form components rather than bare
// native inputs — that is how a fieldset is actually used here, and it exercises
// the real cascade: `<fieldset disabled>` reaches a form-associated custom element
// through its `formDisabledCallback`, so each field flips its own `disabled` prop
// and every one of its parts picks up `data-state="disabled"` (see the styled
// stories below, which hang the disabled look off exactly that).
const COUNTRIES = [
  ['fr', 'France'],
  ['tn', 'Tunisia'],
  ['jp', 'Japan'],
] as const;

type FieldClasses = {
  root?: string;
  label?: string;
  input?: string;
  /** A field's own helper text (`helper` part of the text field). */
  helper?: string;
  select?: string;
  selectWrapper?: string;
  checkboxField?: string;
  checkboxInput?: string;
  /** The box (border/background/padding) around a picker's trigger input + open button. */
  inputWrapper?: string;
  trigger?: string;
  /** The button after a picker's input that opens its panel (a chevron here: no icon is slotted). */
  openButton?: string;
  panel?: string;
  toggleRoot?: string;
  toggleItem?: string;
  captionField?: string;
  caption?: string;
  calendarRoot?: string;
  calendarHeader?: string;
  calendarNavButton?: string;
  calendarMonthYear?: string;
  calendarGrid?: string;
  calendarWeekday?: string;
  calendarDayCell?: string;
  calendarDayButton?: string;
  /** The calendar inside a picker panel sits in a card already — no second border. */
  calendarPanelRoot?: string;
  row?: string;
  /** The rule between the address and the delivery half of the group. */
  divider?: string;
  timeColumns?: string;
  timeColumn?: string;
  timeColumnLabel?: string;
  timeColumnList?: string;
  timeOption?: string;
};

const SPEEDS = [
  ['standard', 'Standard'],
  ['express', 'Express'],
] as const;

const renderFields = (c: FieldClasses = {}, args: Record<string, any> = {}): TemplateResult => {
  // A read-only group is shown filled in: with nothing to lock, it would read as broken.
  const filled = Boolean(args.readonly);

  return html`
    <empty-tortilla-text-field
      label="Street"
      name="street"
      placeholder="12 Rue de la Paix"
      helper-text="House number and street name."
      value=${filled ? '12 Rue de la Paix' : nothing}
      .outerClass=${c.root}
      .labelClass=${c.label}
      .inputClass=${c.input}
      .helperClass=${c.helper}
    ></empty-tortilla-text-field>

    <div class=${c.row}>
      <empty-tortilla-text-field
        label="City"
        name="city"
        placeholder="Paris"
        value=${filled ? 'Paris' : nothing}
        .outerClass=${c.root}
        .labelClass=${c.label}
        .inputClass=${c.input}
      ></empty-tortilla-text-field>
      <empty-tortilla-select
        label="Country"
        name="country"
        placeholder="Choose a country…"
        value=${filled ? 'fr' : nothing}
        .outerClass=${c.root}
        .labelClass=${c.label}
        .selectClass=${c.select}
        .selectWrapperClass=${c.selectWrapper}
      >
        ${COUNTRIES.map(([value, name]) => html`<option value=${value}>${name}</option>`)}
      </empty-tortilla-select>
    </div>

    <hr class=${c.divider} />

    <!-- Beyond the plain input-shaped fields: the pickers, a toggle group, an inline
         calendar and a checkbox. All of them follow the same disabled cascade, each
         through its own parts, and each keeps its own value, so they are pickable here
         as they would be in a real form. -->
    <div class=${c.row}>
      <empty-tortilla-date-picker
        label="Delivery date"
        name="delivery-date"
        placeholder="Pick a date"
        value="2026-08-23"
        .outerClass=${c.root}
        .labelClass=${c.label}
        .inputWrapperClass=${c.inputWrapper}
        .triggerClass=${c.trigger}
        .openButtonClass=${c.openButton}
        .panelClass=${c.panel}
        .calendarOuterClass=${c.calendarPanelRoot ?? c.calendarRoot}
        .calendarHeaderClass=${c.calendarHeader}
        .calendarGridClass=${c.calendarGrid}
        .calendarDayCellClass=${c.calendarDayCell}
        .calendarDayButtonClass=${c.calendarDayButton}
        .calendarNavButtonClass=${c.calendarNavButton}
        .calendarMonthYearClass=${c.calendarMonthYear}
        .calendarWeekdayClass=${c.calendarWeekday}
        @emptyTortillaDatePickerChange=${args.onEmptyTortillaDatePickerChange}
      ></empty-tortilla-date-picker>
      <!-- 24-hour whatever the page's language: the styled stories' play picks hour 14. -->
      <empty-tortilla-time-picker
        label="Delivery time"
        name="delivery-time"
        hour-cycle="24"
        value="09:30"
        .outerClass=${c.root}
        .labelClass=${c.label}
        .inputWrapperClass=${c.inputWrapper}
        .triggerClass=${c.trigger}
        .openButtonClass=${c.openButton}
        .panelClass=${c.panel}
        .columnsClass=${c.timeColumns}
        .columnClass=${c.timeColumn}
        .columnLabelClass=${c.timeColumnLabel}
        .columnListClass=${c.timeColumnList}
        .optionClass=${c.timeOption}
        @emptyTortillaTimePickerChange=${args.onEmptyTortillaTimePickerChange}
      ></empty-tortilla-time-picker>
    </div>

    <div class=${c.captionField}>
      <!-- A toggle group takes an accessible name only; the visible caption is the
           consumer's to add, as it would be in a real form. -->
      <span class=${c.caption ?? c.label}>Delivery speed</span>
      <empty-tortilla-toggle-group
        aria-label="Delivery speed"
        default-value="standard"
        .outerClass=${c.toggleRoot}
      >
        ${SPEEDS.map(
          ([value, label]) => html`
            <empty-tortilla-toggle-group-item
              value=${value}
              label=${label}
              .buttonClass=${c.toggleItem}
            ></empty-tortilla-toggle-group-item>
          `,
        )}
      </empty-tortilla-toggle-group>
    </div>

    <div class=${c.captionField}>
      <span class=${c.caption ?? c.label}>Or pick a date inline</span>
      <empty-tortilla-calendar
        focused-date="2026-08-23"
        default-value="2026-08-23"
        @emptyTortillaCalendarChange=${args.onEmptyTortillaCalendarChange}
        .outerClass=${c.calendarRoot}
        .headerClass=${c.calendarHeader}
        .previousButtonClass=${c.calendarNavButton}
        .nextButtonClass=${c.calendarNavButton}
        .monthYearClass=${c.calendarMonthYear}
        .gridClass=${c.calendarGrid}
        .weekdayClass=${c.calendarWeekday}
        .dayCellClass=${c.calendarDayCell}
        .dayButtonClass=${c.calendarDayButton}
      ></empty-tortilla-calendar>
    </div>

    <empty-tortilla-checkbox
      label="Save this address for next time"
      name="save-address"
      ?checked=${filled}
      .fieldClass=${c.checkboxField}
      .labelClass=${c.label}
      .inputClass=${c.checkboxInput}
    ></empty-tortilla-checkbox>
  `;
};

// Every prop bound through args so any story's Controls panel works.
// The default slot always carries real fixed demo fields (a fieldset with nothing to
// group isn't a meaningful demo); only the legend goes through the label fallback.
const renderFieldset = (args: Record<string, any>, fields = renderFields({}, args)) => html`
  <empty-tortilla-fieldset
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    .outerClass=${args.outerClass}
    .legendClass=${args.legendClass}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .required=${Boolean(args.required)}
    .requiredIndicatorText=${args.requiredIndicatorText}
    .requiredText=${args.requiredText}
    .groupRole=${args.groupRole}
    .invalid=${Boolean(args.invalid)}
    .startClass=${args.startClass}
    .endClass=${args.endClass}
    .requiredIndicatorClass=${args.requiredIndicatorClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
  >
    ${fields}
  </empty-tortilla-fieldset>
`;

// ── Default ────────────────────────────────────────────────────────────────

export const Default: Story = {
  args: { label: 'Address' },
  render: (args) => renderFieldset(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="fieldset"]')!;
    expect(root.tagName).toBe('FIELDSET');
    expect(canvasElement.querySelector('legend')!.textContent).toContain('Address');
    // The grouped controls are real empty-tortilla fields, each with its own
    // native form control underneath.
    expect(canvasElement.querySelectorAll('empty-tortilla-text-field')).toHaveLength(2);
    expect(canvasElement.querySelector('empty-tortilla-select select')).toBeInTheDocument();
    expect(canvasElement.querySelector('empty-tortilla-date-picker')).toBeInTheDocument();
    expect(canvasElement.querySelectorAll('empty-tortilla-toggle-group-item')).toHaveLength(2);
    expect(canvasElement.querySelector('empty-tortilla-checkbox input')).toBeInTheDocument();
    expect(canvasElement.querySelector('empty-tortilla-time-picker')).toBeInTheDocument();
    // The inline calendar renders its own grid inside the group.
    expect(
      canvasElement.querySelectorAll('empty-tortilla-calendar [data-part="day-button"]').length,
    ).toBeGreaterThan(0);
    // The toggle group is uncontrolled (default-value) so clicking an item actually
    // flips its own data-state — a real click, real update, not just presence.
    const expressItem = canvasElement.querySelector(
      'empty-tortilla-toggle-group-item[value="express"] button[data-empty-tortilla-component-name="toggle"]',
    )!;
    (expressItem as HTMLElement).click();
    await waitFor(() => expect(expressItem).toHaveAttribute('data-state', 'on'));
  }),
};

// ── Disabled ───────────────────────────────────────────────────────────────
// The native disabled-fieldset cascade (no propagation code in this component)
// is real-browser platform behavior verified in fieldset.e2e.ts instead of here —
// including the form-associated hop into empty-tortilla-text-field /
// empty-tortilla-select. Storybook's interaction-test harness renders through an
// extra iframe/portable-story layer where Stencil's light-DOM slot relocation into
// the rendered <fieldset> isn't guaranteed to have completed by play() time. This
// story only asserts the component's own attribute, which Stencil sets synchronously.

export const Disabled: Story = {
  args: { label: 'Address', disabled: true },
  render: (args) => renderFieldset(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="fieldset"]')!;
    expect(root).toHaveAttribute('data-state', 'disabled');
    expect(root).toHaveAttribute('disabled');
  }),
};

// ── Read-only ──────────────────────────────────────────────────────────────

/**
 * A filled-in address, locked. Same reach as `disabled` (the whole group, inherited), but the
 * values are locked rather than the controls switched off: nothing is disabled, everything stays
 * focusable and announced as read-only, and clicks or typing change nothing. The fieldset adds
 * no styling of its own for it.
 */
export const Readonly: Story = {
  args: { label: 'Address', readonly: true },
  render: (args) => renderFieldset(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="fieldset"]')!;
    expect(root).toHaveAttribute('data-readonly');
    // Read-only is not disabled: the state stays "enabled" and nothing is switched off.
    expect(root).toHaveAttribute('data-state', 'default');
    // No *control* is disabled. (The select's own placeholder <option disabled> is
    // its own business — a placeholder, not something the group switched off.)
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
    // The text fields carry the real attribute, so the browser itself refuses edits.
    expect(canvasElement.querySelector('empty-tortilla-text-field input')).toHaveAttribute(
      'readonly',
    );
  }),
};

// ── The styled pairs ───────────────────────────────────────────────────────
// One design in both stacks, from the demo theme's tokens. The group is a card whose legend is
// its heading: floated, so the browser lays it out inside the card rather than on the border.
// Fields sit in rows of two where they belong together, a rule parts the address from the
// delivery half, and the group's helper is a footnote under a rule. Disabled dims the card and
// every control; read-only keeps the values at full strength on the subtle fill, so they stay
// legible but no box reads as editable. Every look hangs off `data-state` on the parts, which
// the fieldset's cascade sets on each control, or off the group's own `data-state`.

/** The card, its heading and its footnote. The group's helper renders empty when unset. */
const TW_ROOT =
  'group flex min-w-0 max-w-lg flex-col gap-5 rounded-xl border border-line bg-surface p-6 shadow-sm ' +
  'data-[state=disabled]:bg-subtle data-[state=disabled]:shadow-none data-[state=invalid]:border-danger ' +
  '[&>[data-part=helper]:empty]:hidden';
const TW_LEGEND =
  'float-start m-0 w-full border-b border-line p-0 pb-4 text-base font-semibold text-fg ' +
  'data-[state=disabled]:text-fg-disabled';
const TW_GROUP_HELPER =
  'border-t border-line pt-4 text-xs text-fg-subtle data-[state=disabled]:text-fg-disabled';
const TW_GROUP_ERROR = 'text-sm font-medium text-danger-fg';
const TW_REQUIRED = 'ms-0.5 text-danger-fg';

/** The box every text-shaped control shares: input, select and both pickers' wrappers. */
const TW_BOX_STATES =
  'data-[state=readonly]:border-line data-[state=readonly]:bg-subtle ' +
  'data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50';

/**
 * A field's label, box, helper and error are the children of the composed field element
 * inside each control, not of the control's root: the stack (6px apart) goes on that element.
 */
const TW_FIELD_STACK =
  '[&>empty-tortilla-field>[data-empty-tortilla-component-name=field]]:flex ' +
  '[&>empty-tortilla-field>[data-empty-tortilla-component-name=field]]:flex-col ' +
  '[&>empty-tortilla-field>[data-empty-tortilla-component-name=field]]:gap-1.5';

const TW_FIELD: FieldClasses = {
  // `relative` on the field root makes it the positioning context for the picker
  // panels below — otherwise they sit in the flow and shove the form down when open.
  root: `relative ${TW_FIELD_STACK}`,
  label: 'text-sm font-medium text-fg data-[state=disabled]:text-fg-disabled',
  input:
    'h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-fg ' +
    'placeholder:text-fg-subtle ' +
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ' +
    TW_BOX_STATES,
  helper: 'text-xs text-fg-subtle data-[state=disabled]:text-fg-disabled',
  select:
    'h-9 w-full rounded-md border border-line-strong bg-surface px-3 text-sm text-fg ' +
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ' +
    TW_BOX_STATES,
  row: 'grid grid-cols-1 gap-4 sm:grid-cols-2',
  divider: 'm-0 border-0 border-t border-line',
  checkboxField: 'flex items-center gap-2.5',
  checkboxInput:
    'm-0 size-4 accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ' +
    'disabled:cursor-not-allowed disabled:opacity-50',
  // The box (border/background/padding/focus outline) lives on `input-wrapper` — the
  // trigger itself is a bare `<input>` inside it, with the open button after it. The button
  // draws its own inset ring, so the box drops its outline while the button has focus.
  inputWrapper:
    'flex h-9 w-full items-center justify-between gap-2 rounded-md border border-line-strong bg-surface px-3 ' +
    'focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring ' +
    'has-[[data-part=open-button]:focus-visible]:outline-transparent ' +
    TW_BOX_STATES,
  // A 28px square, 4px in from the box's edge, with the chevron centred.
  openButton:
    '-me-2 grid size-7 shrink-0 cursor-pointer place-items-center rounded-sm text-fg-subtle ' +
    'motion-safe:transition-colors enabled:hover:bg-muted enabled:hover:text-fg ' +
    'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring ' +
    'disabled:cursor-not-allowed [&_svg]:block [&_svg]:size-4',
  trigger:
    'w-full min-w-0 flex-1 border-none bg-transparent p-0 text-start text-sm text-fg outline-hidden ' +
    'placeholder:text-fg-subtle data-[state=disabled]:cursor-not-allowed',
  panel:
    'absolute top-full start-0 z-20 mt-1.5 rounded-lg border border-line bg-surface p-2 shadow-md',
  // Time columns: a fixed height with its own scroll is what makes 24 hours and 60
  // minutes usable — without it the panel grows past the viewport.
  timeColumns: 'flex gap-1',
  timeColumn: 'flex min-w-16 flex-col',
  timeColumnLabel: 'px-2 pb-1 text-xs font-medium text-fg-subtle',
  timeColumnList:
    'm-0 flex max-h-44 list-none flex-col gap-0.5 overflow-y-auto rounded-md p-0 pe-1 ' +
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  timeOption:
    'cursor-pointer rounded-md px-3 py-1 text-center text-sm text-fg hover:bg-muted ' +
    'data-[state~=active]:bg-muted ' +
    'data-[state~=selected]:bg-accent-soft data-[state~=selected]:font-semibold data-[state~=selected]:text-accent-fg',
  captionField: 'flex flex-col items-start gap-1.5',
  // A caption that is not a component part has no data-state of its own, so it
  // follows the group's: the fieldset root carries `group` for this.
  caption: 'text-sm font-medium text-fg group-data-[state=disabled]:text-fg-disabled',
  toggleRoot:
    'inline-flex overflow-hidden rounded-md border border-line-strong divide-x divide-line-strong',
  // The group clips its corners, so the focus outline sits inside the item; on the
  // selected (accent) item it switches to the on-accent colour to stay visible.
  toggleItem:
    'h-8.5 cursor-pointer border-0 bg-surface px-3 text-sm text-fg hover:not-aria-checked:bg-muted ' +
    'aria-checked:bg-accent aria-checked:font-medium aria-checked:text-on-accent ' +
    'focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring ' +
    'aria-checked:focus-visible:outline-on-accent ' +
    'disabled:cursor-not-allowed disabled:opacity-50',
  calendarRoot:
    'w-fit select-none rounded-lg border border-line bg-surface p-3 shadow-sm ' +
    'data-[state=readonly]:bg-subtle data-[state=readonly]:shadow-none data-[state=disabled]:opacity-50',
  calendarPanelRoot: 'w-fit select-none',
  calendarHeader: 'mb-2 flex items-center justify-between gap-2',
  calendarNavButton:
    'grid size-7 cursor-pointer place-items-center rounded-md border-0 bg-transparent text-fg-muted ' +
    'hover:bg-muted hover:text-fg ' +
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ' +
    'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent',
  calendarMonthYear: 'text-sm font-semibold text-fg',
  calendarGrid: 'border-separate border-spacing-0.5',
  calendarWeekday: 'pb-1 text-xs font-medium text-fg-subtle',
  // `group` on the cell so the button can read the cell's aria-selected: a disabled
  // calendar marks every day data-state="disabled", and the chosen date should still
  // be legible as the current value.
  calendarDayCell: 'group p-0 text-center',
  calendarDayButton:
    'size-8 cursor-pointer rounded-md border-0 bg-transparent text-sm text-fg ' +
    'data-[state=default]:hover:bg-muted data-[state=focused]:hover:bg-muted ' +
    // Inset: the days are 2px apart, so a ring outside would cover the next day.
    'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring ' +
    'group-aria-selected:focus-visible:outline-on-accent ' +
    'data-[today=true]:font-semibold data-[today=true]:underline ' +
    'data-[state=default]:data-[today=true]:text-accent-fg ' +
    'data-[state=default]:data-[outside-month=true]:text-fg-subtle ' +
    'data-[state=disabled]:cursor-not-allowed group-aria-[selected=false]:data-[state=disabled]:text-fg-disabled ' +
    'group-aria-selected:bg-accent group-aria-selected:font-medium group-aria-selected:text-on-accent',
};

/** The address in every styled story: a heading, a footnote, and the fields above. */
const ADDRESS_ARGS = {
  label: 'Delivery address',
  helperText: 'We use this address for this delivery only.',
};

const TW_ADDRESS_ARGS = {
  ...ADDRESS_ARGS,
  outerClass: TW_ROOT,
  legendClass: TW_LEGEND,
  helperClass: TW_GROUP_HELPER,
  errorClass: TW_GROUP_ERROR,
  requiredIndicatorClass: TW_REQUIRED,
};

/**
 * Drives the three controls that hold a value of their own (both pickers and the inline
 * calendar keep theirs) and the toggle group. Shared by the Tailwind and CSS styled stories
 * so both stay actually usable.
 */
const playPickable = async (canvasElement: HTMLElement) => {
  const q = <T extends Element>(sel: string) => canvasElement.querySelector<T>(sel)!;
  const click = (el: Element | null) => (el as HTMLElement | null)?.click();

  // Date picker: open, choose the 27th, panel closes with the value shown.
  click(q('empty-tortilla-date-picker [data-part="trigger"]'));
  await waitFor(() =>
    expect(q('empty-tortilla-date-picker [data-part="panel"]')).not.toHaveAttribute('hidden'),
  );
  click(q('empty-tortilla-date-picker [data-date="2026-08-27"] [data-part="day-button"]'));
  await waitFor(() =>
    expect(q<HTMLElement & { value?: string }>('empty-tortilla-date-picker').value).toBe(
      '2026-08-27',
    ),
  );
  // The trigger input's displayed text repaints a tick after the value prop settles.
  await waitFor(() =>
    expect(q<HTMLInputElement>('empty-tortilla-date-picker [data-part="trigger"]').value).toContain(
      'Aug 27',
    ),
  );

  // Time picker: the columns scroll instead of growing, so an hour is reachable.
  click(q('empty-tortilla-time-picker [data-part="trigger"]'));
  const hours = () =>
    Array.from(
      canvasElement.querySelectorAll<HTMLElement>(
        'empty-tortilla-time-picker [data-part="column"][data-column="hour"] [data-part="option"]',
      ),
    );
  await waitFor(() =>
    expect(q('empty-tortilla-time-picker [data-part="panel"]')).not.toHaveAttribute('hidden'),
  );
  await waitFor(() => expect(hours().length).toBeGreaterThan(0));
  // Measured once the panel is laid out: heights read as 0 while it is still hidden.
  await waitFor(() => {
    // `column-list` is the composed listbox's host; the element that scrolls is its <ul>.
    const list = q<HTMLElement>(
      'empty-tortilla-time-picker [data-part="column-list"] [role="listbox"]',
    );
    expect(list.clientHeight).toBeGreaterThan(0);
    expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
  });
  click(hours()[14]);
  await waitFor(() =>
    expect(q<HTMLElement & { value?: string }>('empty-tortilla-time-picker').value).toBe('14:30'),
  );

  // Toggle group: a click flips the clicked item's own data-state — the group writes its own
  // `value` and nothing has to listen for emptyTortillaToggleGroupChange to write it back.
  click(
    q(
      'empty-tortilla-toggle-group-item[value="express"] button[data-empty-tortilla-component-name="toggle"]',
    ),
  );
  await waitFor(() =>
    expect(
      q(
        'empty-tortilla-toggle-group-item[value="express"] button[data-empty-tortilla-component-name="toggle"]',
      ),
    ).toHaveAttribute('data-state', 'on'),
  );

  // Inline calendar: it keeps its own value, so a click moves the selection.
  const inline =
    'empty-tortilla-fieldset > [data-empty-tortilla-component-name="fieldset"] > div > empty-tortilla-calendar';
  click(q(`${inline} [data-date="2026-08-12"] [data-part="day-button"]`));
  await waitFor(() =>
    expect(q(`${inline} [data-part="day-button"][data-state="selected"]`).textContent).toBe('12'),
  );
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: { ...TW_ADDRESS_ARGS },
  render: (args) => renderFieldset(args, renderFields(TW_FIELD, args)),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Delivery address')).toBeInTheDocument();
    expect(canvas.getByLabelText('Street')).toBeInTheDocument();
    expect(canvas.getByLabelText('Country').tagName).toBe('SELECT');
    await playPickable(canvasElement);
    // The widget-shaped fields are grouped by the same fieldset.
    expect(canvas.getByText('Delivery date')).toBeInTheDocument();
    expect(canvas.getByRole('radiogroup', { name: 'Delivery speed' })).toBeInTheDocument();
    expect(canvas.getByLabelText('Save this address for next time')).toBeInTheDocument();
    // The legend is the card's heading, inside it: floated, so not drawn on the border.
    const legend = canvasElement.querySelector('legend')!;
    expect(getComputedStyle(legend).float).not.toBe('none');
  }),
};

/**
 * A filled-in address, locked: every control stays focusable and announced as read-only, but
 * clicks and typing change nothing. The boxes take the subtle fill at full strength, so the
 * values stay legible but nothing reads as editable.
 */
export const TailwindReadonly: Story = {
  name: 'Tailwind — Read-only group',
  parameters: { tailwind: true },
  args: { ...TW_ADDRESS_ARGS, readonly: true },
  render: (args) => renderFieldset(args, renderFields(TW_FIELD, args)),
  play: inTestRunner(async ({ canvasElement }) => {
    // Read-only changes behaviour, and the look follows the state token every control reports.
    const input = canvasElement.querySelector('empty-tortilla-text-field [data-part="input"]')!;
    expect(input).toHaveAttribute('readonly');
    expect(input).toHaveAttribute('data-state', 'readonly');
  }),
};

export const TailwindDisabled: Story = {
  name: 'Tailwind — Disabled group',
  parameters: { tailwind: true },
  args: { ...TW_ADDRESS_ARGS, disabled: true },
  render: (args) => renderFieldset(args, renderFields(TW_FIELD, args)),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelector('[data-empty-tortilla-component-name="fieldset"]'),
    ).toHaveAttribute('disabled');
    // The whole group is off, the inline calendar included.
    expect(
      canvasElement.querySelector(
        'empty-tortilla-calendar > [data-empty-tortilla-component-name="calendar"]',
      ),
    ).toHaveAttribute('data-state', 'disabled');
    expect(
      canvasElement.querySelector('empty-tortilla-calendar [data-part="day-button"]'),
    ).toBeDisabled();
  }),
};

// ── CSS styled ─────────────────────────────────────────────────────────────

/** The CSS story drives everything from the stylesheet below; only the two elements
 *  that are the consumer's own (the row wrapper and the caption pair) need a class. */
const CSS_FIELD: FieldClasses = { row: 'field-row', captionField: 'caption-field' };

/**
 * The card, its heading and its footnote, for one scope: the address and the choice group share
 * it, as the Tailwind half shares TW_ROOT / TW_LEGEND.
 */
const CSS_CARD = (scope: string) => `
      /* Tailwind is off here, so there is no preflight: every reset the design relies on is
         set below, inside the story's scope. */
      .${scope} {
        font-family: ui-sans-serif, system-ui, sans-serif;
        line-height: 1.5;
      }
      .${scope},
      .${scope} *,
      .${scope} *::before,
      .${scope} *::after {
        box-sizing: border-box;
      }
      /* Direct child: only the group itself gets the card, not anything nested in it. */
      .${scope} > empty-tortilla-fieldset > [data-empty-tortilla-component-name='fieldset'] {
        display: flex;
        flex-direction: column;
        gap: 20px;
        max-inline-size: 32rem;
        /* A <fieldset> defaults to min-inline-size: min-content and will not shrink below
           its widest field; zero lets it reflow at 320 px (WCAG 1.4.10). */
        min-inline-size: 0;
        margin: 0;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-xl);
        padding: 24px;
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      .${scope}
        > empty-tortilla-fieldset
        > [data-empty-tortilla-component-name='fieldset'][data-state='disabled'] {
        background: var(--demo-subtle);
        box-shadow: none;
      }
      .${scope}
        > empty-tortilla-fieldset
        > [data-empty-tortilla-component-name='fieldset'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      /* The legend is the card's heading: floated, so the browser lays it out inside the card
         rather than on the border. */
      .${scope} legend[data-empty-tortilla-component-name='label'] {
        float: inline-start;
        inline-size: 100%;
        margin: 0;
        padding: 0 0 16px;
        border-bottom: 1px solid var(--demo-line);
        font-size: 16px;
        line-height: 24px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .${scope} legend[data-empty-tortilla-component-name='label'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
      }
      .${scope} legend [data-part='required-indicator'] {
        margin-inline-start: 2px;
        color: var(--demo-danger-fg);
      }
      /* The group's own helper and error: direct children of the fieldset, so a field's
         helper inside the group is not caught by these rules. */
      .${scope} [data-empty-tortilla-component-name='fieldset'] > [data-part='helper'] {
        border-top: 1px solid var(--demo-line);
        padding-top: 16px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .${scope} [data-empty-tortilla-component-name='fieldset'] > [data-part='helper'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
      }
      .${scope} [data-empty-tortilla-component-name='fieldset'] > [data-part='error'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-danger-fg);
      }
      .${scope} [data-empty-tortilla-component-name='fieldset'] > [data-part='helper']:empty {
        display: none;
      }
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { ...ADDRESS_ARGS },
  render: (args) => html`
    <style>
      ${CSS_CARD(
        'css-fieldset-demo',
      )}
      /* Every selector below is driven off the parts the components expose, and every one
         that could collide with a nested component's identically-named part is scoped. */

      /* Two fields on a line where they belong together; stacked on a narrow screen. */
      .css-fieldset-demo .field-row {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
        gap: 16px;
      }
      .css-fieldset-demo hr {
        margin: 0;
        border: 0;
        border-top: 1px solid var(--demo-line);
      }
      .css-fieldset-demo [data-empty-tortilla-component-name='text-field'],
      .css-fieldset-demo [data-empty-tortilla-component-name='select'],
      .css-fieldset-demo [data-empty-tortilla-component-name='date-picker'],
      .css-fieldset-demo [data-empty-tortilla-component-name='time-picker'] {
        /* Positioning context for the panels — in the flow they would shove the
           rest of the form down every time one opens. */
        position: relative;
      }
      /* A field's label, box, helper and error are the children of the composed field
         element inside each control: the stack goes on that element. */
      .css-fieldset-demo
        :is(
          [data-empty-tortilla-component-name='text-field'],
          [data-empty-tortilla-component-name='select'],
          [data-empty-tortilla-component-name='date-picker'],
          [data-empty-tortilla-component-name='time-picker']
        )
        > empty-tortilla-field
        > [data-empty-tortilla-component-name='field'] {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      /* Field labels, and the captions of the pairs that are not a single component. */
      .css-fieldset-demo label[data-empty-tortilla-component-name='label'],
      .css-fieldset-demo .caption-field > span {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-fieldset-demo label[data-empty-tortilla-component-name='label'][data-state='disabled'],
      .css-fieldset-demo
        [data-empty-tortilla-component-name='fieldset'][data-state='disabled']
        .caption-field
        > span {
        color: var(--demo-fg-disabled);
      }
      /* A field's own helper, under its box. */
      .css-fieldset-demo empty-tortilla-text-field [data-part='helper'] {
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-fieldset-demo empty-tortilla-text-field [data-part='helper'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
      }

      /* The text-shaped controls: input, select and both picker triggers share a box.
         The pickers' box lives on input-wrapper (the trigger itself is a bare input
         element sitting inside it, alongside the icon as a sibling — not the box).
         Scoped to the two pickers specifically: text-field has its own [data-part=
         "input-wrapper"] too (holding prefix/input/suffix), and an unscoped rule here
         would double-box it, since text-field's own [data-part="input"] already gets one. */
      .css-fieldset-demo empty-tortilla-text-field [data-part='input'],
      .css-fieldset-demo [data-part='select'],
      .css-fieldset-demo empty-tortilla-date-picker [data-part='input-wrapper'],
      .css-fieldset-demo empty-tortilla-time-picker [data-part='input-wrapper'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        inline-size: 100%;
        block-size: 36px;
        margin: 0;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        padding-block: 0;
        padding-inline: 12px;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        text-align: start;
        background: var(--demo-surface);
        color: var(--demo-fg);
      }
      .css-fieldset-demo empty-tortilla-text-field [data-part='input']::placeholder,
      .css-fieldset-demo [data-part='trigger']::placeholder {
        color: var(--demo-fg-subtle);
        opacity: 1;
      }
      .css-fieldset-demo [data-part='trigger'] {
        flex: 1;
        min-inline-size: 0;
        inline-size: 100%;
        margin: 0;
        border: none;
        background: transparent;
        padding: 0;
        font: inherit;
        line-height: 20px;
        color: inherit;
        text-align: inherit;
        outline: 2px solid transparent;
        cursor: pointer;
      }
      .css-fieldset-demo empty-tortilla-text-field [data-part='input']:focus-visible,
      .css-fieldset-demo [data-part='select']:focus-visible,
      .css-fieldset-demo empty-tortilla-date-picker [data-part='input-wrapper']:focus-within,
      .css-fieldset-demo empty-tortilla-time-picker [data-part='input-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* The button after a picker's input: a 28px square, 4px in from the box's edge, with the
         chevron centred. It draws its own inset ring, so the box drops its outline meanwhile. */
      .css-fieldset-demo [data-part='input-wrapper']:has([data-part='open-button']:focus-visible) {
        outline-color: transparent;
      }
      .css-fieldset-demo [data-part='open-button'] {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        inline-size: 28px;
        block-size: 28px;
        margin: 0;
        margin-inline-end: -8px;
        border: 0;
        border-radius: var(--demo-radius-sm);
        padding: 0;
        background: transparent;
        color: var(--demo-fg-subtle);
        font: inherit;
        cursor: pointer;
      }
      .css-fieldset-demo [data-part='open-button'] svg {
        display: block;
        inline-size: 16px;
        block-size: 16px;
      }
      .css-fieldset-demo [data-part='open-button']:enabled:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .css-fieldset-demo [data-part='open-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-fieldset-demo [data-part='open-button']:disabled {
        cursor: not-allowed;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-fieldset-demo [data-part='open-button'] {
          transition:
            color 0.15s,
            background-color 0.15s;
        }
      }
      /* Read-only: the values at full strength on the subtle fill, so nothing reads as
         editable. */
      .css-fieldset-demo empty-tortilla-text-field [data-part='input'][data-state='readonly'],
      .css-fieldset-demo [data-part='select'][data-state='readonly'],
      .css-fieldset-demo
        empty-tortilla-date-picker
        [data-part='input-wrapper'][data-state='readonly'],
      .css-fieldset-demo
        empty-tortilla-time-picker
        [data-part='input-wrapper'][data-state='readonly'] {
        border-color: var(--demo-line);
        background: var(--demo-subtle);
      }

      /* Popover panels for both pickers. */
      .css-fieldset-demo [data-part='panel'] {
        position: absolute;
        inset-block-start: 100%;
        inset-inline-start: 0;
        z-index: 20;
        margin-block-start: 6px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        padding: 8px;
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
        font-size: 14px;
      }
      /* Time columns scroll rather than growing: 24 hours plus 60 minutes is a
         1700px-tall panel otherwise, which is why the time was unpickable. */
      .css-fieldset-demo [data-part='columns'] {
        display: flex;
        gap: 4px;
      }
      .css-fieldset-demo [data-part='column'] {
        display: flex;
        flex-direction: column;
        min-inline-size: 64px;
      }
      .css-fieldset-demo [data-part='column-label'] {
        padding-inline: 8px;
        padding-block-end: 4px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        color: var(--demo-fg-subtle);
      }
      /* The column's composed listbox: its <ul> is what scrolls, not the host. */
      .css-fieldset-demo [data-part='column-list'] [role='listbox'] {
        display: flex;
        flex-direction: column;
        gap: 2px;
        max-block-size: 11rem;
        overflow-y: auto;
        margin: 0;
        padding: 0;
        padding-inline-end: 4px;
        border-radius: var(--demo-radius);
        list-style: none;
      }
      .css-fieldset-demo [data-part='column-list'] [role='listbox']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-fieldset-demo [data-part='option'] {
        border-radius: var(--demo-radius);
        padding: 4px 12px;
        text-align: center;
        font-size: 14px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .css-fieldset-demo [data-part='option']:hover,
      .css-fieldset-demo [data-part='option'][data-state~='active'] {
        background: var(--demo-muted);
      }
      .css-fieldset-demo [data-part='option'][data-state~='selected'] {
        background: var(--demo-accent-soft);
        color: var(--demo-accent-fg);
        font-weight: 600;
      }

      /* Toggle group: a segmented control built from the items' buttons. */
      .css-fieldset-demo [data-empty-tortilla-component-name='toggle-group'] {
        display: inline-flex;
        overflow: hidden;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
      }
      .css-fieldset-demo [data-empty-tortilla-component-name='toggle-group'] > :not(:last-child) {
        border-inline-end: 1px solid var(--demo-line-strong);
      }
      /* The group's inner height: with its border the row is as tall as the fields. */
      .css-fieldset-demo empty-tortilla-toggle-group button {
        box-sizing: border-box;
        height: 34px;
        margin: 0;
        border: 0;
        padding: 0 12px;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        background: var(--demo-surface);
        color: var(--demo-fg);
        cursor: pointer;
      }
      .css-fieldset-demo empty-tortilla-toggle-group button:not([aria-checked='true']):hover {
        background: var(--demo-muted);
      }
      .css-fieldset-demo empty-tortilla-toggle-group button[aria-checked='true'] {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-weight: 500;
      }
      /* The group clips its corners, so the focus outline sits inside the item; on the
         selected (accent) item it switches to the on-accent colour to stay visible. */
      .css-fieldset-demo empty-tortilla-toggle-group button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -4px;
      }
      .css-fieldset-demo empty-tortilla-toggle-group button[aria-checked='true']:focus-visible {
        outline-color: var(--demo-on-accent);
      }
      .css-fieldset-demo empty-tortilla-toggle-group button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      /* Inline calendar: a compact grid card. Day state comes from the calendar's
         own data-state, so the whole-grid disable and individually ruled-out dates
         stay distinguishable. */
      .css-fieldset-demo [data-empty-tortilla-component-name='calendar'] {
        inline-size: fit-content;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        padding: 12px;
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        user-select: none;
      }
      .css-fieldset-demo [data-empty-tortilla-component-name='calendar'][data-state='readonly'] {
        background: var(--demo-subtle);
        box-shadow: none;
      }
      /* The calendar inside a picker panel is already in a card — only the inline
         one gets its own border. */
      .css-fieldset-demo [data-part='panel'] [data-empty-tortilla-component-name='calendar'] {
        border: 0;
        padding: 0;
        background: none;
        box-shadow: none;
      }
      .css-fieldset-demo [data-empty-tortilla-component-name='calendar'][data-state='disabled'] {
        opacity: 0.5;
      }
      .css-fieldset-demo [data-part='header'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-block-end: 8px;
      }
      .css-fieldset-demo [data-part='header'][hidden] {
        display: none;
      }
      .css-fieldset-demo [data-part='month-year'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .css-fieldset-demo [data-part='previous-button'],
      .css-fieldset-demo [data-part='next-button'] {
        display: grid;
        place-items: center;
        inline-size: 28px;
        block-size: 28px;
        margin: 0;
        border: 0;
        border-radius: var(--demo-radius);
        padding: 0;
        background: none;
        color: var(--demo-fg-muted);
        font: inherit;
        cursor: pointer;
      }
      .css-fieldset-demo [data-part='previous-button']:hover,
      .css-fieldset-demo [data-part='next-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .css-fieldset-demo [data-part='previous-button']:focus-visible,
      .css-fieldset-demo [data-part='next-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-fieldset-demo [data-part='previous-button']:disabled,
      .css-fieldset-demo [data-part='next-button']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-fieldset-demo [data-part='previous-button']:disabled:hover,
      .css-fieldset-demo [data-part='next-button']:disabled:hover {
        background: none;
      }
      .css-fieldset-demo [data-part='grid'] {
        border-collapse: separate;
        border-spacing: 2px;
      }
      .css-fieldset-demo [data-part='weekday'] {
        padding: 0 0 4px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        color: var(--demo-fg-subtle);
      }
      .css-fieldset-demo [data-part='day-cell'] {
        padding: 0;
        text-align: center;
      }
      .css-fieldset-demo [data-part='day-button'] {
        inline-size: 32px;
        block-size: 32px;
        margin: 0;
        border: 0;
        border-radius: var(--demo-radius);
        padding: 0;
        background: none;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .css-fieldset-demo
        [data-part='day-button']:is([data-state='default'], [data-state='focused']):hover {
        background: var(--demo-muted);
      }
      /* Inset: the days are 2px apart, so a ring outside would cover the next day. */
      .css-fieldset-demo [data-part='day-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-fieldset-demo
        [data-part='day-cell'][aria-selected='true']
        [data-part='day-button']:focus-visible {
        outline-color: var(--demo-on-accent);
      }
      .css-fieldset-demo [data-part='day-button'][data-today='true'] {
        font-weight: 600;
        text-decoration: underline;
      }
      .css-fieldset-demo [data-part='day-button'][data-state='default'][data-today='true'] {
        color: var(--demo-accent-fg);
      }
      .css-fieldset-demo [data-part='day-button'][data-state='default'][data-outside-month='true'] {
        color: var(--demo-fg-subtle);
      }
      .css-fieldset-demo [data-part='day-button'][data-state='disabled'] {
        cursor: not-allowed;
      }
      .css-fieldset-demo
        [data-part='day-cell'][aria-selected='false']
        [data-part='day-button'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
      }
      /* The chosen date reads from the cell's aria-selected: a disabled calendar marks every
         day disabled, selection included, and the value stays legible. */
      .css-fieldset-demo [data-part='day-cell'][aria-selected='true'] [data-part='day-button'] {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-weight: 500;
      }

      /* Checkbox: a real box beside its label, not a full-width field. */
      .css-fieldset-demo empty-tortilla-checkbox [data-part='field'] {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .css-fieldset-demo empty-tortilla-checkbox [data-part='input'] {
        inline-size: 16px;
        block-size: 16px;
        margin: 0;
        accent-color: var(--demo-accent);
      }
      .css-fieldset-demo empty-tortilla-checkbox [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      /* Caption + control pairs that aren't a single component. */
      .css-fieldset-demo .caption-field {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 6px;
      }

      /* Disabled: the fieldset's cascade flips each field's own disabled prop, so
         the state hook is enough — no :disabled selector needed. */
      .css-fieldset-demo empty-tortilla-text-field [data-part='input'][data-state='disabled'],
      .css-fieldset-demo [data-part='select'][data-state='disabled'],
      .css-fieldset-demo
        empty-tortilla-date-picker
        [data-part='input-wrapper'][data-state='disabled'],
      .css-fieldset-demo
        empty-tortilla-time-picker
        [data-part='input-wrapper'][data-state='disabled'],
      .css-fieldset-demo empty-tortilla-checkbox [data-part='input']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-fieldset-demo [data-part='trigger'][data-state='disabled'] {
        cursor: not-allowed;
      }
      /* A field's helper and error spans render empty when unset; keep them from adding a gap. */
      .css-fieldset-demo [data-part='helper']:empty,
      .css-fieldset-demo [data-part='error']:empty {
        display: none;
      }
    </style>
    <div class="css-fieldset-demo">${renderFieldset(args, renderFields(CSS_FIELD, args))}</div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Delivery address')).toBeInTheDocument();
    expect(canvas.getByLabelText('City')).toBeInTheDocument();
    // text-field's own [data-part="input-wrapper"] (holding prefix/input/suffix) must
    // stay unboxed — only its inner [data-part="input"] gets the border. The picker
    // selectors below are scoped to empty-tortilla-date-picker/time-picker specifically
    // for exactly this reason; an unscoped [data-part="input-wrapper"] rule would
    // double-box every text-field too (border around the wrapper AND around the input).
    // Checked via width, not style: Tailwind's Preflight normalizes every element's
    // computed border-style to "solid" globally (border-width stays 0 unless a rule
    // sets it), so "solid" alone doesn't mean a visible border is actually drawn.
    const streetWrapper = canvasElement.querySelector(
      'empty-tortilla-text-field [data-part="input-wrapper"]',
    )!;
    expect(getComputedStyle(streetWrapper).borderWidth).toBe('0px');
    await playPickable(canvasElement);
  }),
};

/**
 * A filled-in address, locked: every control stays focusable and announced as read-only, but
 * clicks and typing change nothing. The boxes take the subtle fill at full strength, so the
 * values stay legible but nothing reads as editable.
 */
export const CSSReadonly: Story = {
  name: 'CSS — Read-only group',
  parameters: { tailwind: false },
  args: { ...ADDRESS_ARGS, readonly: true },
  render: (args) => (CSSStyled.render as (a: Record<string, any>) => TemplateResult)(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="fieldset"]')!;
    // Read-only is a behaviour with a look: the group keeps its default `data-state` and
    // carries `data-readonly`; each control reports `readonly`, which the boxes style.
    expect(root).toHaveAttribute('data-readonly');
    expect(root).toHaveAttribute('data-state', 'default');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);

    // The text-shaped controls carry the real attribute, so the browser refuses edits…
    const street = canvasElement.querySelector<HTMLInputElement>(
      'empty-tortilla-text-field [data-part="input"]',
    )!;
    expect(street).toHaveAttribute('readonly');
    expect(street).toHaveAttribute('data-state', 'readonly');

    // …and the controls with no native read-only are marked through their role. These
    // live inside composed components, whose own internals render after the group's
    // first pass, so give the propagation a tick.
    await waitFor(() => {
      expect(canvasElement.querySelector('empty-tortilla-select select')).toHaveAttribute(
        'aria-readonly',
        'true',
      );
      expect(canvasElement.querySelector('empty-tortilla-checkbox input')).toHaveAttribute(
        'aria-readonly',
        'true',
      );
    });

    // Clicking a control that would otherwise change a value does nothing.
    const box = canvasElement.querySelector<HTMLInputElement>('empty-tortilla-checkbox input')!;
    // The group is shown filled in, so the box starts ticked and stays ticked.
    expect(box.checked).toBe(true);
    box.click();
    expect(box.checked).toBe(true);
  }),
};

export const CSSDisabled: Story = {
  name: 'CSS — Disabled group',
  parameters: { tailwind: false },
  args: { ...ADDRESS_ARGS, disabled: true },
  render: (args) => (CSSStyled.render as (a: Record<string, any>) => TemplateResult)(args),
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelector('[data-empty-tortilla-component-name="fieldset"]'),
    ).toHaveAttribute('data-state', 'disabled');
  }),
};

// ── Required choice group ──────────────────────────────────────────────────
// The other big shape of a fieldset: not a block of different fields but one question with
// several answers. The legend is the question and carries the required mark, the group's own
// helper and error parts sit under the answers, and `invalid` turns the whole card. Seeded as
// a submit that failed with nothing ticked; ticking an answer clears the error, the way a
// form re-validating on change would (the Invalid control puts it back).

const CHOICES = [
  ['email', 'Email', 'Receipts and a weekly summary'],
  ['sms', 'Text message', 'Delivery updates only'],
  ['push', 'Push notification', 'On this device'],
] as const;

type ChoiceClasses = {
  list?: string;
  root?: string;
  field?: string;
  input?: string;
  label?: string;
  helper?: string;
};

/** Clears the group's error once an answer is ticked, and shows it again when none is. */
const onChoiceChange = (e: Event) => {
  const list = e.currentTarget as HTMLElement;
  const group = list.closest('empty-tortilla-fieldset') as
    | (HTMLElement & { invalid?: boolean })
    | null;
  if (group) group.invalid = !list.querySelector('input[type="checkbox"]:checked');
};

const renderChoices = (c: ChoiceClasses = {}): TemplateResult => html`
  <div class=${c.list ?? ''} @change=${onChoiceChange}>
    ${CHOICES.map(
      ([value, label, helper]) => html`
        <empty-tortilla-checkbox
          name="contact"
          value=${value}
          label=${label}
          helper-text=${helper}
          .outerClass=${c.root}
          .fieldClass=${c.field}
          .inputClass=${c.input}
          .labelClass=${c.label}
          .helperClass=${c.helper}
        ></empty-tortilla-checkbox>
      `,
    )}
  </div>
`;

const CHOICE_ARGS = {
  label: 'How should we reach you?',
  required: true,
  invalid: true,
  requiredIndicatorText: '*',
  requiredText: 'required',
  helperText: 'Pick at least one. You can change this later in Settings.',
  errorText: 'Choose at least one way to reach you.',
};

const TW_CHOICES: ChoiceClasses = {
  list: 'flex flex-col gap-3',
  root: 'flex flex-col gap-0.5',
  field: 'flex min-h-6 items-center gap-2.5',
  input:
    'm-0 size-4 shrink-0 accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ' +
    'disabled:cursor-not-allowed disabled:opacity-50',
  label: 'text-sm font-medium text-fg data-[state=disabled]:text-fg-disabled',
  helper: 'block ps-6.5 text-xs text-fg-subtle',
};

export const TailwindChoiceGroup: Story = {
  name: 'Tailwind — Required choice group',
  parameters: { tailwind: true },
  args: {
    ...CHOICE_ARGS,
    outerClass: TW_ROOT,
    legendClass: TW_LEGEND,
    requiredIndicatorClass: TW_REQUIRED,
    helperClass: TW_GROUP_HELPER,
    errorClass: TW_GROUP_ERROR,
  },
  render: (args) => renderFieldset(args, renderChoices(TW_CHOICES)),
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="fieldset"]')!;
    expect(root).toHaveAttribute('data-state', 'invalid');
    expect(root.querySelector(':scope > [data-part="error"]')).toHaveTextContent(
      'Choose at least one way to reach you.',
    );
    (canvasElement.querySelector('empty-tortilla-checkbox input') as HTMLElement).click();
    await waitFor(() => expect(root).toHaveAttribute('data-state', 'default'));
  }),
};

export const CSSChoiceGroup: Story = {
  name: 'CSS — Required choice group',
  parameters: { tailwind: false },
  args: { ...CHOICE_ARGS },
  render: (args) => html`
    <style>
      ${CSS_CARD('css-choice-demo')} .css-choice-demo .choice-list {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      /* One answer: the box beside its label, its own helper underneath. */
      .css-choice-demo empty-tortilla-checkbox > [data-empty-tortilla-component-name='checkbox'] {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .css-choice-demo empty-tortilla-checkbox [data-part='field'] {
        display: flex;
        align-items: center;
        gap: 10px;
        min-block-size: 24px;
      }
      .css-choice-demo empty-tortilla-checkbox [data-part='input'] {
        flex-shrink: 0;
        inline-size: 16px;
        block-size: 16px;
        margin: 0;
        accent-color: var(--demo-accent);
      }
      .css-choice-demo empty-tortilla-checkbox [data-part='input']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-choice-demo empty-tortilla-checkbox [data-part='input']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-choice-demo empty-tortilla-checkbox label[data-empty-tortilla-component-name='label'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-choice-demo
        empty-tortilla-checkbox
        label[data-empty-tortilla-component-name='label'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
      }
      .css-choice-demo empty-tortilla-checkbox [data-part='helper'] {
        display: block;
        padding-inline-start: 26px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
    </style>
    <div class="css-choice-demo">
      ${renderFieldset(args, renderChoices({ list: 'choice-list' }))}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const root = canvasElement.querySelector('[data-empty-tortilla-component-name="fieldset"]')!;
    expect(root).toHaveAttribute('data-state', 'invalid');
    (canvasElement.querySelector('empty-tortilla-checkbox input') as HTMLElement).click();
    await waitFor(() => expect(root).toHaveAttribute('data-state', 'default'));
    expect(root.querySelector(':scope > [data-part="error"]')).toBeNull();
  }),
};
