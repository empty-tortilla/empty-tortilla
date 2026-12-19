import { Component, Element, Event, EventEmitter, Prop, Watch, h } from '@stencil/core';
import { createFocusTrap, type FocusTrap } from '../../../utils/focus-trap';
import { getActiveElement } from '../../../utils/focusable';

/**
 * `empty-tortilla-focus-trap` — keeps keyboard focus inside its children while `active`.
 *
 * ## Model
 * The trap `empty-tortilla-dialog`, `sheet` and `command-palette` use internally, as an
 * element of its own for the cases they do not cover: an
 * inline editing surface, a wizard step, a custom overlay that is not a dialog. While `active`,
 * Tab and Shift+Tab cycle within the children and focus moves to the first focusable child (or
 * the wrapper itself) on activation. On deactivation focus returns to the element that had it
 * before, unless `returnFocus` is off. `closeOnEscape` makes Escape deactivate the trap (an
 * open popover or picker inside takes its own Escape first); the component then emits
 * `emptyTortillaFocusTrapChange` with `false`, as it does for every change it makes itself.
 *
 * Body scroll is not locked by default — an inline trap is not a modal; set `lockScroll` for
 * an overlay.
 *
 * ## No box of its own (`contents`)
 * By default the trap is a wrapper element around its children. With `contents` it draws no
 * box (the element and its wrapper are `display: contents`), so the children lay out as
 * children of the trap's parent — a dialog panel's `flex flex-col` reaches the header, body
 * and footer directly — and the trap covers that parent element: Tab cycles within it, and
 * focus is held on it when nothing inside is focusable (give it `tabindex="-1"`). Use it where
 * the trap is the parent's only child, as `empty-tortilla-dialog` does.
 *
 * ## Slots
 * - (default) — the trapped content
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="focus-trap"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="focus-trap"][data-state="active"|"inactive"]`
 *
 * The outer element (the wrapper `<div>`) carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="focus-trap"]` or the `empty-tortilla-focus-trap` tag.
 */
@Component({
  tag: 'empty-tortilla-focus-trap',
  shadow: false,
})
export class EmptyTortillaFocusTrap {
  @Element() host!: HTMLElement;

  private trap!: FocusTrap;
  private panelEl?: HTMLElement;
  private previouslyFocused: HTMLElement | null = null;

  // --- Props ---

  /** Whether the trap is on. Mutable: `closeOnEscape` turns it off from inside. */
  @Prop({ mutable: true, reflect: true }) active: boolean = false;

  /** Return focus to the element that had it before activation, on deactivation. */
  @Prop() returnFocus: boolean = true;

  /** Escape deactivates the trap (after anything open inside has taken its own Escape). */
  @Prop() closeOnEscape: boolean = false;

  /** Lock `document.body` scrolling while active — for a trap that is an overlay. */
  @Prop() lockScroll: boolean = false;

  /**
   * Draw no box: the element and its wrapper are `display: contents` and the trap covers its
   * parent element, which holds focus when nothing inside is focusable. For a trap that is the
   * only child of a panel whose layout must reach the trapped children.
   */
  @Prop() contents: boolean = false;

  // --- Class props ---

  /** CSS class(es) on the wrapper `<div>`. */
  @Prop() outerClass?: string;

  // --- Events ---

  /**
   * Fires when the user turns the trap off with Escape (`closeOnEscape`), with the new state.
   * Cancelable: the trap then stays on. A write of `active` from script fires nothing.
   */
  @Event({ cancelable: true }) emptyTortillaFocusTrapChange!: EventEmitter<boolean>;

  componentWillLoad() {
    this.trap = createFocusTrap(() => this.trapRoot(), {
      lockScroll: this.lockScroll ?? false,
      onEscape: () => {
        if (!(this.closeOnEscape ?? false)) return false;
        // Asked first: turning the trap off returns focus, which a cancelled Escape must not do.
        const event = this.emptyTortillaFocusTrapChange.emit(false);
        if (!event?.defaultPrevented) this.active = false;
        return true;
      },
    });
    // A mutable prop's class-field default is not applied on the first render under mock-doc:
    // settle it here, after the trap exists (the watcher runs on the assignment).
    if (this.active === undefined) this.active = false;
    this.applyContents();
  }

  @Watch('contents')
  onContentsChange() {
    this.applyContents();
  }

  /** The element the trap covers: the wrapper, or with `contents` the parent it draws into. */
  private trapRoot(): HTMLElement | null {
    if (this.contents ?? false) return this.host.parentElement;
    return this.panelEl ?? null;
  }

  /** The host's own box: none with `contents` (the wrapper's is set in the render). */
  private applyContents() {
    if (this.contents ?? false) this.host.style.display = 'contents';
    else if (this.host.style.display === 'contents') this.host.style.removeProperty('display');
  }

  componentDidLoad() {
    if (this.active) this.engage();
  }

  connectedCallback() {
    // Re-parented while active (a keyed re-sort, a teleport, reorder moving the item that holds
    // it): disconnectedCallback released the trap, and componentDidLoad does not run again —
    // re-engage so `active` keeps meaning what it says. Before the first load `trap` is unset.
    if (this.trap && this.active) this.engage();
  }

  disconnectedCallback() {
    // componentWillLoad has created the trap by the time this can run.
    const wasActive = !!this.trap?.active;
    this.trap?.deactivate();
    if (!wasActive) return;
    // Removed while active (a framework unmount): focus inside went to <body>, so it goes back
    // to where it was before the trap took it. A move reconnects before this runs and keeps it.
    queueMicrotask(() => {
      const back = this.previouslyFocused;
      if (this.host.isConnected || !back) return;
      this.previouslyFocused = null;
      if ((this.returnFocus ?? true) && back.isConnected && getActiveElement() === document.body)
        back.focus();
    });
  }

  @Watch('active')
  onActiveChange(active: boolean) {
    if (!this.trap) return; // settled in componentWillLoad before the trap exists
    if (active) this.engage();
    else this.release();
  }

  @Watch('lockScroll')
  onLockScrollChange() {
    // The option is read at creation; rebuild the trap with the new setting.
    const wasActive = this.trap.active;
    this.trap.deactivate();
    this.componentWillLoad();
    if (wasActive) this.trap.activate();
  }

  private engage() {
    if (this.trap.active) return;
    // A re-engage after a move keeps the element that had focus before the first activation.
    this.previouslyFocused ??= getActiveElement();
    this.trap.activate();
  }

  private release() {
    if (!this.trap.active) {
      this.previouslyFocused = null;
      return;
    }
    this.trap.deactivate();
    const back = this.previouslyFocused;
    this.previouslyFocused = null;
    if ((this.returnFocus ?? true) && back && back.isConnected) back.focus();
  }

  render() {
    const contents = this.contents ?? false;
    return (
      <div
        data-empty-tortilla-component-name="focus-trap"
        data-state={this.active ? 'active' : 'inactive'}
        class={this.outerClass}
        style={contents ? { display: 'contents' } : undefined}
        // Focusable itself, so a trap with no focusable child still has somewhere to hold
        // focus; not in the tab order when inactive. With `contents` the parent holds it.
        tabIndex={this.active && !contents ? -1 : undefined}
        ref={(el) => (this.panelEl = el as HTMLElement)}
      >
        <slot />
      </div>
    );
  }
}
