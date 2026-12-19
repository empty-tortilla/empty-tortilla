import { Component, Element, Prop, State, h } from '@stencil/core';
import { hasDefaultSlotContent } from '../../../utils/slots';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';

/** Hidden text whose edge space survives, so it never runs into the words beside it. */
const SPOKEN_STYLE = { ...SR_ONLY_STYLE, whiteSpace: 'pre' };

/**
 * `empty-tortilla-mark` — headless highlight.
 *
 * A thin wrapper over the native `<mark>`, which browsers expose as "highlighted" to assistive
 * tech. Use it for the thing `<mark>` is actually for: text that matters *because of the
 * current context* — search hits, a diff, the term a filter matched — not for emphasis, which
 * is `<em>`/`<strong>`.
 *
 * ```html
 * Results for <empty-tortilla-mark>tortilla</empty-tortilla-mark>
 * ```
 *
 * ## Why the announcement matters
 * Support for announcing `<mark>` is uneven (NVDA says "highlighted" … "out of highlighted"
 * around it, other readers nothing), and a highlight that is only a colour is invisible to a
 * screen reader and to anyone who cannot distinguish it. `announce` adds a visually-hidden
 * prefix and suffix so the boundaries are spoken, the same words in every reader: the
 * `<mark>` then carries `role="presentation"`, so a reader with words of its own for a mark
 * does not say the highlight twice. Each hidden text keeps a space between itself and the
 * highlighted words (`white-space: pre`: an edge space in a clipped box is otherwise dropped,
 * and the three run into one word, "highlight starttortillahighlight end"). It is off by
 * default: on a page of search results, hearing "highlight start … highlight end" around every
 * hit is worse than hearing none, and the surrounding copy usually carries the meaning already.
 *
 * ## Slots
 * - _(default)_ — the text to highlight; falls back to the `text` prop
 *
 * ## Styling
 * - **Tailwind**: `outerClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="mark"]`
 *
 * The outer element (the `<mark>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="mark"]` or the `empty-tortilla-mark` tag.
 */
@Component({
  tag: 'empty-tortilla-mark',
  shadow: false,
})
export class EmptyTortillaMark {
  @Element() host!: HTMLElement;

  /** Text to highlight, when no slot content is given. */
  @Prop() text?: string;

  /**
   * Announces the highlight's boundaries to assistive tech with visually-hidden text, for
   * highlights whose meaning is lost if the colour is not perceived. Off by default — see the
   * class doc.
   */
  @Prop() announce?: boolean;

  /** Text read before the highlight when `announce` is set. */
  @Prop() announceStart: string = 'highlight start';

  /** Text read after the highlight when `announce` is set. */
  @Prop() announceEnd: string = 'highlight end';

  /** CSS class(es) on the `<mark>`. */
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
    return (
      <mark
        data-empty-tortilla-component-name="mark"
        class={this.outerClass}
        // With the boundaries spoken as text, a reader's own "highlighted" would double them.
        role={this.announce ? 'presentation' : undefined}
      >
        {/*
          The real default, not `?? ''`: a non-mutable @Prop()'s class-field default is
          clobbered to undefined on newSpecPage()'s first pass, so an empty-string
          fallback renders an announcement that says nothing — and the test that was supposed
          to catch that would have been asserting on a blank span.
        */}
        {this.announce && (
          <span style={SPOKEN_STYLE}>{this.announceStart ?? 'highlight start'} </span>
        )}
        {this.hasSlottedContent ? <slot /> : this.text}
        {this.announce && <span style={SPOKEN_STYLE}> {this.announceEnd ?? 'highlight end'}</span>}
      </mark>
    );
  }
}
