import { Component, Element, Event, EventEmitter, Method, Prop, h } from '@stencil/core';
import { isOwnEvent } from '../../../utils/shield-events';

/**
 * `empty-tortilla-alert-dialog` — non-dismissable confirmation dialog.
 *
 * A thin, safer-by-default preset over `empty-tortilla-dialog`: renders an inner
 * `empty-tortilla-dialog` with `variant="alertdialog"`, no backdrop-click/Escape
 * dismissal, and no header close button by default — matching the WAI-ARIA APG
 * Alert Dialog pattern, where the only way out is an explicit action in the
 * `footer` slot (e.g. Cancel/Confirm buttons). All focus-trap, scroll-lock, and
 * keyboard behavior is inherited from the inner dialog — nothing is duplicated
 * here, this component only forwards slots/props and applies safer defaults.
 *
 * ## Slots
 * - `trigger` — element that opens the dialog (optional; focus returns here on close)
 * - `title` — dialog title; falls back to the `heading` prop
 * - `description` — dialog description; falls back to the `description` prop
 * - (default) — dialog body content
 * - `footer` — action buttons. **Required** in practice: with the defaults
 *   (`closeOnOverlayClick`/`closeOnEscape` both `false`, close button hidden),
 *   this is the only way for a user to leave the dialog.
 *
 * ## Initial focus
 * Point `initialFocus` at the least destructive action (`initialFocus="[data-action=cancel]"`),
 * as the APG asks for an alert dialog; unset, focus goes to the first `[autofocus]` element,
 * else the first action.
 *
 * ## Styling
 * Same dual hooks as `empty-tortilla-dialog` (rendered internally): Tailwind via
 * `overlayClass`/`panelClass`/`headerClass`/`titleClass`/`descriptionClass`/`bodyClass`/`footerClass`,
 * CSS via `[data-part="overlay"]`/`[data-part="panel"]`/etc.
 *
 * ## Reduced motion
 * Set `disableAnimations`, or rely on `@media (prefers-reduced-motion: reduce)` —
 * see `empty-tortilla-dialog` docs, forwarded unchanged.
 *
 * The outer element is the host itself (its whole render output is the composed
 * `empty-tortilla-dialog`) and carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="alert-dialog"]` or the `empty-tortilla-alert-dialog` tag.
 * @part overlay - The backdrop `<div>` (rendered by the inner dialog)
 * @part panel - The dialog panel `<div>`
 * @part header - Header `<div>` containing the title
 * @part title - `<h2>` title element
 * @part description - `<p>` description element
 * @part body - `<div>` around the default slot content (rendered by the inner dialog; the
 *   part only while `bodyClass` is set)
 * @part footer - Footer `<div>` — put Cancel/Confirm actions here
 */
@Component({
  tag: 'empty-tortilla-alert-dialog',
  shadow: false,
})
export class EmptyTortillaAlertDialog {
  @Element() host!: HTMLElement;

  // --- Props ---

  /** Whether the dialog is open. Set it to open or close the dialog; it follows the user too. */
  @Prop({ mutable: true, reflect: true }) open: boolean = false;

  /** Whether the dialog starts open, when `open` is not set. */
  @Prop() defaultOpen?: boolean;

  /** Dialog heading text; also used as slot fallback for the `title` slot. */
  @Prop() heading?: string;

  /** Dialog description text; also used as slot fallback. */
  @Prop() description?: string;

  /** Close when clicking the overlay backdrop. Defaults `false` — non-dismissable by design. */
  @Prop({ mutable: true }) closeOnOverlayClick: boolean = false;

  /** Close when pressing Escape. Defaults `false` — non-dismissable by design. */
  @Prop({ mutable: true }) closeOnEscape: boolean = false;

  /** Hide the header close (X) button. Defaults `true` — use the `footer` slot's action buttons instead. */
  @Prop({ mutable: true }) hideCloseButton: boolean = true;

  /** Accessible label for the close button (only rendered when `hideCloseButton` is `false`). */
  @Prop({ mutable: true }) closeLabel: string = 'Dismiss';

  /**
   * A CSS selector for the element inside the dialog that takes focus when it opens — the least
   * destructive action. Unset: the first `[autofocus]` element, else the first Tab stop.
   */
  @Prop() initialFocus?: string;

  /**
   * When `true`, sets `data-no-animation` on the overlay element.
   * Use this to suppress CSS transitions, or use `@media (prefers-reduced-motion: reduce)` in your stylesheet.
   */
  @Prop() disableAnimations?: boolean;

  // --- Class props (forwarded to the inner dialog) ---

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

  /** CSS class(es) on the close `<button>` (only relevant when `hideCloseButton` is `false`). */
  @Prop() closeButtonClass?: string;

  /** CSS class(es) on the footer `<div>`. */
  @Prop() footerClass?: string;

  /**
   * CSS class(es) on the inner dialog's body `<div>` around the default slot content; it is the
   * `body` part only while this is set — see `empty-tortilla-dialog`'s `bodyClass`.
   */
  @Prop() bodyClass?: string;

  // --- Events ---

  /** Fires when the dialog opens, however it was opened (never for the state it loads in). */
  @Event() emptyTortillaAlertDialogOpen!: EventEmitter<void>;

  /** Fires when the dialog closes, however it was closed, after any exit animation. */
  @Event() emptyTortillaAlertDialogClose!: EventEmitter<void>;

  // --- Lifecycle ---

  componentWillLoad() {
    if (this.closeOnOverlayClick === undefined) this.closeOnOverlayClick = false;
    if (this.closeOnEscape === undefined) this.closeOnEscape = false;
    if (this.hideCloseButton === undefined) this.hideCloseButton = true;
    if (this.closeLabel === undefined) this.closeLabel = 'Dismiss';
    this.open = this.defaultOpen !== undefined ? this.defaultOpen : this.open;

    // This component's own render() root is a composed <empty-tortilla-dialog> (see render()
    // below) rather than an element of its own, so "its own root" is the host itself —
    // written imperatively (not via <Host> JSX, which throws in mock-doc for shadow:false).
    this.host.setAttribute('data-empty-tortilla-component-name', 'alert-dialog');
  }

  // --- Public API ---

  /** Programmatically open the dialog (also during its exit animation, which it cancels). */
  @Method()
  async show() {
    this.open = true;
    // Closed by an action, `open` stays true on the inner dialog until the exit animation
    // ends, so the binding sees no change: the composed dialog is asked directly, and it
    // cancels the close.
    await this.innerDialog()?.show();
  }

  private innerDialog(): (HTMLElement & { show(): Promise<void> }) | null {
    const el = this.host.querySelector<HTMLElement & { show(): Promise<void> }>(
      'empty-tortilla-dialog',
    );
    return el && el.closest('empty-tortilla-alert-dialog') === this.host ? el : null;
  }

  /** Programmatically close the dialog. */
  @Method()
  async hide() {
    this.open = false;
  }

  // --- Handlers ---

  // The inner dialog is the actual source of truth for open/close (it owns the
  // focus trap and can also close itself, e.g. via Escape when explicitly
  // re-enabled). Mirror its events back onto our own `open` prop and re-emit them as
  // this component's own: the dialog fires them for every open and close (never at
  // load), the close after the exit animation. `stopPropagation` keeps the inner
  // dialog's own (bubbling) emptyTortillaDialogOpen/Close events from also reaching
  // listeners on this element — a consumer hears only this component's
  // emptyTortillaAlertDialogOpen/Close. Only the inner dialog's own events: a dialog nested in
  // the body emits the same names through it, and its close must neither dismiss the
  // confirmation nor be hidden from the page.
  private handleInnerOpen = (e: CustomEvent<void>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this.open = true;
    this.emptyTortillaAlertDialogOpen.emit();
  };

  private handleInnerClose = (e: CustomEvent<void>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this.open = false;
    this.emptyTortillaAlertDialogClose.emit();
  };

  render() {
    return (
      <empty-tortilla-dialog
        variant="alertdialog"
        open={this.open}
        defaultOpen={this.defaultOpen}
        heading={this.heading}
        description={this.description}
        closeOnOverlayClick={this.closeOnOverlayClick}
        closeOnEscape={this.closeOnEscape}
        hideCloseButton={this.hideCloseButton}
        closeLabel={this.closeLabel}
        initialFocus={this.initialFocus}
        disableAnimations={this.disableAnimations}
        overlayClass={this.overlayClass}
        panelClass={this.panelClass}
        headerClass={this.headerClass}
        titleClass={this.titleClass}
        descriptionClass={this.descriptionClass}
        closeButtonClass={this.closeButtonClass}
        footerClass={this.footerClass}
        bodyClass={this.bodyClass}
        onEmptyTortillaDialogOpen={this.handleInnerOpen}
        onEmptyTortillaDialogClose={this.handleInnerClose}
      >
        <slot name="trigger" />
        <slot name="title" />
        <slot name="description" />
        <slot />
        <slot name="footer" />
      </empty-tortilla-dialog>
    );
  }
}
