import { Component, Element, Prop, State, Watch, h } from '@stencil/core';
import { hasDefaultSlotContent } from '../../../utils/slots';

/**
 * `empty-tortilla-badge` — headless badge/pill.
 *
 * ## Slots
 * - (default) — badge content; falls back to the `label` prop
 *
 * ## Styling
 * - **Tailwind**: use `outerClass` prop
 * - **CSS**: target `[data-empty-tortilla-component-name="badge"]`
 *
 * The outer element (the `<span>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="badge"]` or the `empty-tortilla-badge` tag.
 */
@Component({
  tag: 'empty-tortilla-badge',
  shadow: false,
})
export class EmptyTortillaBadge {
  @Element() host!: HTMLElement;

  // --- Content ---

  /** Badge text fallback when no slot content is provided. */
  @Prop() label?: string;

  /** Accessible label (e.g. for icon-only or count badges). */
  @Prop() ariaLabel: string | null = null;

  /**
   * ARIA role for the host element.
   * Defaults to `'img'` when `ariaLabel` is set; use `'status'` for live-region badges.
   */
  @Prop({ mutable: true }) role: string | null = null;

  // --- Class props ---

  /** CSS class(es) on the outer `<span>`. */
  @Prop() outerClass?: string;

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
    if (!this.role && this.ariaLabel) {
      this.role = 'img';
    }
  }

  @Watch('ariaLabel')
  onAriaLabelChange(newVal?: string | null) {
    // Only auto-manage role when it hasn't been explicitly overridden.
    if (!this.role || this.role === 'img') {
      this.role = newVal ? 'img' : null;
    }
  }

  componentWillRender() {
    if (this.role) {
      this.host.setAttribute('role', this.role);
    } else {
      this.host.removeAttribute('role');
    }
    // The name goes on the host with the role. A wrapper (React, Vue, Angular, lit `.ariaLabel=`)
    // sets the prop as a property, which never becomes an attribute: role="img" alone would be
    // an unnamed image hiding the badge text. Mirrored on every render so an update follows.
    if (this.ariaLabel) {
      if (this.host.getAttribute('aria-label') !== this.ariaLabel)
        this.host.setAttribute('aria-label', this.ariaLabel);
    } else if (this.host.hasAttribute('aria-label')) {
      this.host.removeAttribute('aria-label');
    }
  }

  render() {
    return (
      <span data-empty-tortilla-component-name="badge" class={this.outerClass}>
        {this.hasSlottedContent ? <slot /> : this.label}
      </span>
    );
  }
}
