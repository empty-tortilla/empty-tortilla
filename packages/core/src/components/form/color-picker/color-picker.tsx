import {
  AttrDeserialize,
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
import { startPointerDrag } from '../../../utils/drag';
import { fillTemplate } from '../../../utils/format';
import { formatNumber } from '../../../utils/number-format';
import { hasSlotContent } from '../../../utils/slots';
import { hasModifier, isComposing } from '../../../utils/keys';
import {
  adoptHostAria,
  booleanAttribute,
  commitChange,
  describedBy,
  NO_FORM,
  formControl,
  hasHelper,
  joinIds,
  watchHostWrites,
} from '../../../utils/form-control';
import { uniqueId } from '../../../utils/id';
import { type LiveMode } from '../../../utils/live';
import { resolveLocale } from '../../../utils/locale';
import { toList } from '../../../utils/prop-value';
import { SrStatus, nextAnnouncement } from '../../../utils/sr-status';

// ── Color utilities ────────────────────────────────────────────────────────

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  s /= 100;
  v /= 100;
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * clamp(Math.min(k, 4 - k), 0, 1);
  };
  return [Math.round(f(5) * 255), Math.round(f(3) * 255), Math.round(f(1) * 255)];
}

function toHex2(n: number): string {
  return clamp(n, 0, 255).toString(16).padStart(2, '0');
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + toHex2(r) + toHex2(g) + toHex2(b);
}

function hexToRgb(hex: string): [number, number, number] | null {
  const m = hex.trim().replace(/^#/, '');
  if (m.length === 3 && /^[0-9a-fA-F]{3}$/.test(m)) {
    return [parseInt(m[0] + m[0], 16), parseInt(m[1] + m[1], 16), parseInt(m[2] + m[2], 16)];
  }
  if ((m.length === 6 || m.length === 8) && /^[0-9a-fA-F]+$/.test(m)) {
    return [parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16)];
  }
  return null;
}

/** The alpha byte of a `#rrggbbaa` hex as a percentage, or undefined when there is none. */
function hexAlpha(hex: string): number | undefined {
  const m = hex.trim().replace(/^#/, '');
  if (m.length !== 8 || !/^[0-9a-fA-F]{8}$/.test(m)) return undefined;
  return Math.round((parseInt(m.slice(6, 8), 16) / 255) * 100);
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min;
  let h = 0;
  if (d) {
    h =
      max === r
        ? ((g - b) / d + (g < b ? 6 : 0)) / 6
        : max === g
          ? ((b - r) / d + 2) / 6
          : ((r - g) / d + 4) / 6;
  }
  return [Math.round(h * 360), Math.round((max ? d / max : 0) * 100), Math.round(max * 100)];
}

// ── Component ──────────────────────────────────────────────────────────────

/**
 * `empty-tortilla-color-picker` — headless colour picker: a saturation/brightness
 * area, a hue strip, an optional opacity strip, a hex input and an optional swatch row, all
 * kept in step and emitting one hex value.
 *
 * ```html
 * <empty-tortilla-color-picker label="Accent" value="#3b82f6" swatches="#ef4444,#22c55e,#3b82f6"></empty-tortilla-color-picker>
 * ```
 *
 * ## Value and form
 * `value` is the colour as a hex. While the user drags the area or a strip, `value` follows
 * and `emptyTortillaColorPickerInput` fires on every move; the commit — the pointer released,
 * a key, a swatch, a typed hex, a strip's own commit — fires `emptyTortillaColorPickerChange`,
 * which is cancelable: `preventDefault()` puts the colour from before the edit back. Setting
 * `value` from script fires nothing. `defaultValue` is the start colour when `value` is unset,
 * and what a form reset returns to (without one, the colour the picker loaded with).
 *
 * The host submits the hex under `name`, follows `form="id"`, resets, is restored by the
 * browser and is disabled by a `<fieldset disabled>`. `invalid` (with `errorText`) makes it
 * invalid, reported against the saturation area, and describes the area and the hex input.
 * There is no `required`: a colour picker always holds a colour (as `<input type="color">`
 * does). A typed text that is not a hex is refused: the field shows the colour again and
 * `invalidHexText` is announced. A `<label for>` pointing at the host names the picker, and
 * clicking it focuses the area.
 *
 * ## Composition
 * The hue and opacity strips are `empty-tortilla-slider`s (`min`/`max`/`step`, keyboard, form
 * value), each inside a wrapper that paints the gradient and pins `dir="ltr"` — see below; the
 * slider's track and thumb are overlaid on its native input after each render (inline, like the
 * swatch colours), so the pointer always lands on the input whatever a stylesheet sizes; once a
 * stylesheet gives that thumb a size, the native thumb is faded out so only one indicator
 * shows. The
 * swatch row is `empty-tortilla-toggle-group` in `single` mode (a `radiogroup` with one roving
 * Tab stop). Label, helper and error text are `empty-tortilla-field`. The 2D area stays this
 * component's own: nothing else in the library is a two-axis control.
 *
 * ## Why the axes never mirror
 * Deliberately NOT direction-aware, unlike every other inline-axis widget in this library. The
 * saturation, hue and alpha axes are colour ramps, not a reading order, and each ramp is painted
 * by CSS — a `linear-gradient(to right, …)`, which does not mirror under RTL. Flipping only the
 * keys would leave the arrow and the gradient pointing opposite ways, so the strips are pinned
 * `dir="ltr"` and the thumbs use a physical `left`.
 *
 * ## Slots
 * - `label` — label content; falls back to the `label` prop
 * - `helper` — helper text; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; only rendered when `invalid`
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `labelClass`, `helperClass`, `errorClass`, `swatchClass`
 * - **CSS**: target `[data-part="gradient"|"hue-slider"|"alpha-slider"|"input-row"|"preview"|"hex-input"|"swatches"|"controls"]`;
 *   inside a strip the composed slider's own `track`/`range`/`thumb`/`input` parts; inside the
 *   swatch row each composed `[data-empty-tortilla-component-name="toggle"]` carries `data-value`
 * - **Strips**: style `[data-part="hue-slider"] [data-part="thumb"]` (and the alpha one) to draw
 *   the indicator; once it has a size the native thumb is faded out. To restyle the native
 *   `<input type=range>` instead, give its thumb pseudo-element `appearance: none` **and** an
 *   explicit size — Chrome collapses the pointer mapping of an unsized appearance-less thumb,
 *   so every click lands on the minimum.
 * - **State CSS**: `[data-empty-tortilla-component-name="color-picker"][data-state="disabled|invalid|default"]`
 *
 * The outer element (outer `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="color-picker"]` or the `empty-tortilla-color-picker` tag.
 * @part gradient - The 2D saturation/brightness `<div role="slider">` (with `showAlpha`, a checker underneath and the paint at the alpha's opacity)
 * @part gradient-white - White overlay of the area (carries the hue too with `showAlpha`)
 * @part gradient-black - Black overlay of the area
 * @part gradient-thumb - The area's thumb
 * @part hue-slider - Wrapper `<div>` painting the hue ramp around the composed slider
 * @part alpha-slider - Wrapper `<div>` painting the opacity ramp around the composed slider
 * @part input-row - `<div>` holding the preview and the hex input
 * @part preview - Colour preview `<div>`
 * @part hex-input - The hex `<input>` (never spell-checked, autocorrected or autofilled: a code, not a word)
 * @part controls - `<div>` holding the area, strips, hex row and swatches
 * @part swatches - Wrapper `<div>` around the composed toggle-group of swatches
 * @part helper - Helper text `<span>` (rendered by the composed field)
 * @part error - Error message `<span>` (rendered by the composed field)
 * @part status - Visually hidden live region that announces a refused hex (`statusLive`)
 */
@Component({
  tag: 'empty-tortilla-color-picker',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaColorPicker {
  @Element() host!: HTMLElement;

  /** The colour the picker loaded with: the reset target when there is no `defaultValue`. */
  private _loaded?: string;
  /** The colour as last committed: what a prevented Change restores. */
  private _committed?: string;
  private readonly _id = uniqueId('empty-tortilla-color-picker');

  private fc = formControl({
    name: () => this.name,
    value: () => this._output(),
    anchor: () => this._gradientEl,
    validity: () =>
      this.invalid ? { flags: { customError: true }, message: this.errorText } : undefined,
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: ([hex]) => {
      if (!hex || !hexToRgb(hex)) return;
      this._setHex(hex);
      this.value = this._output();
      this._committed = this.value;
    },
  });

  /**
   * The colour as a hex (`#rrggbb`, or `#rrggbbaa` with `showAlpha` below full opacity). A user
   * edit writes it, before the event fires; setting it fires no event.
   */
  @Prop({ mutable: true }) value?: string;

  /** The start colour when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string;

  /** Disables every control. */
  @Prop({ reflect: true }) disabled: boolean = false;
  /**
   * Locks the value without switching the control off: it stays focusable, tabbable
   * and selectable, and is announced read-only rather than disabled. Inherited from
   * an ancestor `empty-tortilla-fieldset` with `readonly` set.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /** Hex colours rendered as a swatch row: a list, or in HTML a comma list. */
  @Prop() swatches?: string[] | string;

  /** Shows the hex input row. */
  @Prop() showInput: boolean = true;

  /** `show-input="false"` turns it off, as on any other component (`booleanAttribute`). */
  @AttrDeserialize('showInput')
  readBooleanAttribute(value: string | null): boolean {
    return booleanAttribute(value);
  }

  /** Shows the opacity strip; the value then carries an alpha byte below full opacity. */
  @Prop() showAlpha: boolean = false;

  /** Visible label (use the `label` slot for rich content). */
  @Prop() label?: string;

  /** Helper text shown below the picker. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. */
  @Prop() errorText?: string;

  /** Marks the picker as invalid, showing the error slot/message. */
  @Prop({ reflect: true }) invalid?: boolean;

  /** The name the colour submits under. Works as an attribute or a property. */
  @Prop() name?: string;

  /**
   * Accessible name for the whole picker when there is no visible `label`. A host
   * `aria-label` moves here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the picker. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /**
   * Announced when a typed text is not a hex colour and is refused; `{text}` is what was
   * typed, `{value}` the colour kept.
   */
  @Prop() invalidHexText: string = '{text} is not a hex colour; kept {value}';

  /**
   * How urgently a screen reader hears the picker's announcements (a refused hex): `'polite'`
   * (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() statusLive: LiveMode = 'polite';

  /** Accessible name for the saturation/brightness area. */
  @Prop() saturationLabel: string = 'Saturation and brightness';

  /** Accessible name for the hue slider. */
  @Prop() hueLabel: string = 'Hue';

  /** Accessible name for the opacity slider. */
  @Prop() opacityLabel: string = 'Opacity';

  /** Accessible name for the hex input. */
  @Prop() hexLabel: string = 'Hex color value';

  /** `aria-valuetext` of the saturation/brightness area; `{saturation}` and `{brightness}` are percentages. */
  @Prop() saturationValueText: string = 'Saturation {saturation}%, Brightness {brightness}%';

  /** BCP 47 locale for the numbers this component shows; the page's own when unset. */
  @Prop() locale?: string;

  /** Accessible name for the swatch group. */
  @Prop() swatchesLabel: string = 'Color swatches';

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<label>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the helper `<span>`. */
  @Prop() helperClass?: string;

  /** CSS class(es) on the error `<span>`. */
  @Prop() errorClass?: string;

  /** CSS class(es) on each swatch button. */
  @Prop() swatchClass?: string;

  /**
   * How urgently a screen reader hears the error message when it appears: `'polite'`
   * (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() errorLive: LiveMode = 'polite';

  /** Fires on every move while the user drags the area or a strip, with the hex. */
  @Event({ bubbles: true, composed: true })
  emptyTortillaColorPickerInput!: EventEmitter<string>;

  /**
   * Fires when the user commits a colour, with the hex. Cancelable: `preventDefault()` puts
   * the colour from before the edit back.
   */
  @Event({ bubbles: true, composed: true, cancelable: true })
  emptyTortillaColorPickerChange!: EventEmitter<string>;

  /** Fires when focus enters the picker. */
  @Event() emptyTortillaColorPickerFocus!: EventEmitter<FocusEvent>;

  /** Fires when focus leaves the picker. */
  @Event() emptyTortillaColorPickerBlur!: EventEmitter<FocusEvent>;

  /** The announcement of a refused hex. */
  @State() private _status = '';

  @State() private _h = 0;
  @State() private _s = 0;
  @State() private _v = 0;
  @State() private _a = 100;
  /**
   * The hex a value, a typed hex or a swatch was applied from. HSV is the working model and
   * round-trips a hex with ±1 per channel, so the output keeps this exact hex until the hue
   * strip or the area moves the colour off it.
   */
  private _exact?: string;

  // Plain fields — not @State so typing in the hex input never triggers re-renders
  private _inputStr = '#000000';
  private _inputEl?: HTMLInputElement;
  private _gradientEl?: HTMLElement;

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old colour back) still moves the controls.
    watchHostWrites(this.host, ['value'], () => {
      if (!this.value || this.value === this._output()) return;
      this._setHex(this.value);
      this._committed = this._output();
      forceUpdate(this);
    });
  }

  disconnectedCallback() {
    this.fc.disconnect();
  }

  componentWillLoad() {
    // newSpecPage()'s first pass renders before a @State initializer is applied (the same gap
    // as for a prop's default), and the composed alpha slider seeds its value from `_a` on load.
    if (this._h === undefined) this._h = 0;
    if (this._s === undefined) this._s = 0;
    if (this._v === undefined) this._v = 0;
    if (this._a === undefined) this._a = 100;
    if (this._loaded === undefined) {
      this._applyHex(this.value ?? this.defaultValue ?? '#000000');
      this._loaded = this._output();
      this._committed = this._loaded;
      if (this.value === undefined || this.value === null) this.value = this._loaded;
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
    // Each swatch is its own colour: a functional requirement of the row, painted inline.
    this.host
      .querySelectorAll<HTMLElement>('[data-part="swatches"] [data-value]')
      .forEach((btn) => {
        btn.style.background = btn.getAttribute('data-value') ?? '';
      });
    // The strips' geometry, also functional: the composed slider renders its track (with the
    // thumb) as a block *above* the native input, so once a stylesheet sizes the thumb the
    // input is pushed below the painted ramp — clipped by any `overflow: hidden`, or simply
    // not where the pointer lands. The input stays the strip's flow element (the pointer and
    // keyboard target) and the track and thumb overlay it without taking the pointer; the
    // thumb's inline position is the slider's own and is left alone.
    this.host
      .querySelectorAll<HTMLElement>('[data-part="hue-slider"], [data-part="alpha-slider"]')
      .forEach((strip) => {
        const track = strip.querySelector<HTMLElement>('[data-part="track"]');
        const thumb = strip.querySelector<HTMLElement>('[data-part="thumb"]');
        const input = strip.querySelector<HTMLElement>('[data-part="input"]');
        const control = strip.querySelector<HTMLElement>('[data-part="control"]');
        if (control) control.style.position = 'relative';
        if (track)
          Object.assign(track.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
        if (thumb) {
          Object.assign(thumb.style, {
            position: 'absolute',
            top: '50%',
            translate: '-50% -50%',
            pointerEvents: 'none',
            zIndex: '1',
          });
        }
        if (input) {
          Object.assign(input.style, { display: 'block', width: '100%', margin: '0' });
          // A stylesheet that gives this component's thumb a size means it, not the native
          // control's thumb, is the indicator — otherwise the two circles show side by side.
          // Unstyled, the native thumb stays and is the indicator.
          const own = thumb ? thumb.getBoundingClientRect().width > 0 : false;
          input.style.opacity = own ? '0' : '';
        }
      });
    this.fc.sync();
  }

  /**
   * Back to `defaultValue` (else the loaded colour). A reset is not an edit, but a bound model
   * must hear it: Change fires when the colour changed, and cannot be prevented.
   */
  formResetCallback() {
    const before = this._output();
    this._setHex(
      this.defaultValue && hexToRgb(this.defaultValue)
        ? this.defaultValue
        : (this._loaded ?? '#000000'),
    );
    const out = this._output();
    this.value = out;
    this._committed = out;
    this.fc.sync();
    if (out !== before) this.emptyTortillaColorPickerChange.emit(out);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  /** The value as emitted: the hex, with an alpha byte only when opacity is shown and below full. */
  private _output(): string {
    const hex = this._toHex();
    return this.showAlpha && this._a < 100 ? hex + toHex2(Math.round((this._a / 100) * 255)) : hex;
  }

  @Watch('value')
  onValueProp(hex: string | undefined) {
    // Our own write-back is the colour already shown: re-applying it would round the area's
    // position through the hex.
    if (!hex || hex === this._output()) return;
    this._setHex(hex);
    this._committed = this._output();
    this.fc.sync();
  }

  /** A continuous edit (a drag): `value` follows (bindings read it), the form, then Input. */
  private _input() {
    const out = this._output();
    this._inputStr = out;
    if (this._inputEl) this._inputEl.value = out;
    if (this.value !== out) this.value = out;
    this.fc.sync();
    this.emptyTortillaColorPickerInput.emit(out);
  }

  /**
   * Commits the edit: Change with the colour, unless nothing changed since the last commit. A
   * prevented Change puts the committed colour back. Returns whether the edit stood.
   */
  private _commitChange(): boolean {
    const out = this._output();
    const previous = this._committed ?? out;
    if (out === previous) return true;
    const stood = commitChange(this.emptyTortillaColorPickerChange, out, previous, (v) => {
      if (v !== this._output()) this._setHex(v);
      this.value = v;
      this.fc.sync();
    });
    this._committed = this._output();
    return stood;
  }

  /** An edit that is its own commit (a key, a swatch, a typed hex): Input, then Change. */
  private _edit(): boolean {
    this._input();
    return this._commitChange();
  }

  /**
   * `hex` as the whole colour, opacity included (full when it carries no alpha byte): the
   * `value` prop, a reset, a restore, a prevented Change.
   */
  private _setHex(hex: string) {
    if (!hexToRgb(hex)) return;
    this._a = 100;
    this._applyHex(hex);
  }

  /**
   * Shows `hex` — from the `value` prop, the initial value, a reset or a swatch; the opacity is
   * kept unless `hex` carries its own. Not guarded by `readonly`: a read-only picker still shows
   * (and submits) the value it is given; every user path checks `readonly` itself.
   */
  private _applyHex(hex: string) {
    const rgb = hexToRgb(hex);
    if (!rgb) return;
    const [h, s, v] = rgbToHsv(...rgb);
    if (s > 0) this._h = h; // preserve current hue when color is achromatic
    this._s = s;
    this._v = v;
    // Use exact RGB hex, not _toHex() (which round-trips through HSV and drifts by ±1/channel)
    const canonical = rgbToHex(...rgb);
    this._exact = canonical;
    const alpha = hexAlpha(hex);
    if (this.showAlpha && alpha !== undefined) this._a = alpha;
    this._inputStr = this._output();
    if (this._inputEl) this._inputEl.value = this._inputStr;
  }

  private _toHex(): string {
    return this._exact ?? rgbToHex(...hsvToRgb(this._h ?? 0, this._s ?? 0, this._v ?? 0));
  }

  // ── Gradient (S on x-axis, V inverted on y-axis) ──────────────────────

  private _handleGradientPointerDown = (e: PointerEvent) => {
    // Primary button only: a right-click is the context menu, not a pick.
    if (this.isDisabled || this.readonly || e.button !== 0) return;
    // A second finger on the area while one drags is not a second drag.
    const started = startPointerDrag(e, {
      onMove: (ev) => this._applyGradientPos(ev),
      onEnd: () => this._commitChange(),
    });
    if (!started) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).focus();
    this._applyGradientPos(e);
  };

  private _applyGradientPos(e: PointerEvent) {
    const el = this._gradientEl;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = clamp(e.clientX - rect.left, 0, rect.width);
    const y = clamp(e.clientY - rect.top, 0, rect.height);
    this._exact = undefined;
    this._s = Math.round((x / rect.width) * 100);
    this._v = Math.round((1 - y / rect.height) * 100);
    this._input();
  }

  /** Physical keys on purpose — see "Why the axes never mirror" in the class doc. */
  private _handleGradientKeyDown = (e: KeyboardEvent) => {
    // Read-only refuses the keys as it refuses the pointer; Shift is the large step, and
    // Alt/Ctrl/Meta combinations are the browser's (Alt+ArrowLeft is Back).
    if (this.isDisabled || this.readonly || hasModifier(e)) return;
    const step = e.shiftKey ? 10 : 1;
    let changed = true;
    switch (e.key) {
      case 'ArrowRight':
        this._s = clamp(this._s + step, 0, 100);
        break;
      case 'ArrowLeft':
        this._s = clamp(this._s - step, 0, 100);
        break;
      case 'ArrowUp':
        this._v = clamp(this._v + step, 0, 100);
        break;
      case 'ArrowDown':
        this._v = clamp(this._v - step, 0, 100);
        break;
      case 'Home':
        this._s = 0;
        break;
      case 'End':
        this._s = 100;
        break;
      case 'PageUp':
        this._v = 100;
        break;
      case 'PageDown':
        this._v = 0;
        break;
      default:
        changed = false;
    }
    if (changed) {
      e.preventDefault();
      this._exact = undefined;
      this._edit();
    }
  };

  // ── Hue / alpha strips (composed sliders) ─────────────────────────────

  // The composed slider is single-valued here; its detail type also covers its range mode.
  private _handleHueInput = (e: CustomEvent<number | [number, number]>) => {
    e.stopPropagation();
    if (this.isDisabled || this.readonly) return;
    this._exact = undefined;
    this._h = clamp(Number(e.detail), 0, 360);
    this._input();
  };

  private _handleAlphaInput = (e: CustomEvent<number | [number, number]>) => {
    e.stopPropagation();
    if (this.isDisabled || this.readonly) return;
    this._a = clamp(Number(e.detail), 0, 100);
    this._input();
  };

  /**
   * A strip's own commit (its pointer released, a key) is this picker's commit; when this
   * Change is prevented, the strip's is too, so it moves back with the colour.
   */
  private _handleStripChange = (e: CustomEvent<number | [number, number]>) => {
    e.stopPropagation();
    if (this.isDisabled || this.readonly) return;
    if (!this._commitChange()) e.preventDefault();
  };

  // ── Hex input ─────────────────────────────────────────────────────────

  private _handleInputInput = (e: Event) => {
    // Track typed value without triggering a re-render
    this._inputStr = (e.target as HTMLInputElement).value;
  };

  private _handleInputChange = (e: Event) => {
    const val = (e.target as HTMLInputElement).value;
    this._inputStr = val;
    this._commitInput();
  };

  private _handleInputKeyDown = (e: KeyboardEvent) => {
    // The Enter a composing IME sends to accept a candidate is not a commit.
    if (e.key === 'Enter' && !isComposing(e)) {
      this._inputStr = (e.target as HTMLInputElement).value;
      this._commitInput();
    }
  };

  private _commitInput() {
    if (this.isDisabled || this.readonly) return;
    const rgb = hexToRgb(this._inputStr);
    // Enter commits, and the native `change` that follows it commits the same text again:
    // only a commit that changes the colour is reported.
    const before = this._output();
    if (rgb) {
      // Use the exact RGB hex — not the HSV round-trip — so the displayed value
      // matches what the user typed (round-trip drift can shift hex by ±1 per channel).
      const canonical = rgbToHex(...rgb);
      const [h, s, v] = rgbToHsv(...rgb);
      if (s > 0) this._h = h;
      this._s = s;
      this._v = v;
      this._exact = canonical;
      // A typed `#rrggbbaa` sets the opacity too.
      const alpha = hexAlpha(this._inputStr);
      if (this.showAlpha && alpha !== undefined) this._a = alpha;
      const out = this._output();
      this._inputStr = out;
      if (this._inputEl) this._inputEl.value = out;
      if (out !== before) this._edit();
      this._inputStr = this._output();
      if (this._inputEl) this._inputEl.value = this._inputStr;
    } else {
      // Not a colour: the field shows the kept colour again, and says so (a silent revert
      // would read as accepted).
      const typed = this._inputStr.trim();
      this._inputStr = this._output();
      if (this._inputEl) this._inputEl.value = this._inputStr;
      if (typed && typed !== this._inputStr)
        this._status = nextAnnouncement(
          this._status,
          fillTemplate(this.invalidHexText ?? '{text} is not a hex colour; kept {value}', {
            text: typed,
            value: this._inputStr,
          }),
        );
    }
  }

  // ── Swatches (composed toggle-group) ───────────────────────────────────

  private _handleSwatchChange = (e: CustomEvent<string[]>) => {
    e.stopPropagation();
    const hex = e.detail[0];
    // A single group never asks for none (the chosen swatch pressed again does nothing): an
    // empty detail is refused all the same, so the colour and the swatch stay.
    if (this.isDisabled || this.readonly || !hex) {
      e.preventDefault();
      return;
    }
    this._applyHex(hex);
    if (!this._edit()) e.preventDefault();
  };

  private _handleFocusIn = (e: FocusEvent) => {
    const from = e.relatedTarget as Node | null;
    if (from && this.host.contains(from)) return;
    this.emptyTortillaColorPickerFocus.emit(e);
  };

  private _handleFocusOut = (e: FocusEvent) => {
    const to = e.relatedTarget as Node | null;
    if (to && this.host.contains(to)) return;
    this.emptyTortillaColorPickerBlur.emit(e);
  };

  // ── Render ────────────────────────────────────────────────────────────

  /**
   * Disabled by an ancestor `<fieldset disabled>` (or the form), rather than by the
   * `disabled` prop — kept out of that reflected prop on purpose, so re-enabling the
   * group releases the control again. Same pattern as empty-tortilla-text-field.
   */
  @State() private formDisabled = false;

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  render() {
    const disabled = this.isDisabled || false;
    const showInput = this.showInput !== false; // default true; avoids spec-mode undefined
    const showAlpha = !!this.showAlpha;
    const hue = this._h,
      sat = this._s,
      val = this._v,
      alpha = this._a;
    const currentHex = this._toHex();
    const hueColor = `hsl(${hue}, 100%, 50%)`;
    const swatchList = toList(this.swatches);
    const locale = resolveLocale(this.host, this.locale);
    const selectedSwatch = swatchList.find((sw) => sw.toLowerCase() === currentHex);
    const state = disabled ? 'disabled' : this.invalid ? 'invalid' : 'default';
    const labelId = `${this._id}-label`;
    const hasLabel = !!this.label || hasSlotContent(this.host, 'label');
    const describedby = describedBy(this._id, {
      helper: hasHelper(this.host, this.helperText),
      error: !!this.invalid,
    });
    // The error describes the focusable controls too, not only the group around them.
    const errorId = this.invalid ? `${this._id}-error` : undefined;
    const groupLabelledby = hasLabel
      ? labelId
      : (this.ariaLabelledby ?? (this.ariaLabel ? undefined : this.fc.labelIds()));

    return (
      <div
        data-empty-tortilla-component-name="color-picker"
        class={this.outerClass}
        data-state={state}
        role="group"
        aria-label={!groupLabelledby ? this.ariaLabel || 'Color picker' : undefined}
        aria-labelledby={groupLabelledby}
        aria-describedby={describedby}
        aria-disabled={disabled ? 'true' : undefined}
        onFocusin={this._handleFocusIn}
        onFocusout={this._handleFocusOut}
      >
        <empty-tortilla-field
          errorLive={this.errorLive}
          for={this._id}
          labelId={labelId}
          label={this.label}
          invalid={this.invalid}
          state={state}
          helperText={this.helperText}
          errorText={this.errorText}
          labelClass={this.labelClass}
          helperClass={this.helperClass}
          errorClass={this.errorClass}
        >
          <slot name="label" slot="label" />

          <div data-part="controls">
            {/* 2D saturation–brightness area */}
            <div
              data-part="gradient"
              ref={(el?: HTMLElement) => {
                if (el) this._gradientEl = el;
              }}
              role="slider"
              aria-label={this.saturationLabel ?? 'Saturation and brightness'}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={sat}
              aria-valuetext={fillTemplate(
                this.saturationValueText ?? 'Saturation {saturation}%, Brightness {brightness}%',
                {
                  saturation: formatNumber(sat, locale),
                  brightness: formatNumber(val, locale),
                },
              )}
              aria-disabled={disabled ? 'true' : undefined}
              aria-readonly={this.readonly ? 'true' : undefined}
              aria-invalid={this.invalid ? 'true' : undefined}
              aria-describedby={errorId}
              tabIndex={disabled ? -1 : 0}
              style={{
                position: 'relative',
                // Structural: a 2-D drag surface, so a touch drag is ours and never a page pan.
                touchAction: 'none',
                // With an alpha strip the area fades like the colour does: a checker underneath,
                // the hue painted under the white overlay, both overlays at the alpha's opacity.
                background: showAlpha
                  ? 'repeating-conic-gradient(#cbd5e1 0 25%, #fff 0 50%) 0 0 / 16px 16px'
                  : hueColor,
              }}
              onPointerDown={this._handleGradientPointerDown}
              onKeyDown={this._handleGradientKeyDown}
            >
              <div
                data-part="gradient-white"
                style={{
                  position: 'absolute',
                  inset: '0',
                  background: showAlpha
                    ? `linear-gradient(to right, #fff, transparent), ${hueColor}`
                    : 'linear-gradient(to right, #fff, transparent)',
                  opacity: showAlpha ? String(this._a / 100) : undefined,
                  pointerEvents: 'none',
                }}
              />
              <div
                data-part="gradient-black"
                style={{
                  position: 'absolute',
                  inset: '0',
                  background: 'linear-gradient(to bottom, transparent, #000)',
                  opacity: showAlpha ? String(this._a / 100) : undefined,
                  pointerEvents: 'none',
                }}
              />
              <div
                data-part="gradient-thumb"
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: `${sat}%`,
                  top: `${100 - val}%`,
                  transform: 'translate(-50%, -50%)',
                  background: currentHex,
                  pointerEvents: 'none',
                }}
              />
            </div>

            {/* Hue strip: a slider pinned LTR inside the painted ramp */}
            <div
              data-part="hue-slider"
              dir="ltr"
              style={{
                position: 'relative',
                background: 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)',
              }}
            >
              <empty-tortilla-slider
                /* live-not-forwarded: outputLive: no output is shown on the hue strip */
                min={0}
                max={360}
                step={1}
                value={hue}
                ariaLabel={this.hueLabel ?? 'Hue'}
                disabled={disabled}
                readonly={this.readonly}
                onEmptyTortillaSliderInput={this._handleHueInput}
                onEmptyTortillaSliderChange={this._handleStripChange}
              />
            </div>

            {/* Alpha strip (optional) */}
            {showAlpha && (
              <div
                data-part="alpha-slider"
                dir="ltr"
                style={{
                  position: 'relative',
                  background: `linear-gradient(to right, transparent, ${currentHex})`,
                }}
              >
                <empty-tortilla-slider
                  /* live-not-forwarded: outputLive: no output is shown on the alpha strip */
                  min={0}
                  max={100}
                  step={1}
                  value={alpha}
                  ariaLabel={this.opacityLabel ?? 'Opacity'}
                  disabled={disabled}
                  readonly={this.readonly}
                  onEmptyTortillaSliderInput={this._handleAlphaInput}
                  onEmptyTortillaSliderChange={this._handleStripChange}
                />
              </div>
            )}

            {/* Hex input row */}
            {showInput && (
              <div data-part="input-row">
                <div
                  data-part="preview"
                  style={{
                    // The reported colour, alpha included; over a checker so opacity is visible.
                    background: showAlpha
                      ? `linear-gradient(${this._output()}, ${this._output()}), repeating-conic-gradient(#cbd5e1 0 25%, #fff 0 50%) 0 0 / 12px 12px`
                      : currentHex,
                  }}
                  aria-hidden="true"
                />
                <input
                  data-part="hex-input"
                  id={this._id}
                  type="text"
                  // A hex reads left to right on an RTL page too ("#ff0000", not "ff0000#").
                  dir="ltr"
                  form={NO_FORM}
                  // A hex code is not a word: no spell check (a reader says "misspelled" after
                  // every value), no autocorrect or capitalisation on a touch keyboard, no
                  // autofill suggestions over the picker.
                  spellcheck={false}
                  autocapitalize="off"
                  autocomplete="off"
                  style={{ minWidth: '0' }}
                  value={this._inputStr}
                  ref={(el?: HTMLInputElement) => {
                    if (!el) return;
                    this._inputEl = el;
                    // As the attribute: Firefox and Safari have a boolean `autocorrect`
                    // property, which turns the string "off" into "on".
                    if (el.getAttribute('autocorrect') !== 'off')
                      el.setAttribute('autocorrect', 'off');
                  }}
                  aria-label={this.hexLabel ?? 'Hex color value'}
                  aria-invalid={this.invalid ? 'true' : undefined}
                  aria-describedby={joinIds(describedby)}
                  disabled={disabled || undefined}
                  readOnly={this.readonly}
                  onInput={this._handleInputInput}
                  onChange={this._handleInputChange}
                  onKeyDown={this._handleInputKeyDown}
                />
              </div>
            )}

            {/* Swatch palette: an exclusive toggle-group with one roving Tab stop */}
            {swatchList.length > 0 && (
              <div data-part="swatches">
                <empty-tortilla-toggle-group
                  type="single"
                  ariaLabel={this.swatchesLabel ?? 'Color swatches'}
                  value={selectedSwatch}
                  disabled={disabled}
                  readonly={this.readonly}
                  onEmptyTortillaToggleGroupChange={this._handleSwatchChange}
                >
                  {swatchList.map((swatch) => (
                    <empty-tortilla-toggle-group-item
                      key={swatch}
                      value={swatch}
                      ariaLabel={swatch}
                      buttonClass={this.swatchClass}
                    />
                  ))}
                </empty-tortilla-toggle-group>
              </div>
            )}
          </div>

          <slot name="helper" slot="helper" />
          <slot name="error" slot="error" />
        </empty-tortilla-field>
        <SrStatus part="status" text={this._status} live={this.statusLive} />
      </div>
    );
  }
}
