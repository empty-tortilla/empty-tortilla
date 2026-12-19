import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import { hasDefaultSlotContent } from '../../../utils/slots';
import { prefersReducedMotion } from '../../../utils/reduced-motion';
import { whileConnected } from '../../../utils/while-connected';
import { adoptHostAria } from '../../../utils/form-control';
import { resolveDirection } from '../../../utils/direction';
import {
  containsDeep,
  getActiveElement,
  getFocusableElements,
  isTabbable,
} from '../../../utils/focusable';

/**
 * The corner the button is pinned to. The inline side is logical: `end` is the right in a
 * left-to-right page and the left in a right-to-left one.
 */
export type FabPosition = 'bottom-end' | 'bottom-start' | 'top-end' | 'top-start';

// Not `instanceof Window`: mock-doc has no `Window` global, and a spec would throw on it.
const isWindow = (el: unknown): el is Window => typeof window !== 'undefined' && el === window;

/**
 * `empty-tortilla-fab` — a floating action button pinned to a screen corner.
 *
 * The corner is logical (`bottom-end` by default): in a right-to-left page the button sits at
 * the bottom left.
 *
 * A thin preset over `empty-tortilla-button`: composes it entirely for the real
 * `<button>`/focus/click/disabled behavior, and applies `position: fixed` plus a
 * corner + offset as the only thing it owns on top. No default visual styling
 * (size/color/shadow/shape) is applied — headless, like every other component
 * here — style the button itself via `outerClass`.
 *
 * FABs are almost always icon-only, so an accessible name is essential — set
 * `ariaLabel` (or slot in visible text) since there's rarely visible label text.
 *
 * ```html
 * <empty-tortilla-fab aria-label="Compose" outer-class="w-14 h-14 rounded-full bg-indigo-600 text-white shadow-lg">
 *   <empty-tortilla-icon icon="lucide:plus"></empty-tortilla-icon>
 * </empty-tortilla-fab>
 * ```
 *
 * ## Scroll to top
 * A "back to top" button is this component with two more props, not a component of its own:
 * `revealAfter` keeps it hidden (`hidden` on the host, so it is out of the tab order too) until
 * the scroll container has scrolled that many pixels, and `scrollAction="top"` makes a click scroll
 * that container back — smoothly, unless the reader prefers reduced motion. The container is
 * the viewport unless `scrollTarget` names another one. `emptyTortillaFabClick` still fires.
 *
 * When the button hides while it has focus (a keyboard user pressed it and the container
 * scrolled back above `revealAfter`), focus moves to the start of that container instead of
 * dropping to `<body>`: a `scrollTarget` element takes it itself (with `tabindex="-1"` while it
 * holds it), the viewport hands it to the page's first Tab stop — so the next Tab continues
 * from the top, not from wherever the button sits in the document.
 *
 * ```html
 * <empty-tortilla-fab aria-label="Back to top" reveal-after="300" scroll-action="top">↑</empty-tortilla-fab>
 * ```
 *
 * ## Slots
 * - (default) — button content; falls back to the `label` prop
 * - `start-icon` / `end-icon` — forwarded to the inner button's identically-named slots
 *
 * ## Styling
 * `outerClass`/`labelClass`/`startIconClass`/`endIconClass` forward straight to the
 * inner `empty-tortilla-button`'s identically-named prop — that's where size,
 * color, shape, and shadow belong. This component's own contribution is purely
 * positional (`position`/`offset` props, applied as inline `position: fixed` +
 * inset styles, since that's structural, not decorative — same convention as
 * `empty-tortilla-tooltip`'s own bubble positioning). The offset is added to the matching
 * `env(safe-area-inset-*)`, so the button clears a phone's notch and home indicator.
 *
 * - **State CSS**: with `revealAfter`, the host carries `data-state="visible"|"hidden"`
 *
 * The component renders an `empty-tortilla-button` and no wrapper of its own, so its outer
 * element is the host itself, which carries no `data-part`. Select it with
 * `[data-empty-tortilla-component-name="fab"]` or the `empty-tortilla-fab` tag.
 */
@Component({
  tag: 'empty-tortilla-fab',
  shadow: false,
})
export class EmptyTortillaFab {
  @Element() host!: HTMLElement;

  // --- Content ---

  /** Fallback content (use the default slot for rich content, e.g. an icon). */
  @Prop() label?: string;

  // --- Positioning ---

  /**
   * Which screen corner the button is pinned to: `start` and `end` follow the page direction
   * (`bottom-end` is the bottom right in a left-to-right page, the bottom left in a
   * right-to-left one).
   */
  @Prop() position: FabPosition = 'bottom-end';

  /** Distance from the edges. Accepts any CSS length value or a plain number (treated as px). */
  @Prop() offset: string | number = 24;

  // --- Scroll behaviour ---

  /**
   * Pixels the scroll container must have scrolled before the button shows. Unset, the button
   * is always shown. See the class doc's "Scroll to top".
   */
  @Prop() revealAfter?: number;

  /** Built-in click action: scroll the container to its start or end. */
  @Prop() scrollAction?: 'top' | 'bottom';

  /** Selector for the scroll container watched and scrolled. Empty means the viewport. */
  @Prop() scrollTarget?: string;

  // --- State ---

  /** Disables the button. */
  @Prop({ reflect: true }) disabled?: boolean;

  @State() private revealed = true;

  private scrollEl: HTMLElement | Window | null = null;
  private scrollFrame: number | null = null;

  // --- Accessibility ---

  /**
   * Accessible label — set this (or slot in visible text) since FABs are usually icon-only. A
   * host `aria-label` moves here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the button. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  // --- Class props (forwarded) ---

  /** CSS class(es) on the inner button's own root `<button>` (forwarded) — size/color/shape/shadow go here. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the label `<span>` (forwarded). */
  @Prop() labelClass?: string;

  /** CSS class(es) on the start-icon wrapper `<span>` (forwarded). */
  @Prop() startIconClass?: string;

  /** CSS class(es) on the end-icon wrapper `<span>` (forwarded). */
  @Prop() endIconClass?: string;

  // --- Events ---

  /** Fires when the button is clicked (not fired when disabled). */
  @Event() emptyTortillaFabClick!: EventEmitter<MouseEvent>;

  /**
   * Whether the consumer put real content in the default slot. Resolved here rather than
   * left to a `<slot>` with JSX fallback children: Stencil's light-DOM polyfill counts *any* child node
   * as assigned content — a whitespace text node or an HTML comment included — and hides the
   * `<slot-fb>` fallback when it finds one, so pretty-printed markup with the closing tag on
   * its own line would silently render nothing. `hasDefaultSlotContent` ignores blank text
   * and comments. (Browser-only: mock-doc does not reproduce it.)
   */
  @State() private hasSlottedContent = false;

  componentWillLoad() {
    this.hasSlottedContent = hasDefaultSlotContent(this.host);
    // This component's own render() root is a composed <empty-tortilla-button>
    // (see render() below) rather than an element of its own, so "its own root"
    // is the host itself — written imperatively (not via <Host> JSX, which
    // throws in mock-doc for shadow:false), same convention as alert-dialog.
    this.host.setAttribute('data-empty-tortilla-component-name', 'fab');

    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  @Watch('revealAfter')
  @Watch('scrollTarget')
  onScrollConfigChange() {
    this.wiring.restart();
  }

  componentDidLoad() {
    this.wiring.start();
  }

  connectedCallback() {
    // After a DOM move the scroll watcher comes back.
    this.wiring.resume();
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  /** The scroll watcher; re-attached after a DOM move. */
  private wiring = whileConnected(() => {
    this.watchScroll();
    return () => this.unwatchScroll();
  });

  private resolveScrollTarget(): HTMLElement | Window | null {
    if (typeof window === 'undefined') return null;
    if (!this.scrollTarget) return window;
    return document.querySelector<HTMLElement>(this.scrollTarget);
  }

  private watchScroll() {
    this.unwatchScroll();
    if (this.revealAfter === undefined || this.revealAfter === null) {
      this.revealed = true;
      return;
    }
    this.scrollEl = this.resolveScrollTarget();
    if (!this.scrollEl) return;
    this.scrollEl.addEventListener('scroll', this.handleScroll, { passive: true });
    this.updateRevealed();
  }

  private unwatchScroll() {
    this.scrollEl?.removeEventListener('scroll', this.handleScroll);
    this.scrollEl = null;
    if (this.scrollFrame !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.scrollFrame);
    }
    this.scrollFrame = null;
  }

  private scrollPosition(): number {
    const el = this.scrollEl;
    if (!el) return 0;
    return isWindow(el) ? el.scrollY : el.scrollTop;
  }

  // One read per frame, however fast the scroll events come.
  private handleScroll = () => {
    if (this.scrollFrame !== null) return;
    if (typeof requestAnimationFrame !== 'function') {
      this.updateRevealed();
      return;
    }
    this.scrollFrame = requestAnimationFrame(() => {
      this.scrollFrame = null;
      this.updateRevealed();
    });
  };

  private updateRevealed() {
    const threshold = this.revealAfter ?? 0;
    const revealed = this.scrollPosition() > threshold;
    if (this.revealed && !revealed) this.releaseFocusBeforeHiding();
    this.revealed = revealed;
  }

  /**
   * About to hide while focused: hand focus to the start of the scroll container so it is not
   * lost to `<body>` (whose sequential-navigation point would still be this button's place).
   */
  private releaseFocusBeforeHiding() {
    if (typeof document === 'undefined') return;
    if (!containsDeep(this.host, getActiveElement())) return;
    const el = this.scrollEl;
    if (!el) return;
    if (!isWindow(el)) {
      if (!el.hasAttribute('tabindex')) {
        el.setAttribute('tabindex', '-1');
        el.addEventListener('blur', () => el.removeAttribute('tabindex'), { once: true });
      }
      el.focus({ preventScroll: true });
      return;
    }
    const first = getFocusableElements(document.body).find(
      (t) => !this.host.contains(t) && isTabbable(t),
    );
    first?.focus({ preventScroll: true });
  }

  private performScroll() {
    const el = this.scrollEl ?? this.resolveScrollTarget();
    if (!el || !this.scrollAction) return;
    const end = isWindow(el) ? document.documentElement.scrollHeight : el.scrollHeight;
    const top = this.scrollAction === 'bottom' ? end : 0;
    const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';
    if (typeof el.scrollTo === 'function') el.scrollTo({ top, behavior });
    else if (!isWindow(el)) el.scrollTop = top;
  }

  private handleClick = (e: CustomEvent<MouseEvent>) => {
    e.stopPropagation();
    this.emptyTortillaFabClick.emit(e.detail);
    if (this.scrollAction) this.performScroll();
  };

  private positionStyle(): Record<string, string> {
    const offset = typeof this.offset === 'number' ? `${this.offset}px` : (this.offset ?? '24px');
    const position = this.position || 'bottom-end';
    const [vertical, inline] = position.split('-') as ['top' | 'bottom', 'start' | 'end'];
    // The safe-area insets are physical, so the logical side is resolved to one here.
    const rtl = resolveDirection(this.host) === 'rtl';
    const horizontal = (inline === 'start') !== rtl ? 'left' : 'right';

    // The offset is measured from the safe area, not the screen edge: on a notched phone (a
    // page with `viewport-fit=cover`) the button stays clear of the home indicator and rounded
    // corners. `env()` is 0 everywhere else, so the offset reads as before.
    return {
      position: 'fixed',
      [vertical]: `calc(${offset} + env(safe-area-inset-${vertical}, 0px))`,
      [horizontal]: `calc(${offset} + env(safe-area-inset-${horizontal}, 0px))`,
    };
  }

  render() {
    const watching = this.revealAfter !== undefined && this.revealAfter !== null;
    const revealed = !watching || this.revealed;
    // The host is the outer element (see componentWillLoad); `hidden` on it takes the button
    // out of the tab order as well as off the screen.
    // Not `toggleAttribute`: mock-doc does not implement it.
    if (revealed) this.host.removeAttribute('hidden');
    else this.host.setAttribute('hidden', '');
    if (watching) this.host.setAttribute('data-state', revealed ? 'visible' : 'hidden');
    else this.host.removeAttribute('data-state');
    return (
      <empty-tortilla-button
        style={this.positionStyle()}
        outerClass={this.outerClass}
        labelClass={this.labelClass}
        startIconClass={this.startIconClass}
        endIconClass={this.endIconClass}
        disabled={this.disabled}
        ariaLabel={this.ariaLabel ?? undefined}
        ariaLabelledby={this.ariaLabelledby}
        onEmptyTortillaButtonClick={this.handleClick}
      >
        <slot name="start-icon" slot="start-icon" />
        {this.hasSlottedContent ? <slot /> : this.label}
        <slot name="end-icon" slot="end-icon" />
      </empty-tortilla-button>
    );
  }
}
