import { addDays, addMonths, parseISODate, toISODate } from '../../form/calendar/calendar-utils';
import { dateTimeFormatter } from '../../../utils/intl';

export type SchedulerView = 'day' | 'week' | 'month';

/** One entry on the scheduler. Dates are ISO: `YYYY-MM-DD` for all-day, `YYYY-MM-DDTHH:mm` for timed. */
export interface SchedulerEvent {
  id: string;
  title: string;
  start: string;
  end?: string;
  /** A second line under the title — plain text, a description's first line say. */
  subtitle?: string;
  /** All-day even when `start` carries a time. A date-only `start` is all-day on its own. */
  allDay?: boolean;
  /** Cannot be moved, by pointer or keyboard. */
  readonly?: boolean;
  /** Extra class(es) on this event's button, after `eventClass`. */
  class?: string;
  /**
   * The event's own colour, any CSS colour. Published on the button as `data-color` and as the
   * custom property `--empty-tortilla-event-color`, for a stylesheet to tint from — the
   * component itself paints nothing.
   */
  color?: string;
  /** Anything the consumer wants back on click and move. */
  data?: unknown;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function isAllDay(ev: SchedulerEvent): boolean {
  return Boolean(ev.allDay) || !ev.start.includes('T');
}

/** `'2026-04-15T09:30'` → the date and the minutes since midnight. A bare date is minute 0. */
export function splitDatetime(iso: string): { date: string; minutes: number } {
  const [date, time] = iso.split('T');
  if (!time) return { date, minutes: 0 };
  const [h, m] = time.split(':').map(Number);
  return { date, minutes: (h || 0) * 60 + (m || 0) };
}

export function joinDatetime(date: string, minutes: number): string {
  return `${date}T${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** Add minutes to a datetime, rolling over midnight in either direction. */
export function addMinutes(iso: string, minutes: number): string {
  const { date, minutes: m } = splitDatetime(iso);
  let total = m + minutes;
  let days = 0;
  while (total < 0) {
    total += 1440;
    days -= 1;
  }
  while (total >= 1440) {
    total -= 1440;
    days += 1;
  }
  return joinDatetime(days ? addDays(date, days) : date, total);
}

/** Whole minutes from one datetime to another. */
export function minutesBetween(from: string, to: string): number {
  const a = splitDatetime(from);
  const b = splitDatetime(to);
  const days = Math.round(
    (parseISODate(b.date).getTime() - parseISODate(a.date).getTime()) / 86_400_000,
  );
  return days * 1440 + (b.minutes - a.minutes);
}

/** A timed event with no `end` lasts this long. */
export const DEFAULT_DURATION = 60;

export function durationMinutes(ev: SchedulerEvent): number {
  if (!ev.end) return DEFAULT_DURATION;
  return Math.max(0, minutesBetween(ev.start, ev.end));
}

/**
 * Where an event lands after a move of `days` and `minutes`, duration kept. An all-day event
 * ignores the minutes and keeps its date-only shape.
 */
export function shiftEvent(
  ev: SchedulerEvent,
  days: number,
  minutes: number,
): { start: string; end?: string } {
  if (isAllDay(ev)) {
    const start = addDays(splitDatetime(ev.start).date, days);
    const end = ev.end ? addDays(splitDatetime(ev.end).date, days) : undefined;
    return { start, end };
  }
  const shifted = addMinutes(ev.start, minutes);
  const { date, minutes: m } = splitDatetime(shifted);
  const start = joinDatetime(days ? addDays(date, days) : date, m);
  const end = ev.end ? addMinutes(start, durationMinutes(ev)) : undefined;
  return { start, end };
}

/**
 * A timed event made all-day on `date`: the date alone, no end. What a drop on the all-day
 * row, or Up from the top of the grid, asks for.
 */
export function toAllDay(date: string): { start: string; end?: string } {
  return { start: date, end: undefined };
}

/**
 * An event made timed at `minutes` on `date`: a timed one keeps its duration, an all-day one
 * takes the default. What a drop on a slot, or Down from the all-day row, asks for.
 */
export function toTimed(
  ev: SchedulerEvent,
  date: string,
  minutes: number,
): { start: string; end?: string } {
  const start = joinDatetime(date, minutes);
  const duration = isAllDay(ev) ? DEFAULT_DURATION : durationMinutes(ev);
  return { start, end: addMinutes(start, duration) };
}

export function weekStart(date: string, firstDayOfWeek = 0): string {
  const dow = parseISODate(date).getDay();
  return addDays(date, -((dow - firstDayOfWeek + 7) % 7));
}

/** The dates a view shows, inclusive. The month view's own grid is the calendar's. */
export function viewDays(date: string, view: SchedulerView, firstDayOfWeek = 0): string[] {
  if (view === 'day') return [date];
  if (view === 'week') {
    const start = weekStart(date, firstDayOfWeek);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }
  const d = parseISODate(date);
  const count = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const first = toISODate(new Date(d.getFullYear(), d.getMonth(), 1));
  return Array.from({ length: count }, (_, i) => addDays(first, i));
}

/** One step forwards or backwards in a view: a day, a week, a month. */
export function shiftDate(date: string, view: SchedulerView, direction: 1 | -1): string {
  if (view === 'day') return addDays(date, direction);
  if (view === 'week') return addDays(date, 7 * direction);
  return addMonths(date, direction);
}

/** The first and last calendar dates an event touches. A timed one that ends on the stroke of
 * midnight ends the day before (`22:00`→`00:00` is one evening, not two days). */
export function eventDates(ev: SchedulerEvent): { first: string; last: string } {
  const first = splitDatetime(ev.start).date;
  if (!ev.end) return { first, last: first };
  const end = splitDatetime(ev.end);
  if (isAllDay(ev)) return { first, last: end.date < first ? first : end.date };
  const last = end.minutes === 0 && end.date > first ? addDays(end.date, -1) : end.date;
  return { first, last: last < first ? first : last };
}

function coversDate(ev: SchedulerEvent, date: string): boolean {
  const { first, last } = eventDates(ev);
  return first <= date && date <= last;
}

/**
 * How an event sits on one of its dates: `continued` when it started on an earlier date,
 * `continues` when it goes on past this one. Both false for a single-day event.
 */
export function eventSpanOn(
  ev: SchedulerEvent,
  date: string,
): { continued: boolean; continues: boolean } {
  const { first, last } = eventDates(ev);
  return { continued: first < date, continues: date < last };
}

/** A timed event's start, in minutes from a date's midnight — negative when it began earlier. */
function startMinutesOn(ev: SchedulerEvent, date: string): number {
  return minutesBetween(joinDatetime(date, 0), ev.start);
}

/**
 * The events shown on a date — every date a multi-day one covers — all-day ones first, then by
 * where they start on that date (one carried over from the day before comes first).
 */
export function eventsOn(events: SchedulerEvent[], date: string): SchedulerEvent[] {
  return events
    .filter((ev) => coversDate(ev, date))
    .sort((a, b) => {
      const aa = isAllDay(a);
      const ba = isAllDay(b);
      if (aa !== ba) return aa ? -1 : 1;
      // All-day events keep their given order; timed ones sort by where they start that day.
      return aa ? 0 : startMinutesOn(a, date) - startMinutesOn(b, date);
    });
}

/**
 * The 0-based slot rows a timed event spans on a date (`to` exclusive), clamped to the visible
 * hours. On a later date of a multi-day event the span starts at the top; on an earlier one it
 * runs to the bottom. `null` when the event lies entirely outside the visible hours that day.
 */
export function slotSpan(
  ev: SchedulerEvent,
  startHour: number,
  endHour: number,
  slotMinutes: number,
  date: string = splitDatetime(ev.start).date,
): { from: number; to: number } | null {
  const first = startHour * 60;
  const last = endHour * 60;
  const start = startMinutesOn(ev, date);
  const end = start + durationMinutes(ev);
  if (end <= first || start >= last) return null;
  const count = Math.ceil((last - first) / slotMinutes);
  const from = Math.max(0, Math.floor((start - first) / slotMinutes));
  const to = Math.min(count, Math.max(from + 1, Math.ceil((end - first) / slotMinutes)));
  return { from, to };
}

/**
 * The scheduler's grid is Gregorian (ISO dates), so every label is too: without
 * `calendar: 'gregory'` a Persian or Thai locale would name the same day in its own calendar.
 */
const GREGORY = { calendar: 'gregory' } as const;

function fmt(locale: string | undefined, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  return dateTimeFormatter(locale, { ...GREGORY, ...options });
}

export function formatTime(minutes: number, locale?: string): string {
  const d = new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60);
  return fmt(locale, { hour: 'numeric', minute: '2-digit' }).format(d);
}

/** What the header shows for a view: a month, a week's span, a day. */
export function formatViewTitle(
  date: string,
  view: SchedulerView,
  locale?: string,
  firstDayOfWeek = 0,
): string {
  const d = parseISODate(date);
  if (view === 'month') {
    return fmt(locale, { month: 'long', year: 'numeric' }).format(d);
  }
  if (view === 'day') {
    return fmt(locale, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(d);
  }
  const days = viewDays(date, 'week', firstDayOfWeek);
  const range = fmt(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }) as Intl.DateTimeFormat & { formatRange?: (a: Date, b: Date) => string };
  const start = parseISODate(days[0]);
  const end = parseISODate(days[6]);
  // `formatRange` is in every current engine but not yet in the TS lib this project targets.
  return typeof range.formatRange === 'function'
    ? range.formatRange(start, end)
    : `${range.format(start)} – ${range.format(end)}`;
}

/** A column header in the week and day views: weekday then day, in every locale. */
export function formatDayHeader(date: string, locale?: string): string {
  const d = parseISODate(date);
  const weekday = fmt(locale, { weekday: 'short' }).format(d);
  const day = fmt(locale, { day: 'numeric' }).format(d);
  return `${weekday} ${day}`;
}

/** The accessible rendering of an event's start or end. */
export function formatDatetime(iso: string, locale?: string): string {
  const { date, minutes } = splitDatetime(iso);
  const d = parseISODate(date);
  if (!iso.includes('T')) {
    return fmt(locale, { month: 'short', day: 'numeric' }).format(d);
  }
  d.setMinutes(minutes);
  return fmt(locale, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

/** `grid-template-columns` for the time grid: the time column, then one track per day. */
export function gridColumns(days: number): string {
  return ['auto', `repeat(${days}, minmax(0, 1fr))`].join(' ');
}

/** A `grid-row` covering `count` rows from `start`. */
export function gridRowSpan(start: number, count: number): string {
  return [start, ['span', count].join(' ')].join(' / ');
}

/** A `grid-row` from `from` up to (excluding) `to`. */
export function gridRowRange(from: number, to: number): string {
  return [from, to].join(' / ');
}
