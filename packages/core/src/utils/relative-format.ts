import { fillTemplate } from './format';
import { numberFormatter, pluralRules } from './intl';
import { resolveLocale } from './locale';
import { formatNumber } from './number-format';

/**
 * Relative and duration phrases — "3 minutes ago", "in 2 hours", "1 minute 20 seconds left" —
 * for `empty-tortilla-relative-time` and `empty-tortilla-timer mode="relative"`, with one
 * override model shared by both.
 *
 * The defaults are `Intl`: `Intl.RelativeTimeFormat` for a relative phrase (it knows "yesterday"
 * and "il y a 3 minutes"), `Intl.NumberFormat` `style: 'unit'` for a counted unit ("35 jours"),
 * `Intl.ListFormat` `type: 'unit'` to join two of them, `Intl.PluralRules` to pick a plural form.
 * `RelativeLabels` lets a consumer replace any of that per locale — the unit words in every
 * plural form the locale has (`one`, `two`, `few`, `many`, `other`, `zero`) and at every length
 * the page may select (`long` "3 minutes", `short` "3 min", `narrow` "3m"), the "ago" / "in" /
 * "now" / "left" / "overdue" templates — and whatever a locale entry leaves out, for the length
 * in use, falls back to `Intl` for the unit words and to the English defaults for the templates
 * that `Intl` has no equivalent of ("left", "overdue").
 */

/** The units a phrase can use, largest first. */
export type RelativeUnit = 'year' | 'month' | 'week' | 'day' | 'hour' | 'minute' | 'second';

/** Each unit's length in seconds, largest first. A month is 30 days, a year 365. */
export const RELATIVE_UNITS: ReadonlyArray<readonly [RelativeUnit, number]> = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['week', 604_800],
  ['day', 86_400],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
];

/** `Intl.PluralRules` categories. */
export type PluralForm = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';

export type UnitDisplay = 'long' | 'short' | 'narrow';

/**
 * A unit's words by plural form; `other` is required, the rest fall back to it. A word may
 * hold `{count}` to place the number itself (`'{count} h'`); without it the number goes first.
 */
export type UnitLabels = Partial<Record<PluralForm, string>> & { other: string };

/**
 * A unit's words per length — `long` "3 minutes", `short` "3 min", `narrow` "3m" — matching
 * the `unitStyle` / `unitDisplay` the page selects. A flat `UnitLabels` object is the `long`
 * form alone; a length the entry leaves out falls back to `Intl`'s own words for that length.
 */
export type StyledUnitLabels = UnitLabels | Partial<Record<UnitDisplay, UnitLabels>>;

/**
 * A template per length, or one string for every length (a template rarely depends on how
 * long the unit words are — `'{time} ago'` reads the same around "3 minutes" and "3 min").
 */
export type StyledTemplate = string | Partial<Record<UnitDisplay, string>>;

/** One locale's overrides. Every field is optional; a missing one keeps the default. */
export interface RelativeLocaleLabels {
  /** A past instant: `'{time} ago'`. */
  past?: StyledTemplate;
  /** A future instant: `'in {time}'`. */
  future?: StyledTemplate;
  /** Under half a second either way: `'now'`. */
  now?: StyledTemplate;
  /** Time until a deadline: `'{time} left'`. */
  left?: StyledTemplate;
  /** Time since a deadline passed: `'{time} overdue'`. */
  overdue?: StyledTemplate;
  /** Unit words by plural form, flat (`long`) or per length. */
  units?: Partial<Record<RelativeUnit, StyledUnitLabels>>;
}

/**
 * Overrides keyed by BCP 47 locale. A lookup tries the exact tag (`fr-CA`), then the language
 * alone (`fr`), then `'*'` for every locale — field by field, for the length in use.
 */
export type RelativeLabels = Record<string, RelativeLocaleLabels>;

/** The overrides that apply to one locale at one length: what `resolveLabels` returns. */
export interface ResolvedLabels {
  past?: string;
  future?: string;
  now?: string;
  left?: string;
  overdue?: string;
  units?: Partial<Record<RelativeUnit, UnitLabels>>;
}

const DEFAULTS: Required<Omit<ResolvedLabels, 'units'>> = {
  past: '{time} ago',
  future: 'in {time}',
  now: 'now',
  left: '{time} left',
  overdue: '{time} overdue',
};

const TEMPLATE_KEYS = ['past', 'future', 'now', 'left', 'overdue'] as const;
const UNIT_KEYS: RelativeUnit[] = ['year', 'month', 'week', 'day', 'hour', 'minute', 'second'];

function isFlatUnitLabels(value: StyledUnitLabels): value is UnitLabels {
  return typeof (value as UnitLabels).other === 'string';
}

/** A template for the length: a plain string serves every length. */
function templateFor(value: StyledTemplate | undefined, style: UnitDisplay): string | undefined {
  if (value === undefined) return undefined;
  return typeof value === 'string' ? value : value[style];
}

/** A unit's words for the length: a flat object is `long` only. */
function unitFor(value: StyledUnitLabels | undefined, style: UnitDisplay): UnitLabels | undefined {
  if (!value) return undefined;
  return isFlatUnitLabels(value) ? (style === 'long' ? value : undefined) : value[style];
}

/**
 * The overrides for a locale at a length (`long` by default), field by field: the exact tag,
 * then its language, then `'*'` — the first that names the field at that length wins, so a
 * `'*'` entry can hold the templates and `fr` only the unit words, and a `short` word left out
 * of `fr-CA` comes from `fr`. A length nobody names is not substituted by another length; it
 * falls to `Intl` (the unit words) or the English defaults (the templates) downstream.
 */
export function resolveLabels(
  labels: RelativeLabels | undefined,
  locale?: string,
  style: UnitDisplay = 'long',
): ResolvedLabels | undefined {
  if (!labels) return undefined;
  // Unset: the page's language (`<html lang>`), then the browser's. Components pass their
  // own resolved locale (`resolveLocale(host, locale)`), which also sees a `[lang]` ancestor.
  const tag = locale || resolveLocale(null);
  const language = tag.split(/[-_]/)[0];
  const entries = [
    labels[tag],
    labels[language] ?? labels[language.toLowerCase()],
    labels['*'],
  ].filter((e): e is RelativeLocaleLabels => Boolean(e));
  if (entries.length === 0) return undefined;
  const units: Partial<Record<RelativeUnit, UnitLabels>> = {};
  const out: ResolvedLabels = { units };
  for (const key of TEMPLATE_KEYS) {
    for (const entry of entries) {
      const value = templateFor(entry[key], style);
      if (value !== undefined) {
        out[key] = value;
        break;
      }
    }
  }
  for (const unit of UNIT_KEYS) {
    for (const entry of entries) {
      const words = unitFor(entry.units?.[unit], style);
      if (words) {
        units[unit] = words;
        break;
      }
    }
  }
  return out;
}

/** A component's `labels` prop, or the same as a JSON host attribute. */
export function parseLabels(raw: unknown): RelativeLabels | undefined {
  if (!raw) return undefined;
  if (typeof raw === 'object') return raw as RelativeLabels;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as RelativeLabels) : undefined;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

function pluralForm(count: number, locale?: string): PluralForm {
  try {
    return pluralRules(locale).select(count) as PluralForm;
  } catch {
    return count === 1 ? 'one' : 'other';
  }
}

/**
 * One `Intl.RelativeTimeFormat` / `Intl.ListFormat` per locale and options: building one costs
 * far more than using it, and a ticking face formats every second.
 */
const formatters = new Map<string, unknown>();
function cachedFormatter<T>(key: string, make: () => T): T {
  const hit = formatters.get(key) as T | undefined;
  if (hit) return hit;
  const made = make();
  if (formatters.size >= 200) formatters.clear();
  formatters.set(key, made);
  return made;
}

/**
 * A counted unit — "35 days", "1 minute", "3 h" — from the locale's override when it has one
 * for this unit, else `Intl.NumberFormat` `style: 'unit'`.
 */
export function formatUnit(
  count: number,
  unit: RelativeUnit,
  locale?: string,
  labels?: ResolvedLabels,
  unitDisplay: UnitDisplay = 'long',
): string {
  const number = formatNumber(count, locale);
  const words = labels?.units?.[unit];
  if (words) {
    const form = pluralForm(count, locale);
    const word = words[form] ?? words.other;
    return word.includes('{count}') ? fillTemplate(word, { count: number }) : `${number} ${word}`;
  }
  try {
    // `style: 'unit'` is ES2020; the lib typings in use do not list it, hence the cast.
    return numberFormatter(locale || undefined, {
      style: 'unit',
      unit,
      unitDisplay,
    } as unknown as Intl.NumberFormatOptions).format(count);
  } catch {
    return `${number} ${unit}${count === 1 ? '' : 's'}`;
  }
}

/** `Intl.RelativeTimeFormat` is typed here — the lib in use predates it. */
type RelativeTimeFormatCtor = new (
  locale?: string,
  options?: { numeric?: 'always' | 'auto'; style?: UnitDisplay },
) => { format(value: number, unit: RelativeUnit): string };

/**
 * A relative phrase for a signed count — negative in the past ("3 minutes ago"), positive ahead
 * ("in 3 minutes"), zero "now". With an override for the unit or a `past` / `future` / `now`
 * template, the phrase is built from those (always numeric); otherwise it is
 * `Intl.RelativeTimeFormat`'s, `numeric: 'auto'` giving the locale's idioms ("yesterday").
 */
export function formatRelative(
  value: number,
  unit: RelativeUnit,
  locale?: string,
  labels?: ResolvedLabels,
  options: { numeric?: 'always' | 'auto'; style?: UnitDisplay } = {},
): string {
  const overridden = labels && (labels.units?.[unit] || labels.past || labels.future || labels.now);
  if (overridden) {
    if (value === 0) return labels.now ?? DEFAULTS.now;
    const time = formatUnit(Math.abs(value), unit, locale, labels, options.style ?? 'long');
    return fillTemplate(
      value < 0 ? (labels.past ?? DEFAULTS.past) : (labels.future ?? DEFAULTS.future),
      {
        time,
      },
    );
  }
  try {
    const Ctor = (Intl as unknown as { RelativeTimeFormat?: RelativeTimeFormatCtor })
      .RelativeTimeFormat;
    if (!Ctor) throw new Error('no Intl.RelativeTimeFormat');
    const numeric = options.numeric ?? 'auto';
    const style = options.style ?? 'long';
    return cachedFormatter(
      `rtf|${locale ?? ''}|${numeric}|${style}`,
      () => new Ctor(locale || undefined, { numeric, style }),
    ).format(value, unit);
  } catch {
    if (value === 0) return DEFAULTS.now;
    const time = formatUnit(Math.abs(value), unit, locale, labels, options.style ?? 'long');
    return fillTemplate(value < 0 ? DEFAULTS.past : DEFAULTS.future, { time });
  }
}

/** One counted unit of a duration. */
export interface DurationPart {
  unit: RelativeUnit;
  count: number;
  /** The counted unit as text: "35 days". */
  text: string;
}

/**
 * A duration's largest units — up to `maxUnits` adjacent ones, two by default: 80 s is
 * "1 minute 20 seconds", 35 days and 4 hours is "35 days 4 hours", 35 whole days "35 days"
 * (a zero unit ends the run, so 3 days and 59 s is "3 days"; only weeks are skipped over) —
 * between `largest` (`day` by default: a deadline is counted in days, not in the 30-day months
 * a relative phrase rounds to) and `smallest`. A duration under one `smallest` is zero of it
 * ("0 seconds").
 */
export function durationParts(
  ms: number,
  options: { maxUnits?: number; largest?: RelativeUnit; smallest?: RelativeUnit } = {},
  locale?: string,
  labels?: ResolvedLabels,
  unitDisplay: UnitDisplay = 'long',
): DurationPart[] {
  const maxUnits = Math.max(1, options.maxUnits ?? 2);
  const smallest = options.smallest ?? 'second';
  const largest = options.largest ?? 'day';
  let rest = Math.max(0, Math.floor(ms / 1000));
  const parts: DurationPart[] = [];
  const from = RELATIVE_UNITS.findIndex(([u]) => u === largest);
  for (const [unit, seconds] of RELATIVE_UNITS.slice(from < 0 ? 0 : from)) {
    if (parts.length >= maxUnits) break;
    const count = Math.floor(rest / seconds);
    // Only units adjacent to the largest one ("3 days, 2 hours", never "3 days, 59 seconds");
    // weeks are skipped as usual in "1 month, 5 days".
    if (count === 0 && parts.length > 0 && unit !== 'week') break;
    if (count > 0) {
      parts.push({ unit, count, text: formatUnit(count, unit, locale, labels, unitDisplay) });
      rest -= count * seconds;
    }
    if (unit === smallest) break;
  }
  if (parts.length === 0) {
    parts.push({
      unit: smallest,
      count: 0,
      text: formatUnit(0, smallest, locale, labels, unitDisplay),
    });
  }
  return parts;
}

/** `Intl.ListFormat` is typed here — the lib in use predates it. */
type ListFormatCtor = new (
  locale?: string,
  options?: { type?: 'conjunction' | 'disjunction' | 'unit'; style?: UnitDisplay },
) => {
  format(items: string[]): string;
  formatToParts(items: string[]): Array<{ type: 'element' | 'literal'; value: string }>;
};

/**
 * Joins duration parts the way the locale lists units — "1 minute, 20 seconds" in English,
 * without the "and" of a sentence — as `element` / `literal` parts, so a face can wrap each unit
 * in its own span and keep the separators between them.
 */
export function joinDurationParts(
  texts: string[],
  locale?: string,
  style: UnitDisplay = 'long',
): Array<{ type: 'element' | 'literal'; value: string }> {
  if (texts.length <= 1) return texts.map((value) => ({ type: 'element' as const, value }));
  try {
    const Ctor = (Intl as unknown as { ListFormat?: ListFormatCtor }).ListFormat;
    if (!Ctor) throw new Error('no Intl.ListFormat');
    return cachedFormatter(
      `list|${locale ?? ''}|${style}`,
      () => new Ctor(locale || undefined, { type: 'unit', style }),
    ).formatToParts(texts);
  } catch {
    const out: Array<{ type: 'element' | 'literal'; value: string }> = [];
    texts.forEach((value, i) => {
      if (i > 0) out.push({ type: 'literal', value: ' ' });
      out.push({ type: 'element', value });
    });
    return out;
  }
}

/**
 * The `left` or `overdue` template split around its `{time}`: what comes before the duration
 * and what comes after, so a face can render the duration's units between them.
 */
export function deadlineTemplate(
  direction: 'left' | 'overdue',
  labels?: ResolvedLabels,
): { before: string; after: string } {
  const template = labels?.[direction] ?? DEFAULTS[direction];
  const i = template.indexOf('{time}');
  if (i < 0) return { before: template, after: '' };
  return { before: template.slice(0, i), after: template.slice(i + '{time}'.length) };
}

/** ISO 8601 duration (`PT1H2M3S`, `P35DT4H`) of a millisecond count, for `<time datetime>`. */
export function isoDuration(ms: number): string {
  let rest = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(rest / 86_400);
  rest -= d * 86_400;
  const h = Math.floor(rest / 3600);
  rest -= h * 3600;
  const m = Math.floor(rest / 60);
  const s = rest - m * 60;
  const time = `${h ? `${h}H` : ''}${m ? `${m}M` : ''}${s || (!d && !h && !m) ? `${s}S` : ''}`;
  return `P${d ? `${d}D` : ''}${time ? `T${time}` : ''}`;
}
