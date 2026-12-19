import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import { type LiveMode } from '../../../utils/live';

/**
 * `empty-tortilla-image` — headless image with loading/error states.
 *
 * Renders a native `<img>` while `src` is set and loading/loaded; swaps to a
 * fallback (slot content, or an empty styleable placeholder) when `src` is
 * absent or the image fails to load. Unlike `empty-tortilla-avatar`, this
 * component has no synthetic initials fallback — it's a general-purpose
 * image primitive, not a person/entity avatar.
 *
 * ## Slots
 * - (default) — fallback content shown when the image is absent or errors
 *   (e.g. a placeholder icon). Optional — the fallback part still renders
 *   (empty, styleable) even with no slot content.
 *
 * ## Loading skeleton
 * Set `showSkeleton` to render an `empty-tortilla-skeleton` (`[data-part="skeleton"]`)
 * alongside the `<img>` while `status === 'loading'`. The `<img>` stays mounted
 * throughout (it's the only thing that can fire the native load/error events)
 * but is given `aria-hidden="true"` while the skeleton is shown, so screen
 * readers hear the skeleton's own "loading" status instead of double
 * announcements. Fully headless — no built-in stacking/visibility CSS; a
 * typical consumer pattern is `[data-empty-tortilla-component-name="image"]{position:relative}` +
 * `[data-part="skeleton"]{position:absolute;inset:0}` to overlay it.
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `imageClass`, `fallbackClass`, `skeletonClass` props
 * - **CSS**: target `[data-empty-tortilla-component-name="image"]`, `[data-part="image"]`, `[data-part="fallback"]`, `[data-part="skeleton"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="image"][data-state="loading|loaded|error"]`
 *
 * The outer element (outer container) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="image"]` or the `empty-tortilla-image` tag.
 * @part image    - The `<img>` element (only rendered while loading/loaded)
 * @part fallback - Fallback container (only rendered on error/no `src`)
 * @part skeleton - Loading-skeleton wrapper (only rendered while `showSkeleton` and loading)
 */
@Component({
  tag: 'empty-tortilla-image',
  shadow: false,
})
export class EmptyTortillaImage {
  @Element() host!: HTMLElement;

  // --- Content ---

  /** Image source URL. */
  @Prop() src?: string;

  /** Alternative text. Pass `""` for decorative images. Carried over to the fallback's accessible name on error. */
  @Prop() alt: string = '';

  /** Native `loading` attribute passthrough (`eager` | `lazy`). */
  @Prop() loading?: 'eager' | 'lazy';

  /** Show an `empty-tortilla-skeleton` placeholder while `src` is loading. */
  @Prop() showSkeleton: boolean = false;

  /** Shape passed to the skeleton's own `variant` prop. */
  @Prop() skeletonVariant: 'text' | 'circle' | 'rect' = 'rect';

  // --- Class props ---

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<img>` element. */
  @Prop() imageClass?: string;

  /** CSS class(es) on the fallback container. */
  @Prop() fallbackClass?: string;

  /** CSS class(es) on the skeleton's own root (forwarded to `empty-tortilla-skeleton`'s `outerClass`). */
  @Prop() skeletonClass?: string;

  /**
   * How urgently a screen reader hears the loading placeholder while the image loads: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  // --- Events ---

  /** Fires when the image finishes loading. */
  @Event() emptyTortillaImageLoad!: EventEmitter<void>;

  /** Fires when the image fails to load. */
  @Event() emptyTortillaImageError!: EventEmitter<void>;

  // --- Internal state ---

  @State() private status: 'loading' | 'loaded' | 'error' = 'loading';

  componentWillLoad() {
    this.status = this.src ? 'loading' : 'error';
  }

  @Watch('src')
  onSrcChange(next?: string) {
    this.status = next ? 'loading' : 'error';
  }

  private handleLoad = () => {
    this.status = 'loaded';
    this.emptyTortillaImageLoad.emit();
  };

  private handleError = () => {
    this.status = 'error';
    this.emptyTortillaImageError.emit();
  };

  render() {
    const showImage = !!this.src && this.status !== 'error';
    const showFallback = !showImage;
    const showSkeleton = this.showSkeleton && this.status === 'loading';
    const alt = this.alt ?? '';

    return (
      <div
        data-empty-tortilla-component-name="image"
        data-state={this.status}
        class={this.outerClass}
      >
        {showImage && (
          <img
            data-part="image"
            data-state={this.status}
            class={this.imageClass}
            src={this.src}
            alt={alt}
            loading={this.loading}
            aria-hidden={showSkeleton ? 'true' : undefined}
            onLoad={this.handleLoad}
            onError={this.handleError}
          />
        )}
        {showFallback && (
          <span
            data-part="fallback"
            data-state={this.status}
            class={this.fallbackClass}
            role={alt ? 'img' : undefined}
            aria-label={alt || undefined}
            aria-hidden={alt ? undefined : 'true'}
          >
            <slot />
          </span>
        )}
        {showSkeleton && (
          <span data-part="skeleton" data-state="loading">
            <empty-tortilla-skeleton
              live={this.live}
              variant={this.skeletonVariant}
              outerClass={this.skeletonClass}
            />
          </span>
        )}
      </div>
    );
  }
}
