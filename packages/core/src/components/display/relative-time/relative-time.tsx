import {
  Component,
  Element,
  Event,
  EventEmitter,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import {
  formatRelative,
  parseLabels,
  RELATIVE_UNITS,
  resolveLabels,
  type RelativeLabels,
  type RelativeUnit,
} from '../../../utils/relative-format';
import type { TextVariant } from '../text/text';
import { dateTimeFormatter } from '../../../utils/intl';
import { parseLocalDate, resolveLocale } from '../../../utils/locale';
import { jsonProp } from '../../../utils/prop-value';
import { whileConnected } from '../../../utils/while-connected';

/** `Intl.RelativeTimeFormat` units, largest first, with each one's length in seconds. */
const UNITS = RELATIVE_UNITS;

export type RelativeDirection = 'past' | 'future' | 'now' | 'absolute';

/** What the face shows, as `emptyTortillaRelativeTimeChange` reports it. */
export interface RelativeTimeFace {
  /** The phrase shown. */
  text: string;
  /** The unit chosen (`absolute` past `absoluteAfter`). */
  unit: RelativeUnit | 'absolute';
  /** The signed count in that unit (negative in the past), `0` for the absolute date. */
  value: number;
  direction: RelativeDirection;
  /** Milliseconds from `datetime` to now: positive in the past, negative ahead. */
  distance: number;
}

/**
 * `empty-tortilla-relative-time` — "3 minutes ago", "yesterday", "in 2 hours": the distance
 * from an instant to now, as a phrase in the reader's language, kept current.
 *
 * ## Model
 * `datetime` is the instant (ISO 8601). The face is `Intl.RelativeTimeFormat` in the largest
 * unit the distance reaches — a second, minute, hour, day, week, month or year — with the count
 * rounded to the nearest whole unit (1 h 50 min reads "2 hours ago", not "1 hour ago"), in both
 * directions: the past ("3 minutes ago"), the future ("in 3 minutes") and, with `numeric="auto"`
 * (the default), the idioms the locale has for ±1 ("yesterday", "tomorrow", "last week", "now").
 * Past `absoluteAfter` seconds (a week by default) the phrase gives way to the absolute date,
 * formatted for the locale with `absoluteFormat`; the absolute date and time is always the
 * `title`, and the machine-readable instant the `<time datetime>`.
 *
 * `tick` (on by default) keeps the face current: the component sleeps until the exact
 * moment the phrase would change — the next second under a minute, the next half-minute
 * boundary under an hour, the next half-hour boundary in hours — rather than polling on a
 * period and lagging up to a period behind, and never more than an hour. A hidden document does
 * not tick; the face catches up when it is shown again. `tick="false"` freezes the face;
 * `refresh()` recomputes on demand. The component is no live region and announces nothing:
 * `emptyTortillaRelativeTimeChange` fires with the face — `{ text, unit, value, direction,
 * distance }` — whenever the phrase changes after load (not for the first face), so a composer
 * can announce it.
 *
 * ## Words
 * `labels` replaces the words per locale: an entry keyed by a BCP 47
 * tag (`fr-CA`, then `fr`, then `'*'` for every locale) may hold the `past` (`'{time} ago'`),
 * `future` (`'in {time}'`) and `now` templates and, under `units`, each unit's word in every
 * plural form the locale has — `one`, `two`, `few`, `many`, `other` (and `zero`), picked with
 * `Intl.PluralRules`; a word may place the number with `{count}`. Words come per length too —
 * `{ long: {…}, short: {…}, narrow: {…} }` to match `unitStyle` (a flat object is the `long`
 * form) — and a template may be a string for every length or one per length. Whatever an entry
 * leaves out, at the length in use, falls back to `Intl` (the unit words) or to the English
 * template. An overridden unit is always numeric ("1 day ago", not "yesterday").
 * `empty-tortilla-timer mode="relative"` takes the same object for its "left" / "overdue" faces.
 *
 * ## Composition
 * The phrase is an `empty-tortilla-text` (`variant`, `caption` by default, rendered as a `<span>`),
 * so a page's typography rules reach it through `[data-variant]`.
 *
 * ## Styling
 * - **Tailwind**: `outerClass` on the `<time>`, `textClass` on the phrase
 * - **CSS**: target `[data-empty-tortilla-component-name="relative-time"]`, then
 *   `[data-part="text"]` within it
 * - **State CSS**: `[data-empty-tortilla-component-name="relative-time"][data-direction="past"|"future"|"now"|"absolute"]`,
 *   `[data-unit="second"|"minute"|"hour"|"day"|"week"|"month"|"year"|"absolute"]`
 *
 * The outer element (the `<time>`) carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="relative-time"]` or the `empty-tortilla-relative-time` tag.
 * @part text - The phrase, an `empty-tortilla-text`
 */
@Component({
  tag: 'empty-tortilla-relative-time',
  shadow: false,
})
export class EmptyTortillaRelativeTime {
  @Element() host!: HTMLElement;

  private timeout?: ReturnType<typeof setTimeout>;
  private lastText: string | undefined;

  // --- Props ---

  /**
   * The instant, as an ISO 8601 date-time (`2026-09-27T12:00:00Z`). A date alone
   * (`2026-09-27`) is local midnight at the start of that day.
   */
  @Prop() datetime?: string;

  /**
   * BCP 47 locale for the phrase and the absolute date. Unset: the closest `lang` attribute,
   * then the page's, then the browser's.
   */
  @Prop() locale?: string;

  /** `auto` uses the locale's idioms for ±1 ("yesterday", "now"); `always` keeps the number ("1 day ago"). */
  @Prop() numeric: 'always' | 'auto' = 'auto';

  /** Length of the unit word: "3 minutes ago", "3 min. ago", "3m ago". */
  @Prop() unitStyle: 'long' | 'short' | 'narrow' = 'long';

  /**
   * Keep the face current as time passes; `false` freezes it at the last computation
   * (`refresh()` still works). Not a live region: the component announces nothing.
   */
  @Prop() tick: boolean = true;

  /** Past this many seconds either way the face shows the absolute date instead (a week). */
  @Prop() absoluteAfter: number = 604_800;

  /**
   * `Intl.DateTimeFormat` options for that absolute date (`{ dateStyle: 'medium' }`). In HTML:
   * a JSON attribute, `absolute-format='{"dateStyle":"long"}'`.
   */
  @Prop() absoluteFormat?: Intl.DateTimeFormatOptions | string;

  /** `variant` of the composed `empty-tortilla-text`. */
  @Prop() variant: TextVariant = 'caption';

  /**
   * Words per locale, overriding `Intl`: `{ fr: { past: 'il y a {time}', units: { day: { one:
   * 'jour', other: 'jours' } } } }`; per length with `units: { day: { long: {…}, short: {…} } }`
   * to follow `unitStyle`. In HTML: a JSON attribute.
   */
  @Prop() labels?: RelativeLabels | string;

  // --- Class props ---

  /** CSS class(es) on the outer `<time>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the phrase. */
  @Prop() textClass?: string;

  // --- Events ---

  /** The phrase changed: as time passes, or after a prop change. Not fired for the first face. */
  @Event() emptyTortillaRelativeTimeChange!: EventEmitter<RelativeTimeFace>;

  @State() private face: RelativeTimeFace = {
    text: '',
    unit: 'second',
    value: 0,
    direction: 'now',
    distance: 0,
  };

  // --- Lifecycle ---

  componentWillLoad() {
    this.face = this.compute();
  }

  componentDidLoad() {
    this.lastText = this.face.text;
    this.wiring.start();
  }

  connectedCallback() {
    // A re-sorted list moves its rows: catch up and keep ticking in the new place.
    if (this.wiring.resume()) this.update();
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  /** The tick and the visibility listener; re-armed after a DOM move. */
  private wiring = whileConnected(() => {
    if (typeof document !== 'undefined')
      document.addEventListener('visibilitychange', this.onVisibility);
    this.schedule();
    return () => {
      this.clear();
      if (typeof document !== 'undefined')
        document.removeEventListener('visibilitychange', this.onVisibility);
    };
  });

  @Watch('datetime')
  @Watch('locale')
  @Watch('numeric')
  @Watch('unitStyle')
  @Watch('absoluteAfter')
  @Watch('absoluteFormat')
  @Watch('labels')
  onConfigChange() {
    this.update();
    this.rearm();
  }

  @Watch('tick')
  onTickChange(tick: boolean) {
    if (tick) this.update();
    this.rearm();
  }

  // --- Methods ---

  /** Recompute the face now, whether or not it ticks (`tick`). */
  @Method()
  async refresh() {
    this.update();
    this.rearm();
  }

  // --- Private ---

  /**
   * Re-time the tick for the new props — only while wired: a tick armed on a detached element
   * is outside the wiring's teardown and would run for good. `resume()` re-arms on reconnect.
   */
  private rearm() {
    if (this.wiring.active) this.schedule();
  }

  private onVisibility = () => {
    if (typeof document !== 'undefined' && document.hidden) {
      this.clear();
    } else {
      // `tick="false"` is frozen at the last computation: coming back to the tab is not one.
      if (this.tick === false) return;
      this.update();
      this.schedule();
    }
  };

  /** The instant in ms: a date-only `datetime` is local midnight, never UTC midnight. */
  private instant(): number {
    const raw = this.datetime ?? this.host.getAttribute('datetime') ?? '';
    const local = parseLocalDate(raw);
    const at = local ? local.getTime() : Date.parse(raw);
    return Number.isFinite(at) ? at : NaN;
  }

  /** The locale the phrase speaks: the prop, else the page's. */
  private get resolvedLocale(): string {
    return resolveLocale(this.host, this.locale);
  }

  private absoluteText(at: number, withTime = false): string {
    const options =
      jsonProp<Intl.DateTimeFormatOptions>(this.absoluteFormat) ??
      ((withTime
        ? { dateStyle: 'medium', timeStyle: 'short' }
        : { dateStyle: 'medium' }) as unknown as Intl.DateTimeFormatOptions);
    try {
      return dateTimeFormatter(this.resolvedLocale, options).format(new Date(at));
    } catch {
      return new Date(at).toISOString();
    }
  }

  /** The absolute date and time, for `title`. */
  private titleText(): string | undefined {
    const at = this.instant();
    return Number.isFinite(at) ? this.absoluteText(at, true) : undefined;
  }

  private compute(): RelativeTimeFace {
    const at = this.instant();
    if (!Number.isFinite(at)) {
      return { text: '', unit: 'second', value: 0, direction: 'now', distance: 0 };
    }
    const distance = Date.now() - at;
    const abs = Math.abs(distance) / 1000;
    if (abs >= (this.absoluteAfter ?? 604_800)) {
      return {
        text: this.absoluteText(at),
        unit: 'absolute',
        value: 0,
        direction: 'absolute',
        distance,
      };
    }
    let [unit, seconds] = UNITS.find(([, s]) => abs >= s) ?? UNITS[UNITS.length - 1];
    let count = Math.round(abs / seconds);
    unit = unit as RelativeUnit;
    // A count that rounds up to a whole larger unit reads as that unit: 59.6 s is "1 minute
    // ago", not "60 seconds ago"; 23.6 h is "yesterday", not "24 hours ago".
    const larger = UNITS[UNITS.findIndex(([u]) => u === unit) - 1];
    if (larger && count * seconds >= larger[1]) {
      [unit, seconds] = larger;
      count = Math.max(1, Math.round(abs / seconds));
    }
    // Under half a second either way there is nothing to count: "now".
    const value = count === 0 ? 0 : distance > 0 ? -count : count;
    const direction: RelativeDirection = value === 0 ? 'now' : value < 0 ? 'past' : 'future';
    return { text: this.phrase(value, unit), unit, value, direction, distance };
  }

  private phrase(value: number, unit: RelativeUnit): string {
    const style = this.unitStyle ?? 'long';
    const labels = resolveLabels(
      parseLabels(this.labels ?? this.host.getAttribute('labels')),
      this.resolvedLocale,
      style,
    );
    return formatRelative(value, unit, this.resolvedLocale, labels, {
      numeric: this.numeric ?? 'auto',
      style,
    });
  }

  private update() {
    const face = this.compute();
    this.face = face;
    if (face.text !== this.lastText) {
      this.lastText = face.text;
      this.emptyTortillaRelativeTimeChange.emit(face);
    }
  }

  /**
   * Milliseconds until the phrase can change: the next rounding boundary of the current unit
   * (`k + ½` units away), the next unit's threshold, or the `absoluteAfter` switch — whichever
   * comes first in the direction time moves. Never over an hour.
   */
  private nextChangeIn(): number {
    const at = this.instant();
    if (!Number.isFinite(at)) return 0;
    const distance = Date.now() - at;
    const abs = Math.abs(distance) / 1000;
    const limit = this.absoluteAfter ?? 604_800;
    const growing = distance >= 0; // in the past, the distance grows; ahead, it shrinks to zero
    let next: number;
    if (abs >= limit) {
      // Showing the absolute date: in the past it stays; ahead it becomes relative at `limit`.
      if (growing) return 0;
      next = abs - limit;
    } else {
      const [, seconds] = UNITS.find(([, s]) => abs >= s) ?? UNITS[UNITS.length - 1];
      const k = Math.round(abs / seconds);
      if (growing) {
        const roundBoundary = (k + 0.5) * seconds;
        const larger = [...UNITS].reverse().find(([, s]) => s > abs);
        const unitBoundary = larger ? larger[1] : Infinity;
        next = Math.min(roundBoundary, unitBoundary, limit) - abs;
      } else {
        const roundBoundary = (k - 0.5) * seconds;
        // Below its own threshold the unit drops to the next smaller one.
        next = abs - Math.max(0, roundBoundary, abs >= seconds && seconds > 1 ? seconds : 0);
      }
    }
    // A small floor guards a boundary landed on exactly; the exact wake is what keeps it honest.
    return Math.min(3_600_000, Math.max(200, Math.ceil(next * 1000) + 10));
  }

  private schedule() {
    this.clear();
    if (this.tick === false) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const wait = this.nextChangeIn();
    if (wait <= 0) return;
    this.timeout = setTimeout(this.wake, wait);
  }

  private wake = () => {
    this.timeout = undefined;
    this.update();
    this.schedule();
  };

  private clear() {
    if (this.timeout) {
      clearTimeout(this.timeout);
      this.timeout = undefined;
    }
  }

  render() {
    const { text, unit, direction } = this.face;
    return (
      <time
        data-empty-tortilla-component-name="relative-time"
        data-unit={unit}
        data-direction={direction}
        class={this.outerClass}
        dateTime={this.datetime ?? this.host.getAttribute('datetime') ?? undefined}
        title={this.titleText()}
      >
        <empty-tortilla-text
          data-part="text"
          variant={this.variant ?? 'caption'}
          as="span"
          label={text}
          outerClass={this.textClass}
        ></empty-tortilla-text>
      </time>
    );
  }
}
