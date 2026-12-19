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
import { startPointerDrag } from '../../../utils/drag';
import {
  adoptHostAria,
  commitChange,
  controlState,
  describedBy,
  formControl,
  hasHelper,
  joinIds,
} from '../../../utils/form-control';
import { SrStatus, nextAnnouncement } from '../../../utils/sr-status';
import { uniqueId } from '../../../utils/id';
import { hasSlotContent } from '../../../utils/slots';
import { type LiveMode } from '../../../utils/live';
import { NOT_DRAWN_STYLE } from '../../../utils/visually-hidden';

type Point = { x: number; y: number };

/** Why the pad could not export its drawing (`emptyTortillaSignaturePadError`). */
export interface SignaturePadError {
  /**
   * `'tainted'`: a cross-origin `value` was drawn without CORS, so the canvas could not be
   * read. The restored image is dropped and the value is the strokes alone.
   */
  reason: 'tainted';
  /** The error the browser threw. */
  error: unknown;
}

/** The `crossorigin` modes for a `value` loaded from another origin. */
export type SignaturePadCrossOrigin = 'anonymous' | 'use-credentials';

/**
 * `empty-tortilla-signature-pad` — draw a signature, submit it as an image.
 *
 * A `<canvas>` that records pen or finger strokes and a clear button. The value is a PNG
 * data URL, set on every completed stroke and submitted with the form under `name`; set
 * `value` (or `defaultValue`) to restore a signature. A stroke or a clear writes `value`, then
 * fires the cancelable `emptyTortillaSignaturePadChange`: `preventDefault()` takes it back.
 * Setting `value` from script, and `clear()`, fire nothing. A form reset returns to
 * `defaultValue` (else the value the pad loaded with). Read-only submits and is never invalid.
 *
 * A signature restored from another origin (a CDN, a bucket) needs `crossOrigin` and a server
 * that allows it: without CORS the canvas cannot be read back, so the restored image is dropped
 * on the next stroke and `emptyTortillaSignaturePadError` fires. Strokes are kept as points and redrawn, so the pad survives
 * a resize and a device-pixel-ratio change without a blurry bitmap.
 *
 * ```html
 * <empty-tortilla-signature-pad name="signature" label="Sign here" required></empty-tortilla-signature-pad>
 * ```
 *
 * ## What it is honest about
 * Drawing is a pointer gesture — there is no keyboard equivalent for a freehand line, and
 * this component does not pretend otherwise. What it does: the canvas is an image with an
 * accessible name and a description of its state, the clear button is a real `<button>`,
 * and every change is announced. A form that must accept a signature from a keyboard user
 * needs an alternative path — a typed-name field, an upload — beside this pad; the `helperText`
 * is the place to point at it.
 *
 * ## Getting the signature out
 * `value` (and `toDataURL(type)`) is the bitmap; `toSVG()` traces the strokes drawn on this
 * pad as vector paths, for a document that must print sharp at any size.
 *
 * ## Label, helper and error
 * The label / helper / error trio is the composed `empty-tortilla-field`'s, as for the other
 * form controls: the label (with the field's required indicator when `required`) names the
 * canvas through `aria-labelledby`, the helper and error describe it. The canvas stays the
 * validation anchor a blocked submit focuses.
 *
 * ## Slots
 * - `label` — label content; falls back to the `label` prop
 * - `helper` — helper text; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; only rendered when `invalid` is set
 * - `actions` — extra buttons beside Clear (a download, a submit); disable them yourself on `emptyTortillaSignaturePadChange`
 * - `clear` — custom content for the clear button
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `labelClass`, `canvasClass`, `clearButtonClass`, `actionsClass`, `helperClass`, `errorClass`
 * - **State CSS**: `[data-empty-tortilla-component-name="signature-pad"][data-state="empty"|"signed"|"disabled"|"readonly"|"invalid"]`
 *
 * The outer element carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="signature-pad"]` or the `empty-tortilla-signature-pad` tag.
 * @part canvas - The `<canvas>` (`role="img"`)
 * @part actions - Row holding the clear button and the `actions` slot
 * @part clear-button - The clear `<button>`
 * @part helper - Helper text `<span>` (rendered by the composed field)
 * @part error - Error message `<span>`, `role="alert"` (rendered by the composed field)
 * @part status - The visually-hidden live region
 *
 * The label is composed via `empty-tortilla-field` and `empty-tortilla-label` — its own parts
 * (`required-indicator`, `start`, `end`) live one level deeper, inside
 * `empty-tortilla-signature-pad empty-tortilla-label`; the field's `control` part wraps the
 * canvas and the actions.
 */
@Component({
  tag: 'empty-tortilla-signature-pad',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaSignaturePad {
  @Element() host!: HTMLElement;

  private canvasEl?: HTMLCanvasElement;
  /** The value the pad loaded with: the reset target when there is no `defaultValue`. */
  private loadedValue?: string;

  private fc = formControl({
    name: () => this.name,
    // Empty submits nothing, as an empty file input.
    value: () => this.value || null,
    // The canvas is the anchor a blocked native submit focuses (`tabindex="-1"`: focusable for
    // that, never a tab stop — it has no keyboard interaction of its own).
    anchor: () => this.canvasEl,
    validity: () => {
      if (this.required && !this.value)
        return {
          flags: { valueMissing: true },
          message: this.requiredMessage ?? 'Sign to continue',
        };
      if (this.invalid) return { flags: { customError: true }, message: this.errorText };
      return undefined;
    },
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: ([v]) => {
      this.value = v ?? '';
    },
  });
  private strokes: Point[][] = [];
  /**
   * The bitmap of a `value` set from outside (a restored signature), once loaded. Strokes drawn
   * since sit on it, so a repaint (a pen change, a resize) draws it first, then the strokes.
   */
  private restored?: HTMLImageElement;
  private current: Point[] | null = null;
  private _generatedId?: string;

  /** The signature as a PNG data URL; empty when nothing is drawn. Setting it fires no event. */
  @Prop({ mutable: true }) value?: string;

  /** The start signature when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string;

  /** The name the signature is submitted under. Works as an attribute or a property. */
  @Prop() name?: string;

  /**
   * `crossorigin` for a `value` loaded from another origin (a stored signature on a CDN): with
   * a server that allows it, the pad can still export once it is drawn on.
   */
  @Prop() crossOrigin?: SignaturePadCrossOrigin;

  /** Visible label and the canvas's accessible name. */
  @Prop() label: string = 'Signature';

  /** Text under the pad — the place to name a keyboard alternative. */
  @Prop() helperText?: string;

  /** Error text, shown when `invalid`. */
  @Prop() errorText?: string;

  /** Accessible name of the clear button. */
  @Prop() clearLabel: string = 'Clear signature';

  /** Described state of the empty canvas. */
  @Prop() emptyLabel: string = 'Empty';

  /** Described state of a signed canvas. */
  @Prop() signedLabel: string = 'Signed';

  /** Added to the canvas's description while `required` (the visible marker is hidden from screen readers). */
  @Prop() requiredLabel: string = 'Required';

  /** The validation message while `required` and nothing is drawn. */
  @Prop() requiredMessage: string = 'Sign to continue';

  /** Announced after a stroke. */
  @Prop() strokeLabel: string = 'Signature updated';

  /** Announced after clearing. */
  @Prop() clearedLabel: string = 'Signature cleared';

  /**
   * Pen colour — any CSS colour. `currentColor` is the canvas's own computed `color` at the
   * time it paints (a canvas cannot resolve it), so a themed stylesheet can colour the ink; a
   * change of `penColor` (or `penWidth`) re-inks the strokes already drawn.
   */
  @Prop() penColor: string = '#000000';

  /** Pen width in CSS pixels. */
  @Prop() penWidth: number = 2;

  /** Canvas width in CSS pixels — structural, the bitmap needs a size. */
  @Prop() width: number = 400;

  /** Canvas height in CSS pixels. */
  @Prop() height: number = 160;

  /** Disables drawing and the clear button. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Shows the signature without allowing changes; it is still submitted, and never invalid. */
  @Prop({ reflect: true }) readonly?: boolean;

  /** A signature is required for the form to be valid (`valueMissing`, `requiredMessage`). */
  @Prop({ reflect: true }) required?: boolean;

  /** Marks the pad invalid, showing `errorText`; the form does not submit. */
  @Prop({ reflect: true }) invalid?: boolean;

  /**
   * Accessible name of the canvas, in place of the label. A host `aria-label` moves here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the canvas. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Extra ids for the canvas's `aria-describedby`. */
  @Prop() ariaDescribedby?: string;

  /** Id for the canvas. */
  @Prop() padId?: string;

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the label (the composed `empty-tortilla-label`). */
  @Prop() labelClass?: string;

  /** CSS class(es) on the canvas. */
  @Prop() canvasClass?: string;

  /** CSS class(es) on the clear button (`[data-part="clear-button"]`). */
  @Prop() clearButtonClass?: string;

  /** CSS class(es) on the row holding the clear button and the `actions` slot. */
  @Prop() actionsClass?: string;

  /** CSS class(es) on the helper text. */
  @Prop() helperClass?: string;

  /** CSS class(es) on the error text. */
  @Prop() errorClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements: `'polite'` (default)
   * waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the error message when it appears: `'polite'`
   * (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() errorLive: LiveMode = 'polite';

  /**
   * Fires after the user ends a stroke or clears the pad, with the data URL (empty when
   * cleared). Cancelable: `preventDefault()` takes the stroke (or the clear) back.
   */
  @Event({ cancelable: true }) emptyTortillaSignaturePadChange!: EventEmitter<string>;

  /** Fires when the user clears the pad (after a Change that was not prevented). */
  @Event() emptyTortillaSignaturePadClear!: EventEmitter<void>;

  /**
   * Fires when the drawing cannot be exported: a cross-origin `value` without CORS tainted
   * the canvas. The restored image is dropped, and the value is the strokes alone.
   */
  @Event() emptyTortillaSignaturePadError!: EventEmitter<SignaturePadError>;

  @State() private message = '';
  @State() private drawing = false;
  @State() private formDisabled = false;

  connectedCallback() {
    this.fc.connect(this.host);
  }

  disconnectedCallback() {
    this.fc.disconnect();
  }

  componentWillLoad() {
    this._generatedId = this._generatedId ?? uniqueId('empty-tortilla-signature-pad');
    if (this.loadedValue === undefined) {
      if (this.value === undefined || this.value === null) this.value = this.defaultValue ?? '';
      this.loadedValue = this.value;
    }
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  componentDidLoad() {
    this.setupCanvas();
    if (this.value) this.paintValue(this.value);
  }

  componentDidRender() {
    this.fc.sync();
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  @Watch('width')
  @Watch('height')
  onSizeChange() {
    // The bitmap is sized here and in `componentDidLoad` only — never through the vdom, whose
    // write of the attribute would reset it to 1× (blank, without the scale) on a HiDPI screen.
    this.setupCanvas();
    this.redraw();
  }

  @Watch('penColor')
  @Watch('penWidth')
  onPenChange() {
    // Strokes drawn on this pad re-ink (over the restored bitmap they were drawn on, if any);
    // a restored bitmap alone has no strokes and is left as it is.
    if (this.strokes.length) this.redraw();
  }

  @Watch('value')
  onValueChange(value: string | undefined) {
    this.fc.sync();
    // A value set from outside replaces the strokes; one we produced ourselves already matches.
    if (!value) {
      this.strokes = [];
      this.restored = undefined;
      this.redraw();
    } else if (value !== this.lastEmitted) {
      this.strokes = [];
      this.paintValue(value);
    }
  }

  /**
   * Back to `defaultValue` (else the value the pad loaded with). A reset is not an edit, but a
   * bound model must hear it: Change fires when the value changed, and cannot be prevented.
   */
  formResetCallback() {
    const next = this.defaultValue ?? this.loadedValue ?? '';
    if (next === (this.value ?? '')) return;
    this.strokes = [];
    this.restored = undefined;
    this.current = null;
    this.lastEmitted = '';
    this.value = next;
    this.emptyTortillaSignaturePadChange.emit(next);
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  /** Clears the pad. A programmatic write: fires no event. */
  @Method()
  async clear(): Promise<void> {
    this.wipe();
    this.value = '';
  }

  /**
   * The signature as a data URL of the given type, or an empty string when nothing is drawn
   * (or the canvas cannot be read: see `crossOrigin`).
   */
  @Method()
  async toDataURL(type = 'image/png'): Promise<string> {
    if (!this.canvasEl || this.strokes.length === 0) return '';
    try {
      return this.canvasEl.toDataURL(type);
    } catch {
      return '';
    }
  }

  /**
   * The signature as an SVG document: one `<path>` per stroke, in the pen colour and width,
   * on a transparent ground the size of the pad — vector, so it prints and scales without
   * blur. Empty when nothing is drawn. A signature restored through `value` is a bitmap and
   * has no strokes to trace; only what was drawn on this pad is exported.
   */
  @Method()
  async toSVG(): Promise<string> {
    if (this.strokes.length === 0) return '';
    const width = this.width ?? 400;
    const height = this.height ?? 160;
    const n = (v: number) => String(Math.round(v * 100) / 100);
    const paths = this.strokes.map((stroke) => {
      const [first, ...rest] = stroke;
      // A tap is a dot: a zero-length line still gets its round caps.
      const d =
        rest.length === 0
          ? `M${n(first.x)} ${n(first.y)}l0.01 0`
          : `M${n(first.x)} ${n(first.y)}${rest.map((p) => `L${n(p.x)} ${n(p.y)}`).join('')}`;
      return `<path d="${d}"/>`;
    });
    const color = (this.penColor ?? '#000000').replace(/"/g, '&quot;');
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" ` +
      `viewBox="0 0 ${width} ${height}" fill="none" stroke="${color}" ` +
      `stroke-width="${this.penWidth ?? 2}" stroke-linecap="round" stroke-linejoin="round">` +
      `${paths.join('')}</svg>`
    );
  }

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  private get locked(): boolean {
    return this.isDisabled || !!this.readonly;
  }

  private lastEmitted = '';

  private resolvedId(): string {
    return this.padId ?? this._generatedId ?? '';
  }

  // --- Canvas ---

  private context(): CanvasRenderingContext2D | null {
    return this.canvasEl?.getContext?.('2d') ?? null;
  }

  private setupCanvas() {
    const canvas = this.canvasEl;
    if (!canvas) return;
    const ratio = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    canvas.width = (this.width ?? 400) * ratio;
    canvas.height = (this.height ?? 160) * ratio;
    const ctx = this.context();
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  private redraw() {
    const ctx = this.context();
    if (!ctx) return;
    ctx.clearRect(0, 0, this.width ?? 400, this.height ?? 160);
    ctx.strokeStyle = this.ink();
    ctx.lineWidth = this.penWidth ?? 2;
    if (this.restored) ctx.drawImage(this.restored, 0, 0, this.width ?? 400, this.height ?? 160);
    for (const stroke of this.strokes) this.drawStroke(ctx, stroke);
  }

  /** The pen colour as the canvas can paint it: `currentColor` read from the canvas's style. */
  private ink(): string {
    const color = this.penColor ?? '#000000';
    if (color.trim().toLowerCase() !== 'currentcolor' || !this.canvasEl) return color;
    const computed =
      typeof getComputedStyle === 'function' ? getComputedStyle(this.canvasEl).color : '';
    return computed || '#000000';
  }

  private drawStroke(ctx: CanvasRenderingContext2D, stroke: Point[]) {
    if (stroke.length === 0) return;
    ctx.beginPath();
    ctx.moveTo(stroke[0].x, stroke[0].y);
    if (stroke.length === 1) ctx.lineTo(stroke[0].x + 0.01, stroke[0].y);
    for (const p of stroke.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }

  private paintValue(value: string) {
    const ctx = this.context();
    if (!ctx || typeof Image === 'undefined') return;
    const img = new Image();
    // Before `src`: the request is made with the mode set.
    if (this.crossOrigin && !/^(data|blob):/i.test(value)) img.crossOrigin = this.crossOrigin;
    img.onload = () => {
      // A later value (or a clear) won the race: this bitmap is no longer the pad's.
      if (this.value !== value) return;
      this.restored = img;
      this.redraw();
    };
    img.src = value;
  }

  /** The pointer in the drawing's own coordinates, however wide the canvas is rendered. */
  private point(e: PointerEvent): Point {
    const canvas = this.canvasEl as HTMLCanvasElement;
    const rect = canvas.getBoundingClientRect();
    // The bitmap fills the content box, so a styled border or padding is stepped over
    // before scaling the rendered size back to the bitmap's.
    const cs = getComputedStyle(canvas);
    const px = (v: string) => parseFloat(v) || 0;
    const left = px(cs.borderLeftWidth) + px(cs.paddingLeft);
    const top = px(cs.borderTopWidth) + px(cs.paddingTop);
    const w = rect.width - left - px(cs.borderRightWidth) - px(cs.paddingRight);
    const h = rect.height - top - px(cs.borderBottomWidth) - px(cs.paddingBottom);
    const sx = w > 0 ? (this.width ?? 400) / w : 1;
    const sy = h > 0 ? (this.height ?? 160) / h : 1;
    return { x: (e.clientX - rect.left - left) * sx, y: (e.clientY - rect.top - top) * sy };
  }

  private handlePointerDown = (e: PointerEvent) => {
    if (this.locked || e.button !== 0 || !this.canvasEl) return;
    const ctx = this.context();
    // A second finger or a palm while signing is refused before it touches the stroke.
    const started = startPointerDrag(
      e,
      {
        onMove: (ev) => {
          if (!this.current) return;
          const p = this.point(ev);
          const prev = this.current[this.current.length - 1];
          this.current.push(p);
          if (ctx) {
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
          }
        },
        onEnd: () => this.endStroke(),
      },
      this.canvasEl,
    );
    if (!started) return;
    e.preventDefault();
    this.current = [this.point(e)];
    this.drawing = true;
    if (ctx) {
      ctx.strokeStyle = this.ink();
      ctx.lineWidth = this.penWidth ?? 2;
      this.drawStroke(ctx, this.current);
    }
  };

  /**
   * The canvas as a PNG data URL. A cross-origin bitmap drawn without CORS taints it and the
   * browser refuses: the restored image is dropped (resizing the bitmap makes it readable
   * again), the strokes are redrawn alone, and `emptyTortillaSignaturePadError` says so.
   */
  private exportCanvas(): string {
    const canvas = this.canvasEl;
    if (!canvas?.toDataURL) return '';
    try {
      return canvas.toDataURL('image/png');
    } catch (error) {
      this.restored = undefined;
      this.setupCanvas();
      this.redraw();
      this.emptyTortillaSignaturePadError.emit({ reason: 'tainted', error });
      try {
        return canvas.toDataURL('image/png');
      } catch {
        return '';
      }
    }
  }

  private endStroke() {
    const stroke = this.current;
    if (stroke) this.strokes.push(stroke);
    this.current = null;
    this.drawing = false;
    const previous = this.value ?? '';
    const before = { restored: this.restored, emitted: this.lastEmitted };
    const url = this.exportCanvas();
    const stood = commitChange(
      this.emptyTortillaSignaturePadChange,
      url,
      previous,
      (v) => {
        this.lastEmitted = v;
        this.value = v;
      },
      () => this.fc.sync(),
    );
    if (!stood) {
      // Taken back: the stroke goes, the pad shows what it showed before.
      if (stroke) this.strokes.pop();
      this.restored = before.restored;
      this.lastEmitted = before.emitted;
      this.redraw();
      return;
    }
    this.message = nextAnnouncement(this.message, this.strokeLabel ?? 'Signature updated');
  }

  /** Strokes, restored bitmap and canvas cleared; `value` is the caller's to write. */
  private wipe() {
    this.strokes = [];
    this.restored = undefined;
    this.current = null;
    this.redraw();
    this.lastEmitted = '';
  }

  /** The clear button: a user edit, so Change fires (and can take it back), then Clear. */
  private userClear() {
    const before = {
      strokes: this.strokes,
      restored: this.restored,
      emitted: this.lastEmitted,
      value: this.value ?? '',
    };
    this.wipe();
    const stood = commitChange(
      this.emptyTortillaSignaturePadChange,
      '',
      before.value,
      (v) => {
        // Marked as the pad's own, so the value watcher does not repaint over the strokes.
        this.lastEmitted = v;
        this.value = v;
      },
      () => this.fc.sync(),
    );
    if (!stood) {
      this.strokes = before.strokes;
      this.restored = before.restored;
      this.lastEmitted = before.emitted;
      this.redraw();
      return;
    }
    this.message = nextAnnouncement(this.message, this.clearedLabel ?? 'Signature cleared');
    this.emptyTortillaSignaturePadClear.emit();
  }

  render() {
    const id = this.resolvedId();
    const signed = !!this.value;
    const state = controlState(
      { disabled: this.isDisabled, readonly: this.readonly, invalid: this.invalid },
      signed ? 'signed' : 'empty',
    );
    const labelId = `${id}-label`;
    const described = describedBy(id, {
      helper: hasHelper(this.host, this.helperText),
      // Only while the error has something to say: the field renders its part whenever `invalid`.
      error: !!this.invalid && (!!this.errorText || hasSlotContent(this.host, 'error')),
      extra: joinIds(this.ariaDescribedby, `${id}-state`, this.required ? `${id}-required` : ''),
    });
    const ownLabel = !!this.label || hasSlotContent(this.host, 'label');
    // `ariaLabel` replaces the label; without a label of its own, an external `<label for>` names it.
    const labelledBy =
      this.ariaLabelledby ??
      (this.ariaLabel ? undefined : ownLabel ? labelId : (this.fc.labelIds() ?? labelId));
    return (
      <div
        data-empty-tortilla-component-name="signature-pad"
        data-state={state}
        data-drawing={this.drawing ? 'true' : undefined}
        class={this.outerClass}
      >
        <SrStatus live={this.live} part="status" text={this.message} />
        <empty-tortilla-field
          errorLive={this.errorLive}
          for={id}
          labelId={labelId}
          label={this.label ?? 'Signature'}
          required={this.required}
          invalid={this.invalid}
          state={state}
          helperText={this.helperText}
          errorText={this.errorText}
          labelClass={this.labelClass}
          helperClass={this.helperClass}
          errorClass={this.errorClass}
        >
          <slot name="label" slot="label" />
          <canvas
            data-part="canvas"
            id={id}
            class={this.canvasClass}
            role="img"
            tabIndex={-1}
            aria-label={this.ariaLabelledby ? undefined : (this.ariaLabel ?? undefined)}
            aria-labelledby={labelledBy}
            aria-describedby={described}
            aria-disabled={this.isDisabled ? 'true' : undefined}
            // No aria-readonly: ARIA doesn't allow it on role img (axe aria-allowed-attr).
            aria-invalid={this.invalid ? 'true' : undefined}
            // No width/height attributes: `setupCanvas` owns the bitmap size (× the pixel ratio).
            // Structural: a touch drag draws instead of scrolling, a mouse drag draws instead
            // of selecting. `width`/`height` are the drawing's coordinate space; the canvas
            // shrinks to its container (WCAG 1.4.10 reflow) at the same aspect ratio, and
            // point() maps the pointer back into that space.
            style={{
              touchAction: 'none',
              userSelect: 'none',
              width: `${this.width ?? 400}px`,
              maxWidth: '100%',
              height: 'auto',
              aspectRatio: `${this.width ?? 400} / ${this.height ?? 160}`,
            }}
            ref={(el) => (this.canvasEl = el)}
            onPointerDown={this.handlePointerDown}
          />
          <span id={`${id}-state`} hidden>
            {signed ? (this.signedLabel ?? 'Signed') : (this.emptyLabel ?? 'Empty')}
          </span>
          {this.required && (
            // By an inline style, not `hidden`: it may join after the field's first render.
            <span key="required" id={`${id}-required`} style={NOT_DRAWN_STYLE}>
              {this.requiredLabel ?? 'Required'}
            </span>
          )}
          <div data-part="actions" class={this.actionsClass}>
            <button
              type="button"
              data-part="clear-button"
              class={this.clearButtonClass}
              // Native `disabled` only while the pad is locked. With nothing to clear the button
              // stays focusable (aria-disabled, a no-op), so clearing never drops focus to <body>.
              disabled={this.locked}
              aria-disabled={!this.locked && !signed ? 'true' : undefined}
              aria-label={this.clearLabel ?? 'Clear signature'}
              onClick={() => {
                if (signed) this.userClear();
              }}
            >
              <slot name="clear">{this.clearLabel ?? 'Clear signature'}</slot>
            </button>
            <slot name="actions" />
          </div>
          <slot name="helper" slot="helper" />
          <slot name="error" slot="error" />
        </empty-tortilla-field>
      </div>
    );
  }
}
