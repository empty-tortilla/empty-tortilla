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
  adoptHostAria,
  commitChange,
  controlState,
  describedBy,
  formControl,
  hasHelper,
  joinIds,
  watchHostWrites,
} from '../../../utils/form-control';
import { resolveLocale } from '../../../utils/locale';
import { hasSlotContent } from '../../../utils/slots';
import { startPointerDrag } from '../../../utils/drag';
import { fillTemplate } from '../../../utils/format';
import { formatNumber } from '../../../utils/number-format';
import { SrStatus, nextAnnouncement } from '../../../utils/sr-status';
import { uniqueId } from '../../../utils/id';
import { hasModifier } from '../../../utils/keys';
import { whileConnected } from '../../../utils/while-connected';
import { type LiveMode } from '../../../utils/live';
import { NOT_DRAWN_STYLE } from '../../../utils/visually-hidden';

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The `crossorigin` modes for a cross-origin image. */
export type ImageCropperCrossOrigin = 'anonymous' | 'use-credentials';

type Edge = 'n' | 'e' | 's' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
/** The single-pointer buttons `showControls` renders, in order. */
type ControlAction =
  | 'move-left'
  | 'move-right'
  | 'move-up'
  | 'move-down'
  | 'wider'
  | 'narrower'
  | 'taller'
  | 'shorter';
const ACTIONS: ControlAction[] = [
  'move-left',
  'move-right',
  'move-up',
  'move-down',
  'wider',
  'narrower',
  'taller',
  'shorter',
];
const EDGES: Edge[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
/** Where each handle sits on the crop box, as percentages of its own size. */
const HANDLE_POS: Record<Edge, [string, string]> = {
  nw: ['0%', '0%'],
  n: ['50%', '0%'],
  ne: ['100%', '0%'],
  e: ['100%', '50%'],
  se: ['100%', '100%'],
  s: ['50%', '100%'],
  sw: ['0%', '100%'],
  w: ['0%', '50%'],
};

/**
 * `empty-tortilla-image-cropper` — a crop box over an image, with a canvas export.
 *
 * ## Model
 * The image is shown at whatever size the stylesheet gives it (the `<img>` is `display: block`
 * with no size of its own — set `width` on `[data-part="image"]`; the component keeps it at
 * most 100% of the stage with an inline `max-width`, for reflow, so a narrower cap of your own
 * goes on a wrapper or the outer element, not on the image); the crop box
 * is positioned over it in **natural image pixels**: `value`/`defaultValue` are
 * `{ x, y, width, height }` in the source bitmap's coordinates, and so are `emptyTortillaImageCropperInput`
 * (every step), `emptyTortillaImageCropperChange` (once per gesture) and the form value (the
 * committed rect as JSON under `name`). The component measures the rendered image to map between the two spaces,
 * so a responsive image keeps the same crop as it shrinks.
 *
 * A gesture (a drag, a key press, a control button) writes `value`, then fires the cancelable
 * `emptyTortillaImageCropperChange`: `preventDefault()` puts the box back. Setting `value` from
 * script — even to the rect it already holds — moves the box and fires nothing, and so do
 * `setCrop()` and `reset()`. A form reset returns to `defaultValue`, else the rect the cropper
 * resolved when its image loaded. With `name`, the host submits the rect (works as an attribute
 * or a property); `required` blocks a submit while there is no crop (no image), read-only
 * submits and is never invalid.
 *
 * - **Move**: drag the crop box, or focus it and use the arrow keys (`keyboardStep` natural px;
 *   Shift multiplies by ten).
 * - **Resize**: drag any of the eight handles (`data-edge`), or hold Ctrl/⌘ with the arrows
 *   (Right/Down grow, Left/Up shrink). `aspectRatio` (width ÷ height, e.g. `1` or `16/9`) locks
 *   the shape; `minWidth`/`minHeight` bound it. The box never leaves the image.
 * - **Export**: `toCanvas()`, `toDataURL()`, `toBlob()` draw the cropped region from the
 *   source bitmap — cross-origin images need `crossOrigin` and a permitting server, or the
 *   canvas is tainted and the export throws, as with any canvas.
 * - `initialArea` (0–1, default 0.8) sizes the default crop as a share of the largest box that
 *   fits (the whole image, or the largest `aspectRatio` box), centred.
 *
 * - **Without dragging** (WCAG 2.5.7): `showControls` renders a row of buttons
 *   (`controls` part, `role="group"` named `controlsLabel`) that move the box and change its
 *   width and height one `keyboardStep` per click or tap — `move-left`, `move-right`,
 *   `move-up`, `move-down`, `wider`, `narrower`, `taller`, `shorter` (`data-action` on each
 *   `control-button`; each text is a prop). Each press commits like a key press and is
 *   announced — at an edge too, where the box cannot move. Off by default: dragging and the keyboard stay the primary paths.
 *
 * - **Screen readers and touch**: the arrow keys reach the crop box wherever the reader passes
 *   keys to the page — NVDA's and JAWS's focus mode, Orca's focus mode, VoiceOver on macOS. The
 *   box is a `group`, and in browse mode (NVDA and JAWS on Windows, Orca on Linux) the reader
 *   keeps the arrows to move its reading cursor; TalkBack on Android and VoiceOver on iOS cannot
 *   send them at all. The box keeps its role rather than taking one (`application`, `slider`)
 *   that would change how each reader treats it. **`showControls` is the path that works in
 *   every screen reader and on touch**: plain buttons, activated with Enter or Space, a double
 *   tap or a click in every mode, each step announced. Turn it on wherever a screen-reader or
 *   touch user has to crop, and say the keys in `helperText` for the users who can use them.
 *
 * The box's accessible name is the visible label followed by `cropLabel` filled with the rect
 * (`aria-labelledby`), through `Intl.NumberFormat` with `locale`; the rect text is announced
 * after a keyboard step or a button press. A pointer drag changes the name and the form value
 * once, when it commits, not on every step. Read-only is said in the box's description
 * (`readonlyLabel`): `aria-readonly` is not allowed on its `group` role.
 *
 * ## Label, helper and error
 * The label / helper / error trio is the composed `empty-tortilla-field`'s, as for the other
 * form controls (the field's required indicator shows when `required`). The crop box stays the
 * validation anchor a blocked submit focuses (the root, until an image has loaded).
 *
 * ## Slots
 * - `label` — label content; falls back to the `label` prop
 * - `helper` — helper text; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; only rendered when `invalid` is set
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `labelClass`, `stageClass`, `imageClass`, `cropClass`, `handleClass`, `controlsClass`, `controlButtonClass`, `helperClass`, `errorClass`
 * - **CSS**: target `[data-part="stage"|"image"|"crop"|"handle"]`, `[data-part="handle"][data-edge="se"]` etc.
 *   A handle has a position but no size — give it one. Dim the rest of the image with
 *   `[data-part="crop"] { box-shadow: 0 0 0 9999px rgba(0 0 0 / .5) }` on an `overflow: hidden` stage.
 * - **State CSS**: `[data-empty-tortilla-component-name="image-cropper"][data-state="disabled"|"readonly"|"invalid"|"default"]`,
 *   `[data-part="crop"][data-dragging="move"|"resize"]`, `[data-loaded="true"]` on the outer element
 *
 * The outer element carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="image-cropper"]` or the `empty-tortilla-image-cropper` tag.
 * @part stage - `position: relative` wrapper around image and crop box
 * @part image - The `<img>`
 * @part crop - The focusable crop box (`role="group"`, named by `cropLabel`)
 * @part handle - Eight resize handles with `data-edge` (`aria-hidden`)
 * @part controls - `showControls`: the `role="group"` row of move/resize buttons
 * @part control-button - `showControls`: one move/resize `<button>` (`data-action`)
 * @part helper - Helper text `<span>` (rendered by the composed field)
 * @part error - Error message `<span>`, `role="alert"` (rendered by the composed field)
 * @part status - Visually-hidden live region for keyboard announcements
 *
 * The label is composed via `empty-tortilla-field` and `empty-tortilla-label` — its own parts
 * (`required-indicator`, `start`, `end`) live one level deeper, inside
 * `empty-tortilla-image-cropper empty-tortilla-label`; the field's `control` part wraps the
 * stage and the controls.
 */
@Component({
  tag: 'empty-tortilla-image-cropper',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaImageCropper {
  @Element() host!: HTMLElement;

  private _id!: string;
  /** The rect resolved when the first image loaded: the reset target without `defaultValue`. */
  private loadedCrop?: CropRect;

  private fc = formControl({
    name: () => this.name,
    value: () => {
      // The committed rect: a pointer drag reaches the form once, at its commit.
      const c = this.settledCrop;
      return c
        ? JSON.stringify({
            x: Math.round(c.x),
            y: Math.round(c.y),
            width: Math.round(c.width),
            height: Math.round(c.height),
          })
        : null;
    },
    // The crop box is the anchor a blocked native submit focuses. It shows only once an image
    // has loaded; until then the root stands in (focusable by script only, see `render`).
    anchor: () =>
      this.boxShown
        ? (this.cropEl ?? this.host.querySelector<HTMLElement>('[data-part="crop"]'))
        : this.rootEl,
    validity: () => {
      if (this.required && !this.crop)
        return {
          flags: { valueMissing: true },
          message: this.requiredMessage ?? 'Choose an image to crop',
        };
      if (this.invalid) return { flags: { customError: true }, message: this.errorText };
      return undefined;
    },
    disabled: () => !!this.disabled || this.formDisabled,
    readonly: () => !!this.readonly,
    restore: ([saved]) => {
      try {
        const rect = this.parseRect(JSON.parse(saved ?? '') as CropRect);
        if (rect) this.value = rect;
      } catch {
        // Not a rect: nothing to restore.
      }
    },
  });
  private imgEl?: HTMLImageElement;
  private cropEl?: HTMLElement;
  private rootEl?: HTMLElement;
  private gestureStart?: CropRect;
  /** The image's ResizeObserver, re-wired after a DOM move (`utils/while-connected`). */
  private resizeWiring = whileConnected(() => {
    if (typeof ResizeObserver === 'undefined' || !this.imgEl) return;
    const ro = new ResizeObserver(() => this.measure());
    ro.observe(this.imgEl);
    return () => ro.disconnect();
  });

  // --- Image ---

  /** Image URL. */
  @Prop() src?: string;

  /** Alternative text for the image. */
  @Prop() alt: string = '';

  /** `crossorigin` for the image; needed to export a cross-origin image. */
  @Prop() crossOrigin?: ImageCropperCrossOrigin;

  /** Natural width when known up front (skips waiting for the load). */
  @Prop() imageWidth?: number;

  /** Natural height when known up front. */
  @Prop() imageHeight?: number;

  // --- Value ---

  /**
   * The crop rect, in natural image pixels; in HTML, `value="x,y,w,h"`. A gesture writes it;
   * setting it moves the box and fires nothing.
   */
  @Prop({ mutable: true }) value?: CropRect | string;

  /**
   * The start rect when `value` is unset, and what a form reset returns to; in HTML,
   * `default-value="x,y,w,h"`.
   */
  @Prop() defaultValue?: CropRect | string;

  /** Width ÷ height the crop box must keep; free when unset. */
  @Prop() aspectRatio?: number;

  /** Smallest crop width, natural px. */
  @Prop() minWidth: number = 16;

  /** Smallest crop height, natural px. */
  @Prop() minHeight: number = 16;

  /** Share (0–1) of the largest fitting box the default crop takes. */
  @Prop() initialArea: number = 0.8;

  /** Natural px per arrow key; Shift multiplies by ten. */
  @Prop() keyboardStep: number = 8;

  // --- State ---

  /** Disables the crop box and the controls; nothing is submitted. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Shows the crop without allowing changes; it is still submitted, and never invalid. */
  @Prop({ reflect: true }) readonly?: boolean;

  /** A crop is required for the form to submit (`valueMissing`): there must be an image. */
  @Prop({ reflect: true }) required?: boolean;

  /** Marks the cropper invalid, showing `errorText`; the form does not submit. */
  @Prop({ reflect: true }) invalid?: boolean;

  /** The name the rect is submitted under, as JSON. Works as an attribute or a property. */
  @Prop() name?: string;

  /** The validation message while `required` and there is no crop. */
  @Prop() requiredMessage: string = 'Choose an image to crop';

  /** Added to the crop box's description while `required` (the visible marker is hidden from screen readers). */
  @Prop() requiredLabel: string = 'Required';

  /** Accessible name of the crop box, in place of the label (the rect still follows it). A host `aria-label` moves here. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the crop box, in place of the label. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  // --- Content ---

  /** Visible label. */
  @Prop() label: string = 'Crop image';

  /** Helper text. */
  @Prop() helperText?: string;

  /** Error text, shown when `invalid`. */
  @Prop() errorText?: string;

  /** The crop box's rect, after the label in its name, and the announcement; `{x}`, `{y}`, `{width}`, `{height}`. */
  @Prop() cropLabel: string = 'Crop area {width} by {height} pixels at {x}, {y}';

  /** Added to the crop box's description while `readonly`. */
  @Prop() readonlyLabel: string = 'Read only';

  /** Renders single-click move and resize buttons — the alternative to dragging (WCAG 2.5.7). See the class doc. */
  @Prop() showControls: boolean = false;

  /** Accessible name of the `showControls` button group. */
  @Prop() controlsLabel: string = 'Crop controls';

  /** Text of the button that moves the crop left. */
  @Prop() moveLeftLabel: string = 'Move left';

  /** Text of the button that moves the crop right. */
  @Prop() moveRightLabel: string = 'Move right';

  /** Text of the button that moves the crop up. */
  @Prop() moveUpLabel: string = 'Move up';

  /** Text of the button that moves the crop down. */
  @Prop() moveDownLabel: string = 'Move down';

  /** Text of the button that makes the crop wider. */
  @Prop() widerLabel: string = 'Wider';

  /** Text of the button that makes the crop narrower. */
  @Prop() narrowerLabel: string = 'Narrower';

  /** Text of the button that makes the crop taller. */
  @Prop() tallerLabel: string = 'Taller';

  /** Text of the button that makes the crop shorter. */
  @Prop() shorterLabel: string = 'Shorter';

  /** BCP 47 locale for the numbers in the announcements; the page's own when unset. */
  @Prop() locale?: string;

  /** Extra ids for the crop box's `aria-describedby`. */
  @Prop() ariaDescribedby?: string;

  // --- Class props ---

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;
  /** CSS class(es) on the label (the composed `empty-tortilla-label`). */
  @Prop() labelClass?: string;
  /** CSS class(es) on `[data-part="stage"]`, the wrapper around the image and the crop box. */
  @Prop() stageClass?: string;
  /** CSS class(es) on `[data-part="image"]`. */
  @Prop() imageClass?: string;
  /** CSS class(es) on `[data-part="crop"]`, the crop box. */
  @Prop() cropClass?: string;
  /** CSS class(es) on each `[data-part="handle"]`. */
  @Prop() handleClass?: string;
  /** CSS class(es) on the `showControls` button row (`[data-part="controls"]`). */
  @Prop() controlsClass?: string;
  /** CSS class(es) on each `showControls` button (`[data-part="control-button"]`). */
  @Prop() controlButtonClass?: string;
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

  // --- Events ---

  /** Fires on every step of a move or resize, with the rect in natural px. */
  @Event() emptyTortillaImageCropperInput!: EventEmitter<CropRect>;

  /**
   * Fires once per gesture — pointer release, each key press, each control button — with the
   * rect in natural px. Cancelable: `preventDefault()` puts the box back.
   */
  @Event({ cancelable: true }) emptyTortillaImageCropperChange!: EventEmitter<CropRect>;

  /** Fires when the image (or its known size) is available. */
  @Event() emptyTortillaImageCropperLoad!: EventEmitter<{ width: number; height: number }>;

  @State() private crop?: CropRect;
  @State() private natural?: { width: number; height: number };
  @State() private scale = 0;
  @State() private dragging?: 'move' | 'resize';
  @State() private formDisabled = false;
  @State() private message = '';

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-rect write (a controlled binding putting its rect back) still moves the box.
    watchHostWrites(this.host, ['value'], () => this.syncFromValue());
    // Moved in the DOM: observe the image again and re-measure (it may be another size now).
    if (this.resizeWiring.resume()) this.measure();
  }

  componentWillLoad() {
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
    this._id = this._id ?? uniqueId('empty-tortilla-image-cropper');
    if (this.minWidth === undefined) this.minWidth = 16;
    if (this.minHeight === undefined) this.minHeight = 16;
    if (this.initialArea === undefined) this.initialArea = 0.8;
    if (this.keyboardStep === undefined) this.keyboardStep = 8;
    if (this.imageWidth && this.imageHeight) this.setNatural(this.imageWidth, this.imageHeight);
  }

  componentDidLoad() {
    this.imgEl = this.host.querySelector<HTMLImageElement>('[data-part="image"]') ?? undefined;
    this.cropEl = this.host.querySelector<HTMLElement>('[data-part="crop"]') ?? undefined;
    if (this.imgEl?.complete && this.imgEl.naturalWidth) this.handleImageLoad();
    this.resizeWiring.start();
    this.measure();
  }

  disconnectedCallback() {
    this.fc.disconnect();
    this.resizeWiring.stop();
  }

  /**
   * Back to `defaultValue`, else the rect resolved when the image loaded. A reset is not an
   * edit, but a bound model must hear it: Change fires when the rect changed, and cannot be
   * prevented.
   */
  formResetCallback() {
    if (!this.natural) return;
    const next = this.bound(
      this.parseRect(this.defaultValue) ?? this.loadedCrop ?? this.initialCrop(),
    );
    if (this.crop && sameRect(next, this.crop)) return;
    this.crop = next;
    this.value = { ...next };
    this.emptyTortillaImageCropperChange.emit({ ...next });
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  @Watch('src')
  onSrcChange() {
    this.natural = undefined;
    this.crop = undefined;
    this.scale = 0;
  }

  @Watch('value')
  onValueChange() {
    this.syncFromValue();
  }

  /** `value` onto the box, bounded, with no event: a programmatic write. Idempotent. */
  private syncFromValue() {
    if (!this.natural) return;
    const rect = this.parseRect(this.value);
    if (!rect) return;
    const next = this.bound(rect);
    if (!this.crop || !sameRect(next, this.crop)) this.crop = next;
  }

  @Watch('aspectRatio')
  onAspectChange() {
    if (this.crop) this.crop = this.bound(this.crop);
  }

  /** The control fails constraint validation: `invalid`, or `required` with no crop yet. */
  private get failing(): boolean {
    return (!!this.invalid || (!!this.required && !this.crop)) && !this.readonly;
  }

  /**
   * The rect the form value and the box's name report: the crop, except during a pointer drag,
   * where it stays the rect the drag started from until the drag commits. A drag steps on
   * every frame; neither the submitted value nor the focused box's name changes that often.
   */
  private get settledCrop(): CropRect | undefined {
    return this.dragging && this.gestureStart ? this.gestureStart : this.crop;
  }

  /** The crop box is shown: there is an image, measured. */
  private get boxShown(): boolean {
    return !!this.crop && !!this.scale;
  }

  componentDidRender() {
    // Whether the crop box or the root is the anchor follows what was just rendered.
    this.fc.sync();
  }

  // --- Public API ---

  /** The current crop rect, in natural px (`undefined` before the image is known). */
  @Method()
  async getCrop(): Promise<CropRect | undefined> {
    return this.crop ? { ...this.crop } : undefined;
  }

  /** Set the crop rect (bounded like a drag) and write it to `value`. Fires no event. */
  @Method()
  async setCrop(rect: CropRect): Promise<void> {
    if (!this.natural) return;
    this.crop = this.bound(rect);
    this.value = { ...this.crop };
  }

  /** Back to the default crop (`initialArea`, centred) and write it to `value`. Fires no event. */
  @Method()
  async reset(): Promise<void> {
    await this.setCrop(this.initialCrop());
  }

  /**
   * The cropped region drawn onto a new canvas — at the crop's natural size, or scaled to
   * `width`/`height` (one of them keeps the aspect). `undefined` before the image is known.
   */
  @Method()
  async toCanvas(size?: {
    width?: number;
    height?: number;
  }): Promise<HTMLCanvasElement | undefined> {
    const crop = this.crop;
    const img = this.imgEl;
    if (!crop || !img || typeof document === 'undefined') return undefined;
    let w = size?.width;
    let h = size?.height;
    if (w && !h) h = (w * crop.height) / crop.width;
    if (h && !w) w = (h * crop.width) / crop.height;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w ?? crop.width));
    canvas.height = Math.max(1, Math.round(h ?? crop.height));
    const ctx = canvas.getContext?.('2d');
    ctx?.drawImage(img, crop.x, crop.y, crop.width, crop.height, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  /** The cropped region as a data URL (empty before the image is known). */
  @Method()
  async toDataURL(type = 'image/png', quality?: number): Promise<string> {
    const canvas = await this.toCanvas();
    return canvas?.toDataURL?.(type, quality) ?? '';
  }

  /** The cropped region as a Blob (`null` before the image is known). */
  @Method()
  async toBlob(type = 'image/png', quality?: number): Promise<Blob | null> {
    const canvas = await this.toCanvas();
    if (!canvas?.toBlob) return null;
    return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  }

  // --- Image ---

  private handleImageLoad = () => {
    const img = this.imgEl;
    if (!img?.naturalWidth) return;
    this.setNatural(img.naturalWidth, img.naturalHeight);
    this.measure();
  };

  private setNatural(width: number, height: number) {
    const first = !this.natural;
    this.natural = { width, height };
    // `value="x,y,w,h"` in HTML arrives as the string; both shapes are read here.
    const wanted = this.parseRect(this.value) ?? this.parseRect(this.defaultValue);
    this.crop = this.bound(wanted ?? this.initialCrop());
    if (!this.loadedCrop) this.loadedCrop = { ...this.crop };
    this.fc.sync();
    if (first) this.emptyTortillaImageCropperLoad.emit({ width, height });
  }

  /** Display px per natural px, from the rendered image. */
  private measure() {
    const img = this.imgEl;
    const n = this.natural;
    if (!img || !n) return;
    const w = img.getBoundingClientRect?.().width ?? 0;
    const next = w > 0 ? w / n.width : 0;
    if (next !== this.scale) this.scale = next;
  }

  /** A rect from a `CropRect`, `"x,y,w,h"` or its JSON; `undefined` when it is not one. */
  private parseRect(v: CropRect | string | null | undefined): CropRect | undefined {
    if (!v) return undefined;
    if (typeof v === 'string') {
      const text = v.trim();
      if (text.startsWith('{')) {
        try {
          return this.parseRect(JSON.parse(text) as CropRect);
        } catch {
          return undefined;
        }
      }
      const parts = text.split(',').map((p) => Number(p.trim()));
      if (parts.length !== 4 || parts.some((p) => !Number.isFinite(p))) return undefined;
      return { x: parts[0], y: parts[1], width: parts[2], height: parts[3] };
    }
    const { x, y, width, height } = v;
    if (![x, y, width, height].every((n) => typeof n === 'number' && Number.isFinite(n)))
      return undefined;
    return { x, y, width, height };
  }

  // --- Geometry (natural px) ---

  private get ratio(): number | undefined {
    const r = this.aspectRatio;
    return r && r > 0 ? r : undefined;
  }

  /** The default crop: `initialArea` of the largest box that fits, centred. */
  private initialCrop(): CropRect {
    const n = this.natural ?? { width: 0, height: 0 };
    let w = n.width;
    let h = n.height;
    const r = this.ratio;
    if (r) {
      if (w / h > r) w = h * r;
      else h = w / r;
    }
    const share = Math.min(1, Math.max(0.05, this.initialArea ?? 0.8));
    w *= share;
    h *= share;
    return { x: (n.width - w) / 2, y: (n.height - h) / 2, width: w, height: h };
  }

  /** Clamp a rect into the image, honouring min size and the aspect ratio. */
  private bound(rect: CropRect, anchor: { right?: boolean; bottom?: boolean } = {}): CropRect {
    const n = this.natural ?? { width: 0, height: 0 };
    const r = this.ratio;
    let w = Math.min(n.width, Math.max(Math.min(this.minWidth ?? 16, n.width), rect.width));
    let h = Math.min(n.height, Math.max(Math.min(this.minHeight ?? 16, n.height), rect.height));
    if (r) {
      // Fit the pair to the ratio inside the image: whichever side overflows shrinks the other.
      h = w / r;
      if (h > n.height) {
        h = n.height;
        w = h * r;
      }
      if (w > n.width) {
        w = n.width;
        h = w / r;
      }
    }
    // The anchored edge stays where the caller's rect put it.
    let x = anchor.right ? rect.x + rect.width - w : rect.x;
    let y = anchor.bottom ? rect.y + rect.height - h : rect.y;
    x = Math.min(Math.max(0, x), n.width - w);
    y = Math.min(Math.max(0, y), n.height - h);
    const round = (v: number) => Math.round(v * 100) / 100;
    return { x: round(x), y: round(y), width: round(w), height: round(h) };
  }

  /** The rect a resize from `edge` produces; the opposite edge stays put. */
  private resized(start: CropRect, edge: Edge, dx: number, dy: number): CropRect {
    let { width, height } = start;
    if (edge.includes('e')) width = start.width + dx;
    if (edge.includes('s')) height = start.height + dy;
    if (edge.includes('w')) width = start.width - dx;
    if (edge.includes('n')) height = start.height - dy;
    const r = this.ratio;
    if (r) {
      // A vertical-only handle — or a purely vertical key step — drives the height; every
      // other gesture drives the width.
      if (edge === 'n' || edge === 's' || (dx === 0 && dy !== 0)) width = height * r;
      else height = width / r;
    }
    const n = this.natural ?? { width: 0, height: 0 };
    // Room on the anchored side: an image-bounded resize must not push the fixed edge.
    const anchored = { right: edge.includes('w'), bottom: edge.includes('n') };
    const maxW = anchored.right ? start.x + start.width : n.width - start.x;
    const maxH = anchored.bottom ? start.y + start.height : n.height - start.y;
    let w = Math.min(width, maxW);
    let h = Math.min(height, maxH);
    if (r) {
      h = Math.min(h, w / r);
      w = h * r;
    }
    const rect = {
      x: anchored.right ? start.x + start.width - w : start.x,
      y: anchored.bottom ? start.y + start.height - h : start.y,
      width: w,
      height: h,
    };
    return this.bound(rect, anchored);
  }

  private moved(start: CropRect, dx: number, dy: number): CropRect {
    return this.bound({ ...start, x: start.x + dx, y: start.y + dy });
  }

  // --- Applying ---

  /** One step of a user gesture: the box moves and Input fires (when it moved). */
  private step(rect: CropRect) {
    if (!this.natural) return;
    const next = this.bound(rect);
    if (this.crop && sameRect(next, this.crop)) return;
    this.crop = next;
    this.emptyTortillaImageCropperInput.emit({ ...next });
  }

  /**
   * The end of a user gesture that started at `start`: when the box moved, `value` is written
   * and the cancelable Change fires; prevented, the box goes back to `start`.
   */
  private commitFrom(start: CropRect | undefined) {
    const c = this.crop;
    if (!c || (start && sameRect(start, c))) return;
    const previous: CropRect = start ? { ...start } : { ...c };
    commitChange(
      this.emptyTortillaImageCropperChange,
      { ...c },
      previous,
      (v) => {
        this.value = { ...v };
        this.crop = this.bound(v);
      },
      () => this.fc.sync(),
    );
  }

  private get locked(): boolean {
    return !!this.disabled || this.formDisabled || !!this.readonly;
  }

  // --- Pointer ---

  private handleCropPointerDown = (e: PointerEvent) => {
    if (this.locked || e.button !== 0 || !this.crop || !this.scale || !this.cropEl) return;
    if ((e.target as Element).closest?.('[data-part="handle"]')) return;
    const start = this.crop;
    const sx = e.clientX;
    const sy = e.clientY;
    const s = this.scale;
    // A second finger while one drags is refused, leaving the gesture's start alone.
    const started = startPointerDrag(
      e,
      {
        onMove: (ev) => this.step(this.moved(start, (ev.clientX - sx) / s, (ev.clientY - sy) / s)),
        onEnd: () => {
          this.dragging = undefined;
          this.commitFrom(this.gestureStart);
        },
      },
      this.cropEl,
      // One gesture per cropper: the box and its handles share the gesture state.
      { owner: this.host },
    );
    if (!started) return;
    e.preventDefault();
    this.cropEl.focus();
    this.gestureStart = start;
    this.dragging = 'move';
  };

  // One listener for every handle, which reads its `data-edge`: a closure per handle would be
  // a new function on each render, and the drag renders on every step.
  private handleHandlePointerDown = (e: PointerEvent) => {
    const edge = (e.currentTarget as HTMLElement | null)?.getAttribute('data-edge') as Edge | null;
    if (!edge || this.locked || e.button !== 0 || !this.crop || !this.scale || !this.cropEl) return;
    e.stopPropagation();
    const start = this.crop;
    const sx = e.clientX;
    const sy = e.clientY;
    const s = this.scale;
    // A second finger while one drags is refused, leaving the gesture's start alone.
    const started = startPointerDrag(
      e,
      {
        onMove: (ev) =>
          this.step(this.resized(start, edge, (ev.clientX - sx) / s, (ev.clientY - sy) / s)),
        onEnd: () => {
          this.dragging = undefined;
          this.commitFrom(this.gestureStart);
        },
      },
      e.currentTarget as Element,
      { owner: this.host },
    );
    if (!started) return;
    e.preventDefault();
    this.cropEl.focus();
    this.gestureStart = start;
    this.dragging = 'resize';
  };

  // --- Keyboard ---

  private handleKeyDown = (e: KeyboardEvent) => {
    // Shift is the large step and Ctrl/⌘ the resize; Alt+Arrow is the browser's (Back).
    if (this.locked || !this.crop || hasModifier(e, ['shift', 'ctrl', 'meta'])) return;
    const step = (this.keyboardStep ?? 8) * (e.shiftKey ? 10 : 1);
    let dx = 0;
    let dy = 0;
    switch (e.key) {
      case 'ArrowLeft':
        dx = -step;
        break;
      case 'ArrowRight':
        dx = step;
        break;
      case 'ArrowUp':
        dy = -step;
        break;
      case 'ArrowDown':
        dy = step;
        break;
      default:
        return;
    }
    e.preventDefault();
    const start = this.crop;
    const next =
      e.ctrlKey || e.metaKey ? this.resized(start, 'se', dx, dy) : this.moved(start, dx, dy);
    this.step(next);
    this.commitFrom(start);
    this.announceRect();
  };

  /**
   * Says the rect after a key press or a control button — through `nextAnnouncement`, so a
   * press at an edge, which leaves the rect (and so the text) as it was, is still heard.
   */
  private announceRect() {
    this.message = nextAnnouncement(this.message, this.text());
  }

  /** A `showControls` button: one `keyboardStep` of a move or a resize, committed and announced. */
  private handleControl(action: ControlAction) {
    const start = this.crop;
    if (this.locked || !start) return;
    const step = this.keyboardStep ?? 8;
    const next =
      action === 'move-left'
        ? this.moved(start, -step, 0)
        : action === 'move-right'
          ? this.moved(start, step, 0)
          : action === 'move-up'
            ? this.moved(start, 0, -step)
            : action === 'move-down'
              ? this.moved(start, 0, step)
              : action === 'wider' || action === 'narrower'
                ? this.resized(start, 'e', action === 'wider' ? step : -step, 0)
                : this.resized(start, 's', 0, action === 'taller' ? step : -step);
    this.step(next);
    this.commitFrom(start);
    this.announceRect();
  }

  /** One listener for every control button (see `handleHandlePointerDown`). */
  private handleControlClick = (e: MouseEvent) => {
    const action = (e.currentTarget as HTMLElement | null)?.getAttribute('data-action');
    if (action) this.handleControl(action as ControlAction);
  };

  private controlLabel(action: ControlAction): string {
    switch (action) {
      case 'move-left':
        return this.moveLeftLabel ?? 'Move left';
      case 'move-right':
        return this.moveRightLabel ?? 'Move right';
      case 'move-up':
        return this.moveUpLabel ?? 'Move up';
      case 'move-down':
        return this.moveDownLabel ?? 'Move down';
      case 'wider':
        return this.widerLabel ?? 'Wider';
      case 'narrower':
        return this.narrowerLabel ?? 'Narrower';
      case 'taller':
        return this.tallerLabel ?? 'Taller';
      default:
        return this.shorterLabel ?? 'Shorter';
    }
  }

  private text(): string {
    const c = this.settledCrop;
    if (!c) return this.label ?? 'Crop image';
    const lang = resolveLocale(this.host, this.locale);
    const f = (v: number) => formatNumber(Math.round(v), lang);
    return fillTemplate(this.cropLabel ?? 'Crop area {width} by {height} pixels at {x}, {y}', {
      x: f(c.x),
      y: f(c.y),
      width: f(c.width),
      height: f(c.height),
    });
  }

  private px(n: number): string {
    return Math.round(n * 100) / 100 + 'px';
  }

  render() {
    const id = this._id;
    const state = controlState({
      disabled: !!this.disabled || this.formDisabled,
      readonly: this.readonly,
      invalid: this.invalid,
    });
    // Only while the error has something to say: the field renders its part whenever `invalid`.
    const showError = !!this.invalid && (!!this.errorText || hasSlotContent(this.host, 'error'));
    const described = describedBy(id, {
      helper: hasHelper(this.host, this.helperText),
      error: showError,
      extra: joinIds(
        this.readonly ? `${id}-readonly` : '',
        this.required ? `${id}-required` : '',
        this.ariaDescribedby,
      ),
    });
    // The name: `ariaLabelledby`, else `ariaLabel`, else the label (an external `<label for>`
    // when there is none) — then the rect.
    const ownLabel = !!this.label || hasSlotContent(this.host, 'label');
    const nameIds =
      this.ariaLabelledby ??
      (this.ariaLabel
        ? `${id}-name`
        : ownLabel
          ? `${id}-label`
          : (this.fc.labelIds() ?? `${id}-label`));
    const c = this.crop;
    const s = this.scale;
    const box =
      c && s
        ? {
            left: this.px(c.x * s),
            top: this.px(c.y * s),
            width: this.px(c.width * s),
            height: this.px(c.height * s),
          }
        : { left: '0px', top: '0px', width: '0px', height: '0px' };

    return (
      <div
        data-empty-tortilla-component-name="image-cropper"
        ref={(el) => (this.rootEl = el)}
        // With no crop box to anchor a failing validity (no image yet), the root takes focus
        // from a blocked submit instead — never from Tab.
        tabindex={this.failing && !this.boxShown ? -1 : undefined}
        data-state={state}
        data-loaded={this.natural ? 'true' : undefined}
        class={this.outerClass}
      >
        <empty-tortilla-field
          errorLive={this.errorLive}
          for={id}
          labelId={`${id}-label`}
          label={this.label ?? 'Crop image'}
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
          <div
            data-part="stage"
            class={this.stageClass}
            // Structural: the crop box is laid over the image in this box's coordinates.
            style={{ position: 'relative', display: 'inline-block', maxWidth: '100%' }}
          >
            <img
              data-part="image"
              class={this.imageClass}
              src={this.src}
              alt={this.alt ?? ''}
              crossOrigin={this.crossOrigin}
              draggable={false}
              style={{ display: 'block', maxWidth: '100%' }}
              onLoad={this.handleImageLoad}
            />
            <div
              data-part="crop"
              class={this.cropClass}
              role="group"
              tabindex={this.disabled || this.formDisabled ? -1 : 0}
              id={id}
              // The visible label, then the rect: label in name (WCAG 2.5.3), tied to it (1.3.1).
              aria-labelledby={joinIds(nameIds, `${id}-rect`)}
              aria-describedby={described}
              aria-disabled={this.disabled || this.formDisabled ? 'true' : undefined}
              // No aria-readonly: not allowed on role group (axe aria-allowed-attr) — it is in
              // the description instead (`readonlyLabel`).
              aria-invalid={this.invalid ? 'true' : undefined}
              data-dragging={this.dragging}
              hidden={!c || !s}
              // Structural: the box's place over the image, and touch drags move it instead of scrolling.
              style={{ position: 'absolute', boxSizing: 'border-box', touchAction: 'none', ...box }}
              onPointerDown={this.handleCropPointerDown}
              onKeyDown={this.handleKeyDown}
            >
              {EDGES.map((edge) => (
                <div
                  data-part="handle"
                  data-edge={edge}
                  class={this.handleClass}
                  aria-hidden="true"
                  // Structural: which corner or side the handle belongs to; its size is the stylesheet's.
                  style={{
                    position: 'absolute',
                    left: HANDLE_POS[edge][0],
                    top: HANDLE_POS[edge][1],
                    transform: 'translate(-50%, -50%)',
                    touchAction: 'none',
                  }}
                  onPointerDown={this.handleHandlePointerDown}
                />
              ))}
            </div>
          </div>
          <span id={`${id}-rect`} hidden>
            {this.text()}
          </span>
          {/* These three by an inline style, not `hidden`: each may join after the field's
              first render (`NOT_DRAWN_STYLE`). */}
          {this.ariaLabel && !this.ariaLabelledby && (
            <span key="name" id={`${id}-name`} style={NOT_DRAWN_STYLE}>
              {this.ariaLabel}
            </span>
          )}
          {this.required && (
            <span key="required" id={`${id}-required`} style={NOT_DRAWN_STYLE}>
              {this.requiredLabel ?? 'Required'}
            </span>
          )}
          {this.readonly && (
            <span key="readonly" id={`${id}-readonly`} style={NOT_DRAWN_STYLE}>
              {this.readonlyLabel ?? 'Read only'}
            </span>
          )}
          {this.showControls && (
            <div
              data-part="controls"
              class={this.controlsClass}
              role="group"
              aria-label={this.controlsLabel ?? 'Crop controls'}
            >
              {ACTIONS.map((action) => (
                <button
                  type="button"
                  data-part="control-button"
                  data-action={action}
                  class={this.controlButtonClass}
                  disabled={this.locked || !this.boxShown}
                  onClick={this.handleControlClick}
                >
                  {this.controlLabel(action)}
                </button>
              ))}
            </div>
          )}
          <slot name="helper" slot="helper" />
          <slot name="error" slot="error" />
        </empty-tortilla-field>
        <SrStatus live={this.live} part="status" text={this.message} />
      </div>
    );
  }
}

/** The same rect. */
function sameRect(a: CropRect, b: CropRect): boolean {
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}
