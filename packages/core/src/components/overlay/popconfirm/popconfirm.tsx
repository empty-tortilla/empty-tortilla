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
import type { Placement } from '../../../utils/floating';
import { uniqueId } from '../../../utils/id';
import { getFocusableElements } from '../../../utils/focusable';
import { isOwnEvent } from '../../../utils/shield-events';

/**
 * `empty-tortilla-popconfirm` — a confirmation anchored to the control that triggered it.
 *
 * For a destructive action small enough that a modal dialog is too much ceremony: "Delete this
 * row?" beside the row, rather than a dialog that blanks the page.
 *
 * ```html
 * <empty-tortilla-popconfirm heading="Delete this row?" confirm-label="Delete">
 *   <empty-tortilla-button slot="trigger" label="Delete"></empty-tortilla-button>
 * </empty-tortilla-popconfirm>
 * ```
 *
 * ## Why this is not just `empty-tortilla-popover`
 * It composes popover for the positioning, dismissal and focus return — but four things a
 * confirmation needs cannot be expressed with popover alone, which is what makes it a component
 * rather than a documented recipe:
 *
 * 1. **`role="alertdialog"`.** Popover's panel is `role="dialog"`; a prompt that requires a
 *    decision before proceeding is an alert dialog, and screen readers treat the two
 *    differently — an alertdialog's description is announced on open.
 * 2. **Focus starts on the safe action.** Popover focuses the first focusable in the panel,
 *    which for a destructive prompt is whichever button the author happened to put first.
 *    Here focus lands on cancel by default, so a stray `Enter` dismisses rather than deletes.
 * 3. **An outside click cancels explicitly.** Popover's outside-click just closes, which is
 *    indistinguishable from a deliberate cancel — the consumer never learns the prompt was
 *    abandoned. Here it emits `emptyTortillaPopconfirmCancel` with `reason: 'dismiss'`.
 * 4. **A pending state.** Confirming usually starts async work; the buttons stay inert
 *    (`aria-disabled="true"`, so a keyboard user's focus stays where it was rather than dropping
 *    to `<body>`) and the prompt is `aria-busy` until `resolve()` is called, so a double-click
 *    cannot fire twice. While pending, Escape, an outside click and the trigger do not close it
 *    and emit nothing; `resolve()` closes it and returns focus to the trigger.
 *
 * On open, focus moves into the prompt: to the built-in button `initialFocus` names, else (with
 * the `actions` slot) the first focusable action, else the prompt itself.
 *
 * ## Slots
 * - `trigger` — the control the prompt is anchored to
 * - `heading` — rich heading; falls back to the `heading` prop
 * - `description` — rich body; falls back to the `description` prop
 * - `actions` — replaces both built-in buttons entirely
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `panelClass`, `promptClass`, `headingClass`, `descriptionClass`,
 *   `actionsClass`, `confirmButtonClass`, `cancelButtonClass`
 * - **State CSS**: `[data-part="prompt"][data-state="open"]`, `[data-pending]` while awaiting
 *   (the buttons then carry `aria-disabled="true"`: style `[aria-disabled="true"]`, not `:disabled`)
 *
 * The outer element carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="popconfirm"]` or the `empty-tortilla-popconfirm` tag.
 * @part prompt - The `role="alertdialog"` box. Named `prompt`, not `panel`, because the
 *   composed popover's own panel wraps it — a bare `[data-part="panel"]` would match both.
 * @part heading - The heading element
 * @part description - The description element
 * @part actions - Wrapper around the buttons
 * @part confirm-button - The confirm `<button>`
 * @part cancel-button - The cancel `<button>`
 */
@Component({
  tag: 'empty-tortilla-popconfirm',
  shadow: false,
})
export class EmptyTortillaPopconfirm {
  @Element() host!: HTMLElement;

  private readonly _uid = uniqueId('empty-tortilla-popconfirm');
  private _popover?: HTMLElement & {
    open: boolean;
    closeOnEscape: boolean;
    closeOnOutsideClick: boolean;
  };
  /** Set while a pending prompt re-opens the popover its trigger toggled shut. */
  private _holding = false;

  /** Whether the prompt is open. Set it to open or close the prompt; it follows the user too. */
  @Prop({ mutable: true, reflect: true }) open: boolean = false;

  /** Whether the prompt starts open, when `open` is not set. */
  @Prop() defaultOpen?: boolean;

  /** Question asked in the prompt. */
  @Prop() heading?: string;

  /** Supporting detail below the heading. */
  @Prop() description?: string;

  /** Text on the confirm button. */
  @Prop() confirmLabel: string = 'Confirm';

  /** Text on the cancel button. */
  @Prop() cancelLabel: string = 'Cancel';

  /**
   * Which button takes focus when the prompt opens. Defaults to `cancel` — the safe option, so
   * a reflexive `Enter` does not carry out a destructive action.
   */
  @Prop() initialFocus: 'cancel' | 'confirm' = 'cancel';

  /**
   * Keep the prompt open after confirming, its buttons `aria-disabled` and the prompt
   * `aria-busy`, until `resolve()`.
   */
  @Prop() pendingOnConfirm: boolean = false;

  /** Preferred placement of the panel. */
  @Prop() placement: Placement = 'top';

  /** Distance in px between the panel and the trigger. */
  @Prop() offset: number = 8;

  /**
   * CSS positioning strategy for the panel — see `empty-tortilla-popover`'s `strategy`. Use
   * `fixed` when the trigger sits inside an `overflow: hidden`/`auto` ancestor (a table cell, a
   * scrolling dialog body) that would otherwise clip the prompt.
   */
  @Prop() strategy: 'absolute' | 'fixed' = 'absolute';

  /** Inline `z-index` for the floating panel — see `empty-tortilla-popover`'s `zIndex`. */
  @Prop() zIndex?: number;

  /** CSS class(es) on the outer wrapper. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the composed popover's panel — the floating box. */
  @Prop() panelClass?: string;

  /** CSS class(es) on the prompt itself, inside that panel. */
  @Prop() promptClass?: string;

  /** CSS class(es) on the heading. */
  @Prop() headingClass?: string;

  /** CSS class(es) on the description. */
  @Prop() descriptionClass?: string;

  /** CSS class(es) on the actions wrapper. */
  @Prop() actionsClass?: string;

  /** CSS class(es) on the confirm button. */
  @Prop() confirmButtonClass?: string;

  /** CSS class(es) on the cancel button. */
  @Prop() cancelButtonClass?: string;

  /** Fires when the action is confirmed. */
  @Event() emptyTortillaPopconfirmConfirm!: EventEmitter<void>;

  /** Fires when the prompt is abandoned, saying how. */
  @Event() emptyTortillaPopconfirmCancel!: EventEmitter<{ reason: 'cancel' | 'dismiss' }>;

  /** Fires when the prompt opens, however it was opened (never for the state it loads in). */
  @Event() emptyTortillaPopconfirmOpen!: EventEmitter<void>;

  /** Fires when the prompt closes, however it was closed. */
  @Event() emptyTortillaPopconfirmClose!: EventEmitter<void>;

  @State() private pending = false;

  /** Set once loaded: the state the prompt loads in is not a change. */
  private _loaded = false;

  componentWillLoad() {
    if (this.defaultOpen !== undefined) this.open = this.defaultOpen;
  }

  componentDidLoad() {
    this._loaded = true;
  }

  @Watch('open')
  onOpenChange(next: boolean, prev: boolean) {
    if (!!next === !!prev) return;
    if (!next) this.pending = false;
    if (!this._loaded) return;
    if (next) this.emptyTortillaPopconfirmOpen.emit();
    else this.emptyTortillaPopconfirmClose.emit();
  }

  /** Close the prompt and clear any pending state — call after async work finishes. */
  @Method()
  async resolve() {
    this.pending = false;
    this.open = false;
  }

  /** Open the prompt programmatically. */
  @Method()
  async show() {
    this.open = true;
  }

  /**
   * Close the prompt programmatically, as an abandon would but without a cancel event. A
   * pending prompt is closed too and its pending state cleared (as `resolve()` does).
   */
  @Method()
  async hide() {
    this.pending = false;
    this.open = false;
  }

  private get panelId(): string {
    return `${this._uid}-panel`;
  }

  private handleConfirm = () => {
    if (this.pending) return;
    this.emptyTortillaPopconfirmConfirm.emit();
    // Held open on purpose: confirming usually starts async work, and closing immediately
    // would let a second click land on whatever is underneath.
    if (this.pendingOnConfirm) {
      this.pending = true;
      // Now, not on the next render: an Escape or an outside click in the same frame as the
      // confirm must already find the popover's dismissal off.
      if (this._popover) {
        this._popover.closeOnEscape = false;
        this._popover.closeOnOutsideClick = false;
      }
    } else this.open = false;
  };

  private handleCancel = () => {
    if (this.pending) return;
    this.emptyTortillaPopconfirmCancel.emit({ reason: 'cancel' });
    this.open = false;
  };

  /**
   * Popover closes on an outside click or Escape without saying so. For a confirmation that is
   * a real outcome — the consumer needs to know the prompt was abandoned, not just that it is
   * no longer visible.
   */
  private handleDismiss = (e: Event) => {
    // Only the composed popover's own close: a consumer's popover in the trigger or the prompt
    // emits the same name through it, and it is not this prompt's to answer or to hide.
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    // A confirmed action in flight is not abandoned: nothing closes it but resolve(). The
    // popover is told not to close on Escape or an outside click while pending; a click on the
    // trigger still toggles it (the click itself is the consumer's and is left alone), so the
    // popover is opened straight back — in the same task, so no frame shows it closed.
    if (this.open && this.pending && this._popover) {
      this._holding = true;
      this._popover.open = true;
      this._holding = false;
      return;
    }
    if (!this.open || this.pending) return;
    this.open = false;
    this.emptyTortillaPopconfirmCancel.emit({ reason: 'dismiss' });
  };

  private handlePopoverOpen = (e: Event) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this.open = true;
    // Held open over a trigger click while pending: focus stays where the click put it.
    if (this._holding) return;
    // Focus the safe action, not simply the first focusable — see the class doc. With the
    // `actions` slot there is no built-in button: the first slotted action, else the prompt,
    // so the alertdialog is announced either way.
    requestAnimationFrame(() => {
      const part =
        (this.initialFocus ?? 'cancel') === 'confirm' ? 'confirm-button' : 'cancel-button';
      const prompt = this.host.querySelector<HTMLElement>('[data-part="prompt"]');
      const target =
        this.host.querySelector<HTMLElement>(`[data-part="${part}"]`) ??
        (prompt ? (getFocusableElements(prompt)[0] ?? prompt) : null);
      target?.focus();
    });
  };

  render() {
    const pending = this.pending;
    const hasCustomActions = hasSlotContent(this.host, 'actions');
    // The slot wins, the prop is its fallback (docs/architecture.md, "Slots First").
    const hasDescription = !!this.description || hasSlotContent(this.host, 'description');

    return (
      <div
        data-empty-tortilla-component-name="popconfirm"
        data-state={this.open ? 'open' : 'closed'}
        data-pending={pending ? '' : undefined}
        class={this.outerClass}
      >
        <empty-tortilla-popover
          // Focus is this component's own: it moves it to its safe action (`initialFocus`) itself.
          focusOnOpen={false}
          open={this.open}
          placement={this.placement ?? 'top'}
          offset={this.offset ?? 8}
          strategy={this.strategy ?? 'absolute'}
          zIndex={this.zIndex}
          openOn="click"
          closeOnEscape={!pending}
          closeOnOutsideClick={!pending}
          ref={(el) => (this._popover = el as typeof this._popover)}
          panelClass={this.panelClass}
          onEmptyTortillaPopoverOpen={this.handlePopoverOpen}
          onEmptyTortillaPopoverClose={this.handleDismiss}
        >
          <slot name="trigger" slot="trigger" />

          <div
            id={this.panelId}
            data-part="prompt"
            data-state={this.open ? 'open' : 'closed'}
            class={this.promptClass}
            // alertdialog, not dialog: this asks for a decision before proceeding, and a
            // screen reader announces its description on open.
            role="alertdialog"
            aria-modal="false"
            aria-labelledby={`${this._uid}-heading`}
            aria-describedby={hasDescription ? `${this._uid}-description` : undefined}
            aria-busy={pending ? 'true' : undefined}
            // Holds focus itself when no action can (an actions slot with nothing focusable).
            tabindex={-1}
          >
            <div id={`${this._uid}-heading`} data-part="heading" class={this.headingClass}>
              <slot name="heading">{this.heading}</slot>
            </div>

            {hasDescription && (
              <div
                id={`${this._uid}-description`}
                data-part="description"
                class={this.descriptionClass}
              >
                <slot name="description">{this.description}</slot>
              </div>
            )}

            <div data-part="actions" class={this.actionsClass}>
              {hasCustomActions ? (
                <slot name="actions" />
              ) : (
                [
                  <button
                    type="button"
                    data-part="cancel-button"
                    class={this.cancelButtonClass}
                    aria-disabled={pending ? 'true' : undefined}
                    onClick={this.handleCancel}
                  >
                    {this.cancelLabel ?? 'Cancel'}
                  </button>,
                  <button
                    type="button"
                    data-part="confirm-button"
                    class={this.confirmButtonClass}
                    aria-disabled={pending ? 'true' : undefined}
                    onClick={this.handleConfirm}
                  >
                    {this.confirmLabel ?? 'Confirm'}
                  </button>,
                ]
              )}
            </div>
          </div>
        </empty-tortilla-popover>
      </div>
    );
  }
}
