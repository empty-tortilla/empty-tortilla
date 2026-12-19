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
  NO_FORM,
  adoptHostAria,
  commitChange,
  controlState,
  formControl,
  joinIds,
  watchHostWrites,
} from '../../../utils/form-control';
import { liveAttrs, type LiveMode } from '../../../utils/live';
import { resolveLocale } from '../../../utils/locale';
import { jsonProp } from '../../../utils/prop-value';
import { logicalArrowKey, resolveDirection } from '../../../utils/direction';
import { fillTemplate } from '../../../utils/format';
import { formatNumber } from '../../../utils/number-format';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import { uniqueId } from '../../../utils/id';
import { hasSlotContent } from '../../../utils/slots';
import {
  clampTo,
  percentOf,
  rangeKeyMove,
  roundToPrecision,
  snapToStep,
  stepFrom,
} from '../../../utils/range-value';

/** A range slider's value: the two ends in ascending order. */
export type SliderRange = [number, number];
/** A slider's value: one number, or `[start, end]` in range mode. One named type, so the
 * framework wrappers can import it (they can't express an inline union with a named type). */
export type SliderValue = number | SliderRange;

/**
 * A vertical `<input type="range">`: the writing mode stands it up, and `rtl` along that axis
 * puts its minimum at the bottom (an equalizer, a volume fader) — whatever the page's own
 * direction, as a vertical slider does not mirror.
 */
const VERTICAL_INPUT_STYLE = { writingMode: 'vertical-lr', direction: 'rtl' };

/** Which end of a range slider a thumb, an input or an event refers to. */
export type SliderThumb = 'start' | 'end';

/** A mark on the track: a bare value (a tick), or a value with a label. */
export type SliderMark = number | { value: number; label?: string };

/**
 * `empty-tortilla-slider` — headless range slider.
 *
 * ## Value and form
 * `value` is a number, or a `[start, end]` pair with `range`, always on the `step` grid (or a
 * mark with `restrictToMarks`) inside `min`–`max`: a value off the grid shows, is announced and
 * is submitted where the thumb sits, and a `max` off the grid stops at the last step below it.
 * Dragging fires `emptyTortillaSliderInput` with the value as it moves; the end of the
 * gesture (or a key press) fires `emptyTortillaSliderChange`, which is cancelable:
 * `preventDefault()` puts back the value from before the gesture. Writing `value` from script,
 * even the value it already holds, always moves the thumbs and fires nothing; a `min`, `max`
 * or `step` that changes later re-applies it. `defaultValue` is the start value when `value` is
 * unset, and what a form reset returns to (without one, the value the slider loaded with).
 *
 * The host submits the value under `name` — a range as two entries,
 * `formData.getAll(name)` — follows `form="id"`, resets, is restored by the browser, and
 * submits nothing while disabled. It has `checkValidity()`, `reportValidity()`,
 * `setCustomValidity()`, `validity` and `validationMessage`, reported against the input. A
 * `<label for>` pointing at the host names the slider and focuses it.
 *
 * ## Range mode
 * With `range`, the slider has two thumbs and its value is a pair `[start, end]` in
 * ascending order. Each thumb is its own `<input type="range">` (`data-thumb="start"|"end"`)
 * with its own accessible name (`startThumbLabel` / `endThumbLabel`, templates over the
 * label), so each is a tab stop with the native arrow, Home and End keys; a thumb never
 * crosses the other. The `range` part spans between the thumbs (`inset-inline-start` and
 * `inline-size` in percent) and there are two `thumb` parts. In a form the value is submitted as
 * two entries under the same `name` (`formData.getAll(name)`). The two inputs are laid out
 * one under the other by default; a stylesheet that overlays them on one track gets the
 * front input chosen for the pointer by the component (`data-active="true"` on the thumb
 * and input nearest the pointer, and `z-index` set inline), so a click always reaches the
 * thumb the user is aiming at. A touch has no hover to swap the inputs before it lands, so
 * the press is routed by value too: whichever input the browser hands it to, the thumb
 * nearest the press is the one that moves (and takes focus).
 *
 * ## Marks
 * `marks` puts ticks along the track (`marks` part, one `mark` per value, placed with
 * `inset-inline-start` in percent like the thumbs). A bare number is a tick; an object
 * `{ value, label? }` also gets a `mark-label` — its `label`, or the value formatted like the
 * output (`locale`, `numberFormat`). In HTML, `marks` is a JSON attribute
 * (`marks='[0, 50, {"value": 100, "label": "Max"}]'`), as is `numberFormat`. A mark at or inside the selected span carries
 * `data-in-range="true"`. The marks are decoration (`aria-hidden`): the value is announced by
 * the input. With `restrictToMarks` the value can only be one of the marks — the arrows go to
 * the next mark, a drag snaps to the nearest one.
 *
 * ## Vertical
 * `orientation="vertical"` stands the native input up (`writing-mode: vertical-lr`,
 * `direction: rtl`, set inline): the bottom is the minimum, a press maps along the height, and
 * the platform reports a vertical slider (`aria-orientation="vertical"` too). It does not
 * mirror under RTL, neither the pointer axis nor the keys (ArrowRight raises it there too, where
 * a horizontal slider swaps the inline arrows). The fill, the thumbs and the marks are placed from the bottom (`bottom`, and
 * `height` for the fill, in percent) instead of the inline start, so give the `control` a
 * height and position them absolutely, as for range mode. A browser whose range input ignores
 * a vertical writing mode (before Chrome 124, Firefox 120, Safari 17.4) keeps a horizontal
 * pointer axis; the keys work everywhere (ArrowUp and ArrowRight raise the value).
 *
 * ## Keyboard
 * Arrows move one `step` (one mark with `restrictToMarks`), Shift+Arrow and PageUp/PageDown
 * one `largeStep` (ten steps unless set), Home/End to the ends of the thumb's reach. In range
 * mode a thumb stops `minStepsBetweenThumbs` steps short of the other. Every key that moves
 * the value commits it (`emptyTortillaSliderInput`, then `emptyTortillaSliderChange`), as a native range
 * input does; a value is reported at the step's precision. Alt, Ctrl and Meta combinations
 * are not part of this keymap: the component neither handles nor cancels them, so they get the
 * native range input's own behaviour, which differs by engine (Chromium takes a modified arrow
 * as a plain one step, Home/End as the ends, and keeps it from the browser; Firefox leaves it to
 * the browser, so Alt+ArrowLeft is Back). A native move is reported like any other.
 *
 * ## Focusable when disabled
 * With `focusableWhenDisabled`, a disabled slider's input(s) keep their Tab stop and are
 * `aria-disabled="true"` instead of `disabled`, so the slider is found and its value read; the
 * keys, a drag and a click on the track change nothing (as with `readonly`). `disabledReason` is
 * read as the description of each input while disabled. A disabled slider submits no value
 * either way.
 *
 * ## Slots
 * - `label` — label text; falls back to the `label` prop. In range mode a slotted label names
 *   both thumbs: `aria-labelledby` reads `startThumbLabel` / `endThumbLabel` in order, the
 *   words before `{label}`, the label element, then the words after it.
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="..."]` selectors
 * - **State CSS**: `[data-empty-tortilla-component-name="slider"][data-state="disabled"]`
 * - **Range CSS**: `[data-part="input"][data-thumb="start"]`, `[data-part="thumb"][data-active="true"]`
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="slider"]` or the `empty-tortilla-slider` tag.
 * @part header - Row containing label and output
 * @part output - The `<output>` element (visible when `showOutput` is set)
 * @part control - Wrapper for track and input(s)
 * @part track - Visual track `<div>` (aria-hidden). It holds the `range` fill and the `thumb`
 *   part(s), which are positioned inside it — so hiding the track (`display: none`) hides
 *   them too; to drop only its paint, leave it unpainted rather than hidden.
 * @part range - Filled portion of the track (between the thumbs in range mode)
 * @part thumb - Visual thumb indicator (two in range mode, `data-thumb="start"|"end"`)
 * @part input - The `<input type="range">` element (two in range mode, `data-thumb="start"|"end"`)
 * @part marks - Wrapper around the marks (`marks` set; aria-hidden)
 * @part mark - One mark (`data-value`, `data-in-range="true"` inside the selected span)
 * @part mark-label - A mark's label (object marks only)
 * @part disabled-reason - Visually hidden `<span>` holding `disabledReason` (while disabled)
 *
 * The label is composed via `empty-tortilla-label` — its own parts (`start`/`end`/
 * `required-indicator`) live one level deeper, inside `empty-tortilla-slider
 * empty-tortilla-label`.
 */
@Component({
  tag: 'empty-tortilla-slider',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaSlider {
  @Element() host!: HTMLElement;

  private _generatedId!: string;
  private _startInput?: HTMLInputElement;
  private _endInput?: HTMLInputElement;
  /** The thumb the pointer is nearest to, in range mode — the one a click should reach. */
  private _frontThumb: SliderThumb = 'end';
  /**
   * Range mode: the press in progress — the thumb nearest it, the pair it started from, and
   * whether the other input took it (a touch is hit-tested before the front input can swap).
   */
  private _gesture?: { thumb: SliderThumb; from: SliderRange; rerouted: boolean };

  // --- Range config ---

  /** Minimum value. */
  @Prop({ mutable: true }) min: number = 0;

  /** Maximum value. */
  @Prop({ mutable: true }) max: number = 100;

  /** Step increment. */
  @Prop({ mutable: true }) step: number = 1;

  /** Two thumbs: the value is a `[start, end]` pair. See the class doc. */
  @Prop({ reflect: true }) range?: boolean;

  /** Shift+Arrow and PageUp/PageDown move this much; ten steps when unset. */
  @Prop() largeStep?: number;

  /** Range mode: the fewest steps the two thumbs keep between them. */
  @Prop() minStepsBetweenThumbs: number = 0;

  /** Ticks along the track — values, or `{ value, label? }`; JSON in HTML. See the class doc. */
  @Prop() marks?: SliderMark[] | string;

  /** The value can only be one of the `marks`. See the class doc. */
  @Prop() restrictToMarks: boolean = false;

  // --- Value ---

  /**
   * The current value — a number, or a `[start, end]` pair with `range` (`value="start,end"`
   * in HTML). A user edit writes it before its event; writing it always moves the thumbs.
   */
  @Prop({ mutable: true }) value?: number | SliderRange;

  /**
   * The start value when `value` is unset, and what a form reset returns to — a number, or a
   * `[start, end]` pair with `range` (`default-value="start,end"` in HTML).
   */
  @Prop() defaultValue?: number | SliderRange;

  // --- State ---

  /**
   * Locks the value without switching the control off: it stays focusable, tabbable
   * and selectable, and is announced read-only rather than disabled. Inherited from
   * an ancestor `empty-tortilla-fieldset` with `readonly` set.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /**
   * Keeps a disabled slider in the Tab order: `aria-disabled="true"` instead of `disabled`, with
   * every change blocked. See "Focusable when disabled".
   */
  @Prop() focusableWhenDisabled?: boolean;

  /** Why the slider is disabled; read as each input's description while it is disabled. */
  @Prop() disabledReason?: string;

  /** Disables the slider. */
  @Prop({ reflect: true }) disabled?: boolean;

  // --- Content ---

  /** Label text fallback. */
  @Prop() label?: string;

  /** Show the current value in an `<output>` element. */
  @Prop() showOutput: boolean = false;

  /** Slider orientation. `vertical` stands the input up, minimum at the bottom: see the class doc. */
  @Prop() orientation: 'horizontal' | 'vertical' = 'horizontal';

  /** Accessible name of the start thumb in range mode; `{label}` is the slider's label. */
  @Prop() startThumbLabel: string = '{label} minimum';

  /** Accessible name of the end thumb in range mode; `{label}` is the slider's label. */
  @Prop() endThumbLabel: string = '{label} maximum';

  /** How the `<output>` reads a range; `{start}` and `{end}` are the two values. */
  @Prop() rangeOutputFormat: string = '{start} – {end}';

  /** BCP 47 locale for the numbers this component shows; the closest `lang` when unset. */
  @Prop() locale?: string;

  /**
   * `Intl.NumberFormat` options for those numbers — `{ maximumFractionDigits: 1 }`,
   * `{ style: 'percent' }`, … — JSON in HTML.
   */
  @Prop() numberFormat?: Intl.NumberFormatOptions | string;

  /**
   * How urgently a screen reader hears the `<output>` change (`showOutput`): `'off'`
   * (default; the input already announces its value), `'polite'` or `'assertive'`.
   */
  @Prop() outputLive: LiveMode = 'off';

  // --- Config ---

  /** The name the value is submitted under. Works as an attribute or a property. */
  @Prop() name?: string;

  /** Overrides the auto-generated id on the input (the start input in range mode). */
  @Prop() inputId?: string;

  /** Accessible name when there is no visible label. A host `aria-label` moves here. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the slider. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /**
   * Id(s) of the element(s) that describe the slider (each thumb's `<input type="range">`),
   * rendered on it. A host `aria-describedby` lands here, as does the helper and error an `empty-
   * tortilla-field` around it forwards.
   */
  @Prop() ariaDescribedby?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the control `<div>`. */
  @Prop() controlClass?: string;

  /** CSS class(es) on the visual track `<div>`. */
  @Prop() trackClass?: string;

  /** CSS class(es) on the range fill `<div>`. */
  @Prop() rangeClass?: string;

  /** CSS class(es) on the visual thumb `<div>`(s). */
  @Prop() thumbClass?: string;

  /** CSS class(es) on the `<input type="range">`(s). */
  @Prop() inputClass?: string;

  /** CSS class(es) on the `<label>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the `<output>`. */
  @Prop() outputClass?: string;

  /** CSS class(es) on the marks wrapper. */
  @Prop() marksClass?: string;

  /** CSS class(es) on each mark. */
  @Prop() markClass?: string;

  /** CSS class(es) on each mark's label. */
  @Prop() markLabelClass?: string;

  // --- Events ---

  /**
   * Fires continuously as the slider is dragged, with the value: a number, or the
   * `[start, end]` pair with `range`.
   */
  @Event() emptyTortillaSliderInput!: EventEmitter<SliderValue>;

  /**
   * Fires when the user commits a new value (the end of a drag, a key press), with the value.
   * Cancelable: `preventDefault()` restores the value from before the gesture.
   */
  @Event({ cancelable: true }) emptyTortillaSliderChange!: EventEmitter<SliderValue>;

  /** Fires when an input (a thumb) gains focus. */
  @Event() emptyTortillaSliderFocus!: EventEmitter<FocusEvent>;

  /** Fires when an input (a thumb) loses focus. */
  @Event() emptyTortillaSliderBlur!: EventEmitter<FocusEvent>;

  @State() private currentValue: number = 0;
  @State() private currentRange: SliderRange = [0, 0];

  /** The value the slider loaded with: the reset target when there is no `defaultValue`. */
  private _loaded?: number | SliderRange;
  /** The value as last committed: what a prevented Change restores. */
  private _committed?: number | SliderRange;

  private fc = formControl({
    name: () => this.name,
    // A range is two entries under the one name, as a multiple <select> sends.
    // (A @State default is not applied yet on newSpecPage's first pass: hence the fallbacks.)
    value: () =>
      this.isRange
        ? (this.currentRange ?? [this.min, this.max]).map((v) => String(v))
        : String(this.currentValue ?? this.min),
    anchor: () => this._startInput,
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: (entries) => {
      if (!entries.length) return;
      this._applyValue(this.isRange ? (entries.map(Number) as SliderRange) : Number(entries[0]));
      this.value = this._current();
      this._committed = this._current();
    },
  });

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old value back) still moves the thumbs.
    watchHostWrites(this.host, ['value'], () => {
      this._applyValue(this.value ?? this.defaultValue, this._valueAttr());
      forceUpdate(this);
    });
  }

  disconnectedCallback() {
    this.fc.disconnect();
  }

  /** The form reads the new value at once, not after the next render. */
  @Watch('currentValue')
  @Watch('currentRange')
  onCurrentChange() {
    this.fc.sync();
  }

  componentWillLoad() {
    this._generatedId = this._generatedId ?? uniqueId('empty-tortilla-slider');
    if (this.min === undefined) this.min = 0;
    if (this.max === undefined) this.max = 100;
    if (this.step === undefined) this.step = 1;
    this._applyValue(this.value ?? this.defaultValue, this._valueAttr());
    if (this._loaded === undefined) {
      this._loaded = this._current();
      this._committed = this._current();
    }
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  /** The attribute the value came from, to read a `"start,end"` pair the prop parsing lost. */
  private _valueAttr(): 'value' | 'default-value' {
    return this.value !== undefined ? 'value' : 'default-value';
  }

  /**
   * Back to `defaultValue` (else the loaded value). A reset is not an edit, but a bound model
   * must hear it: Change fires when the value changed, and cannot be prevented.
   */
  formResetCallback() {
    const before = JSON.stringify(this._current());
    this._applyValue(this.defaultValue ?? this._loaded, 'default-value');
    this.value = this._current();
    this._committed = this._current();
    if (JSON.stringify(this._current()) !== before) {
      this.emptyTortillaSliderChange.emit(this._current());
    }
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  /**
   * Disabled by an ancestor `<fieldset disabled>` (or the form), rather than by the
   * `disabled` prop. Deliberately separate state: writing the form's disabled state
   * back into the reflected `disabled` prop would leave a `disabled` attribute on the
   * host that is indistinguishable from one the consumer set, and the platform then
   * never reports the change back — so re-enabling the group would leave the control
   * disabled forever. Read both through `isDisabled`.
   */
  @State() private formDisabled = false;

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  /** Disabled, but its inputs kept focusable (`aria-disabled` only) — every change is undone. */
  private get softDisabled(): boolean {
    return this.isDisabled && !!this.focusableWhenDisabled;
  }

  /** The input stays where the value is: read-only, or disabled but focusable. */
  private get locked(): boolean {
    return !!this.readonly || this.softDisabled;
  }

  private reasonId(): string {
    return `${this.resolvedId()}-reason`;
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  @Watch('value')
  onValueChange(newVal: number | SliderRange | undefined) {
    this._applyValue(newVal ?? this.defaultValue, this._valueAttr());
  }

  /** A new range, or new bounds (a max that arrives with async data): the value re-applies. */
  @Watch('range')
  @Watch('min')
  @Watch('max')
  @Watch('step')
  @Watch('marks')
  @Watch('restrictToMarks')
  onRangeChange() {
    this._applyValue(this.value ?? this.defaultValue, this._valueAttr());
  }

  private get isRange(): boolean {
    return !!this.range;
  }

  private resolvedId(): string {
    return this.inputId ?? this._generatedId;
  }

  private endId(): string {
    return `${this.resolvedId()}-end`;
  }

  private getState(): string {
    return controlState({ disabled: this.isDisabled, readonly: this.readonly });
  }

  private clamp(v: number): number {
    return clampTo(v, this.min, this.max);
  }

  /** The marks as `{ value, label? }`, inside min–max, ascending, without duplicates. */
  private _marks(): Array<{ value: number; label?: string; labelled: boolean }> {
    const seen = new Set<number>();
    const marks = jsonProp<SliderMark[]>(this.marks);
    return (Array.isArray(marks) ? marks : [])
      .map((m) =>
        typeof m === 'number'
          ? { value: m, label: undefined, labelled: false }
          : { value: Number(m?.value), label: m?.label, labelled: true },
      )
      .filter((m) => Number.isFinite(m.value) && m.value >= this.min && m.value <= this.max)
      .sort((a, b) => a.value - b.value)
      .filter((m) => (seen.has(m.value) ? false : (seen.add(m.value), true)));
  }

  private get _restricted(): boolean {
    return !!this.restrictToMarks && this._marks().length > 0;
  }

  /** `restrictToMarks`: the mark nearest a value (ties go down). */
  private _snap(v: number): number {
    if (!this._restricted) return v;
    let best = v;
    let dist = Infinity;
    for (const { value } of this._marks()) {
      const d = Math.abs(value - v);
      if (d < dist) {
        best = value;
        dist = d;
      }
    }
    return best;
  }

  /** The gap the thumbs keep, in value units. */
  // The sizes derived from `step` are put back on its precision: 0.07 * 10 is
  // 0.7000000000000001, and a PageUp would report that.
  private get _gap(): number {
    const n = Number(this.minStepsBetweenThumbs ?? 0);
    return Number.isFinite(n) && n > 0 ? roundToPrecision(n * this.step, this.step) : 0;
  }

  private get _largeStep(): number {
    const n = Number(this.largeStep);
    return Number.isFinite(n) && n > 0 ? n : roundToPrecision(this.step * 10, this.step);
  }

  /** `v` moved by `d` (a thumb's reach past the other), at the precision of `v` and the step. */
  private _offset(v: number, d: number): number {
    return roundToPrecision(v + d, v, d, this.step, this.min);
  }

  /**
   * The value a key press lands on: `size` away in direction `dir`, or with `restrictToMarks`
   * the first mark at least that far (and never less than the next mark), inside `floor`–`ceil`.
   */
  private _stepFrom(current: number, dir: 1 | -1, size: number, floor: number, ceil: number) {
    if (!this._restricted) return stepFrom(current, dir, size, floor, ceil);
    const target = current + dir * size;
    const ahead = this._marks()
      .map((m) => m.value)
      .filter((v) => v >= floor && v <= ceil && (dir > 0 ? v > current : v < current));
    if (dir < 0) ahead.reverse();
    if (ahead.length === 0) return current;
    return ahead.find((v) => (dir > 0 ? v >= target : v <= target)) ?? ahead[ahead.length - 1];
  }

  /** The reachable mark nearest an end of the reach (`restrictToMarks`), else the end itself. */
  private _edge(edge: number, floor: number, ceil: number, dir: 1 | -1): number {
    if (!this._restricted) return edge;
    const inside = this._marks()
      .map((m) => m.value)
      .filter((v) => v >= floor && v <= ceil);
    if (inside.length === 0) return edge;
    return dir < 0 ? inside[0] : inside[inside.length - 1];
  }

  /** The value as the outside world sees it: a number, or the pair in range mode. */
  private _current(): number | SliderRange {
    return this.isRange ? [...this.currentRange] : this.currentValue;
  }

  /**
   * `v` where the thumb can sit: the nearest mark with `restrictToMarks`, else the nearest
   * step inside `min` and the last step before `max` — what the native input shows.
   */
  private _onGrid(v: number): number {
    if (this._restricted) return this._snap(this.clamp(v));
    return snapToStep(v, this.step, this.min, this.max);
  }

  /**
   * Settle both internal states from a prop value — a number or a pair. A pair written as an
   * HTML attribute (`value="20,80"`) reaches the prop as the number 20 (Stencil parses a
   * numeric prop with `parseFloat`), so in range mode a lone number is checked against the
   * attribute it came from before it is taken as `[min, number]`. A string (a framework, a
   * form's `setValues`) is read the same way. The pair is sorted, and each value put on the
   * grid (`_onGrid`).
   */
  private _applyValue(
    v: number | SliderRange | string | string[] | undefined,
    attr?: 'value' | 'default-value',
  ) {
    let parsed: number | number[] | undefined;
    if (typeof v === 'string') {
      parsed = v.includes(',') ? v.split(',').map((p) => Number(p.trim())) : Number(v);
      if (v.trim() === '') parsed = undefined;
    } else if (Array.isArray(v)) {
      parsed = (v as Array<number | string>).map(Number);
    } else {
      parsed = v;
    }
    if (this.isRange && typeof parsed === 'number' && attr) {
      const raw = this.host.getAttribute(attr);
      if (raw && raw.includes(',')) parsed = raw.split(',').map((p) => Number(p.trim()));
    }
    if (this.isRange) {
      const pair: number[] = Array.isArray(parsed)
        ? parsed
        : typeof parsed === 'number' && !Number.isNaN(parsed)
          ? [this.min, parsed]
          : [this.min, this.max];
      const end = (n: unknown, fallback: number) =>
        this._onGrid(Number.isFinite(Number(n)) ? Number(n) : fallback);
      const a = end(pair[0], this.min);
      const b = end(pair[1], this.max);
      this.currentRange = a <= b ? [a, b] : [b, a];
      this.currentValue = this.currentRange[0];
    } else {
      const single = Array.isArray(parsed) ? parsed[0] : parsed;
      // On the grid, as the native input shows it: an off-grid value would be reported (and
      // submitted) where the thumb is not.
      this.currentValue =
        typeof single === 'number' && Number.isFinite(single)
          ? this._onGrid(single)
          : this._onGrid(this.min);
      this.currentRange = [this.currentValue, this.currentValue];
    }
  }

  private percentOf(v: number): number {
    return percentOf(v, this.min, this.max);
  }

  private get percent(): number {
    return this.percentOf(this.currentValue);
  }

  private thumbOf(target: EventTarget | null): SliderThumb {
    return (target as HTMLElement | null)?.dataset.thumb === 'end' ? 'end' : 'start';
  }

  /** Move one end of the range, never past the other end. */
  private _setThumb(thumb: SliderThumb, raw: number): boolean {
    const [a, b] = this.currentRange;
    const gap = Math.min(this._gap, Math.max(0, b - a), this.max - this.min);
    const next: SliderRange =
      thumb === 'start'
        ? [Math.min(this.clamp(raw), this._offset(b, -gap)), b]
        : [a, Math.max(this.clamp(raw), this._offset(a, gap))];
    if (next[0] === a && next[1] === b) return false;
    this.currentRange = next;
    this.currentValue = next[0];
    return true;
  }

  private _emitInput() {
    // The prop first: a binding reads `event.target.value` while handling the event.
    this.value = this._current();
    this.emptyTortillaSliderInput.emit(this._current());
  }

  /** Commits the gesture: a prevented Change puts back the value from before it. */
  private _emitChange() {
    const previous = this._committed ?? this._current();
    if (JSON.stringify(previous) === JSON.stringify(this._current())) return;
    commitChange(
      this.emptyTortillaSliderChange,
      this._current(),
      previous,
      (v) => {
        this._applyValue(v);
        this.value = this._current();
      },
      () => this.fc.sync(),
    );
    this._committed = this._current();
  }

  /**
   * Range mode, pointer: the two inputs may be overlaid on one track by a stylesheet, so
   * the one nearest the pointer is brought to the front before the press lands. Ties go to
   * the thumb that can still move in that direction — both at `min` gives the end thumb,
   * both at `max` the start one. A press also records that thumb as the gesture's: a touch is
   * hit-tested before this runs, so the input it landed on may be the other one (`handleInput`
   * routes it back).
   */
  private handleControlPointerMove = (e: PointerEvent) => {
    if (!this.isRange || this.isDisabled) return;
    const control = e.currentTarget as HTMLElement;
    const rect = control.getBoundingClientRect();
    const isVertical = this.orientation === 'vertical';
    let ratio = isVertical
      ? rect.height === 0
        ? 0
        : 1 - (e.clientY - rect.top) / rect.height
      : rect.width === 0
        ? 0
        : (e.clientX - rect.left) / rect.width;
    if (!isVertical && resolveDirection(control) === 'rtl') ratio = 1 - ratio;
    const pointerValue = this.min + ratio * (this.max - this.min);
    const [a, b] = this.currentRange;
    let front: SliderThumb;
    if (a === b) front = pointerValue >= a ? 'end' : 'start';
    else front = Math.abs(pointerValue - a) <= Math.abs(pointerValue - b) ? 'start' : 'end';
    if (e.type === 'pointerdown') {
      // Only where that thumb's own input is under the press too (the overlaid layout): in the
      // stacked default each input is its own target and the one pressed is the one meant.
      const own = front === 'start' ? this._startInput : this._endInput;
      const r = own?.getBoundingClientRect();
      const under =
        !!r &&
        e.clientX >= r.left &&
        e.clientX <= r.right &&
        e.clientY >= r.top &&
        e.clientY <= r.bottom;
      this._gesture = under ? { thumb: front, from: [a, b], rerouted: false } : undefined;
    }
    if (front !== this._frontThumb) {
      this._frontThumb = front;
      this._applyFront();
    }
  };

  private _applyFront() {
    const start = this._startInput;
    const end = this._endInput;
    if (!start || !end) return;
    const front = this._frontThumb;
    start.style.zIndex = front === 'start' ? '2' : '1';
    end.style.zIndex = front === 'end' ? '2' : '1';
    // set/remove, not toggleAttribute: mock-doc has no toggleAttribute.
    const mark = (el: Element, on: boolean) =>
      on ? el.setAttribute('data-active', 'true') : el.removeAttribute('data-active');
    mark(start, front === 'start');
    mark(end, front === 'end');
    this.host
      .querySelectorAll<HTMLElement>('[data-part="thumb"]')
      .forEach((t) => mark(t, t.dataset.thumb === front));
  }

  componentDidRender() {
    // The `value` binding no-ops when the vnode is unchanged, though the native input may have
    // moved since (a prevented Change, a press put back): the state is pushed onto it.
    const put = (el: HTMLInputElement | undefined, v: number) => {
      if (el && el.value !== String(v)) el.value = String(v);
    };
    if (this.isRange) {
      put(this._startInput, this.currentRange[0]);
      put(this._endInput, this.currentRange[1]);
      this._applyFront();
    } else {
      put(this._startInput, this.currentValue);
    }
    this.fc.sync();
  }

  /**
   * The end of a range press. A press another input took never fires that input's own
   * `change` (it was put back where it was), so a rerouted gesture commits here.
   */
  private handleControlPointerUp = () => {
    const g = this._gesture;
    this._gesture = undefined;
    if (!g?.rerouted || this.locked) return;
    const [a, b] = this.currentRange;
    if (a !== g.from[0] || b !== g.from[1]) this._emitChange();
  };

  private handleInput = (e: Event) => {
    const target = e.target as HTMLInputElement;
    const thumb = this.thumbOf(target);
    // A range input moves with the pointer and arrow keys before any handler runs,
    // so read-only (and a focusable disabled slider) puts the value straight back.
    if (this.locked) {
      target.value = String(
        this.isRange ? this.currentRange[thumb === 'start' ? 0 : 1] : this.currentValue,
      );
      return;
    }
    if (this.isRange) {
      const raw = this._snap(Number(target.value));
      // A press routed to the thumb nearest it: the input that took it is put back, and the
      // value goes to the intended thumb (see `handleControlPointerMove`).
      const g = this._gesture;
      const intended = g && g.thumb !== thumb ? g.thumb : thumb;
      if (g && intended !== thumb) {
        g.rerouted = true;
        target.value = String(this.currentRange[thumb === 'start' ? 0 : 1]);
      }
      const moved = this._setThumb(intended, raw);
      // The native input has already moved past the other thumb; put it back on the edge.
      const settled = this.currentRange[intended === 'start' ? 0 : 1];
      const own = intended === 'start' ? this._startInput : this._endInput;
      if (own && Number(own.value) !== settled) own.value = String(settled);
      if (intended !== thumb && own && document.activeElement !== own) own.focus();
      if (!moved) return;
      this._emitInput();
      return;
    }
    const snapped = this._snap(Number(target.value));
    if (Number(target.value) !== snapped) target.value = String(snapped);
    if (snapped === this.currentValue) return;
    this.currentValue = snapped;
    this._emitInput();
  };

  private handleChange = () => {
    if (this.locked) return;
    // A rerouted press commits when the pointer comes up (`handleControlPointerUp`).
    if (this.isRange && this._gesture?.rerouted) return;
    this._emitChange();
  };

  private handleFocus = (e: FocusEvent) => this.emptyTortillaSliderFocus.emit(e);

  private handleBlur = (e: FocusEvent) => this.emptyTortillaSliderBlur.emit(e);

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.isDisabled || this.readonly) return;
    // Normalised so the keys read as pure LTR: under RTL the inline arrows swap, because the
    // item visually to the right is the *previous* one along the inline axis. Alt/Ctrl/Meta
    // combinations are not ours (`rangeKeyMove` returns nothing for them): they fall through to
    // the native range, whose own default runs (a step in Chromium, nothing in Firefox).
    // Vertical does not mirror: Up and Right raise it in either direction, as the APG says.
    const key = this.orientation === 'vertical' ? e.key : logicalArrowKey(e.key, this.host);
    const move = rangeKeyMove(e, key);
    if (!move) return;
    this._gesture = undefined;
    const thumb = this.isRange ? this.thumbOf(e.target) : undefined;
    const [a, b] = this.currentRange;
    const current = this.isRange ? (thumb === 'start' ? a : b) : this.currentValue;
    // In range mode a thumb's reach ends at the other thumb, less the gap they keep.
    const gap = this.isRange ? Math.min(this._gap, Math.max(0, b - a)) : 0;
    const floor = this.isRange && thumb === 'end' ? this._offset(a, gap) : this.min;
    const ceil = this.isRange && thumb === 'start' ? this._offset(b, -gap) : this.max;
    // Page keys are handled here, not left to the native range input: its page step is the
    // browser's (a tenth of the range in some, a single step in others) and ignores the marks.
    const raw =
      move.kind === 'step'
        ? this._stepFrom(current, move.dir, move.large ? this._largeStep : this.step, floor, ceil)
        : this._edge(move.dir < 0 ? floor : ceil, floor, ceil, move.dir);
    // On the grid (an off-grid max or large step lands where the thumb can sit), in reach.
    const next = clampTo(this._onGrid(raw), floor, ceil);
    e.preventDefault();
    if (next === current) return;
    this._commitKeyed(thumb, next);
    this._emitInput();
    // A key press is a whole gesture: it commits at once, as a native range input does.
    this._emitChange();
  };

  private _commitKeyed(thumb: SliderThumb | undefined, v: number) {
    if (this.isRange && thumb) this._setThumb(thumb, v);
    else this.currentValue = v;
  }

  /** A value as the user reads it: `Intl.NumberFormat` from `locale` and `numberFormat`. */
  private fmt(v: number): string {
    return formatNumber(
      v,
      resolveLocale(this.host, this.locale),
      jsonProp<Intl.NumberFormatOptions>(this.numberFormat),
    );
  }

  private _thumbTemplate(thumb: SliderThumb): string {
    return thumb === 'start'
      ? (this.startThumbLabel ?? '{label} minimum')
      : (this.endThumbLabel ?? '{label} maximum');
  }

  private _thumbName(thumb: SliderThumb): string {
    const base = this.ariaLabel ?? this.label ?? '';
    return fillTemplate(this._thumbTemplate(thumb), { label: base }).trim();
  }

  /**
   * A thumb's template split at `{label}`, for naming it after a slotted label: the words
   * before and after it (either may be empty), and whether the template has a `{label}` at
   * all. A translation may put the label anywhere ('Mínimo de {label}').
   */
  private _thumbWords(thumb: SliderThumb): { before: string; after: string; hasLabel: boolean } {
    const template = this._thumbTemplate(thumb);
    const at = template.indexOf('{label}');
    const fill = (t: string) => fillTemplate(t, { label: '' }).trim();
    return at < 0
      ? { before: fill(template), after: '', hasLabel: false }
      : {
          before: fill(template.slice(0, at)),
          after: fill(template.slice(at + '{label}'.length)),
          hasLabel: true,
        };
  }

  /** Id of a thumb's words around the label, which name it after a slotted label. */
  private _wordId(thumb: SliderThumb, side: 'before' | 'after'): string {
    return `${this.resolvedId()}-${thumb}-${side}`;
  }

  /** `aria-labelledby` for a thumb named by other elements, in the template's order. */
  private _thumbLabelledBy(thumb: SliderThumb, base: string): string {
    const w = this._thumbWords(thumb);
    return [
      w.before && this._wordId(thumb, 'before'),
      w.hasLabel && base,
      w.after && this._wordId(thumb, 'after'),
    ]
      .filter(Boolean)
      .join(' ');
  }

  /**
   * The ids that name the slider when it is not named by text of its own: `ariaLabelledby`,
   * else (with no `ariaLabel` or `label`) a slotted label in range mode, else a `<label for>`
   * pointing at the host. A single slider's slotted label names it natively (`<label for>`).
   */
  private _labelIds(): string | undefined {
    if (this.ariaLabelledby) return joinIds(this.ariaLabelledby);
    if (this.ariaLabel != null || this.label) return undefined;
    if (hasSlotContent(this.host, 'label')) {
      return this.isRange ? `${this.resolvedId()}-label` : undefined;
    }
    return this.fc.labelIds();
  }

  /** Range mode named by ids: each thumb reads its template's words around them. */
  private get _slottedRangeLabel(): boolean {
    return this.isRange && !!this._labelIds();
  }

  private renderInput(thumb: SliderThumb | undefined, id: string, value: number, state: string) {
    const ids = this._labelIds();
    const labelledBy = ids && thumb ? this._thumbLabelledBy(thumb, ids) : ids;
    return (
      <input
        data-part="input"
        data-state={state}
        data-thumb={thumb}
        class={this.inputClass}
        id={id}
        type="range"
        // No name and no form owner: the host submits (once, on the grid, nothing while
        // disabled), and a form reset never moves the native thumb behind the host's back.
        form={NO_FORM}
        min={this.min}
        max={this.max}
        step={this.step}
        value={value}
        disabled={this.isDisabled && !this.softDisabled}
        aria-disabled={this.softDisabled ? 'true' : undefined}
        aria-describedby={joinIds(
          this.ariaDescribedby,
          this.isDisabled && this.disabledReason && this.reasonId(),
        )}
        aria-readonly={this.readonly ? 'true' : undefined}
        aria-orientation={this.orientation === 'vertical' ? 'vertical' : undefined}
        // Vertical is the native input's own: its pointer axis, its platform orientation, and the
        // bottom as its minimum come from the writing mode. Structural, like the z-index above.
        style={this.orientation === 'vertical' ? VERTICAL_INPUT_STYLE : undefined}
        aria-label={
          labelledBy
            ? undefined
            : thumb
              ? this._thumbName(thumb)
              : (this.ariaLabel ?? this.label ?? undefined)
        }
        aria-labelledby={labelledBy}
        aria-valuenow={value}
        aria-valuetext={this.fmt(value)}
        ref={(el) => {
          if (thumb === 'end') this._endInput = el as HTMLInputElement;
          else this._startInput = el as HTMLInputElement;
        }}
        onInput={this.handleInput}
        onChange={this.handleChange}
        onKeyDown={this.handleKeyDown}
        onFocus={this.handleFocus}
        onBlur={this.handleBlur}
      />
    );
  }

  /** Where a thumb or a mark at `pct` sits: along the inline axis, or up from the bottom. */
  private along(pct: number): Record<string, string> {
    return this.orientation === 'vertical'
      ? { bottom: `${pct}%` }
      : { insetInlineStart: `${pct}%` };
  }

  private _renderMarks(isRange: boolean, a: number, b: number) {
    const marks = this._marks();
    if (marks.length === 0) return null;
    const lo = isRange ? a : this.min;
    const hi = isRange ? b : this.currentValue;
    return (
      <div data-part="marks" class={this.marksClass} aria-hidden="true">
        {marks.map((m) => (
          <span
            data-part="mark"
            data-value={m.value}
            data-in-range={m.value >= lo && m.value <= hi ? 'true' : undefined}
            class={this.markClass}
            style={this.along(this.percentOf(m.value))}
          >
            {m.labelled && (
              <span data-part="mark-label" class={this.markLabelClass}>
                {m.label ?? this.fmt(m.value)}
              </span>
            )}
          </span>
        ))}
      </div>
    );
  }

  render() {
    const id = this.resolvedId();
    const state = this.getState();
    const isVertical = this.orientation === 'vertical';
    const isRange = this.isRange;
    const [a, b] = this.currentRange;
    const startPct = isRange ? this.percentOf(a) : 0;
    const endPct = isRange ? this.percentOf(b) : this.percent;
    const outputText = isRange
      ? fillTemplate(this.rangeOutputFormat ?? '{start} – {end}', {
          start: this.fmt(a),
          end: this.fmt(b),
        })
      : this.fmt(this.currentValue);

    return (
      <div
        data-empty-tortilla-component-name="slider"
        data-state={state}
        data-orientation={isVertical ? 'vertical' : undefined}
        data-range={isRange ? 'true' : undefined}
        class={this.outerClass}
      >
        <div data-part="header">
          <empty-tortilla-label
            for={id}
            labelId={`${id}-label`}
            label={this.label}
            outerClass={this.labelClass}
          >
            <slot name="label" />
          </empty-tortilla-label>
          {this.showOutput && (
            <output
              data-part="output"
              class={this.outputClass}
              // An <output> is an implicit polite live region: its urgency is the prop's.
              {...liveAttrs(this.outputLive, 'off', { role: false })}
              // `for` as an attribute: `htmlFor` on <output> is a token list the vdom cannot
              // assign to in every DOM, and in range mode it names both inputs.
              {...{ for: isRange ? `${id} ${this.endId()}` : id }}
            >
              {outputText}
            </output>
          )}
        </div>
        <div
          data-part="control"
          class={this.controlClass}
          onPointerMove={isRange ? this.handleControlPointerMove : undefined}
          onPointerDown={isRange ? this.handleControlPointerMove : undefined}
          onPointerUp={isRange ? this.handleControlPointerUp : undefined}
          onPointerCancel={isRange ? this.handleControlPointerUp : undefined}
        >
          <div data-part="track" class={this.trackClass} aria-hidden="true">
            {/*
              inset-inline-start, not left: the arrow keys follow the writing direction, so
              the thumb has to as well or the two disagree under RTL — the key would move the
              value one way and the thumb the other. The logical property mirrors on its own and
              is identical to `left` in LTR. The `range` fill is sized by `inline-size` for the
              same reason (in single mode it is in normal flow, which already grows from the
              inline start; in range mode it starts at the start thumb, with the same inset).
              Vertical goes by `bottom` and `height`: the input's minimum is at the bottom
              whatever the page's direction (see `VERTICAL_INPUT_STYLE`).
            */}
            <div
              data-part="range"
              class={this.rangeClass}
              style={
                isVertical
                  ? { bottom: `${startPct}%`, height: `${endPct - startPct}%` }
                  : isRange
                    ? { insetInlineStart: `${startPct}%`, inlineSize: `${endPct - startPct}%` }
                    : { inlineSize: `${endPct}%` }
              }
            />
            {isRange && (
              <div
                data-part="thumb"
                data-thumb="start"
                class={this.thumbClass}
                style={this.along(startPct)}
              />
            )}
            <div
              data-part="thumb"
              data-thumb={isRange ? 'end' : undefined}
              class={this.thumbClass}
              style={this.along(endPct)}
            />
          </div>
          {this._renderMarks(isRange, a, b)}
          {isRange
            ? [
                this.renderInput('start', id, a, state),
                this.renderInput('end', this.endId(), b, state),
              ]
            : this.renderInput(undefined, id, this.currentValue, state)}
        </div>
        {isRange &&
          this._slottedRangeLabel &&
          (['start', 'end'] as SliderThumb[]).map((t) => {
            const w = this._thumbWords(t);
            return (['before', 'after'] as const)
              .filter((side) => w[side])
              .map((side) => (
                <span id={this._wordId(t, side)} hidden>
                  {w[side]}
                </span>
              ));
          })}
        {this.isDisabled && this.disabledReason && (
          // aria-hidden: read as the inputs' description (aria-describedby still reads hidden
          // text), not a second time as a loose line after the slider. As on the button and
          // the toggle group.
          <span
            data-part="disabled-reason"
            id={this.reasonId()}
            aria-hidden="true"
            style={SR_ONLY_STYLE}
          >
            {this.disabledReason}
          </span>
        )}
      </div>
    );
  }
}
