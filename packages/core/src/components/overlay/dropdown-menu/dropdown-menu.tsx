import type { ReferenceElement } from '../../../utils/floating';
import {
  Component,
  Element,
  Event,
  EventEmitter,
  Listen,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import { hasSlotContent } from '../../../utils/slots';
import { findFocusableTarget } from '../../../utils/focusable';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { isOwnEvent } from '../../../utils/shield-events';
import { whileConnected } from '../../../utils/while-connected';
import type { Placement } from '../../../utils/floating';
import { uniqueId } from '../../../utils/id';

type MenuEl = HTMLElement & {
  focusFirst?: () => Promise<void>;
  focusLast?: () => Promise<void>;
};

/**
 * `empty-tortilla-dropdown-menu` — a menu button: a trigger that opens a floating
 * `empty-tortilla-menu` of actions. What "Dropdown" or "DropdownMenu" means in Radix, shadcn,
 * Base UI, Ark and Ant.
 *
 * ## Composition
 * `empty-tortilla-popover` (positioning, outside-click and Escape dismissal, focus return)
 * around `empty-tortilla-menu` (roving focus, Home/End, type-ahead). This component adds the
 * menu-button glue the APG asks for: `aria-haspopup="menu"` on the trigger (the built-in one
 * or the real focusable of a slotted one), `ArrowDown` opening with focus on the first item and
 * `ArrowUp` on the last, closing on selection and on tabbing away.
 *
 * ## Manual mode (`openOn="manual"`)
 * For a menu that is not a menu button: the composer drives `open` (or `show()`/`hide()`) and
 * says where the menu floats with `anchor` — a point, so the panel sits flush against it (no
 * offset). No built-in trigger is rendered and none is wired: no `aria-haspopup`, no
 * `aria-expanded`, no id plumbing, no `ArrowDown` opening; a slotted `trigger` is rendered
 * as is. Opening still focuses the first item, and selection, Escape, an outside click and
 * tabbing away still close it. `empty-tortilla-context-menu` is this mode at the pointer.
 *
 * ## Disabled
 * `disabled` disables the built-in trigger, and keeps a custom one from opening the menu: its
 * clicks and keys are ignored, `show()` does nothing, and its real focusable element carries
 * `aria-disabled="true"` (it stays focusable, so a screen reader still finds it).
 *
 * ## Slots
 * - `trigger` — a custom trigger element, replacing the built-in `<button>` entirely (use it
 *   when the trigger must be something else — a draggable handle, an icon button of your own).
 *   A trigger a framework swaps for a new element is given the menu-button ARIA again.
 * - (default) — `empty-tortilla-menu-item` elements
 *
 * ## Styling
 * - **Tailwind**: use `triggerButtonClass`, `panelClass`, `menuClass`, `itemClass`
 * - **CSS**: target `[data-part="trigger-button"]` (the built-in button; the composed popover's
 *   own `[data-part="trigger"]` wraps it), `[data-part="panel"]` and the menu's
 *   `[data-empty-tortilla-component-name="menu"]`
 * - **State CSS**: `[data-part="panel"][data-state="open"|"closed"]`
 *
 * The outer element (the composed popover's root) carries no `data-part`; the host itself
 * carries `data-empty-tortilla-component-name="dropdown-menu"` and `data-state="open"|"closed"`.
 * @part trigger-button - The built-in trigger `<button>` (absent when a `trigger` slot is given)
 */
@Component({
  tag: 'empty-tortilla-dropdown-menu',
  shadow: false,
})
export class EmptyTortillaDropdownMenu {
  @Element() host!: HTMLElement;

  private _id!: string;
  private _hasCustomTrigger = false;
  private _pendingFocus: 'first' | 'last' | null = null;

  /** The id the menu is named by when the trigger is a consumer's own element. */
  @State() private _customTriggerId?: string;

  // --- Props ---

  /** Whether the menu is open. Set it to open or close the menu; it follows the user too. */
  @Prop({ mutable: true, reflect: true }) open: boolean = false;

  /** Whether the menu starts open, when `open` is not set. */
  @Prop() defaultOpen?: boolean;

  /** Text of the built-in trigger button. */
  @Prop() label?: string;

  /** Accessible name for the built-in trigger, when its visible text is not one (an icon). */
  @Prop() triggerAriaLabel?: string;

  /** Accessible name for the menu. Defaults to naming it by the trigger (built-in or slotted). */
  @Prop() menuLabel?: string;

  /** Disables the trigger, the built-in one or a custom one: the menu cannot be opened. */
  @Prop({ reflect: true }) disabled?: boolean;

  /**
   * What opens the menu: `click` (the default) is the menu button above; `manual` renders and
   * wires no trigger — the composer opens it at an `anchor`. See the class doc.
   */
  @Prop() openOn: 'click' | 'manual' = 'click';

  /** Where the menu floats relative to the trigger. */
  @Prop() placement: Placement = 'bottom-start';

  /** Close after an item is activated. */
  @Prop() closeOnSelect: boolean = true;

  /**
   * Where focus goes when the menu opens from a click or from `show()` being preceded by
   * nothing: `first` (the APG menu-button default) moves it to the first item; `none` leaves
   * it on the trigger — what a menubar wants, where a click opens without moving focus and
   * the arrow keys do. `ArrowDown`/`ArrowUp` on the trigger always focus the first/last item.
   */
  @Prop() focusOnOpen: 'first' | 'none' = 'first';

  /** Inline `z-index` for the floating panel — see `empty-tortilla-popover`'s `zIndex`. */
  @Prop() zIndex?: number;

  /**
   * CSS positioning strategy for the panel — see `empty-tortilla-popover`'s `strategy`. Use
   * `fixed` when the trigger sits inside an `overflow: hidden`/`auto` ancestor (a table
   * wrapper, say) that would otherwise clip the menu.
   */
  @Prop() strategy?: 'absolute' | 'fixed';

  /** When `true`, sets `data-no-animation` on the panel so transitions can be skipped. */
  @Prop({ reflect: true }) disableAnimations?: boolean;

  // --- Class props ---

  /** CSS class(es) on the composed popover's root. */
  /**
   * What the menu floats from when that is not the trigger's own box — a selector, an element
   * or a floating-ui virtual element, passed to the composed popover. A `position: fixed`
   * trigger such as `empty-tortilla-fab` has no box in flow, so a speed dial anchors the menu
   * to the FAB's button instead (`anchor="#dial button"`).
   */
  @Prop() anchor?: string | ReferenceElement;

  @Prop() outerClass?: string;

  /** CSS class(es) on the built-in trigger `<button>` (`trigger-button` part). */
  @Prop() triggerButtonClass?: string;

  /** CSS class(es) on the floating panel. */
  @Prop() panelClass?: string;

  /** CSS class(es) on the menu. */
  @Prop() menuClass?: string;

  /** CSS class(es) written onto every item. */
  @Prop() itemClass?: string;

  // --- Events ---

  /** Fires when an item is activated, with its `value` (and `checked`, for toggle items). */
  @Event() emptyTortillaDropdownMenuSelect!: EventEmitter<{ value: string; checked?: boolean }>;

  /** Fires when the menu opens, however it was opened (never for the state it loads in). */
  @Event() emptyTortillaDropdownMenuOpen!: EventEmitter<void>;

  /** Fires when the menu closes, however it was closed. */
  @Event() emptyTortillaDropdownMenuClose!: EventEmitter<void>;

  /** The open state the events last reported (the loaded state, at first). */
  private _reported = false;

  /** Emits Open or Close once per change of the open state. */
  private _report(open: boolean) {
    if (open === this._reported) return;
    this._reported = open;
    if (open) this.emptyTortillaDropdownMenuOpen.emit();
    else this.emptyTortillaDropdownMenuClose.emit();
  }

  // --- Lifecycle ---

  componentWillLoad() {
    this._id = this._id ?? uniqueId('empty-tortilla-dropdown-menu');
    // Decided once, before the first render: afterwards this component's own built-in
    // `<button slot="trigger">` would match the same query and hide itself.
    this._hasCustomTrigger = hasSlotContent(this.host, 'trigger');
    if (this.defaultOpen !== undefined) this.open = this.defaultOpen;
    if (this.disabled) this.open = false;
    this._reported = !!this.open;
    // Root is the composed popover, so the component name and state live on the host — same
    // convention as alert-dialog.
    this.host.setAttribute('data-empty-tortilla-component-name', 'dropdown-menu');
  }

  componentWillRender() {
    this.host.setAttribute('data-state', this.open ? 'open' : 'closed');
  }

  /** The composed menu: where an item appended to this host after load belongs. */
  private _menuEl?: HTMLElement;

  /**
   * An item appended after load (a permission arrives, recent files are fetched) stays a direct
   * child of the host — visible beside the closed menu, a menuitem outside any `role="menu"` —
   * until a later render relocates it. Adopt it into the composed menu, which takes it from
   * there; re-attached after a DOM move.
   */
  private _wiring = whileConnected(() => {
    const stopStrays = observeChildren(this.host, () =>
      adoptStrays(this.host, this._menuEl, { accept: (c) => !c.hasAttribute('slot') }),
    );
    // A custom trigger a framework swaps for a new element gets the menu-button ARIA again.
    const stopTrigger = observeChildren(
      this.host,
      (records) => {
        if (this._menuEl && records.every((r) => this._menuEl?.contains(r.target))) return;
        this._syncCustomTrigger();
      },
      { subtree: true },
    );
    return () => {
      stopStrays();
      stopTrigger();
    };
  });

  connectedCallback() {
    if (this._wiring.resume()) this._syncCustomTrigger();
  }

  disconnectedCallback() {
    this._wiring.stop();
  }

  /** The custom trigger's real focusable element, which carries the menu-button ARIA. */
  private _customTarget: HTMLElement | null = null;
  /** Whether this component wrote the custom trigger's `aria-disabled` (and may remove it). */
  private _wroteAriaDisabled = false;

  /** `openOn="manual"`: nothing is a menu button here. */
  private get _manual(): boolean {
    return this.openOn === 'manual';
  }

  componentDidLoad() {
    this._wiring.start();
    this._syncCustomTrigger();
  }

  /**
   * A custom trigger names the menu the way the built-in one does — through `aria-labelledby`
   * on its real focusable element, which is given this component's trigger id when it has
   * none of its own — and is announced as a menu button, disabled with the menu. Run again
   * when a framework swaps the trigger.
   */
  private _syncCustomTrigger() {
    if (!this._hasCustomTrigger || this._manual) return;
    const slotted = this.host.querySelector<HTMLElement>('[slot="trigger"]');
    if (!slotted) return;
    const target = findFocusableTarget(slotted);
    if (target !== this._customTarget) {
      if (this._customTarget && this._wroteAriaDisabled)
        this._customTarget.removeAttribute('aria-disabled');
      this._wroteAriaDisabled = false;
      this._customTarget = target;
      if (!target.id) target.id = `${this._id}-trigger`;
      else if (target.id !== `${this._id}-trigger`) this._customTriggerId = target.id;
      if (!target.hasAttribute('aria-haspopup')) target.setAttribute('aria-haspopup', 'menu');
    }
    if (this.disabled) {
      if (target.getAttribute('aria-disabled') !== 'true') {
        target.setAttribute('aria-disabled', 'true');
        this._wroteAriaDisabled = true;
      }
    } else if (this._wroteAriaDisabled) {
      target.removeAttribute('aria-disabled');
      this._wroteAriaDisabled = false;
    }
  }

  @Watch('disabled')
  onDisabledChange() {
    if (this.disabled) this._setOpen(false);
    this._syncCustomTrigger();
  }

  /**
   * A disabled menu's custom trigger does not open it: the click is stopped before the
   * composed popover's trigger wrapper sees it, as a disabled native button's would be. The
   * built-in button is natively disabled.
   */
  @Listen('click', { capture: true })
  handleClickCapture(e: MouseEvent) {
    if (!this.disabled || this._manual) return;
    const target = e.target as Element | null;
    if (!target?.closest?.('[slot="trigger"]') || this._menuEl?.contains(target)) return;
    e.stopPropagation();
    e.preventDefault();
  }

  // --- Public API ---

  /** Opens the menu, focusing its first item. Does nothing while `disabled`. */
  @Method()
  async show() {
    if (this.disabled) return;
    this._pendingFocus = 'first';
    this._setOpen(true);
  }

  /** Closes the menu. */
  @Method()
  async hide() {
    this._setOpen(false);
  }

  // --- Open state ---

  private _setOpen(next: boolean) {
    if (next && this.disabled) return;
    if (this.open === next) return;
    this.open = next;
    this._report(next);
    // Driven through the popover's methods as well as its `open` binding. The popover mutates
    // its own `open` when it closes itself (a click on the trigger, an outside click), and if
    // this component opens it again before the next render flushes — `ArrowDown` right after
    // a closing click — the vnode still reads `open=true`, so the binding alone never re-sets
    // the prop and the panel would stay shut. `show()`/`hide()` are idempotent.
    const popover = this.host.querySelector<
      HTMLElement & { show?: () => Promise<void>; hide?: () => Promise<void> }
    >('empty-tortilla-popover');
    void (next ? popover?.show?.() : popover?.hide?.());
  }

  private menu(): MenuEl | null {
    return this.host.querySelector<MenuEl>('empty-tortilla-menu');
  }

  // Stopped at the child and settled here, so every open/close — from the trigger, the
  // keyboard, an outside click, Escape or the `open` prop — emits this component's event
  // exactly once. Only the composed popover's own: a popover inside an item emits the same
  // names through it, and they are not this menu's state.
  private _handlePopoverOpen = (e: CustomEvent<void>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    if (this.disabled) {
      // Opened while disabled (an `open` set from outside): it does not stay open.
      void (e.target as HTMLElement & { hide?: () => Promise<void> }).hide?.();
      this.open = false;
      return;
    }
    this._setOpen(true);
    this._report(true);
    const want = this._pendingFocus ?? (this.focusOnOpen === 'none' ? null : 'first');
    this._pendingFocus = null;
    if (!want) return;
    requestAnimationFrame(() => {
      const menu = this.menu();
      if (want === 'last') menu?.focusLast?.();
      else menu?.focusFirst?.();
    });
  };

  private _handlePopoverClose = (e: CustomEvent<void>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this._setOpen(false);
    this._report(false);
  };

  private _handleMenuSelect = (e: CustomEvent<{ value: string; checked?: boolean }>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this.emptyTortillaDropdownMenuSelect.emit(e.detail);
    if (this.closeOnSelect !== false) this._setOpen(false);
  };

  // --- Keyboard ---

  /** `ArrowDown`/`ArrowUp` on the trigger open the menu with focus on the first/last item. */
  @Listen('keydown')
  handleKeyDown(e: KeyboardEvent) {
    if (this.disabled || this._manual) return;
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const target = e.target as HTMLElement;
    const onTrigger = !!target.closest('[slot="trigger"]');
    if (!onTrigger) return;
    e.preventDefault();
    this._pendingFocus = e.key === 'ArrowUp' ? 'last' : 'first';
    if (this.open) {
      const menu = this.menu();
      if (this._pendingFocus === 'last') menu?.focusLast?.();
      else menu?.focusFirst?.();
      this._pendingFocus = null;
    } else {
      this._setOpen(true);
    }
  }

  /** Tabbing out of an open menu closes it without stealing the Tab. */
  @Listen('focusout')
  handleFocusOut(e: FocusEvent) {
    if (!this.open) return;
    const next = e.relatedTarget as Node | null;
    if (next && this.host.contains(next)) return;
    if (next) this._setOpen(false);
  }

  render() {
    const manual = this._manual;
    const triggerId = this._customTriggerId ?? `${this._id}-trigger`;
    const menuLabel = this.menuLabel ?? (this._hasCustomTrigger || manual ? this.label : undefined);

    return (
      <empty-tortilla-popover
        // Focus is this component's own: it moves it to its first item itself.
        focusOnOpen={false}
        // Its own id base: the popover names its trigger wrapper `<popoverId>-trigger`, which
        // would otherwise be the same id as this menu's trigger inside it.
        popoverId={`${this._id}-popover`}
        open={this.open}
        openOn={manual ? 'manual' : 'click'}
        // A point anchor wants the panel flush against it; 8 is the popover's own default.
        offset={manual ? 0 : 8}
        placement={this.placement ?? 'bottom-start'}
        outerClass={this.outerClass}
        panelClass={this.panelClass}
        zIndex={this.zIndex}
        strategy={this.strategy ?? 'absolute'}
        disableAnimations={this.disableAnimations}
        onEmptyTortillaPopoverOpen={this._handlePopoverOpen}
        onEmptyTortillaPopoverClose={this._handlePopoverClose}
        anchor={this.anchor}
      >
        {this._hasCustomTrigger || manual ? (
          <slot name="trigger" slot="trigger" />
        ) : (
          <button
            slot="trigger"
            data-part="trigger-button"
            data-state={this.open ? 'open' : 'closed'}
            class={this.triggerButtonClass}
            id={triggerId}
            type="button"
            disabled={this.disabled}
            aria-haspopup="menu"
            aria-label={this.triggerAriaLabel}
          >
            {this.label}
          </button>
        )}

        <empty-tortilla-menu
          ref={(el) => (this._menuEl = el as HTMLElement)}
          ariaLabel={menuLabel}
          ariaLabelledby={menuLabel || manual ? undefined : triggerId}
          outerClass={this.menuClass}
          itemClass={this.itemClass}
          onEmptyTortillaMenuSelect={this._handleMenuSelect}
        >
          <slot />
        </empty-tortilla-menu>
      </empty-tortilla-popover>
    );
  }
}
