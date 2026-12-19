import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import { hasSlotContent } from '../../../utils/slots';
import { observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';

function isCurrent(el: Element): boolean {
  const value = el.getAttribute('aria-current');
  return value !== null && value !== 'false';
}

/**
 * `empty-tortilla-navigation-menu-item` — individual item within `empty-tortilla-navigation-menu`.
 *
 * Items with a `content` slot render an expandable submenu panel.
 * Items without a `content` slot render as simple navigation entries.
 *
 * ## Composition
 * An expandable item's trigger + panel is a disclosure, so it is rendered by
 * `empty-tortilla-collapsible` in `manual` mode: the collapsible owns the button, the
 * `aria-expanded`/`aria-controls` wiring, the `role="region"` panel and the Enter/Space
 * handling, while the parent navigation-menu keeps authority over which item is open (hover
 * delays, exclusivity, Escape). Per the WAI-ARIA APG disclosure-navigation pattern the trigger
 * carries `aria-expanded` only — no `aria-haspopup`, which is for menu widgets.
 *
 * ## The current section
 * When a link inside an expandable item's panel carries `aria-current` (`"page"`, `"true"`, …
 * anything but `"false"`), the item's trigger gets `aria-current="true"` and the item
 * `data-current="true"`, so the section the page belongs to reads as current while its panel is
 * closed (DSFR's navigation). It follows the links: move `aria-current` and the trigger follows.
 *
 * ## Slots
 * - `trigger` — the clickable header / label (rendered inside a `<button>` when expandable)
 * - `trigger-icon` — optional icon (e.g. a chevron) inside the trigger; expandable items only
 * - `content` — the submenu panel (optional; omit for simple link items)
 *
 * ## Styling
 * - **Tailwind / CSS**: target `[data-empty-tortilla-component-name="navigation-menu-item"]`, `[data-part="trigger"]`, `[data-part="content"]`.
 *   Since each item is its own `empty-tortilla-navigation-menu-item` component,
 *   `[data-empty-tortilla-component-name="navigation-menu-item"]` collides with the parent menu's own root when queried from
 *   outside — disambiguate with `[data-empty-tortilla-component-name="navigation-menu-item"]`
 *   or a tag-scoped selector.
 * - **State CSS**: `[data-empty-tortilla-component-name="navigation-menu-item"][data-state="open"]`, `[data-state="closed"]`, `[data-current="true"]`
 * - **Closed panels** carry the `hidden` attribute, which hides them only through the browser's
 *   own `[hidden] { display: none }`. A rule of yours that sets `display` on
 *   `[data-part="content"]` (a flex mega-menu) outranks it and shows every closed panel; scope
 *   it to `[data-part="content"]:not([hidden])` (Tailwind's preflight restores `[hidden]` for you).
 *
 * The outer element (outer `<div role="listitem">`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="navigation-menu-item"]` or the `empty-tortilla-navigation-menu-item` tag.
 * @part trigger - The trigger `<button>` (rendered by the composed collapsible when a `content` slot exists; a plain `<div>` otherwise)
 * @part trigger-icon - `<span>` wrapping the `trigger-icon` slot (expandable items only)
 * @part content - The submenu `<div role="region">` (present only when a `content` slot exists)
 */
@Component({
  tag: 'empty-tortilla-navigation-menu-item',
  shadow: false,
})
export class EmptyTortillaNavigationMenuItem {
  @Element() host!: HTMLElement;

  @State() private _hasContentSlot = false;
  /** A link in this item's panel is the current page. */
  @State() private _current = false;
  /**
   * The content-slot and `aria-current` observers; re-attached after a DOM move, so the
   * trigger keeps following the router.
   */
  private _wiring = whileConnected(() => {
    const stopSlot = observeChildren(this.host, () => this._checkContentSlot());
    const stopCurrent = observeChildren(this.host, () => this._checkCurrent(), {
      subtree: true,
      attributeFilter: ['aria-current'],
    });
    return () => {
      stopSlot();
      stopCurrent();
    };
  });

  // --- Identity ---

  /** Unique value identifying this item within the parent navigation menu. */
  @Prop() value!: string;

  // --- State ---

  /** Whether this item's submenu is open. Set by the parent navigation-menu. */
  @Prop({ mutable: true, reflect: true }) open: boolean = false;

  /** Disables the trigger button. */
  @Prop({ reflect: true }) disabled?: boolean;

  // --- Class props ---

  /** CSS class(es) on the trigger `<button>`. */
  @Prop() triggerClass?: string;

  /** CSS class(es) on the trigger-icon `<span>` (expandable items only). */
  @Prop() triggerIconClass?: string;

  /** CSS class(es) on the content `<div>`. */
  @Prop() contentClass?: string;

  // --- Internal events (consumed by parent navigation-menu) ---

  /** @internal Fires when the mouse enters this item's interactive area. */
  @Event({ bubbles: true, composed: true })
  emptyTortillaNavigationMenuItemEnter!: EventEmitter<{ value: string }>;

  /** @internal Fires when the mouse fully leaves this item (trigger + content). */
  @Event({ bubbles: true, composed: true })
  emptyTortillaNavigationMenuItemLeave!: EventEmitter<void>;

  /** @internal Fires when the trigger is clicked/activated (toggle intent). */
  @Event({ bubbles: true, composed: true })
  emptyTortillaNavigationMenuItemActivate!: EventEmitter<{ value: string }>;

  // --- Watchers ---

  @Watch('open')
  onOpenChange(open: boolean) {
    this.host.setAttribute('data-state', open ? 'open' : 'closed');
  }

  // --- Lifecycle ---

  componentWillLoad() {
    this.host.setAttribute('data-state', (this.open ?? false) ? 'open' : 'closed');
    this._hasContentSlot = hasSlotContent(this.host, 'content');
    // Before the first render, so the item paints `data-current` (and its trigger's
    // `aria-current`) at once. Read only after load, an item built inside an animation frame
    // (a framework's render) painted one frame without it.
    this._checkCurrent();
  }

  componentDidLoad() {
    // Re-check after first render — frameworks like Solid may append slot children after
    // the custom element connects to the document, causing the componentWillLoad check to miss.
    this._checkContentSlot();
    this._checkCurrent();
    this._wiring.start();
  }

  connectedCallback() {
    if (!this._wiring.resume()) return;
    this._checkContentSlot();
    this._checkCurrent();
  }

  componentDidRender() {
    // The trigger button belongs to the composed collapsible, which manages no `aria-current`
    // of its own, so the attribute is written onto it here and survives its re-renders.
    const trigger = this.host.querySelector<HTMLElement>('[data-part="trigger"]');
    if (!trigger) return;
    if (this._current && this._hasContentSlot) trigger.setAttribute('aria-current', 'true');
    else if (trigger.getAttribute('aria-current') === 'true')
      trigger.removeAttribute('aria-current');
  }

  disconnectedCallback() {
    this._wiring.stop();
  }

  private _checkCurrent() {
    const current = Array.from(this.host.querySelectorAll('[slot="content"]')).some(
      (el) =>
        isCurrent(el) ||
        Array.from(el.querySelectorAll('[aria-current]')).some((c) => isCurrent(c)),
    );
    if (current !== this._current) this._current = current;
  }

  private _checkContentSlot() {
    const has = hasSlotContent(this.host, 'content');
    if (has !== this._hasContentSlot) this._hasContentSlot = has;
  }

  // --- Handlers ---

  private _handleMouseEnter = () => {
    if (this.disabled) return;
    this.emptyTortillaNavigationMenuItemEnter.emit({ value: this.value });
  };

  private _handleMouseLeave = () => {
    this.emptyTortillaNavigationMenuItemLeave.emit();
  };

  /**
   * The composed collapsible is in `manual` mode: it never toggles itself, it only requests a
   * change. Which item ends up open is the parent menu's call, so the request is relayed as this
   * component's own internal event — and stopped here, so a consumer listening for collapsible
   * changes elsewhere on the page never hears the menu's internals.
   */
  private _handleCollapsibleChange = (e: CustomEvent<void>) => {
    e.stopPropagation();
    if (this.disabled) return;
    this.emptyTortillaNavigationMenuItemActivate.emit({ value: this.value });
  };

  render() {
    const open = this.open || false;
    const disabled = this.disabled || false;
    const state = open ? 'open' : 'closed';
    const hasContent = this._hasContentSlot;

    return (
      <div
        data-empty-tortilla-component-name="navigation-menu-item"
        data-state={state}
        data-current={this._current && hasContent ? 'true' : undefined}
        role="listitem"
        onMouseEnter={this._handleMouseEnter}
        onMouseLeave={this._handleMouseLeave}
      >
        {hasContent ? (
          <empty-tortilla-collapsible
            manual
            open={open}
            disabled={disabled}
            triggerClass={this.triggerClass}
            triggerIconClass={this.triggerIconClass}
            contentClass={this.contentClass}
            onEmptyTortillaCollapsibleOpen={this._handleCollapsibleChange}
            onEmptyTortillaCollapsibleClose={this._handleCollapsibleChange}
          >
            <slot name="trigger" slot="trigger" />
            <slot name="trigger-icon" slot="trigger-icon" />
            <slot name="content" />
          </empty-tortilla-collapsible>
        ) : (
          <div data-part="trigger" class={this.triggerClass}>
            <slot name="trigger" />
          </div>
        )}

        {!hasContent && <slot />}
      </div>
    );
  }
}
