import {
  Component,
  Element,
  Event,
  EventEmitter,
  Listen,
  Method,
  Prop,
  State,
  h,
} from '@stencil/core';
import { GripIcon } from '../../../utils/icons';
import { startPointerDrag } from '../../../utils/drag';
import { isOwnEvent } from '../../../utils/shield-events';
import { fillTemplate } from '../../../utils/format';
import { formatNumber } from '../../../utils/number-format';
import { resolveLocale } from '../../../utils/locale';
import { SrStatus } from '../../../utils/sr-status';
import { type LiveMode } from '../../../utils/live';

type Edge = 'n' | 'e' | 's' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
const EDGES: Edge[] = ['n', 'e', 's', 'w', 'ne', 'nw', 'se', 'sw'];

export interface FloatingPanelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * `empty-tortilla-floating-panel` — a non-modal window the user can move and resize.
 *
 * ## Model
 * A `role="dialog"` panel without a backdrop, focus trap or scroll lock: the page behind it
 * stays usable (a tool palette, a mini player, an inspector, a chat pop-out). Its box is four
 * mutable numbers — `x`, `y`, `width`, `height`, in CSS pixels from the top-left of the viewport
 * (`strategy="fixed"`, the default) or of the nearest positioned ancestor (`"absolute"`) — and
 * the component writes exactly those onto the panel's inline style. Everything else about how
 * the panel looks is the stylesheet's.
 *
 * - **Move**: drag the header (anything in it but its controls) or the grip at its start, the
 *   `move-handle`; or focus the grip, the one Tab stop for moving, and use the arrow keys
 *   (`keyboardStep` px; Shift multiplies by ten).
 * - **Resize**: drag any of the eight `resize-handle`s (`data-edge="n|e|s|w|ne|nw|se|sw"`), or
 *   focus the bottom-end one — the only handle in the tab order — and use the arrows (Right/Down
 *   grow, Left/Up shrink). `minWidth`/`minHeight` and the optional `maxWidth`/`maxHeight` bound it.
 * - **Without dragging** (WCAG 2.5.7): `stepControls` renders a `step-controls` group of plain
 *   buttons — Move left/up/down/right, Narrower/Wider/Shorter/Taller — that each move or resize
 *   by `keyboardStep` px per click or tap (Shift multiplies by ten), bounded and announced like
 *   the keys. Off by default; the drags and keys are unchanged with it on. Place the group with
 *   CSS (`[data-part="step-controls"]`, each button `[data-part="step-control"][data-action]`).
 * - **Boundary**: with `boundary="viewport"` (default) the panel is kept inside its containing
 *   block while moving and resizing, when it opens, and when the viewport shrinks (a rotation, a
 *   zoom, a split screen) — the box is brought back and `emptyTortillaFloatingPanelChange` reports it; `"none"`
 *   lets it go off-screen.
 * - **Open/close**: `open` (mutable) or `defaultOpen`, a `trigger` slot, `show()`/`hide()`,
 *   the close button, and Escape while focus is inside the panel (`closeOnEscape`; something
 *   open inside the panel, a popover or a menu, takes the first Escape). Focus moves to the
 *   panel on open. On close it goes back to the element that had it when the panel opened (else
 *   the trigger's real focusable), but only while focus is still inside the panel: a close while
 *   the user works in the page leaves their focus where it is.
 *
 * `emptyTortillaFloatingPanelMove`/`emptyTortillaFloatingPanelResize` fire on every step; `emptyTortillaFloatingPanelChange` fires
 * once per gesture (pointer release, each key press or step button) with the whole rect. Every
 * number the component announces (the live region after a keyboard or button move or resize)
 * goes through `Intl.NumberFormat` with `locale`.
 *
 * ## Composition
 * The window shell — trigger, open/close, the title and close button, Escape, the exit
 * animation, focus return — is `empty-tortilla-dialog` with `modal={false}`, rendered as this
 * component's own output (the way `sheet` presets it); the move handle sits in the dialog's
 * `header-start` slot. This component adds the geometry, the drags, the keys, the step
 * controls and the announcements. The dialog's `overlay` part wraps the panel (`data-modal=
 * "false"`, `pointer-events: none`): leave it unstyled. On close the panel moves to
 * `data-state="closing"` and a running exit animation is waited for — see the dialog's
 * "Exit animation" note.
 *
 * ## Slots
 * - `trigger` — element that opens the panel (optional; focus returns here on close when the
 *   element that had focus at open is gone)
 * - `title` — panel title; falls back to the `heading` prop
 * - (default) — panel body
 * - `footer` — panel footer
 * - `close-icon` — replaces the default ✕
 * - `move-icon` — replaces the default grip glyph in the move handle
 *
 * ## Styling
 * - **Tailwind**: `panelClass`, `headerClass`, `titleClass`, `moveHandleClass`, `closeButtonClass`, `bodyClass`, `footerClass`, `resizeHandleClass`, `stepControlsClass`, `stepControlClass`
 * - **CSS**: target `[data-part="panel"|"header"|"title"|"move-handle"|"close-button"|"body"|"footer"|"resize-handle"|"step-controls"|"step-control"]`,
 *   `[data-part="resize-handle"][data-edge="se"]` etc. A handle has no size of its own — give it one.
 *   The panel's children are the header, the body, the handles and the footer, so a
 *   `flex flex-col` panel with a `flex-1 overflow-auto` body lays out directly.
 * - **State CSS**: `[data-part="panel"][data-state="open"|"closing"|"closed"]`, `[data-dragging="true"]`, `[data-resizing="true"]`
 *
 * The outer element (the host itself; the composed dialog is its render output) carries no
 * `data-part`; select it with `[data-empty-tortilla-component-name="floating-panel"]` or the
 * `empty-tortilla-floating-panel` tag.
 * @part overlay - The composed dialog's wrapper around the panel (non-modal: no box, no pointer)
 * @part panel - The positioned `role="dialog"` `<div>`; carries `data-state`, `data-dragging`, `data-resizing`
 * @part header - The drag surface `<div>` (move handle, title, close button)
 * @part move-handle - The grip `<button>`: a drag from it moves the panel as the header does, and with focus the arrow keys move it
 * @part title - `<h2>` title element
 * @part close-button - Close `<button>`
 * @part body - The default slot's `<div>`
 * @part footer - Footer `<div>`
 * @part resize-handle - Eight `<div>`s (`<button>` for `data-edge="se"`) with `data-edge`
 * @part step-controls - The `role="group"` of step buttons (only with `stepControls`)
 * @part step-control - Each step `<button>`, with `data-action="move-left|move-up|move-down|move-right|narrower|wider|shorter|taller"`
 * @part status - Visually-hidden live region for keyboard and button move/resize announcements
 */
@Component({
  tag: 'empty-tortilla-floating-panel',
  shadow: false,
})
export class EmptyTortillaFloatingPanel {
  @Element() host!: HTMLElement;

  private _gestureStart?: FloatingPanelRect;

  // --- Open state ---

  /** Whether the panel is shown. Set it to open or close the panel; it follows the user too. */
  @Prop({ mutable: true, reflect: true }) open: boolean = false;

  /** Whether the panel starts open, when `open` is not set. */
  @Prop() defaultOpen?: boolean;

  // --- Box ---

  /** Left edge, CSS px from the containing block. */
  @Prop({ mutable: true }) x: number = 24;

  /** Top edge, CSS px from the containing block. */
  @Prop({ mutable: true }) y: number = 24;

  /** Panel width, CSS px. */
  @Prop({ mutable: true }) width: number = 320;

  /** Panel height, CSS px. */
  @Prop({ mutable: true }) height: number = 240;

  /** Smallest width a resize can reach. */
  @Prop() minWidth: number = 160;

  /** Smallest height a resize can reach. */
  @Prop() minHeight: number = 120;

  /** Largest width a resize can reach (the boundary still applies). */
  @Prop() maxWidth?: number;

  /** Largest height a resize can reach (the boundary still applies). */
  @Prop() maxHeight?: number;

  /** `fixed` positions against the viewport; `absolute` against the nearest positioned ancestor. */
  @Prop() strategy: 'fixed' | 'absolute' = 'fixed';

  /**
   * Keep the panel inside its containing block (`viewport`) — while moving and resizing, on
   * open, and when the viewport shrinks — or let it leave it (`none`).
   */
  @Prop() boundary: 'viewport' | 'none' = 'viewport';

  /**
   * Pixels per arrow key on the move and resize handles, and per step-control press; Shift
   * multiplies by ten.
   */
  @Prop() keyboardStep: number = 10;

  /** Allow moving: a drag on the header and the keyboard move handle. (`draggable` is an HTMLElement member.) */
  @Prop() movable: boolean = true;

  /** Render the resize handles and allow keyboard resizes. */
  @Prop() resizable: boolean = true;

  /**
   * Render the `step-controls` group: buttons that move and resize the panel by
   * `keyboardStep` per click or tap — the single-pointer, non-drag way to do what the drags do
   * (WCAG 2.5.7). Only the moves (`movable`) and resizes (`resizable`) allowed are rendered.
   */
  @Prop() stepControls: boolean = false;

  /** Close on Escape while focus is inside the panel. */
  @Prop() closeOnEscape: boolean = true;

  /** `z-index` written on the panel. */
  @Prop() zIndex?: number;

  // --- Content ---

  /** Title text; falls back to the `title` slot. */
  @Prop() heading?: string;

  /** Accessible name when there is no heading and no `title` slot content. */
  @Prop() label?: string;

  /** Hide the close button. */
  @Prop() hideCloseButton?: boolean;

  /** `aria-label` of the close button. */
  @Prop() closeLabel: string = 'Close panel';

  /** `aria-label` of the keyboard move handle. */
  @Prop() moveHandleLabel: string = 'Move panel';

  /** `aria-label` of the keyboard resize handle. */
  @Prop() resizeHandleLabel: string = 'Resize panel';

  /** Announced after a keyboard or step-control move; `{x}` and `{y}`. */
  @Prop() moveAnnouncement: string = 'Panel at {x}, {y}';

  /** Announced after a keyboard or step-control resize; `{width}` and `{height}`. */
  @Prop() resizeAnnouncement: string = 'Panel {width} by {height}';

  /** Accessible name of the `step-controls` group. */
  @Prop() stepControlsLabel: string = 'Move and resize';

  /** Text of the step control that moves the panel left. */
  @Prop() moveLeftLabel: string = 'Move left';

  /** Text of the step control that moves the panel up. */
  @Prop() moveUpLabel: string = 'Move up';

  /** Text of the step control that moves the panel down. */
  @Prop() moveDownLabel: string = 'Move down';

  /** Text of the step control that moves the panel right. */
  @Prop() moveRightLabel: string = 'Move right';

  /** Text of the step control that makes the panel narrower. */
  @Prop() narrowerLabel: string = 'Narrower';

  /** Text of the step control that makes the panel wider. */
  @Prop() widerLabel: string = 'Wider';

  /** Text of the step control that makes the panel shorter. */
  @Prop() shorterLabel: string = 'Shorter';

  /** Text of the step control that makes the panel taller. */
  @Prop() tallerLabel: string = 'Taller';

  /** BCP 47 locale for the numbers in the announcements. Unset: the closest `lang`, then the browser's. */
  @Prop() locale?: string;

  // --- Class props ---

  /** CSS class(es) on the panel. */
  @Prop() panelClass?: string;

  /** CSS class(es) on the header. */
  @Prop() headerClass?: string;

  /** CSS class(es) on the title. */
  @Prop() titleClass?: string;

  /** CSS class(es) on the move handle. */
  @Prop() moveHandleClass?: string;

  /** CSS class(es) on the close button. */
  @Prop() closeButtonClass?: string;

  /** CSS class(es) on the body. */
  @Prop() bodyClass?: string;

  /** CSS class(es) on the footer. */
  @Prop() footerClass?: string;

  /** CSS class(es) on every resize handle. */
  @Prop() resizeHandleClass?: string;

  /** CSS class(es) on the `step-controls` group. */
  @Prop() stepControlsClass?: string;

  /** CSS class(es) on every step-control button. */
  @Prop() stepControlClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements: `'polite'` (default)
   * waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  // --- Events ---

  /** Fires when the panel opens, however it was opened (never for the state it loads in). */
  @Event() emptyTortillaFloatingPanelOpen!: EventEmitter<void>;

  /** Fires when the panel closes, however it was closed, after any exit animation. */
  @Event() emptyTortillaFloatingPanelClose!: EventEmitter<void>;

  /** Fires on every step of a move (pointer, keys or step controls). */
  @Event() emptyTortillaFloatingPanelMove!: EventEmitter<{ x: number; y: number }>;

  /** Fires on every step of a resize (pointer, keys or step controls). */
  @Event() emptyTortillaFloatingPanelResize!: EventEmitter<{ width: number; height: number }>;

  /** Fires once per gesture — pointer release, each key press or step control — with the whole rect. */
  @Event() emptyTortillaFloatingPanelChange!: EventEmitter<FloatingPanelRect>;

  @State() private _dragging = false;
  @State() private _resizing = false;
  @State() private _message = '';

  componentWillLoad() {
    // Non-mutable class-field defaults do not survive mock-doc's first render: settle them.
    if (this.x === undefined) this.x = 24;
    if (this.y === undefined) this.y = 24;
    if (this.width === undefined) this.width = 320;
    if (this.height === undefined) this.height = 240;
    this.open = this.defaultOpen !== undefined ? this.defaultOpen : !!this.open;
    // The render root is the composed dialog, so this component's own identity goes on the
    // host — imperatively, since <Host> throws in mock-doc for shadow:false.
    this.host.setAttribute('data-empty-tortilla-component-name', 'floating-panel');
  }

  componentDidLoad() {
    this.applyBox();
    // Loaded open, the panel is shown already: it is brought inside its boundary and focused
    // now, before this frame paints. Left to the next frame, a panel whose `x`/`y` lay outside
    // the boundary painted one frame there first, then jumped in.
    if (this.open && !this.settle()) this.settleOpen();
  }

  componentDidRender() {
    this.applyBox();
  }

  // --- Public API ---

  /** Open the panel (also during its exit animation, which it cancels). */
  @Method()
  async show(): Promise<void> {
    this.open = true;
    // Closed by Escape or the close button, `open` stays true until the exit animation ends,
    // so setting it is no change: the composed dialog is asked directly, and it cancels the
    // close.
    await this.innerDialog()?.show();
  }

  private innerDialog(): (HTMLElement & { show(): Promise<void> }) | null {
    const el = this.host.querySelector<HTMLElement & { show(): Promise<void> }>(
      'empty-tortilla-dialog',
    );
    return el && el.closest('empty-tortilla-floating-panel') === this.host ? el : null;
  }

  /** Close the panel. The close event fires after the exit animation. */
  @Method()
  async hide(): Promise<void> {
    this.open = false;
  }

  /** Move the panel (bounded like a drag) and emit `emptyTortillaFloatingPanelChange`. */
  @Method()
  async moveTo(x: number, y: number): Promise<void> {
    this.apply({ x, y, width: this.width, height: this.height });
    this.emptyTortillaFloatingPanelChange.emit(this.rect());
  }

  /** Resize the panel (bounded like a drag) and emit `emptyTortillaFloatingPanelChange`. */
  @Method()
  async resizeTo(width: number, height: number): Promise<void> {
    this.apply({ x: this.x, y: this.y, width, height });
    this.emptyTortillaFloatingPanelChange.emit(this.rect());
  }

  // --- Open / close (the composed dialog) ---

  // Only the composed dialog's own events: a dialog nested in the body emits the same names
  // through it, and its close must neither close this one nor be hidden from the page. They
  // are this component's only open and close events: the dialog fires them for every open and
  // close (never at load), the close after the exit animation.
  private handleInnerOpen = (e: CustomEvent<void>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this.open = true;
    this.emptyTortillaFloatingPanelOpen.emit();
    this.settleOpen();
  };

  private handleInnerClose = (e: CustomEvent<void>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this.open = false;
    this.emptyTortillaFloatingPanelClose.emit();
  };

  /**
   * Once the panel is shown: bring it inside the boundary (an `absolute` panel measures its
   * offsetParent only now) and put focus on the panel itself. Scheduled from the dialog's open
   * event, before the dialog's own non-modal focus step, which then finds focus inside and
   * leaves it on the panel.
   */
  private settleOpen() {
    requestAnimationFrame(() => void this.settle());
  }

  /** Brings the shown panel inside the boundary and focuses it. Returns whether it has focus. */
  private settle(): boolean {
    if (!this.open) return false;
    this.applyBox();
    this.clampToBounds();
    // The clamped box now, not at the re-render its new props schedule (a frame later).
    this.applyBox();
    const panel = this.panel();
    if (!panel) return false;
    if (!panel.contains(document.activeElement)) panel.focus();
    return panel.contains(document.activeElement);
  }

  /** The composed dialog's panel (never a nested floating panel's). */
  private panel(): HTMLElement | null {
    const panel = this.host.querySelector<HTMLElement>('[data-part="panel"]');
    return panel && panel.closest('empty-tortilla-floating-panel') === this.host ? panel : null;
  }

  private header(): HTMLElement | null {
    const header = this.panel()?.querySelector<HTMLElement>('[data-part="header"]') ?? null;
    return header && header.closest('empty-tortilla-floating-panel') === this.host ? header : null;
  }

  /**
   * Writes the box and the gesture state onto the dialog's panel, and the drag surface onto its
   * header — imperatively, as `sheet` writes its snap size: the panel is the dialog's element.
   */
  private applyBox() {
    const panel = this.panel();
    if (!panel) return;
    const st = panel.style;
    st.setProperty('position', this.strategy ?? 'fixed');
    st.setProperty('left', this.px(this.x));
    st.setProperty('top', this.px(this.y));
    st.setProperty('width', this.px(this.width));
    st.setProperty('height', this.px(this.height));
    if (this.zIndex !== undefined) st.setProperty('z-index', String(this.zIndex));
    else st.removeProperty('z-index');
    if (this._dragging) panel.setAttribute('data-dragging', 'true');
    else panel.removeAttribute('data-dragging');
    if (this._resizing) panel.setAttribute('data-resizing', 'true');
    else panel.removeAttribute('data-resizing');
    const header = this.header();
    if (!header) return;
    if (!this.grabAreas.has(header)) {
      this.grabAreas.add(header);
      header.addEventListener('touchmove', this.onGrabTouchMove, { passive: false });
    }
    if (this.movable !== false) {
      header.setAttribute('data-movable', 'true');
      header.style.setProperty('touch-action', 'none');
    } else {
      header.removeAttribute('data-movable');
      header.style.removeProperty('touch-action');
    }
  }

  // --- Geometry ---

  private rect(): FloatingPanelRect {
    return { x: this.x, y: this.y, width: this.width, height: this.height };
  }

  /** The containing block's size, or `undefined` where it cannot be measured (mock-doc, SSR). */
  private bounds(): { w: number; h: number } | undefined {
    if ((this.boundary ?? 'viewport') === 'none') return undefined;
    let w = 0;
    let h = 0;
    if ((this.strategy ?? 'fixed') === 'absolute') {
      const parent = this.panel()?.offsetParent as HTMLElement | null | undefined;
      w = parent?.clientWidth ?? 0;
      h = parent?.clientHeight ?? 0;
    } else if (typeof window !== 'undefined') {
      w = window.innerWidth ?? 0;
      h = window.innerHeight ?? 0;
    }
    return w > 0 && h > 0 ? { w, h } : undefined;
  }

  /** Clamp a rect to the size limits and the boundary, then write it and emit the step events. */
  private apply(next: FloatingPanelRect) {
    const b = this.bounds();
    let width = Math.max(this.minWidth ?? 160, next.width);
    let height = Math.max(this.minHeight ?? 120, next.height);
    if (this.maxWidth !== undefined) width = Math.min(this.maxWidth, width);
    if (this.maxHeight !== undefined) height = Math.min(this.maxHeight, height);
    let x = next.x;
    let y = next.y;
    if (b) {
      width = Math.min(width, b.w);
      height = Math.min(height, b.h);
      x = Math.min(Math.max(0, x), b.w - width);
      y = Math.min(Math.max(0, y), b.h - height);
    }
    x = Math.round(x);
    y = Math.round(y);
    width = Math.round(width);
    height = Math.round(height);
    const moved = x !== this.x || y !== this.y;
    const resized = width !== this.width || height !== this.height;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    if (moved) this.emptyTortillaFloatingPanelMove.emit({ x, y });
    if (resized) this.emptyTortillaFloatingPanelResize.emit({ width, height });
  }

  /**
   * The box as given may not fit where it is shown — a 320 px phone, a panel placed on a wide
   * screen and then rotated or zoomed: bring it inside the boundary and report the change, so
   * a controlled consumer follows. A no-op with `boundary="none"` or while closed.
   */
  private clampToBounds() {
    if (!this.open || (this.boundary ?? 'viewport') === 'none') return;
    const start = this.rect();
    this.apply(start);
    this.commitIfChanged(start);
  }

  @Listen('resize', { target: 'window', passive: true })
  onWindowResize() {
    this.clampToBounds();
  }

  /** The rect a resize from `edge` produces for a pointer delta; the opposite edge stays put. */
  private resized(start: FloatingPanelRect, edge: Edge, dx: number, dy: number): FloatingPanelRect {
    let { x, y, width, height } = start;
    if (edge.includes('e')) width = start.width + dx;
    if (edge.includes('s')) height = start.height + dy;
    if (edge.includes('w')) {
      width = Math.max(this.minWidth ?? 160, start.width - dx);
      x = start.x + start.width - width;
    }
    if (edge.includes('n')) {
      height = Math.max(this.minHeight ?? 120, start.height - dy);
      y = start.y + start.height - height;
    }
    return { x, y, width, height };
  }

  /** Emits the change when the rect differs from `start` (or always, without a start). */
  private commitIfChanged(start: FloatingPanelRect | undefined) {
    const now = this.rect();
    if (
      !start ||
      start.x !== now.x ||
      start.y !== now.y ||
      start.width !== now.width ||
      start.height !== now.height
    )
      this.emptyTortillaFloatingPanelChange.emit(now);
  }

  // --- Pointer ---

  /**
   * A control in the header keeps its press (the close button, a field, a link): a drag never
   * starts on it. The move handle is not one of them: it is the grip, so a drag from it moves
   * the panel like a drag from the header; only its keys are its own.
   */
  private isControl(target: EventTarget | null): boolean {
    const control = (target as Element | null)?.closest?.(
      'button, a, input, select, textarea, [contenteditable], [data-part="resize-handle"]',
    );
    return !!control && control.getAttribute('data-part') !== 'move-handle';
  }

  /**
   * The header is the composed dialog's element, so its press is taken on the host — through
   * `@Listen`, which Stencil re-attaches after a DOM move. Not passive: the press is
   * `preventDefault`ed, so a drag does not select the title text (a second drag starting on a
   * selection would become a native drag-and-drop and cancel the pointer).
   */
  @Listen('pointerdown', { passive: false })
  onHostPointerDown(e: PointerEvent) {
    const header = (e.target as Element | null)?.closest?.('[data-part="header"]');
    if (!header || header !== this.header()) return;
    this.handleHeaderPointerDown(e, header);
  }

  /**
   * `touch-action: none` on the header and the handles does not always reach the press: text
   * sitting directly in a `display: contents` wrapper (the title slot's fallback for `heading`)
   * does not get it in Chromium, and the browser takes the gesture as a pan (`pointercancel`).
   * A non-passive `touchmove` cancelled while a drag or resize runs keeps it ours. It sits on
   * the header and the handles only, so a touch scroll in the body never waits on the main
   * thread.
   */
  private onGrabTouchMove = (e: TouchEvent) => {
    if ((this._dragging || this._resizing) && e.cancelable) e.preventDefault();
  };

  /** The headers given the non-passive `touchmove` (each element once; it survives moves). */
  private grabAreas = new WeakSet<Element>();

  private handleHeaderPointerDown = (e: PointerEvent, header: Element) => {
    if (this.movable === false || e.button !== 0 || this.isControl(e.target)) return;
    const start = this.rect();
    const sx = e.clientX;
    const sy = e.clientY;
    // A second finger while one drags is refused before it touches the gesture's start.
    const started = startPointerDrag(
      e,
      {
        onMove: (ev) =>
          this.apply({ ...start, x: start.x + (ev.clientX - sx), y: start.y + (ev.clientY - sy) }),
        onEnd: () => {
          this._dragging = false;
          this.commitIfChanged(this._gestureStart);
        },
      },
      header,
      // One gesture per panel: the header and the edges share the gesture state.
      { owner: this.host },
    );
    if (!started) return;
    e.preventDefault();
    this._gestureStart = start;
    this._dragging = true;
  };

  private handleResizePointerDown = (e: PointerEvent, edge: Edge) => {
    if (this.resizable === false || e.button !== 0) return;
    e.stopPropagation();
    const start = this.rect();
    const sx = e.clientX;
    const sy = e.clientY;
    // A second finger while one resizes is refused before it touches the gesture's start.
    const started = startPointerDrag(
      e,
      {
        onMove: (ev) => this.apply(this.resized(start, edge, ev.clientX - sx, ev.clientY - sy)),
        onEnd: () => {
          this._resizing = false;
          this.commitIfChanged(this._gestureStart);
        },
      },
      e.currentTarget as Element,
      { owner: this.host },
    );
    if (!started) return;
    e.preventDefault();
    this._gestureStart = start;
    this._resizing = true;
  };

  // --- Keyboard and step controls ---

  private step(shift: boolean): number {
    return (this.keyboardStep ?? 10) * (shift ? 10 : 1);
  }

  private arrowDelta(e: KeyboardEvent): { dx: number; dy: number } | undefined {
    const step = this.step(e.shiftKey);
    switch (e.key) {
      case 'ArrowLeft':
        return { dx: -step, dy: 0 };
      case 'ArrowRight':
        return { dx: step, dy: 0 };
      case 'ArrowUp':
        return { dx: 0, dy: -step };
      case 'ArrowDown':
        return { dx: 0, dy: step };
      default:
        return undefined;
    }
  }

  /** One discrete move (a key press, a step control): apply, commit, announce. */
  private moveBy(dx: number, dy: number) {
    if (this.movable === false) return;
    const start = this.rect();
    this.apply({ ...start, x: start.x + dx, y: start.y + dy });
    this.commitIfChanged(start);
    this._message = fillTemplate(this.moveAnnouncement ?? 'Panel at {x}, {y}', {
      x: formatNumber(this.x, resolveLocale(this.host, this.locale)),
      y: formatNumber(this.y, resolveLocale(this.host, this.locale)),
    });
  }

  /** One discrete resize from the bottom-end corner: apply, commit, announce. */
  private resizeBy(dx: number, dy: number) {
    if (this.resizable === false) return;
    const start = this.rect();
    this.apply(this.resized(start, 'se', dx, dy));
    this.commitIfChanged(start);
    this._message = fillTemplate(this.resizeAnnouncement ?? 'Panel {width} by {height}', {
      width: formatNumber(this.width, resolveLocale(this.host, this.locale)),
      height: formatNumber(this.height, resolveLocale(this.host, this.locale)),
    });
  }

  private handleMoveKeyDown = (e: KeyboardEvent) => {
    const d = this.arrowDelta(e);
    if (!d || this.movable === false) return;
    e.preventDefault();
    this.moveBy(d.dx, d.dy);
  };

  private handleResizeKeyDown = (e: KeyboardEvent) => {
    const d = this.arrowDelta(e);
    if (!d || this.resizable === false) return;
    e.preventDefault();
    this.resizeBy(d.dx, d.dy);
  };

  // --- Render ---

  private px(n: number): string {
    return n + 'px';
  }

  private renderStepControls(movable: boolean, resizable: boolean) {
    if (!this.stepControls || (!movable && !resizable)) return null;
    const button = (action: string, label: string, run: (n: number) => void) => (
      <button
        type="button"
        data-part="step-control"
        data-action={action}
        class={this.stepControlClass}
        onClick={(e: MouseEvent) => run(this.step(e.shiftKey))}
      >
        {label}
      </button>
    );
    return (
      <div
        data-part="step-controls"
        class={this.stepControlsClass}
        role="group"
        aria-label={this.stepControlsLabel ?? 'Move and resize'}
      >
        {movable && [
          button('move-left', this.moveLeftLabel ?? 'Move left', (n) => this.moveBy(-n, 0)),
          button('move-up', this.moveUpLabel ?? 'Move up', (n) => this.moveBy(0, -n)),
          button('move-down', this.moveDownLabel ?? 'Move down', (n) => this.moveBy(0, n)),
          button('move-right', this.moveRightLabel ?? 'Move right', (n) => this.moveBy(n, 0)),
        ]}
        {resizable && [
          button('narrower', this.narrowerLabel ?? 'Narrower', (n) => this.resizeBy(-n, 0)),
          button('wider', this.widerLabel ?? 'Wider', (n) => this.resizeBy(n, 0)),
          button('shorter', this.shorterLabel ?? 'Shorter', (n) => this.resizeBy(0, -n)),
          button('taller', this.tallerLabel ?? 'Taller', (n) => this.resizeBy(0, n)),
        ]}
      </div>
    );
  }

  render() {
    const movable = this.movable !== false;
    const resizable = this.resizable !== false;

    return (
      <empty-tortilla-dialog
        modal={false}
        open={this.open}
        heading={this.heading}
        label={this.label}
        hideCloseButton={this.hideCloseButton}
        closeLabel={this.closeLabel ?? 'Close panel'}
        closeOnEscape={this.closeOnEscape !== false}
        closeOnOverlayClick={false}
        panelClass={this.panelClass}
        headerClass={this.headerClass}
        titleClass={this.titleClass}
        closeButtonClass={this.closeButtonClass}
        footerClass={this.footerClass}
        onEmptyTortillaDialogOpen={this.handleInnerOpen}
        onEmptyTortillaDialogClose={this.handleInnerClose}
      >
        <slot name="trigger" />
        <slot name="title" />
        {movable && (
          <button
            slot="header-start"
            data-part="move-handle"
            class={this.moveHandleClass}
            type="button"
            aria-label={this.moveHandleLabel ?? 'Move panel'}
            onKeyDown={this.handleMoveKeyDown}
          >
            <slot name="move-icon">
              <GripIcon />
            </slot>
          </button>
        )}

        <div data-part="body" class={this.bodyClass}>
          <slot />
        </div>

        {resizable &&
          EDGES.map((edge) =>
            edge === 'se' ? (
              <button
                data-part="resize-handle"
                data-edge={edge}
                class={this.resizeHandleClass}
                type="button"
                aria-label={this.resizeHandleLabel ?? 'Resize panel'}
                style={{ touchAction: 'none' }}
                onPointerDown={(e) => this.handleResizePointerDown(e, edge)}
                onTouchMove={this.onGrabTouchMove}
                onKeyDown={this.handleResizeKeyDown}
              />
            ) : (
              <div
                data-part="resize-handle"
                data-edge={edge}
                class={this.resizeHandleClass}
                aria-hidden="true"
                style={{ touchAction: 'none' }}
                onPointerDown={(e) => this.handleResizePointerDown(e, edge)}
                onTouchMove={this.onGrabTouchMove}
              />
            ),
          )}

        {this.renderStepControls(movable, resizable)}

        <SrStatus live={this.live} part="status" text={this._message} />

        <slot name="footer" />
        <slot name="close-icon" />
      </empty-tortilla-dialog>
    );
  }
}
