import {
  Component,
  Element,
  Event,
  EventEmitter,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import {
  placeOnResize,
  positionFloating,
  resolvePlacement,
  type LogicalPlacement,
  type ReferenceElement,
} from '../../../utils/floating';
import {
  findFocusableTarget,
  focusWhenReady,
  getActiveElement,
  getFocusableElements,
  initialFocusTarget,
} from '../../../utils/focusable';
import { openEscapeLayer, type EscapeLayer } from '../../../utils/escape';
import { uniqueId } from '../../../utils/id';
import { observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';

/**
 * The boxes a trigger is drawn with: its own, and through an inline or contents box, its
 * children's. An inline box counts itself only where it holds text of its own (or nothing at
 * all): around element children it is the line they sit on, drawn nowhere, and in WebKit that
 * line reaches 2px below a short inline-block button, which put the panel 2px too far.
 */
function boxesOf(el: Element): DOMRect[] {
  const display = getComputedStyle(el).display;
  if (display !== 'inline' && display !== 'contents') return [el.getBoundingClientRect()];
  const boxes: DOMRect[] = [];
  const ownText = Array.from(el.childNodes).some(
    (node) => node.nodeType === 3 && !!node.textContent?.trim(),
  );
  if (display === 'inline' && (ownText || !el.children.length))
    boxes.push(el.getBoundingClientRect());
  for (const child of Array.from(el.children)) boxes.push(...boxesOf(child));
  return boxes;
}

/**
 * The slotted trigger as the panel's reference: the box people see. A custom element is
 * `display: inline` until a stylesheet says otherwise, and an inline box is only as tall as its
 * line, not as the inline-block button inside it (an `empty-tortilla-button` host is 22px tall
 * around its 38px button): the panel sat `offset` px from that smaller box and overlapped the
 * button. A `display: contents` trigger has no box at all. For both, the boxes of the trigger
 * and of what it holds are joined.
 */
function visibleReference(trigger: HTMLElement): ReferenceElement {
  if (typeof getComputedStyle !== 'function') return trigger;
  const display = getComputedStyle(trigger).display;
  if (display !== 'inline' && display !== 'contents') return trigger;
  return {
    contextElement: trigger,
    getBoundingClientRect() {
      const boxes = boxesOf(trigger).filter((r) => r.width > 0 || r.height > 0);
      if (!boxes.length) return trigger.getBoundingClientRect();
      const left = Math.min(...boxes.map((r) => r.left));
      const top = Math.min(...boxes.map((r) => r.top));
      const right = Math.max(...boxes.map((r) => r.right));
      const bottom = Math.max(...boxes.map((r) => r.bottom));
      return {
        x: left,
        y: top,
        left,
        top,
        right,
        bottom,
        width: right - left,
        height: bottom - top,
      };
    },
  };
}

/**
 * Where the panel sits against its trigger: a side (`top`, `bottom`, `left`, `right`, or the
 * logical `start`/`end`, which follow the writing direction) and an optional alignment.
 */
export type PopoverPlacement = LogicalPlacement;

/** What interaction opens a popover. */
export type PopoverOpenOn = 'click' | 'dblclick' | 'hover' | 'manual';

/** `:hover`, `false` where it cannot be asked (mock-doc). */
function isHovered(el: Element | null | undefined): boolean {
  if (!el) return false;
  try {
    return el.matches(':hover');
  } catch {
    return false;
  }
}

/**
 * `empty-tortilla-popover` — headless popover panel.
 *
 * ## Trigger modes (`openOn` prop)
 * - `"click"` (default) — click toggles open/closed
 * - `"dblclick"` — double-click opens; click outside / Escape closes
 * - `"hover"` — mouseenter opens after `openDelay`; moving pointer from trigger into panel keeps
 *   it open; mouseleave closes after `closeDelay`. Focus also opens; blur closes, unless the
 *   pointer is still on the trigger or the panel (a click on the panel's text keeps it open).
 * - `"manual"` — the popover wires nothing to the trigger and writes no ARIA onto it: the
 *   composing component drives `open` itself and owns the trigger's semantics. What remains is
 *   positioning, outside-click and Escape dismissal, and focus return. This is the mode a
 *   typeable picker input or a right-click context menu wants — a click on an input places
 *   the caret and must not toggle a panel.
 *
 * ## Composing with a two-way `open`
 * This component mutates its own `open` when it closes or opens itself (Escape, an outside
 * click, its trigger in `click` mode) and reports it through `emptyTortillaPopoverOpen`/`Close`, which
 * a composer folds into its own state so its next render passes the matching value. One gap
 * remains: if the composer re-opens *before* that render flushes, its vnode still reads
 * `open=true`, the binding sees no change and never re-sets the prop. A composer that can open
 * on the heels of a self-close (a menubar's `ArrowDown` right after a closing click) should
 * also call `show()`/`hide()`, which are idempotent — see `empty-tortilla-dropdown-menu`.
 *
 * ## Focus (`focusOnOpen`)
 * - **On** (the default), in `click` and `dblclick` mode: the panel is a non-modal dialog (the
 *   APG's: `role="dialog"`, never `aria-modal`, nothing traps focus). Opening it — from the
 *   trigger, `show()` or `open`, but never at load — moves focus to its first `[autofocus]`
 *   element, else its first Tab stop, else the panel itself (`tabindex="-1"`). The dialog is
 *   named by `label` (or a host `aria-label`), else by the trigger (`aria-labelledby`), so a
 *   reader says what opened it as focus lands: "Open popover, dialog". Closing it (Escape,
 *   the trigger, an outside click, `hide()`) while focus is inside returns focus to the
 *   trigger; Tab out of the panel leaves it open, as a non-modal dialog does. That return comes
 *   two frames (32 ms) after the close, the closed panel still shown and holding focus until
 *   then, so the trigger has said collapsed for that long when focus lands on it: a reader
 *   that finds it written in the same instant reads "expanded" (`returnFocus`). A composer
 *   that draws the panel's content only while open keeps it until then, or the focused
 *   element would go two frames before focus does. Focus the user
 *   puts elsewhere before the panel shows stays where they put it. Every reader
 *   announces a focus move, so this is the form that is read the same way everywhere; a panel
 *   that opened and kept focus on the trigger was announced only as "expanded", and with
 *   nothing focusable inside, the next Tab left the page past it.
 * - **Off**: the disclosure model. Focus stays on the trigger, whose `aria-expanded` says the
 *   panel opened; the panel follows the trigger in the Tab and the reading order, so Tab (or a
 *   reader's next line) goes into it. The panel is a dialog only with a `label`. This is for a
 *   panel the user reads in passing, and for a composer that moves focus itself (a select's
 *   list, a menu, a tour).
 * `hover` mode never moves focus on hover or on the trigger's focus (Enter on the trigger
 * does, as before), and `manual` leaves focus to the composer.
 *
 * ## Escape
 * One Escape closes the top layer only (utils/escape): a popover nested in this one's panel
 * first, and a popover left open behind a modal dialog never takes the dialog's Escape.
 *
 * ## Slots
 * - `trigger` — the element that opens/closes the popover. It may be a wrapper (a custom
 *   element, a labelled input group): `aria-expanded`/`aria-controls` and focus return go to
 *   its real focusable descendant, found the same way `empty-tortilla-tooltip` does. A trigger
 *   a framework swaps for a new element is picked up again.
 * - (default) — the popover panel content
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `triggerClass`, `panelClass`, `arrowClass` props
 * - **CSS**: target `[data-empty-tortilla-component-name="popover"]`, `[data-part="trigger"]`, `[data-part="panel"]`, `[data-part="arrow"]`
 * - **State CSS**: `[data-part="panel"][data-state="open"]`, `[data-state="closed"]`
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="popover"]` or the `empty-tortilla-popover` tag.
 * @part trigger - `<div>` wrapper around the trigger slot
 * @part panel - The floating panel `<div>`
 * @part arrow - Arrow `<div>` inside the panel
 */
@Component({
  tag: 'empty-tortilla-popover',
  shadow: false,
})
export class EmptyTortillaPopover {
  @Element() host!: HTMLElement;

  private _id?: string;
  private _triggerEl: HTMLElement | null = null;
  private _triggerWrapper: HTMLElement | null = null;
  private _panelEl: HTMLElement | null = null;
  private _arrowEl: HTMLElement | null = null;
  /** The trigger listeners for the current `openOn`; re-wired after a DOM move. */
  private _wiring = whileConnected(() => this._wireOpenOnListeners());
  private _openTimer: ReturnType<typeof setTimeout> | null = null;
  private _closeTimer: ReturnType<typeof setTimeout> | null = null;
  private _rewireAfterRender = false;
  private _positionAfterRender = false;
  private _blurTimer: ReturnType<typeof setTimeout> | null = null;
  /** The window listeners and the size watch an open panel needs; attached only while open (PERF). */
  private _globalOff: (() => void) | null = null;
  /** This popover on the shared Escape stack while open. */
  private _layer: EscapeLayer | null = null;
  /** A host `aria-label` given instead of `label`, moved onto the panel. */
  private _hostLabel?: string;
  /** Re-reads the slotted trigger when a framework swaps it; re-attached after a DOM move. */
  private _triggerWatch = whileConnected(() =>
    observeChildren(
      this.host,
      (records) => {
        if (records.every((r) => this._panelEl?.contains(r.target))) return;
        this._syncTrigger();
      },
      { subtree: true },
    ),
  );

  // --- Props ---

  /** Whether the panel is open. Set it to open or close the panel; it follows the user too. */
  @Prop({ mutable: true, reflect: true }) open: boolean = false;

  /**
   * Seeds this popover's element ids — the panel becomes `<popoverId>-panel` — for a composing
   * component that must reference the panel from ARIA it owns itself (a `manual` trigger's
   * `aria-controls`). Generated when unset.
   */
  @Prop() popoverId?: string;

  /** Whether the panel starts open, when `open` is not set. */
  @Prop() defaultOpen?: boolean;

  /** What interaction opens the popover. */
  @Prop() openOn: PopoverOpenOn = 'click';

  /** Delay in ms before opening (hover mode only). */
  @Prop() openDelay: number = 300;

  /** Delay in ms before closing (hover mode only; bridges trigger→panel gap). */
  @Prop() closeDelay: number = 200;

  /**
   * Preferred placement of the panel relative to the trigger. `start` and `end` are the sides
   * at the start and end of the line, so they swap in a right-to-left page. Without the room,
   * `top`/`bottom` flip to the other one; a side placement stays beside the trigger (moved up
   * or down to fit) while either side has the width, and goes above or below only when
   * neither has.
   */
  @Prop() placement: PopoverPlacement = 'bottom';

  /**
   * Position against something that is NOT the slotted trigger — a CSS selector, an element,
   * or a floating-ui virtual element (`{ getBoundingClientRect() }`). Leave unset (the
   * default) and the popover anchors to its own `[slot="trigger"]` exactly as before.
   *
   * This exists for anchors the popover cannot contain: `empty-tortilla-tour` walks a page
   * highlighting arbitrary existing elements, `empty-tortilla-context-menu` anchors to the
   * pointer position with a virtual element, and `empty-tortilla-combobox` anchors its list to
   * an input it renders beside the popover. A selector is resolved fresh on every
   * reposition, so an anchor that is re-rendered between steps still resolves; an element or
   * virtual element is used as given. A click inside an element anchor never counts as an
   * outside click.
   */
  @Prop() anchor?: string | ReferenceElement;

  /**
   * CSS positioning strategy for the panel. `absolute` (the default) positions within the
   * nearest positioned ancestor and is right for a popover that lives beside its trigger.
   * `fixed` positions against the viewport, which is what an externally-`anchor`ed panel
   * usually wants — it survives the anchor living inside a scrolled or transformed
   * container that has nothing to do with the popover's own place in the DOM.
   */
  @Prop() strategy: 'absolute' | 'fixed' = 'absolute';

  /** Distance in px between panel and trigger. */
  @Prop() offset: number = 8;

  /**
   * Inline `z-index` for the panel. Unset by default (headless); a composer whose panel opens
   * inside a positioned container — a table header, say — sets it so the panel is not painted
   * under the container's later siblings. A stacking requirement, not a style opinion.
   */
  @Prop() zIndex?: number;

  /** Close when clicking outside the popover. */
  @Prop() closeOnOutsideClick: boolean = true;

  /** Close when pressing Escape. */
  @Prop() closeOnEscape: boolean = true;

  /** Whether to show the arrow element. */
  @Prop() showArrow: boolean = false;

  /** CSS class(es) on the outer container `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the trigger wrapper `<div>`. */
  @Prop() triggerClass?: string;

  /** CSS class(es) on the panel `<div>`. */
  @Prop() panelClass?: string;

  /** CSS class(es) on the arrow `<div>`. */
  @Prop() arrowClass?: string;

  /**
   * Accessible name for the panel; setting it makes the panel `role="dialog"`. A popover is
   * not modal (nothing traps focus), so it is deliberately never given `aria-modal`.
   */
  @Prop() label?: string;

  /**
   * Opening the panel moves focus into it (`click`/`dblclick` mode): its first `[autofocus]`
   * element, else its first Tab stop, else the panel, a non-modal dialog. `false`: focus stays
   * on the trigger and the panel follows it in the Tab order (the disclosure model). See
   * "Focus" in the class doc.
   */
  @Prop() focusOnOpen: boolean = true;

  /** When `true`, sets `data-no-animation` on the panel so transitions can be skipped. */
  @Prop({ reflect: true }) disableAnimations?: boolean;

  // --- Events ---

  /** Fires when the panel opens, however it was opened (never for the state it loads in). */
  @Event() emptyTortillaPopoverOpen!: EventEmitter<void>;

  /** Fires when the panel closes, however it was closed. */
  @Event() emptyTortillaPopoverClose!: EventEmitter<void>;

  // --- Internal state ---

  @State() private _open: boolean = false;

  // --- Watchers ---

  @Watch('open')
  onOpenPropChange(val: boolean) {
    if (val !== this._open) {
      if (val) this.openPanel();
      else this.closePanel();
    }
  }

  @Watch('placement')
  @Watch('offset')
  @Watch('anchor')
  @Watch('strategy')
  onPositioningPropChange() {
    if (this._open) this.position();
  }

  @Watch('openOn')
  onOpenOnChange() {
    // The trigger wrapper only exists outside `manual` mode, so re-query it once the render
    // for the new mode has landed, then wire.
    this._wiring.stop();
    this._rewireAfterRender = true;
  }

  // --- Lifecycle ---

  componentWillLoad() {
    this._id = this.popoverId ?? this._id ?? uniqueId('empty-tortilla-popover');
    // A host `aria-label` names the panel, not a role-less host.
    const hostLabel = this.host.getAttribute('aria-label');
    if (hostLabel) {
      this._hostLabel = hostLabel;
      this.host.removeAttribute('aria-label');
    }
    if (this.defaultOpen !== undefined) {
      this._open = this.defaultOpen;
      this.open = this.defaultOpen;
    } else {
      this._open = this.open;
    }
  }

  componentDidLoad() {
    this._panelEl = this.host.querySelector<HTMLElement>('[data-part="panel"]');
    this._arrowEl = this.host.querySelector<HTMLElement>('[data-part="arrow"]');
    this._triggerWrapper = this.host.querySelector<HTMLElement>('[data-part="trigger"]');
    this._triggerEl = this.host.querySelector<HTMLElement>('[slot="trigger"]');

    this._wiring.start();
    this._triggerWatch.start();
    this._syncOpenResources();

    if (this._open) {
      // Now, not in the next frame: the panel is rendered and shown, and the placement (a
      // microtask chain) lands before this frame paints. Left to a frame callback, a popover
      // that loads open inside an animation frame (a framework's render, a menubar's menu)
      // painted one frame in flow, unplaced. The frame callback re-measures once the page
      // around it has settled.
      void this.position();
      requestAnimationFrame(() => this.position());
    }
  }

  componentDidRender() {
    if (this._positionAfterRender && this._open) {
      this._positionAfterRender = false;
      void this.position();
    }
    if (this._rewireAfterRender) {
      this._rewireAfterRender = false;
      this._triggerWrapper = this.host.querySelector<HTMLElement>('[data-part="trigger"]');
      this._wiring.start();
    }
    this._syncTrigger();
  }

  /**
   * The slotted trigger, read fresh — a framework may have swapped it for a new element — and
   * its ARIA. In manual mode the composing component owns the trigger, ARIA included: writing
   * `aria-expanded` onto whatever it slotted (an input wrapper, a right-click area) would be
   * wrong more often than right.
   *
   * It runs after every render, and by hand as the panel closes, two frames before focus
   * returns to the trigger (see `returnFocus`).
   */
  private _syncTrigger(open = this._open) {
    const el = this.host.querySelector<HTMLElement>('[slot="trigger"]');
    this._triggerEl = el;
    if (!el || (this.openOn || 'click') === 'manual') return;
    // On the element a screen reader reports for, not on a wrapper around it.
    const target = findFocusableTarget(el);
    const set = (name: string, value: string) => {
      if (target.getAttribute(name) !== value) target.setAttribute(name, value);
    };
    set('aria-expanded', open ? 'true' : 'false');
    set('aria-controls', `${this._id}-panel`);
  }

  connectedCallback() {
    // A move (keyed re-order, portal) disconnects and reconnects; componentDidLoad never runs
    // again, so the trigger listeners come back here.
    this._wiring.resume();
    if (this._triggerWatch.resume()) this._syncTrigger();
    this._syncOpenResources();
  }

  disconnectedCallback() {
    this._wiring.stop();
    this._triggerWatch.stop();
    // reconnect: a pending hover open or close is dropped; the next hover starts its own.
    this._clearTimers();
    this._stopFocus?.();
    this._stopFocus = undefined;
    this._cancelFocusReturn();

    this._syncOpenResources();
  }

  /**
   * What only an open panel needs: the window listeners (scroll and resize keep it placed, a
   * press and a click outside close it, Escape), the watch on its own size and its anchor's
   * (a change in either places it again) and its place on the Escape stack. Attached on open
   * and on a reconnect while open, removed on close and on disconnect, so a page of closed
   * popovers (a tooltip per table row) runs nothing on every scroll, click and key.
   */
  private _syncOpenResources() {
    const want = this._open && this.host.isConnected && typeof window !== 'undefined';
    if (want && !this._globalOff) {
      const off: (() => void)[] = [];
      const on = (evt: string, fn: EventListener, opts: AddEventListenerOptions) => {
        window.addEventListener(evt, fn, opts);
        off.push(() => window.removeEventListener(evt, fn, opts));
      };
      on('scroll', this.handleWindowScroll, { capture: true, passive: true });
      on('resize', this.handleWindowResize, { passive: true });
      on('pointerdown', this.handleWindowPointerDown as EventListener, { capture: true });
      on('click', this.handleWindowClick as EventListener, {});
      on('keydown', this.handleWindowKeyDown as EventListener, {});
      if (this._panelEl) off.push(placeOnResize(this._panelEl, this.handleWindowResize));
      this._globalOff = () => off.forEach((fn) => fn());
      this._layer = openEscapeLayer({
        element: () => this.host,
        takesEscape: () => this.closeOnEscape !== false,
      });
    } else if (!want && this._globalOff) {
      this._globalOff();
      this._globalOff = null;
      this._layer?.close();
      this._layer = null;
      this._pressStartedInside = false;
    }
  }

  // --- Public API ---

  /** Programmatically open the popover. */
  @Method()
  async show() {
    this._clearTimers();
    this.openPanel();
  }

  /** Programmatically close the popover. */
  @Method()
  async hide() {
    this._clearTimers();
    this.closePanel();
  }

  /**
   * Re-run positioning while open — for a composer whose anchor moved for a reason the popover
   * cannot see (a scroll, a resize, and a change in the size of the panel or of the anchor
   * already place it again). A no-op while closed.
   */
  @Method()
  async reposition() {
    if (this._open) await this.position();
  }

  // --- Private: open/close ---

  private openPanel() {
    if (this._open) return;
    // Opened again before the focus return of the last close ran: nothing to hand back.
    this._cancelFocusReturn();
    this._open = true;
    this.open = true;
    this._syncOpenResources();
    this.emptyTortillaPopoverOpen.emit();
    // Measured after the render that removes `hidden` — a frame callback can run before it,
    // and a `display: none` panel measures as nothing, which lands it at the anchor's origin.
    this._positionAfterRender = true;
    requestAnimationFrame(() => this.position());
    // Into the panel once the render that shows it has landed (see "Focus").
    if (this.movesFocus()) {
      const from = typeof document === 'undefined' ? null : getActiveElement();
      this._stopFocus = focusWhenReady(() => {
        if (!this._open || !this._panelEl) return false;
        // The user put focus somewhere else meanwhile: it stays there.
        const active = getActiveElement();
        if (active && active !== from && active !== document.body && !this.host.contains(active))
          return false;
        if (this._panelEl.hidden) return null;
        return initialFocusTarget(this._panelEl);
      });
    }
  }

  /** Stops a focus move into the panel still waiting for its render. */
  private _stopFocus?: () => void;

  /** `focusOnOpen` in `click`/`dblclick` mode: the panel is a dialog that takes focus. */
  private movesFocus(): boolean {
    const openOn = this.openOn || 'click';
    return this.focusOnOpen !== false && (openOn === 'click' || openOn === 'dblclick');
  }

  /** `restoreFocus: false` when the caller has already decided where focus goes. */
  private closePanel(restoreFocus = true) {
    if (!this._open) return;
    const restore = restoreFocus && this.shouldRestoreFocus();
    this._stopFocus?.();
    this._stopFocus = undefined;
    this._openedByTrigger = false;
    this._open = false;
    this.open = false;
    // Now, not on the render to come: focus is about to go back to the trigger.
    this._syncTrigger();
    this._syncOpenResources();
    this.emptyTortillaPopoverClose.emit();
    if (restore) this.returnFocus();
  }

  /** The focus return waiting for its moment (see `returnFocus`). */
  private _focusBack: ReturnType<typeof setTimeout> | null = null;
  /** Set while `returnFocus` focuses the trigger: in hover mode that focus must not reopen the panel. */
  private _returning = false;
  /** Closed, with the focus return pending: the panel stays shown, with focus in it, until then. */
  @State() private _closing = false;

  /**
   * Focus goes back to the trigger a moment (32 ms, two frames) after the trigger was written
   * collapsed, and the closed panel stays shown, with focus still inside it, until then. A
   * screen reader reads a control's state as it finds it when focus lands, and NVDA finds it in
   * two places: the control itself, and its own copy of the page, which it refreshes a little
   * after each change. With the state written in the task that moved focus it read the old one
   * from both ("Options, menu button, expanded" for a menu just closed, nothing correcting it);
   * with focus returned one task later, the control was right and the copy still wrong six
   * times in eight on a plain popover ("button, expanded, Open popover", then "Open popover,
   * button, collapsed"); hiding the panel first and returning focus later left focus nowhere in
   * between, and the page itself was announced. Written two frames ahead, with focus where it
   * was, it is read "collapsed" every time (NVDA 2026.3 with Chrome, 2026-12-06). Focus the
   * user or a composer has put somewhere else in the meantime stays there.
   */
  private returnFocus() {
    this._syncTrigger(false);
    this._cancelFocusReturn();
    this._closing = true;
    this._focusBack = setTimeout(() => {
      this._focusBack = null;
      const active = typeof document !== 'undefined' ? getActiveElement() : null;
      // Still this popover's to move: lost to <body>, or left in the closed panel.
      if (!active || active === document.body || this.host.contains(active)) {
        this._returning = true;
        try {
          this.focusTrigger();
        } finally {
          this._returning = false;
        }
      }
      this._closing = false;
    }, 32);
  }

  private _cancelFocusReturn() {
    if (this._focusBack !== null) clearTimeout(this._focusBack);
    this._focusBack = null;
    this._closing = false;
  }

  /**
   * Focus goes back to the real focusable trigger, which may sit inside the slotted wrapper —
   * read fresh, in case a framework re-rendered it while the panel was open.
   */
  private focusTrigger() {
    const el = this.host.querySelector<HTMLElement>('[slot="trigger"]') ?? this._triggerEl;
    if (el) findFocusableTarget(el).focus();
  }

  private shouldRestoreFocus(): boolean {
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    if (!active || active === document.body) return false;
    return this.host.contains(active);
  }

  private togglePanel() {
    if (this._open) this.closePanel();
    else this.openPanel();
  }

  // --- Private: hover timers ---

  private _clearTimers() {
    if (this._openTimer !== null) {
      clearTimeout(this._openTimer);
      this._openTimer = null;
    }
    if (this._closeTimer !== null) {
      clearTimeout(this._closeTimer);
      this._closeTimer = null;
    }
    if (this._blurTimer !== null) {
      clearTimeout(this._blurTimer);
      this._blurTimer = null;
    }
  }

  private _scheduleOpen(delay = this.openDelay) {
    this._clearTimers();
    this._openTimer = setTimeout(() => this.openPanel(), delay);
  }

  private _scheduleClose(delay = this.closeDelay) {
    this._clearTimers();
    this._closeTimer = setTimeout(() => this.closePanel(), delay);
  }

  // --- Private: trigger wiring ---

  /** Wires the trigger for the current `openOn`; returns the teardown. */
  private _wireOpenOnListeners(): (() => void) | void {
    const wrapper = this._triggerWrapper;
    if (!wrapper) return;

    const cleanups: (() => void)[] = [];
    const on = (
      el: EventTarget,
      evt: string,
      fn: EventListenerOrEventListenerObject,
      opts?: AddEventListenerOptions,
    ) => {
      el.addEventListener(evt, fn, opts);
      cleanups.push(() => el.removeEventListener(evt, fn, opts));
    };

    // `openOn` is a non-mutable @Prop() — normalize at point-of-use rather
    // than mutating it (mutating a non-mutable prop throws). A framework
    // setting an explicit `undefined` property value before upgrade (e.g. an
    // unset lit `.openOn=` binding) clobbers the class-field default, so
    // `this.openOn` can't be trusted to ever equal `'click'` on its own.
    const openOn = this.openOn || 'click';
    if (openOn === 'click') {
      on(wrapper, 'click', this._handleTriggerClick);
    } else if (openOn === 'dblclick') {
      on(wrapper, 'dblclick', this._handleTriggerClick);
      on(wrapper, 'keydown', this._handleTriggerEnterOpen);
    } else if (openOn === 'hover') {
      on(wrapper, 'mouseenter', this._handleTriggerMouseEnter);
      on(wrapper, 'mouseleave', this._handleTriggerMouseLeave);
      on(wrapper, 'keydown', this._handleTriggerEnterFocusPanel);
      on(wrapper, 'focus', this._handleTriggerFocus, { capture: true });
      on(wrapper, 'blur', this._handleTriggerBlur, { capture: true });
      if (this._panelEl) {
        on(this._panelEl, 'mouseenter', this._handlePanelMouseEnter);
        on(this._panelEl, 'mouseleave', this._handlePanelMouseLeave);
        on(this._panelEl, 'focusin', this._handlePanelFocusIn);
        on(this._panelEl, 'focusout', this._handlePanelFocusOut);
      }
    }
    // 'manual': nothing — the composing component drives `open`.

    return () => cleanups.forEach((fn) => fn());
  }

  // --- Private: positioning ---

  /**
   * The thing to position against: an explicit `anchor` when given, otherwise the slotted
   * trigger's visible box (`visibleReference`). A string anchor is re-resolved on every call rather than cached, so a consumer
   * that swaps the anchored element between repositions (a tour stepping from one target to
   * the next) does not need to tell the popover about it.
   */
  private resolveAnchor(): ReferenceElement | null {
    if (this.anchor) {
      if (typeof this.anchor !== 'string') return this.anchor;
      return typeof document === 'undefined'
        ? null
        : document.querySelector<HTMLElement>(this.anchor);
    }
    const trigger =
      this._triggerEl ?? this.host.querySelector<HTMLElement>('[data-part="trigger"]');
    return trigger ? visibleReference(trigger) : null;
  }

  private async position() {
    const reference = this.resolveAnchor();
    if (!reference || !this._panelEl) return;
    await positionFloating(reference, this._panelEl, {
      placement: resolvePlacement(this.placement, this.host),
      offset: this.offset,
      // `?? 'absolute'`: a non-mutable @Prop()'s class-field default is clobbered to undefined
      // on newSpecPage()'s first pass, and an undefined strategy would silently drop
      // the panel's own `position` declaration.
      strategy: this.strategy ?? 'absolute',
      arrowEl: this.showArrow ? this._arrowEl : null,
    });
  }

  // --- Global listeners (attached while open, see `_syncOpenResources`) ---

  /**
   * Keeps an open panel against its anchor while the page scrolls, the viewport resizes, or
   * the panel or the anchor changes size.
   * Capture-phase so scrolls inside any ancestor container are seen too, not only the
   * document's. Matters most for `strategy="fixed"`, whose coordinates are viewport-relative
   * and would otherwise drift away from the trigger on the first scroll.
   */
  private handleWindowScroll = () => {
    if (this._open) void this.position();
  };

  private handleWindowResize = () => {
    if (this._open) void this.position();
  };

  /**
   * Whether the press behind the next `click` began inside the popover. A drag that starts in
   * the panel and ends outside it (selecting text) gets its `click` on the common ancestor,
   * which lies outside; it is not an outside click.
   */
  private _pressStartedInside = false;

  /**
   * Whether an event happened inside the popover: its own subtree (by the dispatch path, so a
   * control that removed itself on click still counts), or the element it is anchored to — a
   * click on a combobox's input, which its list is anchored to but does not contain, must not
   * dismiss the list. (A selector or virtual anchor has no box to click.)
   */
  private _isInside(e: Event): boolean {
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    const target = e.target as Node | null;
    if (path.includes(this.host) || (target && this.host.contains(target))) return true;
    const anchor = this.anchor;
    return (
      !!anchor &&
      typeof anchor !== 'string' &&
      anchor instanceof Node &&
      (path.includes(anchor) || (!!target && anchor.contains(target)))
    );
  }

  private handleWindowPointerDown = (e: PointerEvent) => {
    this._pressStartedInside = this._open && this._isInside(e);
  };

  private handleWindowClick = (e: MouseEvent) => {
    const startedInside = this._pressStartedInside;
    this._pressStartedInside = false;
    // `!== false`, not truthiness: a non-mutable @Prop's `true` default can read as undefined
    // on newSpecPage()'s first pass, and only an explicit `false` opts out.
    if (!this._open || this.closeOnOutsideClick === false) return;
    if (startedInside || this._isInside(e)) return;
    this.closePanel();
  };

  /**
   * Escape closes the top open layer only (utils/escape): a popover nested in this panel, or a
   * dialog opened from it, before this one; never this one while a modal dialog it does not
   * contain is open above it. Anything that already handled the key (`defaultPrevented`: a
   * date-picker's grid, a combobox's list) keeps it.
   */
  private handleWindowKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !this._open || this.closeOnEscape === false) return;
    if (e.defaultPrevented || !this._layer?.isTop(e)) return;
    e.preventDefault();
    // Focus goes back to the trigger only when it was the popover's: inside it, or lost to
    // `<body>` after a click on this popover's own trigger (WebKit does not focus a clicked
    // button). A popover opened any other way — hover, a composer's `open` (a tooltip) — leaves
    // focus where it is, `<body>` included (WCAG 1.4.13: dismiss without moving focus).
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    const lost = !active || active === document.body;
    const restore = this.shouldRestoreFocus() || (lost && this._openedByTrigger);
    this.closePanel(false);
    // Two frames later, once the trigger has said collapsed for that long (`returnFocus`); in
    // hover mode that focus does not reopen the panel it has just closed.
    if (restore) this.returnFocus();
  };

  // --- Event handlers ---

  private _handleTriggerClick = () => this.toggleFromTrigger();

  private _handleTriggerEnterOpen = (e: Event) => {
    if ((e as KeyboardEvent).key === 'Enter') this.toggleFromTrigger();
  };

  /** Opened by this popover's own trigger: its Escape may return a lost focus there. */
  private _openedByTrigger = false;

  private toggleFromTrigger() {
    const opening = !this._open;
    this.togglePanel();
    if (opening && this._open) this._openedByTrigger = true;
  }

  private _handleTriggerEnterFocusPanel = (e: Event) => {
    if ((e as KeyboardEvent).key !== 'Enter') return;
    if (!this._open) this.openPanel();
    requestAnimationFrame(() => {
      if (this._panelEl) getFocusableElements(this._panelEl)[0]?.focus();
    });
  };

  private _handleTriggerMouseEnter = () => this._scheduleOpen();
  private _handleTriggerMouseLeave = () => this._scheduleClose();
  private _handleTriggerFocus = () => {
    // Not the focus this popover hands back as it closes.
    if (!this._returning) this.openPanel();
  };
  private _handleTriggerBlur = () => {
    // Not when focus moved into the panel, nor while the pointer is on the trigger or the panel:
    // a click on the panel's text blurs the trigger, and the card must stay under the pointer
    // (WCAG 1.4.13). Leaving the panel closes it as usual.
    if (this._blurTimer !== null) clearTimeout(this._blurTimer);
    this._blurTimer = setTimeout(() => {
      this._blurTimer = null;
      const active = typeof document !== 'undefined' ? document.activeElement : null;
      if (this._panelEl?.contains(active)) return;
      if (isHovered(this._panelEl) || isHovered(this._triggerWrapper)) return;
      this.closePanel();
    }, 0);
  };

  private _handlePanelMouseEnter = () => this._clearTimers();
  private _handlePanelMouseLeave = () => this._scheduleClose();
  private _handlePanelFocusIn = () => this._clearTimers();
  private _handlePanelFocusOut = (e: Event) => {
    const related = (e as FocusEvent).relatedTarget as Node | null;
    if (!this._panelEl?.contains(related) && !this._triggerWrapper?.contains(related)) {
      this.closePanel();
    }
  };

  render() {
    const state = this._open ? 'open' : 'closed';
    const triggerId = `${this._id}-trigger`;
    const panelId = `${this._id}-panel`;
    // Manual mode: the composing component owns the trigger, so there is no wrapper part
    // around it — nothing to listen on, and no second `[data-part="trigger"]` colliding with
    // the trigger the composer renders itself. The slotted element still anchors the panel.
    const manual = (this.openOn || 'click') === 'manual';
    // A dialog that takes focus is named, by `label` or else by its trigger (see "Focus").
    const focusing = this.movesFocus();
    const label = this.label || this._hostLabel || undefined;

    return (
      <div data-empty-tortilla-component-name="popover" data-state={state} class={this.outerClass}>
        {manual ? (
          <slot name="trigger" />
        ) : (
          <div data-part="trigger" data-state={state} class={this.triggerClass} id={triggerId}>
            <slot name="trigger" />
          </div>
        )}

        <div
          id={panelId}
          data-part="panel"
          data-state={state}
          data-no-animation={this.disableAnimations ? '' : undefined}
          class={this.panelClass}
          role={label || focusing ? 'dialog' : undefined}
          aria-label={label}
          aria-labelledby={!label && focusing ? triggerId : undefined}
          tabindex={focusing ? -1 : undefined}
          // Shown a moment longer when focus is about to go back to the trigger (`returnFocus`).
          hidden={!this._open && !this._closing}
          style={this.zIndex !== undefined ? { zIndex: String(this.zIndex) } : undefined}
        >
          <slot />
          {this.showArrow && <div data-part="arrow" class={this.arrowClass} />}
        </div>
      </div>
    );
  }
}
