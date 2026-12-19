import {
  Component,
  Element,
  Event,
  EventEmitter,
  Prop,
  State,
  Watch,
  forceUpdate,
  h,
} from '@stencil/core';
import {
  adoptHostAria,
  commitChange,
  controlState,
  formControl,
  joinIds,
  watchHostWrites,
} from '../../../utils/form-control';
import { startPointerDrag } from '../../../utils/drag';
import { fillTemplate } from '../../../utils/format';
import { formatNumber } from '../../../utils/number-format';
import { uniqueId } from '../../../utils/id';
import { liveAttrs, type LiveMode } from '../../../utils/live';
import { resolveLocale } from '../../../utils/locale';
import { jsonProp } from '../../../utils/prop-value';
import { hasSlotContent } from '../../../utils/slots';
import { clampTo, rangeKeyMove, roundToPrecision, snapToStep } from '../../../utils/range-value';

/**
 * `empty-tortilla-knob` — a rotary dial for a numeric value.
 *
 * ## Model
 * The same value model as `empty-tortilla-slider` (`min`, `max`, `step`, `value`/`defaultValue`,
 * `emptyTortillaKnobInput` while turning, `emptyTortillaKnobChange` on release) on a dial: the value
 * maps onto an arc from `startAngle` sweeping `sweep` degrees clockwise (the default, −135° to
 * +135°, is the usual seven-o'clock-to-five-o'clock knob). The dial is a `role="slider"`
 * element with `aria-valuemin/max/now/text`, one tab stop, and the slider's own keys: arrows step (Up/Right up, Down/Left down — a dial has no writing
 * direction), Shift+Arrow and Page Up/Down one `largeStep` (ten steps unless set), Home/End to
 * the ends; a key that moves the value commits it, and Alt/Ctrl/Meta combinations are left to
 * the browser. A primary-button pointer drag turns it: the angle from the dial's centre to the
 * pointer, snapped to `step`. The drag follows the pointer's turn rather than its absolute
 * angle, so a drag past either end stays at that end — however far, and however many times,
 * it carries on round — and moves again once the pointer comes back across that end onto the
 * arc.
 *
 * ## Value and form
 * A turn writes `value` and fires `emptyTortillaKnobInput` with the number; the commit (pointer
 * release, or any key that moves the value) fires `emptyTortillaKnobChange`, which is
 * cancelable: `preventDefault()` puts back the value from before the turn. Setting `value`
 * from script, even to the value it already holds, moves the dial and fires nothing; a value
 * that is not a number (`value=""`) is `min`. `defaultValue` is the start value when `value`
 * is unset, and what a form reset returns to (without one, the value the knob loaded with).
 * The value is kept on the `step` grid inside `min`–`max`, and re-applied when they change.
 *
 * The host submits the value under `name` (a name set as a property works too); it follows
 * `form="id"`, resets, is restored by the browser and is disabled by a `<fieldset disabled>`.
 * It has `checkValidity()`, `reportValidity()`, `setCustomValidity()`, `validity` and
 * `validationMessage`. A knob always has a value, so `required` only shows the label's marker.
 *
 * ## Label
 * The `label` slot or prop names the dial (`aria-labelledby` on the label element), unless
 * `ariaLabel` or `ariaLabelledby` is set; a click on the label focuses the dial, as a native
 * label does. A host `aria-label` / `aria-labelledby` moves to the dial, and a
 * `<label for="host-id">` names and focuses it when there is no label of its own.
 *
 * The dial itself is the stylesheet's; the component writes the current angle as
 * `--empty-tortilla-knob-angle` (degrees) on the dial and positions nothing, so a stylesheet
 * rotates the `indicator` part with `transform: rotate(var(--empty-tortilla-knob-angle))` or
 * draws an arc with `conic-gradient`. `data-percent` on the dial is the value as 0–100.
 *
 * ## Slots
 * - `label` — label text; falls back to the `label` prop
 * - (default) — content inside the dial (a value readout, a glyph); `aria-hidden`, since the
 *   dial speaks its own value
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `headerClass`, `dialClass`, `trackClass`, `indicatorClass`, `outputClass`, `labelClass`
 * - **CSS**: target `[data-part="dial"|"track"|"indicator"|"output"]`,
 *   `var(--empty-tortilla-knob-angle)`, `[data-percent]`
 * - **State CSS**: `[data-empty-tortilla-component-name="knob"][data-state="disabled"|"readonly"|"default"]`,
 *   `[data-part="dial"][data-dragging="true"]`
 *
 * The outer element (outer `<div>`) carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="knob"]` or the `empty-tortilla-knob` tag.
 * @part header - Row containing label and output
 * @part output - The `<output>` element (visible when `showOutput` is set); its urgency as a live region is `outputLive`
 * @part dial - The focusable `role="slider"` `<div>`; carries the angle custom property
 * @part track - Decorative `<div>` inside the dial (`aria-hidden`) for an arc or ring
 * @part indicator - Decorative `<div>` inside the dial (`aria-hidden`) to rotate
 */
@Component({
  tag: 'empty-tortilla-knob',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaKnob {
  @Element() host!: HTMLElement;

  private _generatedId!: string;
  private dialEl?: HTMLElement;
  /**
   * During a drag: the last pointer angle, the turn so far from `startAngle` (unwrapped), and
   * the end the drag is held at once it has gone past one.
   */
  private lastPointerAngle = 0;
  private turned = 0;
  private held: 'min' | 'max' | null = null;

  /** The value the knob loaded with: the reset target when there is no `defaultValue`. */
  private _loaded?: number;
  /** The value as last committed: what a prevented Change restores. */
  private _committed?: number;

  private fc = formControl({
    name: () => this.name,
    // (A @State default is not applied yet on newSpecPage's first pass: hence the fallback.)
    value: () => String(this.currentValue ?? this.min ?? 0),
    anchor: () => this.dialEl,
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: (entries) => {
      if (!entries.length) return;
      this._apply(Number(entries[0]));
      this.value = this.currentValue;
      this._committed = this.currentValue;
    },
  });

  // --- Range config ---

  /** Minimum value. */
  @Prop({ mutable: true }) min: number = 0;

  /** Maximum value. */
  @Prop({ mutable: true }) max: number = 100;

  /** Step increment. */
  @Prop({ mutable: true }) step: number = 1;

  /** Shift+Arrow and Page Up/Down move this much; ten steps when unset. */
  @Prop() largeStep?: number;

  /** Where `min` sits, in degrees clockwise from twelve o'clock. */
  @Prop() startAngle: number = -135;

  /** How far the dial turns from `min` to `max`, in degrees (clockwise). */
  @Prop() sweep: number = 270;

  // --- Value ---

  /**
   * The current value. A turn writes it, then fires the events; setting it fires nothing. Not
   * a number (`value=""`) reads as `min`.
   */
  @Prop({ mutable: true }) value?: number;

  /** The start value when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: number;

  // --- State ---

  /** Locks the value without switching the control off; still focusable, announced read-only. */
  @Prop({ reflect: true }) readonly?: boolean;

  /** Disables the dial. */
  @Prop({ reflect: true }) disabled?: boolean;

  /**
   * Shows the label's required marker. A knob always has a value, so it never fails
   * validation, and the dial (a slider, which ARIA gives no required state) is not
   * `aria-required`.
   */
  @Prop() required?: boolean;

  // --- Content ---

  /** Label text fallback. */
  @Prop() label?: string;

  /** Accessible name when there is no visible label. A host `aria-label` moves here. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the dial. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /**
   * Id(s) of the element(s) that describe the dial (its `role="slider"` element), rendered on it. A
   * host `aria-describedby` lands here, as does the helper and error an `empty-tortilla-field`
   * around it forwards.
   */
  @Prop() ariaDescribedby?: string;

  /** Show the current value in an `<output>` element. */
  @Prop() showOutput: boolean = false;

  /**
   * How urgently a screen reader hears the `<output>` change (an `<output>` is a live region):
   * `'off'` (default) leaves it to the dial, which announces its own value; `'polite'` or
   * `'assertive'` announce it as well.
   */
  @Prop() outputLive: LiveMode = 'off';

  /** Template for `aria-valuetext` and the output; `{value}` is the number, `{percent}` its 0–100 position. */
  @Prop() valueText: string = '{value}';

  /** BCP 47 locale for the numbers this component shows; the page's own when unset. */
  @Prop() locale?: string;

  /**
   * `Intl.NumberFormat` options for those numbers — `{ maximumFractionDigits: 1 }`,
   * `{ style: 'percent' }`, … In HTML, a JSON attribute.
   */
  @Prop() numberFormat?: Intl.NumberFormatOptions | string;

  // --- Config ---

  /** The name the value is submitted under. Works as an attribute or a property. */
  @Prop() name?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the header row (label and output). */
  @Prop() headerClass?: string;

  /** CSS class(es) on the dial. */
  @Prop() dialClass?: string;

  /** CSS class(es) on the track. */
  @Prop() trackClass?: string;

  /** CSS class(es) on the indicator. */
  @Prop() indicatorClass?: string;

  /** CSS class(es) on the `<output>`. */
  @Prop() outputClass?: string;

  /** CSS class(es) on the label. */
  @Prop() labelClass?: string;

  // --- Events ---

  /** Fires while the dial turns (pointer or keys), with the value. */
  @Event() emptyTortillaKnobInput!: EventEmitter<number>;

  /**
   * Fires when a turn is committed (pointer release, or any key that moves the value), with the
   * value. Cancelable: `preventDefault()` puts back the value from before the turn.
   */
  @Event({ cancelable: true }) emptyTortillaKnobChange!: EventEmitter<number>;

  /** Fires when the dial gains focus. */
  @Event() emptyTortillaKnobFocus!: EventEmitter<FocusEvent>;

  /** Fires when the dial loses focus. */
  @Event() emptyTortillaKnobBlur!: EventEmitter<FocusEvent>;

  @State() private currentValue: number = 0;
  @State() private dragging = false;

  /**
   * Disabled by an ancestor `<fieldset disabled>` (or the form), rather than by the
   * `disabled` prop — kept out of that reflected prop on purpose, so re-enabling the group
   * releases the control again. Read both through `isDisabled`.
   */
  @State() private formDisabled = false;

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old value back) still moves the dial.
    watchHostWrites(this.host, ['value'], () => {
      this._apply(this.value ?? this.defaultValue);
      forceUpdate(this);
    });
  }

  disconnectedCallback() {
    this.fc.disconnect();
  }

  componentWillLoad() {
    this._generatedId = this._generatedId ?? uniqueId('empty-tortilla-knob');
    if (this.min === undefined) this.min = 0;
    if (this.max === undefined) this.max = 100;
    if (this.step === undefined) this.step = 1;
    this.dragging = false;
    this._apply(this.value ?? this.defaultValue);
    if (this._loaded === undefined) {
      this._loaded = this.currentValue;
      this._committed = this.currentValue;
    }
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  componentDidRender() {
    this.fc.sync();
  }

  /** The form reads the new value at once, not after the next render. */
  @Watch('currentValue')
  onCurrentChange() {
    this.fc.sync();
  }

  /**
   * Back to `defaultValue` (else the loaded value). A reset is not an edit, but a bound model
   * must hear it: Change fires when the value changed, and cannot be prevented.
   */
  formResetCallback() {
    const before = this.currentValue;
    this._apply(this.defaultValue ?? this._loaded);
    this.value = this.currentValue;
    this._committed = this.currentValue;
    if (this.currentValue !== before) this.emptyTortillaKnobChange.emit(this.currentValue);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  @Watch('value')
  onValueChange(v: number | undefined) {
    this._apply(v ?? this.defaultValue);
  }

  /** New bounds or step (a max that arrives with async data): the value re-applies. */
  @Watch('min')
  @Watch('max')
  @Watch('step')
  onRangeChange() {
    this._apply(this.value ?? this.defaultValue);
  }

  /**
   * Settles the shown value from a prop value: on the step grid inside `min`–`max`. Anything
   * that is not a finite number — an empty attribute parses to `NaN` — is `min`.
   */
  private _apply(v: number | string | undefined | null) {
    const n = typeof v === 'string' ? (v.trim() === '' ? NaN : Number(v)) : Number(v);
    this.currentValue = this.snap(
      v !== undefined && v !== null && Number.isFinite(n) ? n : this.lo,
    );
  }

  private get lo(): number {
    return Number.isFinite(this.min) ? this.min : 0;
  }

  private get hi(): number {
    return Number.isFinite(this.max) ? this.max : 100;
  }

  // --- Maths ---

  /** On the step grid at the step's precision (0.1 steps never read 0.30000000000000004). */
  private snap(v: number): number {
    return snapToStep(v, this.step || 1, this.lo, this.hi);
  }

  private get _largeStep(): number {
    const n = Number(this.largeStep);
    const step = this.step || 1;
    return Number.isFinite(n) && n > 0 ? n : roundToPrecision(step * 10, step);
  }

  private percent(v = this.currentValue): number {
    const span = this.hi - this.lo;
    return span === 0 ? 0 : ((v - this.lo) / span) * 100;
  }

  /** The dial's angle for a value, in degrees clockwise from twelve o'clock. */
  private angleFor(v = this.currentValue): number {
    return (this.startAngle ?? -135) + ((this.sweep ?? 270) * this.percent(v)) / 100;
  }

  /** The pointer's angle around the dial's centre, in degrees clockwise from twelve o'clock. */
  private pointerAngle(e: PointerEvent): number {
    const rect = this.dialEl?.getBoundingClientRect();
    if (!rect) return 0;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    // atan2 with y up gives degrees clockwise from twelve o'clock.
    return (Math.atan2(e.clientX - cx, -(e.clientY - cy)) * 180) / Math.PI;
  }

  /**
   * Where a press lands, as a turn from `startAngle`: on the arc, its own place; in the dead
   * zone between the ends, just past the nearer end (negative before the start, beyond the
   * sweep after the end), so the drag that follows moves only once it is back on the arc.
   */
  private turnAtPress(angle: number): number {
    const sweep = this.sweep ?? 270;
    const rel = this.relAngle(angle);
    if (rel <= sweep) return rel;
    return rel - sweep <= 360 - rel ? rel : rel - 360;
  }

  /** A pointer angle as a turn from `startAngle`, in 0–360. */
  private relAngle(angle: number): number {
    let rel = angle - (this.startAngle ?? -135);
    while (rel < 0) rel += 360;
    while (rel >= 360) rel -= 360;
    return rel;
  }

  /** The value for a turn from `startAngle`, held at the ends. */
  private valueAtTurn(turn: number): number {
    const sweep = this.sweep ?? 270;
    const lo = this.lo;
    const span = this.hi - lo;
    return this.snap(lo + (clampTo(turn, 0, sweep) / sweep) * span);
  }

  /**
   * A drag step: the pointer's shortest turn since the last one is added to the turn so far,
   * so crossing the dead zone (or going on round past an end) never wraps to the other end.
   * A turn past an end holds the drag at that end — however many times it then winds on round
   * — until the pointer comes back across that same end, where it picks up from the pointer.
   */
  private valueAtDrag(e: PointerEvent): number {
    const angle = this.pointerAngle(e);
    let delta = angle - this.lastPointerAngle;
    while (delta > 180) delta -= 360;
    while (delta <= -180) delta += 360;
    const from = this.relAngle(this.lastPointerAngle);
    const to = from + delta; // unwrapped: may leave 0–360 by up to half a turn
    this.lastPointerAngle = angle;
    const sweep = this.sweep ?? 270;
    if (this.held === 'max') {
      // Back across the end anticlockwise: some `sweep + 360k` lies in (to, from].
      const end = sweep + 360 * Math.floor((from - sweep) / 360);
      if (delta < 0 && end > to) this.held = null;
    } else if (this.held === 'min') {
      // Back across the start clockwise: some `360k` lies in (from, to].
      const start = 360 * Math.floor(to / 360);
      if (delta > 0 && start > from) this.held = null;
    } else {
      this.turned += delta;
      if (this.turned > sweep) this.held = 'max';
      else if (this.turned < 0) this.held = 'min';
      return this.valueAtTurn(this.turned);
    }
    if (this.held) return this.valueAtTurn(this.held === 'max' ? sweep : 0);
    this.turned = this.relAngle(angle);
    return this.valueAtTurn(this.turned);
  }

  // --- Interaction ---

  /** Moves to `v` (snapped): writes `value`, then emits Input; with `commit`, Change too. */
  private setValue(v: number, commit: boolean) {
    const next = this.snap(v);
    if (next === this.currentValue) return;
    this.currentValue = next;
    // The prop first: a binding reads `event.target.value` while handling the event.
    this.value = next;
    this.emptyTortillaKnobInput.emit(next);
    if (commit) this._emitChange();
  }

  /** Commits the turn: a prevented Change puts back the value from before it. */
  private _emitChange() {
    const previous = this._committed ?? this.currentValue;
    if (previous === this.currentValue) return;
    commitChange(
      this.emptyTortillaKnobChange,
      this.currentValue,
      previous,
      (v) => {
        this._apply(v);
        this.value = this.currentValue;
      },
      () => this.fc.sync(),
    );
    this._committed = this.currentValue;
  }

  private handlePointerDown = (e: PointerEvent) => {
    // Primary button only: a right-click is the context menu, not a turn.
    if (this.isDisabled || this.readonly || !this.dialEl || e.button !== 0) return;
    // A second finger on the dial while one turns it is refused, leaving the drag's start alone.
    const started = startPointerDrag(
      e,
      {
        onMove: (ev) => this.setValue(this.valueAtDrag(ev), false),
        onEnd: () => {
          this.dragging = false;
          this._emitChange();
        },
      },
      this.dialEl,
    );
    if (!started) return;
    e.preventDefault();
    this.dialEl.focus();
    this.dragging = true;
    this.lastPointerAngle = this.pointerAngle(e);
    this.turned = this.turnAtPress(this.lastPointerAngle);
    const sweep = this.sweep ?? 270;
    this.held = this.turned > sweep ? 'max' : this.turned < 0 ? 'min' : null;
    this.setValue(this.valueAtTurn(this.turned), false);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.isDisabled || this.readonly) return;
    // A dial has no writing direction: the keys are the physical ones.
    const move = rangeKeyMove(e);
    if (!move) return;
    const size = move.kind === 'step' ? (move.large ? this._largeStep : this.step || 1) : 0;
    const next =
      move.kind === 'edge'
        ? move.dir < 0
          ? this.lo
          : this.hi
        : roundToPrecision(this.currentValue + move.dir * size, size, this.currentValue);
    e.preventDefault();
    this.setValue(next, true);
  };

  private handleFocus = (e: FocusEvent) => this.emptyTortillaKnobFocus.emit(e);

  private handleBlur = (e: FocusEvent) => this.emptyTortillaKnobBlur.emit(e);

  private focusDial = () => {
    if (!this.isDisabled) this.dialEl?.focus();
  };

  private text(): string {
    const locale = resolveLocale(this.host, this.locale);
    return fillTemplate(this.valueText ?? '{value}', {
      value: formatNumber(
        this.currentValue,
        locale,
        jsonProp<Intl.NumberFormatOptions>(this.numberFormat),
      ),
      percent: formatNumber(Math.round(this.percent()), locale),
    });
  }

  /**
   * What names the dial: `ariaLabelledby`, else `ariaLabel`, else its own label (prop or slot),
   * else a `<label for>` pointing at the host.
   */
  private names(labelId: string): { label?: string; labelledby?: string } {
    if (this.ariaLabelledby) return { labelledby: joinIds(this.ariaLabelledby) };
    if (this.ariaLabel) return { label: this.ariaLabel };
    if (this.label || hasSlotContent(this.host, 'label')) return { labelledby: labelId };
    return { labelledby: this.fc.labelIds() };
  }

  render() {
    const id = this._generatedId;
    const state = controlState({ disabled: this.isDisabled, readonly: this.readonly });
    const angle = this.angleFor();
    const pct = Math.round(this.percent());
    const labelId = `${id}-label`;
    const names = this.names(labelId);

    return (
      <div data-empty-tortilla-component-name="knob" data-state={state} class={this.outerClass}>
        <div data-part="header" class={this.headerClass}>
          {/* A span, not a <label for>: the dial is a div, which a label cannot target. */}
          <empty-tortilla-label
            as="span"
            labelId={labelId}
            label={this.label}
            required={this.required}
            outerClass={this.labelClass}
            onClick={this.focusDial}
          >
            <slot name="label" />
          </empty-tortilla-label>
          {this.showOutput && (
            <output
              data-part="output"
              class={this.outputClass}
              // An <output> is an implicit polite live region: its urgency is the prop's.
              {...liveAttrs(this.outputLive, 'off', { role: false })}
              {...{ for: id }}
            >
              {this.text()}
            </output>
          )}
        </div>
        <div
          data-part="dial"
          data-state={state}
          data-dragging={this.dragging ? 'true' : undefined}
          data-percent={pct}
          class={this.dialClass}
          id={id}
          role="slider"
          tabIndex={this.isDisabled ? -1 : 0}
          aria-label={names.label}
          aria-labelledby={names.labelledby}
          aria-describedby={joinIds(this.ariaDescribedby)}
          aria-valuemin={this.lo}
          aria-valuemax={this.hi}
          aria-valuenow={this.currentValue}
          aria-valuetext={this.text()}
          aria-disabled={this.isDisabled ? 'true' : undefined}
          aria-readonly={this.readonly ? 'true' : undefined}
          style={{ '--empty-tortilla-knob-angle': `${angle}deg`, touchAction: 'none' }}
          ref={(el) => (this.dialEl = el as HTMLElement)}
          onPointerDown={this.handlePointerDown}
          onKeyDown={this.handleKeyDown}
          onFocus={this.handleFocus}
          onBlur={this.handleBlur}
        >
          <div data-part="track" class={this.trackClass} aria-hidden="true" />
          <div data-part="indicator" class={this.indicatorClass} aria-hidden="true" />
          <span aria-hidden="true">
            <slot />
          </span>
        </div>
      </div>
    );
  }
}
