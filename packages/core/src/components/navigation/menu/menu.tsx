import {
  Component,
  Element,
  Event,
  EventEmitter,
  Listen,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { inlineArrowKeys } from '../../../utils/direction';
import { applyRovingTabindex, nextRovingIndex } from '../../../utils/roving-focus';
import { createTypeahead, isTypeaheadKey } from '../../../utils/typeahead';
import { hasModifier } from '../../../utils/keys';
import { adoptHostAria } from '../../../utils/form-control';

type RadioItemEl = HTMLElement & { type?: string; checked?: boolean };

/**
 * `empty-tortilla-menu` — headless menu: the WAI-ARIA APG menu pattern on its own.
 *
 * Place `empty-tortilla-menu-item` elements (and `empty-tortilla-separator decorative={false}`
 * for dividers) in the default slot. This is the list of actions itself — where it appears is
 * the composer's business: `empty-tortilla-dropdown-menu` puts it under a button,
 * `empty-tortilla-context-menu` at the pointer, `empty-tortilla-menubar-menu` under a
 * menubar trigger.
 *
 * ## Keyboard
 * A single roving Tab stop among the enabled items. `ArrowDown`/`ArrowUp` (or the inline
 * arrows when `orientation="horizontal"`, swapped under RTL) move it and wrap; `Home`/`End`
 * and `PageUp`/`PageDown` jump to the edges; typing jumps to the next item whose label starts with the typed text
 * (its `label` part — text in the `icon` slot is not part of its name).
 * `Enter`/`Space` activate the focused item (handled by the item). Escape is deliberately
 * left to the composer: the menu does not know what dismissing it means.
 *
 * ## Radio groups
 * Checking a `menuitemradio` unchecks the other radios of its group (APG): the radios inside
 * the same `role="group"` element, or else the run of radios between two separators
 * (`empty-tortilla-separator` / `role="separator"`).
 *
 * ## Slots
 * - (default) — `empty-tortilla-menu-item` elements
 *
 * ## Styling
 * - **Tailwind**: use `outerClass` on the menu; `itemClass` on every item
 * - **CSS**: target `[data-empty-tortilla-component-name="menu"]`; each item is its own
 *   `empty-tortilla-menu-item` one level deeper
 * - **Orientation CSS**: `[data-orientation="vertical"|"horizontal"]`
 *
 * The outer element (the `<div role="menu">`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="menu"]` or the `empty-tortilla-menu` tag.
 */
@Component({
  tag: 'empty-tortilla-menu',
  shadow: false,
})
export class EmptyTortillaMenu {
  @Element() host!: HTMLElement;

  private _typeahead = createTypeahead();

  // --- Props ---

  /** Axis the items are laid out on; decides which arrow keys move between them. */
  @Prop() orientation: 'vertical' | 'horizontal' = 'vertical';

  /**
   * Accessible name for the menu. Give one, or point `ariaLabelledby` at the trigger. A host
   * `aria-label` moves here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /**
   * Id(s) of the element(s) that name the menu (usually its trigger). A host `aria-labelledby`
   * moves here.
   */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) written onto every item's own root (overrides each item's `outerClass`). */
  @Prop() itemClass?: string;

  // --- Events ---

  /** Fires when an item is activated, with its `value` (and `checked`, for toggle items). */
  @Event() emptyTortillaMenuSelect!: EventEmitter<{ value: string; checked?: boolean }>;

  // --- Internal state ---

  @State() private _activeIndex = -1;

  @Watch('itemClass')
  onItemClassChange() {
    this.syncItems();
  }

  // --- Lifecycle ---

  componentWillLoad() {
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  componentDidLoad() {
    this.syncItems();
    this._wiring.start();
  }

  connectedCallback() {
    if (this._wiring.resume()) this.syncItems();
  }

  disconnectedCallback() {
    this._wiring.stop();
    this._typeahead.clear();
  }

  /** The `role="menu"` box the items belong in. */
  private _menuEl?: HTMLElement;

  /**
   * Re-reads the items when they change; an item appended to the host after load is adopted
   * into the `role="menu"` box first (it would otherwise sit outside it until a later render).
   * Re-attached after a DOM move.
   */
  private _wiring = whileConnected(() =>
    observeChildren(
      this.host,
      () => {
        adoptStrays(this.host, this._menuEl);
        this.syncItems();
      },
      { subtree: true, attributeFilter: ['disabled', 'aria-disabled'] },
    ),
  );

  // --- Public API ---

  /** Moves focus to the first enabled item. */
  @Method()
  async focusFirst() {
    this.focusIndex(0);
  }

  /** Moves focus to the last enabled item. */
  @Method()
  async focusLast() {
    this.focusIndex(this.enabledItems().length - 1);
  }

  /** Moves focus to the enabled item at `index` (in enabled-item order). */
  @Method()
  async focusItem(index: number) {
    this.focusIndex(index);
  }

  // --- Items ---

  /** Every item's own rendered root, in DOM order — the element that takes focus. */
  private allItems(): HTMLElement[] {
    return Array.from(
      this.host.querySelectorAll<HTMLElement>('[data-empty-tortilla-component-name="menu-item"]'),
    );
  }

  private isEnabled(el: HTMLElement): boolean {
    return el.getAttribute('aria-disabled') !== 'true';
  }

  private enabledItems(): HTMLElement[] {
    return this.allItems().filter((el) => this.isEnabled(el));
  }

  /** Writes the roving tabindex and `itemClass` onto the items' own roots. */
  private syncItems() {
    const items = this.allItems();
    const enabled = items.filter((el) => this.isEnabled(el));
    const active = enabled[this._activeIndex];
    applyRovingTabindex(items, active ? items.indexOf(active) : -1, (el) => this.isEnabled(el));
    if (this.itemClass) items.forEach((el) => el.setAttribute('class', this.itemClass as string));
  }

  private focusIndex(index: number) {
    const enabled = this.enabledItems();
    if (enabled.length === 0) return;
    const clamped = Math.max(0, Math.min(enabled.length - 1, index));
    this._activeIndex = clamped;
    this.syncItems();
    enabled[clamped].focus();
  }

  private typeahead(char: string) {
    const enabled = this.enabledItems();
    const match = this._typeahead.next(
      char,
      // The label part is the item's name; an icon glyph or ligature in front of it is not.
      enabled.map(
        (el) => el.querySelector('[data-part="label"]')?.textContent ?? el.textContent ?? '',
      ),
      this._activeIndex,
    );
    if (match !== -1) this.focusIndex(match);
  }

  // --- Handlers ---

  /**
   * The item's own internal event, stopped here and re-emitted as this component's public one,
   * so a consumer listens in one place whatever composes the menu.
   */
  @Listen('emptyTortillaMenuItemSelect')
  handleItemSelect(e: CustomEvent<{ value: string; checked?: boolean }>) {
    e.stopPropagation();
    const item = (e.target as HTMLElement | null)?.closest?.<RadioItemEl>(
      'empty-tortilla-menu-item',
    );
    if (item && item.type === 'menuitemradio' && item.checked) this.uncheckSiblingRadios(item);
    this.emptyTortillaMenuSelect.emit(e.detail);
  }

  /**
   * The other radios of `item`'s group, unchecked: the items in its nearest `role="group"`
   * inside this menu, or else those between the separators on either side of it.
   */
  private uncheckSiblingRadios(item: RadioItemEl) {
    const group = item.parentElement?.closest('[role="group"]');
    const scope = group && this.host.contains(group) ? group : null;
    const isSeparator = (el: Element) =>
      el.tagName === 'EMPTY-TORTILLA-SEPARATOR' || el.getAttribute('role') === 'separator';
    const nodes = Array.from(
      this.host.querySelectorAll<HTMLElement>(
        'empty-tortilla-menu-item, empty-tortilla-separator, [role="separator"]',
      ),
    );
    let run: RadioItemEl[] = [];
    let mine: RadioItemEl[] | null = null;
    for (const el of nodes) {
      // An item inside another role="group" belongs to that group, not to this run.
      const elGroup = el.parentElement?.closest('[role="group"]');
      const inScope = scope ? elGroup === scope : !elGroup || !this.host.contains(elGroup);
      if (!inScope) continue;
      if (isSeparator(el)) {
        if (mine) break;
        run = [];
        continue;
      }
      if (el.tagName !== 'EMPTY-TORTILLA-MENU-ITEM') continue;
      run.push(el as RadioItemEl);
      if (el === item) mine = run;
    }
    for (const other of mine ?? []) {
      if (other !== item && other.type === 'menuitemradio' && other.checked) other.checked = false;
    }
  }

  /** Keeps the roving Tab stop on whichever item the user last focused, by any means. */
  private handleFocusIn = (e: FocusEvent) => {
    const root = (e.target as HTMLElement).closest<HTMLElement>(
      '[data-empty-tortilla-component-name="menu-item"]',
    );
    if (!root) return;
    const idx = this.enabledItems().indexOf(root);
    if (idx !== -1 && idx !== this._activeIndex) {
      this._activeIndex = idx;
      this.syncItems();
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const enabled = this.enabledItems();
    if (enabled.length === 0) return;
    // Alt+ArrowLeft is Back; Ctrl/Cmd with an arrow, Home, End or a letter is the browser's.
    if (hasModifier(e)) return;
    const keys = inlineArrowKeys(this.host, this.orientation || 'vertical');
    const next = nextRovingIndex(this._activeIndex, e.key, enabled.length, keys);
    if (next !== null) {
      e.preventDefault();
      this.focusIndex(next);
      return;
    }
    if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      this.focusIndex(e.key === 'PageUp' ? 0 : enabled.length - 1);
      return;
    }
    if (isTypeaheadKey(e)) this.typeahead(e.key);
  };

  render() {
    const orientation = this.orientation || 'vertical';

    return (
      <div
        data-empty-tortilla-component-name="menu"
        data-orientation={orientation}
        class={this.outerClass}
        role="menu"
        ref={(el) => (this._menuEl = el)}
        aria-orientation={orientation === 'horizontal' ? 'horizontal' : undefined}
        aria-label={this.ariaLabel ?? undefined}
        aria-labelledby={this.ariaLabelledby}
        onKeyDown={this.handleKeyDown}
        onFocusin={this.handleFocusIn}
      >
        <slot />
      </div>
    );
  }
}
