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
import { fillTemplate } from '../../../utils/format';
import { formatNumber } from '../../../utils/number-format';
import { resolveLocale } from '../../../utils/locale';
import {
  announcementDue,
  ClockFace,
  clockNow,
  clockParts,
  clockText,
  repeatableAnnouncement,
} from '../../../utils/clock-face';
import { type LiveMode } from '../../../utils/live';

/** The detail of `emptyTortillaStopwatchTick`. */
export interface StopwatchTickDetail {
  elapsed: number;
}

/** What `lap()` records and `emptyTortillaStopwatchLap` reports. */
export interface StopwatchLap {
  /** 1-based lap number. */
  index: number;
  /** Elapsed milliseconds at the lap. */
  elapsed: number;
  /** Milliseconds since the previous lap (or the start). */
  split: number;
}

/**
 * `empty-tortilla-stopwatch` — a clock that counts up from zero, ticking once a second (tenths
 * with `showMilliseconds`), with laps. For a countdown, use `empty-tortilla-timer`.
 *
 * ## Model
 * `running` starts and stops the clock (mutable and reflected); `start()`,
 * `pause()`, `reset()` and `lap()` do the same from script. The clock is wall time
 * (`performance.now()` deltas), so a long run does not drift and a throttled tab catches up on the
 * next tick; each tick is timed to the next whole second of elapsed time (tenth, with
 * `showMilliseconds`), so after a pause, a resume or a DOM move the face changes on time rather
 * than up to a second late. `emptyTortillaStopwatchTick` fires every second with the elapsed
 * milliseconds; `lap()` records the elapsed time and the split since the previous lap and fires
 * `emptyTortillaStopwatchLap` — the component keeps the list (`laps()`) and leaves rendering it to
 * the page.
 *
 * ## Display and announcement
 * The face is a `<time role="timer">` with a machine-readable `datetime` (ISO 8601 duration)
 * and one `unit` span per part — hours only when there are any (or `showHours`), minutes,
 * seconds, and `showMilliseconds` tenths — separated by `separator` spans. `role="timer"` is
 * `aria-live="off"` by definition, so a screen reader is never made to read every second;
 * instead a live region announces the time every `announceEvery` seconds (0 = never) through
 * `announceTemplate`, and each lap through `lapTemplate`. A tick that lands late (a throttled
 * tab, a busy page) announces the time it finds rather than skipping the announcement it
 * stepped over.
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `displayClass`, `unitClass`, `separatorClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="stopwatch"]`, `[data-part="display"|"unit"|"separator"]`,
 *   `[data-unit="hours"|"minutes"|"seconds"|"milliseconds"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="stopwatch"][data-state="idle"|"running"|"paused"]`
 *
 * The outer element (outer `<div>`) carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="stopwatch"]` or the `empty-tortilla-stopwatch` tag.
 * @part display - The `<time role="timer">` face
 * @part unit - One `<span>` per unit (`data-unit`)
 * @part separator - The `<span>` between units
 * @part status - Visually-hidden live region for the periodic and lap announcements
 */
@Component({
  tag: 'empty-tortilla-stopwatch',
  shadow: false,
})
export class EmptyTortillaStopwatch {
  @Element() host!: HTMLElement;

  /** The next tick, timed to the next change of the face. */
  private interval?: ReturnType<typeof setTimeout>;
  /** Wall-clock stamp of the last start, and the elapsed accumulated before it. */
  private startedAt = 0;
  private elapsedBefore = 0;
  private lapList: StopwatchLap[] = [];
  private loaded = false;

  // --- Props ---

  /** Whether the clock runs. */
  @Prop({ mutable: true, reflect: true }) running: boolean = false;

  /** Start as soon as the component loads. */
  @Prop() autostart: boolean = false;

  /** Always show an hours unit, even under one hour. */
  @Prop() showHours: boolean = false;

  /** Show tenths of a second. */
  @Prop() showMilliseconds: boolean = false;

  /** Announce the time through the live region every N seconds; `0` never announces the time. */
  @Prop() announceEvery: number = 0;

  /** Template for the periodic announcement; `{time}` is the face's text. */
  @Prop() announceTemplate: string = '{time} elapsed';

  /** Template announced on `lap()`; `{index}` the lap number, `{time}` the elapsed time, `{split}` the split. */
  @Prop() lapTemplate: string = 'Lap {index}: {split}';

  /** Accessible name of the face. */
  @Prop() label?: string;

  /**
   * BCP 47 locale for the digits (a numbering system other than 0–9 shows as such) and the
   * decimal separator before tenths. Unset: the closest `lang` attribute, then the page's, then
   * the browser's.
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
   * How urgently a screen reader hears this component's announcements: `'polite'` (default)
   * waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the running face itself: `'off'` (default, what
   * `role="timer"` means) is never read on its own, `'polite'` or `'assertive'` read every
   * change. Prefer `announceEvery` with `live`.
   */
  @Prop() faceLive: LiveMode = 'off';

  // --- Events ---

  /** Every second while running, with the elapsed milliseconds. */
  @Event() emptyTortillaStopwatchTick!: EventEmitter<StopwatchTickDetail>;

  /**
   * `running` changed after load, whoever changed it (`start()`, `pause()`, the prop).
   * `autostart` fires nothing.
   */
  @Event() emptyTortillaStopwatchChange!: EventEmitter<boolean>;

  /** `lap()` recorded a lap. */
  @Event() emptyTortillaStopwatchLap!: EventEmitter<StopwatchLap>;

  @State() private elapsed = 0;
  @State() private announcement = '';

  componentWillLoad() {
    this.elapsed = 0;
    this.announcement = '';
    // A mutable prop's class-field default is not applied on the first render under mock-doc:
    // settle it here.
    if (this.running === undefined) this.running = false;
    if (this.autostart) this.running = true;
  }

  componentDidLoad() {
    this.loaded = true;
    if (this.running) this.startClock();
  }

  connectedCallback() {
    // A DOM move (a keyed re-order) disconnects and reconnects: the clock carries on from the
    // elapsed time `stopClock` kept.
    if (this.loaded && this.running) this.startClock();
  }

  disconnectedCallback() {
    this.stopClock();
  }

  @Watch('running')
  onRunningChange(running: boolean) {
    // Before load (`autostart`) the clock starts in componentDidLoad: no event at load.
    if (!this.loaded) return;
    if (running) this.startClock();
    else this.stopClock();
    this.emptyTortillaStopwatchChange.emit(running);
  }

  @Watch('showMilliseconds')
  onPeriodChange() {
    if (!this.interval) return;
    this.stopClock();
    this.startClock();
  }

  // --- Methods ---

  /** Start (or resume) the clock. */
  @Method()
  async start() {
    this.running = true;
  }

  /** Stop the clock, keeping the elapsed time. */
  @Method()
  async pause() {
    this.running = false;
  }

  /** Stop the clock, go back to zero and forget the laps. */
  @Method()
  async reset() {
    this.stopClock();
    this.elapsed = 0;
    this.elapsedBefore = 0;
    this.lapList = [];
    this.announcement = '';
    if (this.running) this.running = false;
  }

  /** Record a lap at the current elapsed time; returns it. */
  @Method()
  async lap(): Promise<StopwatchLap> {
    const at = this.currentElapsed();
    const previous = this.lapList[this.lapList.length - 1]?.elapsed ?? 0;
    const lap: StopwatchLap = { index: this.lapList.length + 1, elapsed: at, split: at - previous };
    this.lapList = [...this.lapList, lap];
    this.setAnnouncement(
      fillTemplate(this.lapTemplate ?? 'Lap {index}: {split}', {
        index: formatNumber(lap.index, this.resolvedLocale),
        time: this.faceTextFor(at),
        split: this.faceTextFor(lap.split),
      }),
    );
    this.emptyTortillaStopwatchLap.emit(lap);
    return lap;
  }

  /** The laps recorded since the last `reset()`. */
  @Method()
  async laps(): Promise<StopwatchLap[]> {
    return [...this.lapList];
  }

  // --- Clock ---

  private currentElapsed(): number {
    return this.startedAt ? this.elapsedBefore + (clockNow() - this.startedAt) : this.elapsed;
  }

  private startClock() {
    // Never on a detached element (a `running` change while it is out of the document): it
    // would tick for good. `connectedCallback` starts it on the way back in.
    if (this.interval || !this.host.isConnected) return;
    this.elapsedBefore = this.elapsed;
    this.startedAt = clockNow();
    this.scheduleTick();
  }

  /**
   * The next tick, when the elapsed time reaches the next whole second (tenth, with
   * `showMilliseconds`): timed from the elapsed time, not from the start, so a resume at 0.9 s
   * shows 1 s 100 ms later. A timer that fires a little early finds the face unchanged and
   * waits the rest.
   */
  private scheduleTick() {
    if (this.interval) clearTimeout(this.interval);
    // Tenths need a faster tick; a second is otherwise plenty and cheaper.
    const period = this.showMilliseconds ? 100 : 1000;
    const wait = period - (this.currentElapsed() % period);
    this.interval = setTimeout(this.tick, Math.max(1, Math.ceil(wait)));
  }

  private stopClock() {
    if (this.interval) {
      clearTimeout(this.interval);
      this.interval = undefined;
    }
    if (this.startedAt) {
      this.elapsed = this.currentElapsed();
      this.elapsedBefore = this.elapsed;
      this.startedAt = 0;
    }
  }

  private tick = () => {
    this.interval = undefined;
    const ms = this.elapsedBefore + (clockNow() - this.startedAt);
    const second = Math.floor(ms / 1000);
    const secondBefore = Math.floor(this.elapsed / 1000);
    this.elapsed = ms;
    if (second !== secondBefore) {
      this.emptyTortillaStopwatchTick.emit({ elapsed: ms });
      if (announcementDue(secondBefore, second, this.announceEvery ?? 0)) {
        this.setAnnouncement(
          fillTemplate(this.announceTemplate ?? '{time} elapsed', { time: this.faceTextFor(ms) }),
        );
      }
    }
    this.scheduleTick();
  };

  /** The locale the face speaks: the prop, else the page's. */
  private get resolvedLocale(): string {
    return resolveLocale(this.host, this.locale);
  }

  private setAnnouncement(text: string) {
    this.announcement = repeatableAnnouncement(this.announcement, text);
  }

  // --- Face ---

  private partsFor(ms: number) {
    return clockParts(ms, {
      locale: this.resolvedLocale,
      showHours: this.showHours,
      showMilliseconds: this.showMilliseconds,
    });
  }

  private faceTextFor(ms: number): string {
    return clockText(this.partsFor(ms));
  }

  private getState(): string {
    if (this.running) return 'running';
    return this.elapsed > 0 ? 'paused' : 'idle';
  }

  render() {
    const parts = this.partsFor(this.elapsed);
    return (
      <div
        data-empty-tortilla-component-name="stopwatch"
        data-state={this.getState()}
        class={this.outerClass}
      >
        <ClockFace
          live={this.faceLive}
          parts={parts}
          ms={this.elapsed}
          label={this.label}
          displayClass={this.displayClass}
          unitClass={this.unitClass}
          separatorClass={this.separatorClass}
        />
        <SrStatus live={this.live} part="status" text={this.announcement} />
      </div>
    );
  }
}
