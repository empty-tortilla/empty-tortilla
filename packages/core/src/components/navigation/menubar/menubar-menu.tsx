import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import { logicalArrowKey } from '../../../utils/direction';
import { hasModifier } from '../../../utils/keys';

type DropdownEl = HTMLElement & { show?: () => Promise<void> };
type MenuEl = HTMLElement & { focusFirst?: () => Promise<void> };

/**
 * `empty-tortilla-menubar-menu` — one top-level menu of `empty-tortilla-menubar`: a
 * `role="menuitem"` trigger button and the menu it opens.
 *
 * ## Composition
 * The trigger-plus-floating-menu pair is `empty-tortilla-dropdown-menu` — its composed
 * `empty-tortilla-popover` positions the panel, dismisses it on an outside click or Escape and
 * returns focus to the trigger; its composed `empty-tortilla-menu` owns roving focus,
 * `Home`/`End` and type-ahead. This component supplies the `role="menuitem"` trigger in the
 * dropdown's `trigger` slot, opens with `focusOnOpen="none"` (a pointer click never moves
 * focus), and relays what the menubar owns: which menu is open, the move to a neighbouring menu
 * on `ArrowLeft`/`ArrowRight` (swapped under RTL), and item selection. `Enter` and `Space` on
 * the trigger open the menu with focus on its first item (APG Menubar), as `ArrowDown` does.
 * A disabled menu never opens.
 *
 * ## Slots
 * - `trigger` — trigger content; falls back to the `triggerText` prop
 * - (default) — `empty-tortilla-menu-item` elements
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `triggerButtonClass`, `panelClass`, `menuClass`, `itemClass`
 * - **CSS**: target `[data-part="trigger-button"]`, then the composed dropdown's
 *   `[data-part="panel"]` and its menu's `[data-empty-tortilla-component-name="menu"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="menubar-menu"][data-state="open"|"closed"]`
 *
 * The outer element (outer `<div role="presentation">`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="menubar-menu"]` or the `empty-tortilla-menubar-menu` tag.
 * @part trigger-button - The trigger `<button role="menuitem">` (inside the composed popover's own `trigger` wrapper)
 */
@Component({
  tag: 'empty-tortilla-menubar-menu',
  shadow: false,
})
export class EmptyTortillaMenubarMenu {
  @Element() host!: HTMLElement;

  /** Unique value identifying this menu within the menubar. */
  @Prop() value!: string;

  /** Fallback trigger text when the `trigger` slot is empty. */
  @Prop() triggerText?: string;

  /** Disables the trigger. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Whether this menu is open. Set by the parent menubar. */
  @Prop({ mutable: true, reflect: true }) open: boolean = false;

  /** CSS positioning strategy for the panel — see `empty-tortilla-popover`'s `strategy`. */
  @Prop() strategy?: 'absolute' | 'fixed';

  /** Inline `z-index` for the panel — see `empty-tortilla-popover`'s `zIndex`. */
  @Prop() zIndex?: number;

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the trigger `<button>` (the `trigger-button` part). */
  @Prop() triggerButtonClass?: string;

  /** CSS class(es) on the floating panel (the composed popover's `panel` part). */
  @Prop() panelClass?: string;

  /** CSS class(es) on the composed menu. */
  @Prop() menuClass?: string;

  /** CSS class(es) written onto every item. */
  @Prop() itemClass?: string;

  /** @internal Consumed by the parent menubar: the trigger was activated (toggle intent). */
  @Event({ bubbles: true, composed: true })
  emptyTortillaMenubarMenuActivate!: EventEmitter<{ value: string }>;

  /** @internal Consumed by the parent menubar: move to the neighbouring menu. */
  @Event({ bubbles: true, composed: true })
  emptyTortillaMenubarMenuNav!: EventEmitter<{ value: string; direction: 'next' | 'prev' }>;

  /** @internal Consumed by the parent menubar: an item of this menu was selected. */
  @Event({ bubbles: true, composed: true })
  emptyTortillaMenubarMenuItemSelect!: EventEmitter<{ value: string }>;

  @State() private _isOpen: boolean = false;

  componentWillLoad() {
    this._isOpen = this.open || false;
    this.host.setAttribute('data-state', this._isOpen ? 'open' : 'closed');
  }

  @Watch('open')
  onOpenChange(open: boolean) {
    this._isOpen = open;
    this.host.setAttribute('data-state', open ? 'open' : 'closed');
  }

  /**
   * The composed dropdown reports every open/close it decided on its own — a trigger click,
   * `ArrowDown` on the trigger, an outside click, Escape. Each is relayed to the menubar as
   * a toggle intent, which stays the single owner of which menu is open; a change the menubar
   * made itself (setting `open`) never comes back through here, because the dropdown emits
   * only when its state actually changes.
   */
  private _handleOpenChange = (e: CustomEvent<void>) => {
    e.stopPropagation();
    if ((e.type === 'emptyTortillaDropdownMenuOpen') === this._isOpen) return;
    this.emptyTortillaMenubarMenuActivate.emit({ value: this.value });
  };

  /** The composed dropdown's public select, stopped here and relayed to the menubar as internal. */
  private _handleSelect = (e: CustomEvent<{ value: string }>) => {
    e.stopPropagation();
    this.emptyTortillaMenubarMenuItemSelect.emit({ value: e.detail.value });
  };

  /**
   * Only what crosses menus is handled here: the inline arrows inside an open menu move to the
   * neighbouring menu (normalised so this reads as LTR — the item visually to the right is the
   * *previous* one under RTL). Vertical movement, Home/End, type-ahead and Escape are the
   * composed menu's and popover's.
   */
  private _handleKeyDown = (e: KeyboardEvent) => {
    // Alt+ArrowLeft is Back; the browser's shortcuts stay the browser's.
    if (hasModifier(e)) return;
    if (!(e.target as HTMLElement | null)?.closest?.('empty-tortilla-menu')) return;
    switch (logicalArrowKey(e.key, this.host)) {
      case 'ArrowLeft':
        e.preventDefault();
        this.emptyTortillaMenubarMenuNav.emit({ value: this.value, direction: 'prev' });
        break;
      case 'ArrowRight':
        e.preventDefault();
        this.emptyTortillaMenubarMenuNav.emit({ value: this.value, direction: 'next' });
        break;
    }
  };

  /**
   * A keyboard activation of the trigger opens the menu *with focus in it* — the click path
   * (`focusOnOpen="none"`) is for the pointer. The key is taken before it becomes a click; Space
   * is held on keyup too, where Firefox would click.
   */
  private _handleTriggerKeyDown = (e: KeyboardEvent) => {
    if ((e.key !== 'Enter' && e.key !== ' ') || hasModifier(e) || this.disabled) return;
    e.preventDefault();
    if (this._isOpen) {
      void this.host.querySelector<MenuEl>('empty-tortilla-menu')?.focusFirst?.();
      return;
    }
    // `show()` opens with focus on the first item; its open event reaches the menubar through
    // `_handleOpenChange`, as any other open does.
    void this.host.querySelector<DropdownEl>('empty-tortilla-dropdown-menu')?.show?.();
  };

  private _handleTriggerKeyUp = (e: KeyboardEvent) => {
    if (e.key === ' ') e.preventDefault();
  };

  render() {
    const open = this._isOpen;
    const disabled = this.disabled || false;
    const state = open ? 'open' : 'closed';

    return (
      <div
        data-empty-tortilla-component-name="menubar-menu"
        role="presentation"
        data-state={state}
        class={this.outerClass}
        onKeyDown={this._handleKeyDown}
      >
        <empty-tortilla-dropdown-menu
          open={open}
          disabled={disabled}
          focusOnOpen="none"
          strategy={this.strategy}
          zIndex={this.zIndex}
          panelClass={this.panelClass}
          menuClass={this.menuClass}
          itemClass={this.itemClass}
          onEmptyTortillaDropdownMenuOpen={this._handleOpenChange}
          onEmptyTortillaDropdownMenuClose={this._handleOpenChange}
          onEmptyTortillaDropdownMenuSelect={this._handleSelect}
        >
          {/* The dropdown's popover writes aria-expanded/aria-controls onto this button. */}
          <button
            slot="trigger"
            data-part="trigger-button"
            type="button"
            role="menuitem"
            aria-haspopup="menu"
            disabled={disabled || undefined}
            class={this.triggerButtonClass}
            onKeyDown={this._handleTriggerKeyDown}
            onKeyUp={this._handleTriggerKeyUp}
          >
            {this.triggerText}
            <slot name="trigger" />
          </button>
          <slot />
        </empty-tortilla-dropdown-menu>
      </div>
    );
  }
}
