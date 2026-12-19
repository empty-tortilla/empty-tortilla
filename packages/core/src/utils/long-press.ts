/**
 * A touch long press, once: a finger held still on an element for `delay` ms. `tooltip` opens
 * its bubble on one, and `context-menu` opens its menu on one — iOS Safari never sends a
 * `contextmenu` event for a touch, so without it a context menu is unreachable on an iPhone.
 *
 * ## The rules
 * - Only the primary pointer of the listed `pointerTypes` (default: touch) starts a press; a
 *   mouse button held down is not a long press.
 * - Moving more than `tolerance` px from the start (a scroll, a drag), lifting the finger, or
 *   the browser cancelling the pointer (it took the gesture for a scroll) before `delay` ends
 *   the press without firing — a short tap stays the element's own click.
 * - `onLongPress` fires once, with the `pointerdown` that started the press (its coordinates
 *   are where the finger is); `onEnd` fires when the finger lifts, saying whether it did.
 * - The `click` a browser may still send when that finger lifts is swallowed: a long press on
 *   an icon button shows its tooltip without pressing it, and a context menu opened under the
 *   finger does not pick the item the finger lifts over. The next press disarms it, so on an
 *   engine that sends no trailing click the user's next tap is not eaten.
 *
 * Returns the teardown, which also drops a press in progress — call it from the wiring's
 * teardown (`whileConnected`).
 *
 * ```ts
 * private wiring = whileConnected(() =>
 *   onLongPress(this.el, {
 *     delay: () => this.longPressDelay ?? 500,
 *     onLongPress: (e) => this.openAt(e.clientX, e.clientY),
 *   }),
 * );
 * ```
 */

/** How far (px) the finger may drift before the press counts as a scroll or a drag. */
export const LONG_PRESS_TOLERANCE = 10;

/** How long (ms) after a fired long press ends its trailing `click` is still swallowed. */
const CLICK_SWALLOW_MS = 600;

/**
 * Swallows the next `click` anywhere in `el`'s window, if it comes within `CLICK_SWALLOW_MS` —
 * on the window in the capture phase, before any element sees it. A new press disarms it: the
 * trailing click comes before any next `pointerdown`, so a press means none is coming (iOS
 * sends none), and the tap the user makes on the menu that just opened is theirs.
 */
function swallowNextClick(el: Element) {
  const win = el.ownerDocument?.defaultView;
  if (!win) return;
  const swallow = (e: Event) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    done();
  };
  const timer = setTimeout(() => done(), CLICK_SWALLOW_MS);
  const done = () => {
    clearTimeout(timer);
    win.removeEventListener('click', swallow, true);
    win.removeEventListener('pointerdown', done, true);
  };
  win.addEventListener('click', swallow, true);
  win.addEventListener('pointerdown', done, true);
}

export interface LongPressOptions {
  /** How long (ms) the press must be held; read when each press starts. */
  delay: () => number;
  /** Fires once the press has been held for `delay`, with the `pointerdown` that started it. */
  onLongPress: (start: PointerEvent) => void;
  /** Fires when the press ends (lift or cancel), with whether `onLongPress` fired for it. */
  onEnd?: (fired: boolean, e: PointerEvent) => void;
  /** How far (px) the pointer may move before the press is abandoned. */
  tolerance?: number;
  /** Which pointer types can long-press. Defaults to touch only. */
  pointerTypes?: readonly string[];
}

export function onLongPress(el: HTMLElement, options: LongPressOptions): () => void {
  const types = options.pointerTypes ?? ['touch'];
  const tolerance = options.tolerance ?? LONG_PRESS_TOLERANCE;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pointerId: number | undefined;
  let startX = 0;
  let startY = 0;
  let pressing = false;
  let fired = false;

  const reset = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    pressing = false;
  };

  const down = (e: PointerEvent) => {
    if (!types.includes(e.pointerType || 'mouse') || e.isPrimary === false) return;
    reset();
    pressing = true;
    fired = false;
    pointerId = e.pointerId;
    startX = e.clientX ?? 0;
    startY = e.clientY ?? 0;
    timer = setTimeout(() => {
      timer = null;
      fired = true;
      options.onLongPress(e);
    }, options.delay());
  };

  const sameId = (e: PointerEvent) => pointerId === undefined || e.pointerId === pointerId;

  const move = (e: PointerEvent) => {
    if (timer === null || !sameId(e)) return;
    const dx = (e.clientX ?? startX) - startX;
    const dy = (e.clientY ?? startY) - startY;
    if (Math.hypot(dx, dy) > tolerance) reset();
  };

  const end = (e: PointerEvent) => {
    if (!pressing || !sameId(e)) return;
    const didFire = fired;
    reset();
    if (didFire && e.type === 'pointerup') swallowNextClick(el);
    options.onEnd?.(didFire, e);
  };

  el.addEventListener('pointerdown', down as EventListener);
  el.addEventListener('pointermove', move as EventListener);
  el.addEventListener('pointerup', end as EventListener);
  el.addEventListener('pointercancel', end as EventListener);
  return () => {
    reset();
    el.removeEventListener('pointerdown', down as EventListener);
    el.removeEventListener('pointermove', move as EventListener);
    el.removeEventListener('pointerup', end as EventListener);
    el.removeEventListener('pointercancel', end as EventListener);
  };
}
