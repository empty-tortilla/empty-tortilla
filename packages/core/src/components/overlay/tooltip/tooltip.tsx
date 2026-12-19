import { Component, Element, Event, EventEmitter, Method, Prop, Watch, h } from '@stencil/core';
import { findFocusableTarget, getActiveElement } from '../../../utils/focusable';
import { uniqueId } from '../../../utils/id';
import { onLongPress } from '../../../utils/long-press';
import { observeChildren } from '../../../utils/observe-children';
import { isOwnEvent } from '../../../utils/shield-events';
import { whileConnected } from '../../../utils/while-connected';
import type { PopoverPlacement } from '../popover/popover';

/**
 * Where the bubble sits against its trigger: a side (`top`, `bottom`, `left`, `right`, or the
 * logical `start`/`end`) and an optional `-start`/`-end` alignment.
 */
export type TooltipPlacement = PopoverPlacement;

/** Adds (`on`) or removes `id` in `el`'s `aria-describedby` id list, leaving the others. */
function setDescribedBy(el: HTMLElement, id: string, on: boolean) {
  const ids = (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
  const rest = ids.filter((t) => t !== id);
  const next = on ? [...rest, id] : rest;
  if (next.join(' ') === ids.join(' ')) return;
  if (next.length) el.setAttribute('aria-describedby', next.join(' '));
  else el.removeAttribute('aria-describedby');
}

/** `:focus-visible`, treating an engine that cannot answer (mock-doc) as keyboard focus. */
function isFocusVisible(el: HTMLElement | null): boolean {
  if (!el) return true;
  try {
    return el.matches(':focus-visible');
  } catch {
    return true;
  }
}

/** `:hover` (the pointer is over the element or its bubble), `false` where it cannot be asked. */
function isHovered(el: HTMLElement): boolean {
  try {
    return el.matches(':hover');
  } catch {
    return false;
  }
}

/**
 * `empty-tortilla-tooltip` — headless tooltip following the ARIA tooltip pattern.
 *
 * The trigger element must be slotted into the `trigger` slot. Tooltip content goes into
 * the default slot. The component wires `aria-describedby` from trigger to tooltip automatically.
 *
 * ## Composition
 * The floating half — positioning with flip and shift, the arrow, `strategy`/`zIndex`,
 * repositioning while the page scrolls or resizes or when its size changes, and Escape — is
 * `empty-tortilla-popover` in
 * its `manual` mode, which wires nothing to the trigger and writes no ARIA onto it. What makes
 * it a tooltip stays here: the show/hide intent timers on hover, opening on focus with no
 * delay, the `role="tooltip"` bubble, and `aria-describedby` (not `aria-expanded`) on the
 * trigger. The popover's `panel` part is the positioned element; the bubble is its content.
 *
 * The element carrying `slot="trigger"` doesn't have to be focusable itself — a custom
 * element wrapper (e.g. `empty-tortilla-button`) works too. `focus`/`blur` never bubble,
 * so listening on a non-focusable wrapper would silently never fire; this component
 * finds the real focusable descendant (or the trigger element itself, if it's already
 * focusable directly) and wires hover/focus/`aria-describedby` to that instead.
 *
 * A trigger a framework re-renders or swaps for a new element is wired again: its
 * `aria-describedby`, its hover and focus listeners.
 *
 * ## Slots
 * - `trigger` — the element that shows/hides the tooltip. Either a real focusable
 *   element directly (a `<button>`, an `<a href>`, a `[tabindex]`), or a wrapper
 *   containing one (e.g. `<empty-tortilla-button slot="trigger">`)
 * - (default) — the tooltip content
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `panelClass`, `arrowClass` props
 * - **CSS**: target `[data-empty-tortilla-component-name="tooltip"]`, `[data-part="arrow"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="tooltip"][data-state="open"]`, `[data-state="closed"]`
 * - **Animating**: the arrow is not inside the bubble: both sit in the inner popover's
 *   `[data-part="panel"]`. Put an entrance animation on that panel (`panelClass`, or in CSS
 *   `[data-part="panel"]:has(> [data-empty-tortilla-component-name="tooltip"])`), not on the
 *   bubble, or the arrow shows on its own until the bubble has faded in.
 * - **Note**: when the `trigger` slot holds another `empty-tortilla-*` component
 *   (e.g. `empty-tortilla-button`), its own inner element is *also*
 *   `[data-empty-tortilla-component-name="tooltip"]` one level deeper — a bare `[data-empty-tortilla-component-name="tooltip"]` CSS rule
 *   scoped too broadly could match both. Target
 *   `[data-empty-tortilla-component-name="tooltip"]` to reach only this
 *   component's own bubble, same disambiguation convention as `carousel`/
 *   `avatar-group`/`timeline`/`listbox`.
 *
 * ## Delays
 * `openDelay`/`closeDelay` are the hover-intent timers, named as popover names its own. Focus
 * never waits: keyboard users get the tooltip at once.
 *
 * ## Hoverable and persistent (WCAG 1.4.13)
 * The bubble is hoverable: moving the pointer from the trigger onto the bubble keeps it open,
 * so a magnifier user can read it. The gap between the two counts as part of both, however
 * slowly it is crossed; `closeDelay` starts only once the pointer has left the trigger, the
 * bubble and the gap between them. Leaving the bubble closes it like leaving the trigger.
 * Keep the bubble able to receive the pointer — a `pointer-events: none` on it defeats this.
 *
 * A tooltip shown to keyboard focus stays while that focus stays: a pointer that passes over
 * the trigger or the bubble and goes away does not close it. Escape dismisses it wherever the
 * pointer and focus are; a tooltip dismissed that way and shown again by a hover closes with
 * that hover.
 *
 * ## Touch
 * A touch press held for `touchDelay` ms (a long press) opens the tooltip;
 * lifting the finger closes it after `touchCloseDelay`. A short tap is left to the trigger — no
 * hover timers run for a touch, and the focus a tap gives the trigger is not keyboard focus, so
 * a tap on a button does not flash its tooltip.
 *
 * ## Reduced motion
 * Set `disableAnimations` to suppress transitions, or use CSS:
 * ```css
 * \@media (prefers-reduced-motion: reduce) {
 *   empty-tortilla-tooltip [data-part="panel"] { transition: none !important; animation: none !important; }
 * }
 * ```
 * When `disableAnimations` is set, `data-no-animation` is added to the tooltip bubble and to
 * its panel.
 *
 * The outer element (the tooltip bubble `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="tooltip"]` or the `empty-tortilla-tooltip` tag.
 * @part panel - The positioned `<div>` that holds the bubble and the arrow (rendered by the composed popover)
 * @part arrow - The arrow `<div>` (rendered by the composed popover, beside the bubble inside its panel)
 */
@Component({
  tag: 'empty-tortilla-tooltip',
  shadow: false,
})
export class EmptyTortillaTooltip {
  @Element() host!: HTMLElement;

  private _id!: string;
  private _showTimer: ReturnType<typeof setTimeout> | null = null;
  private _hideTimer: ReturnType<typeof setTimeout> | null = null;
  /** The element that takes focus and carries `aria-describedby`; set while wired. */
  private _focusTarget: HTMLElement | null = null;
  /** The kind of pointer last over the trigger: mouse hover timers are skipped for a touch. */
  private _pointerType = 'mouse';

  // --- Props ---

  /**
   * Whether the tooltip is shown. Set it to show or hide the tooltip; it follows hover, focus
   * and Escape too.
   */
  @Prop({ mutable: true, reflect: true }) open: boolean = false;

  /** Whether the tooltip starts shown, when `open` is not set. */
  @Prop() defaultOpen?: boolean;

  /**
   * Preferred placement of the tooltip relative to the trigger. `start` and `end` are the
   * sides at the start and end of the line, so they swap in a right-to-left page.
   */
  @Prop() placement: TooltipPlacement = 'top';

  /** Distance in px between tooltip and trigger. */
  @Prop() offset: number = 8;

  /** Delay in ms before opening on hover. */
  @Prop() openDelay: number = 300;

  /**
   * Delay in ms before closing once the pointer has left the trigger, the bubble and the gap
   * between them.
   */
  @Prop() closeDelay: number = 100;

  /** A touch held this long (ms) opens the tooltip. See the class doc. */
  @Prop() touchDelay: number = 700;

  /** After a long press opened it, the tooltip closes this long (ms) after the finger lifts. */
  @Prop() touchCloseDelay: number = 1500;

  /** Whether to show the arrow element. */
  @Prop({ mutable: true }) showArrow: boolean = true;

  /**
   * CSS positioning strategy. `fixed` keeps the tooltip visible when the trigger sits inside an
   * `overflow: hidden` or transformed container.
   */
  @Prop() strategy: 'absolute' | 'fixed' = 'absolute';

  /** Inline `z-index` for the positioned panel, when the tooltip opens inside a stacking context. */
  @Prop() zIndex?: number;

  /** CSS class(es) on the tooltip bubble. */
  @Prop() outerClass?: string;

  /**
   * CSS class(es) on the positioned panel that holds the bubble and its arrow. Put an entrance
   * animation here, so the arrow and the bubble appear together.
   */
  @Prop() panelClass?: string;

  /** CSS class(es) on the arrow element. */
  @Prop() arrowClass?: string;

  /**
   * When `true`, sets `data-no-animation` on the tooltip bubble and its panel.
   * Use this to suppress CSS transitions, or use `@media (prefers-reduced-motion: reduce)` in your stylesheet.
   */
  @Prop() disableAnimations?: boolean;

  // --- Events ---

  /** Fires when the tooltip opens, however it was opened (never for the state it loads in). */
  @Event() emptyTortillaTooltipOpen!: EventEmitter<void>;

  /** Fires when the tooltip closes, however it was closed. */
  @Event() emptyTortillaTooltipClose!: EventEmitter<void>;

  /** Set once loaded: the state the tooltip loads in is not a change. */
  private _loaded = false;

  @Watch('open')
  onOpenChange(next: boolean, prev: boolean) {
    if (!this._loaded || !!next === !!prev) return;
    if (next) this.emptyTortillaTooltipOpen.emit();
    else this.emptyTortillaTooltipClose.emit();
  }

  // --- Lifecycle ---

  componentWillLoad() {
    this._id = this._id ?? uniqueId('empty-tortilla-tooltip');
    if (this.showArrow === undefined) this.showArrow = true;
    if (this.defaultOpen !== undefined) this.open = this.defaultOpen;
    else if (this.open === undefined) this.open = false;
  }

  componentDidLoad() {
    this._loaded = true;
    this._wiring.start();
    this._triggerWatch.start();
  }

  connectedCallback() {
    // A move (a re-sorted row) disconnects and reconnects; componentDidLoad never runs again.
    this._wiring.resume();
    this._triggerWatch.resume();
  }

  disconnectedCallback() {
    // reconnect: a pending show or hide delay, the watch for the pointer leaving a tooltip
    // dismissed by Escape and the watch on a pointer in the gap are dropped; the next hover or
    // focus starts afresh.
    this.clearTimers();
    this.disarmHoverDismissed();
    this.stopGapWatch();

    this._wiring.stop();
    this._triggerWatch.stop();
  }

  /** The trigger the wiring is on, to tell when a framework swaps it. */
  private _wiredTrigger: HTMLElement | null = null;

  /**
   * A trigger re-rendered or swapped by a framework (a keyed or conditional render) is a new
   * element: wire it again. Mutations inside the bubble are the tooltip's own content.
   */
  private _triggerWatch = whileConnected(() =>
    observeChildren(
      this.host,
      (records) => {
        const bubble = this.host.querySelector('[data-empty-tortilla-component-name="tooltip"]');
        if (bubble && records.every((r) => bubble.contains(r.target))) return;
        const trigger = this.host.querySelector<HTMLElement>('[slot="trigger"]');
        const target = trigger ? findFocusableTarget(trigger) : null;
        if (trigger === this._wiredTrigger && target === this._focusTarget) return;
        this._wiring.restart();
      },
      { subtree: true },
    ),
  );

  /** The trigger's listeners and `aria-describedby`; re-wired after a DOM move. */
  private _wiring = whileConnected(() => {
    // assignedElements() only works with native Shadow DOM; since this component
    // uses shadow: false (light DOM), query the slotted child directly. No
    // collision risk here (only one element is ever assigned `slot="trigger"`).
    const trigger = this.host.querySelector<HTMLElement>('[slot="trigger"]');

    this._wiredTrigger = trigger;
    if (!trigger) return;

    // mouseenter/mouseleave are dispatched per-ancestor-bounding-box, so listening
    // on the slotted trigger element itself works whether it's a real <button> or
    // a wrapper around one.
    trigger.addEventListener('mouseenter', this.handleMouseEnter);
    trigger.addEventListener('mouseleave', this.handleMouseLeave);
    trigger.addEventListener('pointerover', this.handlePointerOver);
    trigger.addEventListener('pointerdown', this.handlePointerDown);
    const stopLongPress = onLongPress(trigger, {
      delay: () => this.touchDelay ?? 700,
      onLongPress: () => this.openTooltip(),
      // Lifted before the long press: a tap, which is the trigger's business.
      onEnd: (fired) => {
        if (fired && this.open) this.scheduleHide(this.touchCloseDelay ?? 1500);
      },
    });

    // focus/blur don't bubble, so listening on a non-focusable wrapper (e.g. a
    // custom element like empty-tortilla-button) would never fire — find the
    // real focusable element (itself, or a focusable descendant) instead.
    const focusTarget = findFocusableTarget(trigger);
    focusTarget.addEventListener('focus', this.handleFocus);
    focusTarget.addEventListener('blur', this.handleBlur);

    // aria-describedby belongs on the element that's actually focused. It is an id list: the
    // trigger may already be described by a hint or an error, which must stay.
    this._focusTarget = focusTarget;
    setDescribedBy(focusTarget, this._id, true);

    return () => {
      trigger.removeEventListener('mouseenter', this.handleMouseEnter);
      trigger.removeEventListener('mouseleave', this.handleMouseLeave);
      trigger.removeEventListener('pointerover', this.handlePointerOver);
      trigger.removeEventListener('pointerdown', this.handlePointerDown);
      stopLongPress();
      focusTarget.removeEventListener('focus', this.handleFocus);
      focusTarget.removeEventListener('blur', this.handleBlur);
      setDescribedBy(focusTarget, this._id, false);
      this._focusTarget = null;
      this._wiredTrigger = null;
    };
  });

  // --- Public API ---

  /** Programmatically open the tooltip. */
  @Method()
  async show() {
    this.clearTimers();
    this.openTooltip();
  }

  /** Programmatically close the tooltip. */
  @Method()
  async hide() {
    this.clearTimers();
    // Closed on purpose: keyboard focus still on the trigger does not hold it open again.
    if (this.open) this._focusDismissed = true;
    this.closeTooltip();
  }

  // --- Private ---

  private clearTimers() {
    if (this._showTimer !== null) {
      clearTimeout(this._showTimer);
      this._showTimer = null;
    }
    if (this._hideTimer !== null) {
      clearTimeout(this._hideTimer);
      this._hideTimer = null;
    }
  }

  private scheduleShow(delay = this.openDelay) {
    this.clearTimers();
    this._showTimer = setTimeout(() => this.openTooltip(), delay);
  }

  private scheduleHide(delay = this.closeDelay) {
    this.clearTimers();
    this._hideTimer = setTimeout(() => this.closeTooltip(), delay);
  }

  // The `open` watcher emits the events.
  private openTooltip() {
    if (this.open) return;
    this.open = true;
  }

  private closeTooltip() {
    this.stopGapWatch();
    if (!this.open) return;
    this.open = false;
  }

  // --- Event handlers ---

  /**
   * Dismissed (Escape) with the pointer still on the trigger or the bubble: a `mouseenter` that
   * comes before the pointer really moves off the trigger does not re-show it. Firefox sends one
   * to a still pointer when the element under it changes — the bubble that covered it hides.
   * Leaving the trigger, or the pointer coming over anything outside it, re-arms hover.
   */
  private _stopHoverDismissed: (() => void) | null = null;

  private armHoverDismissed() {
    if (this._stopHoverDismissed || typeof document === 'undefined') return;
    const onOver = (e: MouseEvent) => {
      const trigger = this.host.querySelector('[slot="trigger"]');
      if (!trigger?.contains(e.target as Node)) this.disarmHoverDismissed();
    };
    document.addEventListener('mouseover', onOver, { passive: true });
    this._stopHoverDismissed = () => document.removeEventListener('mouseover', onOver);
  }

  private disarmHoverDismissed() {
    this._stopHoverDismissed?.();
    this._stopHoverDismissed = null;
  }

  // A touch fires compatibility mouse events after the tap; the long press owns touch.
  private handleMouseEnter = () => {
    this.stopGapWatch();
    if (this._stopHoverDismissed) return;
    if (this._pointerType !== 'touch') this.scheduleShow();
  };
  private handleMouseLeave = (e: MouseEvent) => {
    this.disarmHoverDismissed();
    if (this._pointerType !== 'touch') this.hoverLeft(e);
  };

  /**
   * Escape closed the tooltip while its trigger kept keyboard focus: that focus no longer
   * holds it open (a hover may show it again, and then closes it). Focus leaving and coming
   * back starts afresh.
   */
  private _focusDismissed = false;

  /** Keyboard focus is on the trigger and showed the tooltip: a pointer going away does not close it. */
  private focusHolds(): boolean {
    const target = this._focusTarget;
    return (
      !!target && !this._focusDismissed && getActiveElement() === target && isFocusVisible(target)
    );
  }

  /**
   * The pointer left the trigger or the bubble. Into the gap between them it is on its way
   * from one to the other, and nothing closes while it is there, however long it takes: a
   * `closeDelay` shorter than a slow hand's crossing closed the bubble under it (WCAG 1.4.13,
   * hoverable). Anywhere else, the close delay starts.
   */
  private hoverLeft(e: MouseEvent) {
    if (this.focusHolds()) return;
    if (this.open && (this.inGap(e.clientX, e.clientY) || this.onPanel(e.relatedTarget))) {
      this.clearTimers();
      this.watchGap();
      return;
    }
    this.scheduleHide();
  }

  /** On the positioned panel outside the bubble: the arrow, or the panel's own padding. */
  private onPanel(node: EventTarget | null): boolean {
    const panel = this.host.querySelector('[data-part="panel"]');
    return !!node && !!panel && panel.contains(node as Node);
  }

  /**
   * Whether a point lies in the band between the trigger and the positioned panel (bubble and
   * arrow): between their facing edges, as wide as the two together.
   */
  private inGap(x: number, y: number): boolean {
    const trigger = this._wiredTrigger;
    const panel = this.host.querySelector<HTMLElement>('[data-part="panel"]');
    if (!trigger || !panel) return false;
    const t = trigger.getBoundingClientRect();
    const p = panel.getBoundingClientRect();
    // Nothing is laid out (a hidden panel, a test DOM): no gap to be in.
    if (!t.width || !p.width) return false;
    const acrossX = x >= Math.min(t.left, p.left) && x <= Math.max(t.right, p.right);
    const acrossY = y >= Math.min(t.top, p.top) && y <= Math.max(t.bottom, p.bottom);
    // The panel above or below the trigger, or beside it: the band is what separates them.
    return (
      (acrossX && ((y >= p.bottom && y <= t.top) || (y >= t.bottom && y <= p.top))) ||
      (acrossY && ((x >= p.right && x <= t.left) || (x >= t.right && x <= p.left)))
    );
  }

  /** Follows a pointer that is in the gap until it reaches the trigger or the bubble, or leaves. */
  private _stopGapWatch: (() => void) | null = null;

  private watchGap() {
    if (this._stopGapWatch || typeof document === 'undefined') return;
    const onMove = (e: MouseEvent) => {
      const target = e.target as Node | null;
      const bubble = this.host.querySelector('[data-empty-tortilla-component-name="tooltip"]');
      // On the trigger or the bubble again: their own enter handlers have it from here.
      if (target && (this._wiredTrigger?.contains(target) || bubble?.contains(target))) {
        this.stopGapWatch();
        return;
      }
      // On the arrow, or on the panel around the bubble: still between the two.
      if (this.open && (this.onPanel(target) || this.inGap(e.clientX, e.clientY))) return;
      this.stopGapWatch();
      if (this.open && !this.focusHolds()) this.scheduleHide();
    };
    document.addEventListener('mousemove', onMove, { passive: true });
    this._stopGapWatch = () => document.removeEventListener('mousemove', onMove);
  }

  private stopGapWatch() {
    this._stopGapWatch?.();
    this._stopGapWatch = null;
  }

  private handlePointerOver = (e: PointerEvent) => {
    this._pointerType = e.pointerType || 'mouse';
  };

  // A new touch cancels the close an earlier long press scheduled; the long press itself is
  // `onLongPress`'s.
  private handlePointerDown = (e: PointerEvent) => {
    this._pointerType = e.pointerType || 'mouse';
    if (this._pointerType === 'touch') this.clearTimers();
  };

  // The bubble is hoverable: entering it cancels the close the trigger's mouseleave
  // scheduled, leaving it schedules one (WCAG 1.4.13).
  private handleBubbleEnter = () => {
    this.stopGapWatch();
    if (this._hideTimer !== null) {
      clearTimeout(this._hideTimer);
      this._hideTimer = null;
    }
  };

  private handleBubbleLeave = (e: MouseEvent) => {
    if (this._pointerType !== 'touch') this.hoverLeft(e);
  };
  // Keyboard focus opens at once. The focus a tap gives the trigger does not: it is not
  // `:focus-visible`, and opening on it would leave the bubble up until the user taps
  // elsewhere — and cancel the close a long press scheduled.
  private handleFocus = () => {
    this._focusDismissed = false;
    if (this._pointerType === 'touch' && !isFocusVisible(this._focusTarget)) return;
    this.scheduleShow(0);
  };
  private handleBlur = () => {
    this._focusDismissed = false;
    this.stopGapWatch();
    this.scheduleHide(0);
  };

  // The composed popover's open/close events are stopped here and mirrored into this
  // component's own state, so a consumer hears one `emptyTortillaTooltipOpen`/`Close` — this one's —
  // and Escape (handled by the popover) reaches the tooltip's state the same way `hide()` does.
  // Only the composed popover's own events: a consumer's popover inside the trigger (a button
  // that opens a popover, with a tooltip) emits the same names through it, and they are
  // neither this tooltip's state nor this tooltip's to hide from the page.
  private handlePopoverOpen = (e: CustomEvent<void>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this.openTooltip();
  };

  private handlePopoverClose = (e: CustomEvent<void>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    // Escape returns focus to the trigger before it closes; that focus has scheduled a show,
    // which must not reopen a tooltip the user just dismissed (WCAG 1.4.13 "dismissible").
    // Still open here means the popover closed it (Escape), not this tooltip: nor does the
    // pointer that is still on the trigger.
    if (this.open && isHovered(this.host)) this.armHoverDismissed();
    // Dismissed: the keyboard focus still on the trigger no longer holds it open.
    if (this.open) this._focusDismissed = true;
    this.clearTimers();
    this.closeTooltip();
  };

  render() {
    const state = this.open ? 'open' : 'closed';

    return (
      <empty-tortilla-popover
        openOn="manual"
        open={this.open}
        placement={this.placement}
        offset={this.offset}
        strategy={this.strategy}
        zIndex={this.zIndex}
        showArrow={this.showArrow}
        panelClass={this.panelClass}
        arrowClass={this.arrowClass}
        closeOnOutsideClick={false}
        disableAnimations={this.disableAnimations}
        onEmptyTortillaPopoverOpen={this.handlePopoverOpen}
        onEmptyTortillaPopoverClose={this.handlePopoverClose}
      >
        <slot name="trigger" slot="trigger" />
        <div
          id={this._id}
          data-empty-tortilla-component-name="tooltip"
          data-state={state}
          data-no-animation={this.disableAnimations ? '' : undefined}
          role="tooltip"
          class={this.outerClass}
          hidden={!this.open}
          onMouseEnter={this.handleBubbleEnter}
          onMouseLeave={this.handleBubbleLeave}
        >
          <slot />
        </div>
      </empty-tortilla-popover>
    );
  }
}
