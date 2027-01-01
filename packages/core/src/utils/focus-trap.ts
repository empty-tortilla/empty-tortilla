import {
  containsDeep,
  getActiveElement,
  getTabbableElements,
  initialFocusTarget,
  isRendered,
  tabindexOf,
} from './focusable';
import { afterEscapeDispatch, openEscapeLayer, type EscapeLayer } from './escape';

export interface FocusTrapOptions {
  /**
   * Runs on Escape while the trap is the top layer of the shared Escape stack (utils/escape),
   * once the key's dispatch has finished and nothing inside the panel marked it handled
   * (`defaultPrevented`) — an open popover, picker or mention list takes its own Escape first. Return `true` when the key was consumed,
   * `false` to let it through — a dialog with `closeOnEscape` off must not swallow the key.
   */
  onEscape?: () => boolean;
  /** Lock `document.body` scrolling while active. Defaults to `true`. */
  lockScroll?: boolean;
  /**
   * Where focus goes on activation, when the panel has it to give: an element, or `null` for
   * the default — the panel's first `[autofocus]` element, else its first Tab stop, else the
   * panel itself.
   */
  initialFocus?: () => HTMLElement | null | undefined;
}

export interface FocusTrap {
  /** Whether the trap is currently installed. */
  readonly active: boolean;
  /**
   * Installs the keydown trap, locks scroll, and moves focus into the panel two frames later
   * (`initialFocus`, else the first `[autofocus]` element, else the first Tab stop, else the
   * panel itself).
   */
  activate(): void;
  /**
   * Removes the trap, cancels a pending initial focus and releases this trap's share of the
   * scroll lock. Safe to call when not active.
   */
  deactivate(): void;
}

interface TrapEntry {
  getPanel: () => HTMLElement | null;
  /** Whether this trap asks for the body scroll lock. */
  lock: boolean;
  /**
   * False until the trap's first initial-focus attempt: until then its panel may not be laid
   * out yet (the render that opens it has not run, or a child is still hydrating), and it
   * counts as live regardless.
   */
  settled: boolean;
}

/**
 * Every active trap, bottom to top. Only the top-most *live* entry handles Tab and Escape: a
 * confirm dialog opened over an edit dialog owns the keyboard until it closes, and the edit
 * dialog's trap takes over again underneath it. An entry whose panel is no longer laid out (an
 * ancestor dialog closed around it) is skipped rather than left to swallow every Tab on the
 * page, and it holds no scroll lock.
 */
const stack: TrapEntry[] = [];

function isLive(entry: TrapEntry): boolean {
  if (!entry.settled) return true;
  const panel = entry.getPanel();
  if (!panel || !panel.isConnected) return false;
  return isRendered(panel) || getTabbableElements(panel).length > 0;
}

function topLive(): TrapEntry | undefined {
  for (let i = stack.length - 1; i >= 0; i--) if (isLive(stack[i])) return stack[i];
  return undefined;
}

/**
 * Where a newly activated trap goes: on top, except below any trap already active inside its
 * own panel. A dialog re-opened around a confirm that stayed open keeps the confirm on top.
 */
function insertEntry(entry: TrapEntry) {
  const panel = entry.getPanel();
  const at = panel
    ? stack.findIndex((other) => {
        const inner = other.getPanel();
        return !!inner && inner !== panel && containsDeep(panel, inner);
      })
    : -1;
  stack.splice(at === -1 ? stack.length : at, 0, entry);
}

/**
 * The body scroll lock, shared by every trap: the page is locked while at least one live trap
 * asks for it. Taking the lock saves the page's own inline `overflow` and sets `hidden`;
 * releasing it puts the saved value back. Re-evaluated whenever a trap comes or goes (and once
 * more a frame after a trap goes, when the render that hid its panel — and every trap nested
 * in it — has run).
 */
let lockApplied = false;
let savedOverflow = '';

function syncScrollLock() {
  if (typeof document === 'undefined') return;
  const want = stack.some((e) => e.lock && isLive(e));
  if (want && !lockApplied) {
    savedOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    lockApplied = true;
  } else if (!want && lockApplied) {
    document.body.style.overflow = savedOverflow;
    lockApplied = false;
  }
}

/** How many frames initial focus keeps trying while the panel cannot take it yet (~1 s). */
const MAX_INITIAL_FOCUS_FRAMES = 60;

const isRadio = (el: Element): el is HTMLInputElement =>
  el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'radio';

/**
 * Where `b` lies relative to `a` (`compareDocumentPosition` bits), across shadow boundaries:
 * each node is lifted to its shadow host until both are in one tree.
 */
function composedPosition(a: Node, b: Node): number {
  const chain = (n: Node) => {
    const out: Node[] = [n];
    const hostOf = (r: Node) => (r as Partial<ShadowRoot>).host;
    for (let host = hostOf(n.getRootNode()); host; host = hostOf(host.getRootNode()))
      out.push(host);
    return out;
  };
  const chainB = chain(b);
  for (const x of chain(a)) {
    const root = x.getRootNode();
    const y = chainB.find((n) => n.getRootNode() === root);
    if (!y) continue;
    if (x !== y) return x.compareDocumentPosition(y);
    // One is a shadow host the other lives under.
    return x === a
      ? Node.DOCUMENT_POSITION_CONTAINED_BY | Node.DOCUMENT_POSITION_FOLLOWING
      : Node.DOCUMENT_POSITION_CONTAINS | Node.DOCUMENT_POSITION_PRECEDING;
  }
  return a.compareDocumentPosition(b);
}

/**
 * Where a Tab must send focus to keep it in the panel, or `null` to leave the key to the
 * browser. The browser moves through the middle of the panel itself — it knows stops no
 * selector lists (a keyboard-focusable scroller) and the page's own order — and the trap only
 * steps in where the browser would leave:
 * - no stops: hold focus on the panel;
 * - focus lost to `<body>` (a backdrop click): the first stop (Shift: the last);
 * - focus on purpose outside the panel (the toast region, reached by F6): leave it;
 * - on the last stop (Shift: the first), or on something that is not a stop (the panel, the
 *   trap wrapper, clicked body text, a `tabindex="-1"` roving item) with no stop after it
 *   (Shift: before it): wrap;
 * - a panel with a positive `tabindex` stop: the browser would visit the page's other positive
 *   stops first, so the trap walks the panel's own sequence itself.
 *
 * `pressed` is the node the last press landed on. A click on body text focuses the panel, but
 * Tab in WebKit, and in Firefox by version 162, then moves on from the clicked text, not from
 * the panel (the sequential focus navigation starting point): clicked after the last stop, Tab
 * would leave the panel. So a forward Tab from a non-stop counts from the pressed node when it
 * lies inside the focused element. Chromium and older Firefox versions move on from the panel,
 * which has a stop after it whenever the pressed node does.
 */
function trapTarget(
  panel: HTMLElement,
  stops: HTMLElement[],
  active: HTMLElement | null,
  backward: boolean,
  pressed: Node | null = null,
): HTMLElement | null {
  const n = stops.length;
  if (n === 0) return panel;
  const first = stops[0];
  const last = stops[n - 1];
  const wrapTo = backward ? last : first;
  if (!active || active === document.body) return wrapTo;
  if (!containsDeep(panel, active)) return null;

  // Any radio of a group stands for the group's one stop.
  const anchor =
    (isRadio(active) &&
      active.name &&
      stops.find((t) => isRadio(t) && t.name === active.name && t.form === active.form)) ||
    active;
  const idx = stops.indexOf(anchor);

  if (stops.some((t) => tabindexOf(t) > 0)) {
    if (idx !== -1) return stops[(idx + (backward ? n - 1 : 1)) % n];
  } else if (idx !== -1) {
    return idx === (backward ? 0 : n - 1) ? wrapTo : null;
  }

  // Not a stop: the browser moves on from its place in the document, if a stop lies that way.
  // Forward, that place may be the pressed node inside it (see above).
  const from =
    !backward && pressed && pressed !== anchor && containsDeep(anchor, pressed) ? pressed : anchor;
  const ahead = stops.some((t) => {
    const pos = composedPosition(from, t);
    return backward
      ? !!(pos & Node.DOCUMENT_POSITION_PRECEDING) && !(pos & Node.DOCUMENT_POSITION_CONTAINS)
      : !!(pos & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  return ahead ? null : wrapTo;
}

/**
 * A modal focus trap: Tab and Shift+Tab cycle within the panel, Escape is delegated, and body
 * scroll is locked for the trap's lifetime.
 *
 * Extracted from `empty-tortilla-dialog`, where it was copied verbatim into `sheet` and
 * `command-palette`. The panel's first and last stop come from its Tab sequence
 * (`getTabbableElements` — `tabindex="-1"` items, unchecked radios of a group, CSS-hidden and
 * inert controls are not stops), and the trap wraps at either end and from anywhere focus can
 * sit without being on a stop (see `trapTarget`); the middle of the panel is the browser's. A
 * panel with a single stop (a lone search input) keeps focus on it; a panel with none holds
 * focus on the panel. A Tab something inside already handled (`defaultPrevented`: a mention
 * list accepting a suggestion) is left alone.
 *
 * Traps stack: only the top-most live one handles Tab and Escape (see `stack`), and the scroll
 * lock is shared (see `syncScrollLock`).
 *
 * `getPanel` is a function, not an element, because the panel is looked up after render and
 * may be re-created; resolving it per keystroke costs nothing and never goes stale.
 */
export function createFocusTrap(
  getPanel: () => HTMLElement | null,
  options: FocusTrapOptions = {},
): FocusTrap {
  let handler: ((e: KeyboardEvent) => void) | null = null;
  let frame: number | null = null;
  /** This trap on the shared Escape stack (utils/escape) while active: a modal layer. */
  let layer: EscapeLayer | null = null;
  const entry: TrapEntry = { getPanel, lock: options.lockScroll ?? true, settled: false };
  /** Where the last press landed, while active: WebKit's Tab may move on from it (`trapTarget`). */
  let pressed: Node | null = null;
  const onPress = (e: Event) => {
    pressed = (e.composedPath?.()[0] as Node | undefined) ?? (e.target as Node | null);
  };

  const focusInitial = (attempt = 0) => {
    frame = null;
    if (!handler) return; // released before the frame came
    entry.settled = true;
    const panel = getPanel();
    if (!panel) return;
    // A composing component may already have put focus where it wants it (the command
    // palette's search input); the trap then leaves it there rather than moving it to the
    // first Tab stop.
    const inside = () => {
      const active = getActiveElement();
      return !!active && active !== document.body && containsDeep(panel, active);
    };
    if (inside()) return;
    initialFocusTarget(panel, options.initialFocus?.()).focus();
    // Stencil keeps a host `visibility: hidden` until every child component has hydrated, and
    // nothing in a hidden subtree takes focus: a dialog that opens with a lazily loaded child
    // (a toggle-group, tabs) can still be hidden two frames in. Try again each frame for a
    // while rather than leave focus on the body.
    if (inside() || attempt >= MAX_INITIAL_FOCUS_FRAMES) return;
    if (typeof requestAnimationFrame === 'function')
      frame = requestAnimationFrame(() => focusInitial(attempt + 1));
  };

  return {
    get active() {
      return handler !== null;
    },

    activate() {
      if (handler || typeof document === 'undefined') return;

      handler = (e: KeyboardEvent) => {
        if (e.key !== 'Escape' && e.key !== 'Tab') return;
        if (e.key === 'Escape') {
          // The shared stack decides who takes Escape: a layer opened inside the panel (a
          // popover, a picker) or over it (a tour) first; a layer outside it that was open
          // before it never.
          if (!layer?.isTop(e)) return;
          // Something open inside the panel — a popover, a picker, a mention list — takes
          // Escape first and marks it handled (`preventDefault`); its listeners sit on window
          // and on the elements themselves, after this document listener, so the decision
          // waits until the dispatch has finished. One Escape then closes the inner layer,
          // the next one the dialog. A deferred layer inside this one (a non-modal panel
          // opened from the dialog) or over it (a tour) that acted first has claimed the key
          // (utils/escape).
          afterEscapeDispatch(e, () => options.onEscape?.() ?? false);
          return;
        }
        if (topLive() !== entry) return;
        const panel = getPanel();
        if (!panel || e.defaultPrevented) return;
        const target = trapTarget(
          panel,
          getTabbableElements(panel),
          getActiveElement(),
          e.shiftKey,
          pressed,
        );
        if (!target) return;
        e.preventDefault();
        target.focus();
      };
      document.addEventListener('keydown', handler);
      document.addEventListener('pointerdown', onPress, true);
      layer = openEscapeLayer({ element: getPanel, modal: true });
      entry.settled = false;
      insertEntry(entry);
      syncScrollLock();

      // Two frames, not one: a composed trap activates with the render that opens its panel,
      // before the panel's slotted content has been relocated into it — one frame later the
      // focusable list can still be empty and the wrapper not yet focusable, and focus stays
      // on the body. (The dialog activated the trap one frame after opening and focused one
      // frame after that, before it composed the element; this keeps that timing.)
      if (typeof requestAnimationFrame === 'function') {
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(() => focusInitial());
        });
      } else focusInitial();
    },

    deactivate() {
      if (typeof document === 'undefined') return;
      if (frame !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
      frame = null;
      const at = stack.indexOf(entry);
      if (at !== -1) stack.splice(at, 1);
      if (handler) {
        document.removeEventListener('keydown', handler);
        document.removeEventListener('pointerdown', onPress, true);
        handler = null;
      }
      pressed = null;
      layer?.close();
      layer = null;
      syncScrollLock();
      // A trap nested in this one's panel stays active when only this one is closed; once the
      // render that hides the panel has run, it is no longer live and gives up the lock.
      if (at !== -1 && typeof requestAnimationFrame === 'function')
        requestAnimationFrame(syncScrollLock);
    },
  };
}
