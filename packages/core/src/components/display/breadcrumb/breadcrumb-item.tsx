import { Component, Element, Prop, State, h } from '@stencil/core';
import { hasDefaultSlotContent } from '../../../utils/slots';
import { sanitizeHref } from '../../../utils/sanitize-href';

/**
 * `empty-tortilla-breadcrumb-item` — a single item inside `empty-tortilla-breadcrumb`.
 *
 * ## Slots
 * - (default) — item content; falls back to `label` prop
 * - `separator` — custom separator; defaults to ` / `. Any element works, an `<svg slot="separator">`
 *   included; the first crumb renders no separator part and keeps what is slotted hidden.
 *
 * The outer element (the `<li>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="breadcrumb-item"]` or the `empty-tortilla-breadcrumb-item` tag.
 * @part link - The `<a>` or `<span>` element
 * @part separator - The separator `<span>` element
 */
@Component({
  tag: 'empty-tortilla-breadcrumb-item',
  shadow: false,
})
export class EmptyTortillaBreadcrumbItem {
  @Element() host!: HTMLElement;

  /**
   * URL for this breadcrumb. Renders an `<a>` when set. `href`, `current` and `label` are
   * reflected to attributes so the parent breadcrumb, which watches those attributes, re-reads
   * a crumb changed as a property (framework proxies, lit `.label=`) too.
   */
  @Prop({ reflect: true }) href?: string;

  /** Marks this item as the current page. Sets `aria-current="page"` and renders a `<span>`. */
  @Prop({ reflect: true }) current: boolean = false;

  /** Fallback text when no slot content is provided. */
  @Prop({ reflect: true }) label?: string;

  /** CSS class(es) on the outer element (the host `<empty-tortilla-breadcrumb-item>`). */
  @Prop() outerClass?: string;

  /** CSS class(es) on the link/span element. */
  @Prop() linkClass?: string;

  /** CSS class(es) on the separator `<span>`. */
  @Prop() separatorClass?: string;

  /** @internal Set by parent breadcrumb — hides separator for first item. */
  @Prop({ mutable: true }) _first: boolean = false;

  /** The `outerClass` tokens this item put on its host, so a change removes only those. */
  private appliedOuterClasses: string[] = [];

  componentWillRender() {
    this.host.setAttribute('role', 'listitem');
    this.host.setAttribute('data-empty-tortilla-component-name', 'breadcrumb-item');
    // Token by token, never the whole `class` attribute: the host also carries Stencil's
    // `hydrated` (the lazy build hides an unhydrated item — `visibility: hidden` — so writing
    // the attribute made the first crumb, re-rendered as `_first`, vanish) and whatever
    // classes the consumer wrote on the tag.
    const next = (this.outerClass ?? '').split(/\s+/).filter(Boolean);
    const gone = this.appliedOuterClasses.filter((c) => !next.includes(c));
    if (gone.length) this.host.classList.remove(...gone);
    if (next.length) this.host.classList.add(...next);
    this.appliedOuterClasses = next;
  }

  /**
   * Whether the consumer put real content in the default slot. Resolved here rather than
   * left to a `<slot>` with JSX fallback children: Stencil's light-DOM polyfill counts *any* child node
   * as assigned content — a whitespace text node or an HTML comment included — and hides the
   * `<slot-fb>` fallback when it finds one, so pretty-printed markup with the closing tag on
   * its own line would silently render nothing. `hasDefaultSlotContent` ignores blank text
   * and comments. (Browser-only: mock-doc does not reproduce it.)
   */
  @State() private hasSlottedContent = false;

  componentWillLoad() {
    this.hasSlottedContent = hasDefaultSlotContent(this.host);
  }

  render() {
    const linkContent = this.hasSlottedContent ? <slot /> : this.label;

    const safeHref = this.href ? sanitizeHref(this.href) : undefined;
    const linkEl =
      this.current || !safeHref ? (
        <span
          data-part="link"
          data-state={this.current ? 'active' : 'default'}
          class={this.linkClass}
          aria-current={this.current ? 'page' : undefined}
        >
          {linkContent}
        </span>
      ) : (
        <a data-part="link" class={this.linkClass} href={safeHref}>
          {linkContent}
        </a>
      );

    // The first crumb has no separator part, but its `separator` slot is still rendered, in a
    // hidden holder: with no slot to go to, the slot polyfill hides the slotted content itself
    // through the `hidden` property, which an `<svg slot="separator">` (not an HTMLElement)
    // lacks — a chevron would show before the first crumb. Inside the holder anything is
    // hidden; the inline `display: none` beats a consumer rule on `span`.
    const separatorSlot = <slot name="separator"> / </slot>;
    return [
      this._first ? (
        <span hidden aria-hidden="true" style={{ display: 'none' }}>
          {separatorSlot}
        </span>
      ) : (
        <span data-part="separator" class={this.separatorClass} aria-hidden="true">
          {separatorSlot}
        </span>
      ),
      linkEl,
    ];
  }
}
