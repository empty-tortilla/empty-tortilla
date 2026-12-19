/**
 * Cached `Intl` objects.
 *
 * Building an `Intl.NumberFormat` or `Intl.DateTimeFormat` costs about forty times as much as
 * using one, and components format per cell, per event and per render (a calendar month, a
 * scheduler week, a sorted table). One object per locale and options is enough: every getter
 * here returns the same instance for the same arguments.
 *
 * The constructors throw on a bad locale or bad options (`RangeError`); the getters do too, so
 * a caller that takes options from a prop wraps the call and falls back, as `formatNumber` does.
 * Only working objects are cached.
 */

/** The cache never grows past this; when it would, it starts again. */
const LIMIT = 500;
const cache = new Map<string, unknown>();

function cached<T>(
  kind: string,
  locale: string | undefined,
  options: object | undefined,
  make: () => T,
): T {
  const key = `${kind}|${locale ?? ''}|${options ? JSON.stringify(options) : ''}`;
  const hit = cache.get(key) as T | undefined;
  if (hit) return hit;
  const made = make();
  if (cache.size >= LIMIT) cache.clear();
  cache.set(key, made);
  return made;
}

/** A shared `Intl.NumberFormat`. An empty `locale` is the browser's. */
export function numberFormatter(
  locale?: string,
  options?: Intl.NumberFormatOptions,
): Intl.NumberFormat {
  const tag = locale || undefined;
  return cached('number', tag, options, () => new Intl.NumberFormat(tag, options));
}

/** A shared `Intl.DateTimeFormat`. An empty `locale` is the browser's. */
export function dateTimeFormatter(
  locale?: string,
  options?: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const tag = locale || undefined;
  return cached('date', tag, options, () => new Intl.DateTimeFormat(tag, options));
}

/**
 * `Intl.PluralRules` (ES2018) and `Intl.Locale` (ES2020), typed here: the lib this package
 * compiles against is ES2017.
 */
export interface PluralRulesLike {
  select(n: number): string;
}
export interface PluralRulesOptionsLike {
  type?: 'cardinal' | 'ordinal';
}
type PluralRulesCtor = new (locale?: string, options?: PluralRulesOptionsLike) => PluralRulesLike;

export interface LocaleLike {
  region?: string;
  maximize(): LocaleLike;
  getWeekInfo?(): { firstDay: number; weekend: number[]; minimalDays: number };
  weekInfo?: { firstDay: number; weekend: number[]; minimalDays: number };
}
type LocaleCtor = new (tag: string) => LocaleLike;

/** `new Intl.Locale(tag)`; throws on an invalid tag, or where the engine has no `Intl.Locale`. */
export function intlLocale(tag: string): LocaleLike {
  const Ctor = (Intl as unknown as { Locale?: LocaleCtor }).Locale;
  if (!Ctor) throw new TypeError('Intl.Locale is not supported');
  return new Ctor(tag);
}

/** A shared `Intl.PluralRules`. An empty `locale` is the browser's. */
export function pluralRules(locale?: string, options?: PluralRulesOptionsLike): PluralRulesLike {
  const tag = locale || undefined;
  return cached('plural', tag, options, () => {
    const Ctor = (Intl as unknown as { PluralRules?: PluralRulesCtor }).PluralRules;
    if (!Ctor) throw new TypeError('Intl.PluralRules is not supported');
    return new Ctor(tag, options);
  });
}

/** A shared `Intl.Collator`, for sorting and comparing text. An empty `locale` is the browser's. */
export function collator(locale?: string, options?: Intl.CollatorOptions): Intl.Collator {
  const tag = locale || undefined;
  return cached('collator', tag, options, () => new Intl.Collator(tag, options));
}

/** Empties the cache. For tests. */
export function clearIntlCache(): void {
  cache.clear();
}
