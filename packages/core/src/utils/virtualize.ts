/**
 * A windowed list: which rows of `count` to render for the scroll position of `scrollEl`, and
 * the space to leave above and below them so the scrollbar keeps the whole list's length.
 * Row heights start at `estimate` and are corrected as rendered rows are
 * `measure()`d through a `ResizeObserver`, so uneven rows settle after one paint.
 *
 * Nothing here touches what the rows are: `data-table` slices its `<tr>`s with it, `listbox`
 * its `<li>`s. Where there is no layout — mock-doc, an element not yet in the document — the
 * viewport is taken to be `fallbackHeight` tall at scroll 0, so the first page still renders.
 */
export interface WindowState {
  /** First rendered row (inclusive). */
  start: number;
  /** One past the last rendered row. */
  end: number;
  /** Height of the rows above `start`, px. */
  padStart: number;
  /** Height of the rows from `end` on, px. */
  padEnd: number;
  /**
   * With `pinnedAs: 'islands'`: the pinned rows outside `[start, end)`, ascending. The caller
   * renders each on its own between spacers (`offsetOf` gives the heights to split the pads
   * at); absent in the default mode, where pinned rows widen the window instead.
   */
  islands?: number[];
}

export interface WindowOptions {
  count: number;
  /** Row height before a row is measured, px. */
  estimate: number;
  /** Rows rendered beyond each edge of the viewport. */
  overscan?: number;
  /** The scroll container; `null`/`undefined` until it exists. */
  scrollEl?: HTMLElement | null;
  /** Viewport height assumed when the container has no layout yet, px. */
  fallbackHeight?: number;
  /** Rows to keep rendered whatever the scroll position (the focused one, the active one). */
  pinned?: () => number[];
  /**
   * How a pinned row outside the view is kept. `'range'` (the default) widens the window to
   * reach it, which is fine while it is near; `'islands'` leaves the window alone and reports
   * it in `state.islands`, so a focused row thousands of rows away costs one row, not the
   * thousands between it and the view.
   */
  pinnedAs?: 'range' | 'islands';
  onChange: (state: WindowState) => void;
}

export interface VirtualWindow {
  readonly state: WindowState;
  /** New count, estimate or scroll container; recomputes and reports if the window moved. */
  update(patch: Partial<Omit<WindowOptions, 'onChange'>>): void;
  /**
   * Record a rendered row so its real height replaces the estimate. The row's previous element
   * (a re-render) stops being observed; `update()` lets go of rows no longer in the document.
   */
  measure(index: number, el: Element): void;
  /** How many row elements are observed now (for tests: it stays near the window's size). */
  readonly observedCount: number;
  /** Top of row `index`, px. */
  offsetOf(index: number): number;
  /** Scroll so row `index` is at the top (`start`), centred, or just in view (`nearest`). */
  scrollToIndex(index: number, block?: 'start' | 'center' | 'nearest'): void;
  /** Recompute now (after a scroll, a resize, a render). */
  refresh(): void;
  destroy(): void;
}

export function createWindow(options: WindowOptions): VirtualWindow {
  let count = options.count;
  let estimate = options.estimate;
  let overscan = options.overscan ?? 6;
  let scrollEl = options.scrollEl ?? null;
  let fallbackHeight = options.fallbackHeight ?? 600;
  let pinned = options.pinned;
  const islandsMode = options.pinnedAs === 'islands';
  const heights = new Map<number, number>();
  const indexOf = new WeakMap<Element, number>();
  /**
   * The element observed for each row. A row re-rendered as a new element, or removed, is
   * unobserved: the observer would otherwise hold every row ever rendered (and check each of
   * them every frame), which undoes what windowing saves.
   */
  const observed = new Map<number, Element>();
  const unobserve = (index: number) => {
    const el = observed.get(index);
    if (!el) return;
    observed.delete(index);
    if (indexOf.get(el) === index) indexOf.delete(el);
    observer?.unobserve(el);
  };
  /** Rows no longer in the document, or past the end of the list: let go. */
  const prune = () => {
    for (const [index, el] of [...observed]) {
      if (index >= count || !el.isConnected) unobserve(index);
    }
  };
  let observer: ResizeObserver | undefined;
  let frame: number | undefined;
  let state: WindowState = { start: 0, end: 0, padStart: 0, padEnd: 0 };

  const heightOf = (i: number) => heights.get(i) ?? estimate;
  const offsetOf = (index: number) => {
    let top = 0;
    const n = Math.min(index, count);
    for (let i = 0; i < n; i += 1) top += heightOf(i);
    return top;
  };
  const total = () => offsetOf(count);

  const viewport = () => {
    const height = scrollEl?.clientHeight || 0;
    if (!scrollEl || height <= 0) return { top: 0, height: fallbackHeight };
    return { top: scrollEl.scrollTop, height };
  };

  const compute = (): WindowState => {
    if (count <= 0)
      return { start: 0, end: 0, padStart: 0, padEnd: 0, ...(islandsMode ? { islands: [] } : {}) };
    const { top, height } = viewport();
    let start = 0;
    let acc = 0;
    while (start < count && acc + heightOf(start) <= top) {
      acc += heightOf(start);
      start += 1;
    }
    let end = start;
    let seen = acc;
    while (end < count && seen < top + height) {
      seen += heightOf(end);
      end += 1;
    }
    start = Math.max(0, start - overscan);
    end = Math.min(count, end + overscan);
    const islands: number[] = [];
    for (const p of pinned?.() ?? []) {
      if (p < 0 || p >= count || (p >= start && p < end)) continue;
      if (islandsMode) {
        if (!islands.includes(p)) islands.push(p);
        continue;
      }
      if (p < start) start = p;
      if (p >= end) end = p + 1;
    }
    const padStart = offsetOf(start);
    const padEnd = Math.max(0, total() - offsetOf(end));
    if (!islandsMode) return { start, end, padStart, padEnd };
    return { start, end, padStart, padEnd, islands: islands.sort((a, b) => a - b) };
  };

  const same = (a: WindowState, b: WindowState) =>
    a.start === b.start &&
    a.end === b.end &&
    a.padStart === b.padStart &&
    a.padEnd === b.padEnd &&
    (a.islands ?? []).join() === (b.islands ?? []).join();

  const refresh = () => {
    const next = compute();
    if (same(next, state)) return;
    state = next;
    options.onChange(state);
  };

  const schedule = () => {
    if (typeof requestAnimationFrame !== 'function') {
      refresh();
      return;
    }
    if (frame !== undefined) return;
    frame = requestAnimationFrame(() => {
      frame = undefined;
      refresh();
    });
  };

  const attach = (el: HTMLElement | null) => {
    scrollEl?.removeEventListener('scroll', schedule);
    scrollEl = el;
    scrollEl?.addEventListener('scroll', schedule, { passive: true });
  };
  attach(scrollEl);

  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver((entries) => {
      let changed = false;
      for (const entry of entries) {
        const i = indexOf.get(entry.target);
        if (i === undefined) continue;
        const h = Math.round(
          entry.contentRect.height || entry.target.getBoundingClientRect().height,
        );
        if (h > 0 && heights.get(i) !== h) {
          heights.set(i, h);
          changed = true;
        }
      }
      if (changed) schedule();
    });
  }

  state = compute();

  return {
    get state() {
      return state;
    },
    update(patch) {
      if (patch.count !== undefined && patch.count !== count) {
        count = patch.count;
        for (const k of [...heights.keys()]) if (k >= count) heights.delete(k);
      }
      if (patch.estimate !== undefined) estimate = patch.estimate;
      if (patch.overscan !== undefined) overscan = patch.overscan;
      if (patch.fallbackHeight !== undefined) fallbackHeight = patch.fallbackHeight;
      if (patch.pinned !== undefined) pinned = patch.pinned;
      if (patch.scrollEl !== undefined && patch.scrollEl !== scrollEl)
        attach(patch.scrollEl ?? null);
      // Called after every render: the rows that render removed are let go.
      prune();
      refresh();
    },
    measure(index, el) {
      if (!observer) return;
      if (indexOf.get(el) === index && observed.get(index) === el) return;
      // The element held another row before (a keyed list re-used it): that row lets go of it.
      const was = indexOf.get(el);
      if (was !== undefined && observed.get(was) === el) observed.delete(was);
      if (observed.get(index) !== el) unobserve(index);
      indexOf.set(el, index);
      observed.set(index, el);
      observer.observe(el);
    },
    get observedCount() {
      return observed.size;
    },
    offsetOf,
    scrollToIndex(index, block = 'start') {
      if (!scrollEl) return;
      const i = Math.max(0, Math.min(count - 1, index));
      const top = offsetOf(i);
      const h = heightOf(i);
      const { top: viewTop, height } = viewport();
      let next = top;
      if (block === 'center') next = top - (height - h) / 2;
      else if (block === 'nearest') {
        if (top >= viewTop && top + h <= viewTop + height) return;
        next = top < viewTop ? top : top + h - height;
      }
      scrollEl.scrollTop = Math.max(0, next);
      refresh();
    },
    refresh,
    destroy() {
      if (frame !== undefined && typeof cancelAnimationFrame === 'function')
        cancelAnimationFrame(frame);
      scrollEl?.removeEventListener('scroll', schedule);
      observer?.disconnect();
      observed.clear();
    },
  };
}
