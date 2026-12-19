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
import { SrStatus } from '../../../utils/sr-status';
import { liveAttrs, type LiveMode } from '../../../utils/live';
import { fillTemplate } from '../../../utils/format';
import { parseLocalDate, resolveLocale } from '../../../utils/locale';
import {
  announcementDue,
  ClockFace,
  clockNow,
  clockParts,
  clockText,
  repeatableAnnouncement,
  type ClockPart,
} from '../../../utils/clock-face';
import {
  deadlineTemplate,
  durationParts,
  isoDuration,
  joinDurationParts,
  parseLabels,
  RELATIVE_UNITS,
  resolveLabels,
  type DurationPart,
  type RelativeLabels,
  type UnitDisplay,
} from '../../../utils/relative-format';

export type TimerMode = 'countdown' | 'relative';

/** The detail of `emptyTortillaTimerTick`. */
export interface TimerTickDetail {
  elapsed: number;
  remaining: number;
}

/** The milliseconds the shown parts add up to, so the machine `datetime` matches the face. */
function shownMs(parts: DurationPart[]): number {
  return parts.reduce(
    (sum, p) => sum + p.count * (RELATIVE_UNITS.find(([u]) => u === p.unit)?.[1] ?? 0) * 1000,
    0,
  );
}

/**
 * `empty-tortilla-timer` — a countdown: from a duration, or to a moment.
 * (A clock that counts up is `empty-tortilla-stopwatch`.)
 *
 * ## Model
 * `mode="countdown"` counts `duration` milliseconds down to zero as digits (`01:30`) and fires
 * `emptyTortillaTimerComplete` there. `mode="relative"` counts down to `datetime` (an ISO 8601
 * instant) in words — "35 days left", "1 minute, 20 seconds left", "30 seconds left": the two
 * largest non-zero units (`maxUnits`), days at most (a deadline is counted in days, not in
 * approximate months), each a counted unit in the locale's words (`Intl.NumberFormat`
 * `style: 'unit'`, `unitDisplay`) joined the way the locale lists units (`Intl.ListFormat`),
 * inside the `left` template. At the deadline `emptyTortillaTimerComplete` fires once and the face
 * turns to the `overdue` template ("2 minutes overdue") and keeps counting while `running`.
 * The tick lands exactly when the smallest shown unit changes — every second while seconds
 * show, every minute once they do not — so the face never lags.
 *
 * A clock that starts with the deadline already passed says so once: it announces the overdue
 * face and fires `emptyTortillaTimerComplete`, the same whichever way it started
 * (`autostart`, `running`, `start()`). Set `announceOverdueOnStart` to `false`
 * and it shows the overdue face and does neither — for deadlines that load already late, a list
 * of due dates. A start is `running` turning true (at load, later, after a pause) or a new
 * `datetime` given to a running clock. A clock that ran while its deadline was still ahead,
 * was paused, and is resumed after it has not started late: the deadline passed on its watch,
 * so it announces the overdue face and fires `emptyTortillaTimerComplete` whatever
 * `announceOverdueOnStart` says. Either way a deadline is dealt with once, until `reset()`:
 * pausing and resuming an overdue timer announces nothing more and fires nothing more.
 *
 * `running` starts and stops either mode (mutable and reflected: the component
 * sets it to `false` when a duration countdown completes); `start()`, `pause()` and `reset()` do
 * the same from script (`reset()` re-reads `datetime` in relative mode). The clock is wall time
 * (`performance.now()` / `Date.now()` deltas), so a long run does not drift and a throttled tab
 * catches up on the next tick; each tick is timed to the moment the face changes, measured from the
 * time left, so after a pause, a resume or a DOM move the face changes on time rather than up to a
 * second late, and the countdown completes when its time is up. `emptyTortillaTimerTick` fires on
 * every change of the face with the elapsed and remaining milliseconds.
 *
 * ## Words
 * `labels` replaces the words per locale, the same object `empty-tortilla-relative-time` takes:
 * an entry keyed by a BCP 47 tag (`fr-CA`, then `fr`, then `'*'`)
 * may hold the `left` (`'{time} left'`) and `overdue` (`'{time} overdue'`) templates and, under
 * `units`, each unit's word in every plural form the locale has — `one`, `two`, `few`, `many`,
 * `other` (and `zero`), picked with `Intl.PluralRules`, `{count}` placing the number — flat for
 * the `long` length or per length (`{ long, short, narrow }`) to follow `unitDisplay`; a template
 * may be a string or per length too. Whatever an entry leaves out, at the length in use, falls
 * back to `Intl` for the unit words and to the English template for "left" / "overdue", which
 * `Intl` has no equivalent of.
 *
 * ## Display and announcement
 * The face is a `<time role="timer">` with a machine-readable `datetime` (ISO 8601 duration of
 * what it shows) and one `unit` span per part — digits (`data-unit="hours"|"minutes"|"seconds"|
 * "milliseconds"`) in countdown mode, counted units (`data-unit="day"|"hour"|"minute"|"second"`)
 * in relative mode — with `separator` spans between them and, in relative mode, the template's
 * words around them. `role="timer"` is `aria-live="off"` by definition, so a screen reader is
 * never made to read every second; instead a live region announces the time every
 * `announceEvery` seconds (0 = never) through `announceTemplate`, and `completeLabel` at the end.
 * A tick that lands late (a throttled tab, a busy page) announces the time it finds rather than
 * skipping the announcement it stepped over. Past a relative deadline the announcement is the
 * face's own text — the `overdue` words, "2 minutes overdue" — not `announceTemplate`, whose
 * wording is about time that is left; a clock started past its deadline announces that text
 * straight away (`announceOverdueOnStart`).
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `displayClass`, `unitClass`, `separatorClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="timer"]`, `[data-part="display"|"unit"|"separator"]`,
 *   `[data-unit="hours"|"minutes"|"seconds"|"milliseconds"|"day"|"hour"|"minute"|"second"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="timer"][data-state="idle"|"running"|"paused"|"complete"]`,
 *   `[data-mode="countdown"|"relative"]`, `[data-part="display"][data-direction="left"|"overdue"]` (relative mode)
 *
 * The outer element (outer `<div>`) carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="timer"]` or the `empty-tortilla-timer` tag.
 * @part display - The `<time role="timer">` face
 * @part unit - One `<span>` per unit (`data-unit`)
 * @part separator - The `<span>` between units
 * @part status - Visually-hidden live region for the periodic and completion announcements
 */
@Component({
  tag: 'empty-tortilla-timer',
  shadow: false,
})
export class EmptyTortillaTimer {
  @Element() host!: HTMLElement;

  /** The countdown's next tick, timed to the next change of the face. */
  private interval?: ReturnType<typeof setTimeout>;
  private timeout?: ReturnType<typeof setTimeout>;
  /** Wall-clock stamp of the last start, and the elapsed accumulated before it. */
  private startedAt = 0;
  private elapsedBefore = 0;
  private everRan = false;
  private loaded = false;
  /** The clock was started and not stopped since; leaving the document does not stop it. */
  private clockOn = false;
  /** Relative mode: the deadline (ms) already dealt with — announced, or let pass in silence. */
  private settledDeadline?: number;
  /** Relative mode: the deadline (ms) the clock has run towards while it was still ahead. */
  private ranAheadOf?: number;

  // --- Props ---

  /** Count `duration` down as digits, or count down to `datetime` in words. */
  @Prop() mode: TimerMode = 'countdown';

  /** Countdown length in milliseconds. */
  @Prop() duration: number = 60_000;

  /**
   * `mode="relative"`: the deadline, as an ISO 8601 date-time (`2026-12-31T18:00`, or with a
   * zone). A date alone (`2026-12-31`) is local midnight at the start of that day.
   */
  @Prop() datetime?: string;

  /**
   * `mode="relative"`: words per locale, overriding `Intl` — `{ fr: { left: 'encore {time}',
   * units: { day: { one: 'jour', other: 'jours' } } } }`; per length with `units: { day: { long:
   * {…}, short: {…} } }` to follow `unitDisplay`. In HTML: a JSON attribute.
   */
  @Prop() labels?: RelativeLabels | string;

  /** `mode="relative"`: length of the unit words — `long` "35 days", `short` "35 days", `narrow` "35d" (English). */
  @Prop() unitDisplay: UnitDisplay = 'long';

  /** `mode="relative"`: how many units the face shows at most ("1 minute, 20 seconds" is two). */
  @Prop() maxUnits: number = 2;

  /** Whether the clock runs. Set by the component to `false` when a duration countdown completes. */
  @Prop({ mutable: true, reflect: true }) running: boolean = false;

  /** Start as soon as the component loads. */
  @Prop() autostart: boolean = false;

  /**
   * `mode="relative"`: what the timer does when its clock starts with the deadline already
   * passed, however it starts (`autostart`, `running`, `start()`). `true` (default):
   * it announces the overdue face once ("2 minutes overdue") and fires
   * `emptyTortillaTimerComplete` once. `false`: it shows the overdue face and does neither.
   * Read when the clock starts. A deadline that passes while the clock runs, or while it is
   * paused after running towards it, is always announced, and the `announceEvery`
   * announcements carry on either way.
   */
  @Prop() announceOverdueOnStart: boolean = true;

  /** Countdown mode: always show an hours unit, even under one hour. */
  @Prop() showHours: boolean = false;

  /** Countdown mode: show tenths of a second. */
  @Prop() showMilliseconds: boolean = false;

  /** Announce the time through the live region every N seconds; `0` never announces the time. */
  @Prop() announceEvery: number = 0;

  /** Announced when the countdown reaches zero (the duration, or the deadline). */
  @Prop() completeLabel: string = 'Time is up';

  /**
   * Template for the periodic announcement; `{time}` is the face's text (the duration alone in
   * relative mode). Not used past a relative deadline: the face's own text ("2 minutes overdue",
   * the `overdue` words of `labels`) is announced instead.
   */
  @Prop() announceTemplate: string = '{time} remaining';

  /** Accessible name of the face. */
  @Prop() label?: string;

  /**
   * BCP 47 locale for the digits, the unit words and the list separators. Unset: the closest
   * `lang` attribute, then the page's, then the browser's.
   */
  @Prop() locale?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<time>` face. */
  @Prop() displayClass?: string;

  /** CSS class(es) on each unit `<span>`. */
  @Prop() unitClass?: string;

  /** CSS class(es) on each separator `<span>`. */
  @Prop() separatorClass?: string;

  /**
   * How urgently a screen reader hears this timer's announcements (`announceEvery`, the time
   * running out): `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says
   * nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the ticking face itself: `'off'` (default, what
   * `role="timer"` means) is never read on its own, `'polite'` or `'assertive'` read every
   * change — every second. Prefer `announceEvery` with `live`.
   */
  @Prop() faceLive: LiveMode = 'off';

  // --- Events ---

  /** Every change of the face: each second in countdown mode, each change of the smallest shown unit in relative mode. */
  @Event() emptyTortillaTimerTick!: EventEmitter<TimerTickDetail>;

  /**
   * The countdown reached zero: the duration ran out, or the deadline passed. A relative timer
   * whose clock starts past its deadline fires it once at that start, unless
   * `announceOverdueOnStart` is `false`.
   */
  @Event() emptyTortillaTimerComplete!: EventEmitter<void>;

  /**
   * `running` changed after load, whoever changed it (`start()`, `pause()`, the prop, or the
   * countdown completing). `autostart` does not fire it.
   */
  @Event() emptyTortillaTimerChange!: EventEmitter<boolean>;

  @State() private elapsed = 0;
  @State() private complete = false;
  @State() private announcement = '';
  /** Relative mode: milliseconds to the deadline, negative once it has passed. */
  @State() private remaining = 0;

  componentWillLoad() {
    this.elapsed = 0;
    this.complete = false;
    this.announcement = '';
    // A mutable prop's class-field default is not applied on the first render under mock-doc:
    // settle it here.
    if (this.running === undefined) this.running = false;
    if (this.autostart) this.running = true;
    if (this.isRelative) this.readDeadline();
  }

  componentDidLoad() {
    this.loaded = true;
    // After the first render, so an announcement made at the start (a deadline already passed)
    // lands in a live region that is already there, and is read.
    if (this.running) this.startClock();
  }

  connectedCallback() {
    // A DOM move (a re-sorted list, a reorder item) disconnects and reconnects: the clock comes
    // back where it was — a countdown from the elapsed time `stopClock` kept, relative mode from
    // the deadline, re-read.
    if (this.loaded && this.running) this.startClock();
  }

  disconnectedCallback() {
    // Leaving the document stops the ticking, not the clock: back in, it carries on rather
    // than starts.
    const on = this.clockOn;
    this.stopClock();
    this.clockOn = on;
  }

  @Watch('running')
  onRunningChange(running: boolean) {
    // Before load (`autostart` in componentWillLoad) the clock starts in componentDidLoad
    // and no change event fires at load.
    if (!this.loaded) return;
    // The change first: a clock started past its deadline fires Complete, after "it runs".
    this.emptyTortillaTimerChange.emit(running);
    if (running) this.startClock();
    else this.stopClock();
  }

  @Watch('showMilliseconds')
  onPeriodChange() {
    // Tenths need the 100 ms tick (and stop needing it); re-time a running countdown in place.
    if (!this.interval) return;
    this.scheduleTick();
  }

  @Watch('duration')
  @Watch('mode')
  onConfigChange(_next: unknown, _previous: unknown, prop: string) {
    this.stopClock();
    if (prop === 'mode') this.settledDeadline = this.ranAheadOf = undefined;
    this.complete = false;
    this.elapsed = 0;
    this.elapsedBefore = 0;
    if (this.isRelative) this.readDeadline();
    if (this.running) this.startClock();
  }

  @Watch('datetime')
  @Watch('labels')
  @Watch('unitDisplay')
  @Watch('maxUnits')
  @Watch('locale')
  onDeadlineChange(_next: unknown, _previous: unknown, prop: string) {
    if (!this.isRelative) return;
    this.complete = false;
    this.readDeadline();
    if (this.running) {
      // A new deadline is a new countdown: one already passed is a clock started late. (Out
      // of the document, that start waits for the way back in.)
      if (prop === 'datetime') {
        if (this.host.isConnected) {
          this.noteAhead();
          this.settleDeadline(true);
        } else this.clockOn = false;
      }
      this.clearWake();
      this.scheduleWake();
    }
  }

  // --- Methods ---

  /** Start (or resume) the clock. */
  @Method()
  async start() {
    if (this.complete && !this.isRelative) await this.reset();
    this.running = true;
  }

  /** Stop the clock, keeping the elapsed time. */
  @Method()
  async pause() {
    this.running = false;
  }

  /**
   * Stop the clock and go back to the start. A countdown shows its full `duration` again and can
   * complete again. A relative timer counts to a fixed `datetime`, so there is no start to go
   * back to: it stops the clock (as `pause()` does), clears the completed state and re-reads
   * `datetime`. Started again past its deadline, it says so again (see
   * `announceOverdueOnStart`).
   */
  @Method()
  async reset() {
    this.stopClock();
    this.elapsed = 0;
    this.elapsedBefore = 0;
    this.complete = false;
    this.everRan = false;
    this.announcement = '';
    this.settledDeadline = undefined;
    this.ranAheadOf = undefined;
    if (this.isRelative) this.readDeadline();
    if (this.running) this.running = false;
  }

  // --- Clock ---

  private get isRelative(): boolean {
    return (this.mode ?? 'countdown') === 'relative';
  }

  /** Tenths need a faster tick; a second is otherwise plenty and cheaper. */
  private period(): number {
    return this.showMilliseconds ? 100 : 1000;
  }

  private startClock() {
    // A clock started on a detached element (a `running` change while it is out of the
    // document) would tick for good: `connectedCallback` starts it on the way back in.
    if (!this.host.isConnected) return;
    this.everRan = true;
    // A clock that comes back into the document carries on; anything else is a start.
    const starting = !this.clockOn;
    this.clockOn = true;
    if (this.isRelative) {
      this.clearWake();
      this.tickRelative(starting);
      return;
    }
    if (this.interval) return;
    if (this.complete) {
      this.elapsed = 0;
      this.complete = false;
    }
    this.elapsedBefore = this.elapsed;
    this.startedAt = clockNow();
    this.scheduleTick();
  }

  /**
   * The next tick, when the face next changes: the time left reaches a whole second (a tenth
   * with `showMilliseconds`). Timed from the time left, not from when the clock started, so a
   * resume after 900 ms changes the face 100 ms later, not a second later. A timer that fires
   * a little early finds the face unchanged and waits the rest.
   */
  private scheduleTick() {
    if (this.interval) clearTimeout(this.interval);
    this.interval = undefined;
    const total = this.duration ?? 60_000;
    const left = total - (this.elapsedBefore + (clockNow() - this.startedAt));
    const period = this.period();
    const wait = left <= 0 ? 0 : left % period || period;
    this.interval = setTimeout(this.tick, Math.max(1, Math.ceil(wait)));
  }

  private stopClock() {
    this.clockOn = false;
    this.clearWake();
    if (this.interval) {
      clearTimeout(this.interval);
      this.interval = undefined;
    }
    if (this.startedAt) {
      // The time run so far, not the last tick's: a DOM move or a pause between ticks would
      // otherwise drop up to a period each time (a list re-sorted every second froze the face).
      this.elapsed = Math.min(
        this.duration ?? 60_000,
        this.elapsedBefore + (clockNow() - this.startedAt),
      );
      this.elapsedBefore = this.elapsed;
      this.startedAt = 0;
    }
  }

  private announce(time: string) {
    this.setAnnouncement(fillTemplate(this.announceTemplate ?? '{time} remaining', { time }));
  }

  private setAnnouncement(text: string) {
    this.announcement = repeatableAnnouncement(this.announcement, text);
  }

  /** Whole seconds counted so far, as the face shows them (the time left rounds up). */
  private countedSeconds(elapsed: number, total: number): number {
    return Math.ceil(total / 1000) - Math.ceil(Math.max(0, total - elapsed) / 1000);
  }

  private tick = () => {
    this.interval = undefined;
    const raw = this.elapsedBefore + (clockNow() - this.startedAt);
    const total = this.duration ?? 60_000;
    const elapsed = Math.min(raw, total);
    const second = this.countedSeconds(elapsed, total);
    const secondBefore = this.countedSeconds(this.elapsed, total);
    this.elapsed = elapsed;
    if (second !== secondBefore) {
      this.emptyTortillaTimerTick.emit({ elapsed, remaining: Math.max(0, total - elapsed) });
      if (announcementDue(secondBefore, second, this.announceEvery ?? 0)) {
        this.announce(clockText(this.parts()));
      }
    }
    if (elapsed >= total) {
      this.stopClock();
      this.complete = true;
      this.setAnnouncement(this.completeLabel ?? 'Time is up');
      this.running = false;
      this.emptyTortillaTimerComplete.emit();
      return;
    }
    this.scheduleTick();
  };

  // --- Relative mode ---

  /** The deadline in ms: a date-only `datetime` is local midnight, never UTC midnight. */
  private deadline(): number {
    const raw = this.datetime ?? this.host.getAttribute('datetime') ?? '';
    const local = parseLocalDate(raw);
    const at = local ? local.getTime() : Date.parse(raw);
    return Number.isFinite(at) ? at : NaN;
  }

  /** The locale everything speaks: the prop, else the page's. */
  private get resolvedLocale(): string {
    return resolveLocale(this.host, this.locale);
  }

  /** Recompute the distance to the deadline; `complete` once it has passed. */
  private readDeadline() {
    const at = this.deadline();
    this.remaining = Number.isFinite(at) ? at - Date.now() : 0;
    if (Number.isFinite(at) && this.remaining <= 0) this.complete = true;
  }

  /** One look at the clock: `starting` when it is the clock's start, not a wake while it runs. */
  private tickRelative = (starting = false) => {
    this.timeout = undefined;
    const before = this.remaining;
    this.readDeadline();
    const remaining = this.remaining;
    const second = Math.floor(Math.abs(remaining) / 1000);
    const secondBefore = Math.floor(Math.abs(before) / 1000);
    if (second !== secondBefore) {
      this.emptyTortillaTimerTick.emit({
        elapsed: Math.max(0, -remaining),
        remaining: Math.max(0, remaining),
      });
      if (announcementDue(secondBefore, second, this.announceEvery ?? 0)) {
        // Past the deadline the template's "remaining" would be wrong: read the face instead.
        if (remaining < 0) this.setAnnouncement(this.overdueText());
        else {
          this.announce(
            this.relativeParts()
              .map((p) => p.text)
              .join(' '),
          );
        }
      }
    }
    this.noteAhead();
    this.settleDeadline(starting);
    this.scheduleWake();
  };

  /** The clock is running and its deadline is still ahead: a later pause cannot make it late. */
  private noteAhead() {
    if (this.remaining > 0) this.ranAheadOf = this.deadline();
  }

  /**
   * Deals with a passed deadline, once per deadline. Passed while the clock ran: `completeLabel`
   * and the Complete event, always. Passed while the clock was paused after running towards
   * it: the overdue face (the deadline is already behind when it resumes) and the event, always.
   * Already passed when the clock first started: the overdue face and the event, or neither, as
   * `announceOverdueOnStart` says. Keyed by the deadline itself, so a pause, a DOM move or a
   * change of words cannot repeat it and a new `datetime` gets its own.
   */
  private settleDeadline(starting: boolean) {
    const at = this.deadline();
    if (!this.complete || !Number.isFinite(at) || at === this.settledDeadline) return;
    this.settledDeadline = at;
    if (!starting) this.setAnnouncement(this.completeLabel ?? 'Time is up');
    else if (this.ranAheadOf === at || (this.announceOverdueOnStart ?? true)) {
      this.setAnnouncement(this.overdueText());
    } else return;
    this.emptyTortillaTimerComplete.emit();
  }

  /**
   * Milliseconds until the smallest shown unit changes: with seconds showing, the next second;
   * once only minutes (or larger) show, the next minute boundary. Never over an hour, never
   * under 50 ms.
   */
  private nextWakeIn(): number {
    if (!Number.isFinite(this.deadline())) return 0;
    const parts = this.relativeParts();
    const smallest = parts[parts.length - 1]?.unit ?? 'second';
    const step = (RELATIVE_UNITS.find(([u]) => u === smallest)?.[1] ?? 1) * 1000;
    const abs = Math.abs(this.remaining);
    const into = abs % step;
    // Before the deadline the distance shrinks to the boundary below; after it, grows to the one above.
    const wait = this.remaining > 0 ? (into === 0 ? step : into) : step - into;
    return Math.min(3_600_000, Math.max(50, wait + 10));
  }

  private scheduleWake() {
    this.clearWake();
    if (!this.running || !this.host.isConnected) return;
    const wait = this.nextWakeIn();
    if (wait <= 0) return;
    this.timeout = setTimeout(() => this.tickRelative(), wait);
  }

  private clearWake() {
    if (this.timeout) {
      clearTimeout(this.timeout);
      this.timeout = undefined;
    }
  }

  private relativeLabels() {
    return resolveLabels(
      parseLabels(this.labels ?? this.host.getAttribute('labels')),
      this.resolvedLocale,
      this.unitDisplay ?? 'long',
    );
  }

  private relativeParts(): DurationPart[] {
    return durationParts(
      Math.abs(this.remaining),
      { maxUnits: this.maxUnits ?? 2 },
      this.resolvedLocale,
      this.relativeLabels(),
      this.unitDisplay ?? 'long',
    );
  }

  /** The overdue face as one string, units listed the way the face lists them. */
  private overdueText(): string {
    const { before, after } = deadlineTemplate('overdue', this.relativeLabels());
    const joined = joinDurationParts(
      this.relativeParts().map((p) => p.text),
      this.resolvedLocale,
      this.unitDisplay ?? 'long',
    );
    return before + joined.map((piece) => piece.value).join('') + after;
  }

  // --- Face (countdown) ---

  /** The milliseconds the face shows: remaining for the countdown. */
  private shown(): number {
    return Math.max(0, (this.duration ?? 60_000) - this.elapsed);
  }

  private parts(): ClockPart[] {
    // A remaining time rounds up to the second it is in (see `ClockOptions.round`).
    return clockParts(this.shown(), {
      locale: this.resolvedLocale,
      showHours: this.showHours,
      showMilliseconds: this.showMilliseconds,
      round: 'ceil',
    });
  }

  private getState(): string {
    if (this.complete) return 'complete';
    if (this.running) return 'running';
    if (this.isRelative) return this.everRan ? 'paused' : 'idle';
    return this.elapsed > 0 ? 'paused' : 'idle';
  }

  private renderRelativeFace() {
    const parts = this.relativeParts();
    const direction = this.remaining < 0 ? 'overdue' : 'left';
    const { before, after } = deadlineTemplate(direction, this.relativeLabels());
    const joined = joinDurationParts(
      parts.map((p) => p.text),
      this.resolvedLocale,
      this.unitDisplay ?? 'long',
    );
    let i = 0;
    return (
      <time
        data-part="display"
        data-direction={direction}
        data-unit={parts[0]?.unit}
        class={this.displayClass}
        {...liveAttrs(this.faceLive, 'off', { role: 'timer' })}
        aria-label={this.label}
        dateTime={isoDuration(shownMs(parts))}
      >
        {before}
        {joined.map((piece) =>
          piece.type === 'literal' ? (
            // Not aria-hidden: the list literals (", ", " and ") are what keep "1 minute" and
            // "20 seconds" apart when the face is read.
            <span data-part="separator" class={this.separatorClass}>
              {piece.value}
            </span>
          ) : (
            <span data-part="unit" data-unit={parts[i++]?.unit} class={this.unitClass}>
              {piece.value}
            </span>
          ),
        )}
        {after}
      </time>
    );
  }

  render() {
    const parts = this.isRelative ? [] : this.parts();
    return (
      <div
        data-empty-tortilla-component-name="timer"
        data-state={this.getState()}
        data-mode={this.mode ?? 'countdown'}
        class={this.outerClass}
      >
        {this.isRelative ? (
          this.renderRelativeFace()
        ) : (
          <ClockFace
            live={this.faceLive}
            parts={parts}
            ms={this.shown()}
            label={this.label}
            displayClass={this.displayClass}
            unitClass={this.unitClass}
            separatorClass={this.separatorClass}
          />
        )}
        <SrStatus part="status" text={this.announcement} live={this.live} />
      </div>
    );
  }
}
