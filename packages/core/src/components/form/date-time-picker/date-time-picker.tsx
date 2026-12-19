import {
  Component,
  Element,
  Event,
  EventEmitter,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import {
  adoptHostAria,
  commitChange,
  controlState,
  formControl,
  joinIds,
} from '../../../utils/form-control';
import type { Placement, Strategy } from '../../../utils/floating';
import { type LiveMode } from '../../../utils/live';
import { isOwnEvent } from '../../../utils/shield-events';
import { hasSlotContent } from '../../../utils/slots';
import { normalizeDateValue } from '../calendar/calendar-utils';
import type { DatePickerInvalidInput } from '../date-picker/date-picker';

/**
 * `empty-tortilla-date-time-picker` — headless date + time picker.
 *
 * A trigger `<input>` opens a single panel containing both a calendar grid and
 * time spin columns. It can also be typed into directly — text is parsed as a
 * full datetime first, then as a date or a time alone combined with whichever
 * half is already picked (the same "partial pick, panel stays open" philosophy
 * as clicking a calendar day before a time is chosen) and committed on
 * blur/Enter; unparseable text reverts to the last committed value. The value
 * is an ISO 8601 datetime string ("YYYY-MM-DDTHH:mm" or "YYYY-MM-DDTHH:mm:ss")
 * or `null`. A timestamp (`2026-03-04T10:00:00Z`, what `toISOString()` gives) is read as the
 * local date and time it falls on.
 *
 * Unlike `empty-tortilla-date-picker`, the panel stays open after a date is
 * selected so the user can also pick a time. Close by pressing Escape,
 * clicking outside, or programmatically setting `open = false`.
 *
 * ## Composition
 * This is a preset: `empty-tortilla-date-picker` with `showTime` set, as its own tag with the
 * datetime defaults. Every prop, slot, part and event is that component's — its
 * `emptyTortillaDatePickerChange`, `…Open`, `…Close` and `…InvalidInput` are stopped here and
 * re-emitted as this element's `emptyTortillaDateTimePickerChange`, `…Open`, `…Close` and
 * `…InvalidInput`, so a consumer listening on this element sees exactly one of each. The
 * Change is cancelable, as the date picker's is. Inside it,
 * the date half is `empty-tortilla-calendar` and the time half `empty-tortilla-time-picker`
 * in `inline` mode.
 *
 * ## Slots
 * - `label` — label content; falls back to the `label` prop
 * - `helper` — helper text below the input; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; only rendered when `invalid`
 * - `icon` — an icon, inside the open button (which draws a chevron when the slot is empty)
 * - `footer` — panel footer content (see `date-picker`)
 *
 * ## Forms
 * Form-associated: with a `name` (as an attribute or a property) the host submits the ISO
 * datetime, `""` when empty. `required` (`requiredMessage`) and `invalid` (`errorText`) make it
 * invalid; a read-only picker is never invalid. The host's `form="id"`, a
 * `<label for="host-id">`, a form reset (back to `defaultValue`, else the loaded value) and the
 * browser's state restore work as on a native control. The composed date-picker takes no part
 * in forms.
 *
 * ## Styling
 * - **CSS**: target `[data-part="..."]` selectors — all rendered by the inner date-picker
 * - Root states: `[data-empty-tortilla-component-name="date-time-picker"][data-state="open|closed|disabled|readonly|invalid"]`
 *   on the host, derived from props; the inner date-picker's own root additionally reflects
 *   unparseable typed text as `invalid`, as does the trigger's `aria-invalid`.
 *
 * The outer element (the host itself — its only child is the composed date-picker) carries
 * no `data-part`; select it with `[data-empty-tortilla-component-name="date-time-picker"]` or
 * the `empty-tortilla-date-time-picker` tag.
 * @part input-wrapper - `<div>` wrapping the trigger input and the open button
 * @part trigger - `<input>` that opens the panel and accepts typed text
 * @part icon - `<span>` inside the open button for an icon slot
 * @part footer - Panel footer for the `footer` slot (see `date-picker`)
 * @part segments - `inputMode="segmented"`: the group of spinbutton segments (see `date-picker`)
 * @part segment - Each segment
 * @part separator - The literal between segments
 * @part open-button - The button that opens the panel, in both input modes (see `date-picker`)
 * @part panel - `<div role="dialog">` containing calendar and time sections
 * @part calendar-section - Wrapper `<div>` around the calendar grid
 * @part time-section - Wrapper `<div>` around the time spin columns
 * @part columns - Flex container for the spin columns
 * @part column - A single spin column
 * @part column-label - Label above a column
 * @part column-list - `<div role="listbox">` scrollable list
 * @part option - `<div role="option">` for a time value
 * @part helper - Helper-text `<span>`
 * @part error - Error-message `<span>` (role="alert")
 */
@Component({
  tag: 'empty-tortilla-date-time-picker',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaDateTimePicker {
  @Element() host!: HTMLElement;

  /** The value the picker loaded with: the reset target when there is no `defaultValue`. */
  private _loaded?: string | null;

  private fc = formControl({
    name: () => this.name,
    // An empty picker submits "", as a native datetime-local input does.
    value: () => normalizeDateValue(this.value, true) ?? '',
    anchor: () =>
      this.host.querySelector<HTMLElement>('[data-part="trigger"], [data-part="segment"]'),
    validity: () => {
      if (this.invalid) return { flags: { customError: true }, message: this.errorText };
      if (this.required && !normalizeDateValue(this.value, true)) {
        return { flags: { valueMissing: true }, message: this.requiredMessage };
      }
      return null;
    },
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: ([v]) => {
      this.value = normalizeDateValue(v, true);
    },
  });

  // ─── Props (all forwarded to the inner date-picker) ──────────────────────────

  /** Visible label for the picker. */
  @Prop() label?: string;

  /** The picker's name when it has no visible `label`. A host `aria-label` moves here. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Ids of the elements that name the picker, in place of `label`. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Form field name: the datetime is submitted under it. Works as an attribute or a property. */
  @Prop() name?: string;

  /** Accessible name of the popup panel (`role="dialog"`); defaults to `'Pick date & time'`. */
  @Prop() panelLabel?: string;

  /** The panel's full name when there is a `label`: `{panel}` and `{label}` (see `date-picker`). */
  @Prop() panelNameFormat: string = '{panel} — {label}';

  /** Announced after a value is picked or typed; `{value}` is the formatted value. */
  @Prop() selectedAnnouncement: string = 'Selected: {value}';

  /** Announced when typed text could not be parsed and was reverted; `{text}` is what was typed. */
  @Prop() invalidInputAnnouncement: string =
    'Could not understand "{text}" — reverted to previous value';

  /** Announced when a typed or segmented date is ruled out; `{date}` is that date, formatted. */
  @Prop() unavailableDateAnnouncement: string = '{date} is not available';

  /** Placeholder shown in the trigger when no value is set. */
  @Prop() placeholder: string = 'Pick date & time';

  /** Helper text shown below the trigger. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. */
  @Prop() errorText?: string;

  /** The value as ISO datetime "YYYY-MM-DDTHH:mm[:ss]", or `null`. See the class doc. */
  @Prop({ mutable: true }) value?: string | null;

  /** The start value when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string;

  /** The name of the calendar's selected day button; `{date}` is the day's full date. */
  @Prop() selectedDayLabel: string = '{date}, selected';

  /** ISO date — dates before this are disabled in the calendar and refused when typed. */
  @Prop() minDate?: string;

  /** ISO date — dates after this are disabled in the calendar and refused when typed. */
  @Prop() maxDate?: string;

  /** How many month grids the calendar shows side by side. */
  @Prop() numberOfMonths: number = 1;

  /** Individually disabled ISO dates: an array, or in HTML a comma list or a JSON array. */
  @Prop() disabledDates?: string[] | string;

  /**
   * Predicate over an ISO date: `true` rules the day out in the calendar (weekends, holidays,
   * booked days), alongside `minDate`, `maxDate` and `disabledDates`.
   */
  @Prop() isDateUnavailable?: (date: string) => boolean;

  /** The calendar's first day of the week, 0 = Sunday, 1 = Monday, … Unset, the locale's own. */
  @Prop() firstDayOfWeek?: number;

  /** BCP 47 locale. Unset, the page's language (the closest `lang`). */
  @Prop() locale?: string;

  /** Optional display format tokens for the date portion. */
  @Prop() displayFormat?: string;

  /** Weekday header format. */
  @Prop() weekdayFormat: 'narrow' | 'short' = 'narrow';

  /** The calendar's month-year label becomes a button that opens a month view, then a year view (see `calendar`). */
  @Prop() viewSelector: boolean = false;

  /** `aria-label` of that button while the days show; `{label}` is its visible text (see `calendar`). */
  @Prop() chooseMonthLabel: string = '{label}, choose month and year';

  /** `aria-label` of that button while the months show; `{label}` is its visible text. */
  @Prop() chooseYearLabel: string = '{label}, choose year';

  /** `aria-label` of that button while the years show; `{label}` is its visible text. */
  @Prop() backToDaysLabel: string = '{label}, back to days';

  /** `aria-label` of the calendar's previous button while the months show. */
  @Prop() previousYearLabel: string = 'Previous year';

  /** `aria-label` of the calendar's next button while the months show. */
  @Prop() nextYearLabel: string = 'Next year';

  /** `aria-label` of the calendar's previous button while the years show. */
  @Prop() previousYearsLabel: string = 'Previous years';

  /** `aria-label` of the calendar's next button while the years show. */
  @Prop() nextYearsLabel: string = 'Next years';

  /** `aria-label` of the calendar's previous button while the days show. */
  @Prop() previousMonthLabel: string = 'Previous month';

  /** `aria-label` of the calendar's next button while the days show. */
  @Prop() nextMonthLabel: string = 'Next month';

  /** Minute step for the spin column. */
  @Prop() minuteStep: number = 1;

  /** Second step for the spin column. */
  @Prop() secondStep: number = 1;

  /** Whether to show a seconds column. */
  @Prop() showSeconds: boolean = false;

  /** 12 = 12-hour format with AM/PM; 24 = 24-hour. Unset, the locale's own clock. */
  @Prop() hourCycle?: 12 | 24;

  /**
   * `text` (default, one typeable input) or `segmented` (spinbutton segments) — see
   * `date-picker`. Any other value behaves as `text`.
   */
  // Typed `string`, not a union: the type has to be identical to `HTMLElement.inputMode` in
  // lib.dom, or the element interface does not compile (TS2320). Passed on to the date picker.
  @Prop() inputMode: string = 'text';

  /** `aria-label` of the day segment. */
  @Prop() dayLabel: string = 'Day';

  /** `aria-label` of the month segment. */
  @Prop() monthLabel: string = 'Month';

  /** `aria-label` of the year segment. */
  @Prop() yearLabel: string = 'Year';

  /** `aria-label` of the hour segment. */
  @Prop() hourLabel: string = 'Hour';

  /** `aria-label` of the minute segment. */
  @Prop() minuteLabel: string = 'Minute';

  /** `aria-label` of the second segment. */
  @Prop() secondLabel: string = 'Second';

  /** `aria-label` of the AM/PM segment. */
  @Prop() periodLabel: string = 'AM/PM';

  /** Accessible name of the time columns in the panel: the group of hour, minute (second, AM/PM) lists. */
  @Prop() timeLabel: string = 'Time';

  /** Placeholder of an empty day segment. */
  @Prop() dayPlaceholder: string = 'dd';

  /** Placeholder of an empty month segment. */
  @Prop() monthPlaceholder: string = 'mm';

  /** Placeholder of an empty year segment. */
  @Prop() yearPlaceholder: string = 'yyyy';

  /** Placeholder of an empty hour segment. */
  @Prop() hourPlaceholder: string = 'hh';

  /** Placeholder of an empty minute segment. */
  @Prop() minutePlaceholder: string = 'mm';

  /** Placeholder of an empty second segment. */
  @Prop() secondPlaceholder: string = 'ss';

  /** Placeholder of an empty AM/PM segment. */
  @Prop() periodPlaceholder: string = '--';

  /** Whether the panel is open. */
  @Prop({ mutable: true }) open: boolean = false;

  /** Whether the panel starts open when `open` is unset. */
  @Prop() defaultOpen?: boolean;

  /** Where the panel floats relative to the input wrapper. */
  @Prop() placement: Placement = 'bottom-start';

  /**
   * How the panel is positioned: `fixed` keeps it visible when the picker sits in a scrolling or
   * clipping container (a dialog body, a table cell).
   */
  @Prop() strategy: Strategy = 'absolute';

  /** The panel's `z-index`. */
  @Prop() zIndex?: number;

  /** Disables the trigger button. */
  @Prop({ reflect: true }) disabled?: boolean;
  /**
   * Locks the value without switching the control off: it stays focusable, tabbable
   * and selectable, and is announced read-only rather than disabled. Inherited from
   * an ancestor `empty-tortilla-fieldset` with `readonly` set.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /** Marks the picker as invalid. */
  @Prop({ reflect: true }) invalid?: boolean;

  /** An empty picker is invalid: the label's marker, `aria-required`, and the form will not submit. */
  @Prop({ reflect: true }) required?: boolean;

  /** The message of an empty required picker; the browser's own when unset. */
  @Prop() requiredMessage?: string;

  /** When `true`, sets `data-no-animation` on the panel so transitions can be skipped. */
  @Prop({ reflect: true }) disableAnimations?: boolean;

  // --- Class props ---
  /** CSS class(es) on the composed date-picker's outer element. */
  @Prop() outerClass?: string;
  /** CSS class(es) on the label. */
  @Prop() labelClass?: string;
  /** CSS class(es) on the `input-wrapper` part. */
  @Prop() inputWrapperClass?: string;
  /** CSS class(es) on the `trigger` input. */
  @Prop() triggerClass?: string;
  /** CSS class(es) on the `icon` part. */
  @Prop() iconClass?: string;
  /** CSS class(es) on the segment group (`inputMode="segmented"`). */
  @Prop() segmentsClass?: string;
  /** CSS class(es) on each segment. */
  @Prop() segmentClass?: string;
  /** CSS class(es) on each separator between segments. */
  @Prop() separatorClass?: string;
  /** CSS class(es) on the `open-button` part, the button that opens the panel (both input modes). */
  @Prop() openButtonClass?: string;
  /** CSS class(es) on the `panel` part. */
  @Prop() panelClass?: string;
  /** CSS class(es) on the `calendar-section` part. */
  @Prop() calendarSectionClass?: string;
  /** CSS class(es) on the `time-section` part. */
  @Prop() timeSectionClass?: string;
  /** CSS class(es) on the panel calendar's outer element. */
  @Prop() calendarOuterClass?: string;
  /** CSS class(es) on the panel calendar's `header`. */
  @Prop() calendarHeaderClass?: string;
  /** CSS class(es) on the panel calendar's `grid`. */
  @Prop() calendarGridClass?: string;
  /** CSS class(es) on the panel calendar's `day-cell`s. */
  @Prop() calendarDayCellClass?: string;
  /** CSS class(es) on the panel calendar's `day-button`s. */
  @Prop() calendarDayButtonClass?: string;

  /** CSS class(es) on the panel calendar's month-navigation buttons (previous and next). */
  @Prop() calendarNavButtonClass?: string;

  /** CSS class(es) on the panel calendar's month-year label. */
  @Prop() calendarMonthYearClass?: string;

  /** CSS class(es) on the panel calendar's wrapper around its month grids (`numberOfMonths`). */
  @Prop() calendarMonthsClass?: string;

  /** CSS class(es) on each month grid's caption when `numberOfMonths` > 1. */
  @Prop() calendarMonthCaptionClass?: string;

  /** CSS class(es) on the panel calendar's weekday column headers. */
  @Prop() calendarWeekdayClass?: string;
  /** CSS class(es) on the calendar's month/year grid (`viewSelector`). */
  @Prop() calendarViewGridClass?: string;
  /** CSS class(es) on each month/year button in that grid. */
  @Prop() calendarViewButtonClass?: string;
  /** CSS class(es) on the time half's `columns`. */
  @Prop() columnsClass?: string;
  /** CSS class(es) on each time `column`. */
  @Prop() columnClass?: string;
  /** CSS class(es) on each time `column-label`. */
  @Prop() columnLabelClass?: string;
  /** CSS class(es) on each time column's list. */
  @Prop() columnListClass?: string;
  /** CSS class(es) on each time `option`. */
  @Prop() optionClass?: string;
  /** CSS class(es) on the `helper` part. */
  @Prop() helperClass?: string;
  /** CSS class(es) on the `error` part. */
  @Prop() errorClass?: string;
  /** CSS class(es) on the panel footer (`footer` slot). */
  @Prop() footerClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements (the month shown, the date and time picked): `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the error message when it appears: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() errorLive: LiveMode = 'polite';

  // ─── Events ──────────────────────────────────────────────────────────────────

  /**
   * The user changed the value (and a form reset that changed it): the ISO datetime, or `null`
   * when cleared. Cancelable: `preventDefault()` restores the previous value.
   */
  @Event({ cancelable: true }) emptyTortillaDateTimePickerChange!: EventEmitter<string | null>;

  /**
   * The panel opened — by the user, `show()` or `open` set from script. Never at load
   * (`defaultOpen`).
   */
  @Event() emptyTortillaDateTimePickerOpen!: EventEmitter<void>;

  /** The panel closed — by the user, `hide()` or `open` set from script. */
  @Event() emptyTortillaDateTimePickerClose!: EventEmitter<void>;

  /** Typed text was refused and reverted: `{ text, reason }` (see `date-picker`). */
  @Event() emptyTortillaDateTimePickerInvalidInput!: EventEmitter<DatePickerInvalidInput>;

  /** Opens the panel (nothing when disabled); fires `emptyTortillaDateTimePickerOpen`. */
  @Method()
  async show(): Promise<void> {
    if (this.isDisabled) return;
    this.open = true;
  }

  /** Closes the panel; fires `emptyTortillaDateTimePickerClose`. */
  @Method()
  async hide(): Promise<void> {
    this.open = false;
  }

  /**
   * Disabled by an ancestor `<fieldset disabled>` (or the form), rather than by the
   * `disabled` prop — kept out of that reflected prop on purpose, so re-enabling the
   * group releases the control again. Same pattern as empty-tortilla-text-field.
   */
  @State() private formDisabled = false;

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  connectedCallback() {
    this.fc.connect(this.host);
  }

  disconnectedCallback() {
    this.fc.disconnect();
  }

  componentWillLoad() {
    // This component's own render() root is the composed <empty-tortilla-date-picker>, so
    // "its own root" is the host itself — written imperatively (not via <Host> JSX, which
    // throws in mock-doc for shadow:false), same convention as alert-dialog.
    this.host.setAttribute('data-empty-tortilla-component-name', 'date-time-picker');
    if (this._loaded === undefined) {
      if (this.value === undefined && this.defaultValue !== undefined) {
        this.value = this.defaultValue;
      }
      if (this.defaultOpen && !this.open) this.open = true;
      this._loaded = normalizeDateValue(this.value, true);
    }
    this._normalizeValue();
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  componentWillRender() {
    this.host.setAttribute('data-state', this._getState());
  }

  componentDidRender() {
    // The composed picker shows this one's value even when the render's `value` matched the
    // last one while the inner picker had changed itself (a reset right after an edit).
    const inner = Array.from(this.host.children).find(
      (c) => c.tagName === 'EMPTY-TORTILLA-DATE-PICKER',
    ) as (HTMLElement & { value?: string | null }) | undefined;
    const value = normalizeDateValue(this.value, true);
    if (inner && (inner.value ?? null) !== value) inner.value = value;
    // The anchor (the inner trigger) exists only from the first render.
    this.fc.sync();
  }

  @Watch('value')
  onValueChange() {
    this._normalizeValue();
    this.fc.sync();
  }

  /** A value that is not a datetime is no value; a timestamp is its local date and time. */
  private _normalizeValue() {
    if (this.value === undefined) return;
    const normal = normalizeDateValue(this.value, true);
    if (normal !== this.value) this.value = normal;
  }

  /** Back to `defaultValue` (else the loaded value); fires Change once if that is a change. */
  formResetCallback() {
    const next = normalizeDateValue(this.defaultValue ?? this._loaded, true);
    const changed = next !== (normalizeDateValue(this.value, true) ?? null);
    this.value = next;
    this.fc.sync();
    if (changed) this.emptyTortillaDateTimePickerChange.emit(next);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  @Watch('disabled')
  @Watch('formDisabled')
  onDisabledChange() {
    if (this.isDisabled && this.open) this.open = false;
  }

  private _getState(): string {
    return controlState(
      { disabled: this.isDisabled, readonly: this.readonly, invalid: this.invalid },
      this.open ? 'open' : 'closed',
    );
  }

  // Stopped at the child and re-emitted as this component's own, so a consumer never hears
  // the inner picker's `emptyTortillaDatePicker…` event as well as this one's. This one's
  // Change prevented: the inner one is too, so the date-picker puts its old value back.
  private _handleChange = (e: CustomEvent<unknown>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    const next = typeof e.detail === 'string' ? e.detail : null;
    const previous = normalizeDateValue(this.value, true);
    const stood = commitChange(
      this.emptyTortillaDateTimePickerChange,
      next,
      previous,
      (v) => {
        this.value = v;
      },
      () => this.fc.sync(),
    );
    if (!stood) e.preventDefault();
  };

  // The inner picker's Open/Close: this one's `open` follows, and its watcher fires this
  // element's own. An `open` written here from script reaches the inner picker, whose event
  // then finds nothing new.
  private _handleInnerOpen = (e: CustomEvent<void>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this.open = true;
  };

  private _handleInnerClose = (e: CustomEvent<void>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this.open = false;
  };

  /** Set once loaded: an `open` at load (`defaultOpen`, the attribute) fires nothing. */
  private _openEvents = false;

  componentDidLoad() {
    this._openEvents = true;
  }

  @Watch('open')
  onOpenChange(isOpen: boolean) {
    if (!this._openEvents) return;
    if (isOpen) this.emptyTortillaDateTimePickerOpen.emit();
    else this.emptyTortillaDateTimePickerClose.emit();
  }

  private _handleInvalidInput = (e: CustomEvent<DatePickerInvalidInput>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this.emptyTortillaDateTimePickerInvalidInput.emit(e.detail);
  };

  render() {
    // No visible label: `ariaLabelledby`, else an outside `<label for="host-id">` (it points at
    // this host, so the inner trigger is named by reference).
    const outsideLabels =
      this.label || this.ariaLabel || hasSlotContent(this.host, 'label')
        ? undefined
        : this.fc.labelIds();
    return (
      <empty-tortilla-date-picker
        data-composed="date-time-picker"
        live={this.live}
        errorLive={this.errorLive}
        showTime
        label={this.label}
        ariaLabel={this.ariaLabel ?? undefined}
        ariaLabelledby={joinIds(this.ariaLabelledby) ?? outsideLabels}
        panelLabel={this.panelLabel}
        panelNameFormat={this.panelNameFormat ?? '{panel} — {label}'}
        selectedAnnouncement={this.selectedAnnouncement ?? 'Selected: {value}'}
        invalidInputAnnouncement={
          this.invalidInputAnnouncement ??
          'Could not understand "{text}" — reverted to previous value'
        }
        unavailableDateAnnouncement={this.unavailableDateAnnouncement ?? '{date} is not available'}
        numberOfMonths={this.numberOfMonths ?? 1}
        previousMonthLabel={this.previousMonthLabel ?? 'Previous month'}
        nextMonthLabel={this.nextMonthLabel ?? 'Next month'}
        calendarMonthsClass={this.calendarMonthsClass}
        calendarMonthCaptionClass={this.calendarMonthCaptionClass}
        placeholder={this.placeholder ?? 'Pick date & time'}
        helperText={this.helperText}
        errorText={this.errorText}
        value={this.value ?? null}
        selectedDayLabel={this.selectedDayLabel ?? '{date}, selected'}
        minDate={this.minDate}
        maxDate={this.maxDate}
        disabledDates={this.disabledDates}
        isDateUnavailable={this.isDateUnavailable}
        firstDayOfWeek={this.firstDayOfWeek}
        locale={this.locale}
        displayFormat={this.displayFormat}
        weekdayFormat={this.weekdayFormat}
        minuteStep={this.minuteStep}
        secondStep={this.secondStep}
        showSeconds={this.showSeconds}
        hourCycle={this.hourCycle}
        inputMode={this.inputMode ?? 'text'}
        dayLabel={this.dayLabel ?? 'Day'}
        monthLabel={this.monthLabel ?? 'Month'}
        yearLabel={this.yearLabel ?? 'Year'}
        hourLabel={this.hourLabel ?? 'Hour'}
        minuteLabel={this.minuteLabel ?? 'Minute'}
        secondLabel={this.secondLabel ?? 'Second'}
        periodLabel={this.periodLabel ?? 'AM/PM'}
        timeLabel={this.timeLabel ?? 'Time'}
        dayPlaceholder={this.dayPlaceholder ?? 'dd'}
        monthPlaceholder={this.monthPlaceholder ?? 'mm'}
        yearPlaceholder={this.yearPlaceholder ?? 'yyyy'}
        hourPlaceholder={this.hourPlaceholder ?? 'hh'}
        minutePlaceholder={this.minutePlaceholder ?? 'mm'}
        secondPlaceholder={this.secondPlaceholder ?? 'ss'}
        periodPlaceholder={this.periodPlaceholder ?? '--'}
        segmentsClass={this.segmentsClass}
        segmentClass={this.segmentClass}
        separatorClass={this.separatorClass}
        openButtonClass={this.openButtonClass}
        open={this.open}
        placement={this.placement}
        strategy={this.strategy ?? 'absolute'}
        zIndex={this.zIndex}
        disabled={this.isDisabled}
        readonly={this.readonly}
        invalid={this.invalid}
        required={this.required}
        requiredMessage={this.requiredMessage}
        disableAnimations={this.disableAnimations}
        outerClass={this.outerClass}
        labelClass={this.labelClass}
        inputWrapperClass={this.inputWrapperClass}
        triggerClass={this.triggerClass}
        iconClass={this.iconClass}
        panelClass={this.panelClass}
        calendarSectionClass={this.calendarSectionClass}
        timeSectionClass={this.timeSectionClass}
        calendarOuterClass={this.calendarOuterClass}
        calendarHeaderClass={this.calendarHeaderClass}
        calendarGridClass={this.calendarGridClass}
        calendarDayCellClass={this.calendarDayCellClass}
        calendarDayButtonClass={this.calendarDayButtonClass}
        calendarNavButtonClass={this.calendarNavButtonClass}
        calendarMonthYearClass={this.calendarMonthYearClass}
        calendarWeekdayClass={this.calendarWeekdayClass}
        viewSelector={this.viewSelector ?? false}
        chooseMonthLabel={this.chooseMonthLabel ?? '{label}, choose month and year'}
        chooseYearLabel={this.chooseYearLabel ?? '{label}, choose year'}
        backToDaysLabel={this.backToDaysLabel ?? '{label}, back to days'}
        previousYearLabel={this.previousYearLabel ?? 'Previous year'}
        nextYearLabel={this.nextYearLabel ?? 'Next year'}
        previousYearsLabel={this.previousYearsLabel ?? 'Previous years'}
        nextYearsLabel={this.nextYearsLabel ?? 'Next years'}
        calendarViewGridClass={this.calendarViewGridClass}
        calendarViewButtonClass={this.calendarViewButtonClass}
        columnsClass={this.columnsClass}
        columnClass={this.columnClass}
        columnLabelClass={this.columnLabelClass}
        columnListClass={this.columnListClass}
        optionClass={this.optionClass}
        helperClass={this.helperClass}
        errorClass={this.errorClass}
        footerClass={this.footerClass}
        onEmptyTortillaDatePickerChange={this._handleChange}
        onEmptyTortillaDatePickerOpen={this._handleInnerOpen}
        onEmptyTortillaDatePickerClose={this._handleInnerClose}
        onEmptyTortillaDatePickerInvalidInput={this._handleInvalidInput}
      >
        <slot name="label" slot="label" />
        <slot name="icon" slot="icon" />
        <slot name="footer" slot="footer" />
        <slot name="helper" slot="helper" />
        <slot name="error" slot="error" />
      </empty-tortilla-date-picker>
    );
  }
}
