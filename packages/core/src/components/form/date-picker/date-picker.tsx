import {
  Component,
  Element,
  Event,
  EventEmitter,
  Listen,
  Method,
  Prop,
  State,
  Watch,
  forceUpdate,
  h,
} from '@stencil/core';
import { createClosingContent } from '../../../utils/closing-content';
import { createTypeableTrigger } from '../../../utils/typeable-trigger';
import {
  TypeableTriggerLabel,
  TypeableTriggerShell,
  segmentedLabelId,
} from '../../../utils/typeable-trigger-shell';
import { fillTemplate } from '../../../utils/format';
import { Announcer, COMMIT_SETTLE_MS } from '../../../utils/announcer';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import { hasSlotContent } from '../../../utils/slots';
import {
  assembleISODatetime,
  formatDisplayDate,
  formatDisplayDatetime,
  isDateDisabled,
  normalizeDateValue,
  normalizeRangeValue,
  parseISODatetime,
  parseTypedDate,
  parseTypedDatetime,
  parseTypedTime,
  todayISO,
  type DateLimits,
} from '../calendar/calendar-utils';
import type { DateRange, DateValue } from '../calendar/calendar';
import {
  adoptHostAria,
  commitChange,
  controlState,
  describedBy as describedByIds,
  formControl,
  hasHelper,
  joinIds,
  watchHostWrites,
} from '../../../utils/form-control';
import type { Placement, Strategy } from '../../../utils/floating';
import { hourCycle as localeHourCycle, resolveLocale, weekInfo } from '../../../utils/locale';
import { toList } from '../../../utils/prop-value';
import {
  SegmentField,
  createSegmentEditor,
  type SegmentEditorOwner,
} from '../../../utils/segment-field';
import {
  daysInMonth,
  isoDateToState,
  isoTimeToState,
  localeSegmentShape,
  stateToISODate,
  stateToISOTime,
  type SegmentState,
  type SegmentType,
} from '../../../utils/date-segments';
import { uniqueId } from '../../../utils/id';
import { focusWhenReady } from '../../../utils/focusable';
import { type LiveMode } from '../../../utils/live';

/** A value as one comparable string: a range's ends joined, no value `''`. */
function valueKey(v: string | readonly string[] | null | undefined): string {
  return Array.isArray(v) ? v.join('/') : ((v as string | null | undefined) ?? '');
}

/** Why typed text (or a segmented entry) was refused. */
export type DatePickerInputError = 'unparseable' | 'unavailable';

/** `emptyTortillaDatePickerInvalidInput`'s detail: what was typed, and why it was refused. */
export interface DatePickerInvalidInput {
  text: string;
  reason: DatePickerInputError;
}

/**
 * Two typed dates around a separator: an en/em dash, a spaced hyphen, the word "to", or a
 * slash when both halves are bare ISO dates (a slash inside `DD/MM/YYYY` is not a separator).
 */
function splitTypedRange(text: string): [string, string] | null {
  const iso = text.match(/^(\d{4}-\d{2}-\d{2})\s*\/\s*(\d{4}-\d{2}-\d{2})$/);
  if (iso) return [iso[1], iso[2]];
  const parts = text.split(/\s*(?:–|—|\bto\b)\s*|\s+-\s+/);
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  return [parts[0].trim(), parts[1].trim()];
}

/**
 * `empty-tortilla-date-picker` — headless date picker.
 *
 * A trigger `<input>` opens a calendar panel where the user picks a date: a click, Enter or
 * ArrowDown on it, or the open button after it (`tabindex="-1"`, the APG Date Picker
 * Combobox's "Choose Date" button: not a Tab stop, there for a pointer and for a touch screen
 * reader, whose activation of an edit field only brings up the keyboard). The
 * trigger can also be typed into directly — text is parsed with `parseTypedDate`
 * (explicit `displayFormat` > bare ISO > locale-derived numeric shape via `Intl`
 * > locale-aware free-form month-name text) and committed on blur/Enter;
 * unparseable text reverts to the last committed value. Only text the user changed is parsed:
 * leaving the field untouched never marks it invalid. Emptying the text clears the value. A
 * date the calendar rules out (`minDate`, `maxDate`, `disabledDates`, `isDateUnavailable`) is
 * refused the same way whether it is picked, typed or entered in segments: it is not
 * committed. Refused text marks the field invalid, shows the reason in the `error` part
 * (`invalidInputAnnouncement`, `unavailableDateAnnouncement`), announces it, and fires
 * `emptyTortillaDatePickerInvalidInput` with `{ text, reason }`. The value is an ISO 8601
 * date string ("YYYY-MM-DD") or `null`. A timestamp as `value` (`2026-03-04T10:00:00Z`, what
 * `toISOString()` gives) is read as the local date it falls on; anything else that is not a
 * date (`2026-02-30`) is read as no value, as a native date input does.
 *
 * ## Value and events
 * A pick, a typed date or a completed segmented entry writes `value` and fires
 * `emptyTortillaDatePickerChange` with it (`null` when cleared). The event is cancelable:
 * `preventDefault()` puts the previous value back. Writing `value` from script fires nothing.
 * `defaultValue` is the start value when `value` is unset, and what a form reset returns to;
 * `defaultOpen` opens the panel at load. The first day of the week, the hour cycle and the
 * `locale` follow the page's language when unset.
 *
 * ## Segmented entry
 * The segments always show the value: stepping the month or year (arrow keys, Home, End) clamps
 * the day into the new month, and when focus leaves the picker an emptied field clears the value
 * while a half-filled, impossible (a typed 31.02) or refused one returns to the committed value
 * (marked invalid, as for typed text). A year left with two digits is the year within fifty
 * years of today (`26` is 2026, `85` is 1985).
 *
 * ## Forms
 * Form-associated: with a `name` (as an attribute or a property) the host submits the ISO date
 * or datetime, `""` when empty as a native date input does, or a range's two ends as two
 * entries. `required` makes an empty picker invalid (`requiredMessage`), `invalid` makes it
 * invalid with `errorText` (else the `error` slot); a read-only picker is never invalid. The
 * host's `form="id"`, a `<label for="host-id">`, a form reset (back to `defaultValue`, else the
 * loaded value) and the browser's state restore work as on a native control.
 *
 * ## Date + time
 * With `showTime`, the panel also holds `empty-tortilla-time-picker`'s spin columns (in its
 * `inline` mode), the value becomes an ISO datetime ("YYYY-MM-DDTHH:mm[:ss]"), and the panel
 * stays open after a day is picked so the time can follow. Typed text is parsed as a full
 * datetime first, then as a date or a time alone combined with whichever half is already
 * picked — a lone half is held pending, not treated as an error, until the other completes
 * it. `empty-tortilla-date-time-picker` is exactly this mode, as its own tag.
 *
 * ## Date range
 * With `range`, the calendar picks a span in two activations (see `empty-tortilla-calendar`'s
 * range mode) and the value is the two ends `["YYYY-MM-DD", "YYYY-MM-DD"]`, always ascending
 * (in HTML, the ISO 8601 interval `value="2026-03-01/2026-03-05"`). The panel stays open after the first day and closes after the second; opening it
 * again discards a half-picked span. The trigger shows both dates through
 * `rangeDisplayFormat`, and typed text is read as two dates separated by an en dash, a spaced
 * hyphen, "to" or (for two bare ISO dates) a slash, in either order. `showTime` is ignored in
 * range mode. The first day picked is announced (`rangeStartAnnouncement`).
 *
 * ## Announcements
 * A pick (`selectedAnnouncement`), a range's first day (`rangeStartAnnouncement`) and a refused
 * entry (`invalidInputAnnouncement`, `unavailableDateAnnouncement`) are said through a visually
 * hidden announcer (`[data-part="announcer"]`, `utils/announcer.ts`): one entry, holding the
 * whole message, added to a live region present since the first render, at `live` — the form
 * NVDA, JAWS, VoiceOver (macOS and iOS), TalkBack and Orca all read alike. Each is written a
 * moment after the change that caused it. A pick in the calendar closes the panel and returns
 * focus to the input, and a reader answers a focus change by presenting the field, dropping any
 * message written at that instant; written after, the message is queued behind it ("Appointment
 * date, combo box, November 29, 2026" … "Selected: Nov 29, 2026"). The input already holds the
 * new date when focus lands on it, so the field is never presented empty.
 *
 * ## Composition
 * The floating panel — positioning against the input, outside-click and Escape dismissal,
 * focus return to the input — is `empty-tortilla-popover` in `manual` mode; this component
 * owns the typeable trigger and its combobox semantics. The panel is `role="dialog"` but
 * deliberately not `aria-modal`: focus is not trapped and the page stays interactive. When
 * focus moves on to something outside the picker (Tab past the panel's last control), the panel
 * closes, so it never covers the control that took focus. Each opening shows the selected date
 * (else today) in the day view, wherever the panel was left.
 *
 * ## Slots
 * - `label` — label content; falls back to the `label` prop
 * - `helper` — helper text below the input; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; only rendered when `invalid`
 * - `icon` — a calendar icon, inside the open button (which draws a chevron when the slot is empty)
 * - `previous-icon` / `next-icon` — the calendar's month-arrow icons (copied into its `previous-icon` / `next-icon` slots each time the panel opens)
 *
 * ## Styling
 * - **CSS**: target `[data-part="..."]` selectors
 * - Root states: `[data-empty-tortilla-component-name="date-picker"][data-state="open|closed|disabled|readonly|invalid"]`
 *
 * The outer element (outer wrapper `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="date-picker"]` or the `empty-tortilla-date-picker` tag.
 * @part input-wrapper - `<div>` wrapping the trigger input and the open button (the popover's anchor)
 * @part trigger - `<input>` that opens the calendar panel and accepts typed text
 * @part icon - `<span>` inside the open button for a calendar icon (slot "icon")
 * @part footer - `<div>` at the end of the panel for the `footer` slot (a Done button that sets `open = false` after a date-and-time pick, say); rendered only when the slot has content
 * @part segments - `inputMode="segmented"`: the `role="group"` of segments (two in `range` mode, inside `range-segments`)
 * @part range-segments - `inputMode="segmented"` + `range`: the `role="group"` around the start and end `segments` groups and the separator between them (`rangeSegmentsClass`)
 * @part segment - Each `role="spinbutton"` `<span>` (`data-type="day|month|year|hour|minute|second|dayPeriod"`, `data-state="empty|filled"`)
 * @part separator - The literal between segments (`aria-hidden`)
 * @part open-button - The `<button>` that opens the panel, named after it; holds the icon. A Tab stop in segmented mode; `tabindex="-1"` after the text input (reached by pointer or a screen reader's cursor)
 * @part panel - `<div role="dialog">` containing the calendar (rendered by the composed popover)
 * @part calendar-section - Wrapper `<div>` around the calendar grid (`showTime` only)
 * @part time-section - Wrapper `<div>` around the time spin columns (`showTime` only)
 * @part helper - Helper-text `<span>` (rendered by the composed field)
 * @part error - Error-message `<span>`, `role="alert"` (rendered by the composed field)
 * @part announcer - Visually hidden announcer: a pick, a range's first day, a refused entry
 *
 * The label, helper and error chrome is `empty-tortilla-field`, one level deeper — its
 * `control` part wraps the popover. With `showTime`, the `columns`/`column`/`column-label`/
 * `column-list`/`option` parts are the inline time-picker's, under the same names.
 */
@Component({
  tag: 'empty-tortilla-date-picker',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaDatePicker {
  @Element() host!: HTMLElement;

  private _generatedId?: string;
  /** The value the picker loaded with: the reset target when there is no `defaultValue`. */
  private _loaded?: string | DateRange | null;
  /** Bumped on every opening: the calendar is a fresh instance, back on the selected day. */
  private _openCount = 0;
  /** The first day of a range picked in the calendar, while the second is awaited. */
  private _calendarPending?: string;

  /**
   * Rendered by `empty-tortilla-date-time-picker` (`data-composed`), which submits, validates
   * and resets: this picker then takes no part in forms.
   */
  private get _composed(): boolean {
    return this.host.hasAttribute('data-composed');
  }

  private fc = formControl({
    name: () => (this._composed ? undefined : this.name),
    // A date submits "" when empty, as a native date input; a range its two ends, or nothing.
    value: () => {
      if (this._composed) return null;
      const v = this._normalized(this.value);
      if (this.range) return (v as DateRange | null) ?? [];
      return (v as string | null) ?? '';
    },
    anchor: () => this._anchor(),
    validity: () => {
      if (this._composed) return null;
      if (this.invalid) return { flags: { customError: true }, message: this.errorText };
      if (this.required && !this._normalized(this.value)) {
        return { flags: { valueMissing: true }, message: this.requiredMessage };
      }
      return null;
    },
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: (entries) => {
      this.value = this.range ? normalizeRangeValue(entries) : this._normalized(entries[0]);
    },
  });

  /** The input (or the first segment): what a blocked submit and an outside `<label>` reach. */
  private _anchor(): HTMLElement | null {
    return this.host.querySelector<HTMLElement>('[data-part="trigger"], [data-part="segment"]');
  }

  // ─── Props ───────────────────────────────────────────────────────────────────

  /** Visible label for the picker. */
  @Prop() label?: string;

  /**
   * The picker's name when it has no visible `label` (the trigger input's, or the segment
   * group's). A host `aria-label` moves here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Ids of the elements that name the picker, in place of `label`. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Form field name: the value is submitted under it. Works as an attribute or a property. */
  @Prop() name?: string;

  /** Placeholder shown in the trigger when no date is selected. */
  @Prop() placeholder: string = 'Pick a date';

  /** Accessible name of the popup panel (`role="dialog"`). Defaults to `'Pick a date'`, `'Pick date & time'` with `showTime`, or `'Pick a date range'` with `range`. */
  @Prop() panelLabel?: string;

  /**
   * The panel's and the segmented open button's full name when the picker has a `label`:
   * `{panel}` is `panelLabel` (or its default), `{label}` the label.
   */
  @Prop() panelNameFormat: string = '{panel} — {label}';

  /** Announced after a date is picked or typed; `{value}` is the formatted value. */
  @Prop() selectedAnnouncement: string = 'Selected: {value}';

  /** Pick a span of two dates; the value is `[start, end]`. See the class doc. */
  @Prop({ reflect: true }) range?: boolean;

  /**
   * Announced after the first day of a range is picked in the calendar; `{value}` is that day.
   * An empty string announces nothing.
   */
  @Prop() rangeStartAnnouncement: string = '{value} selected as the start, choose the end date';

  /** The name of the calendar's selected day buttons; `{date}` is the day's full date. */
  @Prop() selectedDayLabel: string = '{date}, selected';

  /** How the trigger shows a range; `{start}` and `{end}` are the two formatted dates. */
  @Prop() rangeDisplayFormat: string = '{start} – {end}';

  /**
   * `text` (default): one typeable input that parses what is typed on blur/Enter; a click,
   * Enter or ArrowDown on it opens the panel, and so does the `open-button` after it.
   * `segmented`: a group of `role="spinbutton"` segments — day, month, year (and hour, minute,
   * second, AM/PM with `showTime`) in the locale's own order — that the arrows step and typed
   * digits fill; the value commits as soon as every segment is set. A `range` field renders two
   * groups. The panel opens from the `open-button` (or Enter on a segment).
   * Any other value behaves as `text`.
   */
  // Typed `string`, not a union: the type has to be identical to `HTMLElement.inputMode` in
  // lib.dom, or the element interface does not compile (TS2320). Only `segmented` is compared.
  @Prop() inputMode: string = 'text';

  /** `aria-label` of the day segment. */
  @Prop() dayLabel: string = 'Day';

  /** `aria-label` of the month segment. */
  @Prop() monthLabel: string = 'Month';

  /** `aria-label` of the year segment. */
  @Prop() yearLabel: string = 'Year';

  /** `aria-label` of the hour segment (`showTime`). */
  @Prop() hourLabel: string = 'Hour';

  /** `aria-label` of the minute segment (`showTime`). */
  @Prop() minuteLabel: string = 'Minute';

  /** `aria-label` of the second segment (`showTime` + `showSeconds`). */
  @Prop() secondLabel: string = 'Second';

  /** `aria-label` of the AM/PM segment (`showTime` under a 12-hour cycle). */
  @Prop() periodLabel: string = 'AM/PM';

  /**
   * Accessible name of the time columns in the panel (`showTime`): the group that holds the
   * hour, minute (second, AM/PM) lists. Without it the group has no name, and a reader says
   * "group" (or nothing) between the calendar and the hour list.
   */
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

  /** Name of the start group in a segmented `range` field; `{label}` is the field's label. */
  @Prop() rangeStartLabel: string = '{label} start';

  /** Name of the end group in a segmented `range` field; `{label}` is the field's label. */
  @Prop() rangeEndLabel: string = '{label} end';

  /**
   * Announced when typed text could not be parsed and the previous value was restored;
   * `{text}` is what was typed.
   */
  @Prop() invalidInputAnnouncement: string =
    'Could not understand "{text}" — reverted to previous value';

  /**
   * Announced when a typed or segmented date is one the calendar rules out (`minDate`,
   * `maxDate`, `disabledDates`, `isDateUnavailable`) and was not committed; `{date}` is that
   * date, formatted.
   */
  @Prop() unavailableDateAnnouncement: string = '{date} is not available';

  /** Helper text shown below the trigger. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. */
  @Prop() errorText?: string;

  /**
   * The value: an ISO date "YYYY-MM-DD" (an ISO datetime "YYYY-MM-DDTHH:mm[:ss]" with
   * `showTime`, `[start, end]` with `range`), or `null`. See the class doc.
   */
  @Prop({ mutable: true }) value?: string | string[] | null;

  /** The start value when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string | string[];

  /** ISO date "YYYY-MM-DD" — dates before this are disabled in the calendar and refused when typed. */
  @Prop() minDate?: string;

  /** ISO date "YYYY-MM-DD" — dates after this are disabled in the calendar and refused when typed. */
  @Prop() maxDate?: string;

  /**
   * Individually disabled ISO dates (refused when typed, too): an array, or in HTML a comma
   * list or a JSON array.
   */
  @Prop() disabledDates?: string[] | string;

  /**
   * Predicate over an ISO date: `true` rules the day out in the calendar (weekends, holidays,
   * booked days), alongside `minDate`, `maxDate` and `disabledDates`, and refuses it when typed.
   */
  @Prop() isDateUnavailable?: (date: string) => boolean;

  /** How many month grids the calendar shows side by side — `2` suits a range. */
  @Prop() numberOfMonths: number = 1;

  /** The calendar's first day of the week, 0 = Sunday, 1 = Monday, … Unset, the locale's own. */
  @Prop() firstDayOfWeek?: number;

  /** BCP 47 locale used for display formatting. Unset, the page's language (the closest `lang`). */
  @Prop() locale?: string;

  /** Optional display format tokens (YYYY, MM, DD) for the date portion. Falls back to Intl if absent. */
  @Prop() displayFormat?: string;

  /** Weekday header format forwarded to the inner calendar. */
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

  /** Adds the time spin columns to the panel; the value becomes an ISO datetime. See the class doc. */
  @Prop() showTime?: boolean;

  /** Minute step for the spin column (`showTime` only). */
  @Prop() minuteStep: number = 1;

  /** Second step for the spin column (`showTime` only). */
  @Prop() secondStep: number = 1;

  /** Whether to show a seconds column (`showTime` only). */
  @Prop() showSeconds: boolean = false;

  /**
   * 12 = 12-hour format with AM/PM column; 24 = 24-hour format (`showTime` only). Unset, the
   * locale's own clock.
   */
  @Prop() hourCycle?: 12 | 24;

  /** Whether the calendar panel is open. */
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

  /** Marks the picker as invalid, showing the error slot/message. */
  @Prop({ reflect: true }) invalid?: boolean;

  /**
   * An empty picker is invalid: the label's marker, `aria-required` on the trigger (each
   * segment with `inputMode="segmented"`), and the form will not submit.
   */
  @Prop({ reflect: true }) required?: boolean;

  /** The message of an empty required picker; the browser's own when unset. */
  @Prop() requiredMessage?: string;

  /** When `true`, sets `data-no-animation` on the panel so transitions can be skipped. */
  @Prop({ reflect: true }) disableAnimations?: boolean;

  // --- Class props ---
  /** CSS class(es) on the outer element. */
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
  /**
   * CSS class(es) on the `range-segments` group around the start and end segment groups
   * (`inputMode="segmented"` with `range`) — a plain block otherwise, so the two groups stack.
   */
  @Prop() rangeSegmentsClass?: string;
  /** CSS class(es) on each segment. */
  @Prop() segmentClass?: string;
  /** CSS class(es) on each separator between segments. */
  @Prop() separatorClass?: string;
  /** CSS class(es) on the `open-button` part, the button that opens the panel (both input modes). */
  @Prop() openButtonClass?: string;
  /** CSS class(es) on the `panel` part. */
  @Prop() panelClass?: string;
  /** CSS class(es) on the `calendar-section` part (`showTime`). */
  @Prop() calendarSectionClass?: string;
  /** CSS class(es) on the `time-section` part (`showTime`). */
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

  /** Forwarded to the inline time-picker (`showTime` only). */
  @Prop() columnsClass?: string;
  /** Forwarded to the inline time-picker (`showTime` only). */
  @Prop() columnClass?: string;
  /** Forwarded to the inline time-picker (`showTime` only). */
  @Prop() columnLabelClass?: string;
  /** Forwarded to the inline time-picker (`showTime` only). */
  @Prop() columnListClass?: string;
  /** Forwarded to the inline time-picker (`showTime` only). */
  @Prop() optionClass?: string;
  /** CSS class(es) on the `helper` part. */
  @Prop() helperClass?: string;
  /** CSS class(es) on the `error` part. */
  @Prop() errorClass?: string;
  /** CSS class(es) on the panel footer (`footer` slot; rendered only when the slot has content). */
  @Prop() footerClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements: `'polite'` (default)
   * waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the error message when it appears: `'polite'`
   * (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() errorLive: LiveMode = 'polite';

  // ─── Events ──────────────────────────────────────────────────────────────────

  /**
   * The user changed the value (and a form reset that changed it): the ISO date (datetime with
   * `showTime`, `[start, end]` with `range`), or `null` when cleared. Cancelable:
   * `preventDefault()` restores the previous value.
   */
  @Event({ cancelable: true }) emptyTortillaDatePickerChange!: EventEmitter<DateValue>;

  /**
   * The panel opened — by the user, `show()` or `open` set from script. Never at load
   * (`defaultOpen`).
   */
  @Event() emptyTortillaDatePickerOpen!: EventEmitter<void>;

  /** The panel closed — by the user, `hide()` or `open` set from script. */
  @Event() emptyTortillaDatePickerClose!: EventEmitter<void>;

  /**
   * Typed text (or a segmented entry) was refused and reverted: `{ text, reason }`, the reason
   * `'unparseable'` or `'unavailable'` (a date the calendar rules out).
   */
  @Event() emptyTortillaDatePickerInvalidInput!: EventEmitter<DatePickerInvalidInput>;

  // ─── Methods ─────────────────────────────────────────────────────────────────

  /** Opens the panel (nothing when disabled); fires `emptyTortillaDatePickerOpen`. */
  @Method()
  async show(): Promise<void> {
    if (this.isDisabled) return;
    this.open = true;
  }

  /** Closes the panel; fires `emptyTortillaDatePickerClose`. */
  @Method()
  async hide(): Promise<void> {
    this.open = false;
  }

  // ─── State ───────────────────────────────────────────────────────────────────

  /** The date half of `value` (the whole of it without `showTime`). */
  @State() private _selectedDate: string | undefined;
  /** The time half as a plain "HH:MM[:SS]" string (`showTime` only). */
  @State() private _time: string | undefined;
  /** The two ends of the span (`range` only); `_rangeEnd` is undefined while the second day is pending. */
  @State() private _rangeStart: string | undefined;
  @State() private _rangeEnd: string | undefined;
  @State() private _panelFocusDate!: string;
  /** Speaks every message, whole, a moment after the change that caused it (see "Announcements"). */
  private announcer = new Announcer();
  private _sayTimer?: ReturnType<typeof setTimeout>;

  /** Live text in the trigger input — mirrors the committed `value` when not editing. */
  @State() private _inputText: string = '';
  /** True while the trigger input has focus, so external `value` changes don't clobber typing. */
  @State() private _editing: boolean = false;
  /** True right after a blur/Enter commit that failed to parse — drives `aria-invalid`. */
  @State() private _inputInvalid: boolean = false;
  /** Why the entry was refused, shown in the `error` part while `_inputInvalid` holds. */
  @State() private _inputError: string = '';
  /** The segmented field's parts (the start half in `range` mode). */
  @State() private _seg: SegmentState = {};
  /** The end half's parts in a segmented `range` field. */
  @State() private _segEnd: SegmentState = {};

  private _panelJustOpened = false;
  // Set only when a mouse click on the trigger input is what opened the panel — the whole
  // point of a typable trigger is that focus stays there so the user can keep typing.
  // Keyboard activation (Enter while closed) leaves this unset, so opening that way still
  // moves focus into the grid, matching the old <button> trigger's tested keyboard behavior.
  private _suppressPanelFocusSteal = false;
  private _triggerEl?: HTMLInputElement;
  /** Stops the wait for the grid's day to take focus (see `_focusGrid`). */
  private _stopFocusWait?: () => void;

  // ─── Segmented input ─────────────────────────────────────────────────────────

  private _segEditor = createSegmentEditor(this._segOwner('start'));
  private _segEndEditor = createSegmentEditor(this._segOwner('end'));

  private _segOwner(which: 'start' | 'end'): SegmentEditorOwner {
    return {
      getShape: () => this._segShape(),
      getState: () => (which === 'end' ? this._segEnd : this._seg),
      setState: (patch, commit) => this._applySegmentPatch(which, patch, commit),
      getHourCycle: () => this._cycle,
      isReadonly: () => !!this.readonly,
      segmentEl: (type) =>
        this.host.querySelector<HTMLElement>(`[id="${this._segId(which, type)}"]`),
      yearFrom: () => Number(todayISO().slice(0, 4)),
      getLocale: () => this._locale,
    };
  }

  private _segShape() {
    return localeSegmentShape(this._locale, {
      date: true,
      time: !!this.showTime && !this.range,
      hourCycle: this._cycle,
      seconds: !!this.showSeconds,
    });
  }

  /** The locale in use: `locale`, else the page's language. */
  private get _locale(): string {
    return resolveLocale(this.host, this.locale);
  }

  /** The hour cycle in use: `hourCycle`, else the locale's own clock. */
  private get _cycle(): 12 | 24 {
    const set = Number(this.hourCycle);
    return set === 12 || set === 24 ? set : localeHourCycle(this._locale);
  }

  /** The calendar's first day of the week: `firstDayOfWeek`, else the locale's. */
  private get _firstDay(): number {
    const set = Number(this.firstDayOfWeek);
    if (this.firstDayOfWeek !== undefined && this.firstDayOfWeek !== null && set >= 0 && set <= 6) {
      return Math.floor(set);
    }
    return weekInfo(this._locale).firstDay;
  }

  /** The availability rules, `disabledDates` read from an attribute too. */
  private get _limits(): DateLimits {
    return {
      minDate: this.minDate,
      maxDate: this.maxDate,
      disabledDates: toList(this.disabledDates),
      isDateUnavailable: this.isDateUnavailable,
    };
  }

  /** A value in this mode's shape, or `null` (not a date: no value, as on a native input). */
  private _normalized(v: unknown): string | DateRange | null {
    if (this.range) return normalizeRangeValue(v);
    return normalizeDateValue(Array.isArray(v) ? v[0] : v, !!this.showTime);
  }

  private _segId(which: 'start' | 'end', type: SegmentType) {
    return `${this._generatedId}-${which}-${type}`;
  }

  /** A segment changed: hold the parts, and commit the moment they make a whole value. */
  private _applySegmentPatch(which: 'start' | 'end', patch: SegmentState, commit: boolean) {
    const next = { ...(which === 'end' ? this._segEnd : this._seg), ...patch };
    // A month or year step (arrow, Home, End) keeps the day inside the new month (31 January
    // + one month is 28 February). A typed impossible date (31.02) is not clamped: it stays
    // uncommitted and is flagged when focus leaves.
    if (
      commit &&
      this._stepping &&
      next.day !== undefined &&
      ('month' in patch || 'year' in patch) &&
      next.day > daysInMonth(next.year, next.month)
    ) {
      next.day = daysInMonth(next.year, next.month);
    }
    if (which === 'end') this._segEnd = next;
    else this._seg = next;
    this._setInputInvalid(false);
    this._refusedInSegments = undefined;
    // Mid-typing ("2" of "2026"): shown, not yet committed.
    if (!commit) return;
    if (this.range) {
      const start = stateToISODate(this._seg);
      const end = stateToISODate(this._segEnd);
      const refused = [start, end].find((iso) => iso && this._refuseUnavailable(iso));
      if (refused) {
        this._refusedInSegments = refused;
        return;
      }
      this._rangeStart = start;
      this._rangeEnd = end;
      if (start) this._panelFocusDate = which === 'end' ? (end ?? start) : start;
      // Not announced: each spinbutton already says its value.
      if (start && end) this._commitValue(start <= end ? [start, end] : [end, start], false);
      return;
    }
    const date = stateToISODate(next);
    if (!date) return;
    if (this._refuseUnavailable(date)) {
      this._refusedInSegments = date;
      return;
    }
    this._selectedDate = date;
    this._panelFocusDate = date;
    if (this.showTime) {
      const time = stateToISOTime(next, this._cycle, !!this.showSeconds);
      if (!time) return;
      this._time = time;
      this._commitValue(assembleISODatetime(date, time), false);
      return;
    }
    this._commitValue(date, false);
  }

  /** The segments from the committed/picked parts (a panel pick, a value change, a revert). */
  private _syncSegments() {
    [this._seg, this._segEnd] = this._partsAsSegments();
  }

  private _partsAsSegments(): [SegmentState, SegmentState] {
    if (this.range) return [isoDateToState(this._rangeStart), isoDateToState(this._rangeEnd)];
    return [
      {
        ...isoDateToState(this._selectedDate),
        ...(this.showTime ? isoTimeToState(this._time, this._cycle) : {}),
      },
      {},
    ];
  }

  /**
   * The date the segments show that was refused, and reported, the moment it was whole (see
   * `_applySegmentPatch`). Leaving the field then puts the committed value back without
   * reporting the same refusal a second time.
   */
  private _refusedInSegments?: string;

  /**
   * Focus left the picker with the segments showing something other than the value: an
   * emptied field clears it; a half-filled one, an impossible or a refused date goes back to
   * the committed value, marked invalid and announced, as unparseable typed text does. A
   * refused date was announced and reported when it was entered: it is not said again here.
   */
  private _resolveSegments() {
    if (this.isDisabled || this.readonly) return;
    const reported = this._refusedInSegments;
    this._refusedInSegments = undefined;
    const same = (a: SegmentState, b: SegmentState) =>
      (Object.keys({ ...a, ...b }) as (keyof SegmentState)[]).every((k) => a[k] === b[k]);
    const blank = (s: SegmentState) => Object.values(s).every((v) => v === undefined);
    this._parseValue();
    const [start, end] = this._partsAsSegments();
    if (same(this._seg, start) && same(this._segEnd, end)) return;
    if (blank(this._seg) && blank(this._segEnd)) {
      this._clear();
      return;
    }
    const text = Array.from(this.host.querySelectorAll('[data-part="segments"]'))
      .map((g) => g.textContent?.trim())
      .join(' – ');
    // A whole date the calendar rules out (either end of a range) keeps its own message.
    const refused = (this.range ? [this._seg, this._segEnd] : [this._seg])
      .map(stateToISODate)
      .find((iso) => iso && isDateDisabled(iso, this._limits));
    this._syncSegments();
    if (!refused) this._refuse(text, 'unparseable', this._invalidAnnouncement(text));
    // The mark and its reason stay; the event and the announcement were the entry's.
    else if (refused === reported)
      this._setInputInvalid(true, this._unavailableAnnouncement(refused));
    else this._refuse(text, 'unavailable', this._unavailableAnnouncement(refused));
  }

  /** Set while an arrow, Home or End key steps a segment (the day clamp applies to steps only). */
  private _stepping = false;

  /** Enter on a segment opens the panel (closed) or closes it (open), as on the text input. */
  private _handleSegmentKeyDown = (e: KeyboardEvent, type: SegmentType, which: 'start' | 'end') => {
    const editor = which === 'end' ? this._segEndEditor : this._segEditor;
    this._stepping = ['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key);
    const handled = editor.handleKeyDown(e, type);
    this._stepping = false;
    if (!handled) this._trigger.handleSegmentKeyDown(e);
  };

  /** The segment groups (the open button is the shared trigger shell's). */
  private _renderSegments(
    id: string | undefined,
    state: string,
    describedBy: string | undefined,
    labelId: string | undefined,
  ) {
    const locale = this._locale;
    const common = {
      shape: this._segShape(),
      locale,
      hourCycle: this._cycle,
      labels: {
        day: this.dayLabel ?? 'Day',
        month: this.monthLabel ?? 'Month',
        year: this.yearLabel ?? 'Year',
        hour: this.hourLabel ?? 'Hour',
        minute: this.minuteLabel ?? 'Minute',
        second: this.secondLabel ?? 'Second',
        dayPeriod: this.periodLabel ?? 'AM/PM',
      },
      placeholders: {
        day: this.dayPlaceholder ?? 'dd',
        month: this.monthPlaceholder ?? 'mm',
        year: this.yearPlaceholder ?? 'yyyy',
        hour: this.hourPlaceholder ?? 'hh',
        minute: this.minutePlaceholder ?? 'mm',
        second: this.secondPlaceholder ?? 'ss',
        dayPeriod: this.periodPlaceholder ?? '--',
      },
      disabled: this.isDisabled,
      readonly: this.readonly,
      required: this.required,
      invalid: this.invalid || this._inputInvalid,
      dataState: state,
      groupClass: this.segmentsClass,
      segmentClass: this.segmentClass,
      separatorClass: this.separatorClass,
      describedBy,
    };
    const group = (which: 'start' | 'end', label?: string) => (
      <SegmentField
        {...common}
        state={which === 'end' ? this._segEnd : this._seg}
        idPrefix={`${id}-${which}`}
        labelledBy={label === undefined ? labelId : undefined}
        label={label ?? this.label ?? this.ariaLabel ?? undefined}
        editor={which === 'end' ? this._segEndEditor : this._segEditor}
        onKeyDown={(e, type) => this._handleSegmentKeyDown(e, type, which)}
        onFocus={(type) =>
          (which === 'end' ? this._segEndEditor : this._segEditor).handleFocus(type)
        }
        onBlur={(type) => (which === 'end' ? this._segEndEditor : this._segEditor).handleBlur(type)}
      />
    );
    if (!this.range) return group('start');
    const label = this.label ?? this.ariaLabel ?? '';
    const separator = fillTemplate(this.rangeDisplayFormat ?? '{start} – {end}', {
      start: '',
      end: '',
    }).trim();
    return (
      <div
        data-part="range-segments"
        data-state={state}
        class={this.rangeSegmentsClass}
        role="group"
        aria-labelledby={labelId}
        aria-label={labelId ? undefined : (this.label ?? this.ariaLabel ?? undefined)}
      >
        {group('start', fillTemplate(this.rangeStartLabel ?? '{label} start', { label }).trim())}
        <span data-part="separator" class={this.separatorClass} aria-hidden="true">
          {separator}
        </span>
        {group('end', fillTemplate(this.rangeEndLabel ?? '{label} end', { label }).trim())}
      </div>
    );
  }

  // ─── Lifecycle ───────────────────────────────────────────────────────────────

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a controlled binding putting the old value back) re-syncs the display.
    watchHostWrites(this.host, ['value'], () => {
      this._parseValue();
      if (!this._editing) this._syncInputText();
    });
  }

  disconnectedCallback() {
    this.fc.disconnect();
    // reconnect: the waits last one opening; the next opening starts its own. A message still
    // waiting is dropped: it is about a control that has left the page.
    this._stopPanelWaits();
    clearTimeout(this._sayTimer);
    this._content.drop();
    this.announcer.stop();
  }

  /**
   * Speaks `text` through the announcer at `live`, `COMMIT_SETTLE_MS` after the change that
   * caused it: a pick closes the panel and hands focus back to the input, a refusal comes with
   * focus leaving it, and every screen reader answers both by presenting a control — which drops
   * a message written at that moment. Written after, a polite message is queued behind that
   * presentation instead. A newer message replaces one still waiting; the same one twice is
   * said twice.
   */
  private _say(text: string) {
    clearTimeout(this._sayTimer);
    this._sayTimer = setTimeout(() => {
      this._sayTimer = undefined;
      this.announcer.announce(text, this.live);
    }, COMMIT_SETTLE_MS);
  }

  /**
   * Puts the trigger's new text on the input now, before the close that returns focus to it:
   * the input is otherwise re-rendered after the focus lands, and a reader presents the field
   * with its old (empty) text.
   */
  private _showTextNow() {
    this._trigger.syncDom(this._triggerEl, this._inputText);
  }

  componentWillLoad() {
    this._generatedId = this._generatedId ?? uniqueId('empty-tortilla-date-picker');
    if (this._loaded === undefined) {
      if (this.value === undefined && this.defaultValue !== undefined) {
        this.value = this.defaultValue;
      }
      if (this.defaultOpen && !this.open) this.open = true;
      this._loaded = this._normalized(this.value);
    }
    this._normalizeValue();
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
    this._parseValue();
    this._panelFocusDate = this._selectedDate ?? todayISO();
    this._syncInputText();
    // Opened at load (`defaultOpen`): no focus is moved in.
    this._panelJustOpened = false;
  }

  componentDidLoad() {
    this._openEvents = true;
  }

  componentDidRender() {
    this._trigger.syncDom(this._triggerEl, this._inputText);
    this._syncComposed();
    // The trigger (the validity anchor) exists only from the first render.
    this.fc.sync();
  }

  /**
   * The composed calendar and time half show this picker's value even when a render's `value`
   * matched the last one while they had changed themselves (a reset right after a pick, a
   * prevented Change). A range's pending first day is not a value, and is left alone.
   */
  private _syncComposed() {
    const calendar = this.host.querySelector<HTMLElement & { value?: unknown }>(
      'empty-tortilla-calendar[data-composed]',
    );
    const day = this.range ? this._calendarRange() : (this._selectedDate ?? null);
    if (calendar && valueKey(calendar.value as string | null) !== valueKey(day)) {
      calendar.value = day;
    }
    const time = this.host.querySelector<HTMLElement & { value?: string | null }>(
      'empty-tortilla-time-picker[data-composed]',
    );
    if (time && (time.value ?? null) !== (this._time ?? null)) time.value = this._time ?? null;
  }

  @Watch('value')
  onValueChange() {
    this._normalizeValue();
    this.fc.sync();
    this._parseValue();
    this._panelFocusDate = this._selectedDate ?? todayISO();
    if (!this._editing) this._syncInputText();
  }

  @Watch('range')
  @Watch('showTime')
  @Watch('locale')
  @Watch('hourCycle')
  @Watch('displayFormat')
  onShapeChange() {
    this._parseValue();
    if (!this._editing) this._syncInputText();
  }

  /** `value` in this mode's shape; anything that is not a date is no value. */
  private _normalizeValue() {
    if (this.value === undefined) return;
    const normal = this._normalized(this.value);
    const same =
      normal === this.value ||
      (Array.isArray(normal) &&
        Array.isArray(this.value) &&
        valueKey(normal) === valueKey(this.value));
    if (!same) this.value = normal;
  }

  /** Back to `defaultValue` (else the loaded value); fires Change once if that is a change. */
  formResetCallback() {
    if (this._composed) return;
    const next = this._normalized(this.defaultValue ?? this._loaded);
    const changed = valueKey(next) !== valueKey(this._normalized(this.value));
    this._editing = false;
    this._setInputInvalid(false);
    clearTimeout(this._sayTimer);
    this.value = next;
    this._parseValue();
    this._syncInputText();
    this.fc.sync();
    if (changed) this.emptyTortillaDatePickerChange.emit(next);
  }

  formStateRestoreCallback(state: unknown) {
    if (!this._composed) this.fc.restore(state);
  }

  /**
   * Focus left the picker (not just moved inside it): the panel closes, so it cannot cover the
   * control that took focus, and segments that do not show the value are resolved. Without a
   * `relatedTarget` focus has not landed yet (a click on non-focusable content, a script that
   * blurs before it focuses), so where it ends up decides, a task later — and while the panel
   * is open that is never focus moving on (a click on the panel's own padding, a button Safari
   * does not focus). A press inside the picker defers that check until it ends: Safari sends
   * focus to `<body>` on the press of a button it does not focus (the open button) and the
   * click lands tasks later, so a half-typed segment must survive until then.
   */
  @Listen('focusout')
  handleFocusOut(e: FocusEvent) {
    const next = e.relatedTarget as Node | null;
    if (next) {
      if (this.host.contains(next)) return;
      this._resolveSegmentsIfAny();
      this._setOpen(false);
      return;
    }
    setTimeout(() => {
      if (this._pressInside) this._focusLeftDuringPress = true;
      else this._resolveIfFocusLeft();
    }, 0);
  }

  /** A pointer press that started inside the picker and has not ended yet. */
  private _pressInside = false;
  /** Focus left with no target while that press was down: decided when it ends. */
  private _focusLeftDuringPress = false;

  @Listen('pointerdown')
  handlePointerDown() {
    if (this._pressInside) return;
    this._pressInside = true;
    const end = () => {
      window.removeEventListener('pointerup', end, true);
      window.removeEventListener('pointercancel', end, true);
      // The click that ends a press runs right after pointerup: a task later the panel it
      // opened, or the focus it moved, is in place.
      setTimeout(() => {
        this._pressInside = false;
        if (!this._focusLeftDuringPress) return;
        this._focusLeftDuringPress = false;
        this._resolveIfFocusLeft();
      }, 0);
    };
    window.addEventListener('pointerup', end, true);
    window.addEventListener('pointercancel', end, true);
  }

  private _resolveIfFocusLeft() {
    const active = document.activeElement;
    if (this.open || (active && this.host.contains(active))) return;
    this._resolveSegmentsIfAny();
  }

  private _resolveSegmentsIfAny() {
    if (this.inputMode === 'segmented') this._resolveSegments();
  }

  @Watch('open')
  onOpenChange(isOpen: boolean) {
    this._emitOpenState(isOpen);
    if (isOpen) {
      // A span left half-picked when the panel last closed is dropped: the panel reopens
      // on the committed value.
      if (this.range) this._parseValue();
      this._calendarPending = undefined;
      this._panelFocusDate = this._selectedDate ?? todayISO();
      this._panelJustOpened = true;
      // A fresh calendar: back in the day view, on the selected day, wherever it was left.
      this._openCount += 1;
    } else {
      this._stopPanelWaits();
    }
  }

  componentDidUpdate() {
    if (this._panelJustOpened && this.open) {
      this._panelJustOpened = false;
      if (this._suppressPanelFocusSteal) {
        this._suppressPanelFocusSteal = false;
      } else {
        this._focusGrid();
      }
      // The time half needs nothing here: each opening builds a fresh inline time-picker,
      // which centres its own columns on the selection once they are laid out.
    }
  }

  // ─── Helpers ─────────────────────────────────────────────────────────────────

  /**
   * Puts focus on the grid's one Tab stop (the focused day) as soon as it can take it. Each
   * opening builds a fresh calendar, which renders after this picker's own render and is
   * unfocusable until it is hydrated: the wait retries on each DOM change under the picker, so
   * the frame that first paints the panel already has the day focused (`utils/when-ready`).
   */
  private _focusGrid() {
    this._stopFocusWait?.();
    this._stopFocusWait = focusWhenReady(
      () =>
        this.open
          ? this.host.querySelector<HTMLElement>('[data-part="day-button"][tabindex="0"]')
          : false,
      { root: this.host },
    );
  }

  private _stopPanelWaits() {
    this._stopFocusWait?.();
    this._stopFocusWait = undefined;
  }

  private _invalidAnnouncement(text: string): string {
    return fillTemplate(
      this.invalidInputAnnouncement ?? 'Could not understand "{text}" — reverted to previous value',
      { text },
    );
  }

  private _unavailableAnnouncement(iso: string): string {
    return fillTemplate(this.unavailableDateAnnouncement ?? '{date} is not available', {
      date: formatDisplayDate(iso, this._locale, this.displayFormat),
    });
  }

  /** Marks (or clears) a refused entry, and the reason the `error` part shows for it. */
  private _setInputInvalid(invalid: boolean, reason = '') {
    this._inputInvalid = invalid;
    this._inputError = invalid ? reason : '';
  }

  /**
   * An entry refused: marked invalid with its reason (shown in the `error` part), announced —
   * the same mistake twice is said twice — and reported with `emptyTortillaDatePickerInvalidInput`.
   */
  private _refuse(text: string, reason: DatePickerInputError, message: string) {
    this._setInputInvalid(true, message);
    this._say(message);
    this.emptyTortillaDatePickerInvalidInput.emit({ text, reason });
  }

  /**
   * A date the calendar rules out, typed or entered in segments: refused — not committed,
   * marked invalid and announced. Returns whether it was.
   */
  private _refuseUnavailable(iso: string, text?: string): boolean {
    if (!isDateDisabled(iso, this._limits)) return false;
    const shown = formatDisplayDate(iso, this._locale, this.displayFormat);
    this._refuse(text ?? shown, 'unavailable', this._unavailableAnnouncement(iso));
    return true;
  }

  /** Empty text or segments: the value is cleared (an empty optional field is valid). */
  private _clear() {
    this._setInputInvalid(false);
    if (!this._commitValue(null)) return;
    this._selectedDate = undefined;
    this._time = undefined;
    this._rangeStart = undefined;
    this._rangeEnd = undefined;
    this._panelFocusDate = todayISO();
    this._syncInputText();
  }

  private _parseValue() {
    const v = this._normalized(this.value);
    if (!v) {
      this._selectedDate = undefined;
      this._time = undefined;
      this._rangeStart = undefined;
      this._rangeEnd = undefined;
      return;
    }
    if (Array.isArray(v)) {
      [this._rangeStart, this._rangeEnd] = v;
      this._selectedDate = v[0];
      this._time = undefined;
      return;
    }
    if (this.showTime) {
      const { date, time } = parseISODatetime(v);
      this._selectedDate = date || undefined;
      this._time = time || undefined;
    } else {
      this._selectedDate = v;
      this._time = undefined;
    }
  }

  private _format(v: string | DateRange): string {
    const locale = this._locale;
    if (Array.isArray(v)) {
      const fmt = (d: string | undefined) =>
        d ? formatDisplayDate(d, locale, this.displayFormat) : '';
      return fillTemplate(this.rangeDisplayFormat ?? '{start} – {end}', {
        start: fmt(v[0]),
        end: fmt(v[1]),
      }).trim();
    }
    return this.showTime && !this.range
      ? formatDisplayDatetime(v, locale, this._cycle, this.showSeconds, this.displayFormat)
      : formatDisplayDate(v, locale, this.displayFormat);
  }

  private _rangeMemo?: DateRange | null;

  /**
   * The committed range for the calendar, the same array while it holds the same days: a new
   * one each render would be a write the calendar takes as a new value, dropping a pending
   * first day.
   */
  private _calendarRange(): DateRange | null {
    const next = this.range ? normalizeRangeValue(this.value) : null;
    if (valueKey(next) !== valueKey(this._rangeMemo)) this._rangeMemo = next;
    return this._rangeMemo ?? null;
  }

  /** Resync the trigger input's text from the committed `value` — skipped while editing. */
  private _syncInputText() {
    const v = this._normalized(this.value);
    this._inputText = v ? this._format(v) : '';
    this._syncSegments();
  }

  /**
   * A user edit: writes `next` and fires the cancelable Change. Returns whether it stood — a
   * prevented Change puts the previous value back (and the display with it). `announce` says
   * the new value (not for a segment or a time column, which say their own).
   */
  private _commitValue(next: string | DateRange | null, announce = true): boolean {
    const previous = this._normalized(this.value);
    if (valueKey(next) === valueKey(previous)) return true;
    const stood = commitChange(
      this.emptyTortillaDatePickerChange,
      next,
      previous,
      (v) => {
        this.value = v;
      },
      () => this.fc.sync(),
    );
    if (!stood) {
      this._parseValue();
      this._syncInputText();
      return false;
    }
    if (announce && next) {
      this._say(
        fillTemplate(this.selectedAnnouncement ?? 'Selected: {value}', {
          value: this._format(next),
        }),
      );
    }
    return true;
  }

  /** `showTime`: commit once both halves are known; a lone half is held pending. */
  private _assembleAndEmit(announce = true): boolean {
    if (!this._selectedDate || !this._time) return true;
    this._setInputInvalid(false);
    return this._commitValue(assembleISODatetime(this._selectedDate, this._time), announce);
  }

  /** Set both halves from a fully-resolved ISO datetime and commit it. */
  private _commitParsedDatetime(parsed: string) {
    this._setInputInvalid(false);
    if (this._commitValue(parsed)) {
      const { date, time } = parseISODatetime(parsed);
      this._selectedDate = date || undefined;
      this._time = time || undefined;
      this._panelFocusDate = this._selectedDate ?? todayISO();
    }
    this._syncInputText();
  }

  /** Parse and commit whatever is currently typed, or revert if it doesn't parse. */
  private _commitInput() {
    if (this.isDisabled || this.readonly) {
      this._syncInputText();
      return;
    }
    const text = this._inputText.trim();
    // Only what the user changed is parsed: the text this component wrote itself is the value
    // already, in a format the parser need not read back (and an untouched empty field is fine).
    const current = this._normalized(this.value);
    if (text === (current ? this._format(current).trim() : '')) {
      this._setInputInvalid(false);
      return;
    }
    if (text === '') {
      this._clear();
      return;
    }
    if (this.range) {
      this._commitRangeInput(text);
      return;
    }
    if (this.showTime) {
      this._commitDatetimeInput(text);
      return;
    }
    const parsed = parseTypedDate(text, {
      displayFormat: this.displayFormat,
      locale: this._locale,
    });
    if (parsed === null) {
      this._refuse(text, 'unparseable', this._invalidAnnouncement(text));
      this._syncInputText();
      return;
    }
    if (this._refuseUnavailable(parsed, text)) {
      this._syncInputText();
      return;
    }
    this._setInputInvalid(false);
    this._commitValue(parsed);
    this._syncInputText();
  }

  /**
   * Range mode: two dates around a separator, in either order. Both must parse, or the text
   * reverts like a single unparseable date.
   */
  private _commitRangeInput(text: string) {
    const opts = { displayFormat: this.displayFormat, locale: this._locale };
    const halves = splitTypedRange(text);
    const parsed = halves?.map((h) => parseTypedDate(h, opts)) ?? [];
    if (halves && parsed.length === 2 && parsed.every((d) => d !== null)) {
      const [a, b] = parsed as [string, string];
      // Both ends must be days the calendar allows; the span may run across ruled-out days,
      // as a span picked in the calendar may.
      if (this._refuseUnavailable(a, text) || this._refuseUnavailable(b, text)) {
        this._syncInputText();
        return;
      }
      this._setInputInvalid(false);
      this._commitValue(a <= b ? [a, b] : [b, a]);
      this._parseValue();
      this._panelFocusDate = this._rangeStart ?? todayISO();
      this._syncInputText();
      return;
    }
    this._refuse(text, 'unparseable', this._invalidAnnouncement(text));
    this._syncInputText();
  }

  /**
   * Tries a full datetime first, then falls back to a date-only or time-only reading
   * combined with whichever half is already picked — the same "partial pick, panel stays
   * open" model a calendar pick follows.
   */
  private _commitDatetimeInput(text: string) {
    const opts = {
      displayFormat: this.displayFormat,
      hourCycle: this._cycle,
      locale: this._locale,
    };

    const fullParsed = parseTypedDatetime(text, opts);
    if (fullParsed !== null) {
      if (this._refuseUnavailable(parseISODatetime(fullParsed).date, text)) {
        this._syncInputText();
        return;
      }
      this._commitParsedDatetime(fullParsed);
      return;
    }

    const dateOnly = parseTypedDate(text, opts);
    if (dateOnly !== null) {
      if (this._refuseUnavailable(dateOnly, text)) {
        this._syncInputText();
        return;
      }
      if (this._time) {
        this._commitParsedDatetime(assembleISODatetime(dateOnly, this._time));
      } else {
        this._setInputInvalid(false);
        this._selectedDate = dateOnly;
        this._panelFocusDate = dateOnly;
        this._syncInputText();
      }
      return;
    }

    const timeOnly = parseTypedTime(text, opts);
    if (timeOnly !== null) {
      if (this._selectedDate) {
        this._commitParsedDatetime(assembleISODatetime(this._selectedDate, timeOnly));
      } else {
        this._setInputInvalid(false);
        this._time = timeOnly;
        this._syncInputText();
      }
      return;
    }

    this._refuse(text, 'unparseable', this._invalidAnnouncement(text));
    this._syncInputText();
  }

  // ─── Listeners ───────────────────────────────────────────────────────────────

  /** The composed calendar's own event — not one from a calendar a consumer put in the panel. */
  private _fromOwnCalendar(e: Event): boolean {
    const target = e.target as Element | null;
    return (
      !!target &&
      target.tagName === 'EMPTY-TORTILLA-CALENDAR' &&
      target.hasAttribute('data-composed') &&
      target.parentElement?.closest('empty-tortilla-date-picker') === this.host
    );
  }

  /**
   * The composed calendar committed a pick: the date (with `showTime`, the date half), or a
   * range's two ends. Stopped here — this component fires its own Change — and prevented when
   * that one is, so the calendar puts its old value back too.
   */
  @Listen('emptyTortillaCalendarChange')
  handleCalendarChange(event: CustomEvent<string | DateRange | null>) {
    if (!this._fromOwnCalendar(event)) return;
    event.stopPropagation();
    if (this.isDisabled || this.readonly) {
      event.preventDefault();
      return;
    }
    const picked = event.detail;
    this._setInputInvalid(false);
    if (this.range) {
      if (!Array.isArray(picked)) return;
      this._editing = false;
      if (!this._commitValue(picked)) event.preventDefault();
      return;
    }
    if (typeof picked !== 'string') return;
    if (this.showTime) {
      // The panel stays open so a time can follow; a lone date is held pending.
      const previous = this._selectedDate;
      this._selectedDate = picked;
      this._panelFocusDate = picked;
      if (this._time) {
        if (!this._assembleAndEmit()) {
          this._selectedDate = previous;
          event.preventDefault();
        }
      } else {
        this._say(
          fillTemplate(this.selectedAnnouncement ?? 'Selected: {value}', {
            value: formatDisplayDate(picked, this._locale, this.displayFormat),
          }),
        );
      }
      this._syncSegments();
      return;
    }
    this._editing = false;
    if (!this._commitValue(picked)) event.preventDefault();
  }

  /**
   * A day was activated in the composed calendar (after its Change, if any). A single pick
   * closes the panel — a day already picked too. In range mode the first day is held pending
   * (the panel stays open) and the second closes the panel.
   */
  @Listen('emptyTortillaCalendarSelect')
  handleDaySelect(event: CustomEvent<string>) {
    if (!this._fromOwnCalendar(event)) return;
    event.stopPropagation();
    if (this.isDisabled || this.readonly) return;
    const day = event.detail;
    if (this.range) {
      if (this._calendarPending === undefined) {
        this._calendarPending = day;
        this._setInputInvalid(false);
        this._rangeStart = day;
        this._rangeEnd = undefined;
        this._panelFocusDate = day;
        this._syncSegments();
        // The start is set and the end awaited: said, or the pick is silent.
        const template = this.rangeStartAnnouncement ?? '';
        if (template) {
          this._say(
            fillTemplate(template, {
              value: formatDisplayDate(day, this._locale, this.displayFormat),
            }),
          );
        }
        return;
      }
      this._calendarPending = undefined;
      this._parseValue();
      this._syncInputText();
      this._showTextNow();
      this._setOpen(false);
      return;
    }
    if (this.showTime) return;
    this._syncInputText();
    this._showTextNow();
    // The popover re-renders closed and returns focus to the input.
    this._setOpen(false);
  }

  /**
   * The inline time-picker reports a plain time string; stop its event so a consumer
   * listening on this component only ever sees the assembled datetime. Not announced: the
   * column already says the option. Prevented when this component's Change is.
   */
  private _handleTimeChange = (e: CustomEvent<string | null>) => {
    e.stopPropagation();
    if (this.isDisabled || this.readonly) {
      e.preventDefault();
      return;
    }
    const previous = this._time;
    this._time = e.detail ?? undefined;
    if (!this._assembleAndEmit(false)) {
      this._time = previous;
      e.preventDefault();
    }
    this._syncSegments();
  };

  /** Escape while open discards the typed text and closes (utils/typeable-trigger). */
  @Listen('keydown')
  handleKeyDown(event: KeyboardEvent) {
    this._trigger.handleEscape(event);
  }

  // ─── Open state ──────────────────────────────────────────────────────────────

  /**
   * The one place this component changes `open` itself (a click, Enter, a day picked, or the
   * composed popover's own outside click or Escape, through the relay). The `open` watcher fires
   * `emptyTortillaDatePickerOpen` / `…Close`, for these and for a write from script alike.
   */
  private _setOpen(next: boolean) {
    if (this.open === next) return;
    this.open = next;
  }

  /** Set once loaded: an `open` at load (`defaultOpen`, the attribute) fires nothing. */
  private _openEvents = false;

  /** Every open-state change after load fires Open or Close, once. */
  private _emitOpenState(isOpen: boolean) {
    if (!this._openEvents) return;
    if (isOpen) this.emptyTortillaDatePickerOpen.emit();
    else this.emptyTortillaDatePickerClose.emit();
  }

  // ─── Helpers ─────────────────────────────────────────────────────────────────

  /** The panel's name when `panelLabel` is not set — the prop is the translation hook. */
  private _defaultPanelLabel(range: boolean, showTime: boolean): string {
    if (range) return 'Pick a date range';
    if (showTime) return 'Pick date & time';
    return 'Pick a date';
  }

  private _getState(): string {
    return controlState(
      {
        disabled: this.isDisabled,
        readonly: this.readonly,
        invalid: this.invalid || this._inputInvalid,
      },
      this.open ? 'open' : 'closed',
    );
  }

  /**
   * The panel's content is drawn while it is open, and while it closes with focus still inside
   * it: removed at the close, it took the focused element with it two frames before the popover
   * returned focus, and a screen reader announced the page in between
   * (`utils/closing-content.ts`).
   */
  private _content = createClosingContent({
    panel: () => this.host.querySelector('empty-tortilla-popover [data-part="panel"]'),
    update: () => forceUpdate(this.host),
  });

  /**
   * The typeable-trigger gestures (focus/click/type/blur/Enter, the popover relay, the DOM
   * sync) are `utils/typeable-trigger.ts`'s; this component supplies the state they drive and
   * `_commitInput`, which is the only part that knows what the text means.
   */
  private _trigger = createTypeableTrigger({
    isDisabled: () => this.isDisabled,
    isReadonly: () => !!this.readonly,
    isOpen: () => !!this.open,
    setOpen: (next) => this._setOpen(next),
    commit: () => this._commitInput(),
    revert: () => this._syncInputText(),
    setText: (text) => (this._inputText = text),
    setEditing: (editing) => (this._editing = editing),
    setInputInvalid: (invalid) => this._setInputInvalid(invalid),
    suppressPanelFocusSteal: () => (this._suppressPanelFocusSteal = true),
    // ArrowDown with the panel already open: into the grid, as opening by key does (pressed
    // straight after a click opened it, the grid may not have rendered yet).
    focusPanel: () => this._focusGrid(),
  });

  // ─── Render ───────────────────────────────────────────────────────────────────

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

  // A panel left open when the control is disabled would still take a selection —
  // close it, and tell anyone tracking `open` that it closed.
  @Watch('disabled')
  @Watch('formDisabled')
  onDisabledChange() {
    if (this.isDisabled) this._setOpen(false);
    if (this.isDisabled) this._setInputInvalid(false);
  }

  /** A copy of the host's `previous-icon` / `next-icon` slot content for the calendar's slot. */
  private copyIcon(name: 'previous-icon' | 'next-icon') {
    const source = Array.from(this.host.children).find((c) => c.getAttribute('slot') === name);
    if (!source) return null;
    return (
      <span
        slot={name}
        style={{ display: 'contents' }}
        ref={(el) => {
          if (!el) return;
          const copy = source.cloneNode(true) as HTMLElement;
          copy.removeAttribute('slot');
          copy.removeAttribute('hidden');
          el.replaceChildren(copy);
        }}
      />
    );
  }

  render() {
    const id = this._generatedId;
    const triggerId = `${id}-trigger`;
    const popoverId = `${id}-popover`;
    const panelId = `${popoverId}-panel`;
    const state = this._getState();
    const range = !!this.range;
    const showTime = !!this.showTime && !range;
    const panel = this.panelLabel ?? this._defaultPanelLabel(range, showTime);
    const dialogName = this.label
      ? fillTemplate(this.panelNameFormat ?? '{panel} — {label}', { panel, label: this.label })
      : panel;
    const segmented = this.inputMode === 'segmented';
    const locale = this._locale;
    // Segmented: the group is named by reference (utils/typeable-trigger-shell).
    const ownLabelId = segmentedLabelId(this.host, id, segmented, this.label);
    // No visible label: `ariaLabelledby`, else an outside `<label for="host-id">`.
    const outsideLabels =
      this.label || this.ariaLabel || hasSlotContent(this.host, 'label')
        ? undefined
        : this.fc.labelIds();
    const labelledBy = joinIds(this.ariaLabelledby) ?? outsideLabels;
    const labelId = ownLabelId ?? labelledBy;
    // A refused entry shows its reason in the error part, unless the consumer's own error
    // (`invalid`, or a slotted error) is there.
    const inputError =
      !this.invalid && this._inputInvalid && !hasSlotContent(this.host, 'error')
        ? this._inputError
        : '';
    const showError = !!this.invalid || !!inputError;

    const describedBy = describedByIds(triggerId, {
      helper: hasHelper(this.host, this.helperText),
      error: showError,
    });
    const committed = this._calendarRange();
    // The panel's content exists only while it is open, and while it closes with focus still
    // inside (`_content`): a closed picker carries no grid of day buttons (or time columns).
    // Each opening builds a fresh calendar anyway (`key`).
    const panelOpen = this._content.shown(!!this.open);

    const calendar = panelOpen && (
      <empty-tortilla-calendar
        data-composed="date-picker"
        live={this.live}
        key={`calendar-${this._openCount}`}
        focusedDate={this._panelFocusDate}
        value={range ? committed : (this._selectedDate ?? null)}
        range={range}
        // This picker announces the picks itself, in its one live region.
        selectedAnnouncement=""
        rangeStartAnnouncement=""
        selectedDayLabel={this.selectedDayLabel ?? '{date}, selected'}
        disabled={this.isDisabled}
        readonly={this.readonly}
        minDate={this.minDate}
        maxDate={this.maxDate}
        disabledDates={toList(this.disabledDates)}
        isDateUnavailable={this.isDateUnavailable}
        numberOfMonths={this.numberOfMonths ?? 1}
        firstDayOfWeek={this._firstDay}
        locale={locale}
        weekdayFormat={this.weekdayFormat}
        outerClass={this.calendarOuterClass}
        headerClass={this.calendarHeaderClass}
        gridClass={this.calendarGridClass}
        dayCellClass={this.calendarDayCellClass}
        dayButtonClass={this.calendarDayButtonClass}
        previousButtonClass={this.calendarNavButtonClass}
        nextButtonClass={this.calendarNavButtonClass}
        monthYearClass={this.calendarMonthYearClass}
        monthsClass={this.calendarMonthsClass}
        monthCaptionClass={this.calendarMonthCaptionClass}
        weekdayClass={this.calendarWeekdayClass}
        viewSelector={this.viewSelector ?? false}
        chooseMonthLabel={this.chooseMonthLabel ?? '{label}, choose month and year'}
        chooseYearLabel={this.chooseYearLabel ?? '{label}, choose year'}
        backToDaysLabel={this.backToDaysLabel ?? '{label}, back to days'}
        previousYearLabel={this.previousYearLabel ?? 'Previous year'}
        nextYearLabel={this.nextYearLabel ?? 'Next year'}
        previousYearsLabel={this.previousYearsLabel ?? 'Previous years'}
        nextYearsLabel={this.nextYearsLabel ?? 'Next years'}
        previousMonthLabel={this.previousMonthLabel ?? 'Previous month'}
        nextMonthLabel={this.nextMonthLabel ?? 'Next month'}
        viewGridClass={this.calendarViewGridClass}
        viewButtonClass={this.calendarViewButtonClass}
      >
        {/* The calendar's month-arrow icons, so a styled picker can use the same icons as a
            styled calendar. Copied, not forwarded: the calendar only exists while the panel is
            open, and a slot forwarded into it would leave the node hidden. */}
        {this.copyIcon('previous-icon')}
        {this.copyIcon('next-icon')}
      </empty-tortilla-calendar>
    );

    return (
      <div
        data-empty-tortilla-component-name="date-picker"
        data-state={state}
        class={this.outerClass}
      >
        <empty-tortilla-field
          errorLive={this.errorLive}
          for={triggerId}
          label={this.label}
          hideLabel={segmented}
          required={this.required}
          invalid={showError}
          state={state}
          helperText={this.helperText}
          errorText={this.invalid ? this.errorText : inputError}
          labelClass={this.labelClass}
          helperClass={this.helperClass}
          errorClass={this.errorClass}
        >
          <TypeableTriggerLabel
            host={this.host}
            segmented={segmented}
            labelId={ownLabelId}
            label={this.label}
            required={this.required}
            state={state}
            labelClass={this.labelClass}
          />

          <empty-tortilla-popover
            openOn="manual"
            popoverId={popoverId}
            open={this.open}
            placement={this.placement ?? 'bottom-start'}
            strategy={this.strategy ?? 'absolute'}
            zIndex={this.zIndex}
            label={dialogName}
            panelClass={this.panelClass}
            disableAnimations={this.disableAnimations}
            onEmptyTortillaPopoverOpen={this._trigger.relayPopoverOpen}
            onEmptyTortillaPopoverClose={this._trigger.relayPopoverClose}
          >
            <TypeableTriggerShell
              trigger={this._trigger}
              segmented={segmented}
              state={state}
              open={!!this.open}
              panelId={panelId}
              disabled={this.isDisabled}
              readonly={this.readonly}
              required={this.required}
              invalid={this.invalid || this._inputInvalid}
              triggerId={triggerId}
              text={this._inputText}
              placeholder={this.placeholder}
              describedBy={describedBy}
              ariaLabel={this.label ? undefined : this.ariaLabel}
              ariaLabelledby={labelledBy}
              inputRef={(el) => (this._triggerEl = el)}
              dialogName={dialogName}
              hasIcon={hasSlotContent(this.host, 'icon')}
              inputWrapperClass={this.inputWrapperClass}
              triggerClass={this.triggerClass}
              iconClass={this.iconClass}
              openButtonClass={this.openButtonClass}
            >
              {segmented && this._renderSegments(id, state, describedBy, labelId)}
            </TypeableTriggerShell>

            {panelOpen && showTime
              ? [
                  <div data-part="calendar-section" class={this.calendarSectionClass}>
                    {calendar}
                  </div>,
                  <div data-part="time-section" class={this.timeSectionClass}>
                    {/* The time half is empty-tortilla-time-picker in `inline` mode — the same
                    relationship the date half has with empty-tortilla-calendar. Its columns,
                    keyboard handling and read-only/disabled behavior all live there. */}
                    <empty-tortilla-time-picker
                      data-composed="date-picker"
                      live={this.live}
                      /* live-not-forwarded: errorLive: the inline time half is never given an error; this field shows it, see `errorLive` */
                      inline={true}
                      ariaLabel={this.timeLabel ?? 'Time'}
                      value={this._time ?? null}
                      hourCycle={this._cycle}
                      showSeconds={this.showSeconds}
                      minuteStep={this.minuteStep}
                      secondStep={this.secondStep}
                      locale={locale}
                      disabled={this.isDisabled}
                      readonly={this.readonly}
                      columnsClass={this.columnsClass}
                      columnClass={this.columnClass}
                      columnLabelClass={this.columnLabelClass}
                      columnListClass={this.columnListClass}
                      optionClass={this.optionClass}
                      onEmptyTortillaTimePickerChange={this._handleTimeChange}
                    ></empty-tortilla-time-picker>
                  </div>,
                ]
              : calendar}
            {hasSlotContent(this.host, 'footer') && (
              <div data-part="footer" class={this.footerClass}>
                <slot name="footer" />
              </div>
            )}
          </empty-tortilla-popover>
          <slot name="helper" slot="helper" />
          <slot name="error" slot="error" />
        </empty-tortilla-field>

        {/* Visually hidden announcer: every message, whole (see "Announcements") */}
        <div data-part="announcer" style={SR_ONLY_STYLE} ref={this.announcer.attach} />
      </div>
    );
  }
}
