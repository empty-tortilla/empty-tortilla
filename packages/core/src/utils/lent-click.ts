/**
 * Clicks heard on elements that carry no click listener.
 *
 * Why. A browser tells assistive technology that an element takes a click as soon as a
 * `click`, `mousedown` or `mouseup` listener sits on it, whatever the listener does, and a
 * screen reader says so: "clickable" before every cell of a table whose cells only tell the
 * page that they were clicked (NVDA, in Chrome and in Firefox), "double-tap to activate" on
 * each of them (TalkBack). A cell that reports a click is not a control.
 *
 * How. One listener on the root the host lives in (the document, or a shadow root: no
 * element, so nothing is reported for it), in the capture phase: it meets a click on its way
 * down. Every element on the click's path that was given something to run (`ref`) is lent a
 * listener for that one click, taken back when the click is over. The handler therefore runs
 * exactly where a listener of the element's own would: after the handlers below it, not at
 * all when one of them stops the click, and whatever an ancestor of the host does with it
 * afterwards.
 *
 * ```tsx
 * private clicks = createLentClicks(() => this.host);
 * private clickWiring = whileConnected(() => this.clicks.listen());
 * // componentDidLoad: start(); connectedCallback: resume(); disconnectedCallback: stop()
 * <td ref={this.clicks.ref(() => this.cellClicked(row))}>…</td>
 * ```
 */
export interface LentClicks {
  /**
   * An element's `ref` in a render: what a click that reaches it runs, or nothing (pass
   * `undefined` rather than leave the `ref` out, so that an element that stops taking clicks
   * forgets its handler).
   */
  ref(run: ((e: MouseEvent) => void) | null | undefined): (el?: Element | null) => void;
  /** Starts listening; returns the stop. For `whileConnected`. */
  listen(): () => void;
}

const CAPTURING_PHASE = 1;

/** `host`: the element whose descendants are lent clicks. */
export function createLentClicks(host: () => HTMLElement | null | undefined): LentClicks {
  const runs = new WeakMap<Element, (e: MouseEvent) => void>();
  /** The take-backs of the clicks on their way right now. */
  const lent = new Set<() => void>();

  const hear = (e: Event) => {
    const box = host();
    const target = e.target as Element | null;
    if (!box || !target || typeof target.closest !== 'function' || !box.contains(target)) return;
    const found: Array<[Element, (e: MouseEvent) => void]> = [];
    for (let el: Element | null = target; el && el !== box; el = el.parentElement) {
      const run = runs.get(el);
      if (run) found.push([el, run]);
    }
    if (!found.length) return;

    if (e.eventPhase !== CAPTURING_PHASE) {
      // A DOM with no capture phase (a test DOM that only bubbles) brings the click here last:
      // it has passed those elements already, and nothing on the way stopped it.
      for (const [, run] of found) {
        if (e.cancelBubble) break;
        run(e as MouseEvent);
      }
      return;
    }

    const undo: Array<() => void> = [];
    for (const [el, run] of found) {
      const once = (ev: Event) => {
        // This click only: one that a handler sets off while this one is on its way is lent
        // its own listeners.
        if (ev !== e) return;
        el.removeEventListener('click', once);
        run(ev as MouseEvent);
      };
      el.addEventListener('click', once);
      undo.push(() => el.removeEventListener('click', once));
    }
    let timer: ReturnType<typeof setTimeout> | undefined = undefined;
    const back = () => {
      clearTimeout(timer);
      lent.delete(back);
      for (const u of undo) u();
    };
    lent.add(back);
    // A click is dispatched within one task: by the next one it is over, heard or stopped on
    // its way, and no element keeps a listener a reader could be told about.
    timer = setTimeout(back);
  };

  return {
    ref(run) {
      return (el) => {
        if (!el) return;
        if (run) runs.set(el, run);
        else runs.delete(el);
      };
    },
    listen() {
      const box = host();
      const root: Node | null | undefined = box && (box.getRootNode?.() ?? box.ownerDocument);
      if (!root) return () => {};
      root.addEventListener('click', hear, true);
      return () => {
        root.removeEventListener('click', hear, true);
        for (const back of Array.from(lent)) back();
      };
    },
  };
}
