/**
 * One pointer-capture drag, from a `pointerdown` to the matching `pointerup`/`pointercancel`.
 *
 * Three components (the colour picker's saturation area, the data table's column resize, the
 * resizable panel handle) each carried their own capture/move/release trio, one of them with
 * the try/catch every environment without `setPointerCapture` needs. This is that trio: it
 * captures the pointer on `target` so moves keep arriving after the pointer leaves it, listens
 * for the move and end events on that same element, and detaches everything on release.
 *
 * The caller keeps what is its own — where the drag started, how a delta maps onto a value,
 * and the clamp. Call it from a `pointerdown` handler; the drag lives until the pointer is up.
 *
 * ## One drag per owner
 * A second finger (or a palm) on a component that is already being dragged must not start a
 * second drag: every caller keeps its drag-start state in fields, and a second `pointerdown`
 * would overwrite them mid-gesture. So `startPointerDrag` refuses — and returns `false` — any
 * pointer while its `owner` already has a drag running. **Callers set their drag state only
 * after it returns `true`.** The owner defaults to `target`; a component whose drag surfaces
 * share state (column grips, splitter handles, a panel's header and edges, a crop box and its
 * handles, a list's items) passes its host as `options.owner`, so one finger per component.
 * Two components each keep a finger of their own: the guard is per owner, never global, so a
 * finger resting on one control does not lock every other drag on the page.
 *
 * ## `pointercancel`
 * The browser cancels a pointer when it takes the gesture (a pan, a zoom). `onEnd` receives the
 * `pointercancel` event then: its coordinates are not where the pointer was, so a caller checks
 * `e.type` and aborts (or keeps the last move) rather than committing from it.
 *
 * ## `touch-action` is the caller's
 * The browser decides whether a touch pans before `pointerdown` is even dispatched, so this
 * cannot set it. Every caller puts `touch-action` on its surface as structural inline style:
 * `none` on a 2-D surface (a colour area, a crop box), `pan-y` / `pan-x` on a handle that drags
 * along one axis so the other axis still scrolls — and nothing on a surface that sits inside a
 * scrolling list, which uses `activation.holdMs` instead (see below).
 *
 * ## Activation
 * Without a gate (`distance` / `holdMs`) the drag is live from the `pointerdown`. With one the
 * press starts *pending*: nothing is captured, so a tap stays a click and a scroll stays a scroll.
 * - `distance` — a mouse (or any pointer when there is no `holdMs`) starts the drag on the
 *   first move that passes the gate: a pixel count along either axis, or a predicate over the
 *   travel so far.
 * - `holdMs` — touch and pen start it only after the pointer has been held that long within
 *   `holdTolerance` px (the platform's press-and-hold for picking things up from a scrolling
 *   list). Moving first abandons the press, so the browser keeps its pan; once held, touch
 *   scrolling is blocked for the rest of the drag.
 *
 * In RTL a drag along the inline axis mirrors: scale the horizontal delta by `inlineSign`
 * from `utils/direction`.
 */
export interface PointerDragHandlers {
  /** Every move while the drag is live (after activation, when there is one). */
  onMove(e: PointerEvent): void;
  /**
   * Once, when the press ends: on `pointerup` or `pointercancel` (check `e.type`), or when a
   * pending press is abandoned. `started` is false when the press never became a drag.
   */
  onEnd?(e: PointerEvent, started: boolean): void;
  /** Once, when the drag goes live: at once without `activation`, else when its gate opens. */
  onStart?(e: PointerEvent): void;
}

export interface PointerDragActivation {
  /** Travel that starts a pending drag: px along either axis, or a predicate over `dx`/`dy`. */
  distance?: number | ((dx: number, dy: number, e: PointerEvent) => boolean);
  /** Touch and pen: hold this long (ms) before the drag starts. */
  holdMs?: number;
  /** How far (px) a held touch may wander before the press is abandoned. Default 10. */
  holdTolerance?: number;
}

/** `activation` plus the drag's owner (see "One drag per owner"). */
export interface PointerDragOptions extends PointerDragActivation {
  /** What holds the one-drag-at-a-time lock: the host when several surfaces share state. Default `target`. */
  owner?: object;
}

interface ActiveDrag {
  pointerId: number;
  target: Element;
  captured: boolean;
  stop(): void;
}

/** The drag running for each owner, so a second pointer cannot start another. */
const active = new WeakMap<object, ActiveDrag>();

function hasCapture(target: Element, pointerId: number): boolean {
  try {
    return target.hasPointerCapture?.(pointerId) ?? false;
  } catch {
    return false;
  }
}

export function startPointerDrag(
  e: PointerEvent,
  handlers: PointerDragHandlers,
  target: Element = e.currentTarget as Element,
  activation?: PointerDragOptions,
): boolean {
  const owner = activation?.owner ?? target;
  const running = active.get(owner);
  if (running) {
    // A pointer cannot go down twice without coming up, and a captured drag that lost its
    // capture has ended unseen (its release was missed): both are leftovers, not a live drag,
    // so they make way instead of locking the surface for good.
    const stale =
      running.pointerId === e.pointerId ||
      (running.captured && !hasCapture(running.target, running.pointerId));
    if (!stale) return false;
    running.stop();
  }

  const { pointerId } = e;
  const doc = target.ownerDocument ?? document;
  const hold =
    activation?.holdMs && (e.pointerType === 'touch' || e.pointerType === 'pen')
      ? activation.holdMs
      : 0;
  const gate = activation?.distance;
  let live = !hold && gate === undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const capture = () => {
    try {
      target.setPointerCapture(pointerId);
      entry.captured = true;
    } catch {
      // No capture (an older engine, a test harness): the drag still tracks while the pointer
      // stays over `target`, which is the pre-capture behaviour everywhere.
    }
  };

  const listenOnTarget = () => {
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', end);
    target.addEventListener('pointercancel', end);
  };

  const unlistenPending = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    doc.removeEventListener('pointermove', move, true);
    doc.removeEventListener('pointerup', end, true);
    doc.removeEventListener('pointercancel', end, true);
  };

  const goLive = (ev: PointerEvent) => {
    live = true;
    // Pending moves were watched on the document; a live drag listens on its captured target.
    unlistenPending();
    capture();
    listenOnTarget();
    handlers.onStart?.(ev);
  };

  const move = (ev: Event) => {
    const pe = ev as PointerEvent;
    if (pe.pointerId !== pointerId) return;
    if (live) {
      handlers.onMove(pe);
      return;
    }
    const dx = pe.clientX - e.clientX;
    const dy = pe.clientY - e.clientY;
    if (hold) {
      const slop = activation?.holdTolerance ?? 10;
      // Moved before the hold: a scroll, which the browser keeps.
      if (Math.abs(dx) > slop || Math.abs(dy) > slop) finish(pe, false);
      return;
    }
    const open =
      typeof gate === 'function'
        ? gate(dx, dy, pe)
        : Math.abs(dx) >= (gate ?? 0) || Math.abs(dy) >= (gate ?? 0);
    if (!open) return;
    goLive(pe);
    handlers.onMove(pe);
  };

  // Held touch: the page must not scroll under the drag. Before the hold it scrolls as usual.
  const touchMove = (ev: Event) => {
    if (live && ev.cancelable) ev.preventDefault();
  };
  // A long press opens the context menu (and the text callout) on touch.
  const contextMenu = (ev: Event) => ev.preventDefault();

  const detach = () => {
    unlistenPending();
    target.removeEventListener('pointermove', move);
    target.removeEventListener('pointerup', end);
    target.removeEventListener('pointercancel', end);
    if (hold) {
      target.removeEventListener('touchmove', touchMove);
      target.removeEventListener('contextmenu', contextMenu);
    }
    try {
      target.releasePointerCapture(pointerId);
    } catch {
      // Released already, or never captured.
    }
    if (active.get(owner) === entry) active.delete(owner);
  };

  const finish = (pe: PointerEvent, started: boolean) => {
    detach();
    handlers.onEnd?.(pe, started);
  };

  const end = (ev: Event) => {
    const pe = ev as PointerEvent;
    if (pe.pointerId !== pointerId) return;
    finish(pe, live);
  };

  const entry: ActiveDrag = { pointerId, target, captured: false, stop: detach };
  active.set(owner, entry);

  if (live) {
    capture();
    listenOnTarget();
    handlers.onStart?.(e);
    return true;
  }
  // Pending: watched on the document in the capture phase, so neither the pointer leaving
  // `target` nor a `stopPropagation` in the content hides the release.
  doc.addEventListener('pointermove', move, true);
  doc.addEventListener('pointerup', end, true);
  doc.addEventListener('pointercancel', end, true);
  if (hold) {
    target.addEventListener('touchmove', touchMove, { passive: false });
    target.addEventListener('contextmenu', contextMenu);
    timer = setTimeout(() => goLive(e), hold);
  }
  return true;
}
