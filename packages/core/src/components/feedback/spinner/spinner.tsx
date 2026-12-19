import { Component, Prop, State, h } from '@stencil/core';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import { liveAttrs, type LiveMode } from '../../../utils/live';

/** How long the region stays empty after it is inserted before it takes its label. */
const SPEAK_DELAY_MS = 100;

/**
 * `empty-tortilla-spinner` — headless loading indicator.
 *
 * ## Spinner or progress?
 * This is the **loader**: "busy, wait" with nothing to measure, safe inline in a button or
 * beside a line of text. When there is a value to report — a percentage, a step count —
 * use `empty-tortilla-progress` (a `role="progressbar"`; its `Circular` stories draw the
 * same ring as this spinner, with the value in it).
 *
 * Purely indeterminate: a `role="status"` region (`aria-live="polite"` by default) whose text is
 * `loadingLabel`. The label text is filled in a moment after the spinner appears, so a screen
 * reader announces it once, without a percentage; a changed `loadingLabel` is announced too.
 * The region has no `aria-label`: a status needs no name when its text says it, and with both,
 * browse mode read the label twice ("Loading, status, Loading").
 * For a determinate (0–100%) indicator use `empty-tortilla-progress` instead; this component
 * has no determinate mode.
 *
 * No default styles or built-in animation markup (SVG arc, CSS spin keyframes,
 * etc.) — the outer element is a single, empty, spinnable target. A typical
 * CSS-only spin:
 * ```css
 * [data-empty-tortilla-component-name="spinner"] {
 *   border: 2px solid currentColor;
 *   border-top-color: transparent;
 *   border-radius: 9999px;
 *   animation: spin 0.75s linear infinite;
 * }
 * @keyframes spin { to { transform: rotate(360deg); } }
 * [data-empty-tortilla-component-name="spinner"][data-no-animation] { animation: none !important; }
 * ```
 *
 * ## Reduced motion
 * When `disableAnimations` is `true`, the outer element carries `data-no-animation`
 * so consumers can skip the spin. Consumers should also respect
 * `@media (prefers-reduced-motion: reduce)` in their stylesheet.
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="spinner"]`
 *
 * The outer element (the outer spinning element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="spinner"]` or the `empty-tortilla-spinner` tag.
 */
@Component({
  tag: 'empty-tortilla-spinner',
  shadow: false,
})
export class EmptyTortillaSpinner {
  // --- Size ---

  /** Inline `width`/`height` — convenience for sizing the spinner (e.g. `"1.5rem"`). */
  @Prop() size?: string;

  // --- Accessibility ---

  /** The text announced while loading (default: "Loading"), the region's only text. */
  @Prop() loadingLabel: string = 'Loading';

  /** When `true`, adds `data-no-animation` so CSS can suppress the spin. */
  @Prop({ reflect: true }) disableAnimations?: boolean;

  /**
   * How urgently a screen reader hears the loading label: `'polite'` (default) waits for a
   * pause, `'assertive'` interrupts, `'off'` says nothing (it keeps `role="status"`).
   */
  @Prop() live: LiveMode = 'polite';

  // --- Class props ---

  /** CSS class(es) on the outer element. */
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
    const loadingLabel = this.loadingLabel || 'Loading';
    const style: Record<string, string> = {};
    if (this.size) {
      style.width = this.size;
      style.height = this.size;
    }

    return (
      <span
        data-empty-tortilla-component-name="spinner"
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
