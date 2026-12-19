import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import { onReducedMotionChange, prefersReducedMotion } from '../../../utils/reduced-motion';
import { resolveDirection } from '../../../utils/direction';
import { observeChildren } from '../../../utils/observe-children';
import { ScrollRegion } from '../../../utils/scroll-region';
import { whileConnected } from '../../../utils/while-connected';

/** Which way a marquee's content moves across the screen. */
export type MarqueeDirection = 'left' | 'right';

/** Attributes that name or point at an element by id: a copy would duplicate or mis-aim them. */
const ID_ATTRS = [
  'id',
  'for',
  'name',
  'form',
  'aria-labelledby',
  'aria-describedby',
  'aria-controls',
  'aria-owns',
  'aria-activedescendant',
  'aria-details',
  'aria-errormessage',
  'aria-flowto',
];

/**
 * `empty-tortilla-marquee` — continuously scrolling content loop (a ticker).
 *
 * Renders the slotted content once, then clones it once more internally (an
 * `aria-hidden` duplicate) so the two copies can scroll seamlessly end-to-end —
 * the classic marquee technique. Animates via the Web Animations API
 * (`element.animate()`), not CSS `@keyframes`, so multiple instances on one
 * page never collide over a shared keyframe name.
 *
 * ```html
 * <empty-tortilla-marquee speed="60">
 *   <span>Breaking news — this just in —</span>
 * </empty-tortilla-marquee>
 * ```
 *
 * ## The clone
 * The duplicate is `inert` as well as `aria-hidden` (its links and buttons are not tab stops),
 * carries no `id`, `for`, `name` or id reference (`aria-labelledby`, …), and every library
 * component inside it is a static `<span>` shell with the host's attributes and its rendered
 * children, so nothing in it renders a second time. Style the content by class or attribute
 * rather than by a component's tag name, or the two halves differ. It is rebuilt whenever the
 * content changes (text, children, size), and the loop distance is measured from the layout,
 * so a late-loading image, a marquee shown after load and any CSS `gap` all loop seamlessly.
 *
 * ## Pausing
 * Keyboard focus inside the content pauses it, after first moving the loop so the focused
 * element is in view (a link that had scrolled past the edge comes back); focus leaving resumes
 * it. A pointer hovering the content pauses it too (`pauseOnHover`, on by default).
 *
 * Motion that runs on its own needs a way to stop it (WCAG 2.2.2): `controls` renders a
 * play/pause button before the content, or set `paused` from a control of your own. The button
 * writes `paused` and fires `emptyTortillaMarqueePauseChange`. Its name says what pressing it
 * does (`pauseLabel` / `playLabel`), so it has no `aria-pressed`. Hovering or focusing the
 * button does not pause anything: Play starts the motion at once. It sits above the moving
 * track (`position: relative; z-index: 1`), so the content passes beneath it and never covers
 * it; give it a background to hide what passes under it.
 *
 * ## Direction
 * `direction` is physical (`left` / `right`), and the loop stays seamless in RTL too.
 *
 * ## Reduced motion
 * Automatically respects `prefers-reduced-motion: reduce` — when set, the
 * animation never starts and only a single, static, non-duplicated copy of the
 * content renders (no clone at all). Set `disableAnimations` to force the same
 * static behavior regardless of the user's OS preference. The static box scrolls
 * horizontally (`overflow-x: auto`) so nothing is cut off; while its content overflows it is a
 * focusable `role="region"`, named by `ariaLabel`, that the arrow keys scroll.
 *
 * ## Slots
 * - (default) — the content to scroll
 * - `play-pause-button` — custom content for the play/pause button (with `controls`), in place of
 *   the ⏸ / ▶ glyph; show the icon for each state off the button's `data-state`
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`/`trackClass`/`playPauseButtonClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="marquee"]`/`[data-part="track"]`/`[data-part="content"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="marquee"][data-state="animating"|"static"]`
 *
 * The outer element (outer `<div>`, `overflow: hidden` while animating) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="marquee"]` or the `empty-tortilla-marquee` tag.
 * @part play-pause-button - The play/pause `<button>` (with `controls`, while animating);
 *   `data-state="playing" | "paused"`
 * @part track - The `<div>` that actually translates — contains the real
 *   content plus (while animating) its `aria-hidden` clone
 * @part content - `<div>` wrapping the real (non-cloned) slotted content
 * @part content-clone - the `aria-hidden`, `inert` duplicate of `content` (animating only)
 */
@Component({
  tag: 'empty-tortilla-marquee',
  shadow: false,
})
export class EmptyTortillaMarquee {
  @Element() host!: HTMLElement;

  private trackEl?: HTMLElement;
  private contentEl?: HTMLElement;
  private cloneEl?: HTMLElement;
  private outerEl?: HTMLElement;
  private animation?: Animation;
  /** The content width the running animation was built for. */
  private animatedWidth = 0;
  private hovered = false;
  /** The pointer is over the play/pause button, not the content: hovering it pauses nothing. */
  private overControl = false;
  /** Keyboard focus is inside the content (not on the play/pause button). */
  private focusWithin = false;
  /** The running loop's translation: from `from` to `to` px over `duration` ms. */
  private travel = { from: 0, to: 0, duration: 0 };
  private region = new ScrollRegion(() => this.ariaLabel ?? undefined);

  /**
   * Re-attached after a DOM move: the reduced-motion subscription, the content observers (a
   * resize or a text/children change rebuilds the clone and re-measures) and the animation.
   */
  private wiring = whileConnected(() => {
    // The OS setting flipping mid-session has to reach `isStatic`, so the state is updated
    // before the animation is re-synced — a listener that only re-synced would read the old value.
    const stopMotion = onReducedMotionChange((reduced) => {
      this.reducedMotion = reduced;
      this.syncAnimation();
    });
    const content = this.contentEl;
    const stopChildren = content
      ? observeChildren(content, () => this.onContentChange(), {
          subtree: true,
          characterData: true,
        })
      : () => {};
    let resize: ResizeObserver | undefined;
    if (content && typeof ResizeObserver !== 'undefined') {
      resize = new ResizeObserver(() => this.onContentResize());
      resize.observe(content);
    }
    this.syncAnimation();
    return () => {
      stopMotion();
      stopChildren();
      resize?.disconnect();
      this.stopAnimation();
      // The region is not torn down: its resize observer follows the box across a move, and
      // `ScrollRegion.disconnect()` would forget the attributes it wrote.
    };
  });

  // --- Behavior ---

  /** Scroll speed in px/second. */
  @Prop() speed: number = 40;

  /** Which way the content scrolls. */
  @Prop() direction: MarqueeDirection = 'left';

  /** Gap between the content and its looping clone. Accepts a CSS length or a plain number (treated as px). */
  @Prop() gap: string | number = 32;

  /** Pauses the animation while a pointer hovers the marquee. On by default. */
  @Prop() pauseOnHover: boolean = true;

  /**
   * Stops the motion where it is, until set back to `false`. Set it from a pause control of your
   * own, or use `controls`.
   */
  @Prop({ mutable: true }) paused: boolean = false;

  /** Renders a play/pause button before the content, so anyone can stop the motion. */
  @Prop() controls: boolean = false;

  /** Accessible name of the play/pause button while the content moves. */
  @Prop() pauseLabel: string = 'Pause';

  /** Accessible name of the play/pause button while the content is stopped. */
  @Prop() playLabel: string = 'Play';

  /** Fires when the user presses the play/pause button, with the new `paused` value. */
  @Event() emptyTortillaMarqueePauseChange!: EventEmitter<boolean>;

  /**
   * Forces the static (non-animating, non-duplicated) state regardless of the
   * user's OS `prefers-reduced-motion` setting. The OS setting is already
   * respected automatically — this is only for an explicit override.
   */
  @Prop() disableAnimations?: boolean;

  // --- State ---

  @State() private reducedMotion = false;

  /**
   * Names the static box (reduced motion, `disableAnimations`) while its content overflows,
   * when it is a focusable, scrollable `role="region"`. An `aria-label` on the host is moved
   * here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the track `<div>`. */
  @Prop() trackClass?: string;

  /** CSS class(es) on the play/pause `<button>` (`controls`). */
  @Prop() playPauseButtonClass?: string;

  componentWillLoad() {
    // Read the initial value here, not componentDidLoad — setting @State() after
    // the first render triggers an extra render Stencil warns about (and, seen
    // live, cascades into a mock-doc-only crash in its own warning printer).
    this.reducedMotion = prefersReducedMotion();
  }

  componentWillRender() {
    // The label names the static scroll box, not the role-less host (axe:
    // aria-prohibited-attr) — at load and whenever a framework sets the attribute later.
    // Read it first: removing the attribute resets the prop.
    if (!this.host.hasAttribute('aria-label')) return;
    const ariaLabel = this.host.getAttribute('aria-label');
    this.host.removeAttribute('aria-label');
    this.ariaLabel = ariaLabel;
  }

  componentDidLoad() {
    // The change listener (for the OS setting flipping live) and the actual
    // clone/animation setup both need the real DOM refs, only available now.
    this.wiring.start();
  }

  connectedCallback() {
    this.wiring.resume();
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  componentDidRender() {
    this.region.sync(this.outerEl);
  }

  @Watch('disableAnimations')
  onDisableAnimationsChange() {
    this.syncAnimation();
  }

  @Watch('paused')
  @Watch('pauseOnHover')
  onPausedChange() {
    this.syncPlayState();
  }

  // speed/direction/gap all feed startAnimation()'s duration/keyframe math but
  // none of them are read anywhere else in render() that would otherwise force
  // a restart — without these, changing any of them (e.g. live via a
  // Storybook Controls panel) silently keeps the old, already-running
  // animation going forever.
  @Watch('speed')
  @Watch('direction')
  @Watch('gap')
  onAnimationParamsChange() {
    if (!this.isStatic) this.startAnimation();
  }

  private get isStatic(): boolean {
    return !!this.disableAnimations || this.reducedMotion;
  }

  private syncAnimation() {
    if (this.isStatic) {
      this.removeClone();
      this.stopAnimation();
    } else {
      this.ensureClone();
      this.startAnimation();
    }
  }

  private ensureClone() {
    if (this.cloneEl || !this.contentEl || !this.trackEl) return;
    const clone = buildClone(this.contentEl);
    this.trackEl.appendChild(clone);
    this.cloneEl = clone;
  }

  /** The content's text or children changed: the clone is a stale copy. */
  private onContentChange() {
    if (this.isStatic || !this.cloneEl) return;
    this.removeClone();
    this.ensureClone();
    this.onContentResize();
  }

  /** The content was sized late (images, shown after load) or resized: re-measure. */
  private onContentResize() {
    if (this.isStatic || !this.contentEl) return;
    const width = this.contentEl.getBoundingClientRect().width;
    if (width !== this.animatedWidth || !this.animation) this.startAnimation();
  }

  private removeClone() {
    this.cloneEl?.remove();
    this.cloneEl = undefined;
  }

  private stopAnimation() {
    this.animation?.cancel();
    this.animation = undefined;
    this.animatedWidth = 0;
  }

  private startAnimation() {
    if (!this.trackEl || typeof this.trackEl.animate !== 'function' || !this.contentEl) return;
    const contentRect = this.contentEl.getBoundingClientRect();
    const contentWidth = contentRect.width;
    if (contentWidth <= 0) {
      // Not laid out yet (hidden, images pending): the resize observer starts it later.
      this.stopAnimation();
      return;
    }
    // The distance from the layout, not from the `gap` prop: any CSS length (`2rem`, `0`,
    // `calc()`) and the consumer's own gap class are what the browser renders.
    const distance = this.cloneEl
      ? Math.abs(this.cloneEl.getBoundingClientRect().left - contentRect.left)
      : contentWidth + (parseFloat(getComputedStyle(this.trackEl).columnGap) || 0);
    const speed = this.speed || 40;
    const duration = (distance / speed) * 1000;
    // In RTL the track starts at the inline end and the clone sits to the content's left, so
    // the offsets mirror: the clone is what scrolls in either way.
    const rtl = resolveDirection(this.host) === 'rtl';
    const left = (this.direction || 'left') === 'left';
    const [from, to] = rtl
      ? left
        ? [distance, 0]
        : [0, distance]
      : left
        ? [0, -distance]
        : [-distance, 0];

    this.stopAnimation();
    this.animatedWidth = contentWidth;
    this.travel = { from, to, duration };
    this.animation = this.trackEl.animate(
      [{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }],
      { duration, iterations: Infinity, easing: 'linear' },
    );
    this.syncPlayState();
  }

  /** Paused by `paused`, while focus is in the content, or while it is hovered (`pauseOnHover`). */
  private syncPlayState() {
    if (!this.animation) return;
    const hoverPauses = (this.pauseOnHover ?? true) && this.hovered && !this.overControl;
    if (this.paused || this.focusWithin || hoverPauses) this.animation.pause();
    else this.animation.play();
  }

  /**
   * Moves the paused loop so `el` is inside the box. The real copy translates from `from` to
   * `to`; the translation is clamped to that range, so it is always the real element (never its
   * inert clone) that comes into view.
   */
  private bringIntoView(el: Element) {
    const animation = this.animation;
    const outer = this.outerEl;
    const { from, to, duration } = this.travel;
    if (!animation || !outer || duration <= 0 || from === to) return;
    // Focus may have scrolled the clipped box itself; the loop does the moving instead.
    outer.scrollLeft = 0;
    const box = outer.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    let shift = 0;
    if (rect.left < box.left) shift = box.left - rect.left;
    else if (rect.right > box.right) shift = Math.max(box.right - rect.right, box.left - rect.left);
    if (shift === 0) return;
    const time = Number(animation.currentTime) || 0;
    const turns = Math.floor(time / duration);
    const now = from + ((to - from) * (time - turns * duration)) / duration;
    const lo = Math.min(from, to);
    const hi = Math.max(from, to);
    const target = Math.min(hi, Math.max(lo, now + shift));
    animation.currentTime = turns * duration + ((target - from) / (to - from)) * duration;
  }

  private togglePaused = () => {
    this.paused = !this.paused;
    this.emptyTortillaMarqueePauseChange.emit(this.paused);
  };

  private handleMouseEnter = () => {
    this.hovered = true;
    this.syncPlayState();
  };

  private handleMouseLeave = () => {
    this.hovered = false;
    this.syncPlayState();
  };

  // The play/pause button is not the content: a pointer on it (about to press Play) does not
  // hold the motion.
  private handleControlEnter = () => {
    this.overControl = true;
    this.syncPlayState();
  };

  private handleControlLeave = () => {
    this.overControl = false;
    this.syncPlayState();
  };

  // Only focus in the content pauses (to read or follow a link there). Focus on the play/pause
  // button does not: pressing Play there must start the motion, not wait for focus to leave.
  private handleFocusin = (e: FocusEvent) => {
    const target = e.target as Element | null;
    const inContent = !!target && !!this.contentEl?.contains(target);
    this.focusWithin = inContent;
    this.syncPlayState();
    if (target && inContent) this.bringIntoView(target);
  };

  private handleFocusout = (e: FocusEvent) => {
    if (this.contentEl?.contains(e.relatedTarget as Node | null)) return;
    this.focusWithin = false;
    this.syncPlayState();
  };

  render() {
    const state = this.isStatic ? 'static' : 'animating';
    // A plain number, or a numeric string from the attribute (`gap="20"`), is px.
    const raw = this.gap ?? 32;
    const gap =
      typeof raw === 'number' || /^\d+(?:\.\d+)?$/.test(raw.trim()) ? `${raw}px` : raw || '32px';
    const showControl = !!this.controls && !this.isStatic;
    const paused = !!this.paused;

    return (
      <div
        data-empty-tortilla-component-name="marquee"
        data-state={state}
        class={this.outerClass}
        ref={(el) => (this.outerEl = el)}
        // Static: one copy that may be wider than the box, so it scrolls instead of being cut
        // off (the ScrollRegion makes it a focusable region while it overflows).
        style={
          this.isStatic
            ? { overflowX: 'auto', overflowY: 'hidden', overscrollBehaviorX: 'contain' }
            : { overflow: 'hidden' }
        }
        onMouseEnter={this.handleMouseEnter}
        onMouseLeave={this.handleMouseLeave}
        onFocusin={this.handleFocusin}
        onFocusout={this.handleFocusout}
      >
        {showControl && (
          <button
            data-part="play-pause-button"
            class={this.playPauseButtonClass}
            type="button"
            data-state={paused ? 'paused' : 'playing'}
            // The name says the action, so no aria-pressed (as carousel's rotation control).
            aria-label={paused ? (this.playLabel ?? 'Play') : (this.pauseLabel ?? 'Pause')}
            // Above the track, which is its own layer (`will-change`) and comes later: the
            // content passes beneath the button instead of covering it and taking its clicks.
            style={{ position: 'relative', zIndex: '1' }}
            onClick={this.togglePaused}
            onMouseEnter={this.handleControlEnter}
            onMouseLeave={this.handleControlLeave}
          >
            <slot name="play-pause-button">{paused ? '▶' : '⏸'}</slot>
          </button>
        )}
        <div
          data-part="track"
          data-state={state}
          class={this.trackClass}
          ref={(el) => (this.trackEl = el)}
          style={{ display: 'inline-flex', gap, willChange: 'transform' }}
        >
          <div
            data-part="content"
            ref={(el) => (this.contentEl = el)}
            style={{ display: 'inline-flex', flexShrink: '0' }}
          >
            <slot />
          </div>
        </div>
      </div>
    );
  }
}

/**
 * The looping copy of `content`: `aria-hidden` and `inert` (out of the accessibility tree and
 * the tab order), with no ids or id references, and with every custom element that renders
 * into its own light DOM (a library component) replaced by a `<span>` shell holding its rendered
 * children — a copied host would upgrade and render again around what it already rendered.
 * An element with a shadow root (`iconify-icon`) is kept: its copy renders its own shadow.
 */
function buildClone(content: HTMLElement): HTMLElement {
  const clone = content.cloneNode(true) as HTMLElement;
  // Same structure, same order: the original tells which copies are hosts with no shadow root.
  const originals = Array.from(content.querySelectorAll('*'));
  const copies = Array.from(clone.querySelectorAll('*'));
  const registry = typeof customElements !== 'undefined' ? customElements : undefined;
  copies.forEach((copy, i) => {
    const tag = copy.tagName.toLowerCase();
    if (!tag.includes('-') || !registry?.get(tag) || originals[i]?.shadowRoot) return;
    const shell = copy.ownerDocument.createElement('span');
    for (const attr of Array.from(copy.attributes)) shell.setAttribute(attr.name, attr.value);
    while (copy.firstChild) shell.appendChild(copy.firstChild);
    copy.replaceWith(shell);
  });
  for (const el of [clone, ...Array.from(clone.querySelectorAll('*'))]) {
    for (const attr of ID_ATTRS) el.removeAttribute(attr);
  }
  clone.setAttribute('data-part', 'content-clone');
  clone.setAttribute('aria-hidden', 'true');
  clone.setAttribute('inert', '');
  return clone;
}
