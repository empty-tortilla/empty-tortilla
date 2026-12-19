import { formatNumber } from './number-format';
import { dateTimeFormatter } from './intl';

/**
 * The model behind a segmented date/time field: each part of a date or time —
 * day, month, year, hour, minute, second, day period — is its own `role="spinbutton"` segment
 * that the arrows step and typed digits fill, in the order and with the separators the locale
 * itself uses (`Intl.DateTimeFormat#formatToParts`). Nothing here touches the DOM: the pickers
 * render the segments and call these helpers from their key handlers.
 */
export type SegmentType = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second' | 'dayPeriod';

export type SegmentShape = { type: SegmentType } | { type: 'literal'; value: string };

export interface SegmentShapeOptions {
  /** Include year/month/day. */
  date?: boolean;
  /** Include hour/minute (and the day period under a 12-hour cycle). */
  time?: boolean;
  hourCycle?: 12 | 24;
  /** Include seconds (time only). */
  seconds?: boolean;
}

/** The values a segmented field holds; every part optional until typed or picked. */
export interface SegmentState {
  year?: number;
  month?: number;
  day?: number;
  /** In the cycle's own range: 0–23, or 1–12 with `dayPeriod`. */
  hour?: number;
  minute?: number;
  second?: number;
  dayPeriod?: 'AM' | 'PM';
}

const shapeCache = new Map<string, SegmentShape[]>();

/**
 * The locale's own order of parts and the literal separators between them, e.g. en-US
 * `month / day / year`, de-DE `day . month . year`, ja-JP `year / month / day`; a 12-hour
 * time ends (or, in some locales, starts) with the day period.
 */
export function localeSegmentShape(locale: string, opts: SegmentShapeOptions): SegmentShape[] {
  const key = `${locale}|${opts.date ? 'd' : ''}${opts.time ? 't' : ''}${opts.hourCycle ?? 24}${opts.seconds ? 's' : ''}`;
  const cached = shapeCache.get(key);
  if (cached) return cached;
  // Gregorian, like the value: the locale's default calendar (fa, th) would order and
  // number the parts of another calendar's date.
  const formatOptions = { calendar: 'gregory' } as Intl.DateTimeFormatOptions;
  if (opts.date) {
    formatOptions.year = 'numeric';
    formatOptions.month = '2-digit';
    formatOptions.day = '2-digit';
  }
  if (opts.time) {
    formatOptions.hour = '2-digit';
    formatOptions.minute = '2-digit';
    if (opts.seconds) formatOptions.second = '2-digit';
    formatOptions.hour12 = opts.hourCycle === 12;
  }
  let parts: Intl.DateTimeFormatPart[];
  try {
    // 25 November 2026, 15:30:45 — a day above 12, so no part can be mistaken for another.
    parts = new Intl.DateTimeFormat(locale, formatOptions).formatToParts(
      new Date(2026, 10, 25, 15, 30, 45),
    );
  } catch {
    parts = new Intl.DateTimeFormat(undefined, formatOptions).formatToParts(
      new Date(2026, 10, 25, 15, 30, 45),
    );
  }
  const shape: SegmentShape[] = [];
  for (const part of parts) {
    if (
      part.type === 'year' ||
      part.type === 'month' ||
      part.type === 'day' ||
      part.type === 'hour' ||
      part.type === 'minute' ||
      part.type === 'second' ||
      part.type === 'dayPeriod'
    ) {
      shape.push({ type: part.type });
    } else {
      const last = shape[shape.length - 1];
      // Collapse neighbouring literals (a comma and a space) into one separator.
      if (last && last.type === 'literal') last.value += part.value;
      else shape.push({ type: 'literal', value: part.value });
    }
  }
  // Leading/trailing separators (a trailing "." in some locales) carry no segment: keep them
  // only between segments.
  while (shape.length && shape[0].type === 'literal') shape.shift();
  while (shape.length && shape[shape.length - 1].type === 'literal') shape.pop();
  shapeCache.set(key, shape);
  return shape;
}

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function daysInMonth(year: number | undefined, month: number | undefined): number {
  if (!month) return 31;
  if (month === 2 && year !== undefined)
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28;
  return DAYS_IN_MONTH[month - 1] ?? 31;
}

/** The numeric range of a segment (`dayPeriod` is not numeric: 0 = AM, 1 = PM). */
export function segmentRange(
  type: SegmentType,
  state: SegmentState,
  hourCycle: 12 | 24 = 24,
): { min: number; max: number; digits: number } {
  switch (type) {
    case 'year':
      return { min: 1, max: 9999, digits: 4 };
    case 'month':
      return { min: 1, max: 12, digits: 2 };
    case 'day':
      return { min: 1, max: daysInMonth(state.year, state.month), digits: 2 };
    case 'hour':
      return hourCycle === 12 ? { min: 1, max: 12, digits: 2 } : { min: 0, max: 23, digits: 2 };
    case 'minute':
    case 'second':
      return { min: 0, max: 59, digits: 2 };
    case 'dayPeriod':
      return { min: 0, max: 1, digits: 1 };
  }
}

/** Arrow stepping: wraps within the range (the year does not wrap); an empty segment starts at `from`. */
export function stepSegment(
  type: SegmentType,
  current: number | undefined,
  delta: number,
  state: SegmentState,
  hourCycle: 12 | 24 = 24,
  from?: number,
): number {
  const { min, max } = segmentRange(type, state, hourCycle);
  if (current === undefined) {
    const start = from ?? (delta > 0 ? min : max);
    return Math.min(max, Math.max(min, start));
  }
  if (type === 'year') return Math.min(max, Math.max(min, current + delta));
  const span = max - min + 1;
  return min + ((((current - min + delta) % span) + span) % span);
}

/**
 * A typed digit added to the segment's buffer. The value is what the buffer reads so far;
 * `complete` says the next digit could not extend it (the buffer is full, or another digit
 * would exceed the maximum), so focus can move on.
 */
export function typeDigit(
  type: SegmentType,
  buffer: string,
  digit: string,
  state: SegmentState,
  hourCycle: 12 | 24 = 24,
): { buffer: string; value: number | undefined; complete: boolean } {
  const { min, max, digits } = segmentRange(type, state, hourCycle);
  let next = (buffer + digit).slice(-digits);
  let value = Number(next);
  if (value > max) {
    // "3" then "5" in a month: start over from the new digit.
    next = digit;
    value = Number(next);
  }
  if (value > max) return { buffer: '', value: undefined, complete: false };
  const complete = next.length >= digits || value * 10 > max;
  return { buffer: next, value: value < min ? undefined : value, complete };
}

/**
 * A year typed with one or two digits as the full year it most likely means: the one within
 * fifty years of `now`. In 2026, `26` is 2026, `85` is 1985 and `76` is 2076. A year typed with
 * more digits (`digits` > 2) is returned as it is.
 */
export function expandShortYear(year: number, digits: number, now: Date = new Date()): number {
  if (digits > 2 || !Number.isFinite(year)) return year;
  const current = now.getFullYear();
  let full = Math.floor(current / 100) * 100 + year;
  if (full > current + 50) full -= 100;
  else if (full <= current - 50) full += 100;
  return full;
}

const periodCache = new Map<string, { am: string; pm: string }>();

/** The locale's own AM/PM strings. */
export function localeDayPeriods(locale: string): { am: string; pm: string } {
  const cached = periodCache.get(locale);
  if (cached) return cached;
  let out = { am: 'AM', pm: 'PM' };
  try {
    const fmt = dateTimeFormatter(locale, { hour: 'numeric', hour12: true });
    const find = (h: number) =>
      fmt.formatToParts(new Date(2000, 0, 1, h)).find((p) => p.type === 'dayPeriod')?.value;
    out = { am: find(9) ?? 'AM', pm: find(21) ?? 'PM' };
  } catch {
    // Unknown locale: the English strings.
  }
  periodCache.set(locale, out);
  return out;
}

/**
 * The day period a typed character picks, or `undefined`: a letter found in only one of the
 * locale's own AM and PM texts (ko 전 / 후, ar ص / م, zh 上 / 下, en a / p), else `a` or `p`.
 */
export function dayPeriodForKey(ch: string, locale: string): 'AM' | 'PM' | undefined {
  if ([...ch].length !== 1) return undefined;
  const key = ch.toLocaleLowerCase();
  const { am, pm } = localeDayPeriods(locale);
  const letters = (s: string) =>
    new Set([...s.toLocaleLowerCase()].filter((c) => /\p{L}/u.test(c)));
  const inAm = letters(am).has(key);
  const inPm = letters(pm).has(key);
  if (inAm && !inPm) return 'AM';
  if (inPm && !inAm) return 'PM';
  if (key === 'a') return 'AM';
  if (key === 'p') return 'PM';
  return undefined;
}

/** The segment's visible text: zero-padded digits in the locale's numbering system. */
export function segmentText(
  type: SegmentType,
  value: number | 'AM' | 'PM' | undefined,
  locale: string,
): string {
  if (value === undefined) return '';
  if (type === 'dayPeriod') {
    const p = localeDayPeriods(locale);
    return value === 'PM' ? p.pm : p.am;
  }
  return formatNumber(value as number, locale, {
    minimumIntegerDigits: type === 'year' ? 1 : 2,
    useGrouping: false,
  });
}

/** The segment's spoken value: a month by name, the rest as `segmentText`. */
export function segmentValueText(
  type: SegmentType,
  value: number | 'AM' | 'PM' | undefined,
  locale: string,
): string | undefined {
  if (value === undefined) return undefined;
  if (type === 'month') {
    try {
      return dateTimeFormatter(locale, {
        month: 'long',
        calendar: 'gregory',
      } as Intl.DateTimeFormatOptions).format(new Date(2026, (value as number) - 1, 1));
    } catch {
      return segmentText(type, value, locale);
    }
  }
  return segmentText(type, value, locale);
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

/** `YYYY-MM-DD` once year, month and day are all set and form a real date. */
export function stateToISODate(state: SegmentState): string | undefined {
  const { year, month, day } = state;
  if (year === undefined || month === undefined || day === undefined) return undefined;
  if (day > daysInMonth(year, month)) return undefined;
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

/** `HH:mm[:ss]` (24-hour) once hour and minute — and the period, under 12 hours — are set. */
export function stateToISOTime(
  state: SegmentState,
  hourCycle: 12 | 24 = 24,
  seconds = false,
): string | undefined {
  const { hour, minute, second, dayPeriod } = state;
  if (hour === undefined || minute === undefined) return undefined;
  let h = hour;
  if (hourCycle === 12) {
    if (dayPeriod === undefined) return undefined;
    h = (hour % 12) + (dayPeriod === 'PM' ? 12 : 0);
  }
  return seconds ? `${pad(h)}:${pad(minute)}:${pad(second ?? 0)}` : `${pad(h)}:${pad(minute)}`;
}

export function isoDateToState(iso: string | undefined): SegmentState {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})/.exec(iso) : null;
  if (!m) return {};
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
}

export function isoTimeToState(iso: string | undefined, hourCycle: 12 | 24 = 24): SegmentState {
  const m = iso ? /(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(iso) : null;
  if (!m) return {};
  const h = Number(m[1]);
  const state: SegmentState = { minute: Number(m[2]) };
  if (m[3] !== undefined) state.second = Number(m[3]);
  if (hourCycle === 12) {
    state.hour = h % 12 === 0 ? 12 : h % 12;
    state.dayPeriod = h >= 12 ? 'PM' : 'AM';
  } else {
    state.hour = h;
  }
  return state;
}
