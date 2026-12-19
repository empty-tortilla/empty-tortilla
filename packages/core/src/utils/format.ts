import { pluralRules } from './intl';
import { formatNumber } from './number-format';

/**
 * Fills a `{token}` template — the shape every translatable string with structure takes in
 * this library (`'{column} moved to column {position} of {total}'`), so a consumer can reorder
 * the words for their language rather than concatenate fragments in ours.
 *
 * Unknown tokens are left as written, so a consumer's template with a token this component
 * does not fill is visible in the DOM rather than silently blank.
 */
export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

/** The plural categories of `Intl.PluralRules`. */
export type PluralCategory = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';

/**
 * A count text by plural form: `other` is required, the rest fall back to it. An `=N` key
 * matches that exact count first (`'=0': 'No results'`).
 */
export type PluralForms = { other: string } & Partial<Record<PluralCategory, string>> & {
    [exact: `=${number}`]: string;
  };

/**
 * A text that holds a count: one string for every count, or one per plural form
 * (`{ one: '{count} result', other: '{count} results' }`). In HTML the forms are a JSON
 * attribute: `results-label='{"one":"{count} result","other":"{count} results"}'`.
 */
export type CountTemplate = string | PluralForms;

function asForms(template: unknown): PluralForms | string | undefined {
  if (typeof template === 'string') {
    if (template.trim().startsWith('{"')) {
      try {
        const parsed = JSON.parse(template) as unknown;
        if (
          parsed &&
          typeof parsed === 'object' &&
          typeof (parsed as PluralForms).other === 'string'
        )
          return parsed as PluralForms;
      } catch {
        // Not JSON: a plain template that happens to start with a brace.
      }
    }
    return template;
  }
  if (
    template &&
    typeof template === 'object' &&
    typeof (template as PluralForms).other === 'string'
  )
    return template as PluralForms;
  return undefined;
}

/**
 * The form of `template` for `count` in `locale`: the `=N` exact match, then the locale's
 * plural category (`Intl.PluralRules`), then `other`. A string template is itself; `undefined`
 * (or an object without `other`) is `''`.
 */
export function pickPlural(
  template: CountTemplate | null | undefined,
  count: number,
  locale?: string,
): string {
  const forms = asForms(template);
  if (forms === undefined) return '';
  if (typeof forms === 'string') return forms;
  const exact = forms[`=${count}` as `=${number}`];
  if (typeof exact === 'string') return exact;
  let category: string;
  try {
    category = pluralRules(locale).select(count);
  } catch {
    category = count === 1 ? 'one' : 'other';
  }
  return forms[category as PluralCategory] ?? forms.other;
}

/**
 * A count text, filled: the plural form for `count`, with `{count}` as the count formatted
 * for `locale` (`Intl.NumberFormat`) and any other `values` as given.
 *
 * ```ts
 * formatCount(this.resultsLabel, n, resolveLocale(this.host, this.locale));
 * // { one: '{count} result', other: '{count} results' } → "1 result", "1,204 results"
 * ```
 */
export function formatCount(
  template: CountTemplate | null | undefined,
  count: number,
  locale?: string,
  values: Record<string, string | number> = {},
): string {
  return fillTemplate(pickPlural(template, count, locale), {
    count: formatNumber(count, locale),
    ...values,
  });
}
