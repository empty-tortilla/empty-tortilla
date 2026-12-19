import { Component, Element, Prop, Watch, h } from '@stencil/core';
import { inlineArrowKeys } from '../../../utils/direction';
import { FOCUSABLE_SELECTOR, isRendered } from '../../../utils/focusable';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { hasModifier } from '../../../utils/keys';
import { whileConnected } from '../../../utils/while-connected';
import { applyRovingTabindex, nextRovingIndex } from '../../../utils/roving-focus';
import { adoptHostAria } from '../../../utils/form-control';

// The roving tabindex writes `-1` onto every control but one, and the shared selector excludes
// exactly those — so a toolbar has to keep finding the controls it demoted.
const ITEM_SELECTOR = `${FOCUSABLE_SELECTOR},[tabindex="-1"]`;

// A popup a control opens inside the toolbar (a dropdown's menu, a listbox, a dialog) runs its
// own keyboard; its items are never toolbar stops.
const POPUP_SELECTOR = '[role="menu"],[role="listbox"],[role="dialog"],[role="tooltip"],[popover]';

// Inputs whose arrow keys edit text or pick within their own group: the toolbar leaves every
// key to them. A range is not one of them: see "Sliders" in the component doc.
// A slider handles its arrows on itself (a native range, `empty-tortilla-slider`'s input, a
// `role="slider"` dial), before a bubbling listener here could run.
const SLIDER_SELECTOR = 'input[type="range"],[role="slider"]';

const KEEPS_ARROWS =
  'input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="range"]):not([type="image"]),textarea,[contenteditable="true"],[contenteditable=""]';

/**
 * `empty-tortilla-toolbar` — a labelled `role="toolbar"` that is one Tab stop.
 *
 * Put controls in it. The toolbar takes one place in the Tab order and the arrow keys move
 * between the controls inside (`Home`/`End` to the edges, wrapping) — the APG toolbar pattern.
 * Which arrows depends on `orientation`; a horizontal toolbar mirrors under RTL.
 *
 * ```html
 * <empty-tortilla-toolbar aria-label="Formatting">
 *   <button>Bold</button>
 *   <button>Italic</button>
 * </empty-tortilla-toolbar>
 * ```
 *
 * ## What counts as a control
 * Any focusable descendant — a native `<button>`, `<a href>`, `<input>`, a `[tabindex]`, or the
 * real `<button>` inside a composed `empty-tortilla-button` — at any depth (wrapper rows and
 * layout divs are fine), discovered on load and whenever the children change. A natively
 * disabled control is skipped, never focused. One marked `aria-disabled="true"` stays a stop
 * (the APG toolbar keeps disabled controls focusable), so an `empty-tortilla-button` with
 * `focusableWhenDisabled` can be found and its `disabledReason` heard; the control itself
 * blocks its activation. A control that is not rendered is skipped too — `display: none` or
 * `visibility: hidden` through the consumer's CSS (a responsive `hidden md:inline-flex`): it
 * never holds the Tab stop, and a breakpoint that hides or shows controls moves the stop to a
 * shown one. The items of a popup a control opens inside the toolbar
 * (a `dropdown-menu`'s menu, a listbox, a dialog) are not toolbar stops: the popup keeps its
 * own keyboard. The toolbar does nothing to the controls' own behaviour: `Enter`/`Space` still
 * activate, a text field still takes typing (every arrow key is left to a text input, a
 * textarea, an editable region and a radio).
 *
 * ## Sliders
 * A slider (`<input type="range">`, e.g. the one inside `empty-tortilla-slider`) is a stop like
 * any other and never traps focus: the arrows along the toolbar's axis and `Home`/`End` move
 * to the neighbouring controls, while the other arrows and `PageUp`/`PageDown` change its
 * value. In a horizontal toolbar that is `ArrowUp`/`ArrowDown` for the value; in a vertical
 * one `ArrowLeft`/`ArrowRight`. Say so next to the toolbar when it holds a slider.
 *
 * ## Slots
 * - (default) — the controls
 *
 * ## Styling
 * - **Tailwind**: `outerClass`
 * - **State CSS**: `[data-empty-tortilla-component-name="toolbar"][data-orientation="vertical"]`
 *
 * The outer element carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="toolbar"]` or the `empty-tortilla-toolbar` tag.
 */
@Component({
  tag: 'empty-tortilla-toolbar',
  shadow: false,
})
export class EmptyTortillaToolbar {
  @Element() host!: HTMLElement;

  /**
   * Accessible name for the toolbar. Required unless `ariaLabelledby` names it. A host
   * `aria-label` moves here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** The same name as `ariaLabel`, which wins when both are set. */
  @Prop() label?: string;

  /** Id(s) of the element(s) that name the toolbar. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Axis the controls run along — decides which arrow keys move between them. */
  @Prop({ reflect: true }) orientation: 'horizontal' | 'vertical' = 'horizontal';

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;

  private activeIndex = 0;
  /** The control that holds the stop, so a control appearing before it does not shift the stop. */
  private activeEl?: HTMLElement;
  private rootEl?: HTMLElement;
  /**
   * The control observer; re-attached after a DOM move. A control appended to the host after
   * load is adopted into the `role="toolbar"` box first, where the arrow keys are handled.
   */
  private wiring = whileConnected(() => {
    const stopObserving = observeChildren(
      this.host,
      () => {
        adoptStrays(this.host, this.rootEl);
        this.syncTabindex();
      },
      {
        subtree: true,
        attributeFilter: ['disabled', 'aria-disabled', 'hidden'],
      },
    );
    // A control shown or hidden by CSS (a media query, a class toggled elsewhere) changes no
    // attribute here; its box does — from nothing to a size, or back.
    this.resizeObserver =
      typeof ResizeObserver === 'undefined'
        ? undefined
        : new ResizeObserver(() => this.syncTabindex());
    this.watchSizes();
    return () => {
      stopObserving();
      this.resizeObserver?.disconnect();
      this.resizeObserver = undefined;
      this.sized.clear();
    };
  });
  private resizeObserver?: ResizeObserver;
  /** The controls `resizeObserver` watches, so only new ones are added (each add reports once). */
  private sized = new Set<Element>();

  @Watch('orientation')
  onOrientationChange() {
    this.syncTabindex();
  }

  componentWillLoad() {
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  connectedCallback() {
    // Registered by hand: Stencil maps `onKeyDownCapture` to an event named `keyDown`.
    this.host.addEventListener('keydown', this.handleKeyDownCapture, true);
    if (this.wiring.resume()) this.syncTabindex();
  }

  componentDidLoad() {
    this.syncTabindex();
    this.wiring.start();
  }

  disconnectedCallback() {
    this.host.removeEventListener('keydown', this.handleKeyDownCapture, true);
    this.wiring.stop();
  }

  /** Every control, rendered or not. */
  private candidates(): HTMLElement[] {
    return Array.from(this.host.querySelectorAll<HTMLElement>(ITEM_SELECTOR)).filter(
      (el) =>
        !el.closest('[hidden]') &&
        !el.closest('[aria-hidden="true"]') &&
        !this.inPopup(el) &&
        // A control's own focusable insides (a button inside a composed wrapper) are one
        // stop, not two: keep the innermost focusable, drop any ancestor that is also listed.
        !el.querySelector(ITEM_SELECTOR),
    );
  }

  /** The toolbar stops: the controls that are rendered. */
  private items(): HTMLElement[] {
    return this.candidates().filter((el) => isRendered(el));
  }

  private watchSizes() {
    const ro = this.resizeObserver;
    if (!ro) return;
    const now = new Set<Element>(this.candidates());
    this.sized.forEach((el) => {
      if (now.has(el)) return;
      ro.unobserve(el);
      this.sized.delete(el);
    });
    now.forEach((el) => {
      if (this.sized.has(el)) return;
      ro.observe(el);
      this.sized.add(el);
    });
  }

  // Only popups between the control and this toolbar count: a toolbar may itself sit inside a
  // dialog, and that must not hide every control.
  private inPopup(el: HTMLElement): boolean {
    for (let node = el.parentElement; node && node !== this.host; node = node.parentElement) {
      if (node.matches(POPUP_SELECTOR)) return true;
    }
    return false;
  }

  /**
   * Whether a control can hold the stop: anything but a natively disabled one. An
   * `aria-disabled` control stays reachable; it blocks its own activation.
   */
  private enabled(el: HTMLElement): boolean {
    return !el.hasAttribute('disabled');
  }

  private syncTabindex() {
    this.watchSizes();
    const items = this.items();
    const kept = this.activeEl ? items.indexOf(this.activeEl) : -1;
    if (kept !== -1) this.activeIndex = kept;
    else if (this.activeIndex >= items.length) this.activeIndex = 0;
    applyRovingTabindex(items, this.activeIndex, (el) => this.enabled(el));
  }

  // The control that was focused last is the one Tab returns to.
  private handleFocusIn = (e: FocusEvent) => {
    const items = this.items();
    const index = items.findIndex((el) => el === e.target || el.contains(e.target as Node));
    if (index === -1) return;
    this.activeIndex = index;
    this.activeEl = items[index];
    applyRovingTabindex(items, index, (el) => this.enabled(el));
  };

  // A slider's own handler runs on the slider, before the bubbling one below, and would take
  // every arrow. So on a slider the toolbar claims its navigation keys first, in the capture
  // phase, and stops them there; the other arrows and the Page keys reach the slider.
  private handleKeyDownCapture = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    if (!target.closest(SLIDER_SELECTOR)) return;
    if (this.navigate(e)) e.stopPropagation();
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    // Sliders were settled in the capture phase.
    if (target.closest(SLIDER_SELECTOR)) return;
    // Inside a text control the arrows move the caret; the toolbar stays out of it.
    if (target.closest(KEEPS_ARROWS)) return;
    this.navigate(e);
  };

  // Moves focus for the axis arrows and Home/End; `true` when it did.
  private navigate(e: KeyboardEvent): boolean {
    // A modified arrow is the browser's (Alt+ArrowLeft is Back) or the control's own.
    if (hasModifier(e)) return false;
    const target = e.target as HTMLElement;
    const enabled = this.items().filter((el) => this.enabled(el));
    const current = enabled.findIndex((el) => el === target || el.contains(target));
    if (current === -1) return false;
    const keys = inlineArrowKeys(this.host, this.orientation ?? 'horizontal');
    const next = nextRovingIndex(current, e.key, enabled.length, keys);
    if (next === null) return false;
    e.preventDefault();
    enabled[next].focus();
    return true;
  }

  render() {
    return (
      <div
        ref={(el) => (this.rootEl = el)}
        data-empty-tortilla-component-name="toolbar"
        role="toolbar"
        aria-label={this.ariaLabelledby ? undefined : (this.ariaLabel ?? this.label)}
        aria-labelledby={this.ariaLabelledby}
        aria-orientation={this.orientation === 'vertical' ? 'vertical' : undefined}
        data-orientation={this.orientation ?? 'horizontal'}
        class={this.outerClass}
        onFocusin={this.handleFocusIn}
        onKeyDown={this.handleKeyDown}
      >
        <slot />
      </div>
    );
  }
}
