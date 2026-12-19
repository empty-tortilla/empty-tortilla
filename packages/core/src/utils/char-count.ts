import { fillTemplate, pickPlural, type CountTemplate } from './format';
import { formatNumber } from './number-format';

/**
 * The character count shown beside a text box with a soft limit — one unit, one over-limit
 * rule and one wording for every component that shows one (`text-field` and through it
 * `textarea`, and `chat-composer`'s rich mode, which has no text-field to count for it).
 *
 * Two copies of this used to disagree on the unit: one counted code points, the other UTF-16
 * code units, so six emoji under a `maxlength` of 10 read "6 / 10" in one place and "2 over the
 * limit" in the other, inside the same component.
 */

/**
 * Characters as the platform counts them for `maxlength` and `tooLong`: UTF-16 code units
 * (`String.length`), so an emoji outside the BMP counts two, exactly as a native field does.
 */
export function countUnits(text: string): number {
  return text.length;
}

/** Words: runs of non-space characters. */
export function countWords(text: string): number {
  return (text.match(/\S+/g) ?? []).length;
}

/** How far `count` is past `limit`; 0 when there is no limit or it is not reached. */
export function overBy(count: number, limit?: number): number {
  if (!limit) return 0;
  return Math.max(0, count - limit);
}

/** The wording of a count, every number formatted for `locale`. */
export interface CountTextOptions {
  count: number;
  /** The soft limit; without one the bare count shows. */
  limit?: number;
  /**
   * With a limit: `{count}` and `{max}`. Default `'{count} / {max}'`. A string, or one text
   * per plural form of the count (`{ one: '…', other: '…' }`).
   */
  countLabel?: CountTemplate;
  /**
   * Over the limit: `{over}` is how far. Default `'{over} over the limit'`. A string, or one
   * text per plural form of the excess (`{ one: '{over} character too many', other: … }`).
   */
  overLimitLabel?: CountTemplate;
  /** BCP 47 locale for the digits and the plural forms; the page's own when unset. */
  locale?: string;
}

/** "12 / 280", "3 over the limit", or the bare count when there is no limit. */
export function countText({
  count,
  limit,
  countLabel,
  overLimitLabel,
  locale,
}: CountTextOptions): string {
  const over = overBy(count, limit);
  if (over > 0) {
    return fillTemplate(pickPlural(overLimitLabel ?? '{over} over the limit', over, locale), {
      over: formatNumber(over, locale),
    });
  }
  const shown = formatNumber(count, locale);
  if (!limit) return shown;
  return fillTemplate(pickPlural(countLabel ?? '{count} / {max}', count, locale), {
    count: shown,
    max: formatNumber(limit, locale),
  });
}
