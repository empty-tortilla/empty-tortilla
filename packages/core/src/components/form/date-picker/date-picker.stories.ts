import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/DatePicker',
  component: 'empty-tortilla-date-picker',
  tags: ['autodocs'],
  args: {
    live: 'polite',
    errorLive: 'polite',
    viewSelector: false,
    chooseMonthLabel: '{label}, choose month and year',
    chooseYearLabel: '{label}, choose year',
    backToDaysLabel: '{label}, back to days',
    previousYearLabel: 'Previous year',
    nextYearLabel: 'Next year',
    previousYearsLabel: 'Previous years',
    nextYearsLabel: 'Next years',
    previousMonthLabel: 'Previous month',
    nextMonthLabel: 'Next month',
    panelNameFormat: '{panel} — {label}',
    selectedAnnouncement: 'Selected: {value}',
    defaultOpen: false,
    strategy: 'absolute',
    rangeStartAnnouncement: '{value} selected as the start, choose the end date',
    selectedDayLabel: '{date}, selected',
    onEmptyTortillaDatePickerInvalidInput: fn(),
    unavailableDateAnnouncement: '{date} is not available',
    inputMode: 'text',
    dayLabel: 'Day',
    monthLabel: 'Month',
    yearLabel: 'Year',
    hourLabel: 'Hour',
    minuteLabel: 'Minute',
    secondLabel: 'Second',
    periodLabel: 'AM/PM',
    timeLabel: 'Time',
    dayPlaceholder: 'dd',
    monthPlaceholder: 'mm',
    yearPlaceholder: 'yyyy',
    numberOfMonths: 1,
    hourPlaceholder: 'hh',
    minutePlaceholder: 'mm',
    secondPlaceholder: 'ss',
    periodPlaceholder: '--',
    rangeStartLabel: '{label} start',
    rangeEndLabel: '{label} end',
    disableAnimations: false,
    disabled: false,
    firstDayOfWeek: 0,
    hourCycle: 24,
    invalid: false,
    invalidInputAnnouncement: 'Could not understand "{text}" — reverted to previous value',
    label: 'Appointment date',
    locale: 'en',
    minuteStep: 1,
    placeholder: 'Pick a date',
    placement: 'bottom-start',
    range: false,
    rangeDisplayFormat: '{start} – {end}',
    readonly: false,
    required: false,
    secondStep: 1,
    showSeconds: false,
    showTime: false,
    weekdayFormat: 'narrow',
    onEmptyTortillaDatePickerChange: fn(),
    onEmptyTortillaDatePickerOpen: fn(),
    onEmptyTortillaDatePickerClose: fn(),
  },
  argTypes: {
    defaultValue: { control: 'text' },
    defaultOpen: { control: 'boolean' },
    strategy: { control: 'inline-radio', options: ['absolute', 'fixed'] },
    zIndex: { control: 'number' },
    requiredMessage: { control: 'text' },
    ariaLabel: { control: 'text' },
    rangeStartAnnouncement: { control: 'text' },
    selectedDayLabel: { control: 'text' },
    live: { control: 'select', options: ['polite', 'assertive', 'off'] },
    errorLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    viewSelector: { control: 'boolean' },
    chooseMonthLabel: { control: 'text' },
    chooseYearLabel: { control: 'text' },
    backToDaysLabel: { control: 'text' },
    previousYearLabel: { control: 'text' },
    nextYearLabel: { control: 'text' },
    previousYearsLabel: { control: 'text' },
    nextYearsLabel: { control: 'text' },
    previousMonthLabel: { control: 'text' },
    nextMonthLabel: { control: 'text' },
    panelNameFormat: { control: 'text' },
    selectedAnnouncement: { control: 'text' },
    unavailableDateAnnouncement: { control: 'text' },
    name: { control: 'text' },
    calendarViewGridClass: { control: 'text' },
    calendarViewButtonClass: { control: 'text' },
    footerClass: { control: 'text' },
    inputMode: { control: 'inline-radio', options: ['text', 'segmented'] },
    dayLabel: { control: 'text' },
    monthLabel: { control: 'text' },
    yearLabel: { control: 'text' },
    hourLabel: { control: 'text' },
    minuteLabel: { control: 'text' },
    secondLabel: { control: 'text' },
    periodLabel: { control: 'text' },
    timeLabel: { control: 'text' },
    dayPlaceholder: { control: 'text' },
    monthPlaceholder: { control: 'text' },
    yearPlaceholder: { control: 'text' },
    hourPlaceholder: { control: 'text' },
    minutePlaceholder: { control: 'text' },
    secondPlaceholder: { control: 'text' },
    periodPlaceholder: { control: 'text' },
    rangeStartLabel: { control: 'text' },
    rangeEndLabel: { control: 'text' },
    segmentsClass: { control: 'text' },
    rangeSegmentsClass: { control: 'text' },
    segmentClass: { control: 'text' },
    separatorClass: { control: 'text' },
    openButtonClass: { control: 'text' },
    label: { control: 'text' },
    placeholder: { control: 'text' },
    value: { control: 'text' },
    minDate: { control: 'text' },
    maxDate: { control: 'text' },
    locale: { control: 'text' },
    displayFormat: { control: 'text' },
    open: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    invalid: { control: 'boolean' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    disabledDates: { control: 'object' },
    isDateUnavailable: {
      control: false,
      description:
        'A function (ISO date → boolean); see the calendar\'s "Unavailable dates" stories.',
    },
    numberOfMonths: { control: { type: 'number', min: 1, max: 4 } },
    calendarMonthsClass: { control: 'text' },
    calendarMonthCaptionClass: { control: 'text' },
    firstDayOfWeek: { control: { type: 'number', min: 0, max: 6 } },
    weekdayFormat: { control: { type: 'inline-radio' }, options: ['narrow', 'short'] },
    required: { control: 'boolean' },
    disableAnimations: { control: 'boolean' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    inputWrapperClass: { control: 'text' },
    triggerClass: { control: 'text' },
    iconClass: { control: 'text' },
    panelClass: { control: 'text' },
    calendarOuterClass: { control: 'text' },
    calendarHeaderClass: { control: 'text' },
    calendarGridClass: { control: 'text' },
    calendarDayCellClass: { control: 'text' },
    calendarDayButtonClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
    panelLabel: { control: 'text' },
    invalidInputAnnouncement: { control: 'text' },
    showTime: { control: 'boolean' },
    range: { control: 'boolean' },
    rangeDisplayFormat: { control: 'text' },
    minuteStep: { control: 'number' },
    secondStep: { control: 'number' },
    showSeconds: { control: 'boolean' },
    hourCycle: { control: 'inline-radio', options: [12, 24] },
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
    calendarSectionClass: { control: 'text' },
    timeSectionClass: { control: 'text' },
    calendarNavButtonClass: { control: 'text' },
    calendarMonthYearClass: { control: 'text' },
    calendarWeekdayClass: { control: 'text' },
    columnsClass: { control: 'text' },
    columnClass: { control: 'text' },
    columnLabelClass: { control: 'text' },
    columnListClass: { control: 'text' },
    optionClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderDatePicker = (
  args: Record<string, any>,
  slot: ReturnType<typeof html> = html``,
) => html`
  <empty-tortilla-date-picker
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label ?? 'Appointment date'}
    .placeholder=${args.placeholder ?? 'Pick a date'}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .value=${args.value}
    .minDate=${args.minDate}
    .maxDate=${args.maxDate}
    .disabledDates=${args.disabledDates}
    .isDateUnavailable=${args.isDateUnavailable}
    .numberOfMonths=${args.numberOfMonths ?? 1}
    .calendarMonthsClass=${args.calendarMonthsClass}
    .calendarMonthCaptionClass=${args.calendarMonthCaptionClass}
    .firstDayOfWeek=${args.firstDayOfWeek}
    .locale=${args.locale}
    .displayFormat=${args.displayFormat}
    .weekdayFormat=${args.weekdayFormat}
    .open=${args.open}
    ?disabled=${Boolean(args.disabled)}
    ?readonly=${Boolean(args.readonly)}
    ?invalid=${Boolean(args.invalid)}
    ?required=${Boolean(args.required)}
    ?disable-animations=${Boolean(args.disableAnimations)}
    .outerClass=${args.outerClass}
    .labelClass=${args.labelClass}
    .inputWrapperClass=${args.inputWrapperClass}
    .triggerClass=${args.triggerClass}
    .iconClass=${args.iconClass}
    .panelClass=${args.panelClass}
    .calendarOuterClass=${args.calendarOuterClass}
    .calendarHeaderClass=${args.calendarHeaderClass}
    .calendarGridClass=${args.calendarGridClass}
    .calendarDayCellClass=${args.calendarDayCellClass}
    .calendarDayButtonClass=${args.calendarDayButtonClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaDatePickerChange="${args.onEmptyTortillaDatePickerChange}"
    @emptyTortillaDatePickerOpen="${args.onEmptyTortillaDatePickerOpen}"
    @emptyTortillaDatePickerClose="${args.onEmptyTortillaDatePickerClose}"
    @emptyTortillaDatePickerInvalidInput="${args.onEmptyTortillaDatePickerInvalidInput}"
    .defaultValue=${args.defaultValue}
    ?default-open=${Boolean(args.defaultOpen)}
    .strategy=${args.strategy ?? 'absolute'}
    .zIndex=${args.zIndex}
    .requiredMessage=${args.requiredMessage}
    .ariaLabel=${args.ariaLabel ?? null}
    .rangeStartAnnouncement=${args.rangeStartAnnouncement ??
    '{value} selected as the start, choose the end date'}
    .selectedDayLabel=${args.selectedDayLabel ?? '{date}, selected'}
    .panelLabel=${args.panelLabel}
    .invalidInputAnnouncement=${args.invalidInputAnnouncement ??
    'Could not understand "{text}" — reverted to previous value'}
    .showTime=${Boolean(args.showTime)}
    ?range=${Boolean(args.range)}
    .rangeDisplayFormat=${args.rangeDisplayFormat ?? '{start} – {end}'}
    .minuteStep=${args.minuteStep ?? 1}
    .secondStep=${args.secondStep ?? 1}
    .showSeconds=${Boolean(args.showSeconds)}
    .hourCycle=${args.hourCycle ?? 24}
    .placement=${args.placement ?? 'bottom-start'}
    .calendarSectionClass=${args.calendarSectionClass}
    .timeSectionClass=${args.timeSectionClass}
    .calendarNavButtonClass=${args.calendarNavButtonClass}
    .calendarMonthYearClass=${args.calendarMonthYearClass}
    .calendarWeekdayClass=${args.calendarWeekdayClass}
    .columnsClass=${args.columnsClass}
    .columnClass=${args.columnClass}
    .columnLabelClass=${args.columnLabelClass}
    .columnListClass=${args.columnListClass}
    .optionClass=${args.optionClass}
    .inputMode=${args.inputMode ?? 'text'}
    .dayLabel=${args.dayLabel ?? 'Day'}
    .monthLabel=${args.monthLabel ?? 'Month'}
    .yearLabel=${args.yearLabel ?? 'Year'}
    .hourLabel=${args.hourLabel ?? 'Hour'}
    .minuteLabel=${args.minuteLabel ?? 'Minute'}
    .secondLabel=${args.secondLabel ?? 'Second'}
    .periodLabel=${args.periodLabel ?? 'AM/PM'}
    .timeLabel=${args.timeLabel ?? 'Time'}
    .dayPlaceholder=${args.dayPlaceholder ?? 'dd'}
    .monthPlaceholder=${args.monthPlaceholder ?? 'mm'}
    .yearPlaceholder=${args.yearPlaceholder ?? 'yyyy'}
    .hourPlaceholder=${args.hourPlaceholder ?? 'hh'}
    .minutePlaceholder=${args.minutePlaceholder ?? 'mm'}
    .secondPlaceholder=${args.secondPlaceholder ?? 'ss'}
    .periodPlaceholder=${args.periodPlaceholder ?? '--'}
    .rangeStartLabel=${args.rangeStartLabel ?? '{label} start'}
    .rangeEndLabel=${args.rangeEndLabel ?? '{label} end'}
    .segmentsClass=${args.segmentsClass}
    .rangeSegmentsClass=${args.rangeSegmentsClass}
    .segmentClass=${args.segmentClass}
    .separatorClass=${args.separatorClass}
    .openButtonClass=${args.openButtonClass}
    .footerClass=${args.footerClass}
    .viewSelector=${args.viewSelector ?? false}
    .chooseMonthLabel=${args.chooseMonthLabel ?? '{label}, choose month and year'}
    .chooseYearLabel=${args.chooseYearLabel ?? '{label}, choose year'}
    .backToDaysLabel=${args.backToDaysLabel ?? '{label}, back to days'}
    .previousYearLabel=${args.previousYearLabel ?? 'Previous year'}
    .nextYearLabel=${args.nextYearLabel ?? 'Next year'}
    .previousYearsLabel=${args.previousYearsLabel ?? 'Previous years'}
    .nextYearsLabel=${args.nextYearsLabel ?? 'Next years'}
    .calendarViewGridClass=${args.calendarViewGridClass}
    .calendarViewButtonClass=${args.calendarViewButtonClass}
    .previousMonthLabel=${args.previousMonthLabel ?? 'Previous month'}
    .nextMonthLabel=${args.nextMonthLabel ?? 'Next month'}
    .panelNameFormat=${args.panelNameFormat ?? '{panel} — {label}'}
    .selectedAnnouncement=${args.selectedAnnouncement ?? 'Selected: {value}'}
    .unavailableDateAnnouncement=${args.unavailableDateAnnouncement ?? '{date} is not available'}
    .name=${args.name}
  >
    ${slot}
  </empty-tortilla-date-picker>
`;

/**
 * Bare by design: the label, the trigger field and, once opened, the calendar in the page flow;
 * pick a day to fill the field.
 */
export const Default: Story = {
  args: { label: 'Appointment date', placeholder: 'Pick a date' },
  render: (args) => renderDatePicker(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaDatePickerOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden');
    });
  }),
};

export const WithValue: Story = {
  name: 'With pre-selected date',
  args: { value: '2026-03-16' },
  render: (args) => renderDatePicker(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
    expect(trigger.value).toMatch(/2026/);
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaDatePickerOpen).toHaveBeenCalledOnce();
  }),
};

/**
 * Type a date straight into the field, then press Enter or Tab away. It reads ISO dates, the
 * locale's numeric order and month names; text it cannot read goes back to the last value and
 * the field is marked invalid.
 */
export const ManualEntry: Story = {
  name: 'Manual entry — type a date',
  args: {
    label: 'Appointment date',
    placeholder: 'YYYY-MM-DD',
    helperText: 'For example 2026-08-23, 08/23/2026 or August 23, 2026',
  },
  render: (args) => renderDatePicker(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
    await userEvent.type(trigger, '2026-08-23');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => {
      expect(args.onEmptyTortillaDatePickerChange).toHaveBeenCalledOnce();
    });
    const call = args.onEmptyTortillaDatePickerChange.mock.calls[0][0];
    expect(call.detail).toBe('2026-08-23');
    await waitFor(() => {
      expect(trigger.value).not.toBe('');
    });
  }),
};

export const WithMinMax: Story = {
  name: 'With min/max date',
  args: { value: '2026-03-16', minDate: '2026-03-10', maxDate: '2026-03-25' },
  render: (args) => renderDatePicker(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaDatePickerOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      const disabledDays = canvasElement.querySelectorAll(
        '[data-part="day-button"][data-state="disabled"]',
      );
      expect(disabledDays.length).toBeGreaterThan(0);
    });
  }),
};

export const WithHelperText: Story = {
  name: 'With helper text',
  args: { helperText: 'Choose a future date' },
  render: (args) => renderDatePicker(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Choose a future date')).toBeInTheDocument();
  }),
};

export const Invalid: Story = {
  args: { invalid: true, errorText: 'A date is required' },
  render: (args) => renderDatePicker(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('A date is required')).toBeInTheDocument();
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    expect(trigger).toHaveAttribute('data-state', 'invalid');
  }),
};

export const Disabled: Story = {
  args: { disabled: true, value: '2026-03-16' },
  render: (args) => renderDatePicker(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    expect(trigger).toBeDisabled();
  }),
};

export const Readonly: Story = {
  args: { readonly: true, value: '2026-03-16' },
  render: (args) => renderDatePicker(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-date-picker')!;
    // Read-only is not disabled: the value is locked, the control is not switched off.
    expect(host).toHaveAttribute('readonly');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
  }),
};

export const CustomLocale: Story = {
  name: 'French locale',
  args: { locale: 'fr', value: '2026-03-16' },
  render: (args) => renderDatePicker(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaDatePickerOpen).toHaveBeenCalledOnce();
  }),
};

export const CustomFormat: Story = {
  name: 'Custom display format (DD/MM/YYYY)',
  args: { displayFormat: 'DD/MM/YYYY', value: '2026-03-16' },
  render: (args) => renderDatePicker(args),
  play: inTestRunner(async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
    expect(trigger.value).toMatch(/16\/03\/2026/);
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────
// The demo theme's text control (a bordered field that carries the focus outline for the
// bare input inside it), the popup recipe for the panel, and the calendar's own day grid.

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    value: '2026-03-16',
    helperText: 'Bookings open up to 30 days ahead',
    outerClass: 'relative inline-block w-64 max-w-full',
    labelClass: 'mb-1.5 block text-sm font-medium text-fg',
    inputWrapperClass:
      'flex min-h-9 w-full items-center gap-2 rounded-md border border-line-strong bg-surface px-3 shadow-sm motion-safe:transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring has-[[data-part=open-button]:focus-visible]:outline-transparent data-[state=open]:border-accent data-[state=invalid]:border-danger data-[state=readonly]:bg-subtle data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50',
    triggerClass:
      'w-full min-w-0 flex-1 truncate border-none bg-transparent p-0 text-sm text-fg outline-hidden placeholder:text-fg-subtle disabled:cursor-not-allowed',
    iconClass: 'shrink-0 text-fg-subtle',
    // The open button after the input: a square, with the icon centred.
    openButtonClass:
      'ms-auto grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-md text-fg-subtle motion-safe:transition-colors hover:bg-muted hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    // -mt-0.5: 6px under the field (the popover's 8px, less 2), so the panel covers the helper
    // line whole instead of leaving the top of its letters showing.
    panelClass:
      'absolute z-10 -mt-0.5 rounded-lg border border-line bg-surface p-3 shadow-md motion-safe:transition-[opacity,translate] motion-safe:duration-150 motion-safe:ease-out motion-safe:starting:translate-y-1 motion-safe:starting:opacity-0',
    calendarOuterClass: 'w-fit select-none',
    calendarHeaderClass:
      'mb-2 flex items-center justify-between gap-2 [&>button]:grid [&>button]:h-8 [&>button]:w-8 [&>button]:cursor-pointer [&>button]:place-items-center [&>button]:rounded-md [&>button]:text-fg-muted motion-safe:[&>button]:transition-colors [&>button:hover]:bg-muted [&>button:hover]:text-fg [&>button:focus-visible]:outline-2 [&>button:focus-visible]:outline-offset-2 [&>button:focus-visible]:outline-ring [&>span]:text-sm [&>span]:font-semibold [&>span]:tracking-tight [&>span]:text-fg',
    calendarGridClass:
      'w-full border-separate border-spacing-0.5 [&_th]:pb-2 [&_th]:text-xs [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-widest [&_th]:text-fg-subtle',
    calendarDayCellClass: 'p-0 text-center',
    calendarDayButtonClass:
      'h-9 w-9 cursor-pointer rounded-md text-sm text-fg motion-safe:transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=selected]:focus-visible:-outline-offset-4 data-[state=selected]:focus-visible:outline-on-accent data-[state=default]:hover:bg-muted data-[state=focused]:hover:bg-muted data-[today=true]:font-semibold data-[today=true]:ring-1 data-[today=true]:ring-inset data-[today=true]:ring-accent data-[state=selected]:bg-accent data-[state=selected]:font-medium data-[today=true]:data-[state=selected]:font-semibold data-[state=selected]:text-on-accent data-[state=selected]:hover:bg-accent-hover data-[outside-month=true]:text-fg-subtle data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'mt-1.5 block text-xs text-danger-fg',
  },
  render: (args) =>
    renderDatePicker(
      args,
      html`<empty-tortilla-icon
        slot="icon"
        icon="lucide:calendar-days"
        size="16"
      ></empty-tortilla-icon>`,
    ),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaDatePickerOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden');
    });
  }),
};

// ── Plain CSS styled ───────────────────────────────────────────────────────

/** The CSS stories' picker on the demo theme, shared by every CSS story below. */
const DATE_PICKER_CSS = `
      .css-date-picker-demo {
        display: inline-block;
        max-inline-size: 100%;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .css-date-picker-demo *,
      .css-date-picker-demo *::before,
      .css-date-picker-demo *::after {
        box-sizing: border-box;
      }
      /* No preflight here: an icon's svg is a block, so it centres in its box. */
      .css-date-picker-demo svg {
        display: block;
      }
      .css-date-picker-demo
        > empty-tortilla-date-picker
        > [data-empty-tortilla-component-name='date-picker'] {
        position: relative;
        display: inline-block;
        width: 256px;
        max-width: 100%;
      }
      .css-date-picker-demo
        empty-tortilla-label
        > [data-empty-tortilla-component-name='label'] {
        display: block;
        margin: 0 0 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      .css-date-picker-demo [data-part='input-wrapper'] {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 36px;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        cursor: text;
      }
      .css-date-picker-demo [data-part='input-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-date-picker-demo [data-part='input-wrapper'][data-state='open'] {
        border-color: var(--demo-accent);
      }
      .css-date-picker-demo [data-part='input-wrapper'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-date-picker-demo [data-part='input-wrapper'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .css-date-picker-demo [data-part='input-wrapper'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-date-picker-demo [data-part='trigger'] {
        flex: 1;
        width: 100%;
        min-width: 0;
        margin: 0;
        padding: 0;
        border: none;
        background: transparent;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        text-align: start;
        outline: 2px solid transparent;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .css-date-picker-demo [data-part='trigger']::placeholder {
        color: var(--demo-fg-subtle);
      }
      .css-date-picker-demo [data-part='trigger']:disabled {
        cursor: not-allowed;
      }
      .css-date-picker-demo [data-part='icon'] {
        display: inline-flex;
        flex-shrink: 0;
        color: var(--demo-fg-subtle);
      }
      /* The open button after the input (and after the segments): a square, with the icon
         centred. */
      .css-date-picker-demo
        [data-part='input-wrapper']:has([data-part='open-button']:focus-visible) {
        outline-color: transparent;
      }
      .css-date-picker-demo [data-part='open-button'] {
        display: grid;
        place-items: center;
        flex-shrink: 0;
        width: 28px;
        height: 28px;
        margin: 0;
        margin-inline-start: auto;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-subtle);
        font: inherit;
        cursor: pointer;
      }
      .css-date-picker-demo [data-part='open-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .css-date-picker-demo [data-part='open-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-date-picker-demo [data-part='open-button']:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-date-picker-demo [data-part='open-button'] {
          transition:
            color 0.15s,
            background-color 0.15s;
        }
      }
      /* The theme's display on the panel must not override the popover's hidden attribute. */
      .css-date-picker-demo [data-part='panel'][hidden] {
        display: none;
      }
      .css-date-picker-demo [data-part='panel'] {
        position: absolute;
        z-index: 10;
        /* 6px under the field (the popover's 8px, less 2): the panel covers the helper line
           whole instead of leaving the top of its letters showing. */
        margin-top: -2px;
        padding: 12px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
      }
      .css-date-picker-demo [data-empty-tortilla-component-name='calendar'] {
        width: fit-content;
        user-select: none;
      }
      .css-date-picker-demo [data-part='header'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 8px;
      }
      .css-date-picker-demo [data-part='previous-button'],
      .css-date-picker-demo [data-part='next-button'] {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        margin: 0;
        padding: 0;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg-muted);
        font: inherit;
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
      }
      .css-date-picker-demo [data-part='previous-button']:hover,
      .css-date-picker-demo [data-part='next-button']:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .css-date-picker-demo [data-part='previous-button']:focus-visible,
      .css-date-picker-demo [data-part='next-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-date-picker-demo [data-part='month-year'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        letter-spacing: -0.025em;
        color: var(--demo-fg);
      }
      .css-date-picker-demo [data-part='grid'] {
        width: 100%;
        border-collapse: separate;
        border-spacing: 2px;
      }
      .css-date-picker-demo [data-part='weekday'] {
        padding: 0 0 8px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        text-align: center;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        color: var(--demo-fg-subtle);
      }
      .css-date-picker-demo [data-part='day-cell'] {
        padding: 0;
        text-align: center;
      }
      .css-date-picker-demo [data-part='day-button'] {
        width: 36px;
        height: 36px;
        margin: 0;
        padding: 0;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        cursor: pointer;
      }
      /* Inside the day: the days sit 2px apart, so a ring outside one would cross its
         neighbours. On the selected day it is the light ring inside the fill. */
      .css-date-picker-demo [data-part='day-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-date-picker-demo [data-part='day-button'][data-state='selected']:focus-visible {
        outline-color: var(--demo-on-accent);
        outline-offset: -4px;
      }
      .css-date-picker-demo [data-part='day-button'][data-state='default']:hover,
      .css-date-picker-demo [data-part='day-button'][data-state='focused']:hover {
        background: var(--demo-muted);
      }
      /* Today: a ring and a heavier weight, not a colour of its own. */
      .css-date-picker-demo [data-part='day-button'][data-today='true'] {
        font-weight: 600;
        box-shadow: inset 0 0 0 1px var(--demo-accent);
      }
      /* Enabled days keep 4.5:1; only disabled ones fade further. */
      .css-date-picker-demo [data-part='day-button'][data-outside-month='true'] {
        color: var(--demo-fg-subtle);
      }
      .css-date-picker-demo [data-part='day-button'][data-state='selected'] {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-weight: 500;
      }
      /* Today, selected: it keeps today's weight. */
      .css-date-picker-demo [data-part='day-button'][data-today='true'][data-state='selected'] {
        font-weight: 600;
      }
      .css-date-picker-demo [data-part='day-button'][data-state='selected']:hover {
        background: var(--demo-accent-hover);
      }
      .css-date-picker-demo [data-part='day-button'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .css-date-picker-demo [data-part='helper'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-date-picker-demo [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-danger-fg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-date-picker-demo [data-part='input-wrapper'],
        .css-date-picker-demo [data-part='previous-button'],
        .css-date-picker-demo [data-part='next-button'],
        .css-date-picker-demo [data-part='day-button'] {
          transition:
            color 0.15s,
            background-color 0.15s,
            border-color 0.15s;
        }
        .css-date-picker-demo [data-part='panel'] {
          transition:
            opacity 0.15s ease-out,
            translate 0.15s ease-out;
        }
        @starting-style {
          .css-date-picker-demo [data-part='panel'] {
            opacity: 0;
            translate: 0 4px;
          }
        }
      }
`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { value: '2026-03-16', helperText: 'Bookings open up to 30 days ahead' },
  render: (args) => html`
    <style>
      ${DATE_PICKER_CSS}
    </style>
    <div class="css-date-picker-demo">
      ${renderDatePicker(
        args,
        html`
          <empty-tortilla-icon
            slot="icon"
            icon="lucide:calendar-days"
            size="16"
          ></empty-tortilla-icon>
        `,
      )}
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaDatePickerOpen).toHaveBeenCalledOnce();
  }),
};

// ── Range ──────────────────────────────────────────────────────────────────

const RANGE_ARGS = {
  label: 'Stay',
  placeholder: 'Check-in – check-out',
  range: true,
  value: ['2026-03-10', '2026-03-14'],
  helperText: 'Two dates: the panel closes after the second',
};

const pickRange = async (args: Record<string, any>, canvasElement: HTMLElement) => {
  const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
  await userEvent.click(trigger);
  await waitFor(() => {
    expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden');
  });
  const day = (iso: string) =>
    canvasElement.querySelector<HTMLElement>(`[data-date="${iso}"] [data-part="day-button"]`)!;
  await userEvent.click(day('2026-03-20'));
  // The first day keeps the panel open.
  expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden');
  expect(args.onEmptyTortillaDatePickerChange).not.toHaveBeenCalled();
  await userEvent.click(day('2026-03-24'));
  await waitFor(() => expect(args.onEmptyTortillaDatePickerChange).toHaveBeenCalledOnce());
  const detail = (args.onEmptyTortillaDatePickerChange as ReturnType<typeof fn>).mock.calls[0][0]
    .detail;
  // A range is its two ends.
  expect(detail).toEqual(['2026-03-20', '2026-03-24']);
  await waitFor(() => {
    expect(canvasElement.querySelector('[data-part="panel"]')).toHaveAttribute('hidden');
  });
};

/** The value is the two ends `[start, end]`; the panel closes after the second day. */
export const Range: Story = {
  args: RANGE_ARGS,
  render: (args) => renderDatePicker(args),
  play: inTestRunner(async ({ args, canvasElement }) => pickRange(args, canvasElement)),
};

export const TailwindRange: Story = {
  name: 'Tailwind — Range',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    ...RANGE_ARGS,
    outerClass: 'relative inline-block w-72 max-w-full',
    // Cells touch along a week so the span reads as one strip: the ends keep their outer
    // corners, the inside is the accent tint, and a preview (before the second click) is the
    // neutral hover fill. The preview rule stacks two variants so it outranks the tint.
    calendarGridClass:
      'w-full border-separate border-spacing-x-0 border-spacing-y-0.5 [&_th]:pb-2 [&_th]:text-xs [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-widest [&_th]:text-fg-subtle',
    calendarDayCellClass:
      'p-0 text-center data-[range=middle]:bg-accent-soft data-[range=start]:rounded-s-md data-[range=start]:bg-accent-soft data-[range=end]:rounded-e-md data-[range=end]:bg-accent-soft data-[preview=true]:data-[range]:bg-muted',
    calendarDayButtonClass:
      'h-9 w-9 cursor-pointer rounded-md text-sm text-fg motion-safe:transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=selected]:focus-visible:-outline-offset-4 data-[state=selected]:focus-visible:outline-on-accent data-[state=default]:hover:bg-muted data-[state=focused]:hover:bg-muted data-[today=true]:font-semibold data-[today=true]:ring-1 data-[today=true]:ring-inset data-[today=true]:ring-accent data-[state=selected]:bg-accent data-[state=selected]:font-medium data-[today=true]:data-[state=selected]:font-semibold data-[state=selected]:text-on-accent data-[state=selected]:hover:bg-accent-hover data-[state=in-range]:text-accent-fg data-[state=in-range]:hover:ring-1 data-[state=in-range]:hover:ring-inset data-[state=in-range]:hover:ring-accent data-[outside-month=true]:text-fg-subtle data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled',
  },
  render: (args) =>
    renderDatePicker(
      args,
      html`<empty-tortilla-icon
        slot="icon"
        icon="lucide:calendar-range"
        size="16"
      ></empty-tortilla-icon>`,
    ),
  play: inTestRunner(async ({ args, canvasElement }) => pickRange(args, canvasElement)),
};

/** The range band, scoped under its own class so it does not restyle the other stories. */
const RANGE_CSS = `
      /* Range: cells touch along a week so the span reads as one strip. The ends keep their
         outer corners, the inside is the accent tint, and the preview before the second
         click is the neutral hover fill. */
      .css-date-picker-demo.css-date-picker-range
        > empty-tortilla-date-picker
        > [data-empty-tortilla-component-name='date-picker'] {
        width: 288px;
      }
      .css-date-picker-demo.css-date-picker-range [data-part='grid'] {
        border-spacing: 0 2px;
      }
      .css-date-picker-demo.css-date-picker-range [data-part='day-cell'][data-range] {
        background: var(--demo-accent-soft);
      }
      .css-date-picker-demo.css-date-picker-range [data-part='day-cell'][data-range='start'] {
        border-start-start-radius: var(--demo-radius);
        border-end-start-radius: var(--demo-radius);
      }
      .css-date-picker-demo.css-date-picker-range [data-part='day-cell'][data-range='end'] {
        border-start-end-radius: var(--demo-radius);
        border-end-end-radius: var(--demo-radius);
      }
      .css-date-picker-demo.css-date-picker-range [data-part='day-cell'][data-range][data-preview='true'] {
        background: var(--demo-muted);
      }
      .css-date-picker-demo.css-date-picker-range [data-part='day-button'][data-state='in-range'] {
        color: var(--demo-accent-fg);
      }
      .css-date-picker-demo.css-date-picker-range [data-part='day-button'][data-state='in-range']:hover {
        box-shadow: inset 0 0 0 1px var(--demo-accent);
      }
`;

export const CSSRange: Story = {
  name: 'CSS — Range',
  parameters: { tailwind: false },
  args: RANGE_ARGS,
  render: (args) => html`
    <style>
      ${DATE_PICKER_CSS}
      ${RANGE_CSS}
    </style>
    <div class="css-date-picker-demo css-date-picker-range">
      ${renderDatePicker(
        args,
        html`
          <empty-tortilla-icon
            slot="icon"
            icon="lucide:calendar-range"
            size="16"
          ></empty-tortilla-icon>
        `,
      )}
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => pickRange(args, canvasElement)),
};

// ── Segmented input ────────────────────────────────────────────────────────
// The styled pairs reuse the Styled stories' classes and stylesheet: only the trigger differs.

const CALENDAR_ICON = html`<empty-tortilla-icon
  slot="icon"
  icon="lucide:calendar-days"
  size="16"
></empty-tortilla-icon>`;

const typeSegmentedDate = async (canvasElement: HTMLElement, args: any) => {
  const segments = canvasElement.querySelectorAll<HTMLElement>('[data-part="segment"]');
  expect(segments.length).toBeGreaterThanOrEqual(3);
  expect(canvasElement.querySelector('[data-part="trigger"]')).toBeNull();
  segments[0].focus();
  // en: month, day, year — every segment fills and hands focus to the next.
  await userEvent.keyboard('03162026');
  await waitFor(() => expect(args.onEmptyTortillaDatePickerChange).toHaveBeenCalled());
  expect(args.onEmptyTortillaDatePickerChange.mock.calls.at(-1)[0].detail).toBe('2026-03-16');
  await userEvent.keyboard('{ArrowUp}');
  // The model steps at once; the attribute lands on the next frame.
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-type="year"]')).toHaveAttribute(
      'aria-valuenow',
      '2027',
    ),
  );
};

/**
 * `inputMode="segmented"`: month, day and year (in the locale's order) as separate segments.
 * Click or Tab to one, type digits (each segment fills and moves on), or press ArrowUp and
 * ArrowDown to step it. The calendar button opens the calendar.
 */
export const Segmented: Story = {
  name: 'Segmented input',
  args: { label: 'Appointment date', inputMode: 'segmented' },
  render: (args) => renderDatePicker(args, CALENDAR_ICON),
  play: inTestRunner(async ({ args, canvasElement }) => {
    await typeSegmentedDate(canvasElement, args);
    await userEvent.click(canvasElement.querySelector('[data-part="open-button"]')!);
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden');
    });
  }),
};

// The focused segment is the accent fill and the field carries the outline; the open button
// has its own outline, so the field's steps aside while the button holds focus.
/**
 * `inputMode="segmented"`: month, day and year (in the locale's order) as separate segments.
 * Click or Tab to one, type digits (each segment fills and moves on), or press ArrowUp and
 * ArrowDown to step it. The calendar button opens the calendar.
 */
export const TailwindSegmented: Story = {
  name: 'Tailwind — Segmented',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    value: undefined,
    inputMode: 'segmented',
    helperText: 'Type the date, or open the calendar.',
    segmentsClass: 'flex min-w-0 items-center text-sm tabular-nums text-fg',
    segmentClass:
      'rounded-sm px-0.5 outline-hidden data-[state=empty]:not-focus:text-fg-subtle focus:bg-accent focus:text-on-accent',
    separatorClass: 'px-0.5 text-fg-subtle',
  },
  render: (args) => renderDatePicker(args, CALENDAR_ICON),
  play: inTestRunner(async ({ args, canvasElement }) => typeSegmentedDate(canvasElement, args)),
};

/** The segments and the open button, on the same theme as the CSS — Styled story. */
const SEGMENT_CSS = `
      .css-date-picker-demo.css-date-picker-segmented [data-part='segments'] {
        display: flex;
        align-items: center;
        min-width: 0;
        font-size: 14px;
        line-height: 20px;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg);
      }
      .css-date-picker-demo.css-date-picker-segmented [data-part='segment'] {
        padding: 0 2px;
        border-radius: var(--demo-radius-sm);
        outline: 2px solid transparent;
      }
      .css-date-picker-demo.css-date-picker-segmented [data-part='segment'][data-state='empty'] {
        color: var(--demo-fg-subtle);
      }
      .css-date-picker-demo.css-date-picker-segmented [data-part='segment']:focus {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .css-date-picker-demo.css-date-picker-segmented [data-part='separator'] {
        padding: 0 2px;
        color: var(--demo-fg-subtle);
      }
`;

/**
 * `inputMode="segmented"`: month, day and year (in the locale's order) as separate segments.
 * Click or Tab to one, type digits (each segment fills and moves on), or press ArrowUp and
 * ArrowDown to step it. The calendar button opens the calendar.
 */
export const CSSSegmented: Story = {
  name: 'CSS — Segmented',
  parameters: { tailwind: false },
  args: {
    label: 'Appointment date',
    inputMode: 'segmented',
    helperText: 'Type the date, or open the calendar.',
  },
  render: (args) => html`
    <style>
      ${DATE_PICKER_CSS}
      ${SEGMENT_CSS}
    </style>
    <div class="css-date-picker-demo css-date-picker-segmented">
      ${renderDatePicker(args, CALENDAR_ICON)}
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => typeSegmentedDate(canvasElement, args)),
};

// ── Segmented range ────────────────────────────────────────────────────────
// `inputMode="segmented"` with `range`: two segment groups (start and end) around the range
// separator, inside one `range-segments` group, and one open button for the shared calendar.
// The field and the calendar are the Range stories'; the segments are the Segmented ones'.

const SEGMENTED_RANGE_ARGS = {
  ...RANGE_ARGS,
  inputMode: 'segmented',
  helperText: 'Type both dates, or open the calendar.',
};

const segmentedRangePlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const groups = canvasElement.querySelectorAll(
    '[data-part="range-segments"] > [data-part="segments"]',
  );
  expect(groups).toHaveLength(2);
  expect(groups[0]).toHaveAccessibleName('Stay start');
  expect(groups[1]).toHaveAccessibleName('Stay end');
  await userEvent.click(canvasElement.querySelector<HTMLElement>('[data-part="open-button"]')!);
  await waitFor(() => {
    expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden');
  });
  expect(canvasElement.querySelectorAll('[data-part="day-cell"][data-range]').length).toBe(5);
};

// The range-segments group lays the two segment groups out as a row (`rangeSegmentsClass`).
/**
 * Segmented entry for a range: a start and an end group of segments, typed the same way, and
 * one calendar button for both.
 */
export const TailwindSegmentedRange: Story = {
  name: 'Tailwind — Segmented range',
  parameters: { tailwind: true },
  args: {
    ...TailwindRange.args,
    ...SEGMENTED_RANGE_ARGS,
    inputWrapperClass:
      'flex min-h-9 w-full items-center gap-2 rounded-md border border-line-strong bg-surface px-3 shadow-sm motion-safe:transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring has-[[data-part=open-button]:focus-visible]:outline-transparent data-[state=open]:border-accent data-[state=invalid]:border-danger data-[state=readonly]:bg-subtle data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50',
    rangeSegmentsClass: 'flex min-w-0 flex-wrap items-center gap-x-1 py-1',
    segmentsClass: TailwindSegmented.args!.segmentsClass,
    segmentClass: TailwindSegmented.args!.segmentClass,
    separatorClass: TailwindSegmented.args!.separatorClass,
  },
  render: (args) =>
    renderDatePicker(
      args,
      html`<empty-tortilla-icon
        slot="icon"
        icon="lucide:calendar-range"
        size="16"
      ></empty-tortilla-icon>`,
    ),
  play: inTestRunner(segmentedRangePlay),
};

/** The two groups side by side, wrapping onto a second line on a narrow field. */
const SEGMENTED_RANGE_CSS = `
      .css-date-picker-demo.css-date-picker-segmented [data-part='range-segments'] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        column-gap: 4px;
        min-width: 0;
        padding: 4px 0;
      }
`;

/**
 * Segmented entry for a range: a start and an end group of segments, typed the same way, and
 * one calendar button for both.
 */
export const CSSSegmentedRange: Story = {
  name: 'CSS — Segmented range',
  parameters: { tailwind: false },
  args: SEGMENTED_RANGE_ARGS,
  render: (args) => html`
    <style>
      ${DATE_PICKER_CSS}
      ${RANGE_CSS}
      ${SEGMENT_CSS}
      ${SEGMENTED_RANGE_CSS}
    </style>
    <div class="css-date-picker-demo css-date-picker-range css-date-picker-segmented">
      ${renderDatePicker(
        args,
        html`
          <empty-tortilla-icon
            slot="icon"
            icon="lucide:calendar-range"
            size="16"
          ></empty-tortilla-icon>
        `,
      )}
    </div>
  `,
  play: inTestRunner(segmentedRangePlay),
};

// ── Clear button (a consumer's own reset, in the panel's `footer` slot) ─────
// A day pick closes the panel by itself, so no Done button is needed here; a Clear button
// empties the value through the mutable prop and leaves the panel open for a new pick.

const clearDatePicker = (e: Event) => {
  const host = (e.target as HTMLElement).closest('empty-tortilla-date-picker') as HTMLElement & {
    value?: string;
  };
  host.value = '';
};

const clearButtonPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const trigger = canvasElement.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
  expect(trigger.value).toMatch(/2026/);
  await userEvent.click(trigger);
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden'),
  );
  await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
  await waitFor(() => expect(trigger.value).toBe(''));
  expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden');
};

export const TailwindClearButton: Story = {
  name: 'Tailwind — Clear button',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    footerClass: 'mt-2 flex justify-end border-t border-line pt-2',
  },
  render: (args) =>
    renderDatePicker(
      args,
      html`${CALENDAR_ICON}
        <button
          slot="footer"
          type="button"
          class="h-8 cursor-pointer rounded-md px-3 text-sm font-medium text-fg motion-safe:transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          @click=${clearDatePicker}
        >
          Clear
        </button>`,
    ),
  play: inTestRunner(clearButtonPlay),
};

const CLEAR_CSS = `
      .css-date-picker-demo.css-date-picker-clear [data-part='footer'] {
        display: flex;
        justify-content: flex-end;
        margin-top: 8px;
        padding-top: 8px;
        border-top: 1px solid var(--demo-line);
      }
      .css-date-picker-demo.css-date-picker-clear [data-part='footer'] button {
        margin: 0;
        height: 32px;
        padding: 0 12px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        cursor: pointer;
      }
      .css-date-picker-demo.css-date-picker-clear [data-part='footer'] button:hover {
        background: var(--demo-muted);
      }
      .css-date-picker-demo.css-date-picker-clear [data-part='footer'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-date-picker-demo.css-date-picker-clear [data-part='footer'] button {
          transition: background-color 0.15s;
        }
      }
`;

export const CSSClearButton: Story = {
  name: 'CSS — Clear button',
  parameters: { tailwind: false },
  args: { value: '2026-03-16', helperText: 'Bookings open up to 30 days ahead' },
  render: (args) => html`
    <style>
      ${DATE_PICKER_CSS}
      ${CLEAR_CSS}
    </style>
    <div class="css-date-picker-demo css-date-picker-clear">
      ${renderDatePicker(
        args,
        html`${CALENDAR_ICON}
          <button slot="footer" type="button" @click=${clearDatePicker}>Clear</button>`,
      )}
    </div>
  `,
  play: inTestRunner(clearButtonPlay),
};

// ── Month and year selector (`viewSelector`, forwarded to the calendar) ─────
// The panel's month-year label is a button: months of the year, then a twelve-year page.

const viewSelectorPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!);
  // Each opening renders a fresh calendar: the label to click is the open panel's, not the
  // one the closed panel held a moment before (clicking that detached button did nothing).
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden'),
  );
  const label = await waitFor(() => {
    const el = canvasElement.querySelector<HTMLButtonElement>(
      '[data-part="panel"] [data-part="month-year"]',
    );
    expect(el?.tagName).toBe('BUTTON');
    return el!;
  });
  await userEvent.click(label);
  await userEvent.click(label);
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="view-grid"]')).toHaveAttribute(
      'data-view',
      'years',
    ),
  );
  // 2026 sits on the 2016–2027 page; the next page holds 2029.
  await userEvent.click(canvasElement.querySelector<HTMLElement>('[data-part="next-button"]')!);
  await userEvent.click(await canvas.findByRole('button', { name: '2029' }));
  await userEvent.click(await canvas.findByRole('button', { name: 'June' }));
  await waitFor(() => expect(label).toHaveTextContent('June 2029'));
};

// The label is a ghost button; the month or year on view carries a ring until it is also the
// selected one, which is the accent fill.
const VIEW_TW = {
  calendarMonthYearClass:
    'h-8 cursor-pointer whitespace-nowrap rounded-md px-2 text-sm font-semibold tracking-tight text-fg motion-safe:transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  calendarViewGridClass: 'grid w-64 max-w-full grid-cols-3 gap-1 data-[view=years]:grid-cols-4',
  calendarViewButtonClass:
    'h-9 cursor-pointer rounded-md px-2 text-sm text-fg motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=default]:hover:bg-muted data-[state=default]:data-[current=true]:ring-1 data-[state=default]:data-[current=true]:ring-inset data-[state=default]:data-[current=true]:ring-line-strong data-[state=selected]:bg-accent data-[state=selected]:font-medium data-[state=selected]:text-on-accent data-[state=selected]:hover:bg-accent-hover data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled',
};

export const TailwindViewSelector: Story = {
  name: 'Tailwind — Month and year selector',
  parameters: { tailwind: true },
  // The Styled header styles every direct button as a 32 px square (the arrows); the label
  // is a button now too, so the arrows are targeted by part here.
  args: {
    ...TailwindStyled.args,
    viewSelector: true,
    calendarHeaderClass:
      'mb-2 flex items-center justify-between gap-2 [&>[data-part=previous-button]]:grid [&>[data-part=previous-button]]:h-8 [&>[data-part=previous-button]]:w-8 [&>[data-part=previous-button]]:cursor-pointer [&>[data-part=previous-button]]:place-items-center [&>[data-part=previous-button]]:rounded-md [&>[data-part=previous-button]]:text-fg-muted motion-safe:[&>[data-part=previous-button]]:transition-colors [&>[data-part=previous-button]:hover]:bg-muted [&>[data-part=previous-button]:hover]:text-fg [&>[data-part=previous-button]:focus-visible]:outline-2 [&>[data-part=previous-button]:focus-visible]:outline-offset-2 [&>[data-part=previous-button]:focus-visible]:outline-ring [&>[data-part=next-button]]:grid [&>[data-part=next-button]]:h-8 [&>[data-part=next-button]]:w-8 [&>[data-part=next-button]]:cursor-pointer [&>[data-part=next-button]]:place-items-center [&>[data-part=next-button]]:rounded-md [&>[data-part=next-button]]:text-fg-muted motion-safe:[&>[data-part=next-button]]:transition-colors [&>[data-part=next-button]:hover]:bg-muted [&>[data-part=next-button]:hover]:text-fg [&>[data-part=next-button]:focus-visible]:outline-2 [&>[data-part=next-button]:focus-visible]:outline-offset-2 [&>[data-part=next-button]:focus-visible]:outline-ring',
    ...VIEW_TW,
  },
  render: TailwindStyled.render,
  play: inTestRunner(viewSelectorPlay),
};

const VIEW_CSS = `
      /* The label is a ghost button here. */
      .css-date-picker-demo.css-date-picker-views button[data-part='month-year'] {
        margin: 0;
        height: 32px;
        padding: 0 8px;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        letter-spacing: -0.025em;
        white-space: nowrap;
        cursor: pointer;
      }
      .css-date-picker-demo.css-date-picker-views button[data-part='month-year']:hover {
        background: var(--demo-muted);
      }
      .css-date-picker-demo.css-date-picker-views button[data-part='month-year']:focus-visible,
      .css-date-picker-demo.css-date-picker-views [data-part='view-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-date-picker-demo.css-date-picker-views [data-part='view-grid'] {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 4px;
        width: 256px;
        max-width: 100%;
      }
      .css-date-picker-demo.css-date-picker-views [data-part='view-grid'][data-view='years'] {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
      .css-date-picker-demo.css-date-picker-views [data-part='view-button'] {
        height: 36px;
        margin: 0;
        padding: 0 8px;
        border: none;
        border-radius: var(--demo-radius);
        background: transparent;
        color: var(--demo-fg);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        cursor: pointer;
      }
      .css-date-picker-demo.css-date-picker-views [data-part='view-button'][data-state='default']:hover {
        background: var(--demo-muted);
      }
      .css-date-picker-demo.css-date-picker-views
        [data-part='view-button'][data-state='default'][data-current='true'] {
        box-shadow: inset 0 0 0 1px var(--demo-line-strong);
      }
      .css-date-picker-demo.css-date-picker-views [data-part='view-button'][data-state='selected'] {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-weight: 500;
      }
      .css-date-picker-demo.css-date-picker-views
        [data-part='view-button'][data-state='selected']:hover {
        background: var(--demo-accent-hover);
      }
      .css-date-picker-demo.css-date-picker-views [data-part='view-button'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-date-picker-demo.css-date-picker-views button[data-part='month-year'],
        .css-date-picker-demo.css-date-picker-views [data-part='view-button'] {
          transition:
            color 0.15s,
            background-color 0.15s;
        }
      }
`;

export const CSSViewSelector: Story = {
  name: 'CSS — Month and year selector',
  parameters: { tailwind: false },
  args: { ...CSSStyled.args, viewSelector: true },
  render: (args) => html`
    <style>
      ${DATE_PICKER_CSS}
      ${VIEW_CSS}
    </style>
    <div class="css-date-picker-demo css-date-picker-views">
      ${renderDatePicker(args, CALENDAR_ICON)}
    </div>
  `,
  play: inTestRunner(viewSelectorPlay),
};

// ── Date presets (quick select in the panel's `footer` slot) ────────────────
// Buttons that set a whole span at once — "Past 7 days", "This month" — next to two months
// of calendar. Each writes the mutable `value` (the two ends) and closes the panel; the
// calendar stays for any other span. Composition only: the footer slot and `value`.

const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Each preset as its two ends, counted from today. */
const PRESETS: Array<{ label: string; range: () => [string, string] }> = [
  {
    label: 'Past 7 days',
    range: () => {
      const end = new Date();
      const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 6);
      return [isoDay(start), isoDay(end)];
    },
  },
  {
    label: 'Past 30 days',
    range: () => {
      const end = new Date();
      const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 29);
      return [isoDay(start), isoDay(end)];
    },
  },
  {
    label: 'This month',
    range: () => {
      const now = new Date();
      return [
        isoDay(new Date(now.getFullYear(), now.getMonth(), 1)),
        isoDay(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
      ];
    },
  },
  {
    label: 'Next month',
    range: () => {
      const now = new Date();
      return [
        isoDay(new Date(now.getFullYear(), now.getMonth() + 1, 1)),
        isoDay(new Date(now.getFullYear(), now.getMonth() + 2, 0)),
      ];
    },
  },
];

const applyPreset = (e: Event, range: [string, string]) => {
  const host = (e.target as HTMLElement).closest('empty-tortilla-date-picker') as HTMLElement & {
    value?: string[];
    open?: boolean;
  };
  host.value = range;
  host.open = false;
};

const presetButtons = (buttonClass?: string) =>
  PRESETS.map(
    (p) =>
      html`<button
        slot="footer"
        type="button"
        class=${buttonClass ?? ''}
        @click=${(e: Event) => applyPreset(e, p.range())}
      >
        ${p.label}
      </button>`,
  );

const presetsPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const host = canvasElement.querySelector('empty-tortilla-date-picker') as HTMLElement & {
    value?: string[];
  };
  await userEvent.click(canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!);
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden'),
  );
  expect(canvasElement.querySelectorAll('[data-part="grid"]')).toHaveLength(2);
  await userEvent.click(canvas.getByRole('button', { name: 'This month' }));
  await waitFor(() => expect(host.value).toEqual(PRESETS[2].range()));
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="panel"]')).toHaveAttribute('hidden'),
  );
};

const PRESETS_ARGS = {
  label: 'Report period',
  placeholder: 'Pick a period',
  range: true,
  value: undefined,
  numberOfMonths: 2,
  helperText: 'A preset, or any two days',
};

export const TailwindDatePresets: Story = {
  name: 'Tailwind — Date presets',
  parameters: { tailwind: true },
  args: {
    ...TailwindRange.args,
    ...PRESETS_ARGS,
    outerClass: 'relative inline-block w-80 max-w-full',
    // Two months side by side when the screen has room, stacked on a phone; the panel scrolls
    // rather than run past the bottom of a short viewport.
    panelClass:
      'absolute z-10 -mt-0.5 w-max max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-7.5rem)] overflow-y-auto rounded-lg border border-line bg-surface p-3 shadow-md motion-safe:transition-[opacity,translate] motion-safe:duration-150 motion-safe:ease-out motion-safe:starting:translate-y-1 motion-safe:starting:opacity-0',
    calendarMonthsClass: 'flex flex-wrap gap-6',
    calendarMonthCaptionClass:
      'mb-1 text-center text-xs font-semibold uppercase tracking-widest text-fg-subtle',
    footerClass: 'mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3',
  },
  render: (args) =>
    renderDatePicker(
      args,
      html`${CALENDAR_ICON}
      ${presetButtons(
        'cursor-pointer rounded-full border border-line-strong bg-surface px-3 py-1 text-xs font-medium text-fg motion-safe:transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
      )}`,
    ),
  play: inTestRunner(presetsPlay),
};

const PRESETS_CSS = `
      .css-date-picker-demo.css-date-picker-presets
        > empty-tortilla-date-picker
        > [data-empty-tortilla-component-name='date-picker'] {
        width: 320px;
      }
      /* Two months side by side when the screen has room, stacked on a phone; the panel
         scrolls rather than run past the bottom of a short viewport. */
      .css-date-picker-demo.css-date-picker-presets [data-part='panel'] {
        width: max-content;
        max-width: calc(100vw - 32px);
        max-height: calc(100dvh - 120px);
        overflow-y: auto;
      }
      .css-date-picker-demo.css-date-picker-presets [data-part='months'] {
        display: flex;
        flex-wrap: wrap;
        gap: 24px;
      }
      .css-date-picker-demo.css-date-picker-presets [data-part='month-caption'] {
        margin: 0 0 4px;
        text-align: center;
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
      .css-date-picker-demo.css-date-picker-presets [data-part='footer'] {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 12px;
        padding-top: 12px;
        border-top: 1px solid var(--demo-line);
      }
      .css-date-picker-demo.css-date-picker-presets [data-part='footer'] button {
        margin: 0;
        padding: 4px 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: 9999px;
        background: var(--demo-surface);
        color: var(--demo-fg);
        font: inherit;
        font-size: 12px;
        line-height: 16px;
        font-weight: 500;
        cursor: pointer;
      }
      .css-date-picker-demo.css-date-picker-presets [data-part='footer'] button:hover {
        background: var(--demo-muted);
      }
      .css-date-picker-demo.css-date-picker-presets [data-part='footer'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-date-picker-demo.css-date-picker-presets [data-part='footer'] button {
          transition: background-color 0.15s;
        }
      }
`;

export const CSSDatePresets: Story = {
  name: 'CSS — Date presets',
  parameters: { tailwind: false },
  args: { ...PRESETS_ARGS },
  render: (args) => html`
    <style>
      ${DATE_PICKER_CSS}
      ${RANGE_CSS}
      ${PRESETS_CSS}
    </style>
    <div class="css-date-picker-demo css-date-picker-range css-date-picker-presets">
      ${renderDatePicker(args, html`${CALENDAR_ICON}${presetButtons()}`)}
    </div>
  `,
  play: inTestRunner(presetsPlay),
};

// ── Date and time (`showTime`) ──────────────────────────────────────────────
// The panel holds the calendar and the inline time-picker's spin columns, side by side when
// the screen has room and stacked on a phone. A day pick no longer closes the panel (the time
// is still to come), so a Done button in the footer does.

const closeDatePicker = (e: Event) => {
  const host = (e.target as HTMLElement).closest('empty-tortilla-date-picker') as HTMLElement & {
    open?: boolean;
  };
  host.open = false;
};

const dateTimePlay = async ({
  args,
  canvasElement,
}: {
  args: Record<string, any>;
  canvasElement: HTMLElement;
}) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!);
  const panel = canvasElement.querySelector('[data-part="panel"]')!;
  await waitFor(() => expect(panel).not.toHaveAttribute('hidden'));
  expect(canvasElement.querySelectorAll('[data-part="column"]')).toHaveLength(2);
  await userEvent.click(
    canvasElement.querySelector<HTMLElement>('[data-date="2026-03-18"] [data-part="day-button"]')!,
  );
  // The day keeps the panel open and keeps the time already chosen.
  await waitFor(() =>
    expect(args.onEmptyTortillaDatePickerChange.mock.calls.at(-1)[0].detail).toBe(
      '2026-03-18T14:30',
    ),
  );
  expect(panel).not.toHaveAttribute('hidden');
  await userEvent.click(canvas.getByRole('button', { name: 'Done' }));
  await waitFor(() => expect(panel).toHaveAttribute('hidden'));
};

const DATE_TIME_ARGS = {
  label: 'Appointment',
  placeholder: 'Pick a date and time',
  showTime: true,
  value: '2026-03-16T14:30',
  minuteStep: 15,
  hourCycle: 24,
  helperText: 'Slots start every 15 minutes',
};

export const TailwindDateTime: Story = {
  name: 'Tailwind — Date and time',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    ...DATE_TIME_ARGS,
    // The panel sizes to its content (the calendar beside the columns), never past the screen.
    panelClass:
      'absolute z-10 -mt-0.5 grid w-max max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-7.5rem)] gap-3 overflow-y-auto rounded-lg border border-line bg-surface p-3 shadow-md sm:grid-cols-[auto_auto] motion-safe:transition-[opacity,translate] motion-safe:duration-150 motion-safe:ease-out motion-safe:starting:translate-y-1 motion-safe:starting:opacity-0',
    timeSectionClass: 'min-w-0',
    // The columns are one bordered box: each column a listbox (the list is the Tab stop, an
    // inset outline as the box clips), the time-picker's own option look inside.
    columnsClass: 'flex divide-x divide-line overflow-hidden rounded-md border border-line',
    columnClass: 'flex min-w-0 flex-1 flex-col sm:w-16 sm:flex-none',
    columnLabelClass:
      'border-b border-line bg-subtle py-2 text-center text-xs font-semibold uppercase tracking-widest text-fg-subtle',
    columnListClass:
      'flex h-40 flex-col gap-0.5 overflow-y-auto scroll-py-1 p-1 [scrollbar-width:thin] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:h-60',
    optionClass:
      'flex h-8 w-full shrink-0 cursor-pointer items-center justify-center rounded-md text-sm tabular-nums text-fg motion-safe:transition-colors data-[state=default]:hover:bg-muted data-[state=active]:bg-muted data-[state~=selected]:bg-accent data-[state~=selected]:font-semibold data-[state~=selected]:text-on-accent data-[state=selected_active]:in-focus-visible:ring-2 data-[state=selected_active]:in-focus-visible:ring-inset data-[state=selected_active]:in-focus-visible:ring-on-accent data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled',
    footerClass: 'col-span-full flex justify-end border-t border-line pt-3',
  },
  render: (args) =>
    renderDatePicker(
      args,
      html`<empty-tortilla-icon
          slot="icon"
          icon="lucide:calendar-clock"
          size="16"
        ></empty-tortilla-icon>
        <button
          slot="footer"
          type="button"
          class="h-8 cursor-pointer rounded-md bg-accent px-3 text-sm font-medium text-on-accent motion-safe:transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          @click=${closeDatePicker}
        >
          Done
        </button>`,
    ),
  play: inTestRunner(dateTimePlay),
};

const DATE_TIME_CSS = `
      /* The panel sizes to its content, never past the screen; the calendar and the columns
         stack on a phone and sit side by side from 640px. The open panel only: the hidden
         rule above must still win on a closed one. */
      .css-date-picker-demo.css-date-picker-datetime [data-part='panel']:not([hidden]) {
        display: grid;
        gap: 12px;
        width: max-content;
        max-width: calc(100vw - 32px);
        max-height: calc(100dvh - 120px);
        overflow-y: auto;
      }
      @media (min-width: 640px) {
        .css-date-picker-demo.css-date-picker-datetime [data-part='panel']:not([hidden]) {
          grid-template-columns: auto auto;
        }
      }
      .css-date-picker-demo.css-date-picker-datetime [data-part='time-section'] {
        min-width: 0;
      }
      /* One bordered box; each column is a listbox whose list is the Tab stop (an inset
         outline, as the box clips). The list keeps the browser's own margin and 40px
         padding-inline-start otherwise. */
      .css-date-picker-demo.css-date-picker-datetime [data-part='columns'] {
        display: flex;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius);
      }
      .css-date-picker-demo.css-date-picker-datetime [data-part='column'] {
        display: flex;
        flex: 1;
        flex-direction: column;
        min-width: 0;
      }
      @media (min-width: 640px) {
        .css-date-picker-demo.css-date-picker-datetime [data-part='column'] {
          flex: none;
          width: 64px;
        }
      }
      /* The rule on the end of each column but the last, where the Tailwind twin's divide-x
         draws it, so both columns keep the same width on either side of it. */
      .css-date-picker-demo.css-date-picker-datetime [data-part='column']:not(:last-child) {
        border-inline-end: 1px solid var(--demo-line);
      }
      .css-date-picker-demo.css-date-picker-datetime [data-part='column-label'] {
        display: block;
        padding: 8px 0;
        border-bottom: 1px solid var(--demo-line);
        background: var(--demo-subtle);
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        text-align: center;
        color: var(--demo-fg-subtle);
      }
      .css-date-picker-demo.css-date-picker-datetime [data-part='column-list'] > [role='listbox'] {
        display: flex;
        flex-direction: column;
        gap: 2px;
        height: 160px;
        margin: 0;
        padding: 4px;
        list-style: none;
        overflow-y: auto;
        overflow-x: hidden;
        scroll-padding: 4px;
        scrollbar-width: thin;
      }
      @media (min-width: 640px) {
        .css-date-picker-demo.css-date-picker-datetime
          [data-part='column-list']
          > [role='listbox'] {
          height: 240px;
        }
      }
      .css-date-picker-demo.css-date-picker-datetime
        [data-part='column-list']
        > [role='listbox']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-date-picker-demo.css-date-picker-datetime [data-part='option'] {
        display: flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 32px;
        border-radius: var(--demo-radius);
        font-size: 14px;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg);
        cursor: pointer;
      }
      /* The option's data-state is a token list (selected active): match by token. */
      .css-date-picker-demo.css-date-picker-datetime [data-part='option'][data-state='default']:hover,
      .css-date-picker-demo.css-date-picker-datetime [data-part='option'][data-state='active'] {
        background: var(--demo-muted);
      }
      .css-date-picker-demo.css-date-picker-datetime [data-part='option'][data-state~='selected'] {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-weight: 600;
      }
      /* While the list has focus, the keyboard cursor on the selected option is a ring. */
      .css-date-picker-demo.css-date-picker-datetime
        [role='listbox']:focus-visible
        [data-part='option'][data-state='selected active'] {
        box-shadow: inset 0 0 0 2px var(--demo-on-accent);
      }
      .css-date-picker-demo.css-date-picker-datetime [data-part='option'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .css-date-picker-demo.css-date-picker-datetime [data-part='footer'] {
        grid-column: 1 / -1;
        display: flex;
        justify-content: flex-end;
        padding-top: 12px;
        border-top: 1px solid var(--demo-line);
      }
      .css-date-picker-demo.css-date-picker-datetime [data-part='footer'] button {
        margin: 0;
        height: 32px;
        padding: 0 12px;
        border: 0;
        border-radius: var(--demo-radius);
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        cursor: pointer;
      }
      .css-date-picker-demo.css-date-picker-datetime [data-part='footer'] button:hover {
        background: var(--demo-accent-hover);
      }
      .css-date-picker-demo.css-date-picker-datetime [data-part='footer'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-date-picker-demo.css-date-picker-datetime [data-part='option'],
        .css-date-picker-demo.css-date-picker-datetime [data-part='footer'] button {
          transition:
            color 0.15s,
            background-color 0.15s;
        }
      }
`;

export const CSSDateTime: Story = {
  name: 'CSS — Date and time',
  parameters: { tailwind: false },
  args: { ...DATE_TIME_ARGS },
  render: (args) => html`
    <style>
      ${DATE_PICKER_CSS}
      ${DATE_TIME_CSS}
    </style>
    <div class="css-date-picker-demo css-date-picker-datetime">
      ${renderDatePicker(
        args,
        html`<empty-tortilla-icon
            slot="icon"
            icon="lucide:calendar-clock"
            size="16"
          ></empty-tortilla-icon>
          <button slot="footer" type="button" @click=${closeDatePicker}>Done</button>`,
      )}
    </div>
  `,
  play: inTestRunner(dateTimePlay),
};
