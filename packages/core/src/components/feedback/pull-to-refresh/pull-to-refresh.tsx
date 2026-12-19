import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import { startPointerDrag } from '../../../utils/drag';
import { SrStatus } from '../../../utils/sr-status';
import { type LiveMode } from '../../../utils/live';
import { ScrollRegion } from '../../../utils/scroll-region';

export type PullToRefreshState = 'idle' | 'pulling' | 'ready' | 'refreshing';

/**
 * `pan-x pan-down pinch-zoom` where the engine has `pan-down` (only a finger-down pan is held
 * back for the pull; the browser keeps upward scrolling with its momentum), else `none`.
 */
function pullTouchAction(): string {
  const panDown = 'pan-x pan-down pinch-zoom';
  const supports = typeof CSS !== 'undefined' && typeof CSS.supports === 'function';
  return supports && CSS.supports('touch-action', panDown) ? panDown : 'none';
}

/** How far (px) a press travels along the vertical before it is a pull rather than a click. */
const PULL_SLOP = 8;

/**
 * `empty-tortilla-pull-to-refresh` — pull a scrolled list down from its top to ask for fresh
 * content (cf. every mobile mail and feed app).
 *
 * ## Model
 * The default slot is the scrolling content, inside `[data-part="content"]` — the consumer
 * gives that box its height and `overflow`. A pointer drag downwards that starts with the
 * content scrolled to its top pulls: the distance (with `resistance` applied, capped at
 * `maxPull`) is published as the custom property `--empty-tortilla-pull-distance` on the
 * outer element and the state as `data-state`: `idle` → `pulling` → `ready` once past
 * `threshold` → `refreshing` when released there, which fires **`emptyTortillaPullToRefreshRefresh`**. The
 * component then holds `refreshing` until the consumer sets it back to `false` — it cannot
 * know when the fetch is done. A release short of the threshold goes back to `idle`, and so
 * does a cancelled pointer (the system took the gesture): a cancel is never a release.
 *
 * A press is an ordinary press until it has travelled `8px` up or down with the content at its
 * top: buttons, links and inputs in the list click, focus and select as anywhere else. Only then
 * does the drag capture the pointer — down pulls, up scrolls the content by hand (a mouse drag
 * included, as a finger would) — and the click that would follow the release is swallowed. One
 * finger pulls; a second one is ignored.
 *
 * A gesture alone is not reachable by keyboard or assistive tech, so a real **refresh
 * button** (`[data-part="refresh-button"]`, hidden with `refreshButton={false}`) fires the same
 * event; the indicator's wording follows the state (`pullLabel` / `releaseLabel` /
 * `refreshingLabel`) and the refreshing state is announced through a live region.
 *
 * Nothing here moves on its own: the indicator's travel, the spinner and any easing are the
 * stylesheet's, from the custom property and `data-state` (see the styled stories) — which is
 * also where `prefers-reduced-motion` belongs.
 *
 * ## Touch
 * Only the finger-down pull is taken from the browser, and only while a pull can start (the
 * content at its top, not disabled, not already refreshing). Where the engine has it the
 * content then gets `touch-action: pan-x pan-down pinch-zoom`: a finger-down pan reaches the
 * component and pulls, every other pan stays native — with its momentum, and chaining to the
 * page when the content is too short to scroll. Elsewhere the fallback is `none`, with an
 * upward pan turned into a scroll by hand. Once the content has scrolled, or while it is
 * refreshing, touch panning is the browser's entirely.
 *
 * ## Slots
 * - (default) — the scrolling content
 * - `indicator` — what the indicator shows; falls back to the state's label
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `indicatorClass`, `contentClass`, `refreshButtonClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="pull-to-refresh"]`,
 *   `[data-part="indicator"|"content"|"refresh-button"]`, and read
 *   `var(--empty-tortilla-pull-distance)` (a length, `0px` at rest)
 * - **State CSS**: `[data-empty-tortilla-component-name="pull-to-refresh"][data-state="idle"|"pulling"|"ready"|"refreshing"]`
 *
 * The outer element (outer `<div>`) carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="pull-to-refresh"]` or the `empty-tortilla-pull-to-refresh` tag.
 * @part indicator - The pull indicator `<div>` (`aria-hidden`; the live region speaks instead)
 * @part content - The scrolling content `<div>` (`tabindex="0"`: a scroll box must be keyboard-reachable)
 * @part refresh-button - The keyboard-reachable refresh `<button>`
 * @part status - Visually-hidden live region announcing the refreshing state
 */
@Component({
  tag: 'empty-tortilla-pull-to-refresh',
  shadow: false,
})
export class EmptyTortillaPullToRefresh {
  @Element() host!: HTMLElement;

  private contentEl?: HTMLElement;

  /**
   * Focusable, `role="region"` and named only while the content overflows. Never torn down:
   * its resize observer follows the box across a DOM move, and the element owns it.
   */
  private region = new ScrollRegion(() => this.contentLabel || 'Content');

  componentDidRender() {
    this.region.sync(this.contentEl);
  }
  private startY = 0;
  private startScroll = 0;

  // --- Props ---

  /** Pull distance (after `resistance`) past which a release refreshes, in px. */
  @Prop() threshold: number = 64;

  /** The furthest the indicator travels, in px. */
  @Prop() maxPull: number = 120;

  /** How much of the pointer's travel becomes pull: `0.5` halves it. */
  @Prop() resistance: number = 0.5;

  /**
   * Held while the consumer fetches. Set by the component when a pull is released past the
   * threshold or the button is pressed; set it back to `false` when the content is fresh.
   */
  @Prop({ mutable: true, reflect: true }) refreshing: boolean = false;

  /** Disables pulling and the button. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Render the keyboard-reachable refresh button. */
  @Prop() refreshButton: boolean = true;

  /** Indicator text while pulling short of the threshold. */
  @Prop() pullLabel: string = 'Pull to refresh';

  /** Indicator text once past the threshold. */
  @Prop() releaseLabel: string = 'Release to refresh';

  /** Indicator text and live-region announcement while refreshing. */
  @Prop() refreshingLabel: string = 'Refreshing';

  /** Accessible name of the refresh button. */
  @Prop() refreshLabel: string = 'Refresh';

  /**
   * Accessible name of the scrolling content while it scrolls. Only then is it a Tab stop
   * (so the arrow keys can scroll it) and a `role="region"`; content too short to scroll is
   * neither.
   */
  @Prop() contentLabel: string = 'Content';

  // --- Class props ---

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the indicator. */
  @Prop() indicatorClass?: string;

  /** CSS class(es) on the scrolling content. */
  @Prop() contentClass?: string;

  /** CSS class(es) on the refresh button (`[data-part="refresh-button"]`). */
  @Prop() refreshButtonClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements: `'polite'` (default)
   * waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  // --- Events ---

  /** A refresh was asked for: a pull released past the threshold, or the button. */
  @Event() emptyTortillaPullToRefreshRefresh!: EventEmitter<void>;

  /** The state changed (`idle`, `pulling`, `ready`, `refreshing`). */
  @Event() emptyTortillaPullToRefreshChange!: EventEmitter<PullToRefreshState>;

  // --- State ---

  @State() private state: PullToRefreshState = 'idle';
  @State() private distance = 0;
  @State() private atTop = true;

  @Watch('refreshing')
  onRefreshingChange(refreshing: boolean) {
    if (refreshing) this.setState('refreshing');
    else if (this.state === 'refreshing') {
      this.distance = 0;
      this.setState('idle');
    }
  }

  componentWillLoad() {
    // Settled explicitly: a class-field initializer on @State is not applied on the first
    // render under newSpecPage().
    this.state = this.state ?? 'idle';
    this.distance = this.distance ?? 0;
    this.atTop = this.atTop ?? true;
    if (this.refreshing) this.state = 'refreshing';
  }

  private setState(next: PullToRefreshState) {
    if (this.state === next) return;
    this.state = next;
    this.emptyTortillaPullToRefreshChange.emit(next);
  }

  private get thresholdPx(): number {
    return this.threshold ?? 64;
  }

  /** Asks for a refresh and holds the refreshing state until the consumer clears it. */
  private requestRefresh() {
    if (this.disabled || this.refreshing) return;
    this.distance = Math.min(this.thresholdPx, this.maxPull ?? 120);
    this.refreshing = true;
    this.setState('refreshing');
    this.emptyTortillaPullToRefreshRefresh.emit();
  }

  private handleScroll = () => {
    const el = this.contentEl;
    this.atTop = !el || el.scrollTop <= 0;
  };

  private handlePointerDown = (e: PointerEvent) => {
    const el = this.contentEl;
    if (!el || this.disabled || this.refreshing || e.button !== 0) return;
    if (el.scrollTop > 0) return;
    // The press is not ours yet: nothing is prevented or captured until it travels, so a click
    // on a control in the list, a tap into an input and a text selection stay native.
    const preventSelection = (ev: Event) => ev.preventDefault();
    const started = startPointerDrag(
      e,
      {
        onStart: () => {
          // A mouse press may have begun a selection on the way; the pull is not one, and must
          // not start one either (the browser would autoscroll the list to extend it).
          if (e.pointerType !== 'mouse') return;
          el.ownerDocument.getSelection?.()?.removeAllRanges();
          el.ownerDocument.addEventListener('selectstart', preventSelection, true);
          el.style.userSelect = 'none';
        },
        onMove: (pe) => {
          const dy = pe.clientY - this.startY;
          if (dy <= 0) {
            // Upwards: the content scrolls — by hand here, for a mouse and for the `none`
            // fallback; with `pan-down` the browser takes an upward touch pan itself.
            if (this.distance) this.distance = 0;
            el.scrollTop = this.startScroll - dy;
            this.setState('idle');
            return;
          }
          if (el.scrollTop > 0) return;
          pe.preventDefault();
          const pulled = Math.min(this.maxPull ?? 120, dy * (this.resistance ?? 0.5));
          this.distance = pulled;
          this.setState(pulled >= this.thresholdPx ? 'ready' : 'pulling');
        },
        onEnd: (pe, live) => {
          el.ownerDocument.removeEventListener('selectstart', preventSelection, true);
          el.style.userSelect = '';
          if (!live) return; // a press that never became a pull: nothing to undo
          // The release ends a drag, not a click on whatever the pull began over.
          if (pe.type !== 'pointercancel') this.swallowNextClick(el);
          if (pe.type !== 'pointercancel' && this.state === 'ready') this.requestRefresh();
          else if (this.state !== 'refreshing') {
            this.distance = 0;
            this.setState('idle');
          }
        },
      },
      el,
      {
        // Past the slop along the vertical with the content at its top: down pulls, up scrolls
        // the content by hand (for a mouse, and for the `none` touch fallback).
        distance: (dx, dy) => {
          if (el.scrollTop > 0) return false;
          const along = Math.abs(dy) || 0;
          return along >= PULL_SLOP && along >= (Math.abs(dx) || 0);
        },
      },
    );
    // A second finger while one pulls is not a second pull: drag.ts refuses it (`started` is
    // false), so it never moves the start point either.
    if (!started) return;
    this.startY = e.clientY;
    this.startScroll = el.scrollTop;
  };

  private swallowNextClick(el: HTMLElement) {
    const swallow = (ev: Event) => {
      ev.preventDefault();
      ev.stopPropagation();
    };
    el.addEventListener('click', swallow, { capture: true, once: true });
    // The click, when there is one, follows the pointerup in the same task.
    setTimeout(() => el.removeEventListener('click', swallow, { capture: true }), 0);
  }

  private indicatorText(): string {
    switch (this.state) {
      case 'ready':
        return this.releaseLabel ?? 'Release to refresh';
      case 'refreshing':
        return this.refreshingLabel ?? 'Refreshing';
      default:
        return this.pullLabel ?? 'Pull to refresh';
    }
  }

  render() {
    const state = this.disabled ? 'disabled' : this.state;
    return (
      <div
        data-empty-tortilla-component-name="pull-to-refresh"
        data-state={state}
        class={this.outerClass}
        style={{ '--empty-tortilla-pull-distance': `${Math.round(this.distance)}px` }}
      >
        {(this.refreshButton ?? true) && (
          <button
            type="button"
            data-part="refresh-button"
            class={this.refreshButtonClass}
            disabled={this.disabled}
            aria-busy={this.refreshing ? 'true' : undefined}
            onClick={() => this.requestRefresh()}
          >
            {this.refreshLabel ?? 'Refresh'}
          </button>
        )}
        <div
          data-part="indicator"
          data-state={state}
          class={this.indicatorClass}
          aria-hidden="true"
        >
          <slot name="indicator">{this.indicatorText()}</slot>
        </div>
        <div
          data-part="content"
          data-state={state}
          class={this.contentClass}
          // Reachable by keyboard, and named, only while it actually scrolls: the region
          // measures it after every render (scroll-region.ts).
          ref={(el) => (this.contentEl = el)}
          // The pull-down is ours while a pull can start; every other pan is the browser's.
          style={{
            touchAction:
              this.atTop && !this.disabled && !this.refreshing ? pullTouchAction() : undefined,
          }}
          onScroll={this.handleScroll}
          onPointerDown={this.handlePointerDown}
        >
          <slot />
        </div>
        <SrStatus
          live={this.live}
          part="status"
          text={this.refreshing ? (this.refreshingLabel ?? 'Refreshing') : ''}
        />
      </div>
    );
  }
}
