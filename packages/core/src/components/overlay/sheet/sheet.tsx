import {
  Component,
  Element,
  Event,
  EventEmitter,
  Listen,
  Method,
  Prop,
  Watch,
  h,
} from '@stencil/core';
import { fillTemplate } from '../../../utils/format';
import { formatNumber } from '../../../utils/number-format';
import { resolveLocale } from '../../../utils/locale';
import { startPointerDrag } from '../../../utils/drag';
import { isOwnEvent } from '../../../utils/shield-events';
import { physicalSide } from '../../../utils/floating';
import type { DialogSide } from '../dialog/dialog';

/**
 * How long (ms) after its last move a pointer may lift and still flick the sheet. A release
 * later than that is a placement: the drag stopped, so the speed of its last move says nothing.
 */
const FLICK_REST_MS = 100;

/**
 * The edge a sheet slides in from. `start` and `end` follow the writing direction: `end` is
 * the right in a left-to-right page and the left in a right-to-left one.
 */
export type SheetSide = DialogSide;

/**
 * `empty-tortilla-sheet` — headless side-drawer panel.
 *
 * A thin preset over `empty-tortilla-dialog`: it renders an inner dialog with `side` set, so
 * the panel carries `data-side` for your slide-in CSS, and defaults the close button's label
 * to "Close sheet". Every mechanic — focus trap, scroll lock, Escape and backdrop dismissal,
 * exit-animation wait, focus return — belongs to the dialog; nothing is duplicated here, this
 * component only forwards props and slots.
 *
 * ## Slots
 * - `trigger` — element that opens the sheet (optional; focus returns here on close)
 * - `title` — sheet title; falls back to the `heading` prop
 * - `description` — sheet description; falls back to the `description` prop
 * - (default) — sheet body content
 * - `footer` — sheet footer (actions)
 * - `close-icon` — replaces the default ✕ close icon
 *
 * ## Swipe and snap points
 * `swipeToDismiss` lets a pointer drag the panel toward its own edge to close it: past
 * `swipeThreshold` (a fraction of the panel's size) or on a fast flick it closes, otherwise
 * it springs back. A flick is a pointer still moving when it lifts: one that stops and rests
 * before it lets go places the sheet, however fast it got there. The close button and Escape stay the non-drag way to do the same (WCAG
 * 2.5.7). A drag only starts on a press that moves along the sheet's axis, never from a form
 * control, a link, a `[data-no-swipe]` element or content that is scrolled. On touch screens
 * the header and the `handle` are the drag areas (they opt out of panning along the axis); the
 * body keeps its native scroll. A press on the header or the handle always grabs the sheet:
 * text selected there (the title) is not dragged away as a selection instead.
 *
 * `snapPoints` (fractions of the viewport along the sheet's axis, smallest first — `[0.25,
 * 0.5, 1]`) give the panel resting sizes: the sheet sets the panel's `height` (top/bottom) or
 * `width` (left/right) inline and marks it `data-snap-point="<index>"`, a drag settles on the
 * nearest one (a flick carries on to the next), and below the smallest one a swipe dismisses
 * when `swipeToDismiss` is on. A `handle` button is rendered before the body content (place it
 * with CSS) as the non-drag path: Enter/Space steps to the next size (wrapping), the arrow keys pointing away
 * from the sheet's edge grow it and the ones pointing at it shrink it, Home/End go to the
 * smallest/largest. `activeSnapPoint` is the current index.
 *
 * While a finger or pointer is dragging, the panel has `data-dragging` and an inline
 * `translate` (dismiss) or size (snap) that follows it; turn your slide transition off on
 * `[data-dragging]` so the panel tracks the pointer, and leave it to
 * `prefers-reduced-motion` how the release settles.
 *
 * ## Styling
 * Same dual hooks as `empty-tortilla-dialog` (rendered internally): Tailwind via
 * `overlayClass`/`panelClass`/`headerClass`/`titleClass`/`descriptionClass`/`closeButtonClass`/
 * `footerClass`, CSS via `[data-part="overlay"]`, `[data-part="panel"][data-side="right"]`, etc.
 * - **State CSS**: `[data-part="overlay"][data-state="open"]`, `[data-state="closing"]`,
 *   `[data-state="closed"]` — see the dialog's "Exit animation" note.
 *
 * The outer element (the host element itself; this component composes `empty-tortilla-dialog`
 * entirely as its own render output) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="sheet"]` or the `empty-tortilla-sheet` tag.
 * @part overlay - The backdrop `<div>` (rendered by the inner dialog)
 * @part panel - The sheet panel `<div>` (has `data-side` attribute)
 * @part header - Header `<div>` containing title and close button
 * @part title - `<h2>` title element
 * @part description - `<p>` description element
 * @part close-button - Close `<button>` in the header
 * @part footer - Footer `<div>`
 * @part handle - Resize `<button>` before the body content (only with `snapPoints`)
 */
@Component({
  tag: 'empty-tortilla-sheet',
  shadow: false,
})
export class EmptyTortillaSheet {
  @Element() host!: HTMLElement;

  // --- Props ---

  /** Whether the sheet is open. Set it to open or close the sheet; it follows the user too. */
  @Prop({ mutable: true, reflect: true }) open: boolean = false;

  /** Whether the sheet starts open, when `open` is not set. */
  @Prop() defaultOpen?: boolean;

  /**
   * Which edge the sheet slides in from. `start` and `end` follow the writing direction (the
   * default `end` is the right edge in a left-to-right page); the panel's `data-side` is the
   * physical edge.
   */
  @Prop() side: SheetSide = 'end';

  /** Close when clicking the overlay backdrop. */
  @Prop({ mutable: true }) closeOnOverlayClick: boolean = true;

  /** Close when pressing Escape. */
  @Prop({ mutable: true }) closeOnEscape: boolean = true;

  /** Sheet heading text; also used as slot fallback for the `title` slot. */
  @Prop() heading?: string;

  /** Sheet description text; also used as slot fallback. */
  @Prop() description?: string;

  /** Accessible name for the panel when it has no visible title. */
  @Prop() label?: string;

  /** Accessible label for the close button. */
  @Prop({ mutable: true }) closeLabel: string = 'Close sheet';

  /**
   * A CSS selector for the element inside the panel that takes focus when the sheet opens.
   * Unset: the first `[autofocus]` element, else the first Tab stop.
   */
  @Prop() initialFocus?: string;

  /** Hide the header close (X) button. */
  @Prop() hideCloseButton?: boolean;

  /** When `true`, sets `data-no-animation` on the overlay so transitions can be skipped. */
  @Prop({ reflect: true }) disableAnimations?: boolean;

  /**
   * `false` makes the sheet non-modal: no focus trap, scroll lock or `aria-modal`, and the page
   * behind stays usable (a results sheet over a map). Passed to the composed dialog.
   */
  @Prop() modal: boolean = true;

  /** Drag the panel toward its edge to close it (the close button and Escape still work). */
  @Prop() swipeToDismiss: boolean = false;

  /** How far (fraction of the panel's size, 0–1) a swipe must travel to dismiss. */
  @Prop() swipeThreshold: number = 0.25;

  /**
   * Resting sizes as fractions (0–1) of the viewport along the sheet's axis, smallest first.
   * Renders the `handle` button.
   */
  @Prop() snapPoints?: number[];

  /** Index into `snapPoints` of the current size. */
  @Prop({ mutable: true }) activeSnapPoint?: number;

  /**
   * Accessible name of the `handle` button. `{position}` and `{total}` are filled with the
   * current snap point and the count, in `locale`.
   */
  @Prop() handleLabel: string = 'Resize sheet, size {position} of {total}';

  /** BCP 47 locale for the numbers in `handleLabel`. Unset: the closest `lang`, then the browser's. */
  @Prop() locale?: string;

  // --- Class props (forwarded to the inner dialog) ---

  /** CSS class(es) on the overlay `<div>`. */
  @Prop() overlayClass?: string;

  /** CSS class(es) on the panel `<div>`. */
  @Prop() panelClass?: string;

  /** CSS class(es) on the header `<div>`. */
  @Prop() headerClass?: string;

  /** CSS class(es) on the title `<h2>`. */
  @Prop() titleClass?: string;

  /** CSS class(es) on the description `<p>`. */
  @Prop() descriptionClass?: string;

  /** CSS class(es) on the close `<button>`. */
  @Prop() closeButtonClass?: string;

  /** CSS class(es) on the footer `<div>`. */
  @Prop() footerClass?: string;

  /** CSS class(es) on the `handle` `<button>` (with `snapPoints`). */
  @Prop() handleClass?: string;

  // --- Events ---

  /** Fires when the sheet opens, however it was opened (never for the state it loads in). */
  @Event() emptyTortillaSheetOpen!: EventEmitter<void>;

  /** Fires when the sheet closes, however it was closed, after any exit animation. */
  @Event() emptyTortillaSheetClose!: EventEmitter<void>;

  /** Fires with the new `activeSnapPoint` index when a drag, the handle or `snapTo()` moves it. */
  @Event() emptyTortillaSheetSnapChange!: EventEmitter<number>;

  // --- Watchers ---

  @Watch('open')
  onOpenPropChange() {
    // The events come from the composed dialog (`handleInner*`), which fires them however the
    // sheet opens or closes, never at load, and the close after the exit animation.
    // A sheet closed mid-drag (Escape) must not reopen still offset.
    this.endDrag();
  }

  // --- Drag state ---

  private press: {
    pointerId: number;
    x: number;
    y: number;
    panel: HTMLElement;
    dragging: boolean;
    /** Began on a grab area (the header or the handle), where a touch drag beats the pan. */
    grab: boolean;
    startSize: number;
    lastPos: number;
    lastTime: number;
    velocity: number;
    distance: number;
  } | null = null;

  // --- Lifecycle ---

  componentWillLoad() {
    if (this.closeOnOverlayClick === undefined) this.closeOnOverlayClick = true;
    if (this.closeOnEscape === undefined) this.closeOnEscape = true;
    if (this.closeLabel === undefined) this.closeLabel = 'Close sheet';
    this.open = this.defaultOpen !== undefined ? this.defaultOpen : this.open;

    // The render root is the composed dialog, so this component's own identity goes on the
    // host — imperatively, since <Host> throws in mock-doc for shadow:false.
    this.host.setAttribute('data-empty-tortilla-component-name', 'sheet');
  }

  /**
   * On the host through `@Listen`, which Stencil re-attaches when the element is moved in the
   * DOM; a listener added by hand in componentDidLoad was gone for good after the first move.
   */
  @Listen('pointerdown')
  onHostPointerDown(e: PointerEvent) {
    this.handlePointerDown(e);
  }

  /**
   * A press on a grab area (the header or the handle) grabs the sheet, whatever lies under it.
   * On selected text (a title that was double-clicked) or an image, a mouse would start
   * dragging that instead: the browser begins a drag of its own a few pixels in and takes the
   * pointer away (`pointercancel`), so the swipe never started. Elsewhere in the panel a
   * selection can still be dragged out.
   */
  @Listen('dragstart', { passive: false })
  onHostDragStart(e: DragEvent) {
    if (this.press?.grab) e.preventDefault();
  }

  /**
   * `touch-action` alone does not hold a drag on a grab area: text sitting directly in a
   * `display: contents` wrapper (the title slot's fallback for the `heading` prop) does not get
   * the header's `touch-action` in Chromium, and the browser takes the gesture as a pan
   * (`pointercancel`). A non-passive `touchmove` on a press that began on a grab area, moving
   * along the sheet's axis, keeps it a drag. It sits on the grab areas only (the header and
   * the handle), so a touch scroll in the body never waits on the main thread.
   */
  private onGrabTouchMove = (e: TouchEvent) => {
    const press = this.press;
    if (!press?.grab || !e.cancelable) return;
    const t = e.touches[0];
    if (!press.dragging && t) {
      const along = Math.abs(this.vertical ? t.clientY - press.y : t.clientX - press.x);
      const across = Math.abs(this.vertical ? t.clientX - press.x : t.clientY - press.y);
      if (along < across) return;
    }
    e.preventDefault();
  };

  /** The grab areas given the non-passive `touchmove` (each element once; it survives moves). */
  private grabAreas = new WeakSet<Element>();

  componentDidRender() {
    this.applySnap();
    this.applyTouchAction();
  }

  /**
   * A touch drag the browser takes as a pan is cancelled before it moves the sheet, so the
   * header and the handle — the places a person grabs a sheet by — opt out of panning along
   * the sheet's axis; the body keeps its native scrolling.
   */
  private applyTouchAction() {
    const panel = this.panel();
    if (!panel) return;
    const on = this.swipeToDismiss || this.points.length > 0;
    panel
      .querySelectorAll<HTMLElement>('[data-part="header"], [data-part="handle"]')
      .forEach((el) => {
        if (on) el.style.setProperty('touch-action', this.vertical ? 'pan-x' : 'pan-y');
        else el.style.removeProperty('touch-action');
        if (on && !this.grabAreas.has(el)) {
          this.grabAreas.add(el);
          el.addEventListener('touchmove', this.onGrabTouchMove, { passive: false });
        }
      });
  }

  disconnectedCallback() {
    // reconnect: the pointerdown listener is @Listen (Stencil re-attaches it); a press still
    // down ends with its pointer, and nothing is left to apply it to.
    this.press = null;
  }

  // --- Public API ---

  /** Programmatically open the sheet (also during its exit animation, which it cancels). */
  @Method()
  async show() {
    this.open = true;
    // Closed by Escape or the backdrop, `open` stays true until the exit animation ends, so
    // setting it is no change: the composed dialog is asked directly, and it cancels the close.
    await this.innerDialog()?.show();
  }

  private innerDialog(): (HTMLElement & { show(): Promise<void> }) | null {
    const el = this.host.querySelector<HTMLElement & { show(): Promise<void> }>(
      'empty-tortilla-dialog',
    );
    return el && el.closest('empty-tortilla-sheet') === this.host ? el : null;
  }

  /** Programmatically close the sheet. The close event fires after the exit animation. */
  @Method()
  async hide() {
    this.open = false;
  }

  /** Moves to the snap point at `index` (clamped to `snapPoints`). */
  @Method()
  async snapTo(index: number) {
    this.setSnap(index);
  }

  // --- Snap points ---

  private get points(): number[] {
    return Array.isArray(this.snapPoints)
      ? this.snapPoints.filter((p) => Number.isFinite(p) && p > 0)
      : [];
  }

  private get snapIndex(): number {
    const n = this.points.length;
    const i = this.activeSnapPoint ?? 0;
    return Math.max(0, Math.min(n - 1, Math.round(i)));
  }

  /** The physical edge `side` resolves to in this page's writing direction. */
  private get edge(): 'top' | 'right' | 'bottom' | 'left' {
    return physicalSide(this.side || 'end', this.host) ?? 'right';
  }

  private get vertical(): boolean {
    const side = this.edge;
    return side === 'top' || side === 'bottom';
  }

  private panel(): HTMLElement | null {
    const panel = this.host.querySelector<HTMLElement>('[data-part="panel"]');
    return panel && panel.closest('empty-tortilla-sheet') === this.host ? panel : null;
  }

  private viewportExtent(): number {
    if (typeof window === 'undefined') return 0;
    return this.vertical ? window.innerHeight : window.innerWidth;
  }

  private setSnap(index: number) {
    const n = this.points.length;
    if (n === 0) return;
    const next = Math.max(0, Math.min(n - 1, Math.round(index)));
    if (next === this.activeSnapPoint) {
      this.applySnap();
      return;
    }
    this.activeSnapPoint = next;
    this.emptyTortillaSheetSnapChange.emit(next);
  }

  @Watch('activeSnapPoint')
  @Watch('snapPoints')
  @Watch('side')
  onSnapInputsChange() {
    this.applySnap();
  }

  /** Writes the current snap size onto the panel (and clears it when there are none). */
  private applySnap() {
    const panel = this.panel();
    if (!panel || this.press?.dragging) return;
    const points = this.points;
    panel.style.removeProperty(this.vertical ? 'width' : 'height');
    if (points.length === 0) {
      if (panel.hasAttribute('data-snap-point')) {
        panel.removeAttribute('data-snap-point');
        panel.style.removeProperty('height');
        panel.style.removeProperty('width');
      }
      return;
    }
    const i = this.snapIndex;
    panel.setAttribute('data-snap-point', String(i));
    panel.style.setProperty(
      this.vertical ? 'height' : 'width',
      `${points[i] * 100}${this.vertical ? 'dvh' : 'dvw'}`,
    );
  }

  // --- Swipe ---

  /** +1 when moving toward the sheet's own edge (the dismiss direction) along the axis. */
  private get dismissSign(): number {
    const side = this.edge;
    return side === 'bottom' || side === 'right' ? 1 : -1;
  }

  private handlePointerDown = (e: PointerEvent) => {
    if (!this.open || e.button !== 0 || this.press) return;
    if (!this.swipeToDismiss && this.points.length === 0) return;
    const panel = this.panel();
    const target = e.target as Element | null;
    if (!panel || !target || !panel.contains(target)) return;
    const isHandle = !!target.closest('[data-part="handle"]');
    const inHeader = !!target.closest('[data-part="header"]');
    if (
      !isHandle &&
      target.closest(
        'input, textarea, select, a[href], [contenteditable=""], [contenteditable="true"], [data-no-swipe]',
      )
    )
      return;
    // Scrolled content — the panel itself included — keeps its own scroll gesture; the header
    // and the handle are always grab areas.
    if (!isHandle && !inHeader) {
      for (let el: Element | null = target; el; el = el.parentElement) {
        if ((el.scrollTop || 0) > 0 || (el.scrollLeft || 0) !== 0) return;
        if (el === panel) break;
      }
    }
    // The press is pending until it has moved along the sheet's axis (the util captures the
    // pointer on the panel only then), so a tap stays a click; a second finger is refused.
    const started = startPointerDrag(
      e,
      {
        onStart: () => {
          if (!this.press) return;
          this.press.dragging = true;
          this.press.panel.setAttribute('data-dragging', '');
        },
        onMove: this.handlePointerMove,
        onEnd: this.handlePointerEnd,
      },
      panel,
      {
        distance: (dx, dy) => {
          const along = this.vertical ? dy : dx;
          const across = this.vertical ? dx : dy;
          // Only a press that moves along the sheet's axis becomes a drag; a tap stays a click.
          if (Math.abs(along) < 8 || Math.abs(along) < Math.abs(across)) return false;
          return this.points.length > 0 || along * this.dismissSign > 0;
        },
      },
    );
    if (!started) return;
    const rect = panel.getBoundingClientRect();
    this.press = {
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      panel,
      dragging: false,
      grab: isHandle || inHeader,
      startSize: this.vertical ? rect.height : rect.width,
      lastPos: this.vertical ? e.clientY : e.clientX,
      lastTime: e.timeStamp,
      velocity: 0,
      distance: 0,
    };
  };

  private handlePointerMove = (e: PointerEvent) => {
    const press = this.press;
    if (!press) return;
    const along = this.vertical ? e.clientY - press.y : e.clientX - press.x;
    e.preventDefault();
    const pos = this.vertical ? e.clientY : e.clientX;
    const dt = e.timeStamp - press.lastTime;
    if (dt > 0) press.velocity = ((pos - press.lastPos) * this.dismissSign) / dt;
    press.lastPos = pos;
    press.lastTime = e.timeStamp;
    press.distance = along * this.dismissSign;

    if (this.points.length > 0) {
      const max = this.points[this.points.length - 1] * this.viewportExtent();
      const size = Math.max(0, Math.min(max, press.startSize - press.distance));
      press.panel.style.setProperty(this.vertical ? 'height' : 'width', `${size}px`);
    } else {
      const offset = Math.max(0, press.distance);
      press.panel.style.setProperty(
        'translate',
        this.vertical ? `0 ${offset * this.dismissSign}px` : `${offset * this.dismissSign}px 0`,
      );
    }
  };

  private handlePointerEnd = (e: PointerEvent, started: boolean) => {
    const press = this.press;
    if (!press) return;
    // A tap, or a pan the browser took over (pointercancel): back to where it was.
    if (!started || e.type !== 'pointerup') {
      this.endDrag();
      return;
    }
    // A pointerup after a mouse drag is followed by a click on whatever is under it, in the same
    // task; that one click is swallowed. A touch drag is followed by no click at all, so the
    // swallower only lives until the end of this task — left armed, it ate the next real tap.
    const panel = press.panel;
    const swallow = (ev: Event) => ev.stopPropagation();
    panel.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => panel.removeEventListener('click', swallow, { capture: true }), 0);
    // The speed is the last move's. A pointer that then rested before lifting placed the sheet:
    // only one still moving when it lifts flicks it.
    const velocity = e.timeStamp - press.lastTime > FLICK_REST_MS ? 0 : press.velocity;
    const flick = velocity > 0.5 ? 1 : velocity < -0.5 ? -1 : 0;
    const points = this.points;
    if (points.length === 0) {
      const dismiss = press.distance > press.startSize * (this.swipeThreshold ?? 0.25) || flick > 0;
      this.endDrag();
      if (dismiss && this.swipeToDismiss) this.open = false;
      return;
    }
    const vp = this.viewportExtent() || 1;
    const size = Math.max(0, press.startSize - press.distance);
    let nearest = 0;
    points.forEach((p, i) => {
      if (Math.abs(p * vp - size) < Math.abs(points[nearest] * vp - size)) nearest = i;
    });
    // A flick carries on one step past where the drag let go.
    if (flick > 0 && points[nearest] * vp >= size) nearest -= 1;
    else if (flick < 0 && points[nearest] * vp <= size) nearest += 1;
    const dismiss =
      this.swipeToDismiss &&
      (nearest < 0 || size < points[0] * vp * (1 - (this.swipeThreshold ?? 0.25)));
    this.endDrag();
    if (dismiss) {
      this.open = false;
      return;
    }
    this.setSnap(nearest);
    this.applySnap();
  };

  private endDrag() {
    const press = this.press;
    this.press = null;
    if (!press) return;
    press.panel.removeAttribute('data-dragging');
    press.panel.style.removeProperty('translate');
    this.applySnap();
  }

  // --- Handle ---

  private handleHandleKeyDown = (e: KeyboardEvent) => {
    const n = this.points.length;
    if (n === 0) return;
    const side = this.edge;
    // The arrow pointing away from the sheet's edge grows it.
    const grow = { bottom: 'ArrowUp', top: 'ArrowDown', right: 'ArrowLeft', left: 'ArrowRight' }[
      side
    ];
    const shrink = { bottom: 'ArrowDown', top: 'ArrowUp', right: 'ArrowRight', left: 'ArrowLeft' }[
      side
    ];
    let next: number | null = null;
    if (e.key === grow) next = this.snapIndex + 1;
    else if (e.key === shrink) next = this.snapIndex - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = n - 1;
    if (next === null) return;
    e.preventDefault();
    this.setSnap(next);
  };

  private handleHandleClick = () => {
    const n = this.points.length;
    if (n === 0) return;
    this.setSnap((this.snapIndex + 1) % n);
  };

  // --- Handlers ---

  // Only the composed dialog's own events: a dialog nested in the body emits the same names
  // through it, and its close must neither close this one nor be hidden from the page.
  // They are also this component's only open and close events: the dialog emits them for
  // every open and close (never at load), the close after the exit animation.
  private handleInnerOpen = (e: CustomEvent<void>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this.open = true;
    this.emptyTortillaSheetOpen.emit();
  };

  private handleInnerClose = (e: CustomEvent<void>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this.open = false;
    this.emptyTortillaSheetClose.emit();
  };

  render() {
    const points = this.points;
    const handleText =
      points.length > 0
        ? fillTemplate(this.handleLabel ?? 'Resize sheet, size {position} of {total}', {
            position: formatNumber(this.snapIndex + 1, resolveLocale(this.host, this.locale)),
            total: formatNumber(points.length, resolveLocale(this.host, this.locale)),
          })
        : '';
    return (
      <empty-tortilla-dialog
        open={this.open}
        defaultOpen={this.defaultOpen}
        side={this.side || 'end'}
        modal={this.modal !== false}
        heading={this.heading}
        description={this.description}
        label={this.label}
        closeOnOverlayClick={this.closeOnOverlayClick}
        closeOnEscape={this.closeOnEscape}
        hideCloseButton={this.hideCloseButton}
        closeLabel={this.closeLabel}
        initialFocus={this.initialFocus}
        disableAnimations={this.disableAnimations}
        overlayClass={this.overlayClass}
        panelClass={this.panelClass}
        headerClass={this.headerClass}
        titleClass={this.titleClass}
        descriptionClass={this.descriptionClass}
        closeButtonClass={this.closeButtonClass}
        footerClass={this.footerClass}
        onEmptyTortillaDialogOpen={this.handleInnerOpen}
        onEmptyTortillaDialogClose={this.handleInnerClose}
      >
        <slot name="trigger" />
        <slot name="title" />
        <slot name="description" />
        {points.length > 0 && (
          <button
            type="button"
            data-part="handle"
            class={this.handleClass}
            aria-label={handleText}
            onClick={this.handleHandleClick}
            onKeyDown={this.handleHandleKeyDown}
          />
        )}
        <slot />
        <slot name="footer" />
        <slot name="close-icon" />
      </empty-tortilla-dialog>
    );
  }
}
