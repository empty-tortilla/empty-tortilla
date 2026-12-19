import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import { whileConnected } from '../../../utils/while-connected';

/**
 * `empty-tortilla-affix` — pins its content to a fixed position once the page
 * scrolls it past a given offset from the viewport top (cf. Ant Design Affix).
 *
 * Uses an `IntersectionObserver` on an invisible 1px sentinel (not a scroll
 * listener) to detect the pin point — the same technique commonly used to
 * detect `position: sticky` engaging. While pinned, the wrapper's own height is
 * locked to its pre-pin measured height so the rest of the page doesn't jump
 * when the content leaves normal flow, and the pinned content follows the
 * wrapper's current width (a resize, rotation or zoom re-measures it).
 *
 * ```html
 * <empty-tortilla-affix offset="16">
 *   <div>I pin 16px from the top once scrolled past</div>
 * </empty-tortilla-affix>
 * ```
 *
 * ## Slots
 * - (default) — the content to pin
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`/`contentClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="affix"]`/`[data-part="content"]`
 * - **State CSS**: `[data-part="content"][data-state="pinned"|"default"]`
 *
 * The outer element (outer `<div>` (stays in normal flow; height-locked while pinned)) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="affix"]` or the `empty-tortilla-affix` tag.
 * @part content - The pinned content `<div>` (gets `position: fixed` while pinned)
 */
@Component({
  tag: 'empty-tortilla-affix',
  shadow: false,
})
export class EmptyTortillaAffix {
  @Element() host!: HTMLElement;

  private rootEl?: HTMLElement;
  private sentinelEl?: HTMLElement;
  private contentEl?: HTMLElement;
  /**
   * The wrapper's width once the pin has rendered; a later width is applied as a delta.
   * Unset until then: a shrink-to-fit wrapper (a flex-row item, an inline-block or float
   * parent) collapses when the content leaves flow, and that collapse is the pin, not a resize.
   */
  private pinnedRootWidth?: number;

  /**
   * The intersection observer on the sentinel, plus a resize observer on the in-flow wrapper
   * and the content (it re-measures the pinned box). Wired through `whileConnected` so a DOM
   * move re-arms it; `restart()` rebuilds it for a new `offset` or on re-enable, and the fresh
   * observer delivers an initial entry, so a page already scrolled past pins at once.
   */
  private wiring = whileConnected(() => {
    const io = this.createObserver();
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => this.remeasure());
      if (this.rootEl) ro.observe(this.rootEl);
      if (this.contentEl) ro.observe(this.contentEl);
    }
    return () => {
      io?.disconnect();
      ro?.disconnect();
    };
  });

  // --- Behavior ---

  /** Distance in px from the top of the viewport at which the content pins. */
  @Prop() offset: number = 0;

  /** Disables pinning entirely — content stays in normal flow regardless of scroll. */
  @Prop({ reflect: true }) disabled?: boolean;

  // --- State ---

  @State() private pinned = false;
  @State() private measuredWidth?: number;
  @State() private measuredHeight?: number;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the content `<div>`. */
  @Prop() contentClass?: string;

  // --- Events ---

  /** Fires whenever the pinned state changes, with the new value. */
  @Event() emptyTortillaAffixChange!: EventEmitter<boolean>;

  @Watch('disabled')
  onDisabledChange(disabled: boolean | undefined) {
    if (disabled) this.setPinned(false);
    // Re-observe: the observer only reports crossings, so without a fresh initial entry a page
    // already scrolled past would stay unpinned until the sentinel crossed again.
    else this.wiring.restart();
  }

  @Watch('offset')
  onOffsetChange() {
    // The offset is baked into the observer's rootMargin.
    this.wiring.restart();
  }

  componentDidLoad() {
    this.wiring.start();
  }

  componentDidRender() {
    if (this.pinned && this.pinnedRootWidth === undefined) this.remeasure();
  }

  connectedCallback() {
    this.wiring.resume();
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  private createObserver(): IntersectionObserver | undefined {
    if (typeof IntersectionObserver === 'undefined' || !this.sentinelEl) return undefined;
    // Inline fallback, not the component default: newSpecPage()'s (and, seen live
    // here, some real bundler/hydration paths') first render pass doesn't apply a
    // non-mutable @Prop's declared initializer — an unguarded `this.offset`
    // here renders as "-undefinedpx ..." which IntersectionObserver's constructor
    // throws a SyntaxError on outright.
    const offset = this.offset || 0;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry || this.disabled) return;
        // Scrolled past above the offset line (the offset-shrunk root's top edge), not merely
        // out of view below. Comparing with 0 missed a gradual scroll: the sentinel leaves the
        // shrunk root while its top is still just under `offset`, and no later entry follows.
        const line = entry.rootBounds?.top ?? offset;
        const shouldPin = !entry.isIntersecting && entry.boundingClientRect.top < line;
        this.setPinned(shouldPin);
      },
      { threshold: 0, rootMargin: `-${offset}px 0px 0px 0px` },
    );
    observer.observe(this.sentinelEl);
    return observer;
  }

  private setPinned(pinned: boolean) {
    if (pinned === this.pinned) return;
    if (pinned && this.contentEl) {
      const rect = this.contentEl.getBoundingClientRect();
      this.measuredWidth = rect.width;
      this.measuredHeight = rect.height;
    }
    this.pinnedRootWidth = undefined;
    this.pinned = pinned;
    this.emptyTortillaAffixChange.emit(pinned);
  }

  /**
   * While pinned, the fixed content takes the in-flow wrapper's current width (a stale pixel
   * width set at pin time ran off a narrowed or rotated viewport, unreachable by scrolling),
   * and the wrapper keeps reserving the content's current height.
   */
  private remeasure() {
    if (!this.pinned || !this.rootEl || !this.contentEl || this.measuredWidth === undefined) return;
    // Not rendered pinned yet: a baseline read now would miss the wrapper's collapse.
    if (this.contentEl.style.position !== 'fixed') return;
    // As a delta, so the wrapper's padding and the content's margins keep the gap they had.
    const rootWidth = this.rootEl.getBoundingClientRect().width;
    // The first read after the pin rendered is the baseline (it absorbs the pin's own collapse).
    if (this.pinnedRootWidth !== undefined) {
      const width = Math.max(0, this.measuredWidth + rootWidth - this.pinnedRootWidth);
      if (width !== this.measuredWidth) this.measuredWidth = width;
    }
    this.pinnedRootWidth = rootWidth;
    const height = this.contentEl.getBoundingClientRect().height;
    if (height !== this.measuredHeight) this.measuredHeight = height;
  }

  render() {
    const offset = this.offset || 0;
    const state = this.pinned ? 'pinned' : 'default';
    const rootStyle: Record<string, string> =
      this.pinned && this.measuredHeight !== undefined
        ? { position: 'relative', minHeight: `${this.measuredHeight}px` }
        : { position: 'relative' };
    const contentStyle: Record<string, string> = this.pinned
      ? {
          position: 'fixed',
          top: `${offset}px`,
          width: this.measuredWidth !== undefined ? `${this.measuredWidth}px` : 'auto',
        }
      : {};

    return (
      <div
        data-empty-tortilla-component-name="affix"
        class={this.outerClass}
        style={rootStyle}
        ref={(el) => (this.rootEl = el)}
      >
        <div
          data-part="sentinel"
          ref={(el) => (this.sentinelEl = el)}
          style={{
            position: 'absolute',
            top: '0',
            left: '0',
            height: '1px',
            width: '1px',
            pointerEvents: 'none',
          }}
        />
        <div
          data-part="content"
          data-state={state}
          class={this.contentClass}
          ref={(el) => (this.contentEl = el)}
          style={contentStyle}
        >
          <slot />
        </div>
      </div>
    );
  }
}
