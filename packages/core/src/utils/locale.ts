import { dateTimeFormatter, intlLocale } from './intl';

/**
 * The locale a component speaks, and what follows from it: the first day of the week, the
 * hour cycle, and how a date-only string is read.
 *
 * An unset `locale` prop means the page's language, not the browser's: a French page read in
 * an English browser shows French numbers and dates. `resolveLocale` is the one way to get it;
 * call it where the locale is used (a render), not once at load, so a `lang` set later is seen.
 */

/** `tag` as a canonical BCP 47 tag, or `undefined` when it is empty or not a valid tag. */
function canonical(tag: string | null | undefined): string | undefined {
  const t = tag?.trim();
  if (!t) return undefined;
  try {
    return Intl.getCanonicalLocales(t)[0];
  } catch {
    return undefined;
  }
}

/**
 * The locale for a component: its `locale` prop when set, else the `lang` of the closest
 * ancestor that has one (crossing shadow roots), else `<html lang>`, else the browser's
 * language, else `'en'`. Invalid or empty tags are skipped.
 *
 * ```ts
 * formatNumber(n, resolveLocale(this.host, this.locale));
 * ```
 */
export function resolveLocale(host: Element | null | undefined, locale?: string | null): string {
  const own = canonical(locale);
  if (own) return own;
  let node: Node | null | undefined = host;
  while (node) {
    if (node.nodeType === 1) {
      const found = canonical((node as Element).getAttribute('lang'));
      if (found) return found;
    }
    const parent: Node | null = node.parentNode;
    // Out of a shadow root: on to its host.
    node = parent && parent.nodeType === 11 ? (parent as ShadowRoot).host : parent;
  }
  const doc = typeof document !== 'undefined' ? canonical(document.documentElement?.lang) : '';
  if (doc) return doc;
  const nav = typeof navigator !== 'undefined' ? canonical(navigator.language) : '';
  return nav || 'en';
}

/** A locale's week: the day it starts on, the weekend, and the days a first week needs. */
export interface WeekInfo {
  /** The first day of the week, `0` (Sunday) to `6` (Saturday), as `Date.getDay()` counts. */
  firstDay: number;
  /** The weekend days, counted the same way. */
  weekend: number[];
  /** How many days of the new year the first week must hold (ISO 8601: 4). */
  minimalDays: number;
}

// CLDR's week data, for engines without `Intl.Locale` week info (Firefox). Regions not listed
// start on Monday, have a Saturday–Sunday weekend and a one-day first week.
const SUNDAY_FIRST = new Set(
  `AG AS BD BR BS BT BW BZ CA CN CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX
  MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW`.split(/\s+/),
);
const SATURDAY_FIRST = new Set('AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY'.split(' '));
const FRIDAY_FIRST = new Set(['MV']);
const FRI_SAT_WEEKEND = new Set('AE BH DZ EG IQ JO KW LY OM QA SA SD SY YE'.split(' '));
const SUNDAY_WEEKEND = new Set(['IN', 'UG']);
const FOUR_DAY_WEEK = new Set(
  `AD AN AT AX BE BG CH CZ DE DK EE ES FI FJ FO FR GB GF GG GI GP GR HU IE IM IS IT JE LI LT LU MC
  MQ NL NO PL RE RU SE SJ SK SM VA`.split(/\s+/),
);

function regionOf(locale: string): string | undefined {
  try {
    const loc = intlLocale(locale);
    return loc.region ?? loc.maximize().region;
  } catch {
    return undefined;
  }
}

/**
 * The locale's week (`Intl.Locale` week info, with CLDR's table where the engine has none).
 * For a calendar's `firstDayOfWeek` when the prop is unset:
 *
 * ```ts
 * const first = this.firstDayOfWeek ?? weekInfo(resolveLocale(this.host, this.locale)).firstDay;
 * ```
 */
export function weekInfo(locale: string): WeekInfo {
  try {
    const loc = intlLocale(locale);
    const info = loc.getWeekInfo?.() ?? loc.weekInfo;
    if (info && typeof info.firstDay === 'number') {
      // Intl counts Monday 1 … Sunday 7.
      return {
        firstDay: info.firstDay % 7,
        weekend: (info.weekend ?? [6, 7]).map((d) => d % 7),
        minimalDays: info.minimalDays ?? 1,
      };
    }
  } catch {
    // An invalid tag: the table below, with no region.
  }
  const region = regionOf(locale) ?? '';
  const firstDay = SUNDAY_FIRST.has(region)
    ? 0
    : SATURDAY_FIRST.has(region)
      ? 6
      : FRIDAY_FIRST.has(region)
        ? 5
        : 1;
  const weekend = FRI_SAT_WEEKEND.has(region)
    ? [5, 6]
    : SUNDAY_WEEKEND.has(region)
      ? [0]
      : region === 'AF'
        ? [4, 5]
        : region === 'IR'
          ? [5]
          : [6, 0];
  return { firstDay, weekend, minimalDays: FOUR_DAY_WEEK.has(region) ? 4 : 1 };
}

/**
 * Whether the locale writes times on a 12-hour (`en-US`: "3:00 PM") or 24-hour (`de`:
 * "15:00") clock, for a time picker's `hourCycle` when the prop is unset. `24` when the
 * engine cannot say.
 */
export function hourCycle(locale: string): 12 | 24 {
  try {
    const opts = dateTimeFormatter(locale, { hour: 'numeric' }).resolvedOptions() as {
      hourCycle?: string;
      hour12?: boolean;
    };
    if (opts.hourCycle) return opts.hourCycle === 'h11' || opts.hourCycle === 'h12' ? 12 : 24;
    if (typeof opts.hour12 === 'boolean') return opts.hour12 ? 12 : 24;
  } catch {
    // An invalid tag.
  }
  return 24;
}

const DATE_ONLY = /^(\d{4,})-(\d{2})-(\d{2})$/;

/**
 * A date as a `Date`. A date-only string (`2026-03-15`) is that day at local midnight — never
 * UTC midnight, which `new Date('2026-03-15')` gives and which shows as the 14th everywhere
 * west of Greenwich. A date-time string or a timestamp is read as the platform reads it. An
 * impossible date (`2026-02-30`), an empty value or anything unparseable is `null`.
 */
export function parseLocalDate(value: string | number | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : new Date(value);
  if (typeof value === 'number') return Number.isFinite(value) ? new Date(value) : null;
  const text = String(value).trim();
  const m = DATE_ONLY.exec(text);
  if (m) {
    const [y, mo, d] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
    const date = new Date(2000, mo, d);
    // setFullYear: `new Date(y, …)` reads years 0–99 as 1900–1999.
    date.setFullYear(y, mo, d);
    return date.getFullYear() === y && date.getMonth() === mo && date.getDate() === d ? date : null;
  }
  if (!/^\d{4,}-\d{2}-\d{2}T/.test(text)) return null;
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** A `Date`'s local calendar day as `YYYY-MM-DD` (the inverse of `parseLocalDate`). */
export function toLocalISODate(date: Date): string {
  const y = String(date.getFullYear()).padStart(4, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
