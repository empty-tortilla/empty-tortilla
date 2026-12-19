import { Component, Event, EventEmitter, Prop, h } from '@stencil/core';
import { type LiveMode } from '../../../utils/live';
import type { ToastVariant } from './toast-provider';

/**
 * `empty-tortilla-toast` — individual toast item rendered inside a `empty-tortilla-toast-provider`.
 *
 * Do not use this component directly; use `empty-tortilla-toast-provider` and its
 * imperative `add()` / `dismiss()` API.
 *
 * ## Composition
 * The notification itself — icon, title, description, dismiss button, and how it is read
 * aloud (assertive for `error`, polite otherwise, through the alert's announcer) — is
 * `empty-tortilla-alert` in `manual` mode (dismissing only reports; the provider removes the
 * toast). Inside `empty-tortilla-toast-provider` the toast is given `live="off"`: the provider
 * reads each toast itself, through an announcer that exists before the toast does. This component adds what a queued notification
 * needs on top: the lifecycle `data-state` the provider animates and the auto-dismiss progress
 * bar. The `icon`/`title`/`description` parts and the dismiss button's part are the alert's,
 * one level deeper.
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `iconClass`, `titleClass`, `descriptionClass`, `closeButtonClass`, `progressBarClass`, `actionButtonClass` props
 * - **CSS**: target `[data-empty-tortilla-component-name="toast"]`, `[data-part="icon"]`, etc.
 * - **State CSS**: target `data-state="entering"`, `data-state="visible"`, `data-state="leaving"` on the outer element;
 *   `data-paused` is present while the provider holds the auto-dismiss timer (pointer over the
 *   region, focus inside it, window in the background) — pause a progress animation with it
 * - **Variant CSS**: `[data-empty-tortilla-component-name="toast"][data-variant="info"]`, `[data-variant="error"]`, etc.
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="toast"]` or the `empty-tortilla-toast` tag.
 * @part icon - Icon `<div>` (rendered by the composed alert)
 * @part title - Title `<div>` (rendered by the composed alert)
 * @part description - Description `<div>` (rendered by the composed alert)
 * @part action-button - Action `<button>`, in the composed alert's `actions` part; only with `actionLabel`
 * @part progress-bar - Auto-dismiss progress `<div>`; carries `--empty-tortilla-toast-duration`
 *   (the countdown in ms) for a CSS animation, which `[data-paused]` on the toast can pause
 */
@Component({
  tag: 'empty-tortilla-toast',
  shadow: false,
})
export class EmptyTortillaToast {
  /** Unique identifier for this toast instance. */
  @Prop() toastId!: string;

  /** Visual severity variant. */
  @Prop() variant: ToastVariant = 'info';

  /** Toast heading text. */
  @Prop() heading?: string;

  /** Toast body text. */
  @Prop() description?: string;

  /**
   * Animation lifecycle state.
   * `entering` → `visible` → `leaving`. Managed by `empty-tortilla-toast-provider`.
   */
  @Prop() toastState: 'entering' | 'visible' | 'leaving' = 'entering';

  /** Auto-dismiss duration in ms (0 = persistent). Managed by the provider. */
  @Prop() duration: number = 5000;

  /** Whether the dismiss button is shown. */
  @Prop() dismissible: boolean = true;

  /** Text of the action button; no button without it. */
  @Prop() actionLabel?: string;

  /**
   * How urgently a screen reader hears the toast: `'assertive'` interrupts — for an error the
   * user must act on — `'polite'` waits for a pause, `'off'` says nothing. Unset, it follows
   * `variant`: assertive for `error`, polite otherwise.
   */
  @Prop() live?: LiveMode;

  /** Set by the provider while its auto-dismiss timers are held; reflected as `data-paused`. */
  @Prop() paused: boolean = false;

  /** Accessible label for the dismiss button. */
  @Prop() closeLabel: string = 'Dismiss';

  /** When `true`, sets `data-no-animation` on the outer element so transitions can be skipped. */
  @Prop({ reflect: true }) disableAnimations?: boolean;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the icon `<div>`. */
  @Prop() iconClass?: string;

  /** CSS class(es) on the title `<div>`. */
  @Prop() titleClass?: string;

  /** CSS class(es) on the description `<div>`. */
  @Prop() descriptionClass?: string;

  /** CSS class(es) on the dismiss `<button>` (the composed alert's). */
  @Prop() closeButtonClass?: string;

  /** CSS class(es) on the progress bar `<div>`. */
  @Prop() progressBarClass?: string;

  /** CSS class(es) on the action `<button>` (`[data-part="action-button"]`). */
  @Prop() actionButtonClass?: string;

  // --- Events ---

  /** Fires when the user manually dismisses this toast. `detail.id` is the `toastId`. */
  @Event() emptyTortillaToastDismiss!: EventEmitter<{ id: string }>;

  /** Fires when the action button is pressed. `detail.id` is the `toastId`. */
  @Event() emptyTortillaToastAction!: EventEmitter<{ id: string }>;

  private handleAction = () => {
    this.emptyTortillaToastAction.emit({ id: this.toastId });
  };

  // --- Handlers ---

  // The composed alert's own dismiss event is stopped here and re-emitted with this toast's id.
  private handleDismiss = (e: CustomEvent<void>) => {
    e.stopPropagation();
    this.emptyTortillaToastDismiss.emit({ id: this.toastId });
  };

  render() {
    const variant = this.variant || 'info';

    return (
      <div
        data-empty-tortilla-component-name="toast"
        data-state={this.toastState}
        data-variant={variant}
        data-paused={this.paused ? '' : undefined}
        data-no-animation={this.disableAnimations ? '' : undefined}
        class={this.outerClass}
      >
        <empty-tortilla-alert
          manual
          variant={variant}
          live={this.live}
          heading={this.heading}
          dismissible={this.dismissible !== false}
          dismissLabel={this.closeLabel ?? 'Dismiss'}
          disableAnimations={this.disableAnimations}
          iconClass={this.iconClass}
          titleClass={this.titleClass}
          descriptionClass={this.descriptionClass}
          closeButtonClass={this.closeButtonClass}
          onEmptyTortillaAlertDismiss={this.handleDismiss}
        >
          <slot name="icon" slot="icon" />
          {this.description && <span slot="description">{this.description}</span>}
          {this.actionLabel && (
            <button
              slot="actions"
              type="button"
              data-part="action-button"
              class={this.actionButtonClass}
              onClick={this.handleAction}
            >
              {this.actionLabel}
            </button>
          )}
        </empty-tortilla-alert>

        {this.duration > 0 && (
          <div
            data-part="progress-bar"
            class={this.progressBarClass}
            aria-hidden="true"
            // The countdown's length, for a CSS animation that runs the bar down (and stops
            // it under `[data-paused]`, while the provider holds the timer).
            style={{ '--empty-tortilla-toast-duration': `${this.duration}ms` }}
          />
        )}
      </div>
    );
  }
}
