import {
  Component,
  Element,
  Event,
  EventEmitter,
  Listen,
  Method,
  Prop,
  State,
  h,
} from '@stencil/core';
import { liveMode, type LiveMode } from '../../../utils/live';
import { Announcer } from '../../../utils/announcer';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import { uniqueId } from '../../../utils/id';
import { containsDeep, getActiveElement, getTabbableElements } from '../../../utils/focusable';
import { resolveDirection } from '../../../utils/direction';

/**
 * Where the toast region sits. `start` and `end` are logical: `top-start` is top-left in a
 * left-to-right page and top-right in a right-to-left one.
 */
export type ToastPlacement =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'top-start'
  | 'top-end'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'
  | 'bottom-start'
  | 'bottom-end';

/** The variants a toast can take. */
export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

export interface ToastOptions {
  /**
   * Reuse an id: `add()` with the id of a toast still on screen updates that toast instead of
   * queueing another (the same as `update(id, opts)`).
   */
  id?: string;
  heading?: string;
  description?: string;
  variant?: ToastVariant;
  /**
   * Override the provider's `defaultDuration`. Set `0` for persistent. A toast with an
   * `actionLabel` never auto-dismisses: an action a reader has to catch in five seconds is
   * not one they can operate (WCAG 2.2.1).
   */
  duration?: number;
  /** Show a dismiss button on this toast. Defaults to `true`. */
  dismissible?: boolean;
  /** Text of an action button ("Undo", "Retry"). The toast stays up until acted on or dismissed. */
  actionLabel?: string;
  /** Called when the action button is pressed (the provider also emits `emptyTortillaToastProviderAction`). */
  onAction?: (id: string) => void;
  /** Dismiss the toast once its action ran. Defaults to `true`. */
  closeOnAction?: boolean;
  /**
   * How urgently a screen reader hears this toast: `'assertive'` interrupts — for an error the
   * user must act on — `'polite'` waits for a pause, `'off'` says nothing. Unset, it follows
   * `variant`: assertive for `error`, polite otherwise.
   */
  live?: LiveMode;
  /** Accessible name of this toast's dismiss button; overrides the provider's `closeLabel`. */
  closeLabel?: string;
}

interface ToastItem {
  /**
   * Internal handle: the render key, the timers and the removal. `id` is the public one and can
   * repeat for a moment — a toast re-added under its id while the old one is still leaving.
   */
  uid: string;
  id: string;
  heading: string;
  description: string;
  variant: ToastVariant;
  duration: number;
  dismissible: boolean;
  actionLabel?: string;
  onAction?: (id: string) => void;
  closeOnAction: boolean;
  live?: LiveMode;
  closeLabel?: string;
  state: 'entering' | 'visible' | 'leaving';
}

/** An auto-dismiss countdown that can stop and pick up where it left off. */
interface DismissTimer {
  remaining: number;
  startedAt: number;
  timer?: ReturnType<typeof setTimeout>;
}

/** Whether a keydown matches a hotkey written `F6`, `Alt+T`, `Ctrl+Shift+N`… */
function matchesHotkey(e: KeyboardEvent, hotkey: string): boolean {
  const parts = hotkey
    .split('+')
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);
  const key = parts.pop();
  if (!key) return false;
  const mods = new Set(parts);
  return (
    e.key.toLowerCase() === key &&
    e.altKey === mods.has('alt') &&
    e.ctrlKey === mods.has('ctrl') &&
    e.shiftKey === mods.has('shift') &&
    e.metaKey === (mods.has('meta') || mods.has('cmd'))
  );
}

/**
 * `empty-tortilla-toast-provider` — manages a toast queue and renders toast items.
 *
 * ## Usage
 * ```html
 * <empty-tortilla-toast-provider id="toasts" placement="bottom-end"></empty-tortilla-toast-provider>
 * <script>
 *   const provider = document.getElementById('toasts');
 *   provider.add({ heading: 'Saved', variant: 'success' });
 * </script>
 * ```
 *
 * ## Styling
 * - **Tailwind**: `outerClass` on the region; `toastClass`, `iconClass`, `titleClass`,
 *   `descriptionClass`, `closeButtonClass`, `progressBarClass` and `actionButtonClass` reach
 *   every toast it renders.
 * - **Tailwind / CSS**: target `[data-empty-tortilla-component-name="toast-provider"]` for the
 *   region container; each toast inside is `[data-empty-tortilla-component-name="toast"]`.
 * - **Placement CSS**: `[data-empty-tortilla-component-name="toast-provider"][data-placement="top-right"]`
 *   etc. — position the container with CSS. `data-placement` is always physical: a logical
 *   `placement` (`bottom-end`) is written as the side it lands on in the page's direction
 *   (`bottom-right`, or `bottom-left` in RTL), so one set of rules covers both.
 *
 * ## Limit
 * At `maxVisible` toasts, adding one dismisses the oldest. A `maxVisible` of 0, a negative
 * number or none at all means no limit.
 *
 * ## Timing and keyboard
 * Auto-dismiss pauses while a mouse or pen is over the region, while a finger is down on it,
 * while focus is inside it and while the window is in the background, then resumes with the
 * time that was left (WCAG 2.2.1); the region and each toast carry `data-paused` meanwhile, so a
 * progress bar can stop too.
 * `hotkey` (F6 by default) moves focus into the region and, pressed again, back to where it was.
 * The provider marks itself `data-no-inert`: a modal dialog makes the page behind it inert
 * (`utils/outside-inert`), and the toasts stay read, reachable and dismissible through it.
 * Dismissing the toast that holds focus moves focus to the next toast (else the previous one),
 * or, with none left, back to where the hotkey brought it from.
 * A toast with `actionLabel` renders an action button and stays until acted on or dismissed.
 *
 * ## Screen readers
 * Each `add()` is read once, whole: its heading and description, one announcement. The toasts
 * you see are not live regions, and neither is the region around them. A toast fills in over
 * several mutations as it renders (the toast, its composed alert, then the slotted text), and a
 * live region read while that happens is read differently by every reader: the title alone,
 * then the whole toast, or nothing when the text was already there as the region came in. So
 * the provider owns a visually hidden announcer beside the region (`[data-part="status"]`,
 * `utils/announcer.ts`) that exists from the provider's first render: each toast's text is
 * added there as one entry, in one mutation, one text node (heading and description joined with
 * a pause, never a node each, which a reader would read twice), to a lane that never changes
 * its urgency — a
 * polite one and an assertive one. Toasts added together are read in order, none replacing
 * another. `update()` reads the toast again when its heading or description changed.
 *
 * How urgently: a toast's own `live` option, else the provider's `live` — except that an
 * `error` toast with no `live` of its own interrupts (assertive) unless the provider's `live`
 * is `'off'`, which silences every toast that does not set its own.
 *
 * The announcer holds a visually hidden copy of each toast's text for a few seconds. A test
 * that finds a toast by its text scopes the query to the region
 * (`within(getByRole('region', { name: 'Notifications' })).getByText('Saved')`), or it finds
 * both.
 *
 * The outer element (the `<div role="region">` toast container) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="toast-provider"]` or the `empty-tortilla-toast-provider` tag.
 */
@Component({
  tag: 'empty-tortilla-toast-provider',
  shadow: false,
})
export class EmptyTortillaToastProvider {
  @Element() host!: HTMLElement;

  /**
   * Where the toast region sits, for your CSS to position it (see `data-placement` in the class
   * doc). `start` and `end` follow the page's direction.
   */
  @Prop() placement: ToastPlacement = 'bottom-right';

  /** Accessible name for the toast region landmark. */
  @Prop() regionLabel: string = 'Notifications';

  /** Maximum number of toasts on screen at once; 0 or less means no limit. */
  @Prop() maxVisible: number = 5;

  /** Default auto-dismiss duration in ms. Set `0` for persistent by default. */
  @Prop() defaultDuration: number = 5000;

  /** CSS class(es) on the outer region `<div>`. */
  @Prop() outerClass?: string;

  /**
   * Pause every toast's auto-dismiss while the pointer is over the region or focus is inside
   * it, resuming with the time left (WCAG 2.2.1).
   */
  @Prop() pauseOnInteraction: boolean = true;

  /** Pause auto-dismiss while the window is in the background (blurred). */
  @Prop() pauseOnWindowBlur: boolean = true;

  /**
   * Key that moves focus into the toast region, and back out when pressed there: `F6`,
   * `Alt+T`, `Ctrl+Shift+N`. Empty string turns it off.
   */
  @Prop() hotkey: string = 'F6';

  /** CSS class(es) on each toast's action `<button>` (`[data-part="action-button"]`). */
  @Prop() actionButtonClass?: string;

  /** CSS class(es) on each toast's outer `<div>`. */
  @Prop() toastClass?: string;

  /** CSS class(es) on each toast's icon `<div>`. */
  @Prop() iconClass?: string;

  /** CSS class(es) on each toast's title `<div>`. */
  @Prop() titleClass?: string;

  /** CSS class(es) on each toast's description `<div>`. */
  @Prop() descriptionClass?: string;

  /** CSS class(es) on each toast's dismiss `<button>`. */
  @Prop() closeButtonClass?: string;

  /** CSS class(es) on each toast's progress bar `<div>`. */
  @Prop() progressBarClass?: string;

  /** Accessible name of each toast's dismiss button; a toast's own `closeLabel` overrides it. */
  @Prop() closeLabel: string = 'Dismiss';

  /** Fires when a toast's action button is pressed. `detail.id` is the toast's id. */
  @Event() emptyTortillaToastProviderAction!: EventEmitter<{ id: string }>;

  /** Disable entry/exit animations on all toasts rendered by this provider. */
  @Prop() disableAnimations?: boolean;

  /**
   * How urgently a screen reader hears a toast: `'polite'` (default) waits for a pause,
   * `'assertive'` interrupts, `'off'` says nothing. A toast's own `live` option wins; an `error`
   * toast without one is assertive unless this is `'off'` (see the class doc).
   */
  @Prop() live: LiveMode = 'polite';

  // --- Internal state ---

  @State() private _toasts: ToastItem[] = [];

  /** Why the timers are stopped: `hover`, `touch`, `focus`, `blur`. Empty means running. */
  @State() private _pauseReasons: string[] = [];

  private regionEl?: HTMLElement;
  /** Reads each toast once, whole (see the class doc). */
  private announcer = new Announcer();
  /** Each rendered toast element, by `uid`, for the focus hand-off on dismiss. */
  private toastEls = new Map<string, HTMLElement>();
  /** Where focus was before the hotkey brought it into the region. */
  private returnFocusTo?: HTMLElement | null;
  /** Out of the document (a move under way): the countdowns hold until it is back. */
  private detached = false;

  // --- Lifecycle ---

  componentWillLoad() {
    // Ensure array state is initialized before the first render.
    if (!this._toasts) this._toasts = [];
    // Kept out of the inert page behind a modal dialog (see the class doc).
    this.host.setAttribute('data-no-inert', '');
  }

  // --- Private helpers ---

  private _dismissTimers = new Map<string, DismissTimer>();

  private get paused(): boolean {
    return (this._pauseReasons ?? []).length > 0;
  }

  /** Timers are keyed by `uid`. */
  private scheduleAutoDismiss(uid: string, duration: number) {
    this.clearAutoDismiss(uid);
    if (duration <= 0) return;
    const entry: DismissTimer = { remaining: duration, startedAt: Date.now() };
    this._dismissTimers.set(uid, entry);
    if (!this.paused && !this.detached) this.startTimer(uid, entry);
  }

  private startTimer(uid: string, entry: DismissTimer) {
    entry.startedAt = Date.now();
    entry.timer = setTimeout(() => this.dismissItem(uid), entry.remaining);
  }

  private clearAutoDismiss(uid: string) {
    const entry = this._dismissTimers.get(uid);
    if (entry?.timer !== undefined) clearTimeout(entry.timer);
    this._dismissTimers.delete(uid);
  }

  /** The toast on screen (not leaving) with this public id. */
  private showing(id: string): ToastItem | undefined {
    return this._toasts.find((t) => t.id === id && t.state !== 'leaving');
  }

  /** Adds or removes one reason to hold the timers; stops or restarts them on the edges. */
  private setPaused(reason: string, on: boolean) {
    const reasons = this._pauseReasons ?? [];
    const wasPaused = reasons.length > 0;
    const next = on
      ? reasons.includes(reason)
        ? reasons
        : [...reasons, reason]
      : reasons.filter((r) => r !== reason);
    this._pauseReasons = next;
    const isPaused = next.length > 0;
    if (isPaused && !wasPaused) this.holdTimers();
    else if (!isPaused && wasPaused && !this.detached) this.resumeTimers();
  }

  /** Stops every running countdown, keeping the time each had left. */
  private holdTimers() {
    this._dismissTimers.forEach((entry) => {
      if (entry.timer === undefined) return;
      clearTimeout(entry.timer);
      entry.timer = undefined;
      entry.remaining = Math.max(0, entry.remaining - (Date.now() - entry.startedAt));
    });
  }

  /** Restarts every held countdown with the time it had left. */
  private resumeTimers() {
    this._dismissTimers.forEach((entry, uid) => {
      if (entry.timer === undefined) this.startTimer(uid, entry);
    });
  }

  /** `maxVisible` as a count; anything not a positive number is no limit. */
  private get limit(): number {
    const max = Number(this.maxVisible);
    return Number.isFinite(max) && max > 0 ? Math.floor(max) : Infinity;
  }

  /** `placement` with `start` / `end` turned into the side they land on. */
  private get physicalPlacement(): string {
    const placement = this.placement ?? 'bottom-right';
    if (!/-(start|end)$/.test(placement)) return placement;
    const rtl = resolveDirection(this.host) === 'rtl';
    return placement.replace(/(start|end)$/, (side) =>
      (side === 'start') !== rtl ? 'left' : 'right',
    );
  }

  /** The effective auto-dismiss time: an actionable toast never times out. */
  private effectiveDuration(opts: { duration?: number; actionLabel?: string }): number {
    if (opts.actionLabel) return 0;
    return opts.duration !== undefined ? opts.duration : (this.defaultDuration ?? 5000);
  }

  // --- Public API ---

  /**
   * Add a toast to the queue. Returns the generated toast `id`.
   * If the queue is at `maxVisible`, the oldest toast is dismissed first.
   */
  @Method()
  async add(opts: ToastOptions): Promise<string> {
    if (opts.id && this.showing(opts.id)) {
      await this.update(opts.id, opts);
      return opts.id;
    }
    // At capacity: the oldest go, so the new one fits.
    const visible = this._toasts.filter((t) => t.state !== 'leaving');
    const excess = visible.length - this.limit + 1;
    for (let i = 0; i < excess && i < visible.length; i++) this.dismissItem(visible[i].uid);

    const id = opts.id ?? uniqueId();
    const uid = uniqueId('toast');
    const duration = this.effectiveDuration(opts);

    const item: ToastItem = {
      uid,
      id,
      heading: opts.heading ?? '',
      description: opts.description ?? '',
      variant: opts.variant ?? 'info',
      duration,
      dismissible: opts.dismissible !== false,
      actionLabel: opts.actionLabel,
      onAction: opts.onAction,
      closeOnAction: opts.closeOnAction !== false,
      live: opts.live,
      closeLabel: opts.closeLabel,
      state: 'entering',
    };

    this._toasts = [...this._toasts, item];
    this.announce(item);

    // entering → visible after two rAFs so the entering class is painted first.
    // Guard for test environments (mock-doc) that do not implement requestAnimationFrame.
    const transition = () => {
      const current = this._toasts.find((t) => t.uid === uid);
      if (!current || current.state === 'leaving') return;
      this._toasts = this._toasts.map((t) => (t.uid === uid ? { ...t, state: 'visible' } : t));
      // Read back: an `update()` while entering may have changed the duration.
      this.scheduleAutoDismiss(uid, current.duration);
    };
    if (typeof requestAnimationFrame !== 'undefined') {
      requestAnimationFrame(() => requestAnimationFrame(transition));
    } else {
      transition();
    }

    return id;
  }

  /**
   * Change a toast on screen — its text, variant, action or duration ("Uploading…" →
   * "Uploaded"). Options left out keep their value; a new `duration` restarts the countdown.
   * Does nothing when no such toast is showing.
   */
  @Method()
  async update(id: string, opts: ToastOptions): Promise<void> {
    const current = this.showing(id);
    if (!current) return;
    const merged: ToastItem = {
      ...current,
      heading: opts.heading ?? current.heading,
      description: opts.description ?? current.description,
      variant: opts.variant ?? current.variant,
      dismissible: opts.dismissible ?? current.dismissible,
      actionLabel: 'actionLabel' in opts ? opts.actionLabel : current.actionLabel,
      onAction: opts.onAction ?? current.onAction,
      closeOnAction: opts.closeOnAction ?? current.closeOnAction,
      live: opts.live ?? current.live,
      closeLabel: opts.closeLabel ?? current.closeLabel,
    };
    const timing = 'duration' in opts || 'actionLabel' in opts;
    if (timing) {
      merged.duration = this.effectiveDuration({
        duration: opts.duration ?? current.duration,
        actionLabel: merged.actionLabel,
      });
    }
    this._toasts = this._toasts.map((t) => (t.uid === current.uid ? merged : t));
    if (merged.heading !== current.heading || merged.description !== current.description)
      this.announce(merged);
    if (timing && current.state === 'visible')
      this.scheduleAutoDismiss(current.uid, merged.duration);
  }

  /**
   * Dismiss a toast by id. Sets its state to `leaving`, then removes it after
   * a 300 ms animation window. Focus inside it moves on first (see the class doc).
   */
  @Method()
  async dismiss(id: string): Promise<void> {
    const item = this.showing(id);
    if (item) this.dismissItem(item.uid);
  }

  /** A toast's urgency: its own `live`, else the provider's, an error escalated (class doc). */
  private urgency(item: ToastItem): LiveMode {
    const region = liveMode(this.live, 'polite');
    const own = item.live;
    if (own === 'polite' || own === 'assertive' || own === 'off') return own;
    if (region === 'off') return 'off';
    return item.variant === 'error' ? 'assertive' : region;
  }

  /** The toast's heading and description, as one entry of the announcer. */
  private announce(item: ToastItem) {
    this.announcer.announce([item.heading, item.description], this.urgency(item));
  }

  /** Marks one toast leaving and removes exactly that one 300 ms later. */
  private dismissItem(uid: string) {
    const item = this._toasts.find((t) => t.uid === uid);
    if (!item || item.state === 'leaving') return;
    this.clearAutoDismiss(uid);
    this.handOffFocus(uid);
    this._toasts = this._toasts.map((t) => (t.uid === uid ? { ...t, state: 'leaving' } : t));
    setTimeout(() => {
      this._toasts = this._toasts.filter((t) => t.uid !== uid);
      this.resyncAfterRender = true;
    }, 300);
  }

  /**
   * When focus is inside the toast about to leave, move it before the toast goes: to the first
   * stop of the next toast still showing (else the previous one, else the region while one
   * is showing), or with none left back to where the hotkey came from.
   */
  private handOffFocus(uid: string) {
    if (typeof document === 'undefined') return;
    const el = this.toastEls.get(uid);
    const active = getActiveElement();
    if (!el || !active || !containsDeep(el, active)) return;
    const order = this._toasts.filter((t) => t.uid === uid || t.state !== 'leaving');
    const at = order.findIndex((t) => t.uid === uid);
    const rest = [...order.slice(at + 1), ...order.slice(0, at).reverse()];
    for (const t of rest) {
      const next = this.toastEls.get(t.uid);
      const stop = next && getTabbableElements(next)[0];
      if (stop) {
        stop.focus();
        return;
      }
    }
    if (rest.length > 0 && this.regionEl) {
      this.regionEl.focus();
      return;
    }
    const back = this.returnFocusTo;
    this.returnFocusTo = undefined;
    if (back && back.isConnected) back.focus();
  }

  /** Set by a removal: re-check the pause reasons once the render without the toast has run. */
  private resyncAfterRender = false;

  componentDidRender() {
    if (!this.resyncAfterRender) return;
    this.resyncAfterRender = false;
    // The engine updates `:hover` for the new layout a frame later.
    if (typeof requestAnimationFrame === 'function')
      requestAnimationFrame(() => this.resyncPause());
    else this.resyncPause();
  }

  /**
   * A removal can take the region out from under the pointer or the focus without a
   * `pointerleave`/`focusout` (the last toast collapses the region): drop a reason that no
   * longer holds.
   */
  private resyncPause() {
    const region = this.regionEl;
    if (!region || typeof document === 'undefined') return;
    let hovered: boolean;
    try {
      hovered = region.matches(':hover');
    } catch {
      // No `:hover` support (mock-doc): keep the pointer reason as the events left it.
      hovered = (this._pauseReasons ?? []).includes('hover');
    }
    if (!hovered) this.setPaused('hover', false);
    const active = getActiveElement();
    if (!active || !containsDeep(region, active)) this.setPaused('focus', false);
  }

  /**
   * A move (a portal, a layout re-parenting the provider) disconnects and reconnects it: the
   * countdowns hold with the time they had left, and run on once it is back.
   */
  connectedCallback() {
    if (!this.detached) return;
    this.detached = false;
    if (!this.paused) this.resumeTimers();
  }

  disconnectedCallback() {
    this.detached = true;
    this.holdTimers();
    // reconnect: the lanes stay in place; only what was waiting to be written is dropped.
    this.announcer.stop();
  }

  // --- Window listeners ---

  @Listen('blur', { target: 'window' })
  handleWindowBlur() {
    if (this.pauseOnWindowBlur ?? true) this.setPaused('blur', true);
  }

  @Listen('focus', { target: 'window' })
  handleWindowFocus() {
    this.setPaused('blur', false);
  }

  @Listen('keydown', { target: 'window' })
  handleHotkey(e: KeyboardEvent) {
    const hotkey = this.hotkey ?? 'F6';
    if (!hotkey || !matchesHotkey(e, hotkey) || !this.regionEl) return;
    const active = document.activeElement as HTMLElement | null;
    if (this.regionEl.contains(active)) {
      e.preventDefault();
      const back = this.returnFocusTo;
      this.returnFocusTo = undefined;
      if (back && back.isConnected) back.focus();
      else active?.blur();
      return;
    }
    if (!this._toasts.some((t) => t.state !== 'leaving')) return;
    e.preventDefault();
    this.returnFocusTo = active;
    this.regionEl.focus();
  }

  // --- Private handlers ---

  private handleToastDismiss = (uid: string) => this.dismissItem(uid);

  private handleToastAction = (e: CustomEvent<{ id: string }>, uid: string) => {
    e.stopPropagation();
    const item = this._toasts.find((t) => t.uid === uid);
    if (!item || item.state === 'leaving') return;
    item.onAction?.(item.id);
    this.emptyTortillaToastProviderAction.emit({ id: item.id });
    if (item.closeOnAction) this.dismissItem(uid);
  };

  /*
   * Hover is a mouse or pen over the region. A finger has no hover: it holds the timers only
   * while it is down. (A tap also sends a compatibility `mouseenter` and no `mouseleave`, so
   * mouse events would leave every toast paused after one tap.)
   */
  private handlePointerEnter = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (this.pauseOnInteraction ?? true) this.setPaused('hover', true);
  };

  private handlePointerLeave = (e: PointerEvent) => {
    if (e.pointerType === 'touch') this.setPaused('touch', false);
    else this.setPaused('hover', false);
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') return;
    if (this.pauseOnInteraction ?? true) this.setPaused('touch', true);
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (e.pointerType === 'touch') this.setPaused('touch', false);
  };

  private handleFocusIn = () => {
    if (this.pauseOnInteraction ?? true) this.setPaused('focus', true);
  };

  private handleFocusOut = (e: FocusEvent) => {
    if (this.regionEl?.contains(e.relatedTarget as Node)) return;
    this.setPaused('focus', false);
    // Focus left the region some other way than the hotkey: there is nothing to return to.
    this.returnFocusTo = undefined;
  };

  render() {
    return [
      <div
        data-empty-tortilla-component-name="toast-provider"
        data-placement={this.physicalPlacement}
        data-paused={this.paused ? '' : undefined}
        class={this.outerClass}
        ref={(el) => (this.regionEl = el)}
        role="region"
        // Programmatically focusable only — the hotkey's landing spot, never a Tab stop.
        tabIndex={-1}
        aria-label={this.regionLabel ?? 'Notifications'}
        // Not a live region: the announcer below reads each toast once, whole.
        onPointerEnter={this.handlePointerEnter}
        onPointerLeave={this.handlePointerLeave}
        onPointerDown={this.handlePointerDown}
        onPointerUp={this.handlePointerUp}
        onPointerCancel={this.handlePointerUp}
        onFocusin={this.handleFocusIn}
        onFocusout={this.handleFocusOut}
      >
        {this._toasts.map((toast) => (
          <empty-tortilla-toast
            key={toast.uid}
            ref={(el) => {
              if (el) this.toastEls.set(toast.uid, el);
              else this.toastEls.delete(toast.uid);
            }}
            toastId={toast.id}
            variant={toast.variant}
            heading={toast.heading}
            description={toast.description}
            duration={toast.duration}
            dismissible={toast.dismissible}
            actionLabel={toast.actionLabel}
            // Silent: the provider's announcer reads it, at `urgency(toast)`.
            live="off"
            paused={this.paused}
            closeLabel={toast.closeLabel ?? this.closeLabel ?? 'Dismiss'}
            outerClass={this.toastClass}
            iconClass={this.iconClass}
            titleClass={this.titleClass}
            descriptionClass={this.descriptionClass}
            closeButtonClass={this.closeButtonClass}
            progressBarClass={this.progressBarClass}
            actionButtonClass={this.actionButtonClass}
            toastState={toast.state}
            disableAnimations={this.disableAnimations}
            onEmptyTortillaToastDismiss={() => this.handleToastDismiss(toast.uid)}
            onEmptyTortillaToastAction={(e) => this.handleToastAction(e, toast.uid)}
          />
        ))}
      </div>,
      // Beside the region, not in it: a region a stylesheet hides while it has no toasts
      // (`:empty`, `display: none`) must not take the announcer out of the tree with it.
      <div data-part="status" style={SR_ONLY_STYLE} ref={this.announcer.attach} />,
    ];
  }
}
