import { Component, Element, Event, EventEmitter, Prop, h } from '@stencil/core';
import { sanitizeHref } from '../../../utils/sanitize-href';

/**
 * `empty-tortilla-menu-item` — one action inside `empty-tortilla-menu`.
 *
 * Renders a `role="menuitem"` (or `menuitemcheckbox` / `menuitemradio`, via `type`) that
 * activates on click, Enter or Space and reports its `value` to the parent menu. With `href`
 * it renders a real `<a>`, so Enter navigates natively and the item still reports.
 *
 * The item is never in the Tab order on its own (`tabindex="-1"`): `empty-tortilla-menu`
 * moves a single Tab stop between its items, per the WAI-ARIA APG menu pattern.
 *
 * ## Slots
 * - `icon` — icon before the label
 * - (default) — the label
 * - `shortcut` — keyboard-shortcut hint after the label
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props (or the parent menu's `itemClass` for every item at once)
 * - **CSS**: target `[data-empty-tortilla-component-name="menu-item"]`, `[data-part="icon"|"label"|"shortcut"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="menu-item"][data-state="disabled"|"checked"|"default"]`
 *
 * The outer element (the `<div>` or `<a>` acting as the menu item) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="menu-item"]` or the `empty-tortilla-menu-item` tag.
 * @part icon - `<span>` wrapping the icon slot
 * @part label - `<span>` wrapping the default slot
 * @part shortcut - `<span>` wrapping the shortcut slot
 */
@Component({
  tag: 'empty-tortilla-menu-item',
  shadow: false,
})
export class EmptyTortillaMenuItem {
  @Element() host!: HTMLElement;

  /** The value reported when this item is activated. Required. */
  @Prop() value!: string;

  /** ARIA role: a plain action, a toggle, or one of a radio set. */
  @Prop() type: 'menuitem' | 'menuitemcheckbox' | 'menuitemradio' = 'menuitem';

  /** Checked state for `menuitemcheckbox` / `menuitemradio`. A checkbox item toggles it on activation. */
  @Prop({ mutable: true, reflect: true }) checked?: boolean;

  /** Disables this item: skipped by keyboard navigation, inert on click. */
  @Prop({ reflect: true }) disabled?: boolean;

  /**
   * Renders the item as an `<a href>` so activating it navigates. Passed through the same
   * `sanitizeHref` as `empty-tortilla-link`: a `javascript:` or otherwise unsafe URL renders a
   * plain item instead.
   */
  @Prop() href?: string;

  /** The `href` after sanitising — `undefined` for an unsafe or missing one. */
  private get safeHref(): string | undefined {
    return this.href ? sanitizeHref(this.href) : undefined;
  }

  // --- Class props ---

  /** CSS class(es) on the outer element. Overridden by the parent menu's `itemClass` when set. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the icon `<span>`. */
  @Prop() iconClass?: string;

  /** CSS class(es) on the shortcut `<span>`. */
  @Prop() shortcutClass?: string;

  /**
   * @internal Consumed by the parent `empty-tortilla-menu`, which stops it and emits its own
   * public `emptyTortillaMenuSelect`. Listen there, not here.
   */
  @Event({ bubbles: true, composed: true })
  emptyTortillaMenuItemSelect!: EventEmitter<{ value: string; checked?: boolean }>;

  private activate() {
    if (this.disabled) return;
    const type = this.type || 'menuitem';
    if (type === 'menuitemcheckbox') this.checked = !this.checked;
    else if (type === 'menuitemradio') this.checked = true;
    this.emptyTortillaMenuItemSelect.emit({
      value: this.value,
      checked: type === 'menuitem' ? undefined : !!this.checked,
    });
  }

  private handleClick = (e: MouseEvent) => {
    if (this.disabled) {
      e.preventDefault();
      return;
    }
    this.activate();
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    // A link's Enter is its own click — let the browser navigate and report through that
    // click. Everything else activates here.
    if (this.safeHref && e.key === 'Enter') return;
    e.preventDefault();
    if (this.safeHref) {
      (e.currentTarget as HTMLElement).click();
      return;
    }
    this.activate();
  };

  render() {
    const type = this.type || 'menuitem';
    const state = this.disabled ? 'disabled' : this.checked ? 'checked' : 'default';
    const href = this.safeHref;
    const Tag = href ? 'a' : 'div';

    return (
      <Tag
        data-empty-tortilla-component-name="menu-item"
        data-state={state}
        class={this.outerClass}
        role={type}
        href={href}
        aria-disabled={this.disabled ? 'true' : undefined}
        aria-checked={type === 'menuitem' ? undefined : this.checked ? 'true' : 'false'}
        tabIndex={-1}
        onClick={this.handleClick}
        onKeyDown={this.handleKeyDown}
      >
        <span data-part="icon" class={this.iconClass}>
          <slot name="icon" />
        </span>
        <span data-part="label">
          <slot />
        </span>
        <span data-part="shortcut" class={this.shortcutClass}>
          <slot name="shortcut" />
        </span>
      </Tag>
    );
  }
}
