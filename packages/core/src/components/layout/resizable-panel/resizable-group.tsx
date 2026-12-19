import {
  Component,
  Element,
  Event,
  EventEmitter,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import { startPointerDrag } from '../../../utils/drag';
import { uniqueId } from '../../../utils/id';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { inlineSign, logicalArrowKey } from '../../../utils/direction';
import { hasModifier } from '../../../utils/keys';

type PanelEl = HTMLElement & {
  defaultSize?: number;
  minSize?: number;
  maxSize?: number;
  collapsible?: boolean;
  collapsedSize?: number;
};
type HandleEl = HTMLElement & {
  value?: number;
  valueMin?: number;
  valueMax?: number;
  controls?: string;
  disabled?: boolean;
  orientation?: string;
  dragging?: boolean;
};

const PANEL_TAG = 'empty-tortilla-resizable-panel';
const HANDLE_TAG = 'empty-tortilla-resizable-handle';

/**
 * `empty-tortilla-resizable-group` — container for resizable panels.
 *
 * Use with `empty-tortilla-resizable-panel` and `empty-tortilla-resizable-handle`:
 * ```html
 * <empty-tortilla-resizable-group>
 *   <empty-tortilla-resizable-panel default-size="30">Sidebar</empty-tortilla-resizable-panel>
 *   <empty-tortilla-resizable-handle></empty-tortilla-resizable-handle>
 *   <empty-tortilla-resizable-panel>Main</empty-tortilla-resizable-panel>
 * </empty-tortilla-resizable-group>
 * ```
 *
 * ## Collapsible panels
 * A panel with `collapsible` folds down to its `collapsedSize` (0 by default) instead of
 * stopping at `minSize`: a drag that pushes it past halfway between the two snaps it shut, and
 * a drag back past that point opens it at `minSize`. On a handle, Enter collapses the panel
 * before it (or, if only the one after is collapsible, that one) and restores it on the next
 * press, the APG window-splitter way; Home/End still run to the limits. `collapse(i)`,
 * `expand(i)` and `reset()` do the same from code, as do the panel's own `collapse()` and
 * `expand()`. A collapsible panel carries `data-state="collapsed"` or `"expanded"`.
 * Double-clicking a handle resets every panel to its initial size (`resetOnDoubleClick`).
 *
 * ## Without dragging
 * Arrow keys move a focused handle, and `resizeBy(handleIndex, deltaPct)` moves one from code —
 * so a pointer user who cannot drag (WCAG 2.5.7) gets step buttons the consumer renders:
 * ```js
 * plus.onclick = () => group.resizeBy(0, 10); // grow the first panel by 10 %
 * ```
 *
 * Panels and handles added or removed later are picked up (an appended pair lands after the
 * existing panels), and an `orientation` change re-lays everything out for the new axis. Moved
 * in the DOM with the same panels, the group keeps the user's sizes and collapsed panels.
 *
 * ## Hidden panels
 * A panel at 0 % (collapsed with the default `collapsedSize`, or dragged down to a `minSize` of
 * 0) is `inert`: its links and fields leave the Tab order and the accessibility tree, as they
 * are out of sight. When focus is inside a panel as it closes, it moves to the panel's handle
 * first. A panel collapsed to a visible size (a rail) stays usable.
 *
 * The outer element (outer `<div>` flex container) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="resizable-group"]` or the `empty-tortilla-resizable-group` tag.
 */
@Component({
  tag: 'empty-tortilla-resizable-group',
  shadow: false,
})
export class EmptyTortillaResizableGroup {
  @Element() host!: HTMLElement;

  /** The axis the panels are laid out along: side by side, or stacked. */
  @Prop() orientation: 'horizontal' | 'vertical' = 'horizontal';

  /** CSS class(es) on `[data-empty-tortilla-component-name="resizable-group"]`. */
  @Prop() outerClass?: string;

  /** Double-clicking a handle resets every panel to its initial size. */
  @Prop() resetOnDoubleClick: boolean = true;

  /**
   * Fires with the new array of panel sizes (percentages) when a drag ends, a key moves a
   * handle, or a panel collapses, expands or resets.
   */
  @Event({ bubbles: true, composed: true })
  emptyTortillaResizableGroupChange!: EventEmitter<number[]>;

  /** Fires when a collapsible panel collapses or expands, with its index. */
  @Event({ bubbles: true, composed: true })
  emptyTortillaResizableGroupCollapseChange!: EventEmitter<{ index: number; collapsed: boolean }>;

  @State() private sizes: number[] = [];

  /** Collapsed panel indexes. */
  private collapsed = new Set<number>();
  /** Each collapsed panel's size before it collapsed, to restore on expand. */
  private restoreSizes = new Map<number, number>();

  private panels: PanelEl[] = [];
  private handles: HandleEl[] = [];
  /** The rendered flex box the panels and handles are slotted into. */
  private boxEl?: HTMLElement;

  private dragging: {
    handleIndex: number;
    startPos: number;
    startSizes: number[];
    pointerId: number;
    /** `inlineSign` of a horizontal group (-1 under RTL); 1 for a vertical one. */
    sign: number;
  } | null = null;

  // --- Lifecycle ---

  componentWillLoad() {
    // Custom elements default to display:inline, which ignores width/height CSS.
    // Block layout is required for proper sizing.
    if (!this.host.style.display) {
      this.host.style.display = 'block';
    }
  }

  componentDidLoad() {
    this.initChildren();
    this.wiring.start();
  }

  connectedCallback() {
    // After a DOM move (a keyed re-order, a portal): listeners and observer come back, and the
    // user's sizes stay when the panels are the same.
    if (this.wiring.resume()) this.refreshChildren();
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  /** The host's pointer/keyboard listeners and the child observer; re-attached after a DOM move. */
  private wiring = whileConnected(() => {
    const host = this.host;
    // Attach to host so events from light-DOM slot children (siblings of the rendered <div>)
    // still bubble up to us.
    host.addEventListener('pointerdown', this.handlePointerDown as EventListener, {
      passive: false,
    });
    host.addEventListener('keydown', this.handleKeyDown as EventListener);
    host.addEventListener('dblclick', this.handleDoubleClick as EventListener);
    // Two levels: the slotted panels live in the rendered flex box, so removals and additions
    // there are its children; a child appended to the host after load is a stray to adopt.
    const onChange = () => {
      if (this.adopt()) return; // the move fires the observers again
      this.refreshChildren();
    };
    const stopHost = observeChildren(host, onChange);
    const stopBox = this.boxEl ? observeChildren(this.boxEl, onChange) : () => {};
    const stopObserving = () => {
      stopHost();
      stopBox();
    };
    return () => {
      host.removeEventListener('pointerdown', this.handlePointerDown as EventListener);
      host.removeEventListener('keydown', this.handleKeyDown as EventListener);
      host.removeEventListener('dblclick', this.handleDoubleClick as EventListener);
      stopObserving();
    };
  });

  @Watch('orientation')
  onOrientationChange() {
    // The old axis's size and cross-size would otherwise stay on the panels.
    this.panels.forEach((p) => {
      p.style.width = '';
      p.style.height = '';
    });
    this.applyLayout();
  }

  // --- Child coordination ---

  /** Move panels and handles appended to the host after load into the flex box, in order. */
  private adopt(): boolean {
    return adoptStrays(this.host, this.boxEl, {
      accept: (c) => c.localName === PANEL_TAG || c.localName === HANDLE_TAG,
    });
  }

  private getPanels(): PanelEl[] {
    return Array.from(this.host.querySelectorAll<PanelEl>('empty-tortilla-resizable-panel')).filter(
      (p) => p.closest('empty-tortilla-resizable-group') === this.host,
    );
  }

  private getHandles(): HandleEl[] {
    return Array.from(
      this.host.querySelectorAll<HandleEl>('empty-tortilla-resizable-handle'),
    ).filter((h) => h.closest('empty-tortilla-resizable-group') === this.host);
  }

  private initChildren() {
    this.panels = this.getPanels();
    this.handles = this.getHandles();
    this.sizes = this.computeInitialSizes();
    this.collapsed.clear();
    this.restoreSizes.clear();
    this.applyLayout();
  }

  /**
   * Re-reads the children after a move or a child change. The same panels in the same order
   * keep their sizes and collapsed state (only the handles are re-read); any other change lays
   * the group out afresh from the panels' default sizes.
   */
  private refreshChildren() {
    const panels = this.getPanels();
    const same =
      panels.length === this.panels.length &&
      panels.length === this.sizes.length &&
      panels.every((p, i) => p === this.panels[i]);
    if (!same) {
      this.initChildren();
      return;
    }
    this.handles = this.getHandles();
    this.applyLayout();
  }

  private computeInitialSizes(): number[] {
    const n = this.panels.length;
    if (n === 0) return [];

    // The JS property first (a framework binds `.defaultSize`, which is not reflected), then
    // the attribute, which is there before a child's own JS has wired its props up.
    const raw = this.panels.map((p) => {
      if (p.defaultSize != null) return Number(p.defaultSize);
      const attr = p.getAttribute('default-size');
      return attr != null ? Number(attr) : null;
    });
    const unset = raw.filter((v) => v === null).length;
    const sumSet = raw.reduce<number>((s, v) => s + (v ?? 0), 0);
    const perUnset = unset > 0 ? Math.max(0, (100 - sumSet) / unset) : 0;
    const sizes = raw.map((v) => v ?? perUnset);
    // Sizes that do not fill the group (a panel was removed, defaults that do not add up)
    // would leave a gap or overflow: scale them to 100 %.
    const total = sizes.reduce((a, b) => a + b, 0);
    if (total > 0 && Math.abs(total - 100) > 1e-6) return sizes.map((v) => (v * 100) / total);
    return sizes;
  }

  private getPanelConstraint(
    panel: PanelEl,
    attr: 'min-size' | 'max-size',
    fallback: number,
  ): number {
    // Prefer JS prop (set after component init), fall back to attribute.
    const prop = attr === 'min-size' ? panel.minSize : panel.maxSize;
    if (prop != null) return Number(prop);
    const a = panel.getAttribute(attr);
    return a != null ? Number(a) : fallback;
  }

  private isCollapsible(panel: PanelEl): boolean {
    if (panel.collapsible != null) return !!panel.collapsible;
    const a = panel.getAttribute('collapsible');
    return a != null && a !== 'false';
  }

  private collapsedSizeOf(panel: PanelEl): number {
    if (panel.collapsedSize != null) return Number(panel.collapsedSize);
    const a = panel.getAttribute('collapsed-size');
    return a != null ? Number(a) : 0;
  }

  /**
   * A panel's next size when something asks for `size`: clamped to its limits, except that a
   * collapsible panel asked for less than halfway down to its collapsed size snaps shut.
   */
  private constrain(panel: PanelEl, size: number, from?: number): number {
    const min = this.getPanelConstraint(panel, 'min-size', 0);
    const max = this.getPanelConstraint(panel, 'max-size', 100);
    if (size > max) return max;
    if (size >= min) return size;
    if (this.isCollapsible(panel)) {
      // A key press that grows a collapsed panel opens it: 1 % steps would never climb past
      // halfway, and each would snap shut again.
      if (from !== undefined && size > from) return min;
      const collapsedSize = Math.min(this.collapsedSizeOf(panel), min);
      return size <= (min + collapsedSize) / 2 ? collapsedSize : min;
    }
    return min;
  }

  /**
   * Moves the boundary between panels `left` and `left + 1` by `delta` from `base`, so that
   * both stay inside their limits (or collapse) and their sum is unchanged. `stepped` (a key
   * press) lets a growing collapsed panel open straight to its `minSize`.
   */
  private resizePair(left: number, base: number[], delta: number, stepped = false): number[] {
    const right = left + 1;
    const total = base[left] + base[right];
    let newLeft = this.constrain(
      this.panels[left],
      base[left] + delta,
      stepped ? base[left] : undefined,
    );
    let newRight = this.constrain(
      this.panels[right],
      total - newLeft,
      stepped ? base[right] : undefined,
    );
    newLeft = total - newRight;
    // The right panel's limit moved the boundary; the left must still be valid at that spot.
    const fixedLeft = this.constrain(this.panels[left], newLeft);
    if (fixedLeft !== newLeft) {
      newLeft = fixedLeft;
      newRight = total - newLeft;
    }
    const next = [...base];
    next[left] = newLeft;
    next[right] = newRight;
    return next;
  }

  /** Re-reads which collapsible panels sit at their collapsed size and reports changes. */
  private syncCollapsed(next: number[]) {
    this.panels.forEach((panel, i) => {
      if (!this.isCollapsible(panel)) return;
      const min = this.getPanelConstraint(panel, 'min-size', 0);
      const collapsedSize = Math.min(this.collapsedSizeOf(panel), min);
      const was = this.collapsed.has(i);
      // At its collapsed size a panel is collapsed when it could not rest there otherwise
      // (below `minSize`), or when it already was — with `minSize` 0 only `collapse()` folds it.
      const isCollapsed = next[i] <= collapsedSize + 1e-6 && (collapsedSize < min || was);
      if (isCollapsed === was) return;
      if (isCollapsed) {
        this.collapsed.add(i);
        if (!this.restoreSizes.has(i))
          this.restoreSizes.set(i, Math.max(min, this.sizes[i] ?? min));
      } else {
        this.collapsed.delete(i);
        this.restoreSizes.delete(i);
      }
      this.emptyTortillaResizableGroupCollapseChange.emit({ index: i, collapsed: isCollapsed });
    });
  }

  private commit(next: number[], emit = true) {
    this.syncCollapsed(next);
    this.sizes = next;
    this.applyLayout();
    if (emit) this.emptyTortillaResizableGroupChange.emit([...this.sizes]);
  }

  /** Panel indexes outward from `i`: the next one first, then the previous, and so on. */
  private neighbours(i: number): number[] {
    const out: number[] = [];
    for (let d = 1; d < this.panels.length; d++) {
      if (i + d < this.panels.length) out.push(i + d);
      if (i - d >= 0) out.push(i - d);
    }
    return out;
  }

  // --- Public API ---

  /** Collapses the collapsible panel at `index` to its `collapsedSize`. */
  @Method()
  async collapse(index: number) {
    const panel = this.panels[index];
    if (!panel || !this.isCollapsible(panel) || this.collapsed.has(index)) return;
    const next = [...this.sizes];
    const target = this.collapsedSizeOf(panel);
    let freed = next[index] - target;
    const before = next[index];
    next[index] = target;
    // The freed space goes to the neighbours, nearest first, up to their maximum.
    for (const j of this.neighbours(index)) {
      if (freed <= 0) break;
      const max = this.getPanelConstraint(this.panels[j], 'max-size', 100);
      const add = Math.min(freed, Math.max(0, max - next[j]));
      next[j] += add;
      freed -= add;
    }
    if (freed > 0) next[index] += freed;
    this.restoreSizes.set(index, before);
    this.collapsed.add(index);
    this.emptyTortillaResizableGroupCollapseChange.emit({ index, collapsed: true });
    this.commit(next);
  }

  /** Expands the collapsed panel at `index` back to the size it had before collapsing. */
  @Method()
  async expand(index: number) {
    const panel = this.panels[index];
    if (!panel || !this.collapsed.has(index)) return;
    const min = this.getPanelConstraint(panel, 'min-size', 0);
    const target = Math.max(min, this.restoreSizes.get(index) ?? min);
    const next = [...this.sizes];
    let need = target - next[index];
    // Taken from the neighbours, nearest first, down to their minimum.
    for (const j of this.neighbours(index)) {
      if (need <= 0) break;
      const jMin = this.getPanelConstraint(this.panels[j], 'min-size', 0);
      const take = Math.min(need, Math.max(0, next[j] - jMin));
      next[j] -= take;
      need -= take;
    }
    next[index] = target - Math.max(0, need);
    this.collapsed.delete(index);
    this.restoreSizes.delete(index);
    this.emptyTortillaResizableGroupCollapseChange.emit({ index, collapsed: false });
    this.commit(next);
  }

  /**
   * Moves handle `handleIndex` by `deltaPct` percent (positive grows the panel before it), as
   * a key press does: within both panels' limits, opening a collapsed panel it grows, and
   * firing `emptyTortillaResizableGroupChange`. The non-drag way to resize from a pointer (WCAG 2.5.7) — wire
   * it to step buttons. Ignored for a handle that does not exist or is disabled.
   */
  @Method()
  async resizeBy(handleIndex: number, deltaPct: number) {
    const handle = this.handles[handleIndex];
    if (!handle || handle.disabled || handleIndex + 1 >= this.panels.length) return;
    if (!Number.isFinite(deltaPct) || deltaPct === 0) return;
    this.commit(this.resizePair(handleIndex, this.sizes, deltaPct, true));
  }

  /** Puts every panel back to its initial size (expanding any collapsed one). */
  @Method()
  async reset() {
    const initial = this.computeInitialSizes();
    this.commit(initial);
  }

  private applyLayout() {
    const dir = this.orientation ?? 'horizontal';
    const dim = dir === 'horizontal' ? 'width' : 'height';
    const cross = dir === 'horizontal' ? 'height' : 'width';

    this.panels.forEach((panel, i) => {
      panel.style.flexBasis = `${this.sizes[i] ?? 0}%`;
      panel.style.flexShrink = '0';
      panel.style.flexGrow = '0';
      panel.style.overflow = 'hidden';
      panel.style[dim] = `${this.sizes[i] ?? 0}%`;
      panel.style[cross] = '100%';
    });

    this.panels.forEach((panel, i) => this.syncHidden(panel, i));

    this.panels.forEach((panel, i) => {
      if (this.isCollapsible(panel)) {
        panel.setAttribute('data-state', this.collapsed.has(i) ? 'collapsed' : 'expanded');
      } else if (
        panel.getAttribute('data-state') === 'collapsed' ||
        panel.getAttribute('data-state') === 'expanded'
      ) {
        panel.removeAttribute('data-state');
      }
    });

    this.handles.forEach((handle, i) => {
      handle.value = this.sizes[i] ?? 0;
      const [valueMin, valueMax] = this.range(i);
      handle.valueMin = valueMin;
      handle.valueMax = valueMax;
      const primary = this.panels[i];
      if (primary) {
        if (!primary.id) primary.id = uniqueId('empty-tortilla-resizable-panel');
        handle.controls = primary.id;
      }
      handle.orientation = dir;
      handle.style.flexShrink = '0';
      handle.style.flexGrow = '0';
    });
  }

  /**
   * A panel at 0 % is out of sight: `inert` takes its content out of the Tab order and the
   * accessibility tree. Focus inside it moves to its handle first, so it never drops to
   * `<body>`.
   */
  private syncHidden(panel: PanelEl, i: number) {
    const hidden = (this.sizes[i] ?? 0) <= 1e-6;
    if (hidden === panel.hasAttribute('inert')) return;
    if (!hidden) {
      panel.removeAttribute('inert');
      return;
    }
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    if (active && panel.contains(active)) {
      const handle = this.handles[i] ?? this.handles[i - 1];
      const separator = handle?.querySelector<HTMLElement>(
        '[data-empty-tortilla-component-name="resizable-handle"]',
      );
      separator?.focus();
    }
    panel.setAttribute('inert', '');
  }

  /**
   * The values handle `i` can reach (APG window splitter: aria-valuemin/max are where the
   * primary pane is at its minimum/maximum): panel `i`'s limits, narrowed by what the panel
   * after it can give or take within the pair's current total. A collapsible panel reaches
   * down to its collapsed size.
   */
  private range(i: number): [number, number] {
    const a = this.panels[i];
    const b = this.panels[i + 1];
    if (!a || !b) return [0, 100];
    const lowest = (p: PanelEl) => {
      const min = this.getPanelConstraint(p, 'min-size', 0);
      return this.isCollapsible(p) ? Math.min(this.collapsedSizeOf(p), min) : min;
    };
    const total = (this.sizes[i] ?? 0) + (this.sizes[i + 1] ?? 0);
    const min = Math.max(lowest(a), total - this.getPanelConstraint(b, 'max-size', 100));
    const max = Math.min(this.getPanelConstraint(a, 'max-size', 100), total - lowest(b));
    return [Math.max(0, Math.min(min, max)), Math.max(0, max)];
  }

  // --- Drag (pointer events on the group root) ---

  private handlePointerDown = (e: PointerEvent) => {
    const handleEl = (e.target as Element).closest(
      'empty-tortilla-resizable-handle',
    ) as HandleEl | null;
    // The primary button only: a right-click (context menu) or middle-click is not a resize.
    if (!handleEl || handleEl.disabled || e.button !== 0) return;

    const handleIndex = this.handles.indexOf(handleEl);
    if (handleIndex === -1) return;

    // Captured on the handle, so the drag keeps tracking once the pointer leaves it. A second
    // finger while one drags is refused, and leaves the running drag alone.
    if (
      !startPointerDrag(
        e,
        { onMove: this.handlePointerMove, onEnd: this.handlePointerUp },
        e.target as Element,
        // One drag per group: the handles share the drag state.
        { owner: this.host },
      )
    )
      return;
    e.preventDefault();

    const horizontal = (this.orientation ?? 'horizontal') === 'horizontal';
    handleEl.dragging = true;
    this.dragging = {
      handleIndex,
      startPos: horizontal ? e.clientX : e.clientY,
      startSizes: [...this.sizes],
      pointerId: e.pointerId,
      // A horizontal group is a flex row along the writing direction: under RTL the earlier
      // panel is on the right, so the pointer delta mirrors as the arrow keys do.
      sign: horizontal ? inlineSign(this.host) : 1,
    };
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.dragging || e.pointerId !== this.dragging.pointerId) return;

    const { handleIndex, startPos, startSizes, sign } = this.dragging;
    const rect = this.host.getBoundingClientRect();
    const dir = this.orientation ?? 'horizontal';
    const containerSize = dir === 'horizontal' ? rect.width : rect.height;
    if (containerSize === 0) return;

    const currentPos = dir === 'horizontal' ? e.clientX : e.clientY;
    const deltaPct = (((currentPos - startPos) * sign) / containerSize) * 100;

    if (handleIndex + 1 >= this.panels.length) return;
    const next = this.resizePair(handleIndex, startSizes, deltaPct);
    this.commit(next, false);
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (!this.dragging || e.pointerId !== this.dragging.pointerId) return;
    const handle = this.handles[this.dragging.handleIndex];
    if (handle) handle.dragging = false;
    this.emptyTortillaResizableGroupChange.emit([...this.sizes]);
    this.dragging = null;
  };

  // --- Keyboard resize (delegated from handle) ---

  private handleKeyDown = (e: KeyboardEvent) => {
    const handleEl = (e.target as Element).closest(
      'empty-tortilla-resizable-handle',
    ) as HandleEl | null;
    if (!handleEl || handleEl.disabled) return;

    const handleIndex = this.handles.indexOf(handleEl);
    if (handleIndex === -1) return;

    // Shift is the 10% step; Alt, Ctrl and Meta stay the browser's (Alt+ArrowLeft is Back).
    if (hasModifier(e, ['shift'])) return;
    const isHoriz = (this.orientation ?? 'horizontal') === 'horizontal';
    const step = e.shiftKey ? 10 : 1;

    let delta: number;
    // Normalised so this reads as pure LTR. A horizontal group is a flex row, and flex rows
    // lay out along the writing direction — so under RTL the panel visually to the right is
    // the *earlier* one and the arrows must swap to match what the user sees move.
    const key = logicalArrowKey(e.key, this.host);
    if ((isHoriz && key === 'ArrowRight') || (!isHoriz && key === 'ArrowDown')) delta = step;
    else if ((isHoriz && key === 'ArrowLeft') || (!isHoriz && key === 'ArrowUp')) delta = -step;
    else if (e.key === 'Home') delta = -100;
    else if (e.key === 'End') delta = 100;
    else if (e.key === 'Enter') {
      e.preventDefault();
      this.toggleAt(handleIndex);
      return;
    } else return;

    e.preventDefault();

    if (handleIndex + 1 >= this.panels.length) return;
    this.commit(this.resizePair(handleIndex, this.sizes, delta, true));
  };

  /** Enter on a handle: collapse or restore the panel before it, else the one after. */
  private toggleAt(handleIndex: number) {
    const before = this.panels[handleIndex];
    const after = this.panels[handleIndex + 1];
    const index =
      before && this.isCollapsible(before)
        ? handleIndex
        : after && this.isCollapsible(after)
          ? handleIndex + 1
          : -1;
    if (index === -1) return;
    if (this.collapsed.has(index)) void this.expand(index);
    else void this.collapse(index);
  }

  private handleDoubleClick = (e: MouseEvent) => {
    if (!(this.resetOnDoubleClick ?? true)) return;
    const handleEl = (e.target as Element).closest(
      'empty-tortilla-resizable-handle',
    ) as HandleEl | null;
    if (!handleEl || handleEl.disabled || !this.handles.includes(handleEl)) return;
    void this.reset();
  };

  // --- Render ---

  render() {
    const orientation = this.orientation ?? 'horizontal';
    return (
      <div
        data-empty-tortilla-component-name="resizable-group"
        data-orientation={orientation}
        class={this.outerClass}
        ref={(el) => (this.boxEl = el)}
        style={{
          display: 'flex',
          flexDirection: orientation === 'horizontal' ? 'row' : 'column',
          overflow: 'hidden',
          width: '100%',
          height: '100%',
        }}
      >
        <slot />
      </div>
    );
  }
}
