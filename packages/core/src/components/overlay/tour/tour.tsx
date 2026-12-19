import {
  Component,
  Element,
  Event,
  EventEmitter,
  Listen,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import { fillTemplate } from '../../../utils/format';
import { formatNumber } from '../../../utils/number-format';
import { shieldInnerEvents } from '../../../utils/shield-events';
import { logicalArrowKey } from '../../../utils/direction';
import { uniqueId } from '../../../utils/id';
import { hasModifier } from '../../../utils/keys';
import {
  containsDeep,
  createFocusReturn,
  focusProgrammatically,
  getActiveElement,
} from '../../../utils/focusable';
import { SrStatus } from '../../../utils/sr-status';
import { afterEscapeDispatch, openEscapeLayer, type EscapeLayer } from '../../../utils/escape';
import { type LiveMode } from '../../../utils/live';
import { resolveLocale } from '../../../utils/locale';
import type { PopoverPlacement } from '../popover/popover';

/**
 * Where a step's panel sits against its target: a side (`top`, `bottom`, `left`, `right`, or the
 * logical `start`/`end`) and an optional `-start`/`-end` alignment.
 */
export type TourPlacement = PopoverPlacement;

interface TourStepEl extends HTMLElement {
  active: boolean;
  target?: string;
  placement?: TourPlacement;
  value?: string;
  heading?: string;
  description?: string;
}

/** Payload of `emptyTortillaTourChange`, emitted whenever the active step changes. */
export interface TourChangeDetail {
  /** Zero-based index of the step now showing. */
  index: number;
  /** Total number of steps. */
  total: number;
  /** The step's `value` prop, or its index as a string when it has none. */
  value: string;
}

/** Payload of `emptyTortillaTourTargetMissing`: the step, its selector, and why it is not shown. */
export interface TourTargetMissingDetail {
  /** Zero-based index of the step. */
  index: number;
  /** The step's `target` selector. */
  target: string;
  /**
   * `not-found`: the selector matched nothing. `hidden`: it matched an element with no box
   * (`display: none`, a collapsed ancestor). `offscreen`: the element is outside the viewport
   * when the step is shown.
   */
  reason: 'not-found' | 'hidden' | 'offscreen';
}

/**
 * `empty-tortilla-tour` — headless product tour.
 *
 * Walks the user through elements already on the page: a step names its target with a CSS
 * selector, the tour anchors a panel to it, and Next/Back/Skip move through the sequence.
 * Positioning is delegated entirely to `empty-tortilla-popover` (via its `anchor` prop, which
 * exists for this) so flipping, shifting and collision handling are the popover's job, not a
 * second implementation living here.
 *
 * ```html
 * <empty-tortilla-tour backdrop>
 *   <empty-tortilla-tour-step target="#search" heading="Search" description="Press /."/>
 *   <empty-tortilla-tour-step target="#inbox" heading="Inbox" description="Everything lands here."/>
 * </empty-tortilla-tour>
 * ```
 *
 * ## What it does not do
 * It never scrolls the page for you and never mutates your targets. A target that matches
 * nothing, is `display:none` or is outside the viewport is reported through
 * `emptyTortillaTourTargetMissing` (`reason: 'not-found' | 'hidden' | 'offscreen'`) — once each time
 * the step is shown — rather than papered over, because the right response is
 * application-specific — scroll it into view, open the panel it lives in, or skip the step —
 * and guessing produces tours that jump around unpredictably. A `not-found` or `hidden` step is
 * shown centred (there is nothing to anchor to); an `offscreen` one stays anchored to its
 * target.
 *
 * ## Steps with no target
 * A step may omit `target`. The tour then centres its panel in the viewport, which is what a
 * welcome or sign-off card wants. This is a real state, not a fallback for a broken selector:
 * a step whose selector fails to resolve is centred the same way but emits
 * `emptyTortillaTourTargetMissing`, so a consumer can tell a miss from a deliberately unanchored
 * step. The centring does not size the panel: it shrink-wraps against the whole viewport, and a
 * width from `panelClass` still applies.
 *
 * ## Keyboard and announcements
 * Escape ends the tour (`closeOnEscape`) when the tour is the top layer (utils/escape) — a menu
 * opened from a step's target closes on the first Escape and the tour on the next, and the tour
 * is drawn over a modal dialog it tours, so it goes before the dialog. Focus returns to where
 * it was when the tour opened, unless the user has moved on into the page (also when the tour
 * is removed from the page while open). When nothing had focus then — a tour that opens on
 * load — or that element has left the page, ending the tour (Escape, Skip, Finish, `open`
 * set to false) moves focus to the target of the step it ended on: the target itself when it
 * takes focus, else its first focusable descendant, else the target made focusable for the move
 * (`tabindex="-1"`, the standard way to focus a landmark or a region by script; removed again
 * when focus leaves it, and a tabindex the page set is never touched). So focus never lands on
 * `<body>`, where every reader would leave a keyboard or screen-reader user at the top of the
 * document, or nowhere at all.
 *
 * A step changed from inside the panel — the arrow keys while the panel holds focus, or Next
 * and Back — changes the panel's content without a focus move, so the new step is announced
 * through a polite live region (`stepAnnouncement`: its title, its place and its text), and
 * focus stays where it is: on the button just pressed, which is one press from the step after.
 * Moving focus to the panel instead says nothing in a reader whose own cursor is already inside
 * it (NVDA after Next), and nothing anywhere when the panel already has focus. When the pressed
 * button cannot hold focus on the new step (Back, disabled on the first), focus goes to Next. A
 * step set from outside the panel (the `step` prop, a page button) moves focus to the panel,
 * and the dialog's own announcement — its name and its description, the step's text and the
 * progress — is what is heard, as when the tour opens. That description is a hidden copy that
 * stands still while focus is inside the panel (`describedStep`), so a step changed from
 * there is said once, by the live region, in a reader that also speaks a changed description.
 *
 * ## Slots
 * - _(default)_ — the `empty-tortilla-tour-step` children
 * - `controls` — replaces the built-in Back/Next/Skip row entirely
 * - `progress` — replaces the built-in "n of m" indicator
 *
 * ## Styling
 * - **Tailwind**: `outerClass`/`stepPanelClass`/`backdropClass`/`spotlightClass`/`bodyClass`/
 *   `controlsClass`/`progressClass`/`nextButtonClass`/`previousButtonClass`/`skipButtonClass`
 * - **CSS**: target `[data-part="..."]`
 * - **State CSS**: `[data-empty-tortilla-component-name="tour"][data-state="open"|"closed"]`
 *
 * The outer element (outer `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="tour"]` or the `empty-tortilla-tour` tag.
 * @part backdrop - Full-viewport dimmer, only rendered when `backdrop` is set
 * @part spotlight - Cut-out ring tracking the current target, only with `backdrop`
 * @part step-panel - The step dialog (`role="dialog"`), rendered inside the composed popover
 * @part body - `<div>` wrapping the step content
 * @part progress - "n of m" indicator
 * @part controls - `<div>` wrapping the built-in buttons
 * @part previous-button - Back `<button>`
 * @part next-button - Next/Finish `<button>`
 * @part skip-button - Skip `<button>`
 * @part status - Visually-hidden live region announcing a step reached with the arrow keys
 *
 * Composes `empty-tortilla-popover`, whose own parts sit one level deeper — disambiguate with
 * `[data-empty-tortilla-component-name="tour"]` rather than a bare `[data-empty-tortilla-component-name="tour"]`.
 */
@Component({
  tag: 'empty-tortilla-tour',
  shadow: false,
})
export class EmptyTortillaTour {
  @Element() host!: HTMLElement;

  private _generatedId!: string;
  /** What had focus before the tour opened, so it can be handed back on close. */
  private _focusReturn = createFocusReturn();
  /** Set while the panel still owes keyboard focus — see `flushPendingFocus()`. */
  private _pendingFocus = false;
  /** A step changed with focus inside the panel: after the render, focus must still be there. */
  private _keepFocus = false;

  constructor() {
    this._generatedId = uniqueId('empty-tortilla-tour');
  }

  // --- State ---

  /** Whether the tour is running. Set it to start or stop the tour; it follows the user too. */
  @Prop({ mutable: true, reflect: true }) open: boolean = false;

  /** Starts the tour on mount without the consumer having to set `open` after load. */
  @Prop() defaultOpen?: boolean;

  /** Zero-based index of the current step. */
  @Prop({ mutable: true }) step: number = 0;

  /** Initial step (uncontrolled). */
  @Prop() defaultStep?: number;

  // --- Behaviour ---

  /**
   * Default placement for steps that do not set their own. `start` and `end` are the sides at
   * the start and end of the line, so they swap in a right-to-left page.
   */
  @Prop() placement: TourPlacement = 'bottom';

  /** Gap in pixels between a step's panel and its target. */
  @Prop() offset: number = 12;

  /**
   * Dims the page and cuts a hole around the current target. Off by default: it is the one
   * part of a tour that changes how the rest of the page looks, and plenty of tours are better
   * without it.
   */
  @Prop({ reflect: true }) backdrop?: boolean;

  /** Padding in pixels between the spotlight cut-out and the target's own box. */
  @Prop() spotlightPadding: number = 8;

  /** Escape ends the tour, emitting `emptyTortillaTourSkip`. */
  @Prop() closeOnEscape: boolean = true;

  /** `ArrowRight`/`ArrowLeft` move between steps while the panel has focus. */
  @Prop() keyboardNavigation: boolean = true;

  /** Wraps from the last step back to the first instead of finishing. */
  @Prop() loop?: boolean;

  // --- Labels ---

  /** Accessible name for the step dialog. */
  @Prop() label: string = 'Product tour';

  /** Back button text. */
  @Prop() previousLabel: string = 'Back';

  /** Next button text (all steps but the last). */
  @Prop() nextLabel: string = 'Next';

  /** The progress text; `{step}` (1-based) and `{total}`. */
  @Prop() progressLabel: string = '{step} of {total}';

  /** Next button text on the final step. */
  @Prop() finishLabel: string = 'Done';

  /** Skip button text. */
  @Prop() skipLabel: string = 'Skip';

  /**
   * Announced when the step changes while focus is inside the panel (the arrow keys, Next,
   * Back); `{title}` (the step's heading), `{text}` (the rest of the step's text), `{step}`
   * (1-based) and `{total}`, numbers in `locale`.
   */
  @Prop() stepAnnouncement: string = '{title}, {step} of {total}. {text}';

  /** Hides the built-in "n of m" indicator. */
  @Prop() hideProgress?: boolean;

  /** Hides the built-in Skip button. */
  @Prop() hideSkip?: boolean;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** BCP 47 locale for the numbers in labels and announcements. Unset: the closest `lang`, then the browser's. */
  @Prop() locale?: string;

  /**
   * CSS class(es) on the step dialog (`[data-part="step-panel"]`).
   *
   * The part is `step-panel`, not `panel`, deliberately: the composed
   * `empty-tortilla-popover` renders its own `[data-part="panel"]` as this element's parent,
   * so a shared name would make `[data-part="panel"]` match the wrapper first and silently
   * style the wrong box — the same collision that renamed cascader's `trigger` part to
   * `trigger-button`.
   */
  @Prop() stepPanelClass?: string;

  /** CSS class(es) on the backdrop `<div>`. */
  @Prop() backdropClass?: string;

  /** CSS class(es) on the spotlight `<div>`. */
  @Prop() spotlightClass?: string;

  /** CSS class(es) on the body `<div>` wrapping the steps. */
  @Prop() bodyClass?: string;

  /** CSS class(es) on the controls `<div>`. */
  @Prop() controlsClass?: string;

  /** CSS class(es) on the progress indicator. */
  @Prop() progressClass?: string;

  /** CSS class(es) on the Next/Finish `<button>` (`next-button` part). */
  @Prop() nextButtonClass?: string;

  /** CSS class(es) on the Back `<button>` (`previous-button` part). */
  @Prop() previousButtonClass?: string;

  /** CSS class(es) on the Skip `<button>` (`skip-button` part). */
  @Prop() skipButtonClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements: `'polite'` (default)
   * waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  // --- Events ---

  /** The active step changed (never for the step the tour loads on). */
  @Event() emptyTortillaTourChange!: EventEmitter<TourChangeDetail>;

  /** The tour started, however it was started (never for a tour that loads open). */
  @Event() emptyTortillaTourOpen!: EventEmitter<void>;

  /**
   * The tour stopped, for any reason. Follows `emptyTortillaTourFinish`/`Skip` when the user
   * ended it; `hide()` or `open = false` fires it alone.
   */
  @Event() emptyTortillaTourClose!: EventEmitter<void>;

  /** The user reached the end and completed the tour. */
  @Event() emptyTortillaTourFinish!: EventEmitter<void>;

  /** The user left before the end — Skip, Escape, or a programmatic `skip()`. */
  @Event() emptyTortillaTourSkip!: EventEmitter<{ index: number }>;

  /**
   * A step's target cannot be shown — its selector matched nothing, it has no box, or it is
   * outside the viewport — emitted once each time such a step is shown. Reported rather than
   * handled: the useful response (scroll to it, open its container, skip the step) is
   * application-specific.
   */
  @Event() emptyTortillaTourTargetMissing!: EventEmitter<TourTargetMissingDetail>;

  /** Re-measured spotlight geometry, tracked while the tour is open. */
  @State() private spotlightRect?: { top: number; left: number; width: number; height: number };

  /** The live region's text: the step reached with the arrow keys, else empty. */
  @State() private announcement = '';

  // --- Lifecycle ---

  /** See `shieldInnerEvents` for why this is wired on the child, not filtered on the host. */
  private _shieldInnerEvents() {
    shieldInnerEvents(this.host, 'empty-tortilla-popover', [
      'emptyTortillaPopoverOpen',
      'emptyTortillaPopoverClose',
    ]);
  }

  componentWillLoad() {
    // Keyed off `defaultOpen`/`defaultStep` being *provided*, never off `open`/`step` being
    // undefined. Testing for undefined works only under newSpecPage, where a @Prop()'s
    // class-field default is clobbered; in a real browser `open` is genuinely
    // `false`, so that branch never ran and `defaultOpen` did nothing at all — a bug the unit
    // tests could not see, because the environment that hides it is the one they run in.
    // Matches `empty-tortilla-popover`'s own handling of the same pair.
    if (this.defaultOpen !== undefined) this.open = this.defaultOpen;
    else if (this.open === undefined || (this.open as unknown) === null) this.open = false;

    if (this.defaultStep !== undefined) this.step = this.defaultStep;
    else if (this.step === undefined || (this.step as unknown) === null) this.step = 0;

    // Before the first render: the steps render once the tour has, so the current one paints
    // shown, and the spotlight paints with the backdrop. Set only after load, a tour that
    // loads open inside an animation frame painted a frame with no step and no spotlight.
    this.syncSteps();
    if (this.open) this.measureSpotlight();
  }

  private _loaded = false;
  /** This tour on the shared Escape stack while open. */
  private _layer: EscapeLayer | null = null;

  componentDidLoad() {
    this._shieldInnerEvents();
    this.syncSteps();
    // A tour that loads open sets itself up but says nothing: no user started it.
    if (this.open) this.handleOpened(false);
    this._loaded = true;
  }

  componentDidRender() {
    this.flushPendingFocus();
    this.keepFocusInPanel();
  }

  connectedCallback() {
    // Moved while open (a portal, a keyed re-order): the tracking and the Escape layer come back.
    if (!this._loaded || !this.open) return;
    this.setupTracking();
    this.measureSpotlight();
  }

  disconnectedCallback() {
    this.teardownTracking();
    if (!this.open) return;
    // Removed while open (a framework unmount): focus is on <body> now. Hand it back as a close
    // would, unless this is a move and the tour is already back in the page.
    queueMicrotask(() => {
      if (this.host.isConnected) return;
      this._focusReturn.release(null, null)();
    });
  }

  @Watch('open')
  onOpenChange(next: boolean, prev: boolean) {
    // Not before load: `defaultOpen` settling `open` is the state the tour loads in, which
    // componentDidLoad sets up without a word.
    if (next === prev || !this._loaded) return;
    if (next) this.handleOpened();
    else this.handleClosed();
  }

  @Watch('step')
  onStepChange() {
    this.syncSteps();
    if (this.open) {
      // Focus inside the panel (on it after the arrow keys, or on Next or Back): the step
      // changes under it, focus stays, and the live region says the new step. Otherwise focus
      // moves to the panel and that is the announcement — saying it twice would talk over it.
      const panel = this.host.querySelector('[data-part="step-panel"]');
      const active = typeof document !== 'undefined' ? getActiveElement() : null;
      const stays = !!panel && !!active && panel.contains(active);
      this.announcement = stays ? this.stepText() : '';
      this.measureSpotlight();
      this._pendingFocus = !stays;
      this._keepFocus = stays;
      this.reportTarget(this.targetMiss());
    }
  }

  // --- Public API ---

  /** Start the tour, optionally at a specific step. */
  @Method()
  async start(at = 0) {
    this.step = this.clampIndex(at);
    this.open = true;
  }

  /** Advance one step, finishing (or looping) past the last. */
  @Method()
  async next() {
    const total = this.getSteps().length;
    if (this.step >= total - 1) {
      if (this.loop && total > 0) {
        this.goToIndex(0);
        return;
      }
      this.finishTour();
      return;
    }
    this.goToIndex(this.step + 1);
  }

  /** Go back one step. A no-op on the first step unless `loop` is set. */
  @Method()
  async previous() {
    if (this.step <= 0) {
      if (this.loop) this.goToIndex(this.getSteps().length - 1);
      return;
    }
    this.goToIndex(this.step - 1);
  }

  /** Jump to a specific step index. */
  @Method()
  async goTo(index: number) {
    this.goToIndex(this.clampIndex(index));
  }

  /** End the tour as completed. */
  @Method()
  async finish() {
    this.finishTour();
  }

  /** End the tour as abandoned. */
  @Method()
  async skip() {
    this.skipTour();
  }

  /** Open the tour at its current step (`start()` picks the step). */
  @Method()
  async show() {
    this.open = true;
  }

  /** Close the tour without finishing or skipping it: only `emptyTortillaTourClose` fires. */
  @Method()
  async hide() {
    this.open = false;
  }

  // --- Steps ---

  private getSteps(): TourStepEl[] {
    return Array.from(this.host.querySelectorAll<TourStepEl>('empty-tortilla-tour-step'));
  }

  private clampIndex(index: number): number {
    const total = this.getSteps().length;
    if (total === 0) return 0;
    return Math.min(Math.max(index, 0), total - 1);
  }

  /**
   * Pushes `active` onto every step element. Written directly onto the child, the same way
   * `empty-tortilla-tree` notifies its items — the steps stay where they were authored so
   * their slotted content keeps working, and only visibility moves.
   */
  private syncSteps() {
    const steps = this.getSteps();
    steps.forEach((el, i) => {
      el.active = this.open && i === this.step;
    });
  }

  private currentStep(): TourStepEl | undefined {
    return this.getSteps()[this.step];
  }

  private targetSelector(): string | undefined {
    const step = this.currentStep();
    return step?.target ?? step?.getAttribute('target') ?? undefined;
  }

  /**
   * The current step's target element, or null when there is nothing to anchor to: no
   * `target` (a deliberately unanchored step), no match, or a match with no box
   * (`display: none`). Pure — called from render and every scroll; the miss is reported once
   * per step shown, by `reportTarget`.
   */
  private resolveTarget(): HTMLElement | null {
    const selector = this.targetSelector();
    if (!selector || typeof document === 'undefined') return null;
    const el = document.querySelector<HTMLElement>(selector);
    if (!el || this.hasNoBox(el)) return null;
    return el;
  }

  private hasNoBox(el: Element): boolean {
    return typeof el.getClientRects === 'function' && el.getClientRects().length === 0;
  }

  /** Why the current step's target cannot be shown, measured now; undefined when it can. */
  private targetMiss(): TourTargetMissingDetail | undefined {
    const selector = this.targetSelector();
    if (!selector || typeof document === 'undefined') return undefined;
    const el = document.querySelector<HTMLElement>(selector);
    const miss = (reason: TourTargetMissingDetail['reason']) => ({
      index: this.step,
      target: selector,
      reason,
    });
    if (!el) return miss('not-found');
    if (this.hasNoBox(el)) return miss('hidden');
    const r = el.getBoundingClientRect();
    const vw = typeof window !== 'undefined' ? window.innerWidth : 0;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 0;
    // A zero box cannot be judged (mock-doc measures nothing); the viewport bounds the rest.
    const measured = r.width > 0 || r.height > 0;
    if (
      measured &&
      vw > 0 &&
      vh > 0 &&
      (r.bottom <= 0 || r.right <= 0 || r.top >= vh || r.left >= vw)
    )
      return miss('offscreen');
    return undefined;
  }

  private reportTarget(miss: TourTargetMissingDetail | undefined) {
    if (miss && this.open) this.emptyTortillaTourTargetMissing.emit(miss);
  }

  /**
   * The current step's heading, and the rest of its text: as rendered, or before the step has
   * rendered (the tour's own first render) from its attributes and its own content, which is
   * the same text.
   */
  private stepWords(): { title: string; text: string } {
    const el = this.getSteps()[this.step];
    const clean = (value: string | null | undefined) => (value ?? '').replace(/\s+/g, ' ').trim();
    const title = clean(
      el?.heading ??
        el?.getAttribute('heading') ??
        el?.querySelector('[slot="title"]')?.textContent,
    );
    const root = el?.querySelector('[data-empty-tortilla-component-name="tour-step"]');
    const parts = root
      ? // Without its title: the description and any content of its own.
        Array.from(root.children)
          .filter((child) => child.getAttribute('data-part') !== 'title')
          .map((child) => child.textContent)
      : [
          el?.querySelector('[slot="description"]')
            ? ''
            : (el?.description ?? el?.getAttribute('description')),
          ...Array.from(el?.childNodes ?? [])
            .filter((node) => (node as Element).getAttribute?.('slot') !== 'title')
            .map((node) => node.textContent),
        ];
    return { title, text: parts.map(clean).filter(Boolean).join(' ') };
  }

  /** The live-region text for the current step. */
  private stepText(): string {
    const { title, text } = this.stepWords();
    const locale = resolveLocale(this.host, this.locale);
    return fillTemplate(this.stepAnnouncement ?? '{title}, {step} of {total}. {text}', {
      title,
      text,
      step: formatNumber(this.step + 1, locale),
      total: formatNumber(this.getSteps().length, locale),
    }).trim();
  }

  /**
   * The dialog's description: the step's heading and text, then its place ("2 of 3", the
   * `progress` part as shown), rendered into a hidden element. It is what focus reads as it
   * lands on the panel, when the tour opens or a step is set from outside, and it stands still
   * while focus is inside the panel: a step changed from there is said by the live region, and
   * a reader that also speaks a dialog's description when it changes under the focus (Orca)
   * would say the step twice. It catches up at the first render with focus outside again
   * (`handlePanelFocusOut` asks for one). Rendered with the panel, not written after it: a
   * description that changes just before focus lands is read once with the focus and once
   * more as a change.
   */
  private describedStep = '';
  /** Bumped when focus leaves the panel, for the render that lets the description catch up. */
  @State() private describeTick = 0;

  private descriptionText(total: number): string {
    const { title, text } = this.stepWords();
    const locale = resolveLocale(this.host, this.locale);
    const progress = this.hideProgress
      ? ''
      : (this.host.querySelector('[slot="progress"]')?.textContent ??
        (total > 0
          ? fillTemplate(this.progressLabel ?? '{step} of {total}', {
              step: formatNumber(this.step + 1, locale),
              total: formatNumber(total, locale),
            })
          : ''));
    return [title, text, progress.replace(/\s+/g, ' ').trim()].filter(Boolean).join(' ');
  }

  private goToIndex(index: number) {
    const total = this.getSteps().length;
    if (total === 0) return;
    const clamped = this.clampIndex(index);
    if (clamped === this.step) return;
    this.step = clamped;
    this.emitChange();
  }

  private emitChange() {
    const steps = this.getSteps();
    const el = steps[this.step];
    this.emptyTortillaTourChange.emit({
      index: this.step,
      total: steps.length,
      value: el?.value ?? el?.getAttribute('value') ?? String(this.step),
    });
  }

  // --- Open / close ---

  /** `emit`: false for the state the tour loads in, which no user caused. */
  private handleOpened(emit = true) {
    // Measured before focus moves to the panel, which can scroll the page.
    const miss = this.targetMiss();
    this._focusReturn.capture(this.host);
    this.announcement = '';
    this.syncSteps();
    this.setupTracking();
    this.measureSpotlight();
    this._pendingFocus = true;
    // Flushed here as well as from componentDidRender: on the very first open, handleOpened()
    // runs from componentDidLoad, which fires *after* componentDidRender — so nothing would
    // pick the request up until some later, unrelated render, and the tour would open with the
    // keyboard still outside it. Same shape as cascader's focusColumn().
    this.flushPendingFocus();
    this._layer?.close();
    this._layer = openEscapeLayer({
      element: () => this.host,
      takesEscape: () => this.closeOnEscape ?? true,
    });
    if (emit) {
      this.emptyTortillaTourOpen.emit();
      this.emitChange();
    }
    this.reportTarget(miss);
  }

  private handleClosed() {
    this.syncSteps();
    this.teardownTracking();
    this._layer?.close();
    this._layer = null;
    this.spotlightRect = undefined;
    this._pendingFocus = false;
    this.announcement = '';
    this.emptyTortillaTourClose.emit();
    // Hand focus back where it was — once the panel is hidden, and only while focus is still in
    // the tour (or lost to <body>): a user who closed it with Escape from a page field the step
    // pointed at keeps their place. A removed element is skipped. Nothing to go back to (the
    // tour opened on load, or that element is gone): the target of the step it ended on, so
    // focus lands where the tour left the user rather than on <body>.
    // A target that takes no focus and holds nothing that does (an `<aside>`, a region) is
    // focused programmatically (`tabindex="-1"` while it holds focus), so focus never ends on
    // <body>.
    const target = this.resolveTarget();
    const release = this._focusReturn.release(this.host, target);
    const back = () => {
      release();
      // Lost to <body>, or still on the hidden panel (Firefox keeps it there).
      const active = getActiveElement();
      const lost = !active || active === document.body || containsDeep(this.host, active);
      if (target?.isConnected && lost) focusProgrammatically(target);
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(back);
    else back();
  }

  private finishTour() {
    if (!this.open) return;
    this.emptyTortillaTourFinish.emit();
    this.open = false;
  }

  private skipTour() {
    if (!this.open) return;
    this.emptyTortillaTourSkip.emit({ index: this.step });
    this.open = false;
  }

  // --- Focus ---

  /**
   * Moves focus into the panel on open and on every step change, so a keyboard user is not
   * left behind on whatever they were touching when the tour started. Recorded and flushed
   * from `componentDidRender` rather than performed inline: the panel for the new step has not
   * rendered yet at the moment the step changes, and a bare requestAnimationFrame races
   * Stencil's own render — the same failure that silently dropped focus in
   * `empty-tortilla-cascader`.
   */
  private flushPendingFocus() {
    if (!this._pendingFocus || !this.open) return;
    const panel = this.host.querySelector<HTMLElement>('[data-part="step-panel"]');
    // Still hidden means the render that reveals it has not happened yet — leave the request
    // standing rather than spending it on an element that cannot take focus. Clearing the flag
    // here regardless is what made opening the tour at runtime (rather than via defaultOpen)
    // silently leave the keyboard behind: the immediate flush ran against the pre-open render.
    if (!panel || panel.hasAttribute('hidden')) return;

    // The panel itself, not its first button: announcing the step's own text before its
    // controls is the point of moving focus here at all.
    panel.focus();
    if (typeof document !== 'undefined' && document.activeElement === panel) {
      this._pendingFocus = false;
    }
  }

  /** Focus left the panel: its description catches up with the step on show. */
  private handlePanelFocusOut = () => {
    // Once focus has landed wherever it is going: a render that finds it outside.
    setTimeout(() => this.describeTick++, 0);
  };

  /**
   * After a step changed under the focus (see "Keyboard and announcements"): the control that
   * was pressed keeps it, unless the new step disabled or removed it (Back on the first step) —
   * then Next, the one control every step has, else the panel.
   */
  private keepFocusInPanel() {
    if (!this._keepFocus) return;
    this._keepFocus = false;
    if (!this.open) return;
    const panel = this.host.querySelector<HTMLElement>('[data-part="step-panel"]');
    if (!panel || panel.hasAttribute('hidden')) return;
    const active = getActiveElement();
    const held = !!active && panel.contains(active) && !(active as HTMLButtonElement).disabled;
    if (held) return;
    const next = panel.querySelector<HTMLElement>('[data-part="next-button"]');
    (next ?? panel).focus();
  }

  // --- Spotlight tracking ---

  /** One measurement per frame, however many scroll events the frame brings. */
  private _measureFrame: number | null = null;

  private _onViewportChange = () => {
    if (typeof requestAnimationFrame !== 'function') {
      this.measureSpotlight();
      return;
    }
    if (this._measureFrame !== null) return;
    this._measureFrame = requestAnimationFrame(() => {
      this._measureFrame = null;
      this.measureSpotlight();
    });
  };

  /**
   * Reports a change in the size of the spotlit target, which no scroll or resize event does;
   * the panel's own size is the popover's to watch. None where there is no `ResizeObserver`.
   */
  private _targetSize: ResizeObserver | null = null;
  private _sizedTarget: Element | null = null;

  private setupTracking() {
    if (typeof window === 'undefined') return;
    // capture:true so the spotlight follows a target inside a scrolling container, not just
    // the document scroller — scroll events from inner elements do not bubble.
    window.addEventListener('scroll', this._onViewportChange, true);
    window.addEventListener('resize', this._onViewportChange);
    if (typeof ResizeObserver !== 'undefined' && !this._targetSize)
      this._targetSize = new ResizeObserver(this._onViewportChange);
  }

  private teardownTracking() {
    if (typeof window === 'undefined') return;
    if (this._measureFrame !== null && typeof cancelAnimationFrame === 'function')
      cancelAnimationFrame(this._measureFrame);
    this._measureFrame = null;
    window.removeEventListener('scroll', this._onViewportChange, true);
    window.removeEventListener('resize', this._onViewportChange);
    this._targetSize?.disconnect();
    this._targetSize = null;
    this._sizedTarget = null;
  }

  /** Moves the size watch to the element the spotlight is drawn round, if there is one. */
  private watchTargetSize(target: Element | null) {
    if (!this._targetSize || target === this._sizedTarget) return;
    if (this._sizedTarget) this._targetSize.unobserve(this._sizedTarget);
    this._sizedTarget = target;
    if (target) this._targetSize.observe(target);
  }

  private measureSpotlight() {
    const target = this.backdrop && this.open ? this.resolveTarget() : null;
    this.watchTargetSize(target);
    if (!target) {
      this.spotlightRect = undefined;
      return;
    }
    const r = target.getBoundingClientRect();
    const pad = this.spotlightPadding ?? 8;
    const next = {
      top: r.top - pad,
      left: r.left - pad,
      width: r.width + pad * 2,
      height: r.height + pad * 2,
    };
    // The same box keeps the same object: a new one re-renders the tour for nothing.
    const now = this.spotlightRect;
    if (
      now &&
      now.top === next.top &&
      now.left === next.left &&
      now.width === next.width &&
      now.height === next.height
    )
      return;
    this.spotlightRect = next;
  }

  // --- Keyboard ---

  /**
   * Escape ends the tour while it is the top layer of the Escape stack (utils/escape). The
   * tour is non-blocking, so the page under it keeps working: a menu or popover opened from a
   * step's target is above it and takes the first Escape. The tour is drawn over a modal
   * dialog it tours, so it is above that dialog: one Escape ends the tour and leaves the
   * dialog open. The decision still waits until the dispatch has finished, so a control that
   * handles Escape itself (`preventDefault`) keeps it.
   */
  @Listen('keydown', { target: 'document', capture: true })
  handleEscape(e: KeyboardEvent) {
    // `?? true`: a non-mutable @Prop()'s class-field default is clobbered to undefined on
    // newSpecPage()'s first pass.
    if (!this.open || e.key !== 'Escape' || !(this.closeOnEscape ?? true)) return;
    if (this._layer && !this._layer.isTop(e)) return;
    afterEscapeDispatch(e, () => {
      if (!this.open) return false;
      this.skipTour();
      return true;
    });
  }

  @Listen('keydown', { target: 'window' })
  handleKeyDown(e: KeyboardEvent) {
    if (!this.open) return;

    // `?? true` throughout this handler: a non-mutable @Prop()'s class-field default is
    // clobbered to undefined on newSpecPage()'s first pass, and reading it raw here
    // turned the arrow keys into silent no-ops under test — the behaviour was untestable
    // rather than merely untested. Escape is `handleEscape`.
    if (e.key === 'Escape') return;

    if (!(this.keyboardNavigation ?? true)) return;
    // Only while focus is actually inside the tour: a tour does not own the whole page's
    // arrow keys, and a target that is itself a listbox or a text field must keep them.
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    if (!active || !this.host.contains(active)) return;
    // Not the tour's arrows: one a control already handled, one with a modifier (Alt+ArrowLeft
    // is Back, Shift+Arrow selects), and any pressed inside the step's own content — a field,
    // slider or listbox there owns its arrows (the panel, progress and controls do not).
    if (e.defaultPrevented || hasModifier(e, [])) return;
    // This tour's own body only (the first match in document order is ours, ahead of any tour
    // nested in a step): a card or panel body the tour itself sits in is not step content.
    const body = this.host.querySelector('[data-part="step-panel"] > [data-part="body"]');
    if (body?.contains(e.target as Node | null)) return;

    // Normalised so this reads as pure LTR: stepping forward follows the inline axis, so under
    // RTL it is ArrowLeft that advances.
    const key = logicalArrowKey(e.key, this.host);
    if (key === 'ArrowRight') {
      e.preventDefault();
      void this.next();
    } else if (key === 'ArrowLeft') {
      e.preventDefault();
      void this.previous();
    }
  }

  // --- Render ---

  private renderControls(total: number) {
    const isLast = this.step >= total - 1;
    const isFirst = this.step <= 0;

    return (
      <div data-part="controls" class={this.controlsClass}>
        {!this.hideSkip && (
          <button
            type="button"
            data-part="skip-button"
            class={this.skipButtonClass}
            onClick={() => this.skipTour()}
          >
            {this.skipLabel ?? 'Skip'}
          </button>
        )}
        <button
          type="button"
          data-part="previous-button"
          class={this.previousButtonClass}
          disabled={isFirst && !this.loop}
          onClick={() => void this.previous()}
        >
          {this.previousLabel ?? 'Back'}
        </button>
        <button
          type="button"
          data-part="next-button"
          class={this.nextButtonClass}
          onClick={() => void this.next()}
        >
          {isLast && !this.loop ? (this.finishLabel ?? 'Done') : (this.nextLabel ?? 'Next')}
        </button>
      </div>
    );
  }

  render() {
    const id = this._generatedId;
    const steps = this.getSteps();
    const total = steps.length;
    const current = steps[this.step];
    const target = this.open ? this.resolveTarget() : null;
    const placement = (current?.placement ??
      current?.getAttribute('placement') ??
      this.placement ??
      'bottom') as TourPlacement;
    const rect = this.spotlightRect;
    // The description stands still while focus is in the panel (see `describedStep`).
    const panelEl = this.host.querySelector('[data-part="step-panel"]');
    const focused = typeof document !== 'undefined' ? getActiveElement() : null;
    if (!(panelEl && focused && panelEl.contains(focused))) {
      this.describedStep = this.descriptionText(total);
    }

    return (
      <div
        data-empty-tortilla-component-name="tour"
        data-state={this.open ? 'open' : 'closed'}
        class={this.outerClass}
      >
        {this.open && this.backdrop && (
          <div
            data-part="backdrop"
            class={this.backdropClass}
            // Inline, not a class: a backdrop that does not actually cover the viewport is
            // worse than none at all, so its geometry cannot depend on the consumer having
            // shipped a rule for it. Colour and opacity are left entirely to backdropClass.
            style={{
              position: 'fixed',
              inset: '0',
              // No z-index: see the note on the popover below. Being positioned is enough to
              // paint over ordinary page content, and DOM order handles the rest.
              // A tour points at things the user is meant to be able to use, so the dimmer does
              // not eat clicks — not on the highlighted target, and not on the tour's own
              // controls, which it otherwise covered outright. A consumer who wants a genuinely
              // blocking tour sets `pointer-events: auto` through backdropClass.
              pointerEvents: 'none',
            }}
          />
        )}

        {this.open && this.backdrop && rect && (
          <div
            data-part="spotlight"
            class={this.spotlightClass}
            aria-hidden="true"
            // pointerEvents:none matters — the spotlight sits over the very element the step
            // is asking the user to look at, and a tour that blocks clicks on its own target
            // cannot demonstrate anything.
            style={{
              position: 'fixed',
              top: `${rect.top}px`,
              left: `${rect.left}px`,
              width: `${rect.width}px`,
              height: `${rect.height}px`,
              pointerEvents: 'none',
            }}
          />
        )}

        {/*
          Deliberately NOT given `position: relative` + z-index to lift it over the backdrop.
          Doing that makes this host an offsetParent, and floating-ui compensates for an
          offsetParent when computing coordinates — but a `position: fixed` panel ignores
          offsetParent and resolves against the viewport, so the compensation became a pure
          error exactly equal to this host's own offset (122px in the e2e page). Layering is
          done by DOM order instead: the backdrop and spotlight are positioned elements with
          `z-index: auto` that come earlier in this same stacking context, so the popover's
          own positioned panel paints above them without any z-index at all.
        */}
        <empty-tortilla-popover
          // Focus is this component's own: it moves it to the step panel itself.
          focusOnOpen={false}
          open={this.open}
          anchor={target ?? undefined}
          strategy="fixed"
          placement={placement}
          offset={this.offset ?? 12}
          // The tour owns dismissal: an outside click is how a user interacts with the very
          // element a step is pointing at, and Escape is handled here so it can emit skip.
          closeOnOutsideClick={false}
          closeOnEscape={false}
        >
          {/* Centred when the step has nothing to anchor to — a welcome or sign-off card, or a
              target that is missing or hidden. The popover leaves an unanchored panel where it
              last sat, which would strand it. A full-viewport grid centres the panel without
              sizing it: `left: 50%` on the panel itself shrank it to half the viewport. The
              wrapper lets the pointer through; for an anchored step it has no box at all. */}
          <div
            style={
              this.open && !target
                ? {
                    position: 'fixed',
                    inset: '0',
                    display: 'grid',
                    placeItems: 'center',
                    pointerEvents: 'none',
                  }
                : { display: 'contents' }
            }
          >
            <div
              data-part="step-panel"
              class={this.stepPanelClass}
              role="dialog"
              aria-label={this.label ?? 'Product tour'}
              // The step's text, then its place ("…, 2 of 3"): what focus reads (`describedStep`).
              aria-describedby={`${id}-description`}
              tabIndex={-1}
              hidden={!this.open}
              style={this.open && !target ? { pointerEvents: 'auto' } : undefined}
              onFocusout={this.handlePanelFocusOut}
            >
              <span id={`${id}-description`} hidden>
                {this.describedStep}
              </span>
              <div data-part="body" id={`${id}-body`} class={this.bodyClass}>
                <slot />
              </div>

              {!this.hideProgress && (
                <div data-part="progress" class={this.progressClass}>
                  <slot name="progress">
                    {total > 0
                      ? fillTemplate(this.progressLabel ?? '{step} of {total}', {
                          step: formatNumber(this.step + 1, resolveLocale(this.host, this.locale)),
                          total: formatNumber(total, resolveLocale(this.host, this.locale)),
                        })
                      : ''}
                  </slot>
                </div>
              )}

              <slot name="controls">{this.renderControls(total)}</slot>
            </div>
          </div>
        </empty-tortilla-popover>

        <SrStatus live={this.live} part="status" text={this.announcement} />
      </div>
    );
  }
}
