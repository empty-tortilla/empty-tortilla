import { Component, Element, Prop, h } from '@stencil/core';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { adoptHostAria } from '../../../utils/form-control';

interface BreadcrumbItemElement extends HTMLElement {
  href?: string;
  label?: string;
  _first?: boolean;
}

interface DropdownMenuElement extends HTMLElement {
  label?: string;
  triggerAriaLabel?: string;
  menuLabel?: string;
  triggerClass?: string;
  panelClass?: string;
  menuClass?: string;
  itemClass?: string;
}

const ITEM_TAG = 'EMPTY-TORTILLA-BREADCRUMB-ITEM';

/** An element's own `[data-part="separator"]` child (not one nested deeper). */
function ownSeparator(el: Element | undefined): HTMLElement | undefined {
  if (!el) return undefined;
  return Array.from(el.children).find(
    (c): c is HTMLElement => c.getAttribute('data-part') === 'separator',
  );
}

/**
 * A copy of an item's rendered separator for the overflow item: its class and what it shows
 * — the slotted `<span slot="separator">›</span>` or the fallback — without the slot
 * polyfill's hidden fallback or `slot` attributes, which mean nothing outside the item.
 */
function copySeparator(source: HTMLElement): HTMLElement {
  const copy = source.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[hidden]').forEach((n) => n.remove());
  copy.querySelectorAll('[slot]').forEach((n) => n.removeAttribute('slot'));
  copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  return copy;
}

/**
 * Hide or show a crumb. The `hidden` attribute alone loses to any consumer rule that sets
 * `display` on the item tag (the UA's `[hidden]` rule has the lowest specificity), which would
 * leave a collapsed crumb painted and tabbable beside its copy in the menu; the inline
 * `display: none` wins the cascade. Same pairing as `avatar-group`.
 */
function setHidden(item: HTMLElement, hidden: boolean) {
  if (hidden) {
    item.setAttribute('hidden', '');
    item.style.setProperty('display', 'none');
  } else {
    item.removeAttribute('hidden');
    item.style.removeProperty('display');
  }
}

/** The crumbs, split by `maxVisible` (`collapse` false: every crumb is in `left`). */
interface CollapsePlan {
  items: BreadcrumbItemElement[];
  collapse: boolean;
  left: BreadcrumbItemElement[];
  collapsed: BreadcrumbItemElement[];
  right: BreadcrumbItemElement[];
}

interface MenuItemElement extends HTMLElement {
  value?: string;
  href?: string;
}

/**
 * `empty-tortilla-breadcrumb` — headless breadcrumb navigation.
 *
 * Use with `empty-tortilla-breadcrumb-item` children:
 * ```html
 * <empty-tortilla-breadcrumb>
 *   <empty-tortilla-breadcrumb-item href="/">Home</empty-tortilla-breadcrumb-item>
 *   <empty-tortilla-breadcrumb-item href="/products">Products</empty-tortilla-breadcrumb-item>
 *   <empty-tortilla-breadcrumb-item current>Widget</empty-tortilla-breadcrumb-item>
 * </empty-tortilla-breadcrumb>
 * ```
 *
 * ## Overflow collapse
 * Set `maxVisible` to limit how many items are shown. Excess middle items collapse
 * into a `...` menu — an `empty-tortilla-dropdown-menu` of `empty-tortilla-menu-item`s,
 * one per collapsed crumb (a link when the crumb has an `href`), so arrow keys, Home/End,
 * Escape and outside-click dismissal all come from the menu button. Right side gets
 * priority for odd numbers.
 * - `maxVisible <= 0`: all items go into the menu
 * - `maxVisible = 1`: last item visible, rest in the menu
 *
 * The overflow item's separator is a copy of the next visible crumb's own (its slotted
 * separator and `separatorClass`), so a trail with `›` separators reads `Home › … › Gamma`.
 *
 * The trail follows its items: crumbs added (`appendChild` on the breadcrumb included),
 * removed, given a new `href`/`label`/`current` (attribute or property) or new text are re-read
 * and re-collapsed.
 *
 * ## Slots
 * - (default) — `empty-tortilla-breadcrumb-item` elements
 *
 * The outer element (the `<nav>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="breadcrumb"]` or the `empty-tortilla-breadcrumb` tag.
 * @part list - The `<div role="list">` element
 * @part overflow-item - The `<div role="listitem">` injected when items are collapsed
 * @part overflow - `<span>` wrapping the composed `empty-tortilla-dropdown-menu`; its
 *   `[data-part="trigger"]` button and `[data-part="panel"]` sit one level deeper
 * @part separator - Separator `<span>` before the overflow menu (a copy of the next crumb's)
 */
@Component({
  tag: 'empty-tortilla-breadcrumb',
  shadow: false,
})
export class EmptyTortillaBreadcrumb {
  @Element() host!: HTMLElement;

  /**
   * Accessible label for the nav landmark. An `aria-label` on the host is moved here. Empty or
   * `null` falls back to `Breadcrumb`.
   */
  // `string | null`, as on every other component: the type has to be identical to
  // `ARIAMixin.ariaLabel` in lib.dom, or the element interface does not compile (TS2320).
  @Prop({ mutable: true }) ariaLabel: string | null = 'Breadcrumb';

  /** CSS class(es) on the outer `<nav>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<div role="list">`. */
  @Prop() listClass?: string;

  /** CSS class(es) on the injected overflow `<div role="listitem">`. */
  @Prop() overflowItemClass?: string;

  /** CSS class(es) on the `<span>` wrapping the overflow menu. */
  @Prop() overflowClass?: string;

  /** CSS class(es) on the overflow menu's trigger button (the dropdown-menu's `triggerClass`). */
  @Prop() overflowTriggerClass?: string;

  /** CSS class(es) on the overflow menu's floating panel (the dropdown-menu's `panelClass`). */
  @Prop() overflowPanelClass?: string;

  /** CSS class(es) on the overflow menu itself (the dropdown-menu's `menuClass`). */
  @Prop() overflowMenuClass?: string;

  /** CSS class(es) on each overflow menu item (the dropdown-menu's `itemClass`). */
  @Prop() overflowMenuItemClass?: string;

  /**
   * Maximum number of visible breadcrumb items. When the item count exceeds
   * this value, the middle items collapse into a `...` dropdown.
   *
   * - `undefined` (default): all items are always visible
   * - `<= 0`: all items collapse — only the dropdown is shown
   * - `1`: last item visible, all others in dropdown
   * - Even N: N/2 on each side
   * - Odd N: floor(N/2) on the left, ceil(N/2) on the right (right gets the extra)
   */
  @Prop() maxVisible?: number;

  /** Visible text of the overflow menu's trigger. */
  @Prop() overflowText: string = '...';

  /** Accessible name of the overflow menu's trigger. */
  @Prop() overflowLabel: string = 'Show more breadcrumbs';

  /** Accessible name of the overflow menu itself. */
  @Prop() overflowMenuLabel: string = 'More breadcrumbs';

  componentWillLoad() {
    // A host aria-label names a role-less custom element: it moves to the nav.
    const aria = adoptHostAria(this.host, { ariaLabel: this.ariaLabel || undefined });
    this.ariaLabel = aria.ariaLabel || 'Breadcrumb';
    // Before the crumbs' first render: a crumb renders once the breadcrumb has, so the first
    // one paints without a separator and the collapsed ones never paint. Told only after
    // load, a breadcrumb built inside an animation frame (a framework's render, a panel
    // opening) painted a separator before the first crumb for one frame.
    this.showItems(this.collapsePlan());
  }

  /** The injected overflow item, and what it was built from (see `overflowKey`). */
  private overflowLi: HTMLElement | null = null;
  private builtKey = '';
  private itemIds = new WeakMap<Element, number>();
  private nextItemId = 0;

  /** The items observer; re-attached after a DOM move. */
  private wiring = whileConnected(() =>
    observeChildren(this.host, () => this.onItemsChanged(), {
      subtree: true,
      // The items reflect href/label/current, so a property change shows up here too; a
      // crumb's text edited in place is a characterData change. Both converge (`overflowKey`).
      characterData: true,
      attributeFilter: ['href', 'label', 'current'],
    }),
  );

  componentDidLoad() {
    this.updateOverflow();
    this.wiring.start();
  }

  connectedCallback() {
    // After a DOM move: observe again, and catch up on what changed while detached.
    if (this.wiring.resume()) this.onItemsChanged();
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  componentDidRender() {
    this.updateOverflow();
  }

  private get list(): HTMLElement | null {
    return this.host.querySelector<HTMLElement>('[data-part="list"]');
  }

  /**
   * Crumbs added, removed or changed. A crumb appended to the breadcrumb itself (a framework's
   * `host.appendChild`) stays a direct child of the host — outside the list, and reordered by
   * the slot polyfill's next relocation — so it is adopted into the list first, in place:
   * before the existing crumbs when it sits before the `<nav>`, after them otherwise.
   */
  private onItemsChanged() {
    const list = this.list;
    const nav = list?.parentElement;
    if (list && nav) {
      const isItem = (c: HTMLElement) => c.tagName === ITEM_TAG;
      const precedesNav = (c: HTMLElement) =>
        !!(c.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING);
      adoptStrays(this.host, list, {
        accept: (c) => isItem(c) && precedesNav(c),
        before: list.firstChild,
      });
      adoptStrays(this.host, list, { accept: isItem });
    }
    this.updateOverflow();
  }

  /**
   * Everything the overflow item is built from: the collapse settings and copy, the class
   * props, each crumb's identity, link and label, and the separator it copies. The observer
   * fires for the component's own writes too (the overflow item going in, an item re-rendering
   * its separator after `_first` changes, the composed menu rendering), so an unchanged key
   * with the built item still in place is a no-op — the update converges instead of looping.
   */
  private overflowKey(items: BreadcrumbItemElement[], separatorFrom?: HTMLElement): string {
    const id = (el: Element) => {
      let n = this.itemIds.get(el);
      if (n === undefined) this.itemIds.set(el, (n = this.nextItemId++));
      return n;
    };
    const sep = ownSeparator(separatorFrom);
    return JSON.stringify([
      this.maxVisible,
      this.overflowText,
      this.overflowLabel,
      this.overflowMenuLabel,
      this.overflowItemClass,
      this.overflowClass,
      this.overflowTriggerClass,
      this.overflowPanelClass,
      this.overflowMenuClass,
      this.overflowMenuItemClass,
      items.map((item) => [id(item), this.hrefOf(item), this.labelOf(item)]),
      sep ? [sep.className, copySeparator(sep).textContent] : null,
    ]);
  }

  private hrefOf(item: BreadcrumbItemElement): string | undefined {
    return item.href ?? item.getAttribute('href') ?? undefined;
  }

  private labelOf(item: BreadcrumbItemElement): string {
    return (
      item.label ??
      item.getAttribute('label') ??
      item.querySelector('[data-part="link"]')?.textContent?.trim() ??
      ''
    );
  }

  /** Which crumbs show under `maxVisible`: the left and right ones, and those collapsed. */
  private collapsePlan(): CollapsePlan {
    const items = Array.from(
      this.host.querySelectorAll<BreadcrumbItemElement>('empty-tortilla-breadcrumb-item'),
    );
    const count = items.length;
    const max = this.maxVisible;

    // No maxVisible set, or all items fit — show everything normally. The two side counts
    // (right gets the extra) can also cover every item, which shows all the same.
    const leftCount = max === undefined || max <= 0 ? 0 : Math.floor(max / 2);
    const rightCount = max === undefined || max <= 0 ? 0 : Math.ceil(max / 2);
    const collapse = max !== undefined && count > max && leftCount + rightCount < count;
    if (!collapse) return { items, collapse, left: items, collapsed: [], right: [] };
    return {
      items,
      collapse,
      left: items.slice(0, leftCount),
      collapsed: items.slice(leftCount, count - rightCount),
      right: items.slice(count - rightCount),
    };
  }

  /** Hides the collapsed crumbs, shows the rest, and tells the first shown one it is first. */
  private showItems(plan: CollapsePlan) {
    plan.collapsed.forEach((item) => setHidden(item, true));
    plan.left.forEach((item, i) => {
      setHidden(item, false);
      item._first = i === 0;
    });
    plan.right.forEach((item) => {
      setHidden(item, false);
      item._first = false; // the overflow item is always before it
    });
  }

  private updateOverflow() {
    const ol = this.list;
    if (!ol) return;

    const plan = this.collapsePlan();
    const { items, collapse, right: rightItems } = plan;
    const key = this.overflowKey(items, collapse ? rightItems[0] : undefined) + collapse;
    const current = ol.querySelector<HTMLElement>('[data-part="overflow-item"]');
    if (key === this.builtKey && current === this.overflowLi) return;
    this.builtKey = key;

    // Remove the previously injected overflow item; the menu inside it owns its own listeners.
    current?.remove();
    this.overflowLi = null;

    this.showItems(plan);
    if (!collapse) return;

    // Build and inject overflow LI
    const leftItems = plan.left;
    const overflowLi = this.buildOverflowLi(plan.collapsed, leftItems.length === 0, rightItems[0]);
    this.overflowLi = overflowLi;

    if (leftItems.length === 0) {
      ol.prepend(overflowLi);
    } else {
      leftItems[leftItems.length - 1].insertAdjacentElement('afterend', overflowLi);
    }
  }

  private buildOverflowLi(
    collapsedItems: BreadcrumbItemElement[],
    isFirst: boolean,
    next?: HTMLElement,
  ): HTMLElement {
    const li = document.createElement('div');
    li.setAttribute('role', 'listitem');
    li.setAttribute('data-part', 'overflow-item');
    if (this.overflowItemClass) li.className = this.overflowItemClass;

    // Separator before the trigger (omitted if this is the first visible element): the next
    // crumb's own, so a custom separator and its class carry over; ' / ' only when it has none.
    if (!isFirst) {
      const source = ownSeparator(next);
      let sep: HTMLElement;
      if (source) {
        sep = copySeparator(source);
      } else {
        sep = document.createElement('span');
        sep.setAttribute('data-part', 'separator');
        sep.textContent = ' / ';
      }
      sep.setAttribute('aria-hidden', 'true');
      li.appendChild(sep);
    }

    const wrapper = document.createElement('span');
    wrapper.setAttribute('data-part', 'overflow');
    if (this.overflowClass) wrapper.className = this.overflowClass;

    // The menu button itself is this library's own: trigger, floating panel, roving focus,
    // Escape and outside-click dismissal all come with it, so nothing is hand-rolled here.
    const menu = document.createElement('empty-tortilla-dropdown-menu') as DropdownMenuElement;
    menu.label = this.overflowText ?? '...';
    menu.triggerAriaLabel = this.overflowLabel ?? 'Show more breadcrumbs';
    menu.menuLabel = this.overflowMenuLabel ?? 'More breadcrumbs';
    menu.triggerClass = this.overflowTriggerClass;
    menu.panelClass = this.overflowPanelClass;
    menu.menuClass = this.overflowMenuClass;
    menu.itemClass = this.overflowMenuItemClass;

    // One menu item per collapsed breadcrumb item — a link when the crumb is one.
    collapsedItems.forEach((item) => {
      const href = this.hrefOf(item);
      const label = this.labelOf(item);
      const menuItem = document.createElement('empty-tortilla-menu-item') as MenuItemElement;
      menuItem.value = href ?? label;
      if (href) menuItem.href = href;
      menuItem.textContent = label;
      menu.appendChild(menuItem);
    });

    wrapper.appendChild(menu);
    li.appendChild(wrapper);

    return li;
  }

  render() {
    return (
      <nav
        data-empty-tortilla-component-name="breadcrumb"
        class={this.outerClass}
        aria-label={this.ariaLabel || 'Breadcrumb'}
      >
        <div role="list" data-part="list" class={this.listClass}>
          <slot />
        </div>
      </nav>
    );
  }
}
