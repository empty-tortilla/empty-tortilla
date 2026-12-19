import {
  Component,
  Element,
  Event,
  EventEmitter,
  Method,
  Prop,
  State,
  Watch,
  forceUpdate,
  h,
} from '@stencil/core';
import { fillTemplate } from '../../../utils/format';
import { formatNumber } from '../../../utils/number-format';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { SrStatus } from '../../../utils/sr-status';
import { type LiveMode } from '../../../utils/live';
import { inlineArrowKeys, inlineSign, logicalArrowKey } from '../../../utils/direction';
import { onReducedMotionChange, prefersReducedMotion } from '../../../utils/reduced-motion';
import { nextRovingIndex } from '../../../utils/roving-focus';
import { hasModifier } from '../../../utils/keys';
import { startPointerDrag } from '../../../utils/drag';
import { whileConnected } from '../../../utils/while-connected';
import { adoptHostAria } from '../../../utils/form-control';
import { resolveLocale } from '../../../utils/locale';
import { uniqueId } from '../../../utils/id';

type SlideEl = HTMLElement & {
  active?: boolean;
  slideIndex?: number;
  slideTotal?: number;
  positionLabel?: string;
  roleDescription?: string;
  locale?: string;
};

/** Travel (px) along the inline axis that makes a touch swipe change the slide. */
const SWIPE_DISTANCE = 40;

/**
 * `empty-tortilla-carousel` — headless carousel / slideshow.
 *
 * Use with `empty-tortilla-carousel-slide` children:
 * ```html
 * <empty-tortilla-carousel aria-label="Featured products">
 *   <empty-tortilla-carousel-slide>Slide 1</empty-tortilla-carousel-slide>
 *   <empty-tortilla-carousel-slide>Slide 2</empty-tortilla-carousel-slide>
 * </empty-tortilla-carousel>
 * ```
 *
 * ## Where the arrows go
 * By default the arrows are named "Previous slide" / "Next slide", which says nothing about
 * where they land. `destinationLabels` names them by their destination instead — "Previous
 * slide, 2 of 5", "Next slide, 4 of 5" (BBC GEL) — through `previousDestinationLabel` and
 * `nextDestinationLabel`, whose `{index}` and `{total}` are formatted for `locale`. A looping
 * arrow names the slide it wraps to; a disabled arrow keeps its plain name.
 *
 * ## Autoplay
 * `autoplay` rotates the slides and adds a play/pause button (WCAG 2.2.2), following the APG
 * Carousel pattern:
 * - the button's name says what pressing it does ("Pause autoplay" / "Start autoplay"); it has
 *   no `aria-pressed`, and `data-state="playing" | "paused"` on it is the styling hook;
 * - a pause from the button holds: nothing but the button starts rotation again;
 * - keyboard focus entering the carousel pauses it the same way (the button then reads "Start
 *   autoplay"), and focus leaving does not resume it. Once the user has pressed Start, focus
 *   inside no longer pauses it;
 * - a mouse hovering the carousel only suspends the timer: the button does not change and
 *   rotation resumes when the pointer leaves (unless it was paused);
 * - under `prefers-reduced-motion` it starts paused; pressing the button still starts it.
 *
 * ## Swipe
 * On touch and pen, a horizontal swipe across the viewport goes to the next slide (leftwards)
 * or the previous one (rightwards), mirrored in RTL. The viewport carries
 * `touch-action: pan-y pinch-zoom`, so a vertical swipe still scrolls the page and a pinch still
 * zooms it (the second finger cancels the swipe). A drag that starts on a control owning a
 * sideways drag is left to it: a form field, a slider, a `draggable` item, a drag surface
 * (`touch-action` without horizontal panning, such as a signature pad) or a nested carousel.
 * `swipe="false"` turns it off. The arrow buttons,
 * the indicators and the viewport's arrow keys stay the single-pointer and keyboard paths.
 *
 * ## Keyboard
 * The viewport is a named group and one Tab stop: the arrow keys go to the previous or next
 * slide (mirrored in RTL) and Home / End to the first or last; its description says so
 * (`viewportHint`). The indicators are a toolbar: one Tab stop, the arrow keys move between
 * them. With `autoplay`, the play/pause button comes first, before the slides, so a screen
 * reader reaches it before the content that changes (APG Carousel).
 *
 * ## Slides added, removed or reordered
 * The carousel follows the slide that is showing, not its position: reorder the slides or
 * remove one before it and the same slide stays on screen, with its new position. When the
 * shown slide itself is removed, the one that takes its place is shown.
 *
 * ## Slots
 * - (default)        — `empty-tortilla-carousel-slide` children
 * - `previous-button` — custom content for the Previous button (default: ‹)
 * - `next-button`    — custom content for the Next button (default: ›)
 * - `play-pause-button` — custom content for the Play/Pause button (autoplay only)
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="..."]`
 * - **State CSS**: `[data-part="indicator"][data-state="active"]`
 *
 * The outer element (outer `<div>` with `role="region"`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="carousel"]` or the `empty-tortilla-carousel` tag.
 * @part viewport         - Inner `<div>` wrapping the slides slot (`role="group"`, one Tab stop)
 * @part previous-button  - Previous slide `<button>`; at the first slide without `loop` it is
 *                          `aria-disabled="true"` with `data-state="disabled"` (it keeps focus)
 * @part next-button      - Next slide `<button>`; likewise at the last slide
 * @part play-pause-button - Play/Pause `<button>` (present only when `autoplay` is set);
 *                          `data-state="playing" | "paused"`
 * @part indicators       - Container `<div>` holding the indicator buttons (`role="toolbar"`)
 * @part indicator        - Per-slide indicator `<button>`
 */
@Component({
  tag: 'empty-tortilla-carousel',
  shadow: false,
})
export class EmptyTortillaCarousel {
  @Element() host!: HTMLElement;

  private autoplayTimer: ReturnType<typeof setInterval> | null = null;
  private viewportEl?: HTMLElement;
  /** Whether the wiring is live (connected and loaded): the timer runs only then. */
  private wired = false;
  /** The user pressed Start: keyboard focus inside no longer pauses rotation. */
  private userStarted = false;
  /** A touch swipe is under way: rotation waits for it. */
  private swiping = false;
  private swipeStartX = 0;
  private swipeStartY = 0;
  /** The slide on screen: the index is re-derived from it when slides move. */
  private activeSlide?: HTMLElement;
  /** The slides in order at the last sync, to see a reorder. */
  private slideOrder: HTMLElement[] = [];
  private hintId = uniqueId('carousel-hint');

  /**
   * Re-attached after a DOM move: the slide observer, the reduced-motion subscription and the
   * autoplay timer. A slide appended to the host after load is adopted into the viewport.
   */
  private wiring = whileConnected(() => {
    this.wired = true;
    const stopObserver = observeChildren(this.host, () => this.syncSlides(), { subtree: true });
    // Autoplay stops the moment the OS setting flips to "reduce" mid-session.
    const stopMotion = onReducedMotionChange((reduced) => {
      if (!reduced) return;
      this.paused = true;
      this.userStarted = false;
      this.syncTimer();
    });
    this.syncTimer();
    return () => {
      this.wired = false;
      stopObserver();
      stopMotion();
      this.syncTimer();
    };
  });

  // --- Content ---

  /**
   * Accessible name of the carousel region. An `aria-label` on the host is moved here (and off
   * the host).
   */
  @Prop({ mutable: true }) ariaLabel: string | null = 'Slideshow';

  /**
   * Id(s) of the element(s) that name the carousel region, instead of `ariaLabel`. An
   * `aria-labelledby` on the host is moved here.
   */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Spoken role of the carousel region (`aria-roledescription`); translate it with the page. */
  @Prop() roleDescription: string = 'carousel';

  /** Spoken role of each slide (`aria-roledescription`). Forwarded to every slide. */
  @Prop() slideRoleDescription: string = 'slide';

  // --- Behavior ---

  /** Wrap from last slide to first (and vice-versa). Defaults to `true`. */
  @Prop() loop: boolean = true;

  /**
   * Enable automatic slide advancement, with a play/pause button. Hover suspends it, keyboard
   * focus and the button pause it (see the class doc). Under `prefers-reduced-motion` it starts
   * paused and runs only once the user presses the button.
   */
  @Prop() autoplay: boolean = false;

  /** Change slides with a horizontal touch or pen swipe on the viewport. See the class doc. */
  @Prop() swipe: boolean = true;

  /** Milliseconds between automatic slide advances. Defaults to `4000`. */
  @Prop() autoplayInterval: number = 4000;

  // --- Class props ---

  /** CSS class(es) on `[data-empty-tortilla-component-name="carousel"]`. */
  @Prop() outerClass?: string;

  /** BCP 47 locale for the numbers in labels and announcements; the page's own when unset. */
  @Prop() locale?: string;

  /** CSS class(es) on `[data-part="viewport"]`. */
  @Prop() viewportClass?: string;

  /** CSS class(es) on `[data-part="previous-button"]`. */
  @Prop() previousButtonClass?: string;

  /** CSS class(es) on `[data-part="next-button"]`. */
  @Prop() nextButtonClass?: string;

  /** CSS class(es) on `[data-part="indicators"]`. */
  @Prop() indicatorsClass?: string;

  /** CSS class(es) on each `[data-part="indicator"]`. */
  @Prop() indicatorClass?: string;

  /** CSS class(es) on `[data-part="play-pause-button"]`. */
  @Prop() playPauseButtonClass?: string;

  // --- Internal state ---

  @State() private currentIndex: number = 0;
  @State() private slideCount: number = 0;
  /** Rotation is paused: by the button, by keyboard focus inside, or by reduced motion. */
  @State() private paused: boolean = false;
  /** A mouse is over the carousel: rotation is suspended, the button unchanged. */
  @State() private hovered: boolean = false;
  @State() private liveText: string = '';

  /** Accessible name for the previous-slide button. */
  @Prop() previousSlideLabel: string = 'Previous slide';

  /** Accessible name for the next-slide button. */
  @Prop() nextSlideLabel: string = 'Next slide';

  /** Name the arrows by the slide they go to. See the class doc. */
  @Prop() destinationLabels: boolean = false;

  /** Previous arrow's name with `destinationLabels`; `{index}` and `{total}` of the destination. */
  @Prop() previousDestinationLabel: string = 'Previous slide, {index} of {total}';

  /** Next arrow's name with `destinationLabels`; `{index}` and `{total}` of the destination. */
  @Prop() nextDestinationLabel: string = 'Next slide, {index} of {total}';

  /** Accessible name of the viewport, the group that holds the slides. */
  @Prop() viewportLabel: string = 'Slides';

  /** Description of the viewport: how its keys work. */
  @Prop() viewportHint: string = 'Use the arrow keys to change slide';

  /** Accessible name for the slide-indicator toolbar. */
  @Prop() indicatorsLabel: string = 'Slide indicators';

  /** Accessible name of each indicator button; `{index}` is the 1-based slide number. */
  @Prop() goToSlideLabel: string = 'Go to slide {index}';

  /** Announced to assistive tech when the slide changes; `{index}` and `{total}`. */
  @Prop() slideAnnouncement: string = 'Slide {index} of {total}';

  /** Accessible name of each slide (`role="group"`); `{index}` and `{total}`. Forwarded to every slide. */
  @Prop() slidePositionLabel: string = '{index} of {total}';

  /** Accessible name of the play/pause button while autoplay is running. */
  @Prop() pauseAutoplayLabel: string = 'Pause autoplay';

  /** Accessible name of the play/pause button while autoplay is stopped. */
  @Prop() playAutoplayLabel: string = 'Start autoplay';

  /**
   * How urgently a screen reader hears a slide change: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   * Whatever it is set to, the region is silent while autoplay rotates the slides.
   */
  @Prop() live: LiveMode = 'polite';

  // --- Events ---

  /**
   * Fires when the user changes the slide (an arrow, an indicator, a key, a swipe) or autoplay
   * does, with the new slide's 0-based index. Not for `goToSlide()`, `previous()` or `next()`
   * calls, nor when slides are added, removed or reordered.
   */
  @Event() emptyTortillaCarouselChange!: EventEmitter<number>;

  // --- Lifecycle ---

  componentWillLoad() {
    this.currentIndex = this.currentIndex || 0;
    this.slideCount = this.slideCount || 0;
    this.paused = !!this.autoplay && prefersReducedMotion();
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  componentWillRender() {
    const slides = this.getSlides();
    const count = slides.length;
    if (count !== this.slideCount) {
      this.slideCount = count;
    }
    this.followActiveSlide(slides);
    const current = this.currentIndex || 0;
    this.activeSlide = slides[current];
    this.slideOrder = slides;
    const positionLabel = this.slidePositionLabel ?? '{index} of {total}';
    const roleDescription = this.slideRoleDescription ?? 'slide';
    const locale = resolveLocale(this.host, this.locale);
    slides.forEach((slide: SlideEl, i: number) => {
      slide.active = i === current;
      slide.slideIndex = i;
      slide.slideTotal = count;
      slide.positionLabel = positionLabel;
      slide.roleDescription = roleDescription;
      slide.locale = locale;
    });
  }

  componentDidLoad() {
    this.wiring.start();
  }

  connectedCallback() {
    if (this.wiring.resume()) this.syncSlides();
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  @Watch('autoplay')
  onAutoplayChange(on: boolean) {
    this.paused = !!on && prefersReducedMotion();
    this.userStarted = false;
    this.syncTimer();
  }

  @Watch('autoplayInterval')
  onAutoplayIntervalChange() {
    if (this.autoplayTimer === null) return;
    clearInterval(this.autoplayTimer);
    this.autoplayTimer = null;
    this.syncTimer();
  }

  // --- Private helpers ---

  private getSlides(): HTMLElement[] {
    return Array.from(this.host.querySelectorAll<SlideEl>('empty-tortilla-carousel-slide'));
  }

  /**
   * Slides added, removed or reordered: adopt late ones into the viewport, recount, follow the
   * slide on screen to its new index, and re-render so every slide's position label and the
   * indicators match the new order. Emits nothing: the user changed nothing.
   */
  private syncSlides() {
    adoptStrays(this.host, this.viewportEl, {
      accept: (child) => child.tagName.toLowerCase() === 'empty-tortilla-carousel-slide',
    });
    const slides = this.getSlides();
    if (slides.length !== this.slideCount) this.slideCount = slides.length;
    this.followActiveSlide(slides);
    const moved =
      slides.length !== this.slideOrder.length || slides.some((s, i) => s !== this.slideOrder[i]);
    if (moved) forceUpdate(this);
  }

  /**
   * Keeps the index on the slide that is showing. When that slide is gone, the index stays
   * where it was (clamped to the end), so the slide that took its place is shown.
   */
  private followActiveSlide(slides: HTMLElement[]) {
    const at = this.activeSlide ? slides.indexOf(this.activeSlide) : -1;
    if (at >= 0) {
      if (at !== this.currentIndex) this.currentIndex = at;
      return;
    }
    if ((this.currentIndex || 0) > slides.length - 1)
      this.currentIndex = Math.max(0, slides.length - 1);
  }

  /** Whether the slides rotate right now. */
  private get rotating(): boolean {
    return !!this.autoplay && !this.paused && !this.hovered && !this.swiping;
  }

  /** Start or stop the interval so it runs exactly while `rotating` and connected. */
  private syncTimer() {
    const run = this.wired && this.rotating;
    if (run && this.autoplayTimer === null) {
      this.autoplayTimer = setInterval(() => this.nextSlide(true), this.autoplayInterval || 4000);
    } else if (!run && this.autoplayTimer !== null) {
      clearInterval(this.autoplayTimer);
      this.autoplayTimer = null;
    }
  }

  /**
   * Shows slide `index` and announces it. `emit`: the user (or autoplay) did it, so the change
   * event fires; a method call does not fire it.
   */
  private go(index: number, emit: boolean) {
    const count = this.slideCount || 0;
    if (count === 0 || index < 0 || index >= count || index === (this.currentIndex || 0)) return;
    this.currentIndex = index;
    this.activeSlide = this.getSlides()[index];
    const locale = resolveLocale(this.host, this.locale);
    this.liveText = fillTemplate(this.slideAnnouncement ?? 'Slide {index} of {total}', {
      index: formatNumber(index + 1, locale),
      total: formatNumber(count, locale),
    });
    if (emit) this.emptyTortillaCarouselChange.emit(index);
  }

  private previousSlide(emit: boolean) {
    const count = this.slideCount || 0;
    if (count === 0) return;
    const current = this.currentIndex || 0;
    if (current > 0) this.go(current - 1, emit);
    else if (this.loop !== false) this.go(count - 1, emit);
  }

  private nextSlide(emit: boolean) {
    const count = this.slideCount || 0;
    if (count === 0) return;
    const current = this.currentIndex || 0;
    if (current < count - 1) this.go(current + 1, emit);
    else if (this.loop !== false) this.go(0, emit);
  }

  // --- Public API ---

  /** Go to a slide by its 0-based index. Does nothing when out of range. */
  @Method()
  async goToSlide(index: number): Promise<void> {
    this.go(index, false);
  }

  /** Go to the previous slide. */
  @Method()
  async previous(): Promise<void> {
    this.previousSlide(false);
  }

  /** Go to the next slide. */
  @Method()
  async next(): Promise<void> {
    this.nextSlide(false);
  }

  // --- Event handlers ---

  // Hover is a mouse's (or a hovering pen's): a touch tap fires pointerenter too, and treating
  // it as hover would suspend rotation until the next tap elsewhere.
  private handlePointerEnter = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    this.hovered = true;
    this.syncTimer();
  };

  private handlePointerLeave = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    this.hovered = false;
    this.syncTimer();
  };

  /**
   * Keyboard focus entering pauses rotation for good (APG Carousel): it resumes only from the
   * button. The focus a mouse or touch press puts on the button is not keyboard focus — it
   * must not pre-pause, or the press that follows would toggle rotation straight back on.
   */
  private handleFocusin = (e: FocusEvent) => {
    if (!this.autoplay || this.paused || this.userStarted) return;
    if (!isKeyboardFocus(e.target as Element)) return;
    this.paused = true;
    this.syncTimer();
  };

  private handleSwipeStart = (e: PointerEvent) => {
    if (this.swipe === false || e.pointerType === 'mouse' || !e.isPrimary) return;
    if (e.defaultPrevented || claimedInside(e, this.host)) return;
    // Captured on the touched element, never the viewport: a captured viewport would take the
    // click of a tap on a link inside the slide.
    const started = startPointerDrag(
      e,
      {
        onMove: () => {},
        onEnd: (end) => this.endSwipe(end),
      },
      e.target as Element,
      { owner: this.host },
    );
    if (!started) return;
    this.swipeStartX = e.clientX;
    this.swipeStartY = e.clientY;
    this.swiping = true;
    this.syncTimer();
  };

  private endSwipe(e: PointerEvent) {
    this.swiping = false;
    // pointercancel: the browser took the gesture (a vertical page scroll).
    if (e.type !== 'pointercancel') {
      const dx = (e.clientX - this.swipeStartX) * inlineSign(this.host);
      const dy = e.clientY - this.swipeStartY;
      if (Math.abs(dx) >= SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) this.nextSlide(true);
        else this.previousSlide(true);
      }
    }
    this.syncTimer();
  }

  private handleViewportKeyDown = (e: KeyboardEvent) => {
    // Only the viewport's own keys: an arrow pressed in a slide's input, slider, select or
    // link is that control's (and the slide it would leave goes inert, dropping focus).
    if (e.target !== e.currentTarget) return;
    // Alt+ArrowLeft is Back, Cmd+ArrowLeft too on macOS: not a slide change.
    if (hasModifier(e)) return;
    // Normalised so the cases below read as pure LTR: under RTL the inline arrows swap,
    // because the item visually to the right is the *previous* one along the inline axis.
    switch (logicalArrowKey(e.key, this.host)) {
      case 'ArrowLeft':
      case 'ArrowUp':
        e.preventDefault();
        this.previousSlide(true);
        break;
      case 'ArrowRight':
      case 'ArrowDown':
        e.preventDefault();
        this.nextSlide(true);
        break;
      case 'Home':
        e.preventDefault();
        this.go(0, true);
        break;
      case 'End':
        e.preventDefault();
        this.go(this.slideCount - 1, true);
        break;
    }
  };

  private handleIndicatorKeyDown = (e: KeyboardEvent, index: number) => {
    if (hasModifier(e)) return;
    // The indicators rove like a toolbar: the inline arrows (mirrored under RTL, which
    // `inlineArrowKeys` already accounts for) and the block arrows both step through them,
    // wrapping at either end.
    const keys = inlineArrowKeys(this.host, 'horizontal');
    const key = e.key === 'ArrowUp' ? keys.prevKey : e.key === 'ArrowDown' ? keys.nextKey : e.key;
    const next = nextRovingIndex(index, key, this.slideCount, keys);
    if (next === null) return;
    e.preventDefault();
    this.go(next, true);
    const indicators = this.host.querySelectorAll<HTMLElement>('[data-part="indicator"]');
    indicators[next]?.focus();
  };

  /** The arrow's name: plain, or by its destination (0-based `target`) — see the class doc. */
  private arrowLabel(plain: string, template: string, target: number, enabled: boolean): string {
    if (!this.destinationLabels || !enabled || this.slideCount === 0) return plain;
    const locale = resolveLocale(this.host, this.locale);
    return fillTemplate(template, {
      index: formatNumber(target + 1, locale),
      total: formatNumber(this.slideCount, locale),
    });
  }

  private toggleAutoplay = () => {
    this.userStarted = this.paused;
    this.paused = !this.paused;
    this.syncTimer();
  };

  render() {
    const loop = this.loop !== false;
    const hasAutoplay = !!this.autoplay;
    const playing = hasAutoplay && !this.paused;
    const swipe = this.swipe !== false;
    const labelledby = this.ariaLabelledby || undefined;
    const ariaLabel = labelledby ? undefined : this.ariaLabel || 'Slideshow';
    const currentIndex = this.currentIndex || 0;
    const slideCount = this.slideCount || 0;
    const canPrevious = loop || currentIndex > 0;
    const canNext = loop || currentIndex < slideCount - 1;
    const previousTarget = currentIndex === 0 ? slideCount - 1 : currentIndex - 1;
    const nextTarget = currentIndex === slideCount - 1 ? 0 : currentIndex + 1;
    const locale = resolveLocale(this.host, this.locale);
    const hint = this.viewportHint ?? 'Use the arrow keys to change slide';

    return (
      <div
        data-empty-tortilla-component-name="carousel"
        class={this.outerClass}
        role="region"
        aria-roledescription={this.roleDescription ?? 'carousel'}
        aria-label={ariaLabel}
        aria-labelledby={labelledby}
        onPointerEnter={this.handlePointerEnter}
        onPointerLeave={this.handlePointerLeave}
        onFocusin={this.handleFocusin}
      >
        {/* Visually-hidden live region announces slide changes to screen readers, as urgently
            as `live` says; always silent while the slides rotate on their own (APG Carousel). */}
        <SrStatus text={this.liveText} live={this.rotating ? 'off' : this.live} />

        {/* The rotation control comes first (APG Carousel): a screen reader reading down the
            page meets it before the slides that change under it. */}
        {hasAutoplay && (
          <button
            data-part="play-pause-button"
            class={this.playPauseButtonClass}
            type="button"
            data-state={playing ? 'playing' : 'paused'}
            // The name says the action, so no aria-pressed (APG Carousel rotation control).
            aria-label={
              playing
                ? (this.pauseAutoplayLabel ?? 'Pause autoplay')
                : (this.playAutoplayLabel ?? 'Start autoplay')
            }
            onClick={this.toggleAutoplay}
          >
            <slot name="play-pause-button">{playing ? '⏸' : '▶'}</slot>
          </button>
        )}

        <div
          data-part="viewport"
          class={this.viewportClass}
          role="group"
          aria-label={(this.viewportLabel ?? 'Slides') || undefined}
          aria-describedby={hint ? this.hintId : undefined}
          tabIndex={0}
          style={swipe ? { touchAction: 'pan-y pinch-zoom' } : undefined}
          ref={(el) => (this.viewportEl = el)}
          onKeyDown={this.handleViewportKeyDown}
          onPointerDown={this.handleSwipeStart}
        >
          <slot />
        </div>
        {hint && (
          // Hidden: read only as the viewport's description, never on its own.
          <span id={this.hintId} hidden>
            {hint}
          </span>
        )}

        <button
          data-part="previous-button"
          class={this.previousButtonClass}
          type="button"
          aria-label={this.arrowLabel(
            this.previousSlideLabel ?? 'Previous slide',
            this.previousDestinationLabel ?? 'Previous slide, {index} of {total}',
            previousTarget,
            canPrevious,
          )}
          // aria-disabled, not disabled: a focused arrow that disabled itself would drop focus
          // to <body> at the end (APG: next/previous do not move focus). The click is a no-op there.
          aria-disabled={canPrevious ? undefined : 'true'}
          data-state={canPrevious ? 'default' : 'disabled'}
          onClick={() => this.previousSlide(true)}
        >
          {/* ‹ and › are mirrored glyphs: they point the right way in RTL too. */}
          <slot name="previous-button">&#8249;</slot>
        </button>

        <button
          data-part="next-button"
          class={this.nextButtonClass}
          type="button"
          aria-label={this.arrowLabel(
            this.nextSlideLabel ?? 'Next slide',
            this.nextDestinationLabel ?? 'Next slide, {index} of {total}',
            nextTarget,
            canNext,
          )}
          aria-disabled={canNext ? undefined : 'true'}
          data-state={canNext ? 'default' : 'disabled'}
          onClick={() => this.nextSlide(true)}
        >
          <slot name="next-button">&#8250;</slot>
        </button>

        {slideCount > 0 && (
          <div
            data-part="indicators"
            class={this.indicatorsClass}
            // A toolbar: the composite role that tells assistive tech the arrow keys move
            // between the buttons (one Tab stop, roving focus).
            role="toolbar"
            aria-label={this.indicatorsLabel ?? 'Slide indicators'}
          >
            {Array.from({ length: slideCount }, (_, i) => (
              <button
                key={i}
                data-part="indicator"
                class={this.indicatorClass}
                data-state={i === currentIndex ? 'active' : 'inactive'}
                type="button"
                aria-label={fillTemplate(this.goToSlideLabel ?? 'Go to slide {index}', {
                  index: formatNumber(i + 1, locale),
                })}
                aria-pressed={String(i === currentIndex)}
                // roving: declarative — the indicators are this component's own render, so the
                // single Tab stop is written here rather than applied after the fact.
                tabIndex={i === currentIndex ? 0 : -1}
                onClick={() => this.go(i, true)}
                onKeyDown={(e: KeyboardEvent) => this.handleIndicatorKeyDown(e, i)}
              />
            ))}
          </div>
        )}
      </div>
    );
  }
}

/** Controls whose own gesture is a sideways drag (a native slider, a text caret). */
const SIDEWAYS_CONTROL =
  'input, select, textarea, [contenteditable]:not([contenteditable="false"]), [draggable="true"], [role="slider"], [role="scrollbar"]';

/** A `touch-action` that leaves horizontal panning to the browser (and so to this swipe). */
const PANS_SIDEWAYS = /\b(auto|manipulation|pan-x|pan-left|pan-right)\b/;

/**
 * Whether a press is claimed by something inside the slide rather than by this carousel's
 * swipe: a nested carousel (its own swipe), a control that drags sideways, a drag surface
 * (library drag surfaces set `touch-action: none`; any box below the viewport that rules out
 * horizontal panning claims that axis), or an element that already captured the pointer.
 * Links and buttons are not claims: a slide that is one big link still swipes.
 */
function claimedInside(e: PointerEvent, host: HTMLElement): boolean {
  const target = e.target as Element | null;
  if (!target?.closest || target.closest('empty-tortilla-carousel') !== host) return true;
  if (target.closest(SIDEWAYS_CONTROL)) return true;
  const viewport = e.currentTarget as Element | null;
  for (let el: Element | null = target; el && el !== viewport; el = el.parentElement) {
    // A touch or pen press is implicitly captured to its target, so only a capture on an
    // element above the target was taken by a handler of its own.
    try {
      if (el !== target && el.hasPointerCapture?.(e.pointerId)) return true;
    } catch {
      // No pointer capture here: nothing captured it.
    }
    const touchAction =
      typeof getComputedStyle === 'undefined' ? '' : getComputedStyle(el).touchAction;
    if (touchAction && !PANS_SIDEWAYS.test(touchAction)) return true;
  }
  return false;
}

/** Whether focus on `el` came from the keyboard (`:focus-visible`); false where it cannot tell. */
function isKeyboardFocus(el: Element | null): boolean {
  try {
    return !!el?.matches(':focus-visible');
  } catch {
    return false;
  }
}
