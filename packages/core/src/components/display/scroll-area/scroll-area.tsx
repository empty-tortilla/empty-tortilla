import { Component, Element, Prop, Watch, h } from '@stencil/core';
import { ScrollRegion } from '../../../utils/scroll-region';

/**
 * `empty-tortilla-scroll-area` — headless scroll container.
 *
 * Wraps slotted content in a scrollable viewport. Exposes `data-orientation`
 * and `data-type` attributes so consumers can target scrollbar styling via CSS
 * (including `::webkit-scrollbar` customisation and overlay-mode positioning).
 *
 * ## Keyboard
 * The viewport scrolls only once you give it a size and `overflow` (through `viewportClass` or
 * `[data-part="viewport"]`). While its content actually overflows it is a tab stop
 * (`tabindex="0"`, so the arrow keys scroll it) and a `role="region"` named by `ariaLabel`;
 * when the content fits, those attributes go again, so it is never an empty tab stop.
 * A `tabindex` of your own on the viewport is left alone.
 *
 * With `focusable` off the viewport never takes any of them: for content that brings its own
 * Tab stop and name, such as `chat-scroller`'s `role="log"`. A focused element scrolls its
 * nearest scrolling ancestor with the arrow keys and Page Up/Down, so that element is all the
 * keyboard needs, and a region around it would be one more container for a screen reader to
 * announce — unnamed, or with the same name twice. Make that element focusable yourself
 * (`tabindex="0"`) while the viewport overflows. The viewport then carries `tabindex="-1"`:
 * Firefox makes every scrolling box a Tab stop of its own (Chrome only one with nothing
 * focusable inside), and `-1` keeps it out of the Tab order in every browser.
 *
 * ## Slots
 * - (default) — scrollable content
 *
 * ## Styling
 * - **Root**: `[data-empty-tortilla-component-name="scroll-area"]`
 * - **Viewport** (the scrollable div): `[data-part="viewport"]`
 * - **Orientation**: `[data-orientation="vertical|horizontal|both"]`
 * - **Type**: `[data-type="classic|overlay"]`
 *
 * The outer element (outer wrapper `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="scroll-area"]` or the `empty-tortilla-scroll-area` tag.
 * @part viewport - Inner scrollable `<div>`
 */
@Component({
  tag: 'empty-tortilla-scroll-area',
  shadow: false,
})
export class EmptyTortillaScrollArea {
  @Element() host!: HTMLElement;

  /**
   * Which axis is meant to scroll. Only sets `data-orientation` on the outer element; the
   * viewport's `overflow` comes from your styles, keyed off it.
   */
  @Prop() orientation: 'vertical' | 'horizontal' | 'both' = 'vertical';

  /**
   * Which scrollbar style your CSS should draw. Only sets `data-type` on the outer element; the
   * component changes no scrollbar itself.
   * - `classic` — scrollbars that take layout space (the browser default).
   * - `overlay` — scrollbars your CSS floats above the content.
   */
  @Prop() type: 'classic' | 'overlay' = 'classic';

  /**
   * Names the viewport while it scrolls: it is then a `role="region"` with this `aria-label`,
   * for landmark navigation. See the class doc. An `aria-label` on the host is moved here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /**
   * Whether the viewport becomes a Tab stop and a named region while its content overflows.
   * Turn it off when an element inside is the Tab stop instead (see the class doc).
   */
  @Prop() focusable: boolean = true;

  /** CSS class(es) on the outer `[data-empty-tortilla-component-name="scroll-area"]` div. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the inner `[data-part="viewport"]` div. */
  @Prop() viewportClass?: string;

  private viewportEl?: HTMLElement;
  /**
   * Focusable, `role="region"` and named only while the viewport overflows. Never torn down:
   * its resize observer follows the box across a DOM move, and the element owns it.
   */
  private region = new ScrollRegion(() => this.ariaLabel ?? undefined);

  componentWillRender() {
    // The label belongs on the viewport (while it is a region), not on the role-less host
    // (axe: aria-prohibited-attr) — at load and whenever a framework sets the attribute later.
    // Read it first: removing the attribute resets the prop.
    if (!this.host.hasAttribute('aria-label')) return;
    const ariaLabel = this.host.getAttribute('aria-label');
    this.host.removeAttribute('aria-label');
    this.ariaLabel = ariaLabel;
  }

  @Watch('focusable')
  onFocusableChange(next: boolean) {
    // Turned off: the attributes written so far go, and nothing is measured any more.
    if (next === false) this.region.disconnect();
  }

  componentDidRender() {
    if (this.focusable ?? true) this.region.sync(this.viewportEl);
  }

  render() {
    const orientation = this.orientation || 'vertical';
    const type = this.type || 'classic';

    return (
      <div
        data-empty-tortilla-component-name="scroll-area"
        data-orientation={orientation}
        data-type={type}
        class={this.outerClass}
      >
        <div
          data-part="viewport"
          class={this.viewportClass}
          // Off: out of the Tab order, also where the browser makes a scroller a stop itself.
          tabIndex={this.focusable === false ? -1 : undefined}
          ref={(el) => (this.viewportEl = el)}
        >
          <slot />
        </div>
      </div>
    );
  }
}
