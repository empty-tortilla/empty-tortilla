import { Component, Element, Prop, State, h } from '@stencil/core';
import { hasDefaultSlotContent } from '../../../utils/slots';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';

/**
 * `empty-tortilla-kbd` — headless keyboard-key indicator.
 *
 * Renders a native `<kbd>` element for displaying keyboard shortcuts (e.g. `⌘K`, `Ctrl+S`).
 * Purely presentational/semantic — no interactive behavior.
 *
 * ## Spoken form
 * `ariaLabel` gives the keys a spoken form ("Command K" for `⌘K`). A `<kbd>` has no role, and
 * a role-less element cannot be named (`aria-label` on it is prohibited and screen readers
 * ignore it), so the spoken form is rendered as visually hidden text instead, with the glyphs
 * beside it `aria-hidden`. It is unselectable, so copying the shortcut copies the glyphs only.
 *
 * ## Slots
 * - (default) — key content; falls back to the `label` prop
 *
 * ## Styling
 * - **Tailwind**: use `outerClass` prop
 * - **CSS**: target `[data-empty-tortilla-component-name="kbd"]`
 *
 * The outer element (the `<kbd>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="kbd"]` or the `empty-tortilla-kbd` tag.
 * @part keys - `aria-hidden` `<span>` around the glyphs (only when `ariaLabel` is set)
 * @part spoken-label - visually hidden `<span>` with the `ariaLabel` text (only when it is set)
 */
@Component({
  tag: 'empty-tortilla-kbd',
  shadow: false,
})
export class EmptyTortillaKbd {
  @Element() host!: HTMLElement;

  // --- Content ---

  /** Key text fallback when no slot content is provided (e.g. `"⌘K"`, `"Esc"`). */
  @Prop() label?: string;

  /**
   * Accessible label overriding the rendered content for assistive tech.
   * Useful when the visual glyph (e.g. `⌘`) doesn't read well aloud — pass a spoken
   * form like `"Command K"`. An `aria-label` on the host is moved here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  // --- Class props ---

  /** CSS class(es) on the outer `<kbd>`. */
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
  }

  componentWillRender() {
    // Off the role-less host too (axe: aria-prohibited-attr), at load and whenever a framework
    // sets the attribute later. Read it first: removing the attribute resets the prop.
    if (!this.host.hasAttribute('aria-label')) return;
    const ariaLabel = this.host.getAttribute('aria-label');
    this.host.removeAttribute('aria-label');
    this.ariaLabel = ariaLabel;
  }

  render() {
    const content = this.hasSlottedContent ? <slot /> : this.label;
    return (
      <kbd data-empty-tortilla-component-name="kbd" class={this.outerClass}>
        {this.ariaLabel
          ? [
              <span data-part="keys" aria-hidden="true">
                {content}
              </span>,
              <span data-part="spoken-label" style={{ ...SR_ONLY_STYLE, userSelect: 'none' }}>
                {this.ariaLabel}
              </span>,
            ]
          : content}
      </kbd>
    );
  }
}
