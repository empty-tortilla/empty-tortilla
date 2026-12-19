import {
  AttrDeserialize,
  Component,
  Element,
  Event,
  EventEmitter,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import { renderProp } from '../../../utils/render-prop';
import {
  adoptHostAria,
  booleanAttribute,
  commitChange,
  controlState,
  formControl,
  joinIds,
  watchHostWrites,
} from '../../../utils/form-control';
import { resolveLocale, weekInfo } from '../../../utils/locale';
import { toList } from '../../../utils/prop-value';
import { logicalArrowKey } from '../../../utils/direction';
import { hasModifier } from '../../../utils/keys';
import { formatNumber } from '../../../utils/number-format';
import { fillTemplate } from '../../../utils/format';
import { SrStatus, nextAnnouncement } from '../../../utils/sr-status';
import { liveAttrs, type LiveMode } from '../../../utils/live';
import {
  addDays,
  addMonths,
  buildCalendarGrid,
  formatDateRange,
  formatDayAriaLabel,
  formatDisplayDate,
  formatMonthName,
  formatMonthYear,
  getWeekdayLabels,
  isDateDisabled,
  isInMonth,
  localDate,
  normalizeDateValue,
  normalizeRangeValue,
  parseISODate,
  toISODate,
  todayISO,
  type DateLimits,
} from './calendar-utils';

/** A calendar's (or date picker's) range value: the two ends, ascending. */
export type DateRange = [string, string];
/** A calendar's or date picker's value: one ISO date, a `[start, end]` range, or `null`. One
 * named type, so the framework wrappers can import it (they can't express an inline union
 * with a named type). */
export type DateValue = string | DateRange | null;
import { uniqueId } from '../../../utils/id';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';

/**
 * `empty-tortilla-calendar` — headless calendar grid: one or more month grids with full
 * keyboard navigation, for picking a date or a span of dates.
 *
 * It is the grid inside `empty-tortilla-date-picker` and `empty-tortilla-date-time-picker`,
 * and a value control of its own when placed on a page.
 *
 * ## Value and events
 * `value` is the picked ISO date "YYYY-MM-DD" (with `range`, `[start, end]`), or `null`. A pick
 * writes it and fires `emptyTortillaCalendarChange` with it; the event is cancelable
 * (`preventDefault()` puts the previous value back). Writing `value` from script fires
 * nothing. `defaultValue` is the start value when `value` is unset, and what a form reset
 * returns to. `emptyTortillaCalendarSelect` fires with every activated day, after the Change.
 * Each pick is announced (`selectedAnnouncement`, `rangeStartAnnouncement`), and a selected
 * day's button says so in its name (`selectedDayLabel`).
 *
 * ## Forms
 * Form-associated: with a `name` (as an attribute or a property) the host submits the date
 * (`""` when empty), or a range's two ends as two entries. `required` makes an empty calendar
 * invalid. The host's `form="id"`, reset and state restore work as on a native control. Inside
 * a picker the picker does all of this instead.
 *
 * ## `disabled`
 * Turns the whole grid off: the month-navigation buttons and every day button are
 * disabled, arrow-key navigation stops, and no selection is emitted. Individual
 * dates ruled out by `minDate`/`maxDate`/`disabledDates` keep the existing
 * `aria-disabled` treatment instead, so they stay reachable in the grid.
 *
 * It also follows an ancestor `<fieldset disabled>` (see `empty-tortilla-fieldset`), and that
 * group-level disable is deliberately kept out of the `disabled` prop so
 * re-enabling the group releases the calendar again.
 *
 * ## Range mode
 * With `range`, two activations pick a span: the first sets the start, the second the end
 * (clicking a day before the start makes that day the start and the old start the end, so
 * the pair is always ascending; the same day twice is a one-day range), and the next
 * activation starts over. Between the two, the day under the pointer or the keyboard focus
 * previews the span. The value is `[start, end]`, written (and `emptyTortillaCalendarChange`
 * fired) when the second day is picked; in HTML, `value="2026-03-01/2026-03-05"`.
 * Day states: the two ends are `selected`, the days strictly between are `in-range`, and
 * `data-range="start|end|middle"` says which; a preview (not yet committed) also carries
 * `data-preview="true"`. `aria-selected` is true on the committed span only.
 *
 * ## Several months
 * `numberOfMonths` shows that many month grids side by side (a `months` part wraps them, each
 * grid captioned by its own `month-caption`), so a range can be drawn across a month boundary.
 * The arrow keys walk across the grids as one run of days; leaving the shown span pages the
 * view just enough to bring the focused day back in. The previous/next buttons page by the number
 * of months shown. Each grid shows its own month's days only — a day that belongs to a
 * neighbouring grid is an empty cell, so no date appears twice.
 *
 * ## Unavailable dates
 * `isDateUnavailable` is a predicate over the ISO date — weekends, holidays, booked days —
 * checked alongside `minDate`, `maxDate` and `disabledDates`. Such days get the same
 * `aria-disabled` treatment: reachable in the grid, never picked. A range may still run
 * across them.
 *
 * ## Keyboard
 * Arrows by day and week, Home/End to the week's ends, PageUp/PageDown by month and
 * Shift+PageUp/PageDown by year (APG date picker dialog), Enter/Space to pick.
 *
 * The month grids sit in a `role="application"` wrapper (the `months` part), named by the
 * months on show. A reader with a browse mode of its own (NVDA, JAWS) keeps the arrow and Page
 * keys for its cursor unless focus is on a role it hands them to, and a day is a button inside
 * a grid cell, which is not one: NVDA read letters where the arrows should have moved a day,
 * and selected text on Shift+PageDown. `application` is the role that says "these keys are the
 * widget's" to every reader, and it changes nothing for a touch reader, which still finds each
 * day as a button.
 *
 * ## Styling
 * - **CSS**: target `[data-part="..."]` selectors
 * - Root state: `[data-empty-tortilla-component-name="calendar"][data-state="disabled|default"]`
 * - Day state: `[data-part="day-button"][data-state="selected|in-range|focused|disabled|default"]`
 * - Extra flags: `[data-today="true"]`, `[data-outside-month="true"]`, `[data-range="start|end|middle"]`, `[data-preview="true"]`
 *
 * The outer element (outer wrapper `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="calendar"]` or the `empty-tortilla-calendar` tag.
 * @part header - Header row containing the previous/next buttons and the month-year label
 * @part previous-button - Previous-month `<button>` (its icon is the `previous-icon` slot)
 * @part next-button - Next-month `<button>` (its icon is the `next-icon` slot)
 * @part month-year - `<span>` displaying the current month and year — a `<button>` with `viewSelector`, which switches the grid to the month view, then the year view (`data-view="days|months|years"`)
 * @part view-grid - `viewSelector`: the twelve-month or twelve-year grid shown in place of the days (`data-view="months|years"`; three columns of months, four of years, for the arrow keys)
 * @part view-button - Each month or year `<button>` in that grid (`data-view`, `data-value`, `data-state="selected|disabled|default"` — selected is the picked date's month or year; `data-current="true"` marks the month or year on view)
 * @part months - Wrapper around the month grids (`data-count` = `numberOfMonths`), a `role="application"` named by the months on show
 * @part month-panel - One month's wrapper (`data-month="YYYY-MM"`), holding its caption and grid
 * @part month-caption - A month grid's visible caption when `numberOfMonths` > 1
 * @part grid - `<table role="grid">` element (one per month)
 * @part weekdays-row - `<tr>` containing weekday column headers
 * @part weekday - `<th>` for each weekday abbreviation
 * @part week-row - `<tr>` for each week
 * @part day-cell - `<td>` wrapper for a day
 * @part day-button - `<button>` for each day
 * @part day-content - Wrapper around `renderDay`'s content, when the prop is set
 * @part day-description - A hidden description of a day's button (`dayDescription`), one per text
 */
@Component({
  tag: 'empty-tortilla-calendar',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaCalendar {
  @Element() host!: HTMLElement;

  private _generatedId?: string;
  /** The value the calendar loaded with: the reset target when there is no `defaultValue`. */
  private _loaded?: string | DateRange | null;

  /**
   * Rendered by a composing component (`data-composed`: a date picker, the scheduler), which
   * owns the value in forms: this calendar then submits, validates and resets nothing.
   */
  private get _composed(): boolean {
    return this.host.hasAttribute('data-composed');
  }

  private fc = formControl({
    name: () => (this._composed ? undefined : this.name),
    // A date submits "" when empty, as a native date input; a range its two ends, or nothing.
    value: () => {
      if (this._composed) return null;
      if (this.range) return this._rangeValue() ?? [];
      return this._singleValue() ?? '';
    },
    anchor: () =>
      this.host.querySelector<HTMLElement>('[data-part="day-button"][tabindex="0"]') ??
      this.host.querySelector<HTMLElement>('[data-part="day-button"]'),
    validity: () =>
      !this._composed && this.required && !(this.range ? this._rangeValue() : this._singleValue())
        ? { flags: { valueMissing: true }, message: this.requiredMessage }
        : null,
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: (entries) => {
      this.value = this.range ? normalizeRangeValue(entries) : normalizeDateValue(entries[0]);
    },
  });

  // ─── Props ──────────────────────────────────────────────────────────────────

  /**
   * ISO date "YYYY-MM-DD" — the date that has keyboard focus and determines
   * which month is displayed. Watched: updating this prop resets the calendar view.
   */
  @Prop() focusedDate?: string;

  /**
   * The picked date, ISO "YYYY-MM-DD", or `null`. With `range`, the two ends `[start, end]`
   * (in HTML an ISO interval, `"2026-03-01/2026-03-05"`). See the class doc.
   */
  @Prop({ mutable: true }) value?: string | string[] | null;

  /** The start value when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string | string[];

  /** Form field name: the date is submitted under it. Works as an attribute or a property. */
  @Prop() name?: string;

  /** An empty calendar is invalid, and the form will not submit. */
  @Prop({ reflect: true }) required?: boolean;

  /** The message of an empty required calendar; the browser's own when unset. */
  @Prop() requiredMessage?: string;

  /**
   * The calendar's name (the group around its grids). Without it the grids are named by their
   * month only. A host `aria-label` moves here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Ids of the elements that name the calendar. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /**
   * Id(s) of the element(s) that describe the calendar (the group around its grids), rendered on
   * it. A host `aria-describedby` lands here, as does the helper and error an
   * `empty-tortilla-field` around it forwards.
   */
  @Prop() ariaDescribedby?: string;

  /** Two activations pick a span. See the class doc. */
  @Prop({ reflect: true }) range?: boolean;

  /** ISO date "YYYY-MM-DD" — dates strictly before this are disabled. */
  @Prop() minDate?: string;

  /** ISO date "YYYY-MM-DD" — dates strictly after this are disabled. */
  @Prop() maxDate?: string;

  /**
   * ISO dates that are individually disabled: an array, or in HTML a comma list or a JSON
   * array (`disabled-dates="2026-12-25, 2026-12-26"`).
   */
  @Prop() disabledDates?: string[] | string;

  /**
   * Predicate over an ISO date: `true` rules the day out (weekends, holidays, booked days).
   * Checked alongside `minDate`, `maxDate` and `disabledDates`. See the class doc.
   */
  @Prop() isDateUnavailable?: (date: string) => boolean;

  /** How many month grids show side by side. See the class doc. */
  @Prop() numberOfMonths: number = 1;

  /** Disables the whole grid: navigation, day buttons and selection. */
  @Prop({ reflect: true }) disabled?: boolean;
  /**
   * Locks the value without switching the control off: it stays focusable, tabbable
   * and selectable, and is announced read-only rather than disabled. Inherited from
   * an ancestor `empty-tortilla-fieldset` with `readonly` set.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /** The first day of the week, 0 = Sunday, 1 = Monday, … Unset, the locale's own. */
  @Prop() firstDayOfWeek?: number;

  /**
   * Shows the month navigation (previous / month-year / next). Off when a parent supplies its
   * own — `empty-tortilla-scheduler` does, driving the month through `focusedDate`.
   */
  @Prop() navigation: boolean = true;

  /** `navigation="false"` turns it off, as on any other component (`booleanAttribute`). */
  @AttrDeserialize('navigation')
  readBooleanAttribute(value: string | null): boolean {
    return booleanAttribute(value);
  }

  /** BCP 47 locale used for Intl formatting. Unset, the page's language (the closest `lang`). */
  @Prop() locale?: string;

  /** Weekday header format. */
  @Prop() weekdayFormat: 'narrow' | 'short' = 'narrow';

  /** Month label format. */
  @Prop() monthFormat: 'long' | 'short' = 'long';

  // --- Class props ---
  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;
  /** CSS class(es) on the `header` part. */
  @Prop() headerClass?: string;
  /** CSS class(es) on the `previous-button` part. */
  @Prop() previousButtonClass?: string;
  /** CSS class(es) on the `next-button` part. */
  @Prop() nextButtonClass?: string;
  /** CSS class(es) on the `month-year` part. */
  @Prop() monthYearClass?: string;
  /** CSS class(es) on each `grid`. */
  @Prop() gridClass?: string;
  /** CSS class(es) on each `weekdays-row`. */
  @Prop() weekdaysRowClass?: string;
  /** CSS class(es) on each `weekday` header. */
  @Prop() weekdayClass?: string;
  /** CSS class(es) on each `week-row`. */
  @Prop() weekRowClass?: string;
  /** CSS class(es) on each `day-cell`. */
  @Prop() dayCellClass?: string;
  /** CSS class(es) on the wrapper around the month grids. */
  @Prop() monthsClass?: string;
  /** CSS class(es) on each month's wrapper (the `month-panel` part). */
  @Prop() monthPanelClass?: string;
  /** CSS class(es) on each month grid's caption (`numberOfMonths` > 1). */
  @Prop() monthCaptionClass?: string;

  /**
   * Content for a day, rendered inside its cell under the day button — events, a dot, a
   * count. Gets the ISO date; returns a string, a VNode or a DOM node. With `readonly` this
   * turns the calendar into a month view: the days stop being a picker and the cells carry
   * the information. The second argument is the cell's position in the grid (0 to 41, row by
   * row): a cell is the same element from month to month, so content that must outlive a
   * change of month (a focused control) can be returned for the same position again.
   */
  @Prop() renderDay?: (date: string, index: number) => unknown;

  /**
   * A description for a day's button: what a screen reader says after the day's name, such as
   * how many events it holds. Gets the ISO date; returns a text, several texts (read in order,
   * each its own description), or nothing. Each is rendered `hidden` in the day's cell
   * (`[data-part="day-description"]`), read with the button on focus and never met on its own
   * while browsing. `empty-tortilla-scheduler` describes its month view's days with it.
   */
  @Prop() dayDescription?: (date: string) => string | string[] | null | undefined;

  /** CSS class(es) on the wrapper around `renderDay`'s content. */
  @Prop() dayContentClass?: string;
  /** CSS class(es) on each `day-button`. */
  @Prop() dayButtonClass?: string;

  /**
   * Announced after a pick: `{value}` is the date picked (a range's span) as shown. An empty
   * string announces nothing (a composing picker announces its own value).
   */
  @Prop() selectedAnnouncement: string = 'Selected: {value}';

  /**
   * Announced after the first day of a range is picked; `{value}` is that day. An empty string
   * announces nothing.
   */
  @Prop() rangeStartAnnouncement: string = '{value} selected as the start, choose the end date';

  /**
   * The name of a selected day's button (the picked date, or a range's ends): `{date}` is the
   * day's full date. The other days are named by the date alone.
   */
  @Prop() selectedDayLabel: string = '{date}, selected';

  /** Accessible name for the previous-month button. */
  @Prop() previousMonthLabel: string = 'Previous month';

  /**
   * The month-year label becomes a button: one press shows the twelve months of the year,
   * a second the surrounding twelve years, so a far date is two picks away instead of a run
   * of arrow presses. Picking a year shows its months; picking a month shows its days with
   * focus on the same day of the month. Escape steps back a view. The prev/next buttons page
   * the year (months view) or twelve years (years view).
   */
  @Prop() viewSelector: boolean = false;

  /**
   * `aria-label` of the label button while the days show. `{label}` is the button's visible
   * text (the month and year), so the name contains what is on screen (WCAG 2.5.3). Keep the
   * token in a translation: a string without it is the whole name and drops the visible text.
   */
  @Prop() chooseMonthLabel: string = '{label}, choose month and year';

  /** `aria-label` of the label button while the months show (`{label}`: the year). */
  @Prop() chooseYearLabel: string = '{label}, choose year';

  /** `aria-label` of the label button while the years show (`{label}`: the span of years). */
  @Prop() backToDaysLabel: string = '{label}, back to days';

  /** `aria-label` of the previous button while the months show. */
  @Prop() previousYearLabel: string = 'Previous year';

  /** `aria-label` of the next button while the months show. */
  @Prop() nextYearLabel: string = 'Next year';

  /** `aria-label` of the previous button while the years show. */
  @Prop() previousYearsLabel: string = 'Previous years';

  /** `aria-label` of the next button while the years show. */
  @Prop() nextYearsLabel: string = 'Next years';

  /** CSS class(es) on the month/year grid (`viewSelector`). */
  @Prop() viewGridClass?: string;

  /** CSS class(es) on each month/year button (the `view-button` part). */
  @Prop() viewButtonClass?: string;

  /** Accessible name for the next-month button. */
  @Prop() nextMonthLabel: string = 'Next month';

  /**
   * How urgently a screen reader hears the month, year or decade shown after paging: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /**
   * The user picked a value: the ISO date, `[start, end]` with `range` (on the second day), or
   * `null`. Cancelable: `preventDefault()` restores the previous value.
   */
  @Event({ cancelable: true }) emptyTortillaCalendarChange!: EventEmitter<DateValue>;

  /**
   * A day was activated (clicked, Enter or Space), with its ISO date — every activation,
   * the first day of a range and a day that is already picked included. Fires after the Change.
   */
  @Event() emptyTortillaCalendarSelect!: EventEmitter<string>;

  // ─── State ──────────────────────────────────────────────────────────────────

  @State() private _focusedDate!: string;
  @State() private _viewYear!: number;
  @State() private _viewMonth!: number;
  @State() private _rangeStart?: string;
  @State() private _rangeEnd?: string;
  /** The day under the pointer while a range is pending — previews the span. */
  @State() private _hoverDate?: string;
  /** The last pick, said by the live region. */
  @State() private _announcement = '';

  private _shouldFocusDay = false;

  /** `viewSelector`: which grid shows. */
  @State() private _view: 'days' | 'months' | 'years' = 'days';
  /** First year of the twelve-year page in the years view. */
  @State() private _yearPage: number = 0;
  /** The roving item in the month/year grid. */
  @State() private _viewIndex: number = 0;
  private _shouldFocusView = false;

  // ─── Lifecycle ───────────────────────────────────────────────────────────────

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a controlled binding putting the old value back) re-syncs the span.
    watchHostWrites(this.host, ['value'], () => this._syncRange());
  }

  disconnectedCallback() {
    this.fc.disconnect();
  }

  componentWillLoad() {
    this._generatedId = this._generatedId ?? uniqueId('empty-tortilla-calendar');
    if (this._loaded === undefined) {
      if (this.value === undefined && this.defaultValue !== undefined) {
        this.value = this.defaultValue;
      }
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
    const picked = this.range ? this._rangeValue()?.[0] : this._singleValue();
    const initial = normalizeDateValue(this.focusedDate) ?? picked ?? todayISO();
    this._setFocusedDate(initial);
    // A @State initializer is not applied before the first render under mock-doc.
    this._view = 'days';
    this._viewIndex = 0;
    this._yearPage = this._viewYear - (this._viewYear % 12);
    this._syncRange();
  }

  componentDidRender() {
    // The anchor (the roving day) exists only from the first render.
    this.fc.sync();
  }

  @Watch('value')
  @Watch('range')
  onValueChange() {
    this._normalizeValue();
    this._syncRange();
    this.fc.sync();
  }

  /** `value` in this mode's shape, or `null` (a bad date is no date, as on a native input). */
  private _normalized(v: unknown): string | DateRange | null {
    return this.range ? normalizeRangeValue(v) : normalizeDateValue(v);
  }

  private _normalizeValue() {
    if (this.value === undefined) return;
    const normal = this._normalized(this.value);
    const same =
      normal === this.value ||
      (Array.isArray(normal) &&
        Array.isArray(this.value) &&
        normal[0] === this.value[0] &&
        normal[1] === this.value[1]);
    if (!same) this.value = normal;
  }

  private _singleValue(): string | null {
    return this.range ? null : normalizeDateValue(this.value);
  }

  private _rangeValue(): DateRange | null {
    return this.range ? normalizeRangeValue(this.value) : null;
  }

  /** The drawn span from the committed value (a pending first day is dropped). */
  private _syncRange() {
    const span = this._rangeValue();
    this._rangeStart = span?.[0];
    this._rangeEnd = span?.[1];
  }

  /** Back to `defaultValue` (else the loaded value); fires Change once if that is a change. */
  formResetCallback() {
    if (this._composed) return;
    const next = this._normalized(this.defaultValue ?? this._loaded);
    const changed = String(next ?? '') !== String(this._normalized(this.value) ?? '');
    this.value = next;
    this._syncRange();
    this.fc.sync();
    if (changed) this.emptyTortillaCalendarChange.emit(next);
  }

  formStateRestoreCallback(state: unknown) {
    if (!this._composed) this.fc.restore(state);
  }

  /** The locale in use: `locale`, else the page's language. */
  private get _locale(): string {
    return resolveLocale(this.host, this.locale);
  }

  /** The first day of the week in use: `firstDayOfWeek`, else the locale's. */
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

  @Watch('focusedDate')
  onFocusedDateChange(newVal: string | undefined) {
    if (newVal && newVal !== this._focusedDate) {
      this._setFocusedDate(newVal);
    }
  }

  componentDidUpdate() {
    if (this._shouldFocusDay) {
      this._shouldFocusDay = false;
      const btn = this.host.querySelector<HTMLElement>(
        `[data-date="${this._focusedDate}"] [data-part="day-button"]`,
      );
      btn?.focus();
    }
    if (this._shouldFocusView) {
      this._shouldFocusView = false;
      this.host
        .querySelectorAll<HTMLElement>('[data-part="view-button"]')
        [this._viewIndex]?.focus();
    }
  }

  // ─── View selector (months / years) ──────────────────────────────────────────

  private _monthDisabled(year: number, month: number): boolean {
    if (this.isDisabled) return true;
    const first = toISODate(localDate(year, month, 1));
    const last = toISODate(localDate(year, month + 1, 0));
    if (this.minDate && last < this.minDate) return true;
    if (this.maxDate && first > this.maxDate) return true;
    return false;
  }

  private _yearDisabled(year: number): boolean {
    if (this.isDisabled) return true;
    if (this.minDate && `${String(year).padStart(4, '0')}-12-31` < this.minDate) return true;
    if (this.maxDate && `${String(year).padStart(4, '0')}-01-01` > this.maxDate) return true;
    return false;
  }

  /** The label button: days → months → years → days. */
  private _handleViewToggle = () => {
    if (this.isDisabled) return;
    if (this._view === 'days') this._showMonths(this._viewMonth);
    else if (this._view === 'months') this._showYears(this._viewYear);
    else this._showDays();
  };

  private _showMonths(month: number) {
    this._view = 'months';
    this._viewIndex = month;
    this._shouldFocusView = true;
  }

  private _showYears(year: number) {
    this._view = 'years';
    this._yearPage = year - (year % 12);
    this._viewIndex = year - this._yearPage;
    this._shouldFocusView = true;
  }

  private _showDays() {
    this._view = 'days';
    // Back without a month pick after the year changed (a year picked, or the months view
    // paged): the focused date is no longer on show, and focus would go to a day that is not
    // rendered and drop to <body>. The same day of the month, in the month now shown.
    if (!this._isShown(this._focusedDate)) {
      const day = Math.min(
        parseISODate(this._focusedDate).getDate(),
        localDate(this._viewYear, this._viewMonth + 1, 0).getDate(),
      );
      this._setFocusedDate(toISODate(localDate(this._viewYear, this._viewMonth, day)), true);
    }
    this._shouldFocusDay = true;
  }

  /** A month or year picked: the same day of the month, kept inside the new month. */
  private _pickMonth(year: number, month: number) {
    if (this._monthDisabled(year, month)) return;
    const day = Math.min(
      parseISODate(this._focusedDate).getDate(),
      localDate(year, month + 1, 0).getDate(),
    );
    this._setFocusedDate(toISODate(localDate(year, month, day)), true);
    this._showDays();
  }

  private _pickYear(year: number) {
    if (this._yearDisabled(year)) return;
    this._viewYear = year;
    this._showMonths(this._viewMonth);
  }

  private _handleViewKeyDown = (e: KeyboardEvent) => {
    // Alt+ArrowLeft is Back, Cmd+Arrow the browser's: only the bare keys walk the grid.
    if (e.key !== 'Escape' && hasModifier(e)) return;
    const columns = this._view === 'months' ? 3 : 4;
    let next = this._viewIndex;
    switch (logicalArrowKey(e.key, this.host)) {
      case 'ArrowRight':
        next += 1;
        break;
      case 'ArrowLeft':
        next -= 1;
        break;
      case 'ArrowDown':
        next += columns;
        break;
      case 'ArrowUp':
        next -= columns;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = 11;
        break;
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        if (this._view === 'years') this._showMonths(this._viewMonth);
        else this._showDays();
        return;
      default:
        return;
    }
    e.preventDefault();
    this._viewIndex = Math.min(11, Math.max(0, next));
    this._shouldFocusView = true;
  };

  private _renderViewGrid() {
    const isMonths = this._view === 'months';
    const items = Array.from({ length: 12 }, (_, i) => i);
    const monthName = (m: number) => {
      try {
        return formatMonthName(m, this._locale, this.monthFormat ?? 'long');
      } catch {
        return String(m + 1);
      }
    };
    return (
      <div
        data-part="view-grid"
        data-view={this._view}
        class={this.viewGridClass}
        role="group"
        aria-label={
          isMonths
            ? formatNumber(this._viewYear, this._locale, { useGrouping: false })
            : this._yearsLabel()
        }
        onKeyDown={this._handleViewKeyDown}
      >
        {items.map((i) => {
          const year = this._yearPage + i;
          // Selected marks the picked date's month or year (the range start in range mode);
          // the viewed one is where the arrows start (the roving tab stop).
          const picked = this.range ? this._rangeStart : this._singleValue();
          const pickedDate = picked ? parseISODate(picked) : undefined;
          const selected = pickedDate
            ? isMonths
              ? pickedDate.getFullYear() === this._viewYear && pickedDate.getMonth() === i
              : pickedDate.getFullYear() === year
            : false;
          const current = isMonths ? i === this._viewMonth : year === this._viewYear;
          const disabled = isMonths
            ? this._monthDisabled(this._viewYear, i)
            : this._yearDisabled(year);
          return (
            <button
              data-part="view-button"
              data-view={isMonths ? 'month' : 'year'}
              data-value={isMonths ? i + 1 : year}
              data-state={disabled ? 'disabled' : selected ? 'selected' : 'default'}
              data-current={current ? 'true' : undefined}
              class={this.viewButtonClass}
              type="button"
              tabIndex={i === this._viewIndex ? 0 : -1}
              aria-pressed={selected ? 'true' : 'false'}
              aria-disabled={disabled ? 'true' : undefined}
              onClick={() => (isMonths ? this._pickMonth(this._viewYear, i) : this._pickYear(year))}
            >
              {isMonths ? monthName(i) : formatNumber(year, this._locale, { useGrouping: false })}
            </button>
          );
        })}
      </div>
    );
  }

  /**
   * The label button's name: the visible text filled into the view's template, so speech
   * input can say what it sees. Substituted, never concatenated: a template without
   * `{label}` is used as written.
   */
  private _viewButtonName(viewLabel: string): string {
    const template =
      this._view === 'days'
        ? (this.chooseMonthLabel ?? '{label}, choose month and year')
        : this._view === 'months'
          ? (this.chooseYearLabel ?? '{label}, choose year')
          : (this.backToDaysLabel ?? '{label}, back to days');
    return fillTemplate(template, { label: viewLabel });
  }

  /** The twelve years on show, as the locale writes a span of years. */
  private _yearsLabel(): string {
    return formatDateRange(
      localDate(this._yearPage, 0, 1),
      localDate(this._yearPage + 11, 0, 1),
      this._locale,
      { year: 'numeric' },
    );
  }

  // ─── Helpers ─────────────────────────────────────────────────────────────────

  /** Month grids on show, at least one. */
  private get _monthCount(): number {
    const n = Math.floor(Number(this.numberOfMonths ?? 1));
    return Number.isFinite(n) && n > 1 ? n : 1;
  }

  /**
   * Moves the roving day. With several months on show the view stays put while the day is
   * inside the shown span and pages just enough to bring it back in when it leaves;
   * `anchor` makes the day's month the first one shown.
   */
  private _setFocusedDate(iso: string, anchor = false) {
    this._focusedDate = iso;
    const d = parseISODate(iso);
    const count = this._monthCount;
    const target = d.getFullYear() * 12 + d.getMonth();
    let first = target;
    if (!anchor && count > 1 && this._viewYear !== undefined) {
      const current = this._viewYear * 12 + this._viewMonth;
      if (target >= current && target < current + count) first = current;
      else if (target >= current + count) first = target - (count - 1);
    }
    this._viewYear = Math.floor(first / 12);
    this._viewMonth = first - this._viewYear * 12;
  }

  /** Pages the view by whole months, the roving day moving with it. */
  private _pageMonths(months: number) {
    const first = this._viewYear * 12 + this._viewMonth + months;
    this._viewYear = Math.floor(first / 12);
    this._viewMonth = first - this._viewYear * 12;
    this._focusedDate = addMonths(this._focusedDate, months);
  }

  /**
   * Disabled by an ancestor `<fieldset disabled>` (or the form), rather than by the
   * `disabled` prop — kept out of that reflected prop on purpose, so re-enabling the
   * group releases the calendar again. Same pattern as empty-tortilla-text-field.
   */
  @State() private formDisabled = false;

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  private _isDayDisabled(iso: string): boolean {
    if (this.isDisabled) return true;
    return isDateDisabled(iso, this._limits);
  }

  private _formatDay(iso: string): string {
    return formatDisplayDate(iso, this._locale);
  }

  // Inline fallbacks: newSpecPage's first pass skips a non-mutable prop's initializer.
  private get _selectedTemplate(): string {
    return this.selectedAnnouncement ?? 'Selected: {value}';
  }

  private get _rangeStartTemplate(): string {
    return this.rangeStartAnnouncement ?? '{value} selected as the start, choose the end date';
  }

  /** `template` with `{value}`, announced (an empty template says nothing). */
  private _announce(template: string | undefined, value: string) {
    if (!template) return;
    this._announcement = nextAnnouncement(this._announcement, fillTemplate(template, { value }));
  }

  private _selectDay(iso: string) {
    // Read-only still navigates months and moves focus across the grid — it just
    // never commits a date.
    if (this.readonly) return;
    if (this._isDayDisabled(iso)) return;
    if (!this.range) {
      const previous = this._singleValue();
      if (iso !== previous) {
        commitChange(
          this.emptyTortillaCalendarChange,
          iso as string | DateRange | null,
          previous,
          (v) => {
            this.value = v;
          },
          () => this.fc.sync(),
        );
      }
      this._announce(this._selectedTemplate, this._formatDay(iso));
      this.emptyTortillaCalendarSelect.emit(iso);
      return;
    }
    // The activated day is where the keyboard now is (a click focused its button), so the
    // preview that follows runs from here, not from wherever the roving day was before.
    this._setFocusedDate(iso);
    this._hoverDate = undefined;
    const start = this._rangeStart;
    if (!start || this._rangeEnd) {
      // First day of a new span, or starting over after a complete one: pending, not a value.
      this._rangeStart = iso;
      this._rangeEnd = undefined;
      this._announce(this._rangeStartTemplate, this._formatDay(iso));
      this.emptyTortillaCalendarSelect.emit(iso);
      return;
    }
    // Second day: ascending whichever way the two were picked.
    const span: DateRange = iso < start ? [iso, start] : [start, iso];
    const previous = this._rangeValue();
    const stood =
      (previous?.[0] === span[0] && previous?.[1] === span[1]) ||
      commitChange(
        this.emptyTortillaCalendarChange,
        span as string | DateRange | null,
        previous,
        (v) => {
          this.value = v;
        },
        () => this.fc.sync(),
      );
    // The span drawn is the value now (or, when the Change was prevented, the old one).
    this._syncRange();
    if (stood) {
      this._announce(
        this._selectedTemplate,
        formatDateRange(parseISODate(span[0]), parseISODate(span[1]), this._locale, {
          dateStyle: 'medium',
        } as Intl.DateTimeFormatOptions),
      );
    }
    this.emptyTortillaCalendarSelect.emit(iso);
  }

  /**
   * The span as drawn: the committed pair, or the pending start joined to the day under the
   * pointer (or, failing that, the keyboard focus) so the user sees what the next click gives.
   */
  private _drawnRange(rovingDate: string): {
    start?: string;
    end?: string;
    preview: boolean;
  } {
    if (!this.range || !this._rangeStart) return { preview: false };
    if (this._rangeEnd) return { start: this._rangeStart, end: this._rangeEnd, preview: false };
    const other = this._hoverDate ?? rovingDate;
    const [a, b] = other < this._rangeStart ? [other, this._rangeStart] : [this._rangeStart, other];
    return { start: a, end: b, preview: true };
  }

  private _handleDayPointerEnter = (iso: string) => {
    if (this.range && this._rangeStart && !this._rangeEnd) this._hoverDate = iso;
  };

  private _handleGridPointerLeave = () => {
    if (this._hoverDate !== undefined) this._hoverDate = undefined;
  };

  private _moveFocus(nextISO: string) {
    this._setFocusedDate(nextISO);
    this._shouldFocusDay = true;
  }

  // ─── Event handlers ──────────────────────────────────────────────────────────

  // Paging moves the focused date with the view, not just the view: the grid's
  // roving tabindex lives on that date, so leaving it behind in the old month left
  // the whole grid untabbable — no day could be reached, let alone activated.
  // DOM focus deliberately stays on the nav button (APG); only the tabbable day moves.
  private _handlePrevMonth = () => {
    if (this.isDisabled) return;
    if (this._view === 'months') this._viewYear -= 1;
    else if (this._view === 'years') this._yearPage -= 12;
    else this._pageMonths(-this._monthCount);
  };

  private _handleNextMonth = () => {
    if (this.isDisabled) return;
    if (this._view === 'months') this._viewYear += 1;
    else if (this._view === 'years') this._yearPage += 12;
    else this._pageMonths(this._monthCount);
  };

  private _handleDayKeyDown = (e: KeyboardEvent, dayISO: string) => {
    if (this.isDisabled) return;
    // The APG grid binds the bare keys and Shift+PageUp/PageDown; Alt+ArrowLeft (Back),
    // Cmd+ArrowLeft and Ctrl+Home stay the browser's.
    if (hasModifier(e)) return;
    let next: string | null;

    // Normalised so the cases below read as pure LTR: under RTL the inline arrows swap,
    // because the item visually to the right is the *previous* one along the inline axis.
    switch (logicalArrowKey(e.key, this.host)) {
      case 'ArrowRight':
        next = addDays(dayISO, 1);
        break;
      case 'ArrowLeft':
        next = addDays(dayISO, -1);
        break;
      case 'ArrowDown':
        next = addDays(dayISO, 7);
        break;
      case 'ArrowUp':
        next = addDays(dayISO, -7);
        break;
      case 'PageDown':
        next = addMonths(dayISO, e.shiftKey ? 12 : 1);
        break;
      case 'PageUp':
        next = addMonths(dayISO, e.shiftKey ? -12 : -1);
        break;
      case 'Home': {
        const dow = parseISODate(dayISO).getDay();
        next = addDays(dayISO, -((dow - this._firstDay + 7) % 7));
        break;
      }
      case 'End': {
        const dow = parseISODate(dayISO).getDay();
        next = addDays(dayISO, 6 - ((dow - this._firstDay + 7) % 7));
        break;
      }
      case 'Enter':
      case ' ':
        e.preventDefault();
        this._selectDay(dayISO);
        return;
      default:
        return;
    }

    e.preventDefault();
    if (next) this._moveFocus(next);
  };

  // ─── Render ───────────────────────────────────────────────────────────────────

  /** The months on show, first to last. */
  private _shownMonths(): Array<{ year: number; month: number }> {
    return Array.from({ length: this._monthCount }, (_, i) => {
      const n = this._viewYear * 12 + this._viewMonth + i;
      const year = Math.floor(n / 12);
      return { year, month: n - year * 12 };
    });
  }

  /** `dayDescription`'s texts for a day, empty ones dropped. */
  private _dayDescriptions(iso: string): string[] {
    const own = this.dayDescription?.(iso);
    return (Array.isArray(own) ? own : [own]).filter(
      (t): t is string => typeof t === 'string' && t.trim() !== '',
    );
  }

  /** Whether an ISO date falls in one of the months on show. */
  private _isShown(iso: string): boolean {
    const d = parseISODate(iso);
    const n = d.getFullYear() * 12 + d.getMonth();
    const first = this._viewYear * 12 + this._viewMonth;
    return n >= first && n < first + this._monthCount;
  }

  render() {
    const months = this._shownMonths();
    const multi = months.length > 1;
    const today = todayISO();
    const gridLabel = formatMonthYear(
      this._viewYear,
      this._viewMonth,
      this._locale,
      this.monthFormat,
    );
    const last = months[months.length - 1];
    // Several months: the header names the span, as the locale writes one ("Oct – Nov 2026").
    const headerLabel = multi
      ? formatDateRange(
          localDate(this._viewYear, this._viewMonth, 1),
          localDate(last.year, last.month, 1),
          this._locale,
          { month: this.monthFormat ?? 'long', year: 'numeric' },
        )
      : gridLabel;
    // Exactly one day is tabbable, and it is always one on display: if the focused
    // date somehow sits outside the shown months, the first month's first day stands in.
    const rovingDate = this._isShown(this._focusedDate)
      ? this._focusedDate
      : toISODate(localDate(this._viewYear, this._viewMonth, 1));
    const span = this._drawnRange(rovingDate);
    const viewLabel =
      this._view === 'months'
        ? formatNumber(this._viewYear, this._locale, { useGrouping: false })
        : this._view === 'years'
          ? this._yearsLabel()
          : headerLabel;

    // Named (`ariaLabel`, `ariaLabelledby`, an outside `<label for>`): a group carries the name,
    // since a role-less <div> may not be named.
    const labelledBy =
      joinIds(this.ariaLabelledby) ?? (this.ariaLabel ? undefined : this.fc.labelIds());
    const described = joinIds(this.ariaDescribedby);
    const named = !!(labelledBy || this.ariaLabel || described);

    return (
      <div
        data-empty-tortilla-component-name="calendar"
        data-state={controlState({ disabled: this.isDisabled, readonly: this.readonly })}
        class={this.outerClass}
        role={named ? 'group' : undefined}
        aria-label={named && !labelledBy ? (this.ariaLabel ?? undefined) : undefined}
        aria-labelledby={labelledBy}
        aria-describedby={described}
      >
        <div data-part="header" class={this.headerClass} hidden={!(this.navigation ?? true)}>
          <button
            data-part="previous-button"
            data-state={this.isDisabled ? 'disabled' : 'default'}
            class={this.previousButtonClass}
            type="button"
            disabled={this.isDisabled}
            aria-label={
              this._view === 'months'
                ? (this.previousYearLabel ?? 'Previous year')
                : this._view === 'years'
                  ? (this.previousYearsLabel ?? 'Previous years')
                  : (this.previousMonthLabel ?? 'Previous month')
            }
            onClick={this._handlePrevMonth}
          >
            <slot name="previous-icon">‹</slot>
          </button>

          {this.viewSelector ? (
            <button
              data-part="month-year"
              data-view={this._view}
              class={this.monthYearClass}
              type="button"
              disabled={this.isDisabled}
              aria-label={this._viewButtonName(viewLabel)}
              onClick={this._handleViewToggle}
            >
              {viewLabel}
            </button>
          ) : (
            <span
              data-part="month-year"
              class={this.monthYearClass}
              {...liveAttrs(this.live, 'polite', { role: false })}
              aria-atomic="true"
            >
              {headerLabel}
            </span>
          )}

          <button
            data-part="next-button"
            data-state={this.isDisabled ? 'disabled' : 'default'}
            class={this.nextButtonClass}
            type="button"
            disabled={this.isDisabled}
            aria-label={
              this._view === 'months'
                ? (this.nextYearLabel ?? 'Next year')
                : this._view === 'years'
                  ? (this.nextYearsLabel ?? 'Next years')
                  : (this.nextMonthLabel ?? 'Next month')
            }
            onClick={this._handleNextMonth}
          >
            <slot name="next-icon">›</slot>
          </button>
          {/* The button is not a live region (its name changes on every view switch), so
              paging announces the month, year or years on show from here instead. */}
          {this.viewSelector && <SrStatus text={viewLabel} live={this.live} />}
        </div>
        {/* Picks are said here unless both templates are empty (a composing picker says them). */}
        {(this._selectedTemplate || this._rangeStartTemplate) && (
          <SrStatus text={this._announcement} live={this.live} />
        )}

        {this._view !== 'days' && this._renderViewGrid()}
        <div
          data-part="months"
          data-count={months.length}
          class={this.monthsClass}
          hidden={this._view !== 'days'}
          // The arrow and Page keys are the grid's, for every reader (see "Keyboard").
          role="application"
          aria-label={headerLabel}
        >
          {months.map(({ year, month }, index) =>
            this._renderMonth(year, month, index, multi, rovingDate, span, today),
          )}
        </div>
      </div>
    );
  }

  private _renderMonth(
    year: number,
    month: number,
    index: number,
    multi: boolean,
    rovingDate: string,
    span: { start?: string; end?: string; preview: boolean },
    today: string,
  ) {
    const locale = this._locale;
    const firstDay = this._firstDay;
    const grid = buildCalendarGrid(year, month, firstDay);
    const weekdays = getWeekdayLabels(firstDay, locale, this.weekdayFormat);
    const label = formatMonthYear(year, month, locale, this.monthFormat);
    const single = this._singleValue();
    const gridId = index === 0 ? `${this._generatedId}-grid` : `${this._generatedId}-grid-${index}`;
    const captionId = `${gridId}-caption`;
    return (
      <div
        data-part="month-panel"
        data-month={`${String(year).padStart(4, '0')}-${String(month + 1).padStart(2, '0')}`}
        class={this.monthPanelClass}
      >
        {multi && (
          <div data-part="month-caption" id={captionId} class={this.monthCaptionClass}>
            {label}
          </div>
        )}
        <table
          data-part="grid"
          class={this.gridClass}
          id={gridId}
          hidden={this._view !== 'days'}
          role="grid"
          aria-label={multi ? undefined : label}
          aria-labelledby={multi ? captionId : undefined}
          aria-multiselectable={this.range ? 'true' : undefined}
          // On the grid, not the wrapper: `aria-readonly` is only valid on roles that take
          // it (grid), and a role-less <div> carrying it is an axe aria-allowed-attr failure.
          aria-readonly={this.readonly ? 'true' : undefined}
          onPointerLeave={this.range ? this._handleGridPointerLeave : undefined}
        >
          <thead>
            <tr data-part="weekdays-row" class={this.weekdaysRowClass} role="row">
              {weekdays.map((wd) => (
                <th data-part="weekday" class={this.weekdayClass} scope="col" role="columnheader">
                  {/* The letter is for the eye; the whole weekday is the header's text, which
                      every reader announces with a cell ("Thursday column header"). An
                      `aria-label` or `abbr` is not: Orca reads the visible letter, and the
                      readers disagree on `abbr`. */}
                  <span aria-hidden="true">{wd.short}</span>
                  <span style={SR_ONLY_STYLE}>{wd.long}</span>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {Array.from({ length: 6 }, (_, row) => (
              <tr data-part="week-row" class={this.weekRowClass} role="row">
                {grid.slice(row * 7, row * 7 + 7).map((dayISO, column) => {
                  const isFocused = dayISO === rovingDate;
                  const isToday = dayISO === today;
                  const isOutside = !isInMonth(dayISO, year, month);
                  // Several months: a neighbouring grid owns this day — an empty cell here, so
                  // no date has two buttons (and two tab stops).
                  if (multi && isOutside) {
                    return (
                      <td
                        data-part="day-cell"
                        data-outside-month="true"
                        data-empty="true"
                        class={this.dayCellClass}
                        role="gridcell"
                      />
                    );
                  }
                  const isDisabled = this._isDayDisabled(dayISO);

                  // Range mode: where this day sits in the drawn span, if anywhere. An end
                  // is `selected`, the inside `in-range`; a preview is neither committed nor
                  // `aria-selected`, only drawn.
                  let rangePos: 'start' | 'end' | 'middle' | undefined;
                  if (span.start && span.end && dayISO >= span.start && dayISO <= span.end) {
                    rangePos =
                      dayISO === span.start ? 'start' : dayISO === span.end ? 'end' : 'middle';
                  }
                  const isPreview = !!rangePos && span.preview;
                  const isEnd =
                    !!rangePos &&
                    rangePos !== 'middle' &&
                    (!isPreview || dayISO === this._rangeStart);
                  const isSelected = this.range ? isEnd : dayISO === single;
                  const isInRange = !!rangePos && !isEnd;
                  // The pending start is committed even while the rest of the span is a preview.
                  const isCommitted = !!rangePos && (!isPreview || dayISO === this._rangeStart);
                  // The state is on the focused button, not only on its cell: a screen reader
                  // reads the button's name, not the cell's `aria-selected`.
                  const dayName = formatDayAriaLabel(dayISO, locale);
                  const announcedSelected = this.range ? isEnd && isCommitted : isSelected;
                  const descriptions = this._dayDescriptions(dayISO);
                  const descriptionId = (i: number) => `${gridId}-${dayISO}-description-${i}`;

                  const state = isDisabled
                    ? 'disabled'
                    : isSelected
                      ? 'selected'
                      : isInRange
                        ? 'in-range'
                        : isFocused
                          ? 'focused'
                          : 'default';

                  return (
                    <td
                      data-part="day-cell"
                      data-date={dayISO}
                      data-state={state}
                      data-today={isToday ? 'true' : undefined}
                      data-outside-month={isOutside ? 'true' : undefined}
                      data-range={rangePos}
                      data-preview={isPreview ? 'true' : undefined}
                      class={this.dayCellClass}
                      role="gridcell"
                      aria-selected={
                        this.range
                          ? isCommitted
                            ? 'true'
                            : 'false'
                          : isSelected
                            ? 'true'
                            : 'false'
                      }
                    >
                      <button
                        data-part="day-button"
                        data-state={state}
                        data-today={isToday ? 'true' : undefined}
                        data-outside-month={isOutside ? 'true' : undefined}
                        data-range={rangePos}
                        data-preview={isPreview ? 'true' : undefined}
                        class={this.dayButtonClass}
                        type="button"
                        // roving: declarative — a 2-D grid; the 1-D roving util does not fit, and the
                        // one Tab stop is written here.
                        tabIndex={isFocused ? 0 : -1}
                        disabled={this.isDisabled}
                        aria-label={
                          announcedSelected
                            ? fillTemplate(this.selectedDayLabel ?? '{date}, selected', {
                                date: dayName,
                              })
                            : dayName
                        }
                        aria-current={isToday ? 'date' : undefined}
                        aria-disabled={isDisabled ? 'true' : undefined}
                        aria-describedby={
                          descriptions.length
                            ? descriptions.map((_, i) => descriptionId(i)).join(' ')
                            : undefined
                        }
                        onClick={() => this._selectDay(dayISO)}
                        onKeyDown={(e) => this._handleDayKeyDown(e, dayISO)}
                        onPointerEnter={
                          this.range ? () => this._handleDayPointerEnter(dayISO) : undefined
                        }
                      >
                        {formatNumber(parseISODate(dayISO).getDate(), locale, {
                          useGrouping: false,
                        })}
                      </button>
                      {descriptions.map((text, i) => (
                        // `hidden`: read as the button's description, not as text of its own.
                        <span data-part="day-description" id={descriptionId(i)} hidden>
                          {text}
                        </span>
                      ))}
                      {this.renderDay && (
                        <div data-part="day-content" class={this.dayContentClass}>
                          {renderProp(this.renderDay(dayISO, row * 7 + column))}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
}
