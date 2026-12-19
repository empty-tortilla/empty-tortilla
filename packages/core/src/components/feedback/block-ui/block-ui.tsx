import { Component, Element, Prop, State, Watch, h } from '@stencil/core';
import { SrStatus } from '../../../utils/sr-status';
import { containsDeep, createFocusReturn, getActiveElement } from '../../../utils/focusable';
import { createFocusTrap } from '../../../utils/focus-trap';
import { whileConnected } from '../../../utils/while-connected';
import { type LiveMode } from '../../../utils/live';

/**
 * `empty-tortilla-block-ui` — locks a region while something happens to it.
 *
 * Wrap the region. While `blocked`, its content is `inert` (nothing in it can be focused,
 * clicked or read by assistive tech), it is marked `aria-busy`, and an overlay covers it with a
 * spinner — or whatever you slot in. A table being refreshed, a form being submitted, a card
 * whose data is loading: the content stays visible, dimmed by your CSS, and comes back exactly
 * as it was.
 *
 * ```html
 * <empty-tortilla-block-ui blocked label="Saving">
 *   <form>…</form>
 * </empty-tortilla-block-ui>
 * ```
 *
 * ## Not a spinner variant
 * `empty-tortilla-spinner` is the indicator; this is the lock around a region, and it composes
 * the spinner as its default indicator. The two differ in content model — a spinner has no
 * children, this one *is* its children — and in what `blocked` does to them.
 *
 * ## It announces once, from one place
 * The composed spinner would announce itself (it is a `role="status"` region), and so would a
 * live region of this component's own — two announcements for one event. The spinner is
 * rendered `aria-hidden`, so its only job here is to be seen. `label` is said by exactly one
 * of two channels, never both: when focus moves to the overlay (see "Focus"), the overlay is
 * named `label` and the focus announcement says it; otherwise a single live region mounted
 * from the start (a region that appears at the same moment as its text is frequently missed)
 * speaks it when the block begins and clears when it ends. A cover that held no focus is a
 * plain box with no role, name or `tabindex`: named as well, browse mode read "Loading" twice
 * (the region's text, then the cover's name), and a focusable cover was read as "clickable".
 * A focus move and a live message at once are both spoken by NVDA and JAWS, so the live region
 * stays quiet when focus carries the label.
 *
 * ## Focus
 * `inert` takes focus away from a control inside the region — the Save button just pressed. So
 * when the block begins with focus inside, focus is parked on the overlay (`tabindex="-1"`,
 * `role="group"` named by `label`, for as long as it holds focus) rather than lost to `<body>`,
 * and when it ends it goes back to the element that had it — unless the user has moved on to
 * something else meanwhile.
 *
 * ## Fullscreen is modal
 * With `fullscreen` the cover takes the whole viewport, so nothing behind it — inside the region
 * or not — may stay operable from the keyboard either: while blocked the overlay traps focus
 * (Tab and Shift+Tab stay on it, or cycle through controls slotted into `overlay`, such as a
 * Cancel button). Focus moves there when the block begins, from wherever it
 * was, and returns there when it ends. Escape does not end a block; the page does not scroll-lock.
 *
 * ## Slots
 * - (default) — the region
 * - `overlay` — custom overlay content, replacing the built-in spinner
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `contentClass`, `overlayClass`, `spinnerClass`
 * - **State CSS**: `[data-empty-tortilla-component-name="block-ui"][data-state="blocked"]`;
 *   dim the content with `[data-state="blocked"] [data-part="content"]`
 *
 * The outer element carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="block-ui"]` or the `empty-tortilla-block-ui` tag.
 * @part content - Wrapper around the region; `inert` and `aria-busy` while blocked
 * @part overlay - The cover, hidden while not blocked
 * @part status - The visually-hidden live region
 */
@Component({
  tag: 'empty-tortilla-block-ui',
  shadow: false,
})
export class EmptyTortillaBlockUi {
  @Element() host!: HTMLElement;

  /** Whether the region is locked. */
  @Prop({ reflect: true }) blocked: boolean = false;

  /** What is announced when the block begins, and the spinner's own label. */
  @Prop() label: string = 'Loading';

  /**
   * Cover the whole viewport rather than the region. The cover is then modal: focus is trapped
   * on the overlay while blocked, so the page behind it cannot be reached by keyboard either
   * (see the class doc).
   */
  @Prop({ reflect: true }) fullscreen: boolean = false;

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the content wrapper. */
  @Prop() contentClass?: string;

  /** CSS class(es) on the overlay. */
  @Prop() overlayClass?: string;

  /** CSS class(es) on the composed spinner (forwarded to its `outerClass`). */
  @Prop() spinnerClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements: `'polite'` (default)
   * waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  private contentEl?: HTMLElement;
  private overlayEl?: HTMLElement;
  private focusReturn = createFocusReturn();
  /** Park focus on the overlay once the render that blocks has run. */
  private parkFocus = false;
  /**
   * The overlay holds focus (parked, or the fullscreen trap's): named, a group, focusable. The
   * focus announcement then says `label`, so the live region does not (see "It announces once").
   */
  @State() private holdsFocus = false;
  /** This block began with focus moving to the overlay: the live region stays quiet throughout. */
  @State() private speaksByFocus = false;
  /** Hands focus back once the render that unblocks has run. */
  private restoreFocus?: () => void;
  private trap = createFocusTrap(() => this.overlayEl ?? null, { lockScroll: false });

  private get modal(): boolean {
    return (this.blocked ?? false) && (this.fullscreen ?? false);
  }

  /** The fullscreen trap, on while blocked; released on disconnect, restored after a move. */
  private wiring = whileConnected(() => {
    if (this.modal) this.trap.activate();
    return () => this.trap.deactivate();
  });

  componentWillLoad() {
    // Loaded blocked and fullscreen: the trap moves focus to the overlay, which says the label.
    this.speaksByFocus = this.modal;
  }

  componentDidLoad() {
    if (this.modal) this.focusReturn.capture(this.overlayEl ?? null);
    this.wiring.start();
  }

  connectedCallback() {
    this.wiring.resume();
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  @Watch('blocked')
  onBlockedChange(blocked: boolean) {
    // Read before the render that makes the content inert, while focus is still where it was.
    if (blocked) {
      const active = getActiveElement();
      const inside = !!active && !!this.contentEl && containsDeep(this.contentEl, active);
      if (inside || (this.fullscreen ?? false)) this.focusReturn.capture(this.overlayEl ?? null);
      // The fullscreen trap moves focus in itself.
      this.parkFocus = inside && !(this.fullscreen ?? false);
      this.holdsFocus = inside || (this.fullscreen ?? false);
      this.speaksByFocus = this.holdsFocus;
    } else {
      this.parkFocus = false;
      this.holdsFocus = false;
      this.speaksByFocus = false;
      this.restoreFocus = this.focusReturn.release(this.overlayEl ?? null, null);
    }
    this.wiring.restart();
  }

  @Watch('fullscreen')
  onFullscreenChange() {
    this.wiring.restart();
  }

  componentDidRender() {
    if (this.parkFocus) {
      this.parkFocus = false;
      this.overlayEl?.focus();
    }
    const restore = this.restoreFocus;
    this.restoreFocus = undefined;
    restore?.();
  }

  /** Focus left a parked overlay (a Tab out of a non-modal block): a plain cover again. */
  private handleOverlayFocusOut = (e: FocusEvent) => {
    if (this.modal) return;
    const next = e.relatedTarget as Node | null;
    if (next && this.overlayEl?.contains(next)) return;
    this.holdsFocus = false;
  };

  render() {
    const blocked = this.blocked ?? false;
    const label = this.label ?? 'Loading';
    // Which of the two channels says the label (see "It announces once").
    const focusable = blocked && (this.holdsFocus || this.modal);
    return (
      <div
        data-empty-tortilla-component-name="block-ui"
        data-state={blocked ? 'blocked' : 'default'}
        class={this.outerClass}
        // The overlay is positioned against this element. Structural, like `affix`'s.
        style={{ position: 'relative' }}
      >
        <SrStatus
          live={this.live}
          part="status"
          text={blocked && !this.speaksByFocus ? label : ''}
        />
        <div
          data-part="content"
          ref={(el) => (this.contentEl = el)}
          class={this.contentClass}
          inert={blocked ? true : undefined}
          aria-busy={blocked ? 'true' : undefined}
        >
          <slot />
        </div>
        <div
          data-part="overlay"
          ref={(el) => (this.overlayEl = el)}
          class={this.overlayClass}
          hidden={!blocked}
          // Where focus waits while the content is inert: reachable by script, never a Tab
          // stop, and named only while it holds focus.
          tabIndex={focusable ? -1 : undefined}
          role={focusable ? 'group' : undefined}
          aria-label={focusable ? label : undefined}
          onFocusout={this.handleOverlayFocusOut}
          style={{
            position: (this.fullscreen ?? false) ? 'fixed' : 'absolute',
            inset: '0',
          }}
        >
          <slot name="overlay">
            <empty-tortilla-spinner
              /* live-not-forwarded: hidden from assistive tech; this component's own region speaks, see `live` */
              aria-hidden="true"
              loadingLabel={label}
              outerClass={this.spinnerClass}
            ></empty-tortilla-spinner>
          </slot>
        </div>
      </div>
    );
  }
}
