import { Component, Element, Event, EventEmitter, Listen, Prop, Watch, h } from '@stencil/core';
import { inlineArrowKeys } from '../../../utils/direction';
import { hasModifier } from '../../../utils/keys';
import { applyRovingTabindex, nextRovingIndex } from '../../../utils/roving-focus';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { adoptHostAria, commitChange } from '../../../utils/form-control';

interface MenuEl extends HTMLElement {
  value?: string;
  open?: boolean;
  disabled?: boolean;
}

/**
 * `empty-tortilla-menubar` — headless menubar: a `role="menubar"` row of
 * `empty-tortilla-menubar-menu` triggers, each opening a menu of `empty-tortilla-menu-item`s.
 *
 * ```html
 * <empty-tortilla-menubar aria-label="Main">
 *   <empty-tortilla-menubar-menu value="file" trigger-text="File">
 *     <empty-tortilla-menu-item value="new">New</empty-tortilla-menu-item>
 *   </empty-tortilla-menubar-menu>
 * </empty-tortilla-menubar>
 * ```
 *
 * Owns which menu is open — one at a time, its `value` — and the inline arrow keys between triggers
 * (swapped under RTL). Each menu is `empty-tortilla-menubar-menu`, a `role="menuitem"` trigger
 * over `empty-tortilla-dropdown-menu`; the positioned panel, outside-click and Escape dismissal
 * and what happens inside an open menu are that composition's.
 *
 * ## Open menu
 * `value` is the open menu's `value`, `null` when every menu is closed. Opening or closing a
 * menu (a click, a key, an outside click, choosing an item) writes it and fires
 * `emptyTortillaMenubarChange` with the new value; cancel that event and the menu goes back.
 * `defaultValue` opens a menu at load when `value` is unset. Writing `value` from script opens
 * or closes the menus and fires nothing.
 *
 * ## Keyboard
 * One Tab stop for the whole bar (roving tabindex, the APG menubar pattern): the trigger last
 * focused — initially the first enabled one — carries `tabindex="0"`, the rest `-1`.
 * `ArrowLeft`/`ArrowRight` move between triggers and wrap, `Home`/`End` jump; while a menu is
 * open, moving to another trigger opens that menu instead. A disabled menu is skipped, from a
 * trigger and from inside an open menu alike. With Alt, Ctrl or Meta held the keys are the
 * browser's (Alt+ArrowLeft is Back).
 *
 * ## Slots
 * - (default) — `empty-tortilla-menubar-menu` elements
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `listClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="menubar"]`, `[data-part="list"]`
 *
 * The outer element (outer `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="menubar"]` or the `empty-tortilla-menubar` tag.
 * @part list - The `<div role="menubar">`
 */
@Component({
  tag: 'empty-tortilla-menubar',
  shadow: false,
})
export class EmptyTortillaMenubar {
  @Element() host!: HTMLElement;

  /** The open menu's `value`, `null` when every menu is closed. See "Open menu". */
  @Prop({ mutable: true }) value?: string | null;

  /** The menu open at load when `value` is unset. */
  @Prop() defaultValue?: string | null;

  /** Accessible name for the menubar. A host `aria-label` moves here. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the menubar. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `role="menubar"` list. */
  @Prop() listClass?: string;

  /**
   * Fires when the user opens, closes or switches a menu, with the open menu's `value` (`null`
   * when every menu is closed). Cancelable: the menus then go back.
   */
  @Event({ bubbles: true, composed: true, cancelable: true })
  emptyTortillaMenubarChange!: EventEmitter<string | null>;

  /** Fires when an item in any menu is selected, with its `value`. */
  @Event({ bubbles: true, composed: true })
  emptyTortillaMenubarSelect!: EventEmitter<{ value: string }>;

  /** The open menu's value. */
  private get _openValue(): string | null {
    return this.value ?? null;
  }

  componentWillLoad() {
    if (this.value === undefined) this.value = this.defaultValue ?? null;
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
    // Before the menus' first render: a menu renders once the menubar has, so the open one
    // loads open rather than opening after load.
    this._syncMenus();
  }

  /** A write from script, or a prevented Change putting the value back: the menus follow. */
  @Watch('value')
  onValueChange() {
    this._syncMenus();
  }

  private _getAllMenus(): MenuEl[] {
    return Array.from(this.host.querySelectorAll<MenuEl>('empty-tortilla-menubar-menu'));
  }

  private _getTriggers(): HTMLButtonElement[] {
    return this._getAllMenus()
      .filter((m) => !m.disabled && !m.hasAttribute('disabled'))
      .map((m) => m.querySelector<HTMLButtonElement>('button[data-part="trigger-button"]'))
      .filter((b): b is HTMLButtonElement => b !== null);
  }

  /** A user's open, close or switch: writes `value` and fires the cancelable Change. */
  private _applyOpenValue(val: string | null) {
    const previous = this._openValue;
    if (previous === val) return;
    const stood = commitChange(
      this.emptyTortillaMenubarChange,
      val,
      previous,
      (v) => (this.value = v),
    );
    this._syncMenus();
    // Prevented: a menu's dropdown that opened or closed by itself (a click on its trigger, an
    // outside press) is put back to the menubar's state once it has settled.
    if (!stood) queueMicrotask(() => this._resyncDropdowns());
  }

  private _resyncDropdowns() {
    this._getAllMenus().forEach((menu) => {
      const dropdown = menu.querySelector<
        HTMLElement & { open?: boolean; show?: () => Promise<void>; hide?: () => Promise<void> }
      >('empty-tortilla-dropdown-menu');
      if (!dropdown || dropdown.open === !!menu.open) return;
      void (menu.open ? dropdown.show?.() : dropdown.hide?.());
    });
  }

  private _syncMenus() {
    this._getAllMenus().forEach((menu) => {
      const menuVal = menu.getAttribute('value') ?? menu.value;
      const shouldBeOpen = menuVal === this._openValue;
      if (menu.open !== shouldBeOpen) menu.open = shouldBeOpen;
    });
  }

  @Listen('emptyTortillaMenubarMenuActivate')
  handleMenuActivate(e: CustomEvent<{ value: string }>) {
    e.stopPropagation();
    const { value } = e.detail;
    // An outside click or Escape closes through the open menu's own composed dropdown, which
    // reports back as this same toggle intent — so the menubar never needs a dismiss handler.
    this._applyOpenValue(this._openValue === value ? null : value);
  }

  @Listen('emptyTortillaMenubarMenuNav')
  handleMenuNav(e: CustomEvent<{ value: string; direction: 'next' | 'prev' }>) {
    e.stopPropagation();
    const { value, direction } = e.detail;
    // Enabled menus only, as `_getTriggers` — plus the one the move starts from.
    const valueOf = (m: MenuEl) => m.getAttribute('value') ?? m.value;
    const menus = this._getAllMenus().filter(
      (m) => (!m.disabled && !m.hasAttribute('disabled')) || valueOf(m) === value,
    );
    const idx = menus.findIndex((m) => valueOf(m) === value);
    if (idx === -1) return;

    const nextIdx =
      direction === 'next' ? (idx + 1) % menus.length : (idx - 1 + menus.length) % menus.length;
    const nextMenu = menus[nextIdx];
    const nextVal = nextMenu?.getAttribute('value') ?? nextMenu?.value;

    this._applyOpenValue(nextVal ?? null);

    nextMenu?.querySelector<HTMLButtonElement>('button[data-part="trigger-button"]')?.focus();
  }

  @Listen('emptyTortillaMenubarMenuItemSelect')
  handleItemSelect(e: CustomEvent<{ value: string }>) {
    e.stopPropagation();
    this._applyOpenValue(null);
    this.emptyTortillaMenubarSelect.emit({ value: e.detail.value });
  }

  @Listen('keydown')
  handleKeyDown(e: KeyboardEvent) {
    const activeTrigger = (e.target as HTMLElement).closest<HTMLButtonElement>(
      'button[data-part="trigger-button"]',
    );
    if (!activeTrigger) return;

    if (e.key === 'Escape') {
      if (this._openValue !== null) {
        e.preventDefault();
        this._applyOpenValue(null);
      }
      return;
    }

    // Alt+ArrowLeft is Back; Ctrl/Cmd with an arrow, Home or End is the browser's.
    if (hasModifier(e)) return;

    const triggers = this._getTriggers();
    const idx = triggers.indexOf(activeTrigger);
    if (idx === -1) return;

    // The inline arrows swap under RTL: the trigger visually to the right is the *previous*
    // one along the inline axis. `inlineArrowKeys` hands back the already-mirrored pair.
    const next = nextRovingIndex(
      idx,
      e.key,
      triggers.length,
      inlineArrowKeys(this.host, 'horizontal'),
    );
    if (next === null) return;
    e.preventDefault();

    const target = triggers[next];
    // With a menu open, moving along the bar opens the menu under the new trigger instead.
    if (this._openValue !== null) {
      const menu = this._getAllMenus().find((m) => m.contains(target));
      const v = menu?.getAttribute('value') ?? menu?.value;
      if (v) this._applyOpenValue(v);
    }
    target.focus();
  }

  // --- Roving tabindex ---

  /** The trigger that holds the bar's single Tab stop. */
  private _rovingTrigger: HTMLButtonElement | null = null;

  componentDidLoad() {
    this._syncMenus();
    this._syncRoving();
    this._wiring.start();
  }

  connectedCallback() {
    if (this._wiring.resume()) this._syncRoving();
  }

  disconnectedCallback() {
    this._wiring.stop();
  }

  /** The `role="menubar"` box the menus belong in. */
  private _listEl?: HTMLElement;

  /**
   * A child's own prop change (a menu disabled while no document is open) re-renders only that
   * child, so this component's componentDidRender never runs for it: the roving stop is
   * re-synced from an observer instead. A menu appended after load is adopted into the
   * `role="menubar"` box first. Re-attached after a DOM move.
   */
  private _wiring = whileConnected(() =>
    observeChildren(
      this.host,
      () => {
        adoptStrays(this.host, this._listEl, { accept: (c) => !c.hasAttribute('slot') });
        this._syncRoving();
      },
      { subtree: true, attributeFilter: ['disabled'] },
    ),
  );

  componentDidRender() {
    this._syncRoving();
  }

  /**
   * One Tab stop across the triggers: the one last focused, else the first enabled. Re-applied
   * after every render and from the child observer, so a trigger that appears, or a menu that
   * is disabled later, is covered.
   */
  private _syncRoving() {
    const menus = this._getAllMenus();
    const pairs = menus
      .map((m) => ({
        menu: m,
        trigger: m.querySelector<HTMLButtonElement>('button[data-part="trigger-button"]'),
      }))
      .filter((p): p is { menu: MenuEl; trigger: HTMLButtonElement } => p.trigger !== null);
    const triggers = pairs.map((p) => p.trigger);
    const index = this._rovingTrigger ? triggers.indexOf(this._rovingTrigger) : -1;
    applyRovingTabindex(
      triggers,
      index,
      (_, i) => !pairs[i].menu.disabled && !pairs[i].menu.hasAttribute('disabled'),
    );
  }

  @Listen('focusin')
  handleFocusIn(e: FocusEvent) {
    const trigger = (e.target as HTMLElement | null)?.closest?.(
      'button[data-part="trigger-button"]',
    ) as HTMLButtonElement | null;
    if (!trigger || !this.host.contains(trigger) || trigger === this._rovingTrigger) return;
    this._rovingTrigger = trigger;
    this._syncRoving();
  }

  render() {
    return (
      <div data-empty-tortilla-component-name="menubar" class={this.outerClass}>
        <div
          data-part="list"
          role="menubar"
          aria-label={this.ariaLabel ?? undefined}
          aria-labelledby={this.ariaLabelledby}
          class={this.listClass}
          ref={(el) => (this._listEl = el as HTMLElement)}
        >
          <slot />
        </div>
      </div>
    );
  }
}
