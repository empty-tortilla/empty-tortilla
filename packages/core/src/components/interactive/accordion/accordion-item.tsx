import { toList } from '../../../utils/prop-value';
import { Component, Element, Event, EventEmitter, Prop, h } from '@stencil/core';

/**
 * `empty-tortilla-accordion-item` — a single panel inside a `empty-tortilla-accordion`.
 *
 * Composes `empty-tortilla-collapsible` entirely (in its `manual` mode — see
 * that component's own JSDoc): the collapsible handles the real
 * trigger/content markup, ARIA wiring, and keyboard activation; this
 * component only owns relaying the resulting toggle *request* up to the
 * parent `empty-tortilla-accordion`, which is the sole authority on which
 * item(s) actually end up open (single vs. `multiple` mode).
 *
 * ## Slots
 * - `trigger` — the clickable header text/content
 * - `trigger-icon` — icon shown on the trigger (e.g. chevron); its rotation can be controlled via `data-state`
 * - `content` — the expandable panel content
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="..."]` and `[data-state="open|closed"]` — the
 *   composed collapsible's own parts live one level deeper, inside
 *   `empty-tortilla-accordion-item empty-tortilla-collapsible`.
 *
 * ## Reduced motion
 * Set `disableAnimations` to suppress transitions, or let the consumer handle it via CSS:
 * ```css
 * \@media (prefers-reduced-motion: reduce) {
 *   [data-part="content"] { transition: none !important; }
 * }
 * ```
 * When `disableAnimations` is set, `data-no-animation` is added to the host element.
 *
 * The item renders an `empty-tortilla-collapsible` and no wrapper of its own, so its outer
 * element is the host itself, which carries no `data-part`. Select it with
 * `[data-empty-tortilla-component-name="accordion-item"]` or the `empty-tortilla-accordion-item` tag.
 */
@Component({
  tag: 'empty-tortilla-accordion-item',
  shadow: false,
})
export class EmptyTortillaAccordionItem {
  @Element() host!: HTMLElement;

  /**
   * Unique value for this item. Used by `empty-tortilla-accordion` to track open state.
   * Required.
   */
  @Prop() value!: string;

  /** Whether this item is currently open. Controlled by the parent `empty-tortilla-accordion`. */
  @Prop({ mutable: true, reflect: true }) open: boolean = false;

  /** Disables this item. */
  @Prop({ reflect: true }) disabled: boolean = false;

  /** Fallback trigger text when no `trigger` slot is provided. */
  @Prop() triggerText?: string;

  /**
   * When `true`, sets `data-no-animation` on the host element.
   * Use this to suppress CSS transitions, or use `@media (prefers-reduced-motion: reduce)` in your stylesheet.
   */
  @Prop() disableAnimations?: boolean;

  /**
   * When `true`, closed content is `hidden="until-found"`, so find-in-page reaches it and the
   * item asks the accordion to open it. Set by the parent `empty-tortilla-accordion` when its own
   * `hiddenUntilFound` is set.
   */
  @Prop({ mutable: true }) hiddenUntilFound?: boolean;

  /**
   * Heading level (1-6) of this item's header: the `[data-part="heading"]` around the trigger
   * gets `role="heading"` and `aria-level` (APG Accordion). Set by the parent
   * `empty-tortilla-accordion` when its own `headingLevel` is set; unset renders no heading role.
   */
  @Prop({ mutable: true }) headingLevel?: number;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<div data-part="heading">` around the trigger. */
  @Prop() headingClass?: string;

  /** CSS class(es) on the trigger `<button>`. */
  @Prop() triggerClass?: string;

  /** CSS class(es) on the trigger-icon `<span>`. */
  @Prop() triggerIconClass?: string;

  /** CSS class(es) on the content `<div>`. */
  @Prop() contentClass?: string;

  // --- Events ---

  /**
   * Internal event consumed by the parent `empty-tortilla-accordion`.
   * Do not listen to this directly — use the parent's events.
   */
  @Event() emptyTortillaAccordionItemTrigger!: EventEmitter<{ value: string }>;

  componentWillLoad() {
    // This component's own render() root is a composed <empty-tortilla-collapsible>
    // (see render() below) rather than an element of its own, so "its own root"
    // is the host itself — written imperatively (not via <Host> JSX, which
    // throws in mock-doc for shadow:false), same convention as alert-dialog.
    this.host.setAttribute('data-empty-tortilla-component-name', 'accordion-item');
    // An item added after the accordion loaded takes the level the accordion gives its items.
    const accordion = this.host.closest<
      HTMLElement & { headingLevel?: number; value?: string[] | string }
    >('empty-tortilla-accordion');
    if (this.headingLevel == null && accordion?.headingLevel != null)
      this.headingLevel = accordion.headingLevel;
    // So is the open state: an item rendered after the accordion opens at once if it is listed.
    const value = this.host.getAttribute('value') || this.value;
    if (accordion && value && toList(accordion.value).includes(value)) this.open = true;
  }

  componentWillRender() {
    const state = this.disabled ? 'disabled' : this.open ? 'open' : 'closed';
    this.host.setAttribute('data-state', state);
    if (this.disableAnimations) {
      this.host.setAttribute('data-no-animation', '');
    } else {
      this.host.removeAttribute('data-no-animation');
    }
  }

  private handleCollapsibleChange = (e: CustomEvent<void>) => {
    // The composed collapsible is in `manual` mode: it never toggles its own
    // `open` — it only requests a change. Which item(s) actually end up open
    // is entirely the parent accordion's call (single vs. `multiple` mode),
    // so relay the request as this component's own, unchanged, public event —
    // and stop the collapsible's own here, so nothing outside the accordion
    // hears its internals.
    // Only the composed collapsible's own request: a control or a nested accordion inside the
    // content emits a same-named event that bubbles through here and is not ours to stop.
    if (e.target !== e.currentTarget) return;
    e.stopPropagation();
    if (this.disabled) return;
    this.emptyTortillaAccordionItemTrigger.emit({ value: this.value });
  };

  render() {
    return (
      <empty-tortilla-collapsible
        manual
        open={this.open}
        disabled={this.disabled}
        triggerText={this.triggerText}
        disableAnimations={this.disableAnimations}
        hiddenUntilFound={this.hiddenUntilFound}
        headingLevel={this.headingLevel}
        outerClass={this.outerClass}
        headingClass={this.headingClass}
        triggerClass={this.triggerClass}
        triggerIconClass={this.triggerIconClass}
        contentClass={this.contentClass}
        onEmptyTortillaCollapsibleOpen={this.handleCollapsibleChange}
        onEmptyTortillaCollapsibleClose={this.handleCollapsibleChange}
      >
        <slot name="trigger" slot="trigger" />
        <slot name="trigger-icon" slot="trigger-icon" />
        <slot name="content" />
      </empty-tortilla-collapsible>
    );
  }
}
