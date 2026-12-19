import { Component, Element, Prop, h } from '@stencil/core';
import { hasSlotContent } from '../../../utils/slots';

/**
 * `empty-tortilla-card` — headless card container.
 *
 * ## Slots
 * - `header` — header content; the `header` part is only rendered when this slot has content
 * - (default) — body content
 * - `footer` — footer content; the `footer` part is only rendered when this slot has content
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `headerClass`, `bodyClass`, `footerClass` props
 * - **CSS**: target `[data-empty-tortilla-component-name="card"]`, `[data-part="header"]`, `[data-part="body"]`, `[data-part="footer"]`
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="card"]` or the `empty-tortilla-card` tag.
 * @part header - Header `<div>`, only rendered when the `header` slot has content
 * @part body - Body `<div>`
 * @part footer - Footer `<div>`, only rendered when the `footer` slot has content
 */
@Component({
  tag: 'empty-tortilla-card',
  shadow: false,
})
export class EmptyTortillaCard {
  @Element() host!: HTMLElement;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the header `<div>`. */
  @Prop() headerClass?: string;

  /** CSS class(es) on the body `<div>`. */
  @Prop() bodyClass?: string;

  /** CSS class(es) on the footer `<div>`. */
  @Prop() footerClass?: string;

  private get hasHeader(): boolean {
    return hasSlotContent(this.host, 'header');
  }

  private get hasFooter(): boolean {
    return hasSlotContent(this.host, 'footer');
  }

  render() {
    return (
      <div data-empty-tortilla-component-name="card" class={this.outerClass}>
        {this.hasHeader && (
          <div data-part="header" class={this.headerClass}>
            <slot name="header" />
          </div>
        )}

        <div data-part="body" class={this.bodyClass}>
          <slot />
        </div>

        {this.hasFooter && (
          <div data-part="footer" class={this.footerClass}>
            <slot name="footer" />
          </div>
        )}
      </div>
    );
  }
}
