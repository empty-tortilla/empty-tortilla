import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const meta: Meta = {
  title: 'Form/DateTimePicker',
  component: 'empty-tortilla-date-time-picker',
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
    selectedDayLabel: '{date}, selected',
    onEmptyTortillaDateTimePickerInvalidInput: fn(),
    invalidInputAnnouncement: 'Could not understand "{text}" — reverted to previous value',
    unavailableDateAnnouncement: '{date} is not available',
    numberOfMonths: 1,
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
    hourPlaceholder: 'hh',
    minutePlaceholder: 'mm',
    secondPlaceholder: 'ss',
    periodPlaceholder: '--',
    disableAnimations: false,
    disabled: false,
    firstDayOfWeek: 0,
    hourCycle: 24,
    invalid: false,
    label: 'Appointment',
    locale: 'en',
    minuteStep: 1,
    placeholder: 'Pick date & time',
    placement: 'bottom-start',
    readonly: false,
    required: false,
    secondStep: 1,
    showSeconds: false,
    weekdayFormat: 'narrow',
    onEmptyTortillaDateTimePickerChange: fn(),
    onEmptyTortillaDateTimePickerOpen: fn(),
    onEmptyTortillaDateTimePickerClose: fn(),
  },
  argTypes: {
    defaultValue: { control: 'text' },
    defaultOpen: { control: 'boolean' },
    strategy: { control: 'inline-radio', options: ['absolute', 'fixed'] },
    zIndex: { control: 'number' },
    requiredMessage: { control: 'text' },
    ariaLabel: { control: 'text' },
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
    panelLabel: { control: 'text' },
    panelNameFormat: { control: 'text' },
    selectedAnnouncement: { control: 'text' },
    invalidInputAnnouncement: { control: 'text' },
    unavailableDateAnnouncement: { control: 'text' },
    numberOfMonths: { control: { type: 'number', min: 1, max: 3 } },
    calendarMonthsClass: { control: 'text' },
    calendarMonthCaptionClass: { control: 'text' },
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
    segmentsClass: { control: 'text' },
    segmentClass: { control: 'text' },
    separatorClass: { control: 'text' },
    openButtonClass: { control: 'text' },
    label: { control: 'text' },
    placeholder: { control: 'text' },
    value: { control: 'text' },
    minDate: { control: 'text' },
    maxDate: { control: 'text' },
    locale: { control: 'text' },
    minuteStep: { control: 'number' },
    hourCycle: { control: 'select', options: [12, 24] },
    showSeconds: { control: 'boolean' },
    open: { control: 'boolean' },
    disabled: { control: 'boolean' },
    readonly: { control: 'boolean' },
    invalid: { control: 'boolean' },
    helperText: { control: 'text' },
    errorText: { control: 'text' },
    disabledDates: { control: 'object' },
    firstDayOfWeek: { control: { type: 'number', min: 0, max: 6 } },
    displayFormat: { control: 'text' },
    weekdayFormat: { control: { type: 'inline-radio' }, options: ['narrow', 'short'] },
    secondStep: { control: 'number' },
    required: { control: 'boolean' },
    disableAnimations: { control: 'boolean' },
    outerClass: { control: 'text' },
    labelClass: { control: 'text' },
    inputWrapperClass: { control: 'text' },
    triggerClass: { control: 'text' },
    iconClass: { control: 'text' },
    panelClass: { control: 'text' },
    calendarSectionClass: { control: 'text' },
    timeSectionClass: { control: 'text' },
    calendarOuterClass: { control: 'text' },
    calendarHeaderClass: { control: 'text' },
    calendarGridClass: { control: 'text' },
    calendarDayCellClass: { control: 'text' },
    calendarDayButtonClass: { control: 'text' },
    columnsClass: { control: 'text' },
    columnClass: { control: 'text' },
    columnLabelClass: { control: 'text' },
    columnListClass: { control: 'text' },
    optionClass: { control: 'text' },
    helperClass: { control: 'text' },
    errorClass: { control: 'text' },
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
    calendarNavButtonClass: { control: 'text' },
    calendarMonthYearClass: { control: 'text' },
    calendarWeekdayClass: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

/** Every prop bound through args so any story's Controls panel works. */
const renderDateTimePicker = (
  args: Record<string, any>,
  slot: ReturnType<typeof html> = html``,
) => html`
  <empty-tortilla-date-time-picker
    .live=${args.live ?? 'polite'}
    .errorLive=${args.errorLive ?? 'polite'}
    .label=${args.label ?? 'Appointment'}
    .placeholder=${args.placeholder ?? 'Pick date & time'}
    .helperText=${args.helperText}
    .errorText=${args.errorText}
    .value=${args.value}
    .minDate=${args.minDate}
    .maxDate=${args.maxDate}
    .disabledDates=${args.disabledDates}
    .firstDayOfWeek=${args.firstDayOfWeek}
    .locale=${args.locale}
    .displayFormat=${args.displayFormat}
    .weekdayFormat=${args.weekdayFormat}
    .minuteStep=${args.minuteStep}
    .secondStep=${args.secondStep}
    ?show-seconds=${Boolean(args.showSeconds)}
    .hourCycle=${args.hourCycle}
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
    .calendarSectionClass=${args.calendarSectionClass}
    .timeSectionClass=${args.timeSectionClass}
    .calendarOuterClass=${args.calendarOuterClass}
    .calendarHeaderClass=${args.calendarHeaderClass}
    .calendarGridClass=${args.calendarGridClass}
    .calendarDayCellClass=${args.calendarDayCellClass}
    .calendarDayButtonClass=${args.calendarDayButtonClass}
    .columnsClass=${args.columnsClass}
    .columnClass=${args.columnClass}
    .columnLabelClass=${args.columnLabelClass}
    .columnListClass=${args.columnListClass}
    .optionClass=${args.optionClass}
    .helperClass=${args.helperClass}
    .errorClass=${args.errorClass}
    @emptyTortillaDateTimePickerChange="${args.onEmptyTortillaDateTimePickerChange}"
    @emptyTortillaDateTimePickerOpen="${args.onEmptyTortillaDateTimePickerOpen}"
    @emptyTortillaDateTimePickerClose="${args.onEmptyTortillaDateTimePickerClose}"
    @emptyTortillaDateTimePickerInvalidInput="${args.onEmptyTortillaDateTimePickerInvalidInput}"
    .defaultValue=${args.defaultValue}
    ?default-open=${Boolean(args.defaultOpen)}
    .strategy=${args.strategy ?? 'absolute'}
    .zIndex=${args.zIndex}
    .requiredMessage=${args.requiredMessage}
    .ariaLabel=${args.ariaLabel ?? null}
    .selectedDayLabel=${args.selectedDayLabel ?? '{date}, selected'}
    .placement=${args.placement ?? 'bottom-start'}
    .calendarNavButtonClass=${args.calendarNavButtonClass}
    .calendarMonthYearClass=${args.calendarMonthYearClass}
    .calendarWeekdayClass=${args.calendarWeekdayClass}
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
    .segmentsClass=${args.segmentsClass}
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
    .panelLabel=${args.panelLabel}
    .panelNameFormat=${args.panelNameFormat ?? '{panel} — {label}'}
    .selectedAnnouncement=${args.selectedAnnouncement ?? 'Selected: {value}'}
    .invalidInputAnnouncement=${args.invalidInputAnnouncement ??
    'Could not understand "{text}" — reverted to previous value'}
    .unavailableDateAnnouncement=${args.unavailableDateAnnouncement ?? '{date} is not available'}
    .numberOfMonths=${args.numberOfMonths ?? 1}
    .calendarMonthsClass=${args.calendarMonthsClass}
    .calendarMonthCaptionClass=${args.calendarMonthCaptionClass}
    .name=${args.name}
  >
    ${slot}
  </empty-tortilla-date-time-picker>
`;

/**
 * Geometry only, for the behaviour stories after Default. This picker embeds a calendar and
 * a time picker; with no stylesheet the time half's 24 hours and 60 minutes stack into one
 * column over 2000px tall, as the bare Default shows. These rules set the columns side by
 * side, each a short list that scrolls on its own, without contributing any colour. The look
 * lives in the styled pair further down.
 */
const PANEL_GEOMETRY = html`
  <style>
    .dtp-geometry [data-part='columns'] {
      display: flex;
      gap: 12px;
    }
    /* The column-list part is an empty-tortilla-listbox host; the list that scrolls is
       its own listbox inside, so the scroll box is exactly the list a user sees. */
    .dtp-geometry [data-part='column-list'] > [role='listbox'] {
      max-block-size: 14rem;
      overflow-y: auto;
    }
  </style>
`;

// ── Unstyled ───────────────────────────────────────────────────────────────

/**
 * Bare by design: the label, the trigger field and, once opened, the panel in the page flow:
 * the calendar grid, then the hour and minute lists one under the other (scroll the page to
 * reach a late minute). The stories after this one add only the column geometry; the look
 * lives in the styled pair further down.
 */
export const Default: Story = {
  name: 'Empty (24-hour)',
  args: { label: 'Appointment', placeholder: 'Pick date & time' },
  render: (args) => renderDateTimePicker(args),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaDateTimePickerOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden');
    });
  }),
};

export const WithValue: Story = {
  name: 'With pre-selected datetime',
  args: { value: '2026-03-16T14:30' },
  render: (args) =>
    html`${PANEL_GEOMETRY}
      <div class="dtp-geometry">${renderDateTimePicker(args)}</div>`,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
    expect(trigger.value).toMatch(/2026/);
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaDateTimePickerOpen).toHaveBeenCalledOnce();
  }),
};

/**
 * Type a date and time straight into the field, then press Enter or Tab away. A date or a time on
 * its own is combined with the half already picked; text it cannot read goes back to the last
 * value and the field is marked invalid.
 */
export const ManualEntry: Story = {
  name: 'Manual entry — type a datetime',
  args: {
    label: 'Appointment',
    placeholder: 'YYYY-MM-DDTHH:MM',
    helperText: 'For example 2026-08-23T15:45',
  },
  render: (args) =>
    html`${PANEL_GEOMETRY}
      <div class="dtp-geometry">${renderDateTimePicker(args)}</div>`,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
    await userEvent.type(trigger, '2026-08-23T15:45');
    await userEvent.keyboard('{Enter}');
    await waitFor(() => {
      expect(args.onEmptyTortillaDateTimePickerChange).toHaveBeenCalledOnce();
    });
    const call = args.onEmptyTortillaDateTimePickerChange.mock.calls[0][0];
    expect(call.detail).toBe('2026-08-23T15:45');
    await waitFor(() => {
      expect(trigger.value).not.toBe('');
    });
  }),
};

export const TwelveHour: Story = {
  name: '12-hour with AM/PM',
  args: { value: '2026-03-16T14:30', hourCycle: 12 },
  render: (args) =>
    html`${PANEL_GEOMETRY}
      <div class="dtp-geometry">${renderDateTimePicker(args)}</div>`,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaDateTimePickerOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden');
    });
  }),
};

export const QuarterHour: Story = {
  name: '15-minute steps',
  args: { minuteStep: 15, value: '2026-03-16T14:30' },
  render: (args) =>
    html`${PANEL_GEOMETRY}
      <div class="dtp-geometry">${renderDateTimePicker(args)}</div>`,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaDateTimePickerOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden');
    });
  }),
};

export const WithMinMax: Story = {
  name: 'With min/max date',
  args: { value: '2026-03-16T14:30', minDate: '2026-03-10', maxDate: '2026-03-25' },
  render: (args) =>
    html`${PANEL_GEOMETRY}
      <div class="dtp-geometry">${renderDateTimePicker(args)}</div>`,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaDateTimePickerOpen).toHaveBeenCalledOnce();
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
  args: { helperText: 'Select a date and time for your appointment' },
  render: (args) =>
    html`${PANEL_GEOMETRY}
      <div class="dtp-geometry">${renderDateTimePicker(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Select a date and time for your appointment')).toBeInTheDocument();
  }),
};

export const Invalid: Story = {
  args: { invalid: true, errorText: 'A date and time is required' },
  render: (args) =>
    html`${PANEL_GEOMETRY}
      <div class="dtp-geometry">${renderDateTimePicker(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('A date and time is required')).toBeInTheDocument();
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    expect(trigger).toHaveAttribute('data-state', 'invalid');
  }),
};

export const Disabled: Story = {
  args: { disabled: true, value: '2026-03-16T14:30' },
  render: (args) =>
    html`${PANEL_GEOMETRY}
      <div class="dtp-geometry">${renderDateTimePicker(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    expect(trigger).toBeDisabled();
  }),
};

export const Readonly: Story = {
  args: { readonly: true, value: '2026-03-16T14:30' },
  render: (args) =>
    html`${PANEL_GEOMETRY}
      <div class="dtp-geometry">${renderDateTimePicker(args)}</div>`,
  play: inTestRunner(async ({ canvasElement }) => {
    const host = canvasElement.querySelector('empty-tortilla-date-time-picker')!;
    // Read-only is not disabled: the value is locked, the control is not switched off.
    expect(host).toHaveAttribute('readonly');
    expect(
      canvasElement.querySelectorAll('input[disabled], select[disabled], button[disabled]'),
    ).toHaveLength(0);
  }),
};

// ── Tailwind styled ────────────────────────────────────────────────────────

/**
 * The calendar header: the month arrows (its `previous-button` / `next-button` children) as in the
 * calendar's Styled story, and the month-year label. Matched by part, so the Month and year
 * selector story, whose label is a button too, shares it.
 */
const TW_CALENDAR_HEADER =
  'mb-2 flex items-center justify-between gap-2 [&>[data-part$=-button]]:grid [&>[data-part$=-button]]:h-8 [&>[data-part$=-button]]:w-8 [&>[data-part$=-button]]:cursor-pointer [&>[data-part$=-button]]:place-items-center [&>[data-part$=-button]]:rounded-md [&>[data-part$=-button]]:text-fg-muted motion-safe:[&>[data-part$=-button]]:transition-colors [&>[data-part$=-button]:enabled:hover]:bg-muted [&>[data-part$=-button]:enabled:hover]:text-fg [&>[data-part$=-button]:focus-visible]:outline-2 [&>[data-part$=-button]:focus-visible]:outline-offset-2 [&>[data-part$=-button]:focus-visible]:outline-ring [&>[data-part$=-button]:disabled]:cursor-not-allowed [&>[data-part$=-button]:disabled]:opacity-50 [&>span]:text-sm [&>span]:font-semibold [&>span]:text-fg';

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  args: {
    value: '2026-03-16T14:30',
    helperText: 'Pick a day first, then a time',
    outerClass: 'relative inline-block w-full max-w-72',
    labelClass: 'mb-1.5 block text-sm font-medium text-fg',
    // A text control from the demo theme: the inner input is bare, so the outline is the
    // wrapper's (focus-within), and an open panel is told by the accent edge.
    inputWrapperClass:
      'flex min-h-9 w-full items-center gap-2 rounded-md border border-line-strong bg-surface px-3 shadow-sm motion-safe:transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring has-[[data-part=open-button]:focus-visible]:outline-transparent data-[state=open]:border-accent data-[state=invalid]:border-danger data-[state=readonly]:bg-subtle data-[state=disabled]:cursor-not-allowed data-[state=disabled]:opacity-50',
    triggerClass:
      'w-full min-w-0 flex-1 truncate border-none bg-transparent p-0 text-sm tabular-nums text-fg outline-hidden placeholder:text-fg-subtle disabled:cursor-not-allowed',
    iconClass: 'inline-flex shrink-0 text-fg-subtle',
    // The open button after the input: a square, with the icon centred.
    openButtonClass:
      'ms-auto grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-md text-fg-muted motion-safe:transition-colors enabled:hover:bg-muted enabled:hover:text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
    // The popup recipe. Below sm the time columns stack under the calendar (WCAG 1.4.10).
    // -mt-0.5: 6px under the field (the popover's 8px, less 2), so the panel covers the helper
    // line whole.
    panelClass:
      'absolute z-10 -mt-0.5 flex flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-md sm:flex-row motion-safe:transition-[opacity,translate] motion-safe:duration-150 motion-safe:ease-out motion-safe:starting:translate-y-1 motion-safe:starting:opacity-0',
    calendarSectionClass: 'border-b border-line p-3 sm:border-e sm:border-b-0',
    // Below sm the time columns stack under the calendar (WCAG 1.4.10), so they need a
    // height of their own; beside it they fill the calendar's.
    timeSectionClass: 'relative h-48 w-full sm:h-auto sm:w-32',
    calendarOuterClass: 'w-fit select-none',
    calendarHeaderClass: TW_CALENDAR_HEADER,
    calendarGridClass:
      'w-full border-separate border-spacing-0.5 [&_th]:pb-2 [&_th]:text-xs [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-widest [&_th]:text-fg-subtle',
    calendarDayCellClass: 'p-0 text-center',
    // The calendar's own Styled day: today is a ring and a heavier weight rather than a
    // colour of its own, so it composes with every other state.
    calendarDayButtonClass:
      'h-9 w-9 cursor-pointer rounded-md text-sm text-fg motion-safe:transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring data-[state=selected]:focus-visible:-outline-offset-4 data-[state=selected]:focus-visible:outline-on-accent data-[state=default]:hover:bg-muted data-[state=focused]:hover:bg-muted data-[today=true]:font-semibold data-[today=true]:ring-1 data-[today=true]:ring-inset data-[today=true]:ring-accent data-[state=selected]:bg-accent data-[state=selected]:font-medium data-[state=selected]:text-on-accent data-[state=selected]:hover:bg-accent-hover data-[outside-month=true]:text-fg-subtle data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled',
    columnsClass: 'absolute inset-0 flex divide-x divide-line',
    columnClass: 'flex w-16 flex-col',
    columnLabelClass:
      'border-b border-line py-2 text-center text-xs font-semibold uppercase tracking-widest text-fg-subtle',
    // Each column is a listbox: the list is the Tab stop (an inset outline, as the panel
    // clips), the option under the keyboard cursor is the muted fill — or, on the selected
    // option, a ring while the list has focus.
    columnListClass:
      'flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto scroll-py-1 p-1 [scrollbar-width:thin] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
    optionClass:
      'flex h-8 w-full shrink-0 cursor-pointer items-center justify-center rounded-md text-sm tabular-nums text-fg motion-safe:transition-colors data-[state=default]:hover:bg-muted data-[state=active]:bg-muted data-[state~=selected]:bg-accent data-[state~=selected]:font-semibold data-[state~=selected]:text-on-accent data-[state=selected_active]:in-focus-visible:ring-2 data-[state=selected_active]:in-focus-visible:ring-inset data-[state=selected_active]:in-focus-visible:ring-on-accent data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled',
    helperClass: 'mt-1.5 block text-xs text-fg-subtle',
    errorClass: 'mt-1.5 block text-xs text-danger-fg',
  },
  render: (args) =>
    renderDateTimePicker(
      args,
      html`<empty-tortilla-icon
        slot="icon"
        icon="lucide:calendar-clock"
        size="16"
      ></empty-tortilla-icon>`,
    ),
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaDateTimePickerOpen).toHaveBeenCalledOnce();
    await waitFor(() => {
      expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden');
    });
  }),
};

// ── Plain CSS styled ───────────────────────────────────────────────────────

/**
 * The picker of the CSS stories — the same design as the Tailwind ones, from the demo theme's
 * custom properties. Tailwind is off in these stories, so there is no preflight: every reset
 * the design relies on is written out, under the wrapper class.
 */
const DATE_TIME_PICKER_CSS = `
      .css-dt-picker-demo {
        display: block;
        max-inline-size: 100%;
        font-family: ui-sans-serif, system-ui, sans-serif;
      }
      .css-dt-picker-demo *,
      .css-dt-picker-demo *::before,
      .css-dt-picker-demo *::after {
        box-sizing: border-box;
      }
      /* No preflight here: an icon's svg is a block, so it centres in its box. */
      .css-dt-picker-demo svg {
        display: block;
      }
      .css-dt-picker-demo [data-empty-tortilla-component-name='date-picker'] {
        position: relative;
        display: inline-block;
        width: 100%;
        max-width: 288px;
      }
      .css-dt-picker-demo
        empty-tortilla-label
        > [data-empty-tortilla-component-name='label'] {
        display: block;
        margin-bottom: 6px;
        font-size: 14px;
        line-height: 20px;
        font-weight: 500;
        color: var(--demo-fg);
      }
      /* A text control: the inner input is bare, so the outline is the wrapper's, and an
         open panel is told by the accent edge. */
      .css-dt-picker-demo [data-part='input-wrapper'] {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        min-height: 36px;
        padding: 0 12px;
        border: 1px solid var(--demo-line-strong);
        border-radius: var(--demo-radius);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        cursor: text;
      }
      .css-dt-picker-demo [data-part='input-wrapper']:focus-within {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-dt-picker-demo [data-part='input-wrapper'][data-state='open'] {
        border-color: var(--demo-accent);
      }
      .css-dt-picker-demo [data-part='input-wrapper'][data-state='invalid'] {
        border-color: var(--demo-danger);
      }
      .css-dt-picker-demo [data-part='input-wrapper'][data-state='readonly'] {
        background: var(--demo-subtle);
      }
      .css-dt-picker-demo [data-part='input-wrapper'][data-state='disabled'] {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-dt-picker-demo [data-part='trigger'] {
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
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg);
        text-align: start;
        outline: 2px solid transparent;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .css-dt-picker-demo [data-part='trigger']::placeholder {
        color: var(--demo-fg-subtle);
      }
      .css-dt-picker-demo [data-part='trigger']:disabled {
        cursor: not-allowed;
      }
      .css-dt-picker-demo [data-part='icon'] {
        display: inline-flex;
        flex-shrink: 0;
        color: var(--demo-fg-subtle);
      }
      /* The open button after the input (and after the segments): a square, with the icon
         centred. */
      .css-dt-picker-demo [data-part='open-button'] {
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
        color: var(--demo-fg-muted);
        cursor: pointer;
      }
      .css-dt-picker-demo [data-part='open-button']:enabled:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      /* The open button draws its own ring: the field's steps aside. */
      .css-dt-picker-demo [data-part='input-wrapper']:has([data-part='open-button']:focus-visible) {
        outline-color: transparent;
      }
      .css-dt-picker-demo [data-part='open-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-dt-picker-demo [data-part='open-button']:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-dt-picker-demo [data-part='open-button'] {
          transition:
            color 0.15s,
            background-color 0.15s;
        }
      }
      /* The popup recipe. The theme's display on the panel must not override the
         popover's [hidden]. */
      .css-dt-picker-demo [data-part='panel'][hidden] {
        display: none;
      }
      .css-dt-picker-demo [data-part='panel'] {
        position: absolute;
        z-index: 10;
        /* 6px under the field (the popover's 8px, less 2): the panel covers the helper line
           whole instead of leaving the top of its letters showing. */
        margin-top: -2px;
        display: flex;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow);
        overflow: hidden;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-dt-picker-demo [data-part='panel'] {
          transition:
            opacity 0.15s ease-out,
            translate 0.15s ease-out;
        }
        @starting-style {
          .css-dt-picker-demo [data-part='panel'] {
            opacity: 0;
            translate: 0 4px;
          }
        }
      }
      .css-dt-picker-demo [data-part='calendar-section'] {
        padding: 12px;
        border-inline-end: 1px solid var(--demo-line);
      }
      .css-dt-picker-demo [data-empty-tortilla-component-name='calendar'] {
        width: fit-content;
        user-select: none;
      }
      .css-dt-picker-demo [data-part='header'] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 8px;
      }
      .css-dt-picker-demo [data-part='header'][hidden] {
        display: none;
      }
      .css-dt-picker-demo [data-part='previous-button'],
      .css-dt-picker-demo [data-part='next-button'] {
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
      .css-dt-picker-demo [data-part='previous-button']:enabled:hover,
      .css-dt-picker-demo [data-part='next-button']:enabled:hover {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .css-dt-picker-demo [data-part='previous-button']:disabled,
      .css-dt-picker-demo [data-part='next-button']:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .css-dt-picker-demo [data-part='previous-button']:focus-visible,
      .css-dt-picker-demo [data-part='next-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-dt-picker-demo [data-part='month-year'] {
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        color: var(--demo-fg);
      }
      .css-dt-picker-demo [data-part='grid'] {
        width: 100%;
        border-collapse: separate;
        border-spacing: 2px;
      }
      .css-dt-picker-demo [data-part='weekday'] {
        padding: 0 0 8px;
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        text-align: center;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        color: var(--demo-fg-subtle);
      }
      .css-dt-picker-demo [data-part='day-cell'] {
        padding: 0;
        text-align: center;
      }
      .css-dt-picker-demo [data-part='day-button'] {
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
      .css-dt-picker-demo [data-part='day-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-dt-picker-demo [data-part='day-button'][data-state='selected']:focus-visible {
        outline-color: var(--demo-on-accent);
        outline-offset: -4px;
      }
      .css-dt-picker-demo [data-part='day-button'][data-state='default']:hover,
      .css-dt-picker-demo [data-part='day-button'][data-state='focused']:hover {
        background: var(--demo-muted);
      }
      /* Today: a ring and a heavier weight, not a colour of its own, so it composes with
         every state below. */
      .css-dt-picker-demo [data-part='day-button'][data-today='true'] {
        font-weight: 600;
        box-shadow: inset 0 0 0 1px var(--demo-accent);
      }
      /* Enabled days keep 4.5:1; only disabled ones fade further. */
      .css-dt-picker-demo [data-part='day-button'][data-outside-month='true'] {
        color: var(--demo-fg-subtle);
      }
      .css-dt-picker-demo [data-part='day-button'][data-state='selected'] {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-weight: 500;
      }
      .css-dt-picker-demo [data-part='day-button'][data-state='selected']:hover {
        background: var(--demo-accent-hover);
      }
      .css-dt-picker-demo [data-part='day-button'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      /* Fixed width + absolute fill: the calendar sets the panel height,
         and the time columns scroll within it. */
      .css-dt-picker-demo [data-part='time-section'] {
        position: relative;
        width: 128px;
      }
      /* Narrow screens: the time columns stack under the calendar (WCAG 1.4.10) and take
         a height of their own, since the calendar no longer sets it. */
      @media (max-width: 639px) {
        .css-dt-picker-demo [data-part='panel'] {
          flex-direction: column;
        }
        .css-dt-picker-demo [data-part='calendar-section'] {
          border-inline-end: 0;
          border-bottom: 1px solid var(--demo-line);
        }
        .css-dt-picker-demo [data-part='time-section'] {
          width: 100%;
          height: 192px;
        }
      }
      .css-dt-picker-demo [data-part='columns'] {
        position: absolute;
        inset: 0;
        display: flex;
      }
      .css-dt-picker-demo [data-part='column'] {
        display: flex;
        flex-direction: column;
        width: 64px;
      }
      /* The rule on the end of each column but the last, where the Tailwind twin's divide-x
         draws it, so both columns keep the same width on either side of it. */
      .css-dt-picker-demo [data-part='column']:not(:last-child) {
        border-inline-end: 1px solid var(--demo-line);
      }
      .css-dt-picker-demo [data-part='column-label'] {
        display: block;
        padding: 8px 0;
        border-bottom: 1px solid var(--demo-line);
        font-size: 12px;
        line-height: 16px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        text-align: center;
        color: var(--demo-fg-subtle);
      }
      /* Each column is a listbox: its list is the Tab stop (an inset outline, as the panel
         clips), the option under the keyboard cursor is the muted fill. The list keeps the
         browser's own margin and 40px padding-inline-start otherwise. */
      .css-dt-picker-demo [data-part='column-list'] > [role='listbox'] {
        display: flex;
        flex-direction: column;
        gap: 2px;
        flex: 1;
        min-height: 0;
        margin: 0;
        padding: 4px;
        list-style: none;
        overflow-y: auto;
        overflow-x: hidden;
        scroll-padding: 4px;
        scrollbar-width: thin;
      }
      .css-dt-picker-demo [data-part='column-list'] > [role='listbox']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .css-dt-picker-demo [data-part='option'] {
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
      .css-dt-picker-demo [data-part='option'][data-state='default']:hover,
      .css-dt-picker-demo [data-part='option'][data-state='active'] {
        background: var(--demo-muted);
      }
      .css-dt-picker-demo [data-part='option'][data-state~='selected'] {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-weight: 600;
      }
      /* While the list has focus, the keyboard cursor on the selected option is a ring. */
      .css-dt-picker-demo [role='listbox']:focus-visible [data-part='option'][data-state='selected active'] {
        box-shadow: inset 0 0 0 2px var(--demo-on-accent);
      }
      .css-dt-picker-demo [data-part='option'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      .css-dt-picker-demo [data-part='helper'],
      .css-dt-picker-demo [data-part='error'] {
        display: block;
        margin-top: 6px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
      }
      .css-dt-picker-demo [data-part='error'] {
        color: var(--demo-danger-fg);
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-dt-picker-demo [data-part='input-wrapper'],
        .css-dt-picker-demo [data-part='previous-button'],
        .css-dt-picker-demo [data-part='next-button'],
        .css-dt-picker-demo [data-part='day-button'],
        .css-dt-picker-demo [data-part='option'] {
          transition:
            color 0.15s,
            background-color 0.15s,
            border-color 0.15s;
        }
      }`;

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  parameters: { tailwind: false },
  args: { value: '2026-03-16T14:30', helperText: 'Pick a day first, then a time' },
  render: (args) => html`
    <style>
      ${DATE_TIME_PICKER_CSS}
    </style>
    <div class="css-dt-picker-demo">
      ${renderDateTimePicker(
        args,
        html`<empty-tortilla-icon
          slot="icon"
          icon="lucide:calendar-clock"
          size="16"
        ></empty-tortilla-icon>`,
      )}
    </div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!;
    await userEvent.click(trigger);
    expect(args.onEmptyTortillaDateTimePickerOpen).toHaveBeenCalledOnce();
  }),
};

// ── Segmented input ────────────────────────────────────────────────────────
// The styled pairs reuse the Styled stories' classes and stylesheet: only the trigger differs.

const CALENDAR_CLOCK_ICON = html`<empty-tortilla-icon
  slot="icon"
  icon="lucide:calendar-clock"
  size="16"
></empty-tortilla-icon>`;

const typeSegmentedDateTime = async (canvasElement: HTMLElement, args: any) => {
  const segments = canvasElement.querySelectorAll<HTMLElement>('[data-part="segment"]');
  // en, 24-hour: month, day, year, hour, minute.
  expect(segments.length).toBe(5);
  segments[0].focus();
  await userEvent.keyboard('031620260930');
  await waitFor(() => expect(args.onEmptyTortillaDateTimePickerChange).toHaveBeenCalled());
  expect(args.onEmptyTortillaDateTimePickerChange.mock.calls.at(-1)[0].detail).toBe(
    '2026-03-16T09:30',
  );
};

export const Segmented: Story = {
  name: 'Segmented input',
  args: { label: 'Appointment', inputMode: 'segmented' },
  render: (args) =>
    html`${PANEL_GEOMETRY}
      <div class="dtp-geometry">${renderDateTimePicker(args, CALENDAR_CLOCK_ICON)}</div>`,
  play: inTestRunner(async ({ args, canvasElement }) => typeSegmentedDateTime(canvasElement, args)),
};

export const TailwindSegmented: Story = {
  name: 'Tailwind — Segmented',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    value: undefined,
    inputMode: 'segmented',
    segmentsClass: 'flex min-w-0 items-center text-sm tabular-nums text-fg',
    // A focused segment is the accent fill (the wrapper draws the outline, focus-within).
    segmentClass:
      'inline-block min-w-6 rounded-sm px-0.5 py-0.5 text-center outline-hidden data-[state=empty]:text-fg-subtle focus:bg-accent focus:text-on-accent',
    separatorClass: 'px-0.5 text-fg-subtle',
  },
  render: (args) => renderDateTimePicker(args, CALENDAR_CLOCK_ICON),
  play: inTestRunner(async ({ args, canvasElement }) => typeSegmentedDateTime(canvasElement, args)),
};

/** The segments and the open button, on the same stylesheet as the CSS — Styled story. */
const SEGMENT_CSS = `
      .css-dt-picker-demo [data-part='segments'] {
        display: flex;
        align-items: center;
        min-width: 0;
        font-size: 14px;
        line-height: 20px;
        font-variant-numeric: tabular-nums;
        color: var(--demo-fg);
      }
      /* A focused segment is the accent fill (the wrapper draws the outline, focus-within). */
      .css-dt-picker-demo [data-part='segment'] {
        display: inline-block;
        min-width: 24px;
        padding: 2px;
        line-height: 20px;
        text-align: center;
        border-radius: var(--demo-radius-sm);
        outline: 2px solid transparent;
      }
      .css-dt-picker-demo [data-part='segment'][data-state='empty'] {
        color: var(--demo-fg-subtle);
      }
      .css-dt-picker-demo [data-part='segment']:focus {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
      }
      .css-dt-picker-demo [data-part='separator'] {
        padding: 0 2px;
        color: var(--demo-fg-subtle);
      }
`;

export const CSSSegmented: Story = {
  name: 'CSS — Segmented',
  parameters: { tailwind: false },
  args: {
    label: 'Appointment',
    inputMode: 'segmented',
    helperText: 'Pick a day first, then a time',
  },
  render: (args) => html`
    <style>
      ${DATE_TIME_PICKER_CSS}
      ${SEGMENT_CSS}
    </style>
    <div class="css-dt-picker-demo">${renderDateTimePicker(args, CALENDAR_CLOCK_ICON)}</div>
  `,
  play: inTestRunner(async ({ args, canvasElement }) => typeSegmentedDateTime(canvasElement, args)),
};

// ── Done button (a consumer's own dismiss, in the panel's `footer` slot) ────
// A date-and-time pick takes two steps and closes on neither: the Done button is the
// consumer's way to end it. The component offers the slot and the mutable `open`.

/** Clears the value through the mutable prop; the panel stays open for a new pick. */
const clearDateTimePicker = (e: Event) => {
  const host = (e.target as HTMLElement).closest(
    'empty-tortilla-date-time-picker',
  ) as HTMLElement & { value?: string };
  host.value = '';
};

const closeDateTimePicker = (e: Event) => {
  const host = (e.target as HTMLElement).closest(
    'empty-tortilla-date-time-picker',
  ) as HTMLElement & { open: boolean };
  host.open = false;
};

const doneButtonPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  await userEvent.click(canvasElement.querySelector<HTMLElement>('[data-part="trigger"]')!);
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="panel"]')).not.toHaveAttribute('hidden'),
  );
  await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
  await waitFor(() =>
    expect(canvasElement.querySelector<HTMLInputElement>('[data-part="trigger"]')!.value).toBe(''),
  );
  await userEvent.click(canvas.getByRole('button', { name: 'Done' }));
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="panel"]')).toHaveAttribute('hidden'),
  );
};

export const TailwindDoneButton: Story = {
  name: 'Tailwind — Done button',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    // From sm the panel is a two-column grid: the two sections share the first row and the
    // footer spans a row of its own, so the panel is exactly as wide as the sections. Below
    // sm it stays the Styled story's single column.
    panelClass: `${TailwindStyled.args?.panelClass ?? ''} sm:grid sm:grid-cols-[auto_auto]`,
    footerClass:
      'col-span-full flex basis-full flex-wrap justify-end gap-2 border-t border-line p-2',
  },
  render: (args) =>
    renderDateTimePicker(
      args,
      html`${CALENDAR_CLOCK_ICON}
        <button
          slot="footer"
          type="button"
          class="h-8 cursor-pointer rounded-md px-3 text-sm font-medium text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          @click=${clearDateTimePicker}
        >
          Clear
        </button>
        <button
          slot="footer"
          type="button"
          class="h-8 cursor-pointer rounded-md bg-accent px-3 text-sm font-medium text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          @click=${closeDateTimePicker}
        >
          Done
        </button>`,
    ),
  play: inTestRunner(doneButtonPlay),
};

export const CSSDoneButton: Story = {
  name: 'CSS — Done button',
  parameters: { tailwind: false },
  args: { value: '2026-03-16T14:30', helperText: 'Pick a day first, then a time' },
  render: (args) => html`
    <style>
      ${DATE_TIME_PICKER_CSS}
      /* This story's own rules, under its own class: the docs page shows every story.
         From 640px the panel is a two-column grid: the two sections share the first row and
         the footer spans a row of its own, so the panel is exactly as wide as the sections.
         Below it stays the Styled story's single column. */
      @media (min-width: 640px) {
        .css-dt-picker-demo.css-dt-picker-done [data-part='panel']:not([hidden]) {
          display: grid;
          grid-template-columns: auto auto;
        }
      }
      .css-dt-picker-demo.css-dt-picker-done [data-part='footer'] {
        grid-column: 1 / -1;
        display: flex;
        flex-basis: 100%;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
        padding: 8px;
        border-top: 1px solid var(--demo-line);
      }
      /* Done is the primary button, Clear the ghost one. */
      .css-dt-picker-demo.css-dt-picker-done [data-part='footer'] button {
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
      .css-dt-picker-demo.css-dt-picker-done [data-part='footer'] button:hover {
        background: var(--demo-accent-hover);
      }
      .css-dt-picker-demo.css-dt-picker-done [data-part='footer'] button[data-secondary] {
        background: transparent;
        color: var(--demo-fg);
      }
      .css-dt-picker-demo.css-dt-picker-done [data-part='footer'] button[data-secondary]:hover {
        background: var(--demo-muted);
      }
      .css-dt-picker-demo.css-dt-picker-done [data-part='footer'] button:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
    </style>
    <div class="css-dt-picker-demo css-dt-picker-done">
      ${renderDateTimePicker(
        args,
        html`${CALENDAR_CLOCK_ICON}
          <button slot="footer" type="button" data-secondary @click=${clearDateTimePicker}>
            Clear
          </button>
          <button slot="footer" type="button" @click=${closeDateTimePicker}>Done</button>`,
      )}
    </div>
  `,
  play: inTestRunner(doneButtonPlay),
};

// ── Month and year selector (`viewSelector`, forwarded to the calendar) ─────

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

export const TailwindViewSelector: Story = {
  name: 'Tailwind — Month and year selector',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    viewSelector: true,
    // The Styled header targets the arrows by part, so the label, a button here, is left to
    // its own class.
    calendarHeaderClass: TW_CALENDAR_HEADER,
    calendarMonthYearClass:
      'h-8 cursor-pointer whitespace-nowrap rounded-md px-2 text-sm font-semibold tracking-tight text-fg hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    calendarViewGridClass: 'grid w-64 max-w-full grid-cols-3 gap-1 data-[view=years]:grid-cols-4',
    calendarViewButtonClass:
      'h-9 cursor-pointer rounded-md px-2 text-sm text-fg motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=default]:hover:bg-muted data-[state=selected]:bg-accent data-[state=selected]:font-medium data-[state=selected]:text-on-accent data-[state=selected]:hover:bg-accent-hover data-[state=disabled]:cursor-not-allowed data-[state=disabled]:text-fg-disabled',
  },
  render: TailwindStyled.render,
  play: inTestRunner(viewSelectorPlay),
};

export const CSSViewSelector: Story = {
  name: 'CSS — Month and year selector',
  parameters: { tailwind: false },
  args: { ...CSSStyled.args, viewSelector: true },
  render: (args) => html`
    <style>
      ${DATE_TIME_PICKER_CSS}
      /* This story's own rules, under its own class: the docs page shows every story. */
      .css-dt-picker-demo.css-dt-picker-views [data-part='month-year'] {
        margin: 0;
        height: 32px;
        padding: 0 8px;
        border: 0;
        border-radius: var(--demo-radius);
        white-space: nowrap;
        background: transparent;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        font-weight: 600;
        letter-spacing: -0.025em;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .css-dt-picker-demo.css-dt-picker-views [data-part='month-year']:hover {
        background: var(--demo-muted);
      }
      .css-dt-picker-demo.css-dt-picker-views [data-part='month-year']:focus-visible,
      .css-dt-picker-demo.css-dt-picker-views [data-part='view-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-dt-picker-demo.css-dt-picker-views [data-part='view-grid'] {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 4px;
        width: 256px;
        max-width: 100%;
      }
      .css-dt-picker-demo.css-dt-picker-views [data-part='view-grid'][hidden] {
        display: none;
      }
      .css-dt-picker-demo.css-dt-picker-views [data-part='view-grid'][data-view='years'] {
        grid-template-columns: repeat(4, 1fr);
      }
      .css-dt-picker-demo.css-dt-picker-views [data-part='view-button'] {
        height: 36px;
        margin: 0;
        padding: 0 8px;
        border: 0;
        border-radius: var(--demo-radius);
        background: transparent;
        font: inherit;
        font-size: 14px;
        line-height: 20px;
        color: var(--demo-fg);
        cursor: pointer;
      }
      .css-dt-picker-demo.css-dt-picker-views
        [data-part='view-button'][data-state='default']:hover {
        background: var(--demo-muted);
      }
      .css-dt-picker-demo.css-dt-picker-views [data-part='view-button'][data-state='selected'] {
        background: var(--demo-accent);
        color: var(--demo-on-accent);
        font-weight: 500;
      }
      .css-dt-picker-demo.css-dt-picker-views
        [data-part='view-button'][data-state='selected']:hover {
        background: var(--demo-accent-hover);
      }
      .css-dt-picker-demo.css-dt-picker-views [data-part='view-button'][data-state='disabled'] {
        color: var(--demo-fg-disabled);
        cursor: not-allowed;
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-dt-picker-demo.css-dt-picker-views [data-part='view-button'],
        .css-dt-picker-demo.css-dt-picker-views [data-part='month-year'] {
          transition: background-color 0.15s;
        }
      }
    </style>
    <div class="css-dt-picker-demo css-dt-picker-views">
      ${renderDateTimePicker(args, CALENDAR_CLOCK_ICON)}
    </div>
  `,
  play: inTestRunner(viewSelectorPlay),
};

// ── 12-hour with seconds (four time columns) ───────────────────────────────
// `hourCycle: 12` adds an AM/PM column and `showSeconds` a seconds column: four columns no
// longer fit the Styled story's 128px time section, so this layout widens it and lets the
// columns share the width. Below sm the time half stacks under the calendar as before.

const fourColumnPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const trigger = canvasElement.querySelector<HTMLInputElement>('[data-part="trigger"]')!;
  expect(trigger.value).toMatch(/2:30:15/);
  await userEvent.click(trigger);
  await waitFor(() =>
    expect(canvasElement.querySelectorAll('[data-part="column"]')).toHaveLength(4),
  );
};

const SECONDS_ARGS = {
  label: 'Show log entries from',
  value: '2026-03-16T14:30:15',
  helperText: 'Down to the second, in your local time',
  hourCycle: 12,
  showSeconds: true,
};

export const TailwindTwelveHourSeconds: Story = {
  name: 'Tailwind — 12-hour with seconds',
  parameters: { tailwind: true },
  args: {
    ...TailwindStyled.args,
    ...SECONDS_ARGS,
    // Four 64px columns: the time section is twice the Styled one from sm, and each column
    // takes an equal share of it.
    timeSectionClass: 'relative h-48 w-full sm:h-auto sm:w-64',
    columnClass: 'flex min-w-0 flex-1 flex-col',
  },
  render: TailwindStyled.render,
  play: inTestRunner(fourColumnPlay),
};

export const CSSTwelveHourSeconds: Story = {
  name: 'CSS — 12-hour with seconds',
  parameters: { tailwind: false },
  args: { ...CSSStyled.args, ...SECONDS_ARGS },
  render: (args) => html`
    <style>
      ${DATE_TIME_PICKER_CSS}
      /* This story's own rules, under its own class: the docs page shows every story.
         Four 64px columns: the time section is twice the Styled one from 640px, and each
         column takes an equal share of it. */
      @media (min-width: 640px) {
        .css-dt-picker-demo.css-dt-picker-seconds [data-part='time-section'] {
          width: 256px;
        }
      }
      .css-dt-picker-demo.css-dt-picker-seconds [data-part='column'] {
        flex: 1;
        width: auto;
        min-width: 0;
      }
    </style>
    <div class="css-dt-picker-demo css-dt-picker-seconds">
      ${renderDateTimePicker(args, CALENDAR_CLOCK_ICON)}
    </div>
  `,
  play: inTestRunner(fourColumnPlay),
};
