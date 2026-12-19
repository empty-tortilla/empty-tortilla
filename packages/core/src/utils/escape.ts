import { containsDeep, isRendered } from './focusable';

/**
 * One Escape closes one layer, and it is the top one.
 *
 * ## The layer stack
 * Every open layer — a popover, a modal or non-modal dialog, a focus trap, a tour — puts itself
 * on one shared stack while it is open (`openEscapeLayer`) and asks the stack, on Escape,
 * whether it is the layer that takes the key (`isTop(e)`). The answer is worked out once per
 * key press and kept, so every listener gets the same answer whatever order it runs in and
 * whatever the first one to act does to the stack. The top layer is:
 *
 * - among the open, rendered layers that take Escape at all (a popover with `closeOnEscape`
 *   off is passed over),
 * - the one opened last, except that a **modal** layer blocks every layer beneath it in the
 *   stack that it does not contain: a popover left open behind a modal dialog never takes the
 *   Escape meant for the dialog, and its trigger keeps the focus the dialog hands back. A layer
 *   opened after the modal (a menu inside it, a tour drawn over it) is above it;
 * - and, when a candidate lies inside the one opened last (a popover that was already open in
 *   a dialog that opened around it), the innermost one.
 *
 * ## Deferred layers
 * A layer whose listener runs before the elements inside it (a focus trap on `document`)
 * still waits until the key's dispatch has finished (`afterEscapeDispatch`): something inside
 * that is not a layer of its own (a date grid, a mention list) may take Escape by marking it
 * handled (`preventDefault`). The first deferred layer to act claims the event here, and
 * every later one finds it claimed.
 */
const claimed = new WeakSet<Event>();

/** Whether a layer has already acted on this Escape (deferred or not). */
export function isEscapeClaimed(e: Event): boolean {
  return e.defaultPrevented || claimed.has(e);
}

/** Marks this Escape as acted on, for the deferred layers that decide after this one. */
export function claimEscape(e: Event): void {
  claimed.add(e);
}

/**
 * Runs `close` once the key's dispatch has finished, unless a layer took the Escape first.
 * `close` returns whether it consumed the key (`false`: closing is off, let it through); a
 * consumed key is claimed.
 */
export function afterEscapeDispatch(e: Event, close: () => boolean): void {
  setTimeout(() => {
    if (isEscapeClaimed(e)) return;
    if (close()) claimEscape(e);
  }, 0);
}

export interface EscapeLayerOptions {
  /** The layer's element: what it contains decides nesting. Resolved on every check. */
  element: () => Element | null | undefined;
  /** A modal layer blocks every layer beneath it that it does not contain. */
  modal?: boolean;
  /** Whether the layer takes Escape at all right now (`closeOnEscape`). Defaults to `true`. */
  takesEscape?: () => boolean;
}

export interface EscapeLayer {
  /**
   * Whether this layer is the one that takes the Escape `e` (or, without `e`, an Escape right
   * now). The answer for an event is decided once and shared by every layer.
   */
  isTop(e?: Event): boolean;
  /** Takes the layer off the stack (it closed, or its element left the page). Idempotent. */
  close(): void;
  /** Whether the layer is on the stack. */
  readonly open: boolean;
}

interface Entry {
  options: EscapeLayerOptions;
  /** Until a frame has passed a layer counts as rendered: the render that shows it is pending. */
  fresh: boolean;
}

/** Every open layer, in the order they opened. */
const stack: Entry[] = [];
const decided = new WeakMap<Event, Entry | null>();

function elementOf(entry: Entry): Element | null {
  return entry.options.element() ?? null;
}

function isLive(entry: Entry): boolean {
  const el = elementOf(entry);
  if (!el || !el.isConnected) return false;
  return entry.fresh || isRendered(el);
}

function takes(entry: Entry): boolean {
  return entry.options.takesEscape?.() ?? true;
}

function computeTop(): Entry | null {
  const live = stack.filter(isLive);
  let barrier = -1;
  for (let i = live.length - 1; i >= 0; i--) {
    if (live[i].options.modal) {
      barrier = i;
      break;
    }
  }
  const modalEl = barrier >= 0 ? elementOf(live[barrier]) : null;
  const candidates = live.filter((entry, i) => {
    if (!takes(entry)) return false;
    if (barrier < 0 || i >= barrier) return true;
    const el = elementOf(entry);
    return !!modalEl && !!el && containsDeep(modalEl, el);
  });
  let top = candidates[candidates.length - 1] ?? null;
  // The innermost candidate inside the top one wins; repeat until none is.
  for (let guard = 0; top && guard < candidates.length; guard++) {
    const topEl = elementOf(top);
    const current: Entry = top;
    const inner = topEl
      ? [...candidates].reverse().find((c) => {
          const el = elementOf(c);
          return c !== current && !!el && el !== topEl && containsDeep(topEl, el);
        })
      : undefined;
    if (!inner) break;
    top = inner;
  }
  return top;
}

/** Told whenever a layer opens or closes (utils/outside-inert keeps the page behind a modal in step). */
const watchers = new Set<() => void>();

/** Calls `fn` on every change of the stack; returns the function that stops it. */
export function watchEscapeLayers(fn: () => void): () => void {
  watchers.add(fn);
  return () => watchers.delete(fn);
}

/**
 * The elements of the open layers drawn over the modal layer on `modal` (its panel): those
 * that opened after it — a tour started over a dialog, a second dialog elsewhere in the page.
 * They sit above it for Escape (see the file doc) and stay usable while it is open. Empty when
 * `modal` is not a modal layer's element.
 */
export function layersOver(modal: Element): Element[] {
  let at = -1;
  stack.forEach((entry, i) => {
    if (entry.options.modal && elementOf(entry) === modal) at = i;
  });
  if (at === -1) return [];
  return stack
    .slice(at + 1)
    .filter(isLive)
    .map((entry) => elementOf(entry))
    .filter((el): el is Element => !!el);
}

/**
 * Puts a layer on the shared Escape stack (see the file doc) and returns its handle. Call it
 * when the layer opens and `close()` when it closes or leaves the page; open a new one when it
 * opens again.
 */
export function openEscapeLayer(options: EscapeLayerOptions): EscapeLayer {
  const entry: Entry = { options, fresh: true };
  stack.push(entry);
  if (typeof requestAnimationFrame === 'function')
    requestAnimationFrame(() => {
      entry.fresh = false;
    });
  else entry.fresh = false;
  watchers.forEach((fn) => fn());
  return {
    isTop(e?: Event) {
      if (!e) return computeTop() === entry;
      if (!decided.has(e)) decided.set(e, computeTop());
      return decided.get(e) === entry;
    },
    close() {
      const at = stack.indexOf(entry);
      if (at === -1) return;
      stack.splice(at, 1);
      watchers.forEach((fn) => fn());
    },
    get open() {
      return stack.includes(entry);
    },
  };
}
