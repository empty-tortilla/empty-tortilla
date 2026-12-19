import { h, type FunctionalComponent } from '@stencil/core';
import { numberFormatter } from './intl';
import { formatNumber } from './number-format';
import { isoDuration } from './relative-format';
import { liveAttrs, type LiveMode } from './live';

/**
 * The digit clock face — `01:30`, `01:02:05`, `00:12.3` — shared by `empty-tortilla-timer`
 * (countdown mode) and `empty-tortilla-stopwatch`. The two carried their own copies of the
 * digit split, the face markup and the announcer padding and had already drifted (the timer
 * never re-timed its tick when tenths were turned on); this is the one implementation.
 */

/** One unit of the face: `hours`, `minutes`, `seconds` or `milliseconds` (tenths). */
export interface ClockPart {
  unit: 'hours' | 'minutes' | 'seconds' | 'milliseconds';
  text: string;
  /**
   * What goes between this part and the one before it: `:` between hours, minutes and seconds,
   * the locale's decimal separator before tenths (`00:12.3`, `00:12,3` in German). Unset reads
   * as those defaults.
   */
  separator?: string;
}

/** The locale's decimal separator: `.` in English, `,` in German. */
export function decimalSeparator(locale?: string): string {
  try {
    // `formatToParts` is ES2018; the lib this package compiles against is ES2017.
    const nf = numberFormatter(locale || undefined) as Intl.NumberFormat & {
      formatToParts(n: number): Array<{ type: string; value: string }>;
    };
    return nf.formatToParts(1.5).find((p) => p.type === 'decimal')?.value ?? '.';
  } catch {
    return '.';
  }
}

export interface ClockOptions {
  /** BCP 47 locale for the digits and the decimal separator; the browser's when unset. */
  locale?: string;
  /** Always show an hours unit, even under one hour. */
  showHours?: boolean;
  /** Show tenths of a second. */
  showMilliseconds?: boolean;
  /**
   * How a partial second shows without tenths: `floor` (elapsed time, the default) or `ceil`
   * (remaining time — 3.999 s is `00:04`, so a five-second countdown reads 5, 4, 3, 2, 1, 0 even
   * though a real interval fires a few ms late). With tenths showing the digits are exact and
   * always floor.
   */
  round?: 'floor' | 'ceil';
}

/** The face's units for `ms` milliseconds, each formatted for the locale. */
export function clockParts(ms: number, options: ClockOptions = {}): ClockPart[] {
  const { locale, showHours, showMilliseconds, round = 'floor' } = options;
  const totalSeconds =
    round === 'ceil' && !showMilliseconds ? Math.ceil(ms / 1000) : Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) =>
    formatNumber(n, locale, { minimumIntegerDigits: 2, useGrouping: false });
  const out: ClockPart[] = [];
  if (hours > 0 || showHours) out.push({ unit: 'hours', text: pad(hours) });
  out.push({ unit: 'minutes', text: pad(minutes) });
  out.push({ unit: 'seconds', text: pad(seconds) });
  if (showMilliseconds)
    out.push({
      unit: 'milliseconds',
      text: formatNumber(Math.floor((ms % 1000) / 100), locale, { useGrouping: false }),
      separator: decimalSeparator(locale),
    });
  return out;
}

/** What goes between a unit and the one before it: the decimal separator before tenths, `:` otherwise. */
function separatorBefore(part: ClockPart): string {
  return part.separator ?? (part.unit === 'milliseconds' ? '.' : ':');
}

/** The face as one string — `01:30`, `00:12.3` — for announcements and templates. */
export function clockText(parts: ClockPart[]): string {
  return parts.map((p, i) => (i > 0 ? separatorBefore(p) : '') + p.text).join('');
}

/**
 * A live region only speaks when its text changes: a phrase repeated verbatim ("35 days left"
 * every ten seconds, the same lap split twice) is padded with a zero-width space every other
 * time so it is read again. Returns the text to put in the region.
 */
export function repeatableAnnouncement(previous: string, text: string): string {
  return previous === text ? `${text}\u200B` : text;
}

/**
 * Whether the periodic announcement is due on a tick that moved the count of seconds from
 * `from` to `to` (up for an elapsed time, down for a time left): a multiple of `every` was
 * reached or passed on the way. Passed, not only reached: a tick that lands late — a busy main
 * thread, a throttled background tab, a laptop back from sleep — steps over the multiple, and
 * "is this second a multiple?" would then stay silent until the next one. `every` of 0 (or
 * less) never announces.
 */
export function announcementDue(from: number, to: number, every: number): boolean {
  if (!(every > 0)) return false;
  return to > from
    ? Math.floor(to / every) > Math.floor(from / every)
    : Math.ceil(to / every) < Math.ceil(from / every);
}

/** Wall-clock milliseconds for measuring a run: `performance.now()` where there is one. */
export function clockNow(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now();
}

/**
 * The `<time role="timer">` face: one `unit` span per part with `separator` spans between
 * them, and a machine-readable `datetime` (ISO 8601 duration of `ms`). The separators are *not*
 * `aria-hidden`: without them the face's text is bare digit groups (`1205` for 12:05), which
 * reads as a number, not a time, and disagrees with the announcement (`12:05 remaining`).
 * `role="timer"` is `aria-live="off"` by definition, so the face is never read every second;
 * the component's `faceLive` can say otherwise.
 */
export const ClockFace: FunctionalComponent<{
  parts: ClockPart[];
  /** The milliseconds the face shows, for `datetime`. */
  ms: number;
  /** Accessible name of the face. */
  label?: string;
  /** How urgently the face is read as it changes (see `utils/live.ts`); `off` by default. */
  live?: LiveMode;
  displayClass?: string;
  unitClass?: string;
  separatorClass?: string;
}> = ({ parts, ms, label, live, displayClass, unitClass, separatorClass }) => (
  <time
    data-part="display"
    class={displayClass}
    {...liveAttrs(live, 'off', { role: 'timer' })}
    aria-label={label}
    dateTime={isoDuration(ms)}
  >
    {parts.map((p, i) => [
      i > 0 && (
        <span data-part="separator" class={separatorClass}>
          {separatorBefore(p)}
        </span>
      ),
      <span data-part="unit" data-unit={p.unit} class={unitClass}>
        {p.text}
      </span>,
    ])}
  </time>
);
