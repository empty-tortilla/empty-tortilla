import { Component, Element, Prop, State, h } from '@stencil/core';
import { hasDefaultSlotContent } from '../../../utils/slots';
import { ScrollRegion } from '../../../utils/scroll-region';

/** The numbered grid's columns: gutter, then code that wraps within the box or runs past it. */
const COLUMNS_WRAPPED = 'auto minmax(0, 1fr)';
const COLUMNS_SCROLLING = 'auto auto';

/** The `<pre>`'s scrollbar sizes, published on the outer element (see Styling). */
const SCROLLBAR_WIDTH = '--empty-tortilla-code-block-scrollbar-width';
const SCROLLBAR_HEIGHT = '--empty-tortilla-code-block-scrollbar-height';

/**
 * `empty-tortilla-code-block` — headless code display.
 *
 * Renders `<pre><code>` with the code as text. It deliberately **does not highlight**: a
 * highlighting engine is a large dependency with its own grammar set and update cadence, and
 * pinning one inside a headless library forces that choice on every consumer. Pass
 * already-highlighted markup through the default slot instead — Shiki, Prism and highlight.js
 * all emit HTML you can put straight in — and this component still gives you the semantics,
 * the keyboard-scrollable region, the line numbers and the copy affordance.
 *
 * ```html
 * <empty-tortilla-code-block language="ts" code="const x = 1;"></empty-tortilla-code-block>
 * ```
 *
 * ## A scrolling block must be focusable
 * Long code overflows, and a region that scrolls but cannot be focused is unreachable to
 * anyone who does not use a pointer — WCAG 2.1 SC 2.1.1. So while the `<pre>` actually
 * overflows (re-measured whenever its size or content changes), it takes `tabindex="0"` and a
 * `role="region"` named by `label`, which is what makes it appear in the tab order and be
 * announced as a scrollable landmark rather than as unlabelled text. A block that fits — a
 * one-liner, a wrapped snippet — gets none of them: a page of short snippets is not a page of
 * Tab stops that do nothing and identical 'Code' landmarks.
 *
 * ## Line numbers stay with their lines
 * With `showLineNumbers` and the `code` prop, the `<pre>` is a two-column grid: the gutter and
 * the `<code>` share its rows (CSS subgrid), and the code is one `[data-part="line"]` span per
 * line. A line that wraps (`wrap`) makes its row taller, so its number stays beside its first
 * visual row instead of drifting up beside the continuation of an earlier line.
 *
 * ## Line numbers are decoration
 * They are rendered `aria-hidden` and `user-select: none`, so they are neither read aloud nor
 * captured when the code is selected and copied — a numbered block whose numbers come along
 * with the paste is worse than no numbers at all.
 *
 * ## Slots
 * - _(default)_ — pre-highlighted markup; falls back to the `code` prop rendered as text
 * - `actions` — controls for the block, e.g. a copy button, and a label beside them if you like
 *   (a file name)
 *
 * ## A header bar, or actions over the block
 * The `actions` part comes before the `<pre>`. Styled as a bar (`display: flex` and a height),
 * it sits above the code and pushes it down, so its buttons never cover a line at any width.
 * Positioned over the block instead, it covers the first lines on a narrow screen.
 *
 * ## Actions stay clear of the scrollbars
 * Actions positioned over the block can cover its scrollbar too. The outer element carries
 * `--empty-tortilla-code-block-scrollbar-width` (the `<pre>`'s vertical scrollbar) and
 * `--empty-tortilla-code-block-scrollbar-height` (its horizontal one), in pixels, `0px` when
 * there is none or the platform's scrollbars float over the content. They
 * are measured again on every render and whenever the block changes size, so they follow new
 * code, a narrower page and a changed `maxHeight`. Offset actions you position over the block by
 * them, so a copy button never covers the scrollbar or its arrows. The `<pre>` is always left to
 * right, so its vertical scrollbar is always on the right:
 *
 * ```css
 * [data-part='actions'] {
 *   position: absolute;
 *   top: 10px;
 *   right: calc(10px + var(--empty-tortilla-code-block-scrollbar-width, 0px));
 * }
 * ```
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `preClass`, `codeClass`, `lineNumbersClass`, `actionsClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="code-block"]`, `[data-part="pre"]`,
 *   `[data-part="code"]`, `[data-part="line-numbers"]`, `[data-part="actions"]`
 * - `data-language` is published on the outer element, and `<code>` carries the conventional
 *   `language-{x}` class that every highlighter and most themes already key off.
 * - The scrollbar sizes above, on the outer element.
 *
 * The outer element carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="code-block"]` or the `empty-tortilla-code-block` tag.
 * @part pre - The `<pre>`; the scroll container, focusable while it overflows. Always
 *   `dir="ltr"`: code reads left to right on a right-to-left page too
 * @part code - The `<code>` element
 * @part line-numbers - The gutter, `aria-hidden` and unselectable
 * @part line-number - One line's number
 * @part line - One line of the `code` prop, when line numbers are shown
 * @part actions - Wrapper for the `actions` slot, before the `<pre>`
 */
@Component({
  tag: 'empty-tortilla-code-block',
  shadow: false,
})
export class EmptyTortillaCodeBlock {
  @Element() host!: HTMLElement;

  /** The code, rendered as text. Ignored when the default slot has content. */
  @Prop() code?: string;

  /**
   * Language identifier. Published as `data-language` and as `<code class="language-{x}">`,
   * the convention highlighters and themes key off — this component does not read it.
   */
  @Prop() language?: string;

  /** Render a line-number gutter. */
  @Prop() showLineNumbers: boolean = false;

  /** Number the first line as something other than 1. */
  @Prop() startLine: number = 1;

  /** Soft-wrap long lines instead of scrolling horizontally. */
  @Prop() wrap: boolean = false;

  /** Maximum height before the block scrolls, as a CSS length. */
  @Prop() maxHeight?: string;

  /**
   * Accessible name for the scrollable region. Only used while the block overflows, which is
   * the only time it is focusable.
   */
  @Prop() label: string = 'Code';

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<pre>`. */
  @Prop() preClass?: string;

  /** CSS class(es) on the `<code>`. */
  @Prop() codeClass?: string;

  /** CSS class(es) on the line-number gutter. */
  @Prop() lineNumbersClass?: string;

  /** CSS class(es) on the actions wrapper. */
  @Prop() actionsClass?: string;

  /**
   * Whether the consumer put real content in the default slot. Resolved here rather than left
   * to `<slot>{this.code}</slot>`: Stencil's light-DOM polyfill counts *any* child node as
   * assigned content — a whitespace text node or an HTML comment included — and hides the
   * `<slot-fb>` fallback when it finds one. Pretty-printed markup
   * (`<empty-tortilla-code-block code="…">\n</empty-tortilla-code-block>`) is exactly that
   * shape, so the fallback path would silently render an empty block for anyone whose
   * formatter breaks the line. `hasDefaultSlotContent` ignores blank text and comments.
   */
  @State() private hasSlottedCode = false;

  componentWillLoad() {
    this.hasSlottedCode = hasDefaultSlotContent(this.host);
  }

  /** Lines of the `code` prop, for the gutter. Slotted content is not counted — it is markup. */
  private get lineCount(): number {
    const code = this.code ?? '';
    if (!code) return 0;
    // A trailing newline is a terminator, not an extra line — otherwise every block gains a
    // phantom number at the bottom.
    return code.replace(/\n$/, '').split('\n').length;
  }

  private outerEl?: HTMLElement;
  private preEl?: HTMLElement;

  /** While the `<pre>` overflows it is a named, focusable region (see `ScrollRegion`). */
  private scrollRegion = new ScrollRegion(() => this.label ?? 'Code');

  /** Re-measures the scrollbars when the `<pre>` or the block changes size. */
  private scrollbarObserver?: ResizeObserver;
  private observedPre?: HTMLElement;

  componentDidRender() {
    this.scrollRegion.sync(this.preEl);
    this.syncScrollbars();
  }

  disconnectedCallback() {
    // reconnect: `sync` re-attaches on the next render after a move (it watches whatever box
    // it is handed), so there is nothing to restore here.
    this.scrollRegion.disconnect();
    this.scrollbarObserver?.disconnect();
    this.scrollbarObserver = undefined;
    this.observedPre = undefined;
  }

  connectedCallback() {
    // A moved block re-measures (and re-attaches its observers) straight away.
    if (this.preEl) {
      this.scrollRegion.sync(this.preEl);
      this.syncScrollbars();
    }
  }

  /**
   * Publishes both scrollbar sizes now, and again on every change that can add or remove one.
   * A scrollbar appearing in a box of fixed size shrinks the `<pre>`'s content box; one
   * appearing in a box of auto height grows its border box instead, which only the outer
   * element's border box shows (the `<pre>` fills it).
   */
  private syncScrollbars() {
    const pre = this.preEl;
    if (!pre) return;
    if (pre !== this.observedPre && typeof ResizeObserver !== 'undefined') {
      this.scrollbarObserver?.disconnect();
      this.scrollbarObserver = new ResizeObserver(() => this.publishScrollbars());
      this.scrollbarObserver.observe(pre);
      if (this.outerEl) this.scrollbarObserver.observe(this.outerEl, { box: 'border-box' });
      this.observedPre = pre;
    }
    this.publishScrollbars();
  }

  /** Writes the scrollbar sizes onto the outer element, only when they changed. */
  private publishScrollbars() {
    const pre = this.preEl;
    const outer = this.outerEl;
    if (!pre || !outer || typeof getComputedStyle === 'undefined') return;
    const style = getComputedStyle(pre);
    const px = (v: string) => parseFloat(v) || 0;
    // The border box minus the padding box's visible part leaves the borders and scrollbars.
    const width =
      (pre.offsetWidth || 0) -
      (pre.clientWidth || 0) -
      px(style.borderLeftWidth) -
      px(style.borderRightWidth);
    const height =
      (pre.offsetHeight || 0) -
      (pre.clientHeight || 0) -
      px(style.borderTopWidth) -
      px(style.borderBottomWidth);
    for (const [name, size] of [
      [SCROLLBAR_WIDTH, width],
      [SCROLLBAR_HEIGHT, height],
    ] as const) {
      const value = `${Math.max(0, Math.round(size))}px`;
      if (outer.style.getPropertyValue(name) !== value) outer.style.setProperty(name, value);
    }
  }

  render() {
    const language = this.language;
    const start = this.startLine ?? 1;
    // The paired layout needs the lines, which only the `code` prop has (slotted markup is the
    // consumer's own structure).
    const lines =
      this.showLineNumbers && !this.hasSlottedCode && this.lineCount > 0
        ? (this.code ?? '').replace(/\n$/, '').split('\n')
        : null;
    // Both columns span every line's row (`1 / n+1`), which their subgrids then share.
    const rows = lines ? `1 / ${lines.length + 1}` : undefined;

    return (
      <div
        data-empty-tortilla-component-name="code-block"
        data-language={language}
        class={this.outerClass}
        ref={(el) => (this.outerEl = el)}
        // The scrollbar sizes are written here too, straight onto the element (see
        // `publishScrollbars`); the render never lists them, so it never clears them.
        style={{ position: 'relative' }}
      >
        <div data-part="actions" class={this.actionsClass}>
          <slot name="actions" />
        </div>

        <pre
          data-part="pre"
          class={this.preClass}
          ref={(el) => (this.preEl = el)}
          // Code reads left to right in every language: on a right-to-left page it would
          // otherwise be right-aligned with its punctuation reordered (`;x = 1`).
          dir="ltr"
          // No static tabindex/role: `scrollRegion` grants them while the box really overflows
          // (a tabindex on a block that never overflows adds a stop that does nothing). The
          // overflow style below is what it measures against.
          style={{
            maxHeight: this.maxHeight,
            overflow: this.maxHeight || !this.wrap ? 'auto' : undefined,
            whiteSpace: this.wrap ? 'pre-wrap' : undefined,
            wordBreak: this.wrap ? 'break-word' : undefined,
            margin: '0',
            // Numbered: one grid, gutter and code sharing its rows (see the header).
            ...(lines
              ? {
                  display: 'grid',
                  gridTemplateColumns: this.wrap ? COLUMNS_WRAPPED : COLUMNS_SCROLLING,
                  justifyContent: 'start',
                }
              : {}),
          }}
        >
          {this.showLineNumbers && this.lineCount > 0 && (
            <span
              data-part="line-numbers"
              class={this.lineNumbersClass}
              // Decoration: never read aloud, and never captured by a selection — a paste that
              // brings the numbers along is worse than having none. Safari knows only the
              // prefixed property.
              aria-hidden="true"
              style={{
                userSelect: 'none',
                WebkitUserSelect: 'none',
                textAlign: 'right',
                ...(lines
                  ? { display: 'grid', gridTemplateRows: 'subgrid', gridRow: rows, gridColumn: '1' }
                  : { float: 'left' }),
              }}
            >
              {Array.from({ length: this.lineCount }, (_, i) => (
                <span data-part="line-number" style={{ display: 'block' }}>
                  {/* i18n-raw-number: source line numbers follow the code, not the reader's locale (aria-hidden decoration) */}
                  {start + i}
                </span>
              ))}
            </span>
          )}
          <code
            data-part="code"
            class={
              [this.codeClass, language && `language-${language}`].filter(Boolean).join(' ') ||
              undefined
            }
            style={
              lines
                ? { display: 'grid', gridTemplateRows: 'subgrid', gridRow: rows, gridColumn: '2' }
                : undefined
            }
          >
            {this.hasSlottedCode ? (
              <slot />
            ) : lines ? (
              // The newline stays inside each line, so the text (and a copy of it) is the code.
              lines.map((line, i) => (
                <span data-part="line">
                  {i < lines.length - 1 || (this.code ?? '').endsWith('\n') ? `${line}\n` : line}
                </span>
              ))
            ) : (
              this.code
            )}
          </code>
        </pre>
      </div>
    );
  }
}
