/**
 * Keeps a scroll container reachable by keyboard while it actually scrolls.
 *
 * A box that overflows (a wide table, a capped height) must be focusable so keyboard users can
 * scroll it (WCAG 2.1.1; axe `scrollable-region-focusable`). While it overflows it gets
 * `tabindex="0"`, `role="region"` and the label; when it stops overflowing those attributes go
 * again. A box that already carries a `tabindex` (set by the consumer) is left alone, and only
 * attributes written here are ever removed.
 *
 * Composed by `data-table-primitive` (its wrapper, which `data-table` renders through — wide or
 * virtualised alike) and `code-block` (its `<pre>`). A component that guesses instead — a
 * `tabindex` granted because the box *could* scroll — makes every short block a Tab stop and a
 * landmark; measure with this.
 *
 * A box that already has a role of its own (a `<ul>` whose height the consumer caps) passes
 * `{ role: false }`: it becomes a named tab stop but keeps its role, since `role="region"` on
 * a list would strip its items of their list context.
 *
 * A box whose Tab stop is an element inside it passes `{ onOverflow }` instead: nothing is
 * written to the box, and the callback hears whether it overflows (on the first sync and on
 * every change), so the component makes its own named element the stop while there is
 * something to scroll. `chat-scroller` does this for its `role="log"`: a focused element
 * scrolls its nearest scrolling ancestor with the arrow keys, so the log is all the keyboard
 * needs, and a second region around it would be read as one more, unnamed or same-named,
 * container.
 */
export class ScrollRegion {
  private el?: HTMLElement;
  private observer?: ResizeObserver;
  private mutations?: MutationObserver;
  private owns = false;
  /** `onOverflow` mode: what was last reported, so only a change is. */
  private reported?: boolean;

  /**
   * `label` is read on every sync, so a changed label prop is picked up on the next render (and
   * an empty one removes the name).
   */
  constructor(
    private readonly label: () => string | undefined,
    private readonly options: {
      role?: boolean;
      /** Report-only: the box gets no attribute; this hears whether it overflows. */
      onOverflow?: (overflows: boolean) => void;
    } = {},
  ) {}

  /** Call after every render with the current scroll box (or `null` when there is none). */
  sync(el: HTMLElement | null | undefined) {
    if (!el || typeof getComputedStyle === 'undefined') return;
    if (el !== this.el) {
      this.observer?.disconnect();
      this.mutations?.disconnect();
      this.el = el;
      this.owns = false;
      this.reported = undefined;
      if (typeof ResizeObserver !== 'undefined') {
        this.observer = new ResizeObserver(() => this.sync(this.el));
        this.observer.observe(el);
        // The content growing is what makes the box overflow, so it is watched too.
        for (const child of Array.from(el.children)) this.observer.observe(child);
      }
      // A fixed-size box fills up by children being added (a log, a chat), which resizes
      // neither the box nor any child it had: each new child is watched, and the box re-checked.
      if (typeof MutationObserver !== 'undefined') {
        this.mutations = new MutationObserver((records) => {
          for (const record of records)
            for (const node of Array.from(record.addedNodes))
              if (node.nodeType === 1) this.observer?.observe(node as Element);
          this.sync(this.el);
        });
        this.mutations.observe(el, { childList: true });
      }
    }
    // scrollWidth counts overflowing content even on an `overflow: visible` box, so only a
    // box that actually scrolls on an axis counts.
    const style = getComputedStyle(el);
    const scrollable = (v: string) => v === 'auto' || v === 'scroll';
    const scrolls =
      (scrollable(style.overflowX) && el.scrollWidth > el.clientWidth + 1) ||
      (scrollable(style.overflowY) && el.scrollHeight > el.clientHeight + 1);
    const report = this.options.onOverflow;
    if (report) {
      if (scrolls !== this.reported) {
        this.reported = scrolls;
        report(scrolls);
      }
      return;
    }
    if (scrolls && !this.owns && !el.hasAttribute('tabindex')) {
      this.owns = true;
      el.tabIndex = 0;
      if (this.options.role !== false) el.setAttribute('role', 'region');
    } else if (!scrolls && this.owns) {
      this.owns = false;
      el.removeAttribute('tabindex');
      if (this.options.role !== false) el.removeAttribute('role');
      el.removeAttribute('aria-label');
    } else if (this.owns) {
      // Still overflowing: the name follows a changed label (a language switch, a renamed table).
      const label = this.label();
      if (!label) el.removeAttribute('aria-label');
      else if (el.getAttribute('aria-label') !== label) el.setAttribute('aria-label', label);
    }
    if (this.owns) {
      const label = this.label();
      if (!label) el.removeAttribute('aria-label');
      else if (el.getAttribute('aria-label') !== label) el.setAttribute('aria-label', label);
    }
  }

  /**
   * Stops measuring, and takes back the attributes written here, so a later `sync` (after a
   * DOM move) starts from the box as the consumer left it rather than reading its own
   * `tabindex` as theirs.
   */
  disconnect() {
    if (this.owns && this.el) {
      this.el.removeAttribute('tabindex');
      if (this.options.role !== false) this.el.removeAttribute('role');
      this.el.removeAttribute('aria-label');
    }
    this.observer?.disconnect();
    this.observer = undefined;
    this.mutations?.disconnect();
    this.mutations = undefined;
    this.el = undefined;
    this.owns = false;
    this.reported = undefined;
  }
}
