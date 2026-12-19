import { Component, Prop, State, h } from '@stencil/core';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import { liveAttrs, type LiveMode } from '../../../utils/live';

/** How long the region stays empty after it is inserted before it takes its label. */
const SPEAK_DELAY_MS = 100;

/**
 * `empty-tortilla-skeleton` — headless loading placeholder.
 *
 * Exposes a `role="status"` region whose text is `loadingLabel`, filled in a moment after the
 * skeleton appears so a screen reader announces "Loading" once. The region has no
 * `aria-label`: a status needs no name when its text says it, and with both, browse mode read
 * the label twice ("Loading, status, Loading"). Consumers are expected to hide the skeleton
 * once content arrives.
 *
 * The component is visually unstyled; use `variant` (+ `data-variant`) to pick a
 * CSS preset, or apply your own classes.
 *
 * ## Reduced motion
 * When `disableAnimations` is `true`, the outer element carries `data-no-animation`
 * so consumers can skip the shimmer/pulse:
 * ```css
 * [data-empty-tortilla-component-name="skeleton"][data-no-animation] { animation: none !important; }
 * ```
 * Consumers should also respect `@media (prefers-reduced-motion: reduce)` in their
 * stylesheet.
 *
 * ## Styling
 * The outer element is an inline `<span>` (a skeleton can sit in a line of text). `width` and
 * `height` only take effect once it has a `display` that honours them — `inline-block` or
 * `block` from your class or CSS; the component leaves `display` to you so your styling wins.
 * - **Tailwind**: use `outerClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="skeleton"]` and `[data-variant="text|circle|rect"]`
 *
 * The outer element (the outer `<span>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="skeleton"]` or the `empty-tortilla-skeleton` tag.
 */
@Component({
  tag: 'empty-tortilla-skeleton',
  shadow: false,
})
export class EmptyTortillaSkeleton {
  // --- Shape ---

  /** Visual variant. Affects `data-variant` for CSS targeting. */
  @Prop() variant: 'text' | 'circle' | 'rect' = 'text';

  /**
   * Inline `width` style — convenience for text/rect skeletons. The outer element is an inline
   * `<span>`, and an inline box ignores `width` and `height`: give it a `display` that honours
   * them (`inline-block` / `block`, via `outerClass` or CSS). The component never sets `display`
   * itself, so your class or stylesheet always decides it.
   */
  @Prop() width?: string;

  /** Inline `height` style — convenience for text/rect skeletons (needs a `display`; see `width`). */
  @Prop() height?: string;

  // --- Accessibility ---

  /** The text announced while loading (default: "Loading"), the region's only text. */
  @Prop() loadingLabel: string = 'Loading';

  /** When `true`, adds `data-no-animation` so CSS can suppress shimmer/pulse. */
  @Prop({ reflect: true }) disableAnimations?: boolean;

  /**
   * How urgently a screen reader hears the loading label: `'polite'` (default) waits for a
   * pause, `'assertive'` interrupts, `'off'` says nothing (it keeps `role="status"`).
   */
  @Prop() live: LiveMode = 'polite';

  // --- Class props ---

  /** CSS class(es) on the outer `<span>`. */
  @Prop() outerClass?: string;

  /**
   * The label text goes into the region a moment after it is inserted: a status region that
   * arrives already holding its text is not announced reliably (only an alert is), while a
   * change to a region already in place is. The region itself is never `aria-busy`, which
   * would hold that announcement back.
   */
  @State() private speaking = false;

  private speakTimer?: ReturnType<typeof setTimeout>;

  connectedCallback() {
    this.speaking = false;
    clearTimeout(this.speakTimer);
    this.speakTimer = setTimeout(() => (this.speaking = true), SPEAK_DELAY_MS);
  }

  disconnectedCallback() {
    clearTimeout(this.speakTimer);
  }

  render() {
    const variant = this.variant || 'text';
    const loadingLabel = this.loadingLabel || 'Loading';
    const style: Record<string, string> = {};
    if (this.width) style.width = this.width;
    if (this.height) style.height = this.height;

    return (
      <span
        data-empty-tortilla-component-name="skeleton"
        data-variant={variant}
        data-no-animation={this.disableAnimations ? '' : undefined}
        class={this.outerClass}
        style={Object.keys(style).length ? style : undefined}
        {...liveAttrs(this.live, 'polite', { role: 'status' })}
      >
        <span style={SR_ONLY_STYLE}>{this.speaking ? loadingLabel : ''}</span>
      </span>
    );
  }
}
