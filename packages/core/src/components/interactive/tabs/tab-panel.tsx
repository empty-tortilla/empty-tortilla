import { Component, Element, Prop, h } from '@stencil/core';

/**
 * `empty-tortilla-tab-panel` — a single panel inside `empty-tortilla-tabs`.
 *
 * ## Slots
 * - (default) — panel content
 *
 * ## Focus ring
 * A panel with no focusable content first gets `tabindex="0"` from `empty-tortilla-tabs` (APG):
 * on the `empty-tortilla-tab-panel` element itself, where `role="tabpanel"` is — not on the inner
 * `<div>` that `outerClass` styles, and the element is `display: inline` until styled. Draw the
 * ring on the inner box: `outer-class="in-focus-visible:outline-2"` (Tailwind v4's `in-*`
 * variant), or `empty-tortilla-tab-panel:focus-visible > [data-empty-tortilla-component-name="tab-panel"]`
 * in CSS; or give the element itself `class="block …"`.
 *
 * The outer element (the outer `<div>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="tab-panel"]` or the `empty-tortilla-tab-panel` tag.
 */
@Component({
  tag: 'empty-tortilla-tab-panel',
  shadow: false,
})
export class EmptyTortillaTabPanel {
  @Element() host!: HTMLElement;

  /** The id of the corresponding tab trigger (`data-tab-id` value). Required. */
  @Prop() tabId!: string;

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  render() {
    return (
      <div data-empty-tortilla-component-name="tab-panel" class={this.outerClass}>
        <slot />
      </div>
    );
  }
}
