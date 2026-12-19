import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import { type LiveMode } from '../../../utils/live';

/**
 * `empty-tortilla-background-image` — headless background image with a load state.
 *
 * A CSS background is invisible to the network-state machinery a real `<img>` gives you for
 * free: no `load`/`error` events, no way to show a placeholder while it arrives, no way to fall
 * back when it 404s. This component adds those back — it preloads `src`, publishes
 * `data-state="loading" | "loaded" | "error"`, and swaps in `fallbackSrc` on failure — while
 * keeping the background a background, so slotted content can sit on top of it.
 *
 * ```html
 * <empty-tortilla-background-image src="/hero.jpg" alt="Vineyard at sunrise" min-height="320px"
 *   overlay="linear-gradient(transparent, rgba(0,0,0,0.6))">
 *   <h2>Harvest</h2>
 * </empty-tortilla-background-image>
 * ```
 *
 * ## Distinct from `empty-tortilla-image`
 * `image` renders an `<img>` — use it when the picture *is* the content and must be sized by
 * its own intrinsic dimensions. This renders a background layer with content on top of it,
 * which an `<img>` cannot do without absolute positioning, and which is what a hero or card
 * banner actually needs.
 *
 * ## Accessibility
 * A CSS background image is not in the accessibility tree at all. That is the right default —
 * most background images are decorative, and nothing is announced. When the image *does* carry
 * meaning, give it an `alt`: the image layer then takes `role="img"` and that label.
 *
 * The layer is kept separate from the content for exactly this reason. `role="img"` makes its
 * subtree presentational, so labelling a wrapper that also held the slotted content would
 * silently erase every heading and link inside it from the accessibility tree.
 *
 * ## Loading skeleton
 * Set `showSkeleton` to render an `empty-tortilla-skeleton` over the image layer while `src`
 * is in flight (`[data-part="skeleton"]`, already absolutely positioned to fill the wrapper).
 * The image layer is given `aria-hidden` while it shows, so a screen reader hears the
 * skeleton's own "loading" status once rather than that plus a labelled image that has not
 * arrived — the same arrangement as `empty-tortilla-image`.
 *
 * ## Lazy loading
 * `loading="lazy"` defers the preload until the element first intersects the viewport. This is
 * not redundant with the browser's own deferral of off-screen background images: the preload
 * here is a `new Image()`, which the browser fetches immediately regardless of where the
 * element is. Without the guard, asking for lazy would make loading *more* eager.
 *
 * ## Slots
 * - _(default)_ — content rendered above the image
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `imageClass`, `overlayClass`, `contentClass`, `skeletonClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="background-image"]`,
 *   `[data-part="image"]`, `[data-part="overlay"]`, `[data-part="content"]`,
 *   `[data-part="skeleton"]`
 * - **State CSS**: `[data-part="image"][data-state="loading|loaded|error"]`
 * - **Note**: the composed `empty-tortilla-skeleton` has its own outer element one level
 *   deeper, inside `[data-part="skeleton"]` — style it as
 *   `[data-part="skeleton"] [data-empty-tortilla-component-name="skeleton"]`
 *
 * The outer element (the wrapper `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="background-image"]` or the
 * `empty-tortilla-background-image` tag.
 * @part image - The background layer, `role="img"` when `alt` is given
 * @part skeleton - Wrapper around the loading skeleton, only while `showSkeleton` and loading
 * @part overlay - The scrim layer above the image, when `overlay` is set
 * @part content - The `<div>` holding slotted content, stacked above both
 */
@Component({
  tag: 'empty-tortilla-background-image',
  shadow: false,
})
export class EmptyTortillaBackgroundImage {
  @Element() host!: HTMLElement;

  private observer?: IntersectionObserver;
  private preloader?: HTMLImageElement;

  /** Image URL. */
  @Prop() src?: string;

  /** Image URL used when `src` fails to load, or when there is no `src` at all. */
  @Prop() fallbackSrc?: string;

  /**
   * Accessible name for the image. Omit for a decorative background — the layer then stays out
   * of the accessibility tree entirely, which is correct for one.
   */
  @Prop() alt?: string;

  /** `background-size`. */
  @Prop() size: string = 'cover';

  /** `background-position`. */
  @Prop() position: string = 'center';

  /** `background-repeat`. */
  @Prop() repeat: string = 'no-repeat';

  /** `min-height` on the wrapper — a background layer has no intrinsic height of its own. */
  @Prop() minHeight?: string;

  /**
   * A CSS background value painted between the image and the content — a gradient scrim, most
   * often, to keep text legible over an unpredictable photo.
   */
  @Prop() overlay?: string;

  /** `eager` (default) preloads immediately; `lazy` waits until the element is near the viewport. */
  @Prop() loading: 'eager' | 'lazy' = 'eager';

  /** Render an `empty-tortilla-skeleton` over the image layer while `src` is loading. */
  @Prop() showSkeleton: boolean = false;

  /** Shape passed to the skeleton's own `variant` prop. */
  @Prop() skeletonVariant: 'text' | 'circle' | 'rect' = 'rect';

  /** CSS class(es) on the wrapper `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the image layer. */
  @Prop() imageClass?: string;

  /** CSS class(es) on the overlay layer. */
  @Prop() overlayClass?: string;

  /** CSS class(es) on the content `<div>`. */
  @Prop() contentClass?: string;

  /** CSS class(es) forwarded to the skeleton's own `outerClass`. */
  @Prop() skeletonClass?: string;

  /**
   * How urgently a screen reader hears the loading placeholder while the image loads: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /** Fires when the image finishes loading. */
  @Event() emptyTortillaBackgroundImageLoad!: EventEmitter<void>;

  /** Fires when the image fails to load, with the URL that failed. */
  @Event() emptyTortillaBackgroundImageError!: EventEmitter<string>;

  @State() private status: 'loading' | 'loaded' | 'error' = 'loading';

  /** The URL actually painted — `src`, or `fallbackSrc` once `src` has failed. */
  @State() private resolvedSrc?: string;

  /** Loaded once: from then on a reconnect (a DOM move) restarts a load still pending. */
  private didLoad = false;

  componentWillLoad() {
    // No URL at all is an error, as `empty-tortilla-image` reports it — not a `loading` that
    // never ends (a skeleton and a "Loading" status forever).
    this.status = this.src || this.fallbackSrc ? 'loading' : 'error';
  }

  componentDidLoad() {
    this.didLoad = true;
    this.start();
  }

  connectedCallback() {
    // Moved while loading or lazy-waiting: the disconnect dropped the preload and the observer.
    if (this.didLoad && this.status === 'loading') this.start();
  }

  disconnectedCallback() {
    // reconnect: connectedCallback restarts a pending load through start(), which makes a new
    // preloader (and observer); a finished load needs neither.
    this.observer?.disconnect();
    this.observer = undefined;
    this.detachPreloader();
  }

  @Watch('src')
  onSrcChange() {
    this.status = 'loading';
    this.resolvedSrc = undefined;
    this.start();
  }

  private start() {
    // Whatever was in flight is abandoned first: a cleared or replaced src must not let the
    // old preload land later and paint a URL that is gone.
    this.observer?.disconnect();
    this.observer = undefined;
    this.detachPreloader();
    const url = this.src || this.fallbackSrc;
    if (!url) {
      this.resolvedSrc = undefined;
      this.status = 'error';
      return;
    }
    if ((this.loading ?? 'eager') !== 'lazy' || typeof IntersectionObserver !== 'function') {
      this.load(url);
      return;
    }
    this.observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        this.observer?.disconnect();
        this.observer = undefined;
        const next = this.src || this.fallbackSrc;
        if (next) this.load(next);
      }
    });
    this.observer.observe(this.host);
  }

  /**
   * Handlers are removed before a retry, not just overwritten: a failed preloader that is
   * still listening would fire a second, stale error for the fallback's own load.
   */
  private detachPreloader() {
    if (!this.preloader) return;
    this.preloader.onload = null;
    this.preloader.onerror = null;
    this.preloader = undefined;
  }

  private load(url: string) {
    // createElement, not `new Image()`: mock-doc implements the document API but exposes no
    // global Image constructor, so the preload would silently never start under newSpecPage
    // and every load-state test would pass against a component that had done nothing.
    if (typeof document === 'undefined') return;
    this.detachPreloader();
    const img = document.createElement('img');
    this.preloader = img;
    img.onload = () => {
      if (this.preloader !== img) return;
      this.detachPreloader();
      this.resolvedSrc = url;
      this.status = 'loaded';
      this.emptyTortillaBackgroundImageLoad.emit();
    };
    img.onerror = () => {
      if (this.preloader !== img) return;
      this.detachPreloader();
      this.emptyTortillaBackgroundImageError.emit(url);
      // One retry only, and only onto a different URL — a fallback that is itself the src, or
      // that also fails, must not loop.
      if (this.fallbackSrc && url !== this.fallbackSrc) {
        this.load(this.fallbackSrc);
        return;
      }
      this.resolvedSrc = undefined;
      this.status = 'error';
    };
    img.src = url;
  }

  render() {
    // `?? 'loading'`, not a bare read: newSpecPage() does not apply a class-field initializer
    // on its first pass, and that applies to @State just as it does to @Prop. Without
    // this the very first render emits no `data-state` at all, so a stylesheet keyed on
    // `[data-state="loading"]` would miss exactly the frame it exists for.
    const status = this.status ?? 'loading';
    const skeleton = !!this.showSkeleton && status === 'loading';
    return (
      <div
        data-empty-tortilla-component-name="background-image"
        data-state={status}
        class={this.outerClass}
        style={{ position: 'relative', minHeight: this.minHeight }}
      >
        <div
          data-part="image"
          data-state={status}
          class={this.imageClass}
          // role="img" makes the subtree presentational, which is why this layer holds no
          // content — see the class doc.
          role={this.alt ? 'img' : undefined}
          aria-label={this.alt || undefined}
          // Hidden while the skeleton speaks for it, so a labelled image that has not arrived
          // is not announced alongside the skeleton's own "loading" status.
          aria-hidden={skeleton ? 'true' : undefined}
          style={{
            position: 'absolute',
            inset: '0',
            backgroundImage: this.resolvedSrc ? cssUrl(this.resolvedSrc) : undefined,
            // Inline fallbacks: newSpecPage() drops a non-mutable @Prop's declared default on
            // its first pass.
            backgroundSize: this.size ?? 'cover',
            backgroundPosition: this.position ?? 'center',
            backgroundRepeat: this.repeat ?? 'no-repeat',
          }}
        />
        {skeleton && (
          <span
            data-part="skeleton"
            data-state="loading"
            style={{ position: 'absolute', inset: '0' }}
          >
            <empty-tortilla-skeleton
              live={this.live}
              variant={this.skeletonVariant ?? 'rect'}
              outerClass={this.skeletonClass}
            />
          </span>
        )}
        {this.overlay && (
          <div
            data-part="overlay"
            class={this.overlayClass}
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: '0',
              background: this.overlay,
              pointerEvents: 'none',
            }}
          />
        )}
        <div data-part="content" class={this.contentClass} style={{ position: 'relative' }}>
          <slot />
        </div>
      </div>
    );
  }
}

/**
 * A URL as a CSS `url("…")` value. A `"` or `\` would end or break the quoted string, and a
 * newline is not allowed in one, so the whole declaration would be dropped while the
 * preloader had loaded the image fine: they are escaped as CSS escapes (`\22 `, `\5c `,
 * `\a `), which resolve to the same URL.
 */
function cssUrl(url: string): string {
  const escaped = url.replace(/["\\\n\r\f]/g, (c) => `\\${c.charCodeAt(0).toString(16)} `);
  return `url("${escaped}")`;
}
