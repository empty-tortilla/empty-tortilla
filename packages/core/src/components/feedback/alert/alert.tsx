import { Component, Element, Event, EventEmitter, Prop, State, h } from '@stencil/core';
import { CloseIcon } from '../../../utils/icons';
import { liveMode, type LiveMode } from '../../../utils/live';
import { Announcer, contentText } from '../../../utils/announcer';
import { observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';

/** How long the title and description must stay still before the alert is read. */
const SETTLE_MS = 100;

/**
 * `empty-tortilla-alert` — inline alert with live region support.
 *
 * ## Live semantics
 * An `error` is read assertively (it interrupts); every other variant politely (it waits). Set
 * `live` to override — `"off"` for a static box that should not be announced at all, when it is
 * rendered on load rather than in reaction to something.
 *
 * The box you see is not the live region. An alert fills in over several DOM mutations as it
 * renders (its parts, then the slotted title and description), and a `role="alert"` or
 * `role="status"` box is read differently by each reader as that happens: the title alone and
 * then the whole box, twice; or nothing, when the content was there as the region was
 * inserted. So the alert reads itself through a visually hidden announcer inside it
 * (`[data-part="announcement"]`, `utils/announcer.ts`): its lanes exist from the alert's first
 * render, and once the title and description have stopped changing, their text is added there
 * as one entry, in one mutation, one text node ("Heads up. Read this.": a pause between the two,
 * never a node each, which a reader would read once in the entry and again on its own) — the
 * one thing every reader reads alike. It is read again
 * when that text changes, and not when it stays the same; a dismissed alert says nothing.
 *
 * It is read when it is rendered, including one in the page at load (set `live="off"` for
 * that), and not when a hidden one is shown: render it when it should be heard. The announcer
 * holds a visually hidden copy of the text for a few seconds: a test that finds the alert by its
 * text scopes the query to the box's title or description part, or it finds both.
 *
 * `manual` keeps the alert rendered after its dismiss button is pressed: the button then only
 * emits `emptyTortillaAlertDismiss`, and the composer (a toast, a queue) decides what happens.
 * `empty-tortilla-toast` is this component in `manual` mode plus a progress bar.
 *
 * ## Slots
 * - `icon` — alert icon
 * - `title` — alert title; falls back to the `title` prop
 * - `description` — alert description body
 * - `actions` — action buttons (links, buttons)
 * - `close-icon` — custom close icon; falls back to ×
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `iconClass`, `titleClass`, `descriptionClass`, `closeButtonClass`, `actionsClass` props
 * - **CSS**: target `[data-empty-tortilla-component-name="alert"]`, `[data-part="icon"]`, etc.
 * - **Variant CSS**: `[data-empty-tortilla-component-name="alert"][data-variant="info"]`, `[data-variant="error"]`, etc.
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="alert"]` or the `empty-tortilla-alert` tag.
 * @part icon - Icon `<div>`
 * @part title - Title `<div>`
 * @part description - Description `<div>`
 * @part actions - Actions `<div>`
 * @part close-button - Dismiss `<button>`
 * @part announcement - The visually hidden announcer that reads the title and description
 */
@Component({
  tag: 'empty-tortilla-alert',
  shadow: false,
})
export class EmptyTortillaAlert {
  @Element() host!: HTMLElement;

  /** Severity variant. Controls `aria-live` polarity and `data-variant`. */
  @Prop() variant: 'info' | 'success' | 'warning' | 'error' = 'info';

  /** Alert heading text; also the fallback for the `title` slot. */
  @Prop() heading?: string;

  /** When `true`, a dismiss button is rendered. */
  @Prop({ reflect: true }) dismissible?: boolean;

  /**
   * How urgently a screen reader hears the alert: `'assertive'` interrupts (`role="alert"`),
   * `'polite'` waits for a pause (`role="status"`), `'off'` is a plain box, not announced.
   * Unset, it follows `variant`: assertive for `error`, polite otherwise.
   */
  @Prop() live?: LiveMode;

  /** Dismissing only emits; the alert stays rendered for a composer to remove. */
  @Prop() manual?: boolean;

  /** Accessible label for the dismiss button. */
  @Prop() dismissLabel: string = 'Dismiss';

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

  /** CSS class(es) on the actions `<div>`. */
  @Prop() actionsClass?: string;

  /** CSS class(es) on the close `<button>`. */
  @Prop() closeButtonClass?: string;

  // --- Events ---

  /** Fires when the user dismisses the alert. */
  @Event() emptyTortillaAlertDismiss!: EventEmitter<void>;

  // --- Internal state ---

  @State() private _dismissed = false;

  // --- Private ---

  private announcer = new Announcer();
  private titleEl?: HTMLElement;
  private descriptionEl?: HTMLElement;
  private settleTimer?: ReturnType<typeof setTimeout>;
  /** The text last read aloud: the same text is never read twice. */
  private spokenText = '';

  /** The title and description are watched while connected: a change is read again. */
  private wiring = whileConnected(() => {
    const stops = [this.titleEl, this.descriptionEl]
      .filter((el): el is HTMLElement => !!el)
      .map((el) =>
        observeChildren(el, this.scheduleAnnouncement, { subtree: true, characterData: true }),
      );
    this.scheduleAnnouncement();
    return () => {
      stops.forEach((stop) => stop());
      clearTimeout(this.settleTimer);
      this.announcer.stop();
    };
  });

  componentDidLoad() {
    this.wiring.start();
  }

  /** A changed `heading` (or anything re-rendered) is read again once it settles, if it differs. */
  componentDidRender() {
    if (this.titleEl) this.scheduleAnnouncement();
  }

  connectedCallback() {
    this.wiring.resume();
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  private scheduleAnnouncement = () => {
    clearTimeout(this.settleTimer);
    this.settleTimer = setTimeout(() => this.announce(), SETTLE_MS);
  };

  /** The title and description, whole, through the announcer — once per text. */
  private announce() {
    if (this._dismissed) return;
    const fallback: LiveMode = (this.variant || 'info') === 'error' ? 'assertive' : 'polite';
    if (liveMode(this.live, fallback) === 'off') return;
    const parts = [contentText(this.titleEl), contentText(this.descriptionEl)];
    const text = parts.filter(Boolean).join('\n');
    if (!text || text === this.spokenText) return;
    this.spokenText = text;
    this.announcer.announce(parts, this.live, fallback);
  }

  private get isDismissible(): boolean {
    return !!this.dismissible;
  }

  // --- Handlers ---

  private handleDismiss = () => {
    if (!this.manual) this._dismissed = true;
    this.emptyTortillaAlertDismiss.emit();
  };

  render() {
    const variant = this.variant || 'info';

    return (
      <div
        data-empty-tortilla-component-name="alert"
        data-variant={variant}
        data-no-animation={this.disableAnimations ? '' : undefined}
        class={this.outerClass}
        hidden={this._dismissed}
      >
        <div data-part="icon" class={this.iconClass}>
          <slot name="icon" />
        </div>

        <div data-part="title" class={this.titleClass} ref={(el) => (this.titleEl = el)}>
          <slot name="title">{this.heading}</slot>
        </div>

        <div
          data-part="description"
          class={this.descriptionClass}
          ref={(el) => (this.descriptionEl = el)}
        >
          <slot name="description" />
        </div>

        <div data-part="actions" class={this.actionsClass}>
          <slot name="actions" />
        </div>

        {this.isDismissible && (
          <button
            data-part="close-button"
            class={this.closeButtonClass}
            type="button"
            aria-label={this.dismissLabel ?? 'Dismiss'}
            onClick={this.handleDismiss}
          >
            <slot name="close-icon">
              <CloseIcon />
            </slot>
          </button>
        )}

        <div data-part="announcement" style={SR_ONLY_STYLE} ref={this.announcer.attach} />
      </div>
    );
  }
}
