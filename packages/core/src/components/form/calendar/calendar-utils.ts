// Pure date/time utility functions — no external dependencies.
//
// Every date this library shows is Gregorian: the grid is built from Gregorian months and the
// value, the segments and the parser are ISO. So every date-bearing Intl.DateTimeFormat here
// passes `calendar: 'gregory'` — without it a locale whose default calendar is another (fa:
// persian, th: buddhist, or a `-u-ca-` extension) labels a Gregorian grid with that calendar's
// dates. Weekday and time-only formatters carry no date and need no calendar.

import { toAsciiDigits } from '../../../utils/number-format';
import { dateTimeFormatter } from '../../../utils/intl';
import { parseLocalDate } from '../../../utils/locale';
import { expandShortYear } from '../../../utils/date-segments';

// ─── Formatters ──────────────────────────────────────────────────────────────

/**
 * A cached `Intl.DateTimeFormat` (utils/intl): a calendar month formats about fifty labels per
 * render. An invalid locale falls back to the browser's.
 */
function formatter(locale: string | undefined, options: Intl.DateTimeFormatOptions) {
  try {
    return dateTimeFormatter(locale, options);
  } catch {
    return dateTimeFormatter(undefined, options);
  }
}

/** `fmt.format(date)`, or `''` for an invalid date (`format` throws a RangeError on one). */
function formatSafe(fmt: Intl.DateTimeFormat, date: Date): string {
  return Number.isNaN(date.getTime()) ? '' : fmt.format(date);
}

// ─── ISO Date helpers ────────────────────────────────────────────────────────

/**
 * A local `Date` for a year, a 0-based month and a day. `new Date(y, m, d)` reads the years
 * 0–99 as 1900–1999; `setFullYear` does not. Months and days overflow as with `new Date`.
 */
export function localDate(year: number, month: number, day: number): Date {
  const date = new Date(2000, 0, 1);
  date.setFullYear(year, month, day);
  return date;
}

/** Parse "YYYY-MM-DD" to a local Date (an Invalid Date when it is not one). */
export function parseISODate(iso: string): Date {
  const [y, m, d] = String(iso).split('-').map(Number);
  return localDate(y, m - 1, d);
}

/** Format a Date as "YYYY-MM-DD", the year padded to four digits. */
export function toISODate(date: Date): string {
  const y = String(date.getFullYear()).padStart(4, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * A date or datetime value as the pickers hold it, or `null` when it is empty or not a date —
 * what a native date input does with a bad `value`. A date is `YYYY-MM-DD` (an impossible day
 * such as `2026-02-30` is none); with `time`, a datetime is `YYYY-MM-DDTHH:mm[:ss]`, and a
 * date alone is kept as the date half. A timestamp with a zone (`2026-03-04T10:00:00Z`, what
 * `toISOString()` gives) is the local date (and time) it falls on. Without `time` the time of
 * a datetime is dropped.
 */
export function normalizeDateValue(value: unknown, time = false): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  if (!text) return null;
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (dateOnly) {
    const [y, m, d] = [Number(dateOnly[1]), Number(dateOnly[2]), Number(dateOnly[3])];
    return isValidCalendarDate(y, m, d) ? text : null;
  }
  const local = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/.exec(text);
  if (local) {
    const [y, mo, d, h, mi] = local.slice(1, 6).map(Number);
    const s = local[6] === undefined ? undefined : Number(local[6]);
    if (!isValidCalendarDate(y, mo, d) || !isValidTimeParts(h, mi, s ?? 0)) return null;
    const date = text.slice(0, 10);
    if (!time) return date;
    return `${date}T${assembleISOTime(h, mi, s)}`;
  }
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/i.test(text)) {
    return null;
  }
  const at = parseLocalDate(text);
  if (!at) return null;
  const date = toISODate(at);
  if (!time) return date;
  const seconds = at.getSeconds();
  return `${date}T${assembleISOTime(at.getHours(), at.getMinutes(), seconds ? seconds : undefined)}`;
}

/**
 * A date range value as the pickers hold it, `[start, end]` ascending, or `null` when it is
 * empty or either end is not a date. Takes the array, an ISO 8601 interval string
 * (`"2026-03-01/2026-03-05"`, what an HTML attribute gives), a JSON array or a comma list.
 */
export function normalizeRangeValue(value: unknown): [string, string] | null {
  if (value === null || value === undefined || value === '') return null;
  let ends: unknown[];
  if (Array.isArray(value)) ends = value;
  else {
    const text = String(value).trim();
    if (text.startsWith('[')) {
      try {
        const parsed = JSON.parse(text) as unknown;
        ends = Array.isArray(parsed) ? parsed : [];
      } catch {
        ends = [];
      }
    } else ends = text.split(/\s*[/,]\s*/);
  }
  if (ends.length !== 2) return null;
  const a = normalizeDateValue(ends[0]);
  const b = normalizeDateValue(ends[1]);
  if (!a || !b) return null;
  return a <= b ? [a, b] : [b, a];
}

/**
 * A time value as the pickers hold it — `HH:mm` or `HH:mm:ss`, 24-hour — or `null` when it is
 * empty or not a time (`25:00`, `10:7`): what a native time input does with a bad `value`.
 * Fractions of a second are dropped.
 */
export function normalizeTimeValue(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const m = /^(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/.exec(String(value).trim());
  if (!m) return null;
  const [h, mi] = [Number(m[1]), Number(m[2])];
  const s = m[3] === undefined ? undefined : Number(m[3]);
  return isValidTimeParts(h, mi, s ?? 0) ? assembleISOTime(h, mi, s) : null;
}

/** Today as "YYYY-MM-DD". */
export function todayISO(): string {
  return toISODate(new Date());
}

/** True if the given ISO date is in the given year/month (0-indexed month). */
export function isInMonth(iso: string, year: number, month: number): boolean {
  const d = parseISODate(iso);
  return d.getFullYear() === year && d.getMonth() === month;
}

/**
 * Build a 42-cell (6 rows × 7 cols) calendar grid as ISO date strings.
 * Cells outside the displayed month are dates from the prev/next month.
 */
export function buildCalendarGrid(year: number, month: number, firstDayOfWeek = 0): string[] {
  const firstDow = localDate(year, month, 1).getDay();
  const offset = (firstDow - firstDayOfWeek + 7) % 7;
  const grid: string[] = [];
  for (let i = 0; i < 42; i++) {
    grid.push(toISODate(localDate(year, month, 1 - offset + i)));
  }
  return grid;
}

/** Format the month-year header label. */
export function formatMonthYear(
  year: number,
  month: number,
  locale = 'en',
  format: 'long' | 'short' = 'long',
): string {
  return formatSafe(
    formatter(locale, {
      month: format,
      year: 'numeric',
      calendar: 'gregory',
    } as Intl.DateTimeFormatOptions),
    localDate(year, month, 1),
  );
}

/** A month's name (0-based `month`) in the locale, as it stands alone ("March", "mars"). */
export function formatMonthName(
  month: number,
  locale?: string,
  format: 'long' | 'short' = 'long',
): string {
  try {
    return formatSafe(
      formatter(locale, { month: format, calendar: 'gregory' } as Intl.DateTimeFormatOptions),
      new Date(2026, month, 1),
    );
  } catch {
    return String(month + 1);
  }
}

/**
 * Two dates as one span, the locale's way (`formatRange`: "Oct – Nov 2026", ja
 * "2026年10月～11月"), with `fallback` joining the two formatted ends where the engine has no
 * `formatRange`.
 */
export function formatDateRange(
  start: Date,
  end: Date,
  locale: string | undefined,
  options: Intl.DateTimeFormatOptions,
  fallback = '{start} – {end}',
): string {
  const fmt = formatter(locale, {
    calendar: 'gregory',
    ...options,
  } as Intl.DateTimeFormatOptions) as Intl.DateTimeFormat & {
    formatRange?: (a: Date, b: Date) => string;
  };
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '';
  // `formatRange` is in every current engine but not yet in the TS lib this project targets.
  if (typeof fmt.formatRange === 'function') {
    try {
      return fmt.formatRange(start, end);
    } catch {
      // Fall through to the joined ends.
    }
  }
  return fallback.replace('{start}', fmt.format(start)).replace('{end}', fmt.format(end));
}

/**
 * Return weekday labels in display order (starting from firstDayOfWeek).
 * Jan 5 2025 = Sunday.
 */
export function getWeekdayLabels(
  firstDayOfWeek = 0,
  locale = 'en',
  format: 'narrow' | 'short' = 'narrow',
): Array<{ short: string; long: string }> {
  const shortFmt = formatter(locale, { weekday: format });
  const longFmt = formatter(locale, { weekday: 'long' });
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(2025, 0, 5 + ((firstDayOfWeek + i) % 7));
    return { short: shortFmt.format(date), long: longFmt.format(date) };
  });
}

/**
 * Full label for a day button, weekday first, in the locale's own order and words ("Monday,
 * March 16, 2026"; "lundi 16 mars 2026"): the weekday is what a grid cell's position says to
 * the eye, so the name says it too.
 */
export function formatDayAriaLabel(iso: string, locale = 'en'): string {
  return formatSafe(
    formatter(locale, { dateStyle: 'full', calendar: 'gregory' } as Intl.DateTimeFormatOptions),
    parseISODate(iso),
  );
}

/** Add/subtract calendar days from an ISO date string. */
export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso);
  return toISODate(localDate(d.getFullYear(), d.getMonth(), d.getDate() + days));
}

/** Add/subtract calendar months, clamping to the last day of the target month if needed. */
export function addMonths(iso: string, months: number): string {
  const d = parseISODate(iso);
  const target = localDate(d.getFullYear(), d.getMonth() + months, 1);
  const daysInTarget = localDate(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  const day = Math.min(d.getDate(), daysInTarget);
  return toISODate(localDate(target.getFullYear(), target.getMonth(), day));
}

/** Apply a token-based display format to an ISO date. Tokens: YYYY, YY, MM, DD. */
export function applyDateFormat(format: string, iso: string): string {
  const [y, m, d] = iso.split('-');
  return format.replace('YYYY', y).replace('YY', y.slice(2)).replace('MM', m).replace('DD', d);
}

/** Format an ISO date for display (uses Intl or a custom format string). */
export function formatDisplayDate(iso: string, locale = 'en', displayFormat?: string): string {
  if (!iso) return '';
  if (Number.isNaN(parseISODate(iso).getTime())) return '';
  if (displayFormat) return applyDateFormat(displayFormat, iso);
  return formatSafe(
    formatter(locale, { dateStyle: 'medium', calendar: 'gregory' } as Intl.DateTimeFormatOptions),
    parseISODate(iso),
  );
}

// ─── ISO Time helpers ────────────────────────────────────────────────────────

/** Parse "HH:mm" or "HH:mm:ss" into parts. */
export function parseISOTime(iso: string): { hours: number; minutes: number; seconds: number } {
  const parts = iso.split(':').map(Number);
  return { hours: parts[0] ?? 0, minutes: parts[1] ?? 0, seconds: parts[2] ?? 0 };
}

/** Assemble 24-hour parts back to an ISO time string. */
export function assembleISOTime(hours: number, minutes: number, seconds?: number): string {
  const h = String(hours).padStart(2, '0');
  const m = String(minutes).padStart(2, '0');
  if (seconds !== undefined) return `${h}:${m}:${String(seconds).padStart(2, '0')}`;
  return `${h}:${m}`;
}

/** Format an ISO time for display using Intl. */
export function formatDisplayTime(
  iso: string,
  locale = 'en',
  hourCycle: 12 | 24 = 24,
  showSeconds = false,
): string {
  if (!iso) return '';
  const { hours, minutes, seconds } = parseISOTime(iso);
  const date = new Date(2000, 0, 1, hours, minutes, seconds);
  const opts: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    hour12: hourCycle === 12,
  };
  if (showSeconds) opts.second = '2-digit';
  return formatSafe(formatter(locale, opts), date);
}

/** Convert a 24-hour value to a 12-hour display value (1–12). */
export function to12Hour(hour: number): number {
  if (hour === 0) return 12;
  if (hour > 12) return hour - 12;
  return hour;
}

/** Determine AM/PM from a 24-hour value. */
export function getPeriod(hour: number): 'AM' | 'PM' {
  return hour < 12 ? 'AM' : 'PM';
}

/** Convert a 12-hour value + period back to 24 hours. */
export function to24Hour(hour12: number, period: 'AM' | 'PM'): number {
  if (period === 'AM') return hour12 === 12 ? 0 : hour12;
  return hour12 === 12 ? 12 : hour12 + 12;
}

// ─── ISO Datetime helpers ────────────────────────────────────────────────────

/** Split "YYYY-MM-DDTHH:mm" into its date and time parts. */
export function parseISODatetime(iso: string): { date: string; time: string } {
  const idx = iso.indexOf('T');
  if (idx === -1) return { date: iso, time: '' };
  return { date: iso.slice(0, idx), time: iso.slice(idx + 1) };
}

/** Combine a date and time part into a full ISO datetime string. */
export function assembleISODatetime(date: string, time: string): string {
  return `${date}T${time}`;
}

/** Format an ISO datetime for display. */
export function formatDisplayDatetime(
  iso: string,
  locale = 'en',
  hourCycle: 12 | 24 = 24,
  showSeconds = false,
  displayFormat?: string,
): string {
  if (!iso) return '';
  const { date, time } = parseISODatetime(iso);
  const datePart = formatDisplayDate(date, locale, displayFormat);
  const timePart = formatDisplayTime(time, locale, hourCycle, showSeconds);
  return `${datePart} ${timePart}`;
}

// ─── Typed-text → ISO parsing (manual entry) ─────────────────────────────────
//
// `Intl` has no built-in string→Date parser (TC39 deliberately left `parse()`
// out of ECMA-402) — matching below is still done with our own regexes, but the
// regex shape (field order, separators, month names) is *derived* from
// `Intl.DateTimeFormat`/`formatToParts()` for the caller's own `locale` rather
// than either requiring an explicit `displayFormat` or guessing via
// `new Date(text)`. Plain numeric dates like "01/02/2026" are genuinely
// ambiguous (Jan 2 vs Feb 1) and every JS engine's native `Date` parser
// resolves that ambiguity to US month/day order regardless of locale — deriving
// the expected field order from the caller's own locale instead removes that
// silent-misinterpretation risk deterministically.

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Typed (or displayed) text as the parsers read it: every script's digits as ASCII, the
 * invisible direction marks `Intl` puts around `/` in Arabic and Hebrew dropped, and every
 * run of whitespace (`Intl` uses no-break and narrow no-break spaces) one plain space.
 */
function normalizeTyped(text: string): string {
  return normalizeSpacing(text).trim();
}

function normalizeSpacing(text: string): string {
  return toAsciiDigits(text)
    .replace(/[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/\s+/g, ' ');
}

/** A literal from `formatToParts`, normalized like typed text, matching any spacing. */
function literalPattern(value: string): string {
  return normalizeSpacing(value).split(' ').map(escapeRegExp).join('\\s*');
}

/** Reject a calendar date `Date` would otherwise silently roll over (e.g. Feb 30 -> Mar 2). */
function isValidCalendarDate(y: number, m: number, d: number): boolean {
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false;
  const dt = localDate(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function isValidTimeParts(h: number, m: number, s = 0): boolean {
  return (
    Number.isInteger(h) &&
    Number.isInteger(m) &&
    Number.isInteger(s) &&
    h >= 0 &&
    h <= 23 &&
    m >= 0 &&
    m <= 59 &&
    s >= 0 &&
    s <= 59
  );
}

type DateToken = 'YYYY' | 'YY' | 'MM' | 'DD';

const DATE_FORMAT_TOKENS: Array<{ token: DateToken; pattern: string }> = [
  { token: 'YYYY', pattern: '(\\d{4})' },
  { token: 'YY', pattern: '(\\d{2})' },
  { token: 'MM', pattern: '(\\d{1,2})' },
  { token: 'DD', pattern: '(\\d{1,2})' },
];

/** Turn an explicit "MM/DD/YYYY"-style displayFormat into a matching regex + field order. */
function buildDateFormatRegex(format: string): { regex: RegExp; order: DateToken[] } {
  const order: DateToken[] = [];
  let pattern = '';
  let i = 0;
  while (i < format.length) {
    const found = DATE_FORMAT_TOKENS.find((t) => format.startsWith(t.token, i));
    if (found) {
      order.push(found.token);
      pattern += found.pattern;
      i += found.token.length;
    } else {
      pattern += escapeRegExp(format[i]);
      i += 1;
    }
  }
  return { regex: new RegExp(`^${pattern}$`), order };
}

/** Extract {y, m, d} from a regex match given the field order used to build it. */
function extractDateParts(
  match: RegExpMatchArray,
  order: DateToken[],
): { y: number; m: number; d: number } | null {
  let y: number | undefined;
  let m: number | undefined;
  let d: number | undefined;
  order.forEach((token, idx) => {
    const raw = match[idx + 1];
    if (raw === undefined) return;
    // A two-digit year is the one within fifty years of today ("85" is 1985 in 2026).
    if (token === 'YYYY' || token === 'YY') y = expandShortYear(Number(raw), raw.length);
    else if (token === 'MM') m = Number(raw);
    else if (token === 'DD') d = Number(raw);
  });
  if (y === undefined || m === undefined || d === undefined) return null;
  return { y, m, d };
}

const localeDateShapeCache = new Map<string, { regex: RegExp; order: DateToken[] }>();

/** Derive the locale's own numeric date field order/separators via Intl, memoized per locale. */
function getLocaleDateShape(locale: string): { regex: RegExp; order: DateToken[] } {
  const cached = localeDateShapeCache.get(locale);
  if (cached) return cached;
  // Reference date deliberately has day (25) > 12 so it can never be mistaken for the month,
  // regardless of the locale's own field order.
  const parts = formatter(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    calendar: 'gregory',
  } as Intl.DateTimeFormatOptions).formatToParts(new Date(2026, 10, 25));
  const order: DateToken[] = [];
  let pattern = '';
  for (const part of parts) {
    if (part.type === 'year') {
      order.push('YYYY');
      pattern += '(\\d{4})';
    } else if (part.type === 'month') {
      order.push('MM');
      pattern += '(\\d{1,2})';
    } else if (part.type === 'day') {
      order.push('DD');
      pattern += '(\\d{1,2})';
    } else {
      pattern += escapeRegExp(part.value);
    }
  }
  const shape = { regex: new RegExp(`^${pattern}$`), order };
  localeDateShapeCache.set(locale, shape);
  return shape;
}

const localeMonthNamesCache = new Map<string, string[]>();

/** Locale-correct lowercased long month names (index 0 = January), memoized per locale. */
function getLocaleMonthNames(locale: string): string[] {
  const cached = localeMonthNamesCache.get(locale);
  if (cached) return cached;
  const fmt = formatter(locale, {
    month: 'long',
    calendar: 'gregory',
  } as Intl.DateTimeFormatOptions);
  const names = Array.from({ length: 12 }, (_, i) =>
    fmt.format(new Date(2026, i, 1)).toLowerCase(),
  );
  localeMonthNamesCache.set(locale, names);
  return names;
}

/** Parse free-form "23 August 2026" / "August 23, 2026" style text using locale month names. */
function parseFreeFormMonthDate(
  text: string,
  locale: string,
): { y: number; m: number; d: number } | null {
  const monthNames = getLocaleMonthNames(locale);
  const rawTokens = text.replace(/,/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (rawTokens.length !== 3) return null;
  const tokens = rawTokens.map((t) => t.replace(/^(\d{1,2})(st|nd|rd|th)$/i, '$1'));

  let monthIdx = -1;
  let day: number | undefined;
  let year: number | undefined;
  for (const tok of tokens) {
    if (/^\d{1,4}$/.test(tok)) {
      const n = Number(tok);
      if (tok.length === 4) year = n;
      else day = n;
    } else if (/^[\p{L}\p{M}]+\.?$/u.test(tok)) {
      const clean = tok.toLowerCase().replace(/\.$/, '');
      const idx = monthNames.findIndex((name) => name === clean || name.startsWith(clean));
      if (idx === -1) return null;
      monthIdx = idx;
    } else {
      return null;
    }
  }
  if (monthIdx === -1 || day === undefined || year === undefined) return null;
  return { y: year, m: monthIdx + 1, d: day };
}

/**
 * Parse free-typed text into an ISO date ("YYYY-MM-DD"), or null if unparseable/invalid.
 * Priority: explicit `displayFormat` > bare ISO > the given `locale`'s own numeric field
 * order/separators (via Intl) > locale-aware free-form month-name text. Never delegates to
 * a blind `new Date(text)` — every accepted shape is validated (rejects e.g. "2026-02-30",
 * which `Date` would otherwise silently roll over to March).
 */
/** A medium-date pattern: which capture group holds which field; a fixed month has none. */
interface MediumDateShape {
  regex: RegExp;
  order: Array<'y' | 'm' | 'd'>;
  month?: number;
}

const localeMediumDateCache = new Map<string, MediumDateShape[]>();

/**
 * The locale's own `dateStyle: 'medium'` text — exactly what `formatDisplayDate` shows — as
 * one pattern per month, memoized per locale: the month as the locale writes it in a date
 * (`nov.`, `нояб.`, `בנוב׳`, `thg 11`), the literals around it (` de `, ` г.`, `年`) and the
 * numeric day and year. One per month because a literal can depend on the month (Catalan
 * `de nov.` but `d’abr.`); a locale that writes the month as a number needs only one.
 */
function getLocaleMediumDateShapes(locale: string): MediumDateShape[] {
  const cached = localeMediumDateCache.get(locale);
  if (cached) return cached;
  let fmt: Intl.DateTimeFormat;
  try {
    fmt = new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      calendar: 'gregory',
    } as Intl.DateTimeFormatOptions);
  } catch {
    return [];
  }
  const shapes: MediumDateShape[] = [];
  const seen = new Set<string>();
  for (let m = 1; m <= 12; m++) {
    let pattern = '';
    const order: MediumDateShape['order'] = [];
    for (const part of fmt.formatToParts(new Date(2026, m - 1, 25))) {
      const value = normalizeTyped(part.value);
      if (part.type === 'day') {
        order.push('d');
        pattern += '(\\d{1,2})';
      } else if (part.type === 'year') {
        order.push('y');
        pattern += '(\\d{4})';
      } else if (part.type === 'month' && /^\d+$/.test(value)) {
        order.push('m');
        pattern += '(\\d{1,2})';
      } else pattern += literalPattern(part.value);
    }
    if (seen.has(pattern)) continue;
    seen.add(pattern);
    const month = order.includes('m') ? undefined : m;
    shapes.push({ regex: new RegExp(`^${pattern}$`, 'iu'), order, month });
  }
  localeMediumDateCache.set(locale, shapes);
  return shapes;
}

/** Read the locale's own medium date text back (see `getLocaleMediumDateShapes`). */
function parseLocaleMediumDate(
  text: string,
  locale: string,
): { y: number; m: number; d: number } | null {
  for (const { regex, order, month } of getLocaleMediumDateShapes(locale)) {
    const match = text.match(regex);
    if (!match) continue;
    const field = (f: 'y' | 'm' | 'd') => Number(match[order.indexOf(f) + 1]);
    return { y: field('y'), m: month ?? field('m'), d: field('d') };
  }
  return null;
}

export function parseTypedDate(
  text: string,
  opts: { displayFormat?: string; locale?: string } = {},
): string | null {
  const trimmed = normalizeTyped(text);
  if (!trimmed) return null;
  const locale = opts.locale ?? 'en';

  if (opts.displayFormat) {
    const { regex, order } = buildDateFormatRegex(opts.displayFormat);
    const match = trimmed.match(regex);
    if (match) {
      const parts = extractDateParts(match, order);
      if (parts && isValidCalendarDate(parts.y, parts.m, parts.d)) {
        return toISODate(localDate(parts.y, parts.m - 1, parts.d));
      }
    }
  }

  // Bare ISO, matched manually — never via `new Date()`, which parses a date-only ISO
  // string as UTC midnight and can shift a day in non-UTC time zones.
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (isValidCalendarDate(y, m, d)) return toISODate(localDate(y, m - 1, d));
  }

  const { regex: localeRegex, order: localeOrder } = getLocaleDateShape(locale);
  const localeMatch = trimmed.match(localeRegex);
  if (localeMatch) {
    const parts = extractDateParts(localeMatch, localeOrder);
    if (parts && isValidCalendarDate(parts.y, parts.m, parts.d)) {
      return toISODate(localDate(parts.y, parts.m - 1, parts.d));
    }
  }

  const medium = parseLocaleMediumDate(trimmed, locale);
  if (medium && isValidCalendarDate(medium.y, medium.m, medium.d)) {
    return toISODate(localDate(medium.y, medium.m - 1, medium.d));
  }

  const freeForm = parseFreeFormMonthDate(trimmed, locale);
  if (freeForm && isValidCalendarDate(freeForm.y, freeForm.m, freeForm.d)) {
    return toISODate(localDate(freeForm.y, freeForm.m - 1, freeForm.d));
  }

  return null;
}

interface LocaleTimeShape {
  regex: RegExp;
  hourGroup: number;
  minuteGroup: number;
  secondsGroup: number;
  meridiemGroup: number;
}

const localeTimeShapeCache = new Map<string, LocaleTimeShape>();

/** Derive the locale's own hour:minute[:second] field order/separators/meridiem placement. */
function getLocaleTimeShape(locale: string, hourCycle: 12 | 24): LocaleTimeShape {
  const key = `${locale}|${hourCycle}`;
  const cached = localeTimeShapeCache.get(key);
  if (cached) return cached;

  const parts = formatter(locale, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: hourCycle === 12,
  }).formatToParts(new Date(2000, 0, 1, 15, 30));

  let pattern = '';
  let groupIdx = 0;
  let hourGroup = -1;
  let minuteGroup = -1;
  let secondsGroup = -1;
  let meridiemGroup = -1;
  let sep = ':';
  let lastWasHour = false;

  for (const part of parts) {
    if (part.type === 'hour') {
      pattern += '(\\d{1,2})';
      groupIdx += 1;
      hourGroup = groupIdx;
      lastWasHour = true;
      continue;
    }
    if (part.type === 'literal') {
      if (lastWasHour) sep = normalizeTyped(part.value) || ' ';
      pattern += literalPattern(part.value);
      lastWasHour = false;
      continue;
    }
    if (part.type === 'minute') {
      pattern += '(\\d{2})';
      groupIdx += 1;
      minuteGroup = groupIdx;
      // Optional seconds, reusing the hour:minute separator convention — every locale that
      // shows seconds at all shows them immediately after minutes with the same separator.
      pattern += `(?:${escapeRegExp(sep)}(\\d{2}))?`;
      groupIdx += 1;
      secondsGroup = groupIdx;
      lastWasHour = false;
      continue;
    }
    if (part.type === 'dayPeriod') {
      // The locale's own AM/PM first — some are two words (`p. m.`) — then any one word.
      const { am, pm } = getLocaleMeridiemStrings(locale);
      pattern += `\\s*(${literalPattern(am)}|${literalPattern(pm)}|[^\\s\\d]+)`;
      groupIdx += 1;
      meridiemGroup = groupIdx;
      lastWasHour = false;
      continue;
    }
    lastWasHour = false;
  }

  const shape: LocaleTimeShape = {
    regex: new RegExp(`^${pattern}$`, 'iu'),
    hourGroup,
    minuteGroup,
    secondsGroup,
    meridiemGroup,
  };
  localeTimeShapeCache.set(key, shape);
  return shape;
}

const localeMeridiemCache = new Map<string, { am: string; pm: string }>();

/** The locale's own AM/PM strings, memoized per locale. */
function getLocaleMeridiemStrings(locale: string): { am: string; pm: string } {
  const cached = localeMeridiemCache.get(locale);
  if (cached) return cached;
  const fmt = formatter(locale, { hour: 'numeric', hour12: true });
  const am =
    fmt.formatToParts(new Date(2000, 0, 1, 9)).find((p) => p.type === 'dayPeriod')?.value ?? 'AM';
  const pm =
    fmt.formatToParts(new Date(2000, 0, 1, 21)).find((p) => p.type === 'dayPeriod')?.value ?? 'PM';
  const shape = { am, pm };
  localeMeridiemCache.set(locale, shape);
  return shape;
}

/**
 * Parse free-typed text into an ISO time ("HH:mm" or "HH:mm:ss"), or null if unparseable.
 * Tries the given `locale`'s own hour/minute/meridiem convention (via Intl) first, then a
 * fixed permissive `H:mm[:ss][ AM/PM]` pattern as a safety net — time has no dangerous
 * silent-misinterpretation failure mode the way ambiguous numeric dates do, so a looser
 * fallback here is safe. Never delegates to `new Date()`, which cannot parse a bare time
 * string at all (`new Date('3:45 PM')` is `Invalid Date`).
 */
export function parseTypedTime(
  text: string,
  opts: { hourCycle?: 12 | 24; locale?: string } = {},
): string | null {
  const trimmed = normalizeTyped(text);
  if (!trimmed) return null;
  const hourCycle = opts.hourCycle ?? 24;
  const locale = opts.locale ?? 'en';

  const { regex, hourGroup, minuteGroup, secondsGroup, meridiemGroup } = getLocaleTimeShape(
    locale,
    hourCycle,
  );
  const match = trimmed.match(regex);
  if (match) {
    let hour = Number(match[hourGroup]);
    const minute = Number(match[minuteGroup]);
    const seconds =
      secondsGroup !== -1 && match[secondsGroup] !== undefined
        ? Number(match[secondsGroup])
        : undefined;
    // Assume valid unless a meridiem group is present and fails to resolve — letters-only
    // comparison so punctuation variants ("P.M." vs the locale's own "PM") still match.
    let meridiemOk = true;
    if (meridiemGroup !== -1 && match[meridiemGroup]) {
      const { am, pm } = getLocaleMeridiemStrings(locale);
      const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}]/gu, '');
      const token = normalize(match[meridiemGroup]);
      if (token === normalize(pm)) hour = to24Hour(hour, 'PM');
      else if (token === normalize(am)) hour = to24Hour(hour, 'AM');
      else meridiemOk = false;
    }
    if (meridiemOk && isValidTimeParts(hour, minute, seconds ?? 0)) {
      return assembleISOTime(hour, minute, seconds);
    }
  }

  const fallbackMatch = trimmed.match(
    /^([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?\s*([AaPp]\.?[Mm]\.?)?$/,
  );
  if (fallbackMatch) {
    let hour = Number(fallbackMatch[1]);
    const minute = Number(fallbackMatch[2]);
    const seconds = fallbackMatch[3] !== undefined ? Number(fallbackMatch[3]) : undefined;
    const meridiem = fallbackMatch[4];
    if (meridiem) {
      if (hour < 1 || hour > 12) return null;
      hour = to24Hour(hour, /p/i.test(meridiem) ? 'PM' : 'AM');
    }
    if (isValidTimeParts(hour, minute, seconds ?? 0)) return assembleISOTime(hour, minute, seconds);
  }

  return null;
}

/**
 * Parse free-typed text into an ISO datetime ("YYYY-MM-DDTHH:mm[:ss]"), or null. Splits on a
 * literal ISO "T" or a trailing time-shaped suffix and parses each half with
 * `parseTypedDate`/`parseTypedTime` (both locale-aware) — no direct `new Date(text)`
 * fallback, since the date and time halves are each already handled deterministically.
 */
export function parseTypedDatetime(
  text: string,
  opts: { displayFormat?: string; hourCycle?: 12 | 24; locale?: string } = {},
): string | null {
  const trimmed = normalizeTyped(text);
  if (!trimmed) return null;

  const isoSplit = trimmed.match(/^(\d{4}-\d{2}-\d{2})T(.+)$/);
  if (isoSplit) {
    const datePart = parseTypedDate(isoSplit[1], opts);
    const timePart = parseTypedTime(isoSplit[2], opts);
    if (datePart && timePart) return assembleISODatetime(datePart, timePart);
  }

  const trailingTimeMatch = trimmed.match(
    /\s+([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?\s*([AaPp]\.?[Mm]\.?)?\s*$/,
  );
  if (trailingTimeMatch && trailingTimeMatch.index !== undefined) {
    const dateText = trimmed.slice(0, trailingTimeMatch.index).trim();
    const timeText = trailingTimeMatch[0].trim();
    const datePart = parseTypedDate(dateText, opts);
    const timePart = parseTypedTime(timeText, opts);
    if (datePart && timePart) return assembleISODatetime(datePart, timePart);
  }

  // The locale's own `${date} ${time}` (what `formatDisplayDatetime` shows), whatever its time
  // looks like (`10.30`, `오후 10:30`, `10:30 p. m.`): every space is a candidate split, the
  // last one first.
  for (let i = trimmed.lastIndexOf(' '); i > 0; i = trimmed.lastIndexOf(' ', i - 1)) {
    const datePart = parseTypedDate(trimmed.slice(0, i), opts);
    const timePart = datePart && parseTypedTime(trimmed.slice(i + 1), opts);
    if (datePart && timePart) return assembleISODatetime(datePart, timePart);
  }

  return null;
}

// ─── Availability ────────────────────────────────────────────────────────────

/** The limits a calendar day is ruled out by — `calendar`'s and the pickers' props. */
export interface DateLimits {
  minDate?: string;
  maxDate?: string;
  disabledDates?: string[];
  isDateUnavailable?: (date: string) => boolean;
}

/**
 * Whether an ISO date is ruled out: before `minDate`, after `maxDate`, listed in
 * `disabledDates`, or `isDateUnavailable` says so. One rule for the calendar's days and for a
 * date typed or entered in segments, so no entry path accepts a day the grid would not.
 */
export function isDateDisabled(iso: string, limits: DateLimits): boolean {
  if (limits.minDate && iso < limits.minDate) return true;
  if (limits.maxDate && iso > limits.maxDate) return true;
  if (limits.disabledDates?.includes(iso)) return true;
  if (limits.isDateUnavailable) {
    try {
      if (limits.isDateUnavailable(iso)) return true;
    } catch {
      // A throwing predicate rules nothing out rather than breaking the render.
    }
  }
  return false;
}
