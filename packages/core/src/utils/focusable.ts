/**
 * One definition of "focusable" for the whole library.
 *
 * Before this existed the selector was written five times with four different spellings
 * (`dialog`/`sheet`/`command-palette` shared one, `tooltip`/`spoiler` another, `popover` and
 * `navigation-menu` each their own), so a focus trap and a focus-restore could disagree about
 * whether the same element counted. Everything that needs to find a focusable element goes
 * through here now.
 *
 * Two questions, two answers:
 * - **focusable** (`FOCUSABLE_SELECTOR`, `getFocusableElements`, `findFocusableTarget`): can
 *   the element take focus at all — from script, or as a roving item with `tabindex="-1"`.
 * - **tabbable** (`getTabbableElements`, `isTabbable`): is it a stop in the Tab sequence — what
 *   a focus trap cycles through and where it puts initial focus.
 */
import { whenReady, type WhenReadyOptions } from './when-ready';

export const FOCUSABLE_SELECTOR =
  'a[href],area[href],input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),button:not([disabled]),[tabindex]:not([tabindex="-1"]),details>summary,iframe,object,embed';

const inHiddenSubtree = (el: Element) =>
  !!el.closest('[hidden]') || !!el.closest('[aria-hidden="true"]') || !!el.closest('[inert]');

/**
 * Every focusable descendant of `container`, in document order, excluding anything inside a
 * hidden, `aria-hidden` or `inert` subtree — those cannot be reached by Tab and must not anchor
 * a trap.
 */
export function getFocusableElements(container: Element | ShadowRoot): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !inHiddenSubtree(el),
  );
}

/** Form controls a `<fieldset disabled>` disables (outside its first `<legend>`). */
const FIELDSET_CONTROL = /^(?:BUTTON|INPUT|SELECT|TEXTAREA)$/;

/**
 * Whether the element is laid out and visible: not `display: none` itself or through an
 * ancestor, not `visibility: hidden`. Uses `checkVisibility()`; where the engine has none
 * (mock-doc, older browsers) every element counts as rendered and only the attribute checks
 * apply.
 */
export function isRendered(el: Element): boolean {
  const check = (el as Element & { checkVisibility?: (o?: object) => boolean }).checkVisibility;
  if (typeof check !== 'function') return true;
  return check.call(el, { visibilityProperty: true, checkVisibilityCSS: true });
}

/**
 * Whether a focusable element (one `getFocusableElements` returned) is also a Tab stop:
 * - its `tabindex` is not negative (a roving item, the palette's clear button) — read from the
 *   attribute, because mock-doc reports `tabIndex === -1` for a bare `<button>`;
 * - it is not a form control inside a `<fieldset disabled>` (outside that fieldset's first
 *   `<legend>`);
 * - it is not inside a closed `<details>` (that details' own `<summary>` excepted);
 * - it is rendered (`display`, `visibility`).
 *
 * Radio groups are a property of the list, not of one element — see `getTabbableElements`.
 */
export function isTabbable(el: HTMLElement): boolean {
  const attr = el.getAttribute('tabindex');
  if (attr !== null && parseInt(attr, 10) < 0) return false;
  if (FIELDSET_CONTROL.test(el.tagName)) {
    const fieldset = el.closest('fieldset[disabled]');
    if (fieldset) {
      const legend = Array.from(fieldset.children).find((c) => c.tagName === 'LEGEND');
      if (!legend || !legend.contains(el)) return false;
    }
  }
  const details = el.closest('details:not([open])');
  if (details) {
    const summary = Array.from(details.children).find((c) => c.tagName === 'SUMMARY');
    if (summary !== el) return false;
  }
  return isRendered(el);
}

/**
 * Tab-stop candidates beyond `FOCUSABLE_SELECTOR`: an editing host (a consumer's rich-text
 * editor) and media with native controls are Tab stops in every engine, so a trap must count
 * them when it finds its first and last stop.
 */
const TABBABLE_SELECTOR = `${FOCUSABLE_SELECTOR},[contenteditable]:not([contenteditable="false"]),audio[controls],video[controls]`;

/**
 * Tab-stop candidates of `root` in composed document order, from one walk: each element is
 * followed by the contents of its open shadow root (recursively) — the order a third-party
 * control with its own shadow tree is tabbed in. Anything inside a hidden, `aria-hidden` or
 * `inert` subtree is left out.
 */
function collectTabbable(root: Element | ShadowRoot, out: HTMLElement[] = []): HTMLElement[] {
  for (const el of Array.from(root.querySelectorAll<HTMLElement>('*'))) {
    const match = el.matches(TABBABLE_SELECTOR);
    if (!match && !el.shadowRoot) continue;
    if (inHiddenSubtree(el)) continue;
    if (match) out.push(el);
    if (el.shadowRoot) collectTabbable(el.shadowRoot, out);
  }
  return out;
}

const isNamedRadio = (el: HTMLElement): el is HTMLInputElement =>
  el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'radio' && !!el.getAttribute('name');

/** The `tabindex` attribute as a number (0 when absent or not a number). */
export function tabindexOf(el: Element): number {
  const n = parseInt(el.getAttribute('tabindex') ?? '', 10);
  return Number.isNaN(n) ? 0 : n;
}

/**
 * The Tab sequence inside `container` (open shadow roots included, at their host's position):
 * every `isTabbable` element — the `FOCUSABLE_SELECTOR` controls plus editing hosts and media
 * with controls —, with each native radio group (same `name`, same form) collapsed to one stop
 * (its checked radio, or the first when none is checked). Ordered like the browser's sequential
 * focus order: positive `tabindex` values first, ascending, then everything else in document
 * order.
 */
export function getTabbableElements(container: Element): HTMLElement[] {
  const candidates = collectTabbable(container).filter(isTabbable);
  if (candidates.some((el) => tabindexOf(el) > 0)) {
    const key = (el: HTMLElement) => tabindexOf(el) || Infinity;
    // Array.prototype.sort is stable: equal keys keep document order.
    candidates.sort((a, b) => key(a) - key(b) || 0);
  }

  const groups = new Map<HTMLFormElement | null, Map<string, HTMLInputElement[]>>();
  const groupOf = (radio: HTMLInputElement) => {
    const byName = groups.get(radio.form) ?? new Map<string, HTMLInputElement[]>();
    groups.set(radio.form, byName);
    const group = byName.get(radio.name) ?? [];
    byName.set(radio.name, group);
    return group;
  };
  for (const el of candidates) if (isNamedRadio(el)) groupOf(el).push(el);
  if (groups.size === 0) return candidates;

  return candidates.filter((el) => {
    if (!isNamedRadio(el)) return true;
    const group = groupOf(el);
    return el === (group.find((r) => r.checked) ?? group[0]);
  });
}

/**
 * The element that has focus, looking through open shadow roots (`document.activeElement` is
 * only the outermost host when the focused control lives in a shadow tree).
 */
export function getActiveElement(): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  let active = document.activeElement as HTMLElement | null;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement as HTMLElement;
  }
  return active;
}

/** Whether `node` is `container` or inside it, crossing shadow-root boundaries upward. */
export function containsDeep(container: Node, node: Node | null): boolean {
  let n: Node | null = node;
  while (n) {
    if (n === container) return true;
    n = n.parentNode ?? (n as ShadowRoot).host ?? null;
  }
  return false;
}

/**
 * The element that actually takes focus for a slotted trigger: the element itself when it is
 * focusable (a native `<button>`, an `<a href>`, a `[tabindex]`), otherwise its first focusable
 * descendant (the real `<button>` inside an `empty-tortilla-button` wrapper), otherwise the
 * element itself as a last resort so callers always get something to attach to.
 *
 * `focus`/`blur` never bubble, and ARIA state belongs on the element a screen reader reports
 * for — both reasons a wrapper is the wrong place to wire either.
 */
export function findFocusableTarget(el: HTMLElement): HTMLElement {
  if (el.tabIndex >= 0) return el;
  return el.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ?? el;
}

/**
 * Focuses `el` even when it takes no focus of its own (a landmark, a region, a heading), the
 * standard way: `tabindex="-1"` makes it focusable by script without adding a Tab stop, and it
 * is taken back when focus leaves, so the element is left as the page made it. A tabindex the
 * page set is never touched. Returns whether `el` has focus.
 */
export function focusProgrammatically(el: HTMLElement): boolean {
  if (el.hasAttribute('tabindex')) {
    el.focus();
    return getActiveElement() === el;
  }
  el.setAttribute('tabindex', '-1');
  el.focus();
  if (getActiveElement() !== el) {
    el.removeAttribute('tabindex');
    return false;
  }
  el.addEventListener(
    'blur',
    () => {
      if (el.getAttribute('tabindex') === '-1') el.removeAttribute('tabindex');
    },
    { once: true },
  );
  return true;
}

/** Remembers where focus was when an overlay opened, and hands it back when it closes. */
export interface FocusReturn {
  /**
   * Call on open, before focus moves in: remembers the focused element (through shadow roots),
   * unless focus is on `<body>` or already inside `container`.
   */
  capture(container: Element | null): void;
  /**
   * Call on close, before the render that hides `container`. Returns the function that moves
   * focus back; run it once the panel is hidden, typically in the next frame. It only moves
   * focus when, at that moment, focus is still inside `container` or lost to `<body>`: a
   * non-modal overlay closed while the user works in the page, or an overlay's close-event
   * handler that put focus somewhere on purpose, leaves focus where it is.
   *
   * The target is the remembered element when it is still connected and takes focus, else the
   * real focusable of `trigger` (`findFocusableTarget`).
   */
  release(container: Element | null, trigger: HTMLElement | null | undefined): () => void;
}

/** Focus is inside `container`, or nowhere useful (`<body>`, nothing). */
function focusOwnedBy(container: Element | null): boolean {
  const active = getActiveElement();
  if (!active || active === document.body) return true;
  return !!container && containsDeep(container, active);
}

/**
 * The focus-return half of an overlay — the APG's "when a dialog closes, focus returns to the
 * element that invoked it" — for an overlay opened from its trigger slot, `show()`, the `open`
 * prop or a global shortcut alike. Used by `dialog` (so `sheet`, `alert-dialog` and
 * `command-palette`) and `floating-panel`.
 */
export function createFocusReturn(): FocusReturn {
  let saved: HTMLElement | null = null;
  return {
    capture(container) {
      if (typeof document === 'undefined') return;
      const active = getActiveElement();
      saved =
        active && active !== document.body && !(container && containsDeep(container, active))
          ? active
          : null;
    },
    release(container, trigger) {
      const remembered = saved;
      saved = null;
      return () => {
        if (typeof document === 'undefined' || !focusOwnedBy(container)) return;
        for (const el of [remembered, trigger ? findFocusableTarget(trigger) : null]) {
          if (!el || !el.isConnected) continue;
          el.focus();
          if (getActiveElement() === el) return;
        }
      };
    },
  };
}

/**
 * The element an overlay's initial focus goes to: `chosen` when it lies inside `panel`, else the
 * panel's first `[autofocus]` element that can take focus (the native `<dialog>` convention),
 * else its first Tab stop, else the panel itself.
 */
export function initialFocusTarget(panel: HTMLElement, chosen?: HTMLElement | null): HTMLElement {
  if (chosen && containsDeep(panel, chosen)) return chosen;
  const auto = Array.from(panel.querySelectorAll<HTMLElement>('[autofocus]')).find(
    (el) => isRendered(el) && !(el as HTMLButtonElement).disabled,
  );
  return auto ?? getTabbableElements(panel)[0] ?? panel;
}

/**
 * Focuses `target()` now, and again until it has focus: once a frame for up to `frames` frames
 * (about a second), and, with `{ root }`, after every DOM change under `root` too (see
 * `whenReady`). An overlay's element may be hidden until the render that opens it, and a
 * composed child is `visibility: hidden` until it has hydrated. With `root` the focus lands
 * before the frame that first shows the element paints. `target` returns `null` for "not yet"
 * and `false` for "stop" (focus is already where it should be). Returns the function that stops
 * trying. The second argument may be the frame count alone.
 *
 * WebKit can refuse `focus()` on an element whose hydrating ancestor has just become visible,
 * as if it were still hidden, until the next frame has recomputed its style. A refused attempt
 * reads the computed `visibility` (which recomputes it) and, when it is visible, tries again,
 * so in WebKit too the focus lands before that frame paints.
 */
export function focusWhenReady(
  target: () => HTMLElement | null | undefined | false,
  options: number | WhenReadyOptions = 60,
): () => void {
  return whenReady(
    () => {
      const el = target();
      if (el === false) return true;
      if (!el) return false;
      el.focus();
      if (getActiveElement() !== el && globalThis.getComputedStyle?.(el).visibility === 'visible')
        el.focus();
      return getActiveElement() === el;
    },
    typeof options === 'number' ? { frames: options } : options,
  );
}
