import { Component, Element, Event, EventEmitter, Prop, Watch, h } from '@stencil/core';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';

/**
 * `empty-tortilla-masonry` — a grid of unequal-height items packed without gaps.
 *
 * ## Model
 * CSS alone cannot balance heights: `columns` orders items down each column (reading order
 * runs top to bottom, then over), and `grid` leaves a row as tall as its tallest item. This
 * component keeps the items in one CSS grid — `repeat(auto-fill, minmax(minColumnWidth, 1fr))`,
 * or `columns` fixed tracks — with a fine `grid-auto-rows` unit, measures every item
 * (`ResizeObserver`) and sets its `grid-row-end: span N` so it occupies its height plus `gap`
 * in row units. The rows have no gap of their own: the space under each item is part of its
 * span, so every item has `gap` below it, rounded up to a whole row unit (at most
 * `rowUnit - 1` px more; a `rowUnit` of 1 makes it exact). The first layout happens before
 * the grid first paints. DOM order — and so keyboard and reading order — never changes, only
 * the visual packing does.
 *
 * ## Order
 * `placement` chooses each item's column:
 * - `shortest` (the default) leaves it to the grid: each item goes into the column that frees
 *   up first (the shortest, the leftmost on a tie). No item starts higher than the one before
 *   it, so the items read in order by their top edges, but the columns interleave: card 4 can
 *   sit on the right, under a short card 3, and card 5 on the left, a little lower. The
 *   ragged end can be anywhere, a hole at the bottom left included.
 * - `round-robin` deals the items to the columns in turn, left to right (item n in column
 *   n mod columns), each stacked straight under the one before it: 1, 2, 3 across, then 4
 *   under 1, 5 under 2. Every row starts on the left, and the ragged end is always on the
 *   right. Use it when the order must read left to right, row by row.
 *
 * `dense` only matters for an item that spans several columns (your own `grid-column: span 2`,
 * which the component keeps). `true` (the default) lets later items fill the hole such an
 * item leaves above or beside it, so they show before it; `false` (strict order) leaves the
 * hole, so no item is ever placed before an earlier one. One-column items leave no hole, so
 * with them `dense` changes nothing.
 *
 * The items are the default slot's element children, untouched apart from the inline
 * `grid-row-end` and a `data-masonry-span` attribute (and, dealt round-robin, the inline
 * `grid-column-start` and a `data-masonry-column` attribute).
 *
 * ## Slots
 * - (default) — the items
 *
 * ## Styling
 * - **Tailwind**: use `outerClass` (the grid's own `display`, columns, gap and auto-rows are set
 *   inline by the component; everything else is yours)
 * - **CSS**: target `[data-empty-tortilla-component-name="masonry"]`, `[data-masonry-span]`,
 *   and with `placement="round-robin"` `[data-masonry-column]` (1-based)
 *
 * The outer element (outer `<div>`, the grid) carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="masonry"]` or the `empty-tortilla-masonry` tag.
 */
@Component({
  tag: 'empty-tortilla-masonry',
  shadow: false,
})
export class EmptyTortillaMasonry {
  @Element() host!: HTMLElement;

  private gridEl?: HTMLElement;
  private resizeObserver?: ResizeObserver;
  /** Items already handed to the ResizeObserver: slotted children arrive after load. */
  private observed = new WeakSet<Element>();

  /** The width and children observers; re-attached after a DOM move. */
  private wiring = whileConnected(() => {
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.scheduleLayout());
      this.resizeObserver.observe(this.gridEl ?? this.host);
    }
    // Consumers append to the host; the slot polyfill moves the node into the grid. Watch both.
    const stopHost = observeChildren(this.host, () => this.scheduleLayout());
    const stopGrid = this.gridEl
      ? observeChildren(this.gridEl, () => this.scheduleLayout())
      : undefined;
    return () => {
      this.resizeObserver?.disconnect();
      this.resizeObserver = undefined;
      // A fresh observer starts empty: every item is handed to it again.
      this.observed = new WeakSet<Element>();
      stopHost();
      stopGrid?.();
    };
  });
  private frame?: number;

  // --- Props ---

  /** A fixed number of columns; omit to fit as many `minColumnWidth` columns as the width allows. */
  @Prop() columns?: number;

  /** Minimum column width in px when `columns` is not set (one column never exceeds the container). */
  @Prop() minColumnWidth: number = 240;

  /**
   * Space between items, in px: between the columns, and under each item (part of its row
   * span, rounded up to a whole `rowUnit`).
   */
  @Prop() gap: number = 16;

  /**
   * Height of one grid row unit in px. An item spans whole units, so the space under it is
   * `gap` plus up to `rowUnit - 1` px; smaller is more exact, but makes more rows.
   */
  @Prop() rowUnit: number = 8;

  /**
   * Let later items fill the hole an item spanning several columns leaves, so they can show
   * before it. `false` keeps strict order: the hole stays and no item is placed before an
   * earlier one. One-column items leave no hole, so with them this changes nothing.
   */
  @Prop() dense: boolean = true;

  /**
   * How an item's column is chosen: `shortest` puts it in the column that frees up first, so the
   * heights balance but the columns interleave; `round-robin` deals the items to the columns in
   * turn, left to right, so they read row by row, each column packed top down (`dense` has no
   * effect then: nothing is left to back-fill).
   */
  @Prop() placement: 'shortest' | 'round-robin' = 'shortest';

  // --- Class props ---

  /** CSS class(es) on the grid `<div>`. */
  @Prop() outerClass?: string;

  // --- Events ---

  /**
   * Fires when the number of columns in use changes, the first layout included (it reports the
   * layout, not a user action). Payload: the item count and the column count.
   */
  @Event() emptyTortillaMasonryChange!: EventEmitter<{ items: number; columns: number }>;

  /**
   * The column count of the last layout, written onto the grid as `data-columns` by `layout()`
   * itself: as state, the attribute came with a re-render a frame after the layout.
   */
  private columnCount = 0;

  componentWillLoad() {
    // Custom elements are inline by default; the grid must take the container's width.
    if (!this.host.style.display) this.host.style.display = 'block';
    this.columnCount = 0;
  }

  componentDidLoad() {
    this.wiring.start();
    // Now, not in the next frame: the items are in the grid and measurable, so the grid first
    // paints laid out. Scheduled for a frame callback, a masonry built inside an animation
    // frame (a framework's render) painted one frame of unspanned, overlapping items.
    this.layout();
  }

  connectedCallback() {
    // After a DOM move: observe again and lay out in the new parent.
    if (this.wiring.resume()) this.scheduleLayout();
  }

  disconnectedCallback() {
    this.wiring.stop();
    if (this.frame !== undefined && typeof cancelAnimationFrame === 'function')
      cancelAnimationFrame(this.frame);
    // Cleared, or the next scheduleMeasure()/scheduleLayout() after a reconnect would wait on a
    // frame that never comes.
    this.frame = undefined;
  }

  @Watch('columns')
  @Watch('minColumnWidth')
  @Watch('gap')
  @Watch('rowUnit')
  @Watch('dense')
  @Watch('placement')
  onConfigChange() {
    this.scheduleLayout();
  }

  /**
   * A child appended to the host after the first render is not moved into the slot by the
   * light-DOM slot polyfill (relocation happens at render). Adopt it into
   * the grid so it is laid out with the rest, in DOM order.
   */
  private adoptStrays() {
    adoptStrays(this.host, this.gridEl);
  }

  private items(): HTMLElement[] {
    const grid = this.gridEl;
    if (!grid) return [];
    this.adoptStrays();
    return Array.from(grid.children).filter((c): c is HTMLElement => c instanceof HTMLElement);
  }

  private scheduleLayout() {
    if (typeof requestAnimationFrame !== 'function') {
      this.layout();
      return;
    }
    if (this.frame !== undefined) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = undefined;
      this.layout();
    });
  }

  /** Give every item the row span its height needs; runs once per frame at most. */
  public layout() {
    const grid = this.gridEl;
    if (!grid) return;
    const unit = Math.max(1, this.rowUnit ?? 8);
    const gap = Math.max(0, this.gap ?? 16);
    const items = this.items();
    // Three passes, so the browser lays the grid out once rather than once per item: reset
    // every span (a shrinking item must be measured without its old span), read every height,
    // then write every span.
    for (const el of items) {
      if (this.resizeObserver && !this.observed.has(el)) {
        this.resizeObserver.observe(el);
        this.observed.add(el);
      }
      el.style.gridRowEnd = '';
    }
    const heights = items.map((el) => el.getBoundingClientRect().height);
    items.forEach((el, i) => {
      // The rows have no gap: the space under the item is part of its span.
      const span = Math.max(1, Math.ceil((heights[i] + gap) / unit));
      el.style.gridRowEnd = 'span ' + span;
      el.setAttribute('data-masonry-span', String(span));
    });
    const width = grid.clientWidth;
    const columns =
      this.columns && this.columns > 0
        ? this.columns
        : width > 0
          ? Math.max(1, Math.floor((width + gap) / (Math.max(1, this.minColumnWidth ?? 240) + gap)))
          : 0;
    // Dealt in turn: item n in column n mod columns. Otherwise the grid places every item.
    const dealt = this.placement === 'round-robin' && columns > 0;
    items.forEach((el, i) => {
      if (dealt) {
        const column = (i % columns) + 1;
        el.style.gridColumnStart = String(column);
        el.setAttribute('data-masonry-column', String(column));
      } else if (el.hasAttribute('data-masonry-column')) {
        // Undo only what the deal wrote: an item's own `grid-column` (a wide card) stays.
        el.style.gridColumnStart = '';
        el.removeAttribute('data-masonry-column');
      }
    });
    if (columns > 0) grid.setAttribute('data-columns', String(columns));
    else grid.removeAttribute('data-columns');
    if (columns !== this.columnCount) {
      this.columnCount = columns;
      this.emptyTortillaMasonryChange.emit({ items: items.length, columns });
    }
  }

  render() {
    const unit = Math.max(1, this.rowUnit ?? 8);
    const gap = Math.max(0, this.gap ?? 16);
    const template =
      this.columns && this.columns > 0
        ? `repeat(${this.columns}, minmax(0, 1fr))`
        : // `min(…, 100%)`: one column shrinks to a container narrower than `minColumnWidth`
          // rather than overflowing it (a 320 px phone, a narrow sidebar).
          `repeat(auto-fill, minmax(min(${Math.max(1, this.minColumnWidth ?? 240)}px, 100%), 1fr))`;
    return (
      <div
        data-empty-tortilla-component-name="masonry"
        class={this.outerClass}
        style={{
          display: 'grid',
          gridTemplateColumns: template,
          gridAutoRows: `${unit}px`,
          // Round-robin items have a column each; `dense` puts every one at the top of the
          // free space in its column, so no column gets a hole.
          gridAutoFlow:
            this.placement === 'round-robin' || (this.dense ?? true) ? 'row dense' : 'row',
          // No row gap: each item's span includes the space under it. A row gap is added
          // once per row unit an item spans, so the space under an item grew with the
          // rounding (16 to 39 px with a 16 px gap and 8 px rows).
          columnGap: `${gap}px`,
          rowGap: '0px',
          alignItems: 'start',
        }}
        ref={(el) => (this.gridEl = el as HTMLElement)}
      >
        <slot />
      </div>
    );
  }
}
