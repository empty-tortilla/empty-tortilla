import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { hasSlotContent } from '../../../utils/slots';
import {
  findFocusableTarget,
  focusWhenReady,
  getActiveElement,
  isRendered,
} from '../../../utils/focusable';
import { whenReady } from '../../../utils/when-ready';

/**
 * An item's name for its menu entry: `data-label`, else its text, else the accessible name it
 * already has — `aria-label`, the text `aria-labelledby` points at, `title`. An icon-only
 * toolbar button has no text, and an entry without a name is a blank, unnamed `menuitem`.
 */
function itemLabel(el: HTMLElement): string {
  if (el.dataset.label !== undefined) return el.dataset.label;
  const text = (el.textContent ?? '').trim();
  if (text) return text;
  const aria = el.getAttribute('aria-label')?.trim();
  if (aria) return aria;
  const ids = el.getAttribute('aria-labelledby')?.trim();
  if (ids) {
    const root = el.getRootNode() as Document | ShadowRoot;
    const named = ids
      .split(/\s+/)
      .map((id) => root.getElementById?.(id)?.textContent?.trim() ?? '')
      .filter(Boolean)
      .join(' ');
    if (named) return named;
  }
  return el.getAttribute('title')?.trim() ?? '';
}

/**
 * Forbid the row's children to shrink (`flex-shrink: 0 !important`, inline) while widths are
 * read; returns the function that puts each one's own inline value back. Set and restored in one
 * task, so nothing is ever painted — or size-observed — in between.
 */
function noShrink(els: HTMLElement[]): () => void {
  // mock-doc's style declaration has no `getPropertyPriority` (its proxy answers a string).
  const priority = (el: HTMLElement) =>
    typeof el.style.getPropertyPriority === 'function'
      ? el.style.getPropertyPriority('flex-shrink')
      : '';
  const saved = els.map(
    (el) => [el, el.style.getPropertyValue('flex-shrink'), priority(el)] as const,
  );
  for (const el of els) el.style.setProperty('flex-shrink', '0', 'important');
  return () => {
    for (const [el, value, priority] of saved) {
      if (value) el.style.setProperty('flex-shrink', value, priority);
      else el.style.removeProperty('flex-shrink');
    }
  };
}

export interface OverflowItem {
  /** Position of the item among the list's children. */
  index: number;
  /** `data-value` of the item, or its index as a string. */
  value: string;
  /** The item's label: `data-label`, else its text, else its `aria-label` / `aria-labelledby` / `title`. */
  label: string;
  /** The item element itself, still in the list (hidden). */
  element: HTMLElement;
}

/**
 * `empty-tortilla-overflow-list` — a row of items that folds the ones that no longer fit into
 * a "more" menu.
 *
 * ## Model
 * The default slot's element children are the items — buttons, links, chips, whatever the
 * consumer wants in the row. The component watches its own width (`ResizeObserver`) and the
 * children (`observeChildren`), measures every item once shown, and hides from the end as many
 * as do not fit beside the menu trigger (`hidden` + `data-overflow="true"` on the item, in DOM
 * order so keyboard and reading order are untouched). The hidden items are mirrored as
 * `empty-tortilla-menu-item`s in a composed `empty-tortilla-dropdown-menu` — label from
 * `data-label`, the item's text, or its own accessible name (`aria-label`, `aria-labelledby`,
 * `title`: an icon button), value from `data-value` or its index — and choosing one
 * clicks the original item (so its own handler runs) and emits `emptyTortillaOverflowListSelect` with it.
 * Nothing overflows: the menu is not rendered.
 *
 * Each item and the "more" trigger are size-observed too, so an item that changes width on its
 * own (an icon whose SVG arrives late, a label edited in place) or the menu's real trigger
 * replacing the stand-in width used before it rendered re-measures the row. Widths are read
 * with nothing allowed to shrink (`flex-shrink` forced to 0 for the read only), so an item folds
 * at its natural width instead of being squeezed first, and the result does not depend on the
 * fold it replaces.
 *
 * `minVisible` keeps that many items in the row whatever the width; `collapseFrom` folds the
 * items from the start of the row instead of the end (the newest breadcrumb stays visible), and
 * puts the "more" menu at the start too — before the items in the DOM, so Tab order matches what
 * is seen — opening from its start edge.
 *
 * ## Slots
 * - (default) — the items
 * - `trigger` — your own "more" control; falls back to a button labelled `moreLabel`
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `listClass`, `triggerClass`, `panelClass`, `menuClass`, `menuItemClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="overflow-list"]`, `[data-part="list"|"more"]`,
 *   `[data-overflow="true"]` on a folded item; the menu's own parts are the dropdown-menu's
 * - **State CSS**: `[data-empty-tortilla-component-name="overflow-list"][data-state="fits"|"overflowing"]`
 *
 * The outer element (outer `<div>`) carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="overflow-list"]` or the `empty-tortilla-overflow-list` tag.
 * @part list - The `<div>` holding the items (a flex row; do not wrap it)
 * @part items - The items' own wrapper inside the row (`display: contents`), apart from the menu
 * @part more - The composed `empty-tortilla-dropdown-menu` holding the folded items
 */
@Component({
  tag: 'empty-tortilla-overflow-list',
  shadow: false,
})
export class EmptyTortillaOverflowList {
  @Element() host!: HTMLElement;

  private listEl?: HTMLElement;
  private itemsEl?: HTMLElement;
  /** The width and children observers; re-attached after a DOM move. */
  private wiring = whileConnected(() => {
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver((entries) => {
        // An item hidden by the fold reports its 0 width; that is this component's own write.
        if (entries.some((e) => !(e.target as HTMLElement).hidden)) this.scheduleMeasure();
      });
      this.observeSizes();
    }
    const stopList = observeChildren(this.itemsEl ?? this.listEl ?? this.host, () =>
      this.scheduleMeasure(),
    );
    const stopHost = observeChildren(this.host, () => this.scheduleMeasure());
    return () => {
      this.resizeObserver?.disconnect();
      this.resizeObserver = undefined;
      this.sized.clear();
      stopList();
      stopHost();
    };
  });
  /** Watches the row, each item and the "more" trigger (see `observeSizes`). */
  private resizeObserver?: ResizeObserver;
  /** What `resizeObserver` watches now, so a re-measure observes only what is new. */
  private sized = new Set<Element>();
  private measuring = false;
  private frame?: number;
  /**
   * Where focus goes after the render that follows a re-measure: the "more" trigger when the
   * focused item was just folded, or the item a focused menu entry mirrored when the menu is
   * going away because everything fits again. Either way focus would otherwise fall to `<body>`.
   */
  private pendingFocus: 'more' | HTMLElement | null = null;
  /** The last fold counted the stand-in width: the menu's trigger had not rendered yet. */
  private standIn = false;
  /** Stops the wait for a new menu's trigger to render (see `componentDidRender`). */
  private stopTriggerWait?: () => void;
  /** Stops the wait for a new menu's trigger to take focus (see `componentDidRender`). */
  private stopFocusWait?: () => void;

  // --- Props ---

  /** Items kept in the row however narrow it gets. */
  @Prop() minVisible: number = 0;

  /** Fold items from the start of the row (`'start'`) or from the end (`'end'`, default). */
  @Prop() collapseFrom: 'start' | 'end' = 'end';

  /** Text and accessible name of the built-in "more" trigger. */
  @Prop() moreLabel: string = 'More';

  /** Accessible name of the menu of folded items. */
  @Prop() menuLabel: string = 'More items';

  /** Gap between items, in px, if the stylesheet sets one — used in the measurement. */
  @Prop() gap: number = 0;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the items row. */
  @Prop() listClass?: string;

  /** CSS class(es) on the built-in "more" trigger `<button>`. */
  @Prop() triggerClass?: string;

  /** CSS class(es) on the menu popover panel. */
  @Prop() panelClass?: string;

  /** CSS class(es) on the composed menu. */
  @Prop() menuClass?: string;

  /** CSS class(es) on each menu item. */
  @Prop() menuItemClass?: string;

  // --- Events ---

  /** A folded item was chosen from the menu (its own click handler has already run). */
  @Event() emptyTortillaOverflowListSelect!: EventEmitter<OverflowItem>;

  /** The set of folded items changed. Payload: how many items are folded. */
  @Event() emptyTortillaOverflowListChange!: EventEmitter<{ hidden: number }>;

  @State() private hiddenItems: OverflowItem[] = [];
  @State() private hasCustomTrigger = false;

  componentWillLoad() {
    // Custom elements are inline by default; the row must take the container's width.
    if (!this.host.style.display) this.host.style.display = 'block';
    this.hiddenItems = [];
    this.hasCustomTrigger = hasSlotContent(this.host, 'trigger');
  }

  componentDidLoad() {
    this.wiring.start();
    // Now, not on the next frame: the fold's render (the "more" menu) then lands in the frame
    // that first paints the row, instead of a frame of folded items with no menu beside them.
    this.measure();
  }

  connectedCallback() {
    // After a DOM move: observe again and re-measure in the new parent.
    if (this.wiring.resume()) this.scheduleMeasure();
  }

  disconnectedCallback() {
    this.wiring.stop();
    // reconnect: the next render starts its own waits.
    this.stopTriggerWait?.();
    this.stopFocusWait?.();
    this.stopTriggerWait = this.stopFocusWait = undefined;
    if (this.frame !== undefined && typeof cancelAnimationFrame === 'function')
      cancelAnimationFrame(this.frame);
    // Cleared, or the next scheduleMeasure()/scheduleLayout() after a reconnect would wait on a
    // frame that never comes.
    this.frame = undefined;
  }

  @Watch('minVisible')
  @Watch('collapseFrom')
  @Watch('gap')
  onConfigChange() {
    this.scheduleMeasure();
  }

  /**
   * A child appended to the host after the first render is not moved into the slot by the
   * light-DOM slot polyfill (relocation happens at render). Adopt it into the row, before the
   * menu, so it is measured with the rest in DOM order.
   */
  private adoptStrays() {
    adoptStrays(this.host, this.itemsEl ?? this.listEl, {
      accept: (c) => c.getAttribute('slot') !== 'trigger',
    });
  }

  /** The "more" menu's trigger — the slotted one or the built-in button — once it is rendered. */
  private triggerEl(): HTMLElement | null {
    return this.host.querySelector<HTMLElement>(
      '[data-part="more"] [slot="trigger"], [data-part="more"] [data-part="trigger-button"]',
    );
  }

  /**
   * Size-observe the row (its width is the room), every item (one can change width on its own:
   * an icon arriving, a label edited) and the trigger (its real width replaces the stand-in the
   * first overflow measured with). Only what is new is observed — observing an element again
   * would report it again and re-measure for nothing — and what left is let go.
   */
  private observeSizes() {
    const ro = this.resizeObserver;
    if (!ro) return;
    const want = new Set<Element>([this.listEl ?? this.host, ...this.currentItems()]);
    const trigger = this.triggerEl();
    if (trigger) want.add(trigger);
    for (const el of this.sized) {
      if (!want.has(el)) {
        ro.unobserve(el);
        this.sized.delete(el);
      }
    }
    for (const el of want) {
      if (!this.sized.has(el)) {
        ro.observe(el);
        this.sized.add(el);
      }
    }
  }

  /** The items: the items wrapper's element children, excluding the trigger slot and the menu. */
  private items(): HTMLElement[] {
    this.adoptStrays();
    return this.currentItems();
  }

  /** `items()` without adopting late host children first (no DOM writes). */
  private currentItems(): HTMLElement[] {
    const list = this.itemsEl ?? this.listEl;
    if (!list) return [];
    return Array.from(list.children).filter(
      (c): c is HTMLElement =>
        c instanceof HTMLElement &&
        c.getAttribute('slot') !== 'trigger' &&
        c.getAttribute('data-part') !== 'more',
    );
  }

  private scheduleMeasure() {
    if (typeof requestAnimationFrame !== 'function') {
      this.measure();
      return;
    }
    if (this.frame !== undefined) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = undefined;
      this.measure();
    });
  }

  /**
   * Show everything, measure, then hide what does not fit beside the trigger. Widths are read
   * from layout, so this runs once per frame at most and never from inside a render.
   */
  public measure() {
    if (this.measuring) return;
    const list = this.listEl;
    if (!list) return;
    this.measuring = true;
    try {
      const items = this.items();
      for (const el of items) {
        el.hidden = false;
        el.removeAttribute('data-overflow');
      }
      const available = list.clientWidth;
      if (!available || items.length === 0) {
        this.applyHidden([], items);
        return;
      }
      const gap = this.gap ?? 0;
      // Natural widths, read with nothing allowed to shrink: a shrinkable item's laid-out width
      // depends on the fold and on the trigger beside it, and those widths are size-observed —
      // measuring them as laid out would fold, unfold and fold again every frame.
      const more = this.host.querySelector<HTMLElement>('[data-part="more"]');
      const restore = noShrink(more ? [...items, more] : items);
      const widths = items.map((el) => el.offsetWidth);
      // Room for the trigger: its width if rendered, else a stand-in until it is (the fold is
      // made again once the menu renders it).
      const measured = this.triggerEl()?.offsetWidth || 0;
      this.standIn = !measured;
      const triggerWidth = measured || 48;
      restore();
      const total = widths.reduce((a, w) => a + w, 0) + gap * Math.max(0, items.length - 1);
      if (total <= available) {
        this.applyHidden([], items);
        return;
      }
      let used = triggerWidth + gap;
      const visible = new Set<number>();
      const order =
        (this.collapseFrom ?? 'end') === 'start'
          ? items.map((_, i) => items.length - 1 - i)
          : items.map((_, i) => i);
      const min = Math.max(0, Math.min(this.minVisible ?? 0, items.length));
      for (const i of order) {
        const w = widths[i] + (visible.size ? gap : 0);
        if (visible.size < min || used + w <= available) {
          visible.add(i);
          used += w;
        } else break;
      }
      const hidden = items.map((el, i) => ({ el, i })).filter(({ i }) => !visible.has(i));
      this.applyHidden(hidden, items);
    } finally {
      this.measuring = false;
      this.observeSizes();
    }
  }

  private applyHidden(hidden: Array<{ el: HTMLElement; i: number }>, items: HTMLElement[]) {
    const active = getActiveElement();
    const more = this.host.querySelector<HTMLElement>('[data-part="more"]');
    if (active && hidden.some(({ el }) => el.contains(active))) {
      this.pendingFocus = 'more';
    } else if (active && hidden.length === 0 && more?.contains(active)) {
      // The menu is about to go: back to the item its focused entry stood for, else the first.
      const entry = active.closest('empty-tortilla-menu-item') as { value?: string } | null;
      const mirrored = this.hiddenItems.find((h) => h.value === entry?.value)?.element;
      this.pendingFocus = mirrored ?? items[0] ?? null;
    }
    for (const { el } of hidden) {
      el.hidden = true;
      el.setAttribute('data-overflow', 'true');
    }
    const next: OverflowItem[] = hidden.map(({ el, i }) => ({
      index: i,
      value: el.dataset.value ?? String(i),
      label: itemLabel(el),
      element: el,
    }));
    const changed =
      next.length !== this.hiddenItems.length ||
      next.some((n, k) => n.index !== this.hiddenItems[k]?.index);
    void items;
    if (changed) {
      this.hiddenItems = next;
      this.emptyTortillaOverflowListChange.emit({ hidden: next.length });
    }
  }

  componentDidRender() {
    // A removed menu's trigger is let go now; a new menu's trigger is observed (and the row
    // folded with its real width) as soon as it has rendered (`utils/when-ready`).
    this.observeSizes();
    this.stopTriggerWait?.();
    this.stopTriggerWait = undefined;
    const more = this.host.querySelector<HTMLElement>('[data-part="more"]');
    if (more) {
      this.stopTriggerWait = whenReady(
        () => {
          if (!this.triggerEl()) return false;
          this.observeSizes();
          // The fold just made counted a stand-in width for a trigger that did not exist yet:
          // fold again with the real one now, before this frame paints, rather than on the
          // size observer's next frame (a frame of a row that does not fit).
          if (this.standIn) this.measure();
          return true;
        },
        { root: more },
      );
    }

    const target = this.pendingFocus;
    if (!target) return;
    this.pendingFocus = null;
    // Only focus that was lost — on <body>, or still on the element just hidden or removed
    // (the browser's focus fixup can run later): a reader who moved on keeps their place.
    const lost = () => {
      const active = getActiveElement();
      return !active || active === document.body || !active.isConnected || !isRendered(active);
    };
    if (target !== 'more') {
      if (target.isConnected && lost()) findFocusableTarget(target).focus();
      return;
    }
    if (!more) return;
    // On the first overflow the menu is new in this render: focus its trigger once it renders.
    this.stopFocusWait?.();
    this.stopFocusWait = focusWhenReady(
      () => {
        const moreButton = more.querySelector<HTMLElement>(
          '[slot="trigger"], [data-part="trigger-button"]',
        );
        if (!moreButton) return null;
        return lost() ? findFocusableTarget(moreButton) : false;
      },
      { root: more },
    );
  }

  private handleMenuSelect = (e: CustomEvent<{ value: string }>) => {
    e.stopPropagation();
    const item = this.hiddenItems.find((h) => h.value === e.detail.value);
    if (!item) return;
    // The original item's own handler runs: a link navigates, a button fires its click.
    item.element.click();
    this.emptyTortillaOverflowListSelect.emit(item);
  };

  render() {
    const overflowing = this.hiddenItems.length > 0;
    const fromStart = (this.collapseFrom ?? 'end') === 'start';
    // Keyed: a `collapseFrom` change moves the menu to the other side of the items wrapper
    // (and its slotted items) instead of re-creating both.
    const more = overflowing && (
      <empty-tortilla-dropdown-menu
        key="more"
        data-part="more"
        label={this.moreLabel ?? 'More'}
        triggerAriaLabel={this.moreLabel ?? 'More'}
        menuLabel={this.menuLabel ?? 'More items'}
        placement={fromStart ? 'bottom-start' : 'bottom-end'}
        triggerButtonClass={this.triggerClass}
        panelClass={this.panelClass}
        menuClass={this.menuClass}
        itemClass={this.menuItemClass}
        onEmptyTortillaDropdownMenuSelect={this.handleMenuSelect}
      >
        {this.hasCustomTrigger && <slot name="trigger" slot="trigger" />}
        {this.hiddenItems.map((item) => (
          <empty-tortilla-menu-item
            value={item.value}
            disabled={item.element.hasAttribute('disabled')}
          >
            {item.label}
          </empty-tortilla-menu-item>
        ))}
      </empty-tortilla-dropdown-menu>
    );
    return (
      <div
        data-empty-tortilla-component-name="overflow-list"
        data-state={overflowing ? 'overflowing' : 'fits'}
        class={this.outerClass}
      >
        <div
          data-part="list"
          class={this.listClass}
          // The row never wraps: wrapping is what this component replaces.
          style={{ display: 'flex', flexWrap: 'nowrap', alignItems: 'center', minWidth: '0' }}
          ref={(el) => (this.listEl = el as HTMLElement)}
        >
          {fromStart && more}
          {/* The items' own parent, apart from the menu: a composer can give the items a role
              (tabs makes it the `tablist`) that the "more" button must not be inside.
              `display: contents` keeps the items laid out as children of the row. */}
          <div
            key="items"
            data-part="items"
            style={{ display: 'contents' }}
            ref={(el) => (this.itemsEl = el as HTMLElement)}
          >
            <slot />
          </div>
          {!fromStart && more}
        </div>
      </div>
    );
  }
}
