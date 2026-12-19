import {
  Component,
  Element,
  Event,
  EventEmitter,
  Listen,
  Method,
  Prop,
  Watch,
  h,
} from '@stencil/core';
import { quoteSelectorValue } from '../../../utils/selector';
import { inlineArrowKeys } from '../../../utils/direction';
import { containsDeep, getActiveElement, getFocusableElements } from '../../../utils/focusable';
import { onPointerDownOutside } from '../../../utils/dismiss';
import { hasModifier } from '../../../utils/keys';

const TRIGGER_BTN = 'button[data-part="trigger"]';
/** A plain (link) item's trigger wrapper; its first focusable is the item's stop on the bar. */
const PLAIN_TRIGGER = 'div[data-part="trigger"]';

interface NavItemEl extends HTMLElement {
  value?: string;
  open?: boolean;
  disabled?: boolean;
}

/**
 * `empty-tortilla-navigation-menu` — headless navigation menu with
 * hover/focus-activated submenus.
 *
 * Use with `empty-tortilla-navigation-menu-item` children:
 * ```html
 * <empty-tortilla-navigation-menu aria-label="Main navigation">
 *   <empty-tortilla-navigation-menu-item value="products">
 *     <span slot="trigger">Products</span>
 *     <div slot="content">…submenu…</div>
 *   </empty-tortilla-navigation-menu-item>
 *   <empty-tortilla-navigation-menu-item value="docs">
 *     <a href="/docs" slot="trigger">Docs</a>
 *   </empty-tortilla-navigation-menu-item>
 * </empty-tortilla-navigation-menu>
 * ```
 *
 * ## Open item
 * `value` is the open item's `value`, `null` when every item is closed. A user opening, closing
 * or switching an item (hover, click, a key, an outside press) writes it and fires
 * `emptyTortillaNavigationMenuChange` with the new value; cancel that event and the item goes
 * back. `defaultValue` opens an item at load when `value` is unset. Writing `value`, `show()`
 * and `hide()` open and close items from script and fire nothing.
 *
 * ## Behavior
 * - Horizontal, hovering a trigger opens its submenu after `delayDuration` ms (skipped when
 *   already open), and moving between items switches the open item immediately.
 * - Horizontal, leaving the navigation area closes the open item after a short grace period —
 *   unless keyboard focus is inside its panel, which stays open until focus leaves it.
 * - Vertical (a sidebar, whose panels open inline under their triggers), the pointer opens and
 *   closes nothing: moving down the list would open each section it passes and push the
 *   triggers below away from the pointer. Click and the keys open and close the sections.
 * - Click/Enter/Space toggles the submenu for keyboard and touch users.
 * - Focus leaving the navigation closes the open submenu, so it never covers what is focused
 *   next (WCAG 2.4.11).
 * - `ArrowLeft`/`ArrowRight` (horizontal) or `ArrowUp`/`ArrowDown` (vertical) move between the
 *   items along the bar: an expandable item's trigger and a plain item's link alike.
 * - `ArrowDown` (horizontal) / `ArrowRight` (vertical) moves focus into the open submenu.
 * - `Escape` closes the open submenu and returns focus to its trigger; pressed while focus is
 *   elsewhere on the page (a hover-opened submenu), it closes the submenu and leaves focus where
 *   it is (WCAG 1.4.13).
 * - `Home`/`End` jump to the first/last enabled trigger. With Alt, Ctrl or Meta held the keys
 *   are the browser's (Alt+ArrowLeft is Back).
 * - On touch, a tap outside closes a submenu; a scroll that starts outside does not.
 *
 * ## Slots
 * - (default) — `empty-tortilla-navigation-menu-item` elements
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `listClass` props
 * - **CSS**: target `[data-empty-tortilla-component-name="navigation-menu"]`, `[data-part="list"]`
 * - **Orientation**: `[data-orientation="horizontal"]`, `[data-orientation="vertical"]`
 *
 * The outer element (the outer `<nav>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="navigation-menu"]` or the `empty-tortilla-navigation-menu` tag.
 * @part list - The `<div role="list">` containing all items
 */
@Component({
  tag: 'empty-tortilla-navigation-menu',
  shadow: false,
})
export class EmptyTortillaNavigationMenu {
  @Element() host!: HTMLElement;

  // --- Behavior ---

  /** The open item's `value`, `null` when every item is closed. See "Open item". */
  @Prop({ mutable: true }) value?: string | null;

  /** The item open at load when `value` is unset. */
  @Prop() defaultValue?: string | null;

  /**
   * The direction of the bar: the arrow keys that move along it, and whether hovering opens
   * the items (`horizontal` only; a `vertical` menu opens its sections on click and the keys).
   */
  @Prop() orientation: 'horizontal' | 'vertical' = 'horizontal';

  /**
   * Delay in ms before a submenu opens on hover (when no item is currently open).
   * When an item is already open, sibling items open instantly. Horizontal only.
   */
  @Prop() delayDuration: number = 200;

  /**
   * How long (ms) after closing an item the delay-skip grace period remains active.
   * Within this window, hovering another item opens it instantly. Horizontal only.
   */
  @Prop() skipDelayDuration: number = 300;

  // --- Accessibility ---

  /** Accessible name for the `<nav>` landmark. A host `aria-label` moves here. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the landmark. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<nav>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<ul>` list. */
  @Prop() listClass?: string;

  // --- State ---

  /** The open item's value. */
  private get _openValue(): string | null {
    return this.value ?? null;
  }

  /** Set while this component writes `value` itself, so the watcher tells it from a script write. */
  private _writing = false;

  // --- Events ---

  /**
   * Fires when the user opens, closes or switches an item, with the open item's `value` (`null`
   * when every item is closed). Cancelable: the item then goes back.
   */
  @Event({ bubbles: true, composed: true, cancelable: true })
  emptyTortillaNavigationMenuChange!: EventEmitter<string | null>;

  // --- Timers ---

  private _openTimer?: ReturnType<typeof setTimeout>;
  private _closeTimer?: ReturnType<typeof setTimeout>;
  private _skipDelayTimer?: ReturnType<typeof setTimeout>;
  private _hasRecentClose = false;
  private _openedByClick = false;
  private _removeOutside: (() => void) | null = null;
  private _removeEscape: (() => void) | null = null;

  // --- Watchers ---

  @Watch('value')
  onValuePropChange() {
    if (!this._writing) {
      // A write from script ends any click lock.
      this._openedByClick = false;
      this._removeOutsideClickHandler();
    }
    this._onOpenValueChanged();
  }

  // --- Lifecycle ---

  componentWillLoad() {
    if (this.value === undefined) this.value = this.defaultValue ?? null;
    // A name on the role-less host moves to the <nav>; each value is read before its attribute
    // goes, since removing it resets the prop.
    const label = this.ariaLabel ?? this.host.getAttribute('aria-label');
    const labelledby = this.ariaLabelledby ?? this.host.getAttribute('aria-labelledby');
    this.host.removeAttribute('aria-label');
    this.host.removeAttribute('aria-labelledby');
    if (label) this.ariaLabel = label;
    if (labelledby) this.ariaLabelledby = labelledby;
    // Before the items' first render: an item renders once the menu has, so the open one
    // paints open.
    this._syncItems();
  }

  componentDidLoad() {
    this._onOpenValueChanged();
  }

  componentDidRender() {
    this._syncItems();
  }

  connectedCallback() {
    // After a DOM move: a panel open across it can still be closed by Escape or an outside press.
    if (this._openValue === null) return;
    this._attachEscapeHandler();
    if (this._openedByClick) this._attachOutsideClickHandler();
  }

  disconnectedCallback() {
    // reconnect: the hover timers are transient and start again on the next hover.
    clearTimeout(this._openTimer);
    clearTimeout(this._closeTimer);
    clearTimeout(this._skipDelayTimer);
    this._hasRecentClose = false;

    // connectedCallback re-attaches these while an item is open.
    this._detachOutside();
    this._detachEscape();
  }

  // --- Public API ---

  /** Opens the item with this `value`. Fires no event. */
  @Method()
  async show(value: string) {
    this._setFromScript(value);
  }

  /** Closes the open item. Fires no event. */
  @Method()
  async hide() {
    this._setFromScript(null);
  }

  // --- Private ---

  private _getItems(): NavItemEl[] {
    return Array.from(this.host.querySelectorAll<NavItemEl>('empty-tortilla-navigation-menu-item'));
  }

  /**
   * Each enabled item's stop on the bar: an expandable item's trigger button, or the first
   * focusable control (the link) of a plain item's trigger.
   */
  private _getEnabledTriggers(): HTMLElement[] {
    return this._getItems()
      .filter((item) => !item.disabled && !item.hasAttribute('disabled'))
      .map((item) => {
        const button = item.querySelector<HTMLElement>(TRIGGER_BTN);
        if (button) return button;
        const plain = item.querySelector<HTMLElement>(PLAIN_TRIGGER);
        return plain ? (getFocusableElements(plain)[0] ?? null) : null;
      })
      .filter((el): el is HTMLElement => el !== null);
  }

  /**
   * A user's open, close or switch: writes `value` and fires the cancelable Change. Returns
   * whether `val` is now the open item.
   */
  private _applyOpenValue(val: string | null): boolean {
    const previous = this._openValue;
    if (previous === val) return true;
    this._writing = true;
    try {
      this.value = val;
      if (!this.emptyTortillaNavigationMenuChange.emit(val).defaultPrevented) return true;
      this.value = previous;
      return false;
    } finally {
      this._writing = false;
    }
  }

  /** `show()`, `hide()`: no event. */
  private _setFromScript(val: string | null) {
    this._openedByClick = false;
    this._removeOutsideClickHandler();
    this._writing = true;
    try {
      this.value = val;
    } finally {
      this._writing = false;
    }
  }

  /** The items and the document handlers follow the open value. */
  private _onOpenValueChanged() {
    if (this._openValue === null) this._removeEscapeHandler();
    else this._attachEscapeHandler();
    this._syncItems();
  }

  private _syncItems() {
    this._getItems().forEach((item) => {
      const itemVal = item.getAttribute('value') ?? item.value;
      const shouldBeOpen = itemVal === this._openValue;
      if (item.open !== shouldBeOpen) {
        item.open = shouldBeOpen;
      }
    });
  }

  private _attachOutsideClickHandler() {
    this._removeOutsideClickHandler();
    this._removeOutside = onPointerDownOutside(this.host, () => {
      this._openedByClick = false;
      this._removeOutsideClickHandler();
      this._applyOpenValue(null);
      this._hasRecentClose = true;
      clearTimeout(this._skipDelayTimer);
      this._skipDelayTimer = setTimeout(() => {
        this._hasRecentClose = false;
      }, this.skipDelayDuration ?? 300);
    });
  }

  private _removeOutsideClickHandler() {
    this._detachOutside();
  }

  private _detachOutside() {
    this._removeOutside?.();
    this._removeOutside = null;
  }

  private _scheduleOpen(value: string) {
    // Hover is a no-op while a submenu is click-locked.
    if (this._openedByClick) return;
    clearTimeout(this._closeTimer);
    clearTimeout(this._openTimer);
    const delay =
      this._openValue !== null || this._hasRecentClose ? 0 : (this.delayDuration ?? 200);
    this._openTimer = setTimeout(() => {
      if (this._openValue !== value) {
        // Switching to a new item via hover — clear click-open tracking
        this._openedByClick = false;
      }
      this._applyOpenValue(value);
    }, delay);
  }

  /** Whether keyboard focus is inside the open item's panel (or on its trigger). */
  private _focusInOpenItem(): boolean {
    if (this._openValue === null) return false;
    const item = this.host.querySelector<HTMLElement>(
      `empty-tortilla-navigation-menu-item[value=${quoteSelectorValue(this._openValue)}]`,
    );
    const content = item?.querySelector<HTMLElement>('[data-part="content"]');
    return !!content && containsDeep(content, getActiveElement());
  }

  /**
   * Escape while a submenu is open and focus is not in the navigation (a hover-opened panel
   * over the page while the user works elsewhere): close without moving focus. Inside the
   * navigation the host's own handler closes and returns focus to the trigger.
   */
  private _attachEscapeHandler() {
    if (this._removeEscape || typeof document === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || this._openValue === null) return;
      if (containsDeep(this.host, getActiveElement())) return;
      e.preventDefault();
      this._closeWithoutFocus();
    };
    document.addEventListener('keydown', onKey);
    this._removeEscape = () => document.removeEventListener('keydown', onKey);
  }

  private _removeEscapeHandler() {
    this._detachEscape();
  }

  private _detachEscape() {
    this._removeEscape?.();
    this._removeEscape = null;
  }

  /** Closes the open item where focus is not the menu's to move. */
  private _closeWithoutFocus() {
    clearTimeout(this._openTimer);
    clearTimeout(this._closeTimer);
    this._openedByClick = false;
    this._removeOutsideClickHandler();
    this._applyOpenValue(null);
  }

  /**
   * Focus leaving the navigation closes the open submenu: a keyboard-opened, click-locked panel
   * would otherwise stay over whatever is focused next (WCAG 2.4.11). Only a move to another
   * element counts, as in dropdown-menu: focus dropped with no new target (a click on plain
   * text in the panel, switching windows) keeps it — the outside press and the pointer leaving
   * cover those.
   */
  @Listen('focusout')
  handleFocusOut(e: FocusEvent) {
    if (this._openValue === null) return;
    const next = e.relatedTarget as Node | null;
    if (!next || containsDeep(this.host, next)) return;
    this._closeWithoutFocus();
  }

  private _scheduleClose() {
    // Mouse-leave is a no-op while a submenu is click-locked, or while keyboard focus is in it:
    // closing would hide the focused element and drop focus to the body. A panel held open by
    // focus then closes on a press outside, as a click-locked one does — a click on plain text
    // drops focus with no new target, which the focusout check leaves alone.
    if (this._openedByClick) return;
    if (this._focusInOpenItem()) {
      if (!this._removeOutside) this._attachOutsideClickHandler();
      return;
    }
    clearTimeout(this._openTimer);
    this._closeTimer = setTimeout(() => {
      if (this._focusInOpenItem()) {
        if (!this._removeOutside) this._attachOutsideClickHandler();
        return;
      }
      this._removeOutsideClickHandler();
      this._openedByClick = false;
      this._applyOpenValue(null);
      this._hasRecentClose = true;
      clearTimeout(this._skipDelayTimer);
      this._skipDelayTimer = setTimeout(() => {
        this._hasRecentClose = false;
      }, this.skipDelayDuration ?? 300);
    }, 100);
  }

  // --- Internal events from navigation-menu-item ---

  @Listen('emptyTortillaNavigationMenuItemEnter')
  handleItemEnter(e: CustomEvent<{ value: string }>) {
    e.stopPropagation();
    if (this._opensOnHover()) this._scheduleOpen(e.detail.value);
  }

  @Listen('emptyTortillaNavigationMenuItemLeave')
  handleItemLeave(e: CustomEvent<void>) {
    e.stopPropagation();
    if (this._opensOnHover()) this._scheduleClose();
  }

  /**
   * Whether the pointer opens and closes the items: not in a vertical menu, whose panels open
   * inline and would push the triggers below away from a pointer moving down the list.
   */
  private _opensOnHover(): boolean {
    return (this.orientation || 'horizontal') !== 'vertical';
  }

  @Listen('emptyTortillaNavigationMenuItemActivate')
  handleItemActivate(e: CustomEvent<{ value: string }>) {
    e.stopPropagation();
    clearTimeout(this._openTimer);
    clearTimeout(this._closeTimer);
    const value = e.detail.value;
    // Only toggle-to-close when the item was explicitly opened by a previous click.
    // If it was hover-opened first, treat this click as "confirm open" to avoid the
    // race condition where mouse movement triggers hover-open right before the click.
    const shouldClose = this._openValue === value && this._openedByClick;
    if (shouldClose) {
      this._openedByClick = false;
      this._removeOutsideClickHandler();
      this._applyOpenValue(null);
    } else {
      if (!this._applyOpenValue(value)) return;
      this._openedByClick = true;
      this._attachOutsideClickHandler();
    }
  }

  // --- Keyboard ---

  @Listen('keydown')
  handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      if (this._openValue !== null) {
        event.preventDefault();
        const openItem = this.host.querySelector<HTMLElement>(
          `empty-tortilla-navigation-menu-item[value=${quoteSelectorValue(this._openValue)}]`,
        );
        this._openedByClick = false;
        this._removeOutsideClickHandler();
        this._applyOpenValue(null);
        openItem?.querySelector<HTMLButtonElement>(TRIGGER_BTN)?.focus();
      }
      return;
    }

    const target = event.target as HTMLElement;
    const triggers = this._getEnabledTriggers();
    const activeTrigger = triggers.find((t) => t === target || t.contains(target));
    if (!activeTrigger) return;
    // Alt+ArrowLeft is Back; Ctrl/Cmd with an arrow, Home or End is the browser's.
    if (hasModifier(event)) return;

    const orientation = this.orientation || 'horizontal';
    // Inline arrows swap under RTL; the block axis never reverses.
    const { prevKey, nextKey } = inlineArrowKeys(
      this.host,
      orientation === 'horizontal' ? 'horizontal' : 'vertical',
    );
    // A vertical menu opens its submenu along the inline axis, so that key mirrors too — in
    // RTL a submenu opens to the left of its trigger, and ArrowLeft is what should enter it.
    const intoContentKey =
      orientation === 'horizontal' ? 'ArrowDown' : inlineArrowKeys(this.host, 'horizontal').nextKey;

    const currentIdx = triggers.indexOf(activeTrigger);

    switch (event.key) {
      case prevKey: {
        event.preventDefault();
        const prev = currentIdx > 0 ? triggers[currentIdx - 1] : triggers[triggers.length - 1];
        prev?.focus();
        break;
      }
      case nextKey: {
        event.preventDefault();
        const next = currentIdx < triggers.length - 1 ? triggers[currentIdx + 1] : triggers[0];
        next?.focus();
        break;
      }
      case intoContentKey: {
        if (this._openValue) {
          event.preventDefault();
          const openItem = this.host.querySelector<HTMLElement>(
            `empty-tortilla-navigation-menu-item[value=${quoteSelectorValue(this._openValue)}]`,
          );
          const content = openItem?.querySelector<HTMLElement>('[data-part="content"]');
          if (content) getFocusableElements(content)[0]?.focus();
        }
        break;
      }
      case 'Home': {
        event.preventDefault();
        triggers[0]?.focus();
        break;
      }
      case 'End': {
        event.preventDefault();
        triggers[triggers.length - 1]?.focus();
        break;
      }
    }
  }

  render() {
    const orientation = this.orientation || 'horizontal';

    return (
      <nav
        data-empty-tortilla-component-name="navigation-menu"
        data-orientation={orientation}
        class={this.outerClass}
        aria-label={this.ariaLabel ?? undefined}
        aria-labelledby={this.ariaLabelledby}
      >
        <div data-part="list" role="list" class={this.listClass}>
          <slot />
        </div>
      </nav>
    );
  }
}
