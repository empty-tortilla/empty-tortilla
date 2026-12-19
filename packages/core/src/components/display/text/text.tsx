import { Component, Element, Prop, State, h } from '@stencil/core';
import { hasDefaultSlotContent } from '../../../utils/slots';

export type TextVariant =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'body'
  | 'caption'
  | 'blockquote';

const DEFAULT_TAG: Record<TextVariant, string> = {
  h1: 'h1',
  h2: 'h2',
  h3: 'h3',
  h4: 'h4',
  h5: 'h5',
  h6: 'h6',
  body: 'p',
  caption: 'span',
  blockquote: 'blockquote',
};

const HEADING_LEVEL: Partial<Record<TextVariant, number>> = {
  h1: 1,
  h2: 2,
  h3: 3,
  h4: 4,
  h5: 5,
  h6: 6,
};

/**
 * `empty-tortilla-text` — headless typography primitive.
 *
 * Renders a semantic element chosen by `variant` (heading levels 1–6, body
 * paragraph, caption, or blockquote). Absorbs the "Blockquote"/"Prose"
 * patterns found in other libraries as variants of this one primitive rather
 * than separate components.
 *
 * Use `as` to render a different native tag than the variant's default
 * (e.g. a component that must visually read as `h2` inside a `<section>`
 * that already has its own `h2`) — heading semantics are preserved via
 * `role="heading"` + `aria-level` on the rendered element whenever `as`
 * overrides a heading variant away from its native `hN` tag.
 *
 * ## Slots
 * - (default) — text content; falls back to the `label` prop
 *
 * ## Styling
 * - **Tailwind**: use `outerClass` prop
 * - **CSS**: target `[data-empty-tortilla-component-name="text"][data-variant="..."]`
 *
 * The outer element (the rendered text element (tag varies with `variant`/`as`)) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="text"]` or the `empty-tortilla-text` tag.
 */
@Component({
  tag: 'empty-tortilla-text',
  shadow: false,
})
export class EmptyTortillaText {
  @Element() host!: HTMLElement;

  // --- Content ---

  /** Text content fallback when no slot content is provided. */
  @Prop() label?: string;

  // --- Semantics ---

  /** Semantic/visual variant. Selects the default rendered tag and sets `data-variant`. */
  @Prop() variant: TextVariant = 'body';

  /**
   * Override the native tag rendered instead of `variant`'s default.
   * When overriding a heading variant (`h1`–`h6`) away from its native `hN`
   * tag, `role="heading"` + `aria-level` are added to preserve heading
   * semantics for assistive tech.
   */
  @Prop() as?: string;

  // --- Class props ---

  /** CSS class(es) on the outer element. */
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

  render() {
    const variant = this.variant || 'body';
    const tag = this.as || DEFAULT_TAG[variant] || 'p';
    const headingLevel = HEADING_LEVEL[variant];
    const needsHeadingRole = headingLevel !== undefined && tag !== DEFAULT_TAG[variant];

    // JSX resolves a capitalized identifier as the tag; lowercase `tag` itself
    // can't be used directly in tag position.
    const Tag = tag;

    return (
      <Tag
        data-empty-tortilla-component-name="text"
        data-variant={variant}
        class={this.outerClass}
        role={needsHeadingRole ? 'heading' : undefined}
        aria-level={needsHeadingRole ? headingLevel : undefined}
      >
        {this.hasSlottedContent ? <slot /> : this.label}
      </Tag>
    );
  }
}
