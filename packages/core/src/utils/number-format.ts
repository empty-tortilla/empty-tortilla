import { numberFormatter } from './intl';

/**
 * One number formatter for every component that shows a figure — the slider's and knob's
 * value text, the meter's readout, page numbers, a file size, the timer's digits.
 *
 * Every user-visible string in this library is a prop with an inline default;
 * a number rendered with `String()` is the same problem one level down: `1234.5` reads as
 * `1,234.5` in one locale and `1.234,5` in another, and a numbering system that is not Western
 * Arabic never appears at all. `Intl.NumberFormat` knows all of that; this wrapper adds what
 * components need around it — a `locale` that may be unset (the browser's, then: pass
 * `resolveLocale(this.host, this.locale)` from `utils/locale` for the page's), a fallback when
 * the options are invalid, so a bad `numberFormat` prop never throws in a render, and one
 * cached formatter per locale and options (`utils/intl`).
 *
 * The `statistic` and `rolling-number` components format the same way; `data-table` cells go
 * through `toLocaleString(locale)` for the same reason.
 */
export function formatNumber(
  value: number,
  locale?: string,
  options?: Intl.NumberFormatOptions,
): string {
  if (!Number.isFinite(value)) return String(value);
  try {
    return numberFormatter(locale, options).format(value);
  } catch {
    return String(value);
  }
}

/**
 * A byte count as a size with a unit — `1.2 MB`, `840 kB` — in the locale's own words and
 * digits (`Intl` `style: 'unit'`); `options` override the fraction digits.
 */
export function formatBytes(
  bytes: number,
  locale?: string,
  options?: Intl.NumberFormatOptions,
): string {
  const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'] as const;
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  // `style: 'unit'` is ES2020; the lib typings in use do not list it, hence the cast. A byte
  // count reads "512 bytes" (long form) — Intl's short form is the singular "512 byte".
  return formatNumber(n, locale, {
    style: 'unit',
    unit: units[i],
    unitDisplay: i === 0 ? 'long' : 'short',
    maximumFractionDigits: i === 0 ? 0 : 1,
    ...options,
  } as unknown as Intl.NumberFormatOptions);
}

/**
 * Every decimal digit in `text`, in any script, as its ASCII digit (`٢٠٢٦` → `2026`, `１` →
 * `1`, `२` → `2`); everything else is left as it is. Unicode keeps each script's decimal
 * digits as ten consecutive code points starting at zero, so a digit's value is how far it
 * sits into its run. The inverse of what `formatNumber` does to a figure in such a locale:
 * text a component printed through `Intl` can be read back.
 */
export function toAsciiDigits(text: string): string {
  return text.replace(/\p{Nd}/gu, (ch) => {
    if (ch >= '0' && ch <= '9') return ch;
    const cp = ch.codePointAt(0) ?? 0;
    let run = 0;
    while (/^\p{Nd}$/u.test(String.fromCodePoint(cp - run - 1))) run += 1;
    return String(run % 10);
  });
}
