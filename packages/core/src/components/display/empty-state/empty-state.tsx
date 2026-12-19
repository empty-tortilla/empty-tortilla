import { Component, Element, Prop, h } from '@stencil/core';
import { hasSlotContent } from '../../../utils/slots';
import { liveAttrs, type LiveMode } from '../../../utils/live';

/**
 * `empty-tortilla-empty-state` — headless empty-state placeholder.
 *
 * Displays an icon/graphic, a title, an optional description, and optional
 * action(s) for a list, page, or panel with nothing to show. Use it anywhere a
 * collection can legitimately be empty and a bare blank area would look broken:
 *
 * - **A search or filter that matched nothing** — `heading="No results"`,
 *   `description="Try a different search term."`, an actions slot with a
 *   "Clear filters" button, and `live="polite"` (the result replaces prior
 *   content, so it should be announced as it appears).
 * - **A list/table with no rows yet** — inside `empty-tortilla-data-table`'s
 *   `empty` slot, or in place of a `empty-tortilla-listbox`'s options when its
 *   source data is empty. Leave `live` off here — the empty state is present
 *   on initial load, not swapped in after a user action.
 * - **A cleared or zero-state inbox/queue** — `heading="You're all caught up"`,
 *   no actions needed.
 *
 * Only `heading`/`title` is ever required for a meaningful empty state; icon,
 * description, and actions are all optional and independently omittable.
 *
 * ## Slots
 * - `icon` — an icon or graphic; the `icon` part is only rendered when this slot has content
 * - `title` — the heading; falls back to the `heading` prop
 * - `description` — supporting text; the `description` part is only rendered when this slot
 *   has content or the `description` prop is set
 * - `actions` — call-to-action button(s)/link(s); the `actions` part is only rendered when
 *   this slot has content
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`/`iconClass`/`titleClass`/`descriptionClass`/`actionsClass` props
 * - **CSS**: target `[data-empty-tortilla-component-name="empty-state"]` for the outer element, then
 *   `[data-part="icon"|"title"|"description"|"actions"]` within it
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="empty-state"]` or the `empty-tortilla-empty-state` tag.
 * @part icon - Icon `<div>`, only rendered when the `icon` slot has content
 * @part title - Title `<div>`
 * @part description - Description `<div>`, only rendered when it has content
 * @part actions - Actions `<div>`, only rendered when the `actions` slot has content
 *
 * ## Status pages
 * `status` covers the result/status-page case — a payment failure, a 404, a completed import —
 * without a second component: those are this same markup, differing only in the colour you
 * paint them and, for an error, how urgently it is announced. Style off
 * `[data-status="error"]`, and pair `status="error"` with `live="assertive"` when the state
 * replaces content the reader was looking at.
 */
@Component({
  tag: 'empty-tortilla-empty-state',
  shadow: false,
})
export class EmptyTortillaEmptyState {
  @Element() host!: HTMLElement;

  // --- Content ---

  /** Title text fallback when no `title` slot content is provided. */
  @Prop() heading?: string;

  /** Description text fallback when no `description` slot content is provided. */
  @Prop() description?: string;

  // --- Semantics ---

  /**
   * How urgently a screen reader hears the empty state as it appears: `'off'` (default) is
   * not a live region — right for an empty state present on initial page load; `'polite'`
   * (`role="status"`) waits for a pause — for one that replaces content (a search that just
   * returned zero results); `'assertive'` (`role="alert"`) interrupts — for an `error` the
   * reader must act on.
   */
  @Prop() live: LiveMode = 'off';

  /**
   * What this state *is*, published as `data-status` for styling.
   *
   * This is what makes the component cover a result/status page as well as an empty
   * collection — "Payment failed" and "No results" are the same markup, and the only real
   * differences are the colour you paint it and how loudly it interrupts. `empty` (the
   * default) is a legitimately empty collection; `error` is a failure the reader must act on,
   * usually paired with `live="assertive"` so it interrupts rather than waiting for a pause.
   */
  @Prop() status: 'empty' | 'success' | 'error' | 'warning' | 'info' = 'empty';

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the icon `<div>`. */
  @Prop() iconClass?: string;

  /** CSS class(es) on the title `<div>`. */
  @Prop() titleClass?: string;

  /** CSS class(es) on the description `<div>`. */
  @Prop() descriptionClass?: string;

  /** CSS class(es) on the actions `<div>`. */
  @Prop() actionsClass?: string;

  private get hasIcon(): boolean {
    return hasSlotContent(this.host, 'icon');
  }

  private get hasDescription(): boolean {
    return !!this.description || hasSlotContent(this.host, 'description');
  }

  private get hasActions(): boolean {
    return hasSlotContent(this.host, 'actions');
  }

  render() {
    // Inline fallback: a non-mutable @Prop's declared default is not applied on
    // newSpecPage()'s first pass, and a framework wrapper passing an explicit `undefined`
    // clears it the same way.
    const status = this.status ?? 'empty';
    return (
      <div
        data-empty-tortilla-component-name="empty-state"
        data-status={status}
        class={this.outerClass}
        // `role`/`aria-live` are set together because a live region needs both to be announced
        // consistently across screen readers; off, it is not a live region at all.
        {...liveAttrs(this.live, 'off', { offIsNone: true })}
      >
        {this.hasIcon && (
          <div data-part="icon" class={this.iconClass}>
            <slot name="icon" />
          </div>
        )}

        <div data-part="title" class={this.titleClass}>
          <slot name="title">{this.heading}</slot>
        </div>

        {this.hasDescription && (
          <div data-part="description" class={this.descriptionClass}>
            <slot name="description">{this.description}</slot>
          </div>
        )}

        {this.hasActions && (
          <div data-part="actions" class={this.actionsClass}>
            <slot name="actions" />
          </div>
        )}
      </div>
    );
  }
}
