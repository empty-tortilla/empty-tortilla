import { Component, Element, Event, EventEmitter, Prop, State, h } from '@stencil/core';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import { hasDefaultSlotContent } from '../../../utils/slots';
import { uniqueId } from '../../../utils/id';

/**
 * `empty-tortilla-skip-nav` — the "skip to content" link a keyboard user meets first on a page.
 *
 * ## Model
 * A composed `empty-tortilla-link` whose `href` is the fragment of `target` (a selector,
 * default `main`). Activating it lets the browser jump to the fragment *and* moves keyboard
 * focus onto the target: a landmark or heading is not focusable on its own, so the component
 * gives it `tabindex="-1"` (marked `data-skip-target`) before focusing it — without that, the
 * next Tab press would start again from the top of the page, which is the bug this pattern
 * exists to prevent. `emptyTortillaSkipNavSkip` reports the target that received focus.
 *
 * With `hideUntilFocus` (the default) the link sits off-screen through the clip-rect recipe
 * until it, or anything inside it, has focus — the classic skip link. Set it to `false` for a
 * link that is always visible; where and how it appears when focused is the stylesheet's,
 * from `data-state="hidden|visible"`.
 *
 * ## Slots
 * - (default) — the link text; falls back to the `label` prop
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `linkClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="skip-nav"]`, `[data-part="link"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="skip-nav"][data-state="hidden"|"visible"]`
 *
 * The outer element (outer `<div>`) carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="skip-nav"]` or the `empty-tortilla-skip-nav` tag.
 * @part link - The composed `empty-tortilla-link` (its `<a>` is one level deeper)
 */
@Component({
  tag: 'empty-tortilla-skip-nav',
  shadow: false,
})
export class EmptyTortillaSkipNav {
  @Element() host!: HTMLElement;

  // --- Props ---

  /**
   * Where the skip lands: a CSS selector for the content landmark. Defaults to `main`. The
   * element gets an `id` if it has none, so the link has a fragment to point at.
   */
  @Prop() target: string = 'main';

  /** Link text fallback. */
  @Prop() label: string = 'Skip to content';

  /** Keep the link off-screen until it has focus (the classic skip link). */
  @Prop() hideUntilFocus: boolean = true;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the composed link's `<a>`. */
  @Prop() linkClass?: string;

  // --- Events ---

  /** Fires after the target received focus. Payload: the target element. */
  @Event() emptyTortillaSkipNavSkip!: EventEmitter<HTMLElement>;

  @State() private focused = false;
  @State() private targetId?: string;
  /** Real slotted content, ignoring blank text and comments (see `hasDefaultSlotContent`). */
  @State() private hasSlottedContent = false;

  componentWillLoad() {
    this.focused = false;
    this.hasSlottedContent = hasDefaultSlotContent(this.host);
    this.targetId = this.resolveTarget()?.id;
  }

  componentDidLoad() {
    // The target may render after this component (it usually does: a skip link is the first
    // thing in the body). Resolve again once the page has settled.
    if (!this.targetId) {
      const el = this.resolveTarget();
      if (el) this.targetId = el.id;
    }
  }

  private resolveTarget(): HTMLElement | null {
    if (typeof document === 'undefined') return null;
    const selector = this.target ?? 'main';
    let el: HTMLElement | null;
    try {
      el = document.querySelector<HTMLElement>(selector);
    } catch {
      return null;
    }
    if (!el) return null;
    if (!el.id) el.id = `empty-tortilla-skip-target-${uniqueId().slice(0, 8)}`;
    return el;
  }

  private handleClick = (e: CustomEvent<MouseEvent>) => {
    const el = this.resolveTarget();
    if (!el) return;
    // The jump is done here, not by the browser's fragment navigation, which in Chromium and
    // Firefox moves focus to the fragment target's *starting point* and undoes the focus set
    // below; the URL still gets the fragment, without a navigation.
    e.detail?.preventDefault?.();
    this.targetId = el.id;
    // A landmark or heading is not focusable; make it so, once, and remember why.
    if (!el.hasAttribute('tabindex')) {
      el.setAttribute('tabindex', '-1');
      el.setAttribute('data-skip-target', 'true');
    }
    el.focus();
    if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'start' });
    if (typeof history !== 'undefined' && typeof history.replaceState === 'function') {
      history.replaceState(history.state, '', `#${el.id}`);
    }
    this.emptyTortillaSkipNavSkip.emit(el);
  };

  private handleFocusIn = () => {
    this.focused = true;
  };

  private handleFocusOut = () => {
    this.focused = false;
  };

  render() {
    const hidden = (this.hideUntilFocus ?? true) && !this.focused;
    return (
      <div
        data-empty-tortilla-component-name="skip-nav"
        data-state={hidden ? 'hidden' : 'visible'}
        class={this.outerClass}
        // The clip-rect recipe, not `display: none`: the link must stay in the tab order.
        style={hidden ? SR_ONLY_STYLE : undefined}
        onFocusin={this.handleFocusIn}
        onFocusout={this.handleFocusOut}
      >
        <empty-tortilla-link
          data-part="link"
          href={this.targetId ? `#${this.targetId}` : `#`}
          label={this.label ?? 'Skip to content'}
          outerClass={this.linkClass}
          onEmptyTortillaLinkClick={this.handleClick}
        >
          {/* Only a real slot when there is slotted content: an empty slot placeholder would
              count as content for the composed link and hide its label fallback. */}
          {this.hasSlottedContent ? <slot /> : null}
        </empty-tortilla-link>
      </div>
    );
  }
}
