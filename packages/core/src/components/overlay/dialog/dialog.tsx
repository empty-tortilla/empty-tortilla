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
import { hasSlotContent } from '../../../utils/slots';
import { CloseIcon } from '../../../utils/icons';
import { createFocusReturn, focusWhenReady, initialFocusTarget } from '../../../utils/focusable';
import { afterEscapeDispatch, openEscapeLayer, type EscapeLayer } from '../../../utils/escape';
import { physicalSide } from '../../../utils/floating';
import { isOwnEvent } from '../../../utils/shield-events';
import { uniqueId } from '../../../utils/id';
import { createOutsideInert } from '../../../utils/outside-inert';

/**
 * The viewport edge a drawer is anchored to. `start` and `end` are the edges at the start and
 * end of the line: left and right in a left-to-right page, the other way round in a
 * right-to-left one.
 */
export type DialogSide = 'top' | 'right' | 'bottom' | 'left' | 'start' | 'end';

/**
 * `empty-tortilla-dialog` — headless dialog / modal with focus trap and scroll lock.
 *
 * This is the one modal shell in the library. `empty-tortilla-sheet` (a side drawer) and
 * `empty-tortilla-alert-dialog` (a non-dismissable confirmation) are thin presets over it, and
 * `empty-tortilla-command-palette` renders its search inside it — none of them carry a focus
 * trap of their own.
 *
 * ## Slots
 * - `trigger` — element that opens the dialog (optional; on close focus returns to the element
 *   that had it when the dialog opened, or here when that element is gone)
 * - `header-start` — content placed in the header before the title (a composing component's
 *   handle, an icon); the header is rendered when this is filled
 * - `title` — dialog title; falls back to the `heading` prop
 * - `description` — dialog description; falls back to the `description` prop
 * - (default) — dialog body content
 * - `footer` — dialog footer (actions). Each element with `slot="footer"` becomes a child of
 *   the footer part, so give every action the attribute to lay them out with `footerClass`; a
 *   single slotted wrapper is laid out by its own classes.
 * - `close-icon` — replaces the default ✕ close icon
 *
 * The panel lays out the header, the description, the body content and the footer directly
 * (the composed focus trap around them draws no box), so a `panelClass` like `flex flex-col`
 * (header, a `flex-1` scrolling body, the footer pinned to the bottom) just works. The default
 * slot content sits in a wrapper that draws no box and carries no part. Set `bodyClass` to lay
 * that content out on its own (`bodyClass="flex min-h-0 flex-1 flex-col"`): the wrapper then
 * becomes the `body` part, a box with no inline style. A stylesheet-only consumer sets any class
 * (`bodyClass="body"`) and styles `[data-part="body"]` as usual. Unset, no `[data-part="body"]`
 * rule matches it, so a composer's own `body` part (floating-panel) is not shadowed.
 *
 * ## Header and accessible name
 * The header (title + close button) is rendered whenever there is something to put in it. A
 * dialog with no `heading`, no `title` slot content and `hideCloseButton` set renders no
 * header at all and is named by `label` instead — the shape a command palette or a media
 * lightbox wants, where the panel's own content is the point and a heading would only repeat
 * it. Always give a dialog one or the other: an unnamed dialog is announced as nothing.
 *
 * ## Exit animation
 * On close the overlay and panel move to `data-state="closing"` for one frame; if the panel
 * then has a running CSS animation (`getAnimations()`), `hidden` waits for `animationend`
 * (capped at 500 ms), otherwise it applies at once. Style an exit with
 * `[data-part="panel"][data-state="closing"] { animation: ... }` and nothing else is needed.
 * `disableAnimations` skips the wait entirely.
 *
 * ## Styling
 * - **Tailwind**: use `overlayClass`, `panelClass`, `headerClass`, `titleClass`, `descriptionClass`, `closeButtonClass`, `bodyClass`, `footerClass` props
 * - **CSS**: target `[data-part="overlay"]`, `[data-part="panel"]`, etc.
 * - **State CSS**: `[data-part="overlay"][data-state="open"]`, `[data-state="closing"]`, `[data-state="closed"]`
 * - **Side CSS**: `[data-part="panel"][data-side="right"]` etc., when `side` is set (a logical
 *   `start`/`end` is written as the physical edge it resolves to)
 *
 * ## Composition
 * Focus management is `empty-tortilla-focus-trap`, composed inside the panel with `contents`
 * (it draws no box and traps the panel itself, so the panel's children stay the parts): Tab and
 * Shift+Tab cycle within the dialog, Escape closes it (unless `closeOnEscape` is off, or
 * something open inside the panel took the key first), body scroll is locked while open.
 * Stacked dialogs (a confirm over an edit dialog) each have their own trap; only the top-most
 * handles Tab and Escape, and the page stays locked until the last one closes. The dialog
 * itself returns focus on close to the element that had it when it opened — opened from the
 * trigger, `show()`, the `open` prop or a shortcut alike — falling back to the trigger's real
 * focusable when that element is gone. `sheet`, `command-palette` and `alert-dialog` compose
 * this dialog and inherit the trap and the focus return.
 *
 * `modal={false}` drops the trap, the scroll lock and `aria-modal` for the APG non-modal
 * dialog; focus still moves in on open and returns on close (only when it is still inside the
 * panel — a close while the reader works in the page leaves focus there), and Escape still
 * closes it.
 *
 * ## The page behind a modal dialog is inert
 * While a modal dialog is open, everything outside its panel is `inert`, as it is around a
 * native `<dialog>` opened with `showModal()`: it takes no focus and no click and is not in
 * the accessibility tree. The focus trap alone answers Tab, and a screen reader that moves by
 * touch sends none (TalkBack swiped from the dialog on to the page underneath). It starts once
 * focus is inside the panel and ends as the close begins, before focus returns to the opener.
 * A layer drawn over the dialog (a tour, a second dialog elsewhere in the page) stays usable,
 * and so does anything marked `data-no-inert`: the toast region marks itself, and a consumer
 * marks what must outlive a dialog, such as an overlay opened from inside the dialog but
 * rendered at the end of `<body>` (`utils/outside-inert`). `sheet`, `alert-dialog` and
 * `command-palette` inherit it; a non-modal dialog leaves the page alone.
 *
 * ## Initial focus
 * On open, focus goes to the element `initialFocus` selects, else the panel's first
 * `[autofocus]` element, else its first Tab stop (the header close button when shown), else
 * the panel. An alert dialog points `initialFocus` at its least destructive action.
 *
 * ## Escape and removal
 * One Escape closes the top layer only (utils/escape): a popover open inside the panel first,
 * then the dialog; a popover left open behind a modal dialog never takes the dialog's Escape.
 * A dialog removed from the page while open (a framework unmount, a route change) hands focus
 * back to its opener as a close does; a move to another place in the page does not.
 *
 * ## Reduced motion
 * Set `disableAnimations` to suppress transitions, or use CSS:
 * ```css
 * \@media (prefers-reduced-motion: reduce) {
 *   [data-part="overlay"], [data-part="panel"] { transition: none !important; animation: none !important; }
 * }
 * ```
 * When `disableAnimations` is set, `data-no-animation` is added to the overlay element.
 *
 * The outer element, a structural `<div>` with `display: contents` (no box of its own), carries no
 * `data-part`;
 * select it with `[data-empty-tortilla-component-name="dialog"]` or the `empty-tortilla-dialog` tag.
 * @part overlay - The backdrop `<div>`
 * @part panel - The dialog panel `<div>` (carries `data-side` when `side` is set)
 * @part header - Header `<div>` containing title and close button; omitted when it would be empty
 * @part title - `<h2>` title element
 * @part description - `<p>` description element
 * @part close-button - Close `<button>` in the header
 * @part body - `<div>` around the default slot content; the part (and a box) only while `bodyClass` is set
 * @part footer - Footer `<div>`
 */
@Component({
  tag: 'empty-tortilla-dialog',
  shadow: false,
})
export class EmptyTortillaDialog {
  @Element() host!: HTMLElement;

  private _id?: string;
  private _titleId?: string;
  private _descId?: string;
  private _triggerEl: HTMLElement | null = null;
  private _panelEl: HTMLElement | null = null;
  private _overlayEl: HTMLElement | null = null;
  /** Where focus was when the dialog opened, handed back on close. */
  private _focusReturn = createFocusReturn();
  /** Where the current press on the overlay began and ended — a backdrop click needs both on it. */
  private _pressTarget: EventTarget | null = null;
  private _releaseTarget: EventTarget | null = null;
  /** Bumped by every close and re-open: a pending exit-animation finish checks it is current. */
  private _closeGen = 0;
  private _closeCap: ReturnType<typeof setTimeout> | undefined;
  /** A non-modal dialog on the shared Escape stack while open (a modal one's trap is there). */
  private _layer: EscapeLayer | null = null;
  /** Stops a pending initial-focus attempt. */
  private _stopInitialFocus: (() => void) | null = null;
  /** The page behind the panel, inert while the dialog is open and modal. */
  private _outside = createOutsideInert(() => this._panelEl);
  /** A host `aria-label` given instead of `label`, moved onto the panel. */
  private _hostLabel?: string;

  // --- Props ---

  /** Whether the dialog is open. Set it to open or close the dialog; it follows the user too. */
  @Prop({ mutable: true, reflect: true }) open: boolean = false;

  /** Whether the dialog starts open, when `open` is not set. */
  @Prop() defaultOpen?: boolean;

  /** `'dialog'` (default) or `'alertdialog'` for confirmation dialogs. */
  @Prop({ mutable: true }) variant: 'dialog' | 'alertdialog' = 'dialog';

  /**
   * Which viewport edge the panel is anchored to, rendered as `data-side` on the panel. A
   * styling hook only — set it to turn the dialog into a drawer (`empty-tortilla-sheet` is
   * exactly that preset); leave it unset for a centred modal. `start` and `end` follow the
   * writing direction and are written as the physical edge they resolve to.
   */
  @Prop() side?: DialogSide;

  /**
   * `false` makes a non-modal dialog (the APG's non-modal pattern): no focus trap, no scroll
   * lock, no `aria-modal`, and the overlay lets the pointer through to the page, so the reader
   * can work behind the panel. Focus still moves into the panel on open and back on close
   * while it is still inside the panel, and Escape still closes it while focus is inside.
   * Rendered as `data-modal="false"` on the overlay and panel for styling (drop the backdrop
   * there).
   */
  @Prop() modal: boolean = true;

  /** Close when clicking the overlay backdrop. */
  @Prop({ mutable: true }) closeOnOverlayClick: boolean = true;

  /** Close when pressing Escape. */
  @Prop({ mutable: true }) closeOnEscape: boolean = true;

  /** Dialog heading text; also used as slot fallback for the `title` slot. */
  @Prop() heading?: string;

  /** Dialog description text; also used as slot fallback. */
  @Prop() description?: string;

  /**
   * Accessible name for the panel when it has no visible title. Ignored while a `heading` or
   * `title` slot is present — the title names the dialog then.
   */
  @Prop() label?: string;

  /** Accessible label for the close button. */
  @Prop({ mutable: true }) closeLabel: string = 'Close dialog';

  /**
   * A CSS selector for the element inside the panel that takes focus when the dialog opens.
   * Unset: the first `[autofocus]` element, else the first Tab stop, else the panel.
   */
  @Prop() initialFocus?: string;

  /**
   * When `true`, sets `data-no-animation` on the overlay element and skips the exit-animation
   * wait. Use this to suppress CSS transitions, or use `@media (prefers-reduced-motion: reduce)`
   * in your stylesheet.
   */
  @Prop() disableAnimations?: boolean;

  /**
   * Hide the header close (X) button. Useful for `variant="alertdialog"`, where the
   * WAI-ARIA APG pattern expects the only way out to be an explicit action button.
   */
  @Prop() hideCloseButton?: boolean;

  // --- Class props ---

  /** CSS class(es) on the overlay `<div>`. */
  @Prop() overlayClass?: string;

  /** CSS class(es) on the panel `<div>`. */
  @Prop() panelClass?: string;

  /** CSS class(es) on the header `<div>`. */
  @Prop() headerClass?: string;

  /** CSS class(es) on the title `<h2>`. */
  @Prop() titleClass?: string;

  /** CSS class(es) on the description `<p>`. */
  @Prop() descriptionClass?: string;

  /** CSS class(es) on the close `<button>`. */
  @Prop() closeButtonClass?: string;

  /** CSS class(es) on the footer `<div>`. */
  @Prop() footerClass?: string;

  /**
   * CSS class(es) on the body `<div>` around the default slot content — a flex column, a
   * scrolling region between header and footer. The wrapper is the `body` part only while this
   * is set; without it the wrapper draws no box and the panel lays out the content directly.
   */
  @Prop() bodyClass?: string;

  // --- Events ---

  /** Fires when the dialog opens, however it was opened (never for the state it loads in). */
  @Event() emptyTortillaDialogOpen!: EventEmitter<void>;

  /**
   * Fires when the dialog closes, however it was closed, after any exit animation has
   * finished.
   */
  @Event() emptyTortillaDialogClose!: EventEmitter<void>;

  // --- Internal state ---

  @State() private _open: boolean = false;
  @State() private _closing: boolean = false;

  // --- Watchers ---

  @Watch('open')
  onOpenPropChange(val: boolean) {
    if (val) this.openDialog();
    else this.closeDialog();
  }

  @Watch('modal')
  onModalChange() {
    if (this.isModal) this.holdOutsideSoon();
    else this._outside.release();
  }

  // --- Lifecycle ---

  componentWillLoad() {
    if (!this._id) {
      this._id = uniqueId('empty-tortilla-dialog');
      this._titleId = `${this._id}-title`;
      this._descId = `${this._id}-desc`;
    }
    if (this.variant === undefined) this.variant = 'dialog';
    if (this.closeLabel === undefined) this.closeLabel = 'Close dialog';
    if (this.closeOnOverlayClick === undefined) this.closeOnOverlayClick = true;
    if (this.closeOnEscape === undefined) this.closeOnEscape = true;
    // A host `aria-label` names the panel, not a role-less host.
    const hostLabel = this.host.getAttribute('aria-label');
    if (hostLabel) {
      this._hostLabel = hostLabel;
      this.host.removeAttribute('aria-label');
    }
    const initial = this.defaultOpen !== undefined ? this.defaultOpen : this.open;
    this._open = initial;
    this.open = initial;
  }

  private _loaded = false;

  componentDidLoad() {
    this._loaded = true;
    this._triggerEl = this.host.querySelector<HTMLElement>('[slot="trigger"]');
    this.syncLayer();
    // A modal dialog that loads open moves focus in through its trap; only `initialFocus` is
    // the dialog's own. A non-modal one that loads open leaves focus where the page has it.
    if (this._open && this.isModal) this.moveFocusIn();
    this.holdOutsideSoon();
  }

  connectedCallback() {
    // A move while open puts the non-modal layer back (the composed trap re-engages itself).
    if (!this._loaded) return;
    this.syncLayer();
    this.holdOutsideSoon();
  }

  disconnectedCallback() {
    // reconnect: a pending initial focus is spent, not re-armed (the trap re-engages itself and
    // `connectedCallback` puts the non-modal layer back).
    this._stopInitialFocus?.();
    this._stopInitialFocus = null;
    this.syncLayer();
    this._outside.release();
    if (!this._open) return;
    // Removed while open (a framework unmount, a route change): focus is on <body> now. Hand
    // it back to the opener, as a close would — unless this is a move and the dialog is
    // already back in the page (its trap re-engaged), which a microtask later tells apart.
    queueMicrotask(() => {
      if (this.host.isConnected) return;
      this._focusReturn.release(null, null)();
    });
  }

  /** A non-modal dialog is a layer of its own on the Escape stack; a modal one's trap is. */
  private syncLayer() {
    const want = this._open && !this.isModal && this.host.isConnected;
    if (want && !this._layer) {
      this._layer = openEscapeLayer({
        element: () => this._panelEl,
        takesEscape: () => this.closeOnEscape !== false,
      });
    } else if (!want && this._layer) {
      this._layer.close();
      this._layer = null;
    }
  }

  /** Whether the page behind the panel is to be inert right now. */
  private get wantsOutsideInert(): boolean {
    return this._open && !this._closing && this.isModal && this.host.isConnected;
  }

  /**
   * Focus arrived in the panel of an open modal dialog: the page behind it goes inert. Not
   * earlier: it would take focus off the opener while nothing else has it yet, and a screen
   * reader would announce the document before the dialog (see utils/outside-inert).
   */
  private handlePanelFocusIn = () => {
    if (this.wantsOutsideInert) this._outside.hold();
  };

  /**
   * The same, for the opening that never moves focus (nothing in the panel can take it for a
   * while, or it is there already): at once when focus is inside, else three frames on, one
   * after the trap's own attempt.
   */
  private holdOutsideSoon(frames = 3) {
    if (!this.wantsOutsideInert || this._outside.held) return;
    const active = document.activeElement;
    if (frames <= 0 || (active && this._panelEl?.contains(active))) {
      this._outside.hold();
      return;
    }
    if (typeof requestAnimationFrame !== 'function') return;
    requestAnimationFrame(() => this.holdOutsideSoon(frames - 1));
  }

  /** The element `initialFocus` selects inside the panel, when it is set and matches. */
  private initialFocusElement(): HTMLElement | null {
    const selector = this.initialFocus;
    if (!selector || !this._panelEl) return null;
    try {
      return this._panelEl.querySelector<HTMLElement>(selector);
    } catch {
      return null;
    }
  }

  /**
   * Moves focus into the panel once it is shown. A modal dialog's trap does this itself (the
   * first `[autofocus]` element, else the first Tab stop); the dialog steps in first only for
   * `initialFocus`, and the trap then finds focus already inside and leaves it. A non-modal
   * dialog has no trap and does it all here.
   */
  private moveFocusIn() {
    this._stopInitialFocus?.();
    this._stopInitialFocus = null;
    if (this.isModal && !this.initialFocus) return;
    this._stopInitialFocus = focusWhenReady(() => {
      const panel = this._panelEl;
      if (!panel || !this._open || this._closing || panel.hidden) return null;
      if (!this.isModal && panel.contains(document.activeElement)) return false;
      const overlay = this._overlayEl;
      if (overlay?.hidden) return null;
      return initialFocusTarget(panel, this.initialFocusElement());
    });
  }

  // --- Public API ---

  /** Programmatically open the dialog. */
  @Method()
  async show() {
    this.openDialog();
  }

  /** Programmatically close the dialog. */
  @Method()
  async hide() {
    this.closeDialog();
  }

  // --- Private ---

  private openDialog() {
    if (this._open && this._closing) {
      this.cancelClose();
      return;
    }
    if (this._open) return;
    // Before anything moves focus in: the element to hand focus back to on close, whether the
    // dialog was opened from its trigger, from `show()`, from the `open` prop or a shortcut.
    this._focusReturn.capture(this._panelEl);
    this._open = true;
    this._closing = false;
    this.open = true;
    this.syncLayer();
    this.emptyTortillaDialogOpen.emit();
    // Non-modal: no trap to move focus in, so do what it would once the render that removes
    // `hidden` has run; modal with `initialFocus`: put focus there before the trap looks.
    if (this._loaded) requestAnimationFrame(() => this.moveFocusIn());
    this.holdOutsideSoon();
    // The composed focus trap engages with this render (see `active` below): its Escape and
    // Tab listener is live as soon as the panel is visible, and it moves focus in two frames
    // later unless a composing component has already placed focus inside the panel.
  }

  private closeDialog() {
    if (!this._open || this._closing) return;
    // The page is given back as the close begins, as the trap lets go: the opener must be
    // able to take the focus `finishClose` hands it.
    this._outside.release();

    const panel = this._panelEl;
    const overlay = this._overlayEl;
    if (!this.disableAnimations && panel && overlay && typeof panel.getAnimations === 'function') {
      // Flip the state attributes synchronously so any `[data-state="closing"]` animation or
      // transition starts now — `getAnimations()` forces the style flush that starts it — and
      // stay open only while something is actually running. Unstyled consumers and mock-doc
      // (no `getAnimations`) close synchronously, exactly as before this state existed.
      panel.setAttribute('data-state', 'closing');
      overlay.setAttribute('data-state', 'closing');
      const running = [...overlay.getAnimations(), ...panel.getAnimations()];
      if (running.length > 0) {
        this._closing = true;
        // A re-open while this runs bumps the generation, and the stale finish does nothing.
        const gen = ++this._closeGen;
        const finish = () => {
          if (gen !== this._closeGen) return;
          this._closeGen++;
          clearTimeout(this._closeCap);
          this.finishClose();
        };
        // A cap, so a looping or very long animation can never hold the dialog open.
        this._closeCap = setTimeout(finish, 500);
        Promise.all(running.map((a) => a.finished.catch(() => undefined))).then(finish);
        return;
      }
    }

    this.finishClose();
  }

  /**
   * The last request wins: an open during the exit animation keeps the dialog open rather than
   * letting the pending finish write `open = false` back over it. Nothing is emitted — as far as
   * the consumer was told, the dialog never closed. The state attributes were flipped by hand
   * in closeDialog(), so they are put back by hand (the vdom may see no change to apply).
   */
  private cancelClose() {
    this._closeGen++;
    clearTimeout(this._closeCap);
    this._closing = false;
    this.open = true;
    this._panelEl?.setAttribute('data-state', 'open');
    this._overlayEl?.setAttribute('data-state', 'open');
    this.holdOutsideSoon();
  }

  private finishClose() {
    // Focus goes back to where it was before opening (else the trigger's real focusable), but
    // only while it is still inside the panel (or lost to <body>): a programmatic close of a
    // non-modal dialog must not pull the reader out of the page they have moved on to.
    const back = this._focusReturn.release(this._panelEl, this._triggerEl);
    this._stopInitialFocus?.();
    this._stopInitialFocus = null;
    this._closing = false;
    this._open = false;
    this.open = false;
    this.syncLayer();
    this.emptyTortillaDialogClose.emit();
    // The composed trap releases on `active` going false (it does not return focus itself:
    // the dialog knows the opener). One frame on, the panel is hidden.
    requestAnimationFrame(back);
  }

  /**
   * The composed trap turned itself off: Escape, with `closeOnEscape` passed through. Anything
   * open inside the panel (a popover, a picker) has already taken its own Escape by then. Only
   * this dialog's own trap: an inline focus trap in the body emits the same
   * `emptyTortillaFocusTrapChange` through it.
   */
  private handleTrapChange = (e: CustomEvent<boolean>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    if (!e.detail) this.closeDialog();
  };

  private get isModal(): boolean {
    return this.modal !== false;
  }

  /**
   * Non-modal Escape (the trap handles it when modal), while focus is inside the panel and the
   * dialog is the top layer of the Escape stack (utils/escape): a popover open inside it, or a
   * modal dialog opened from it, takes the key first. Like the trap, it waits for the dispatch
   * to finish, so something inside that is not a layer (a date grid) can still take it.
   */
  private handlePanelKeyDown = (e: KeyboardEvent) => {
    if (this.isModal || e.key !== 'Escape' || this.closeOnEscape === false) return;
    if (!this._layer?.isTop(e)) return;
    afterEscapeDispatch(e, () => {
      if (!this._open || this._closing) return false;
      this.closeDialog();
      return true;
    });
  };

  // --- Handlers ---

  private handleOverlayPointerDown = (e: PointerEvent) => {
    this._pressTarget = e.target;
    this._releaseTarget = null;
  };

  private handleOverlayPointerUp = (e: PointerEvent) => {
    this._releaseTarget = e.target;
  };

  // The overlay's click — acts only on a backdrop click: the press and the release both on the
  // overlay itself. A drag between the panel and the backdrop, either way (selecting text in a
  // field and overshooting, or a press on the backdrop dragged into the panel), is dispatched
  // as a click on their common ancestor, the overlay, and must not dismiss. No recorded press
  // or release (a synthetic `.click()`) counts as the overlay.
  private handleOverlayClick = (e: MouseEvent) => {
    const pressed = this._pressTarget;
    const released = this._releaseTarget;
    this._pressTarget = null;
    this._releaseTarget = null;
    if (pressed && pressed !== e.currentTarget) return;
    if (released && released !== e.currentTarget) return;
    if (this.isModal && this.closeOnOverlayClick && e.target === e.currentTarget) {
      this.closeDialog();
    }
  };

  private handleTriggerClick = () => {
    this.openDialog();
  };

  render() {
    const state = this._closing ? 'closing' : this._open ? 'open' : 'closed';
    const hasTitle = !!this.heading || hasSlotContent(this.host, 'title');
    const hasDescription = !!this.description || hasSlotContent(this.host, 'description');
    const showClose = !this.hideCloseButton;
    const hasHeaderStart = hasSlotContent(this.host, 'header-start');
    const hasHeader = hasTitle || showClose || hasHeaderStart;

    return (
      <div data-empty-tortilla-component-name="dialog" style={{ display: 'contents' }}>
        {/* Trigger slot — optional */}
        <div
          data-part="trigger-wrapper"
          style={{ display: 'contents' }}
          onClick={this.handleTriggerClick}
        >
          <slot
            name="trigger"
            onSlotchange={() => {
              const slot = this.host.querySelector<HTMLSlotElement>('slot[name="trigger"]');
              if (slot) {
                const assigned = slot.assignedElements();
                this._triggerEl = (assigned[0] as HTMLElement) ?? null;
              }
            }}
          />
        </div>

        {/* Overlay + panel */}
        <div
          data-part="overlay"
          data-state={state}
          data-modal={this.isModal ? undefined : 'false'}
          // A non-modal overlay must not catch the pointer meant for the page behind it.
          style={this.isModal ? undefined : { pointerEvents: 'none' }}
          data-no-animation={this.disableAnimations ? '' : undefined}
          class={this.overlayClass}
          hidden={!this._open && !this._closing}
          ref={(el) => (this._overlayEl = el ?? null)}
          // Bound in the render, not by hand in componentDidLoad: Stencil keeps a JSX listener
          // across a DOM move, where a hand-added one was torn down for good.
          onPointerDown={this.handleOverlayPointerDown}
          onPointerUp={this.handleOverlayPointerUp}
          onClick={this.handleOverlayClick}
        >
          <div
            data-part="panel"
            data-state={state}
            data-side={physicalSide(this.side, this.host)}
            data-modal={this.isModal ? undefined : 'false'}
            style={this.isModal ? undefined : { pointerEvents: 'auto' }}
            class={this.panelClass}
            role={this.variant}
            aria-modal={this._open && this.isModal ? 'true' : undefined}
            onKeyDown={this.handlePanelKeyDown}
            onFocusin={this.handlePanelFocusIn}
            aria-labelledby={hasTitle ? this._titleId : undefined}
            aria-label={!hasTitle ? this.label || this._hostLabel || undefined : undefined}
            aria-describedby={hasDescription ? this._descId : undefined}
            tabindex={-1}
            ref={(el) => (this._panelEl = el ?? null)}
          >
            {/* The focus trap is a composed component: Tab cycles inside the
                panel while open, Escape is delegated with `closeOnEscape` read live, body
                scroll is locked. It stays engaged through a closing animation's last frame
                only until `_closing` flips; focus returns to the trigger from `finishClose`.
                `contents`: it draws no box and traps the panel itself, so the header, body
                and footer stay the panel's children for the consumer's layout. */}
            <empty-tortilla-focus-trap
              contents
              active={this._open && !this._closing && this.isModal}
              lockScroll={this.isModal}
              closeOnEscape={this.closeOnEscape}
              returnFocus={false}
              onEmptyTortillaFocusTrapChange={this.handleTrapChange}
            >
              {hasHeader && (
                <div data-part="header" class={this.headerClass}>
                  <slot name="header-start" />
                  {hasTitle && (
                    <h2 data-part="title" id={this._titleId} class={this.titleClass}>
                      <slot name="title">{this.heading}</slot>
                    </h2>
                  )}
                  {showClose && (
                    <button
                      data-part="close-button"
                      class={this.closeButtonClass}
                      type="button"
                      aria-label={this.closeLabel}
                      onClick={() => this.closeDialog()}
                    >
                      <slot name="close-icon">
                        <CloseIcon />
                      </slot>
                    </button>
                  )}
                </div>
              )}

              {hasDescription && (
                <p data-part="description" id={this._descId} class={this.descriptionClass}>
                  <slot name="description">{this.description}</slot>
                </p>
              )}

              {/* The wrapper is always there, so the slot never moves (with `shadow: false`,
                  content is not relocated into a slot that appears later). It is the `body` part
                  only while `bodyClass` is set; until then it carries no part, no class and draws
                  no box, so no `[data-part="body"]` rule reaches it and a composer's own `body`
                  part (floating-panel) inherits from the panel as before. */}
              <div
                data-part={this.bodyClass ? 'body' : undefined}
                class={this.bodyClass || undefined}
                style={this.bodyClass ? undefined : { display: 'contents' }}
              >
                <slot />
              </div>

              <div data-part="footer" class={this.footerClass}>
                <slot name="footer" />
              </div>
            </empty-tortilla-focus-trap>
          </div>
        </div>
      </div>
    );
  }
}
