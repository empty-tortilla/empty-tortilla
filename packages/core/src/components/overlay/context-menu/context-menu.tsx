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
import type { ReferenceElement } from '../../../utils/floating';
import { onPointerDownOutside } from '../../../utils/dismiss';
import { uniqueId } from '../../../utils/id';
import { onLongPress } from '../../../utils/long-press';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { isOwnEvent } from '../../../utils/shield-events';
import { whileConnected } from '../../../utils/while-connected';

type MenuEl = HTMLElement & { focusFirst?: () => Promise<void> };

const TRIGGER_HINT = 'Press Shift+F10 or the Menu key for actions';

/**
 * `empty-tortilla-context-menu` — headless context menu opened on right-click.
 *
 * Place `empty-tortilla-menu-item` elements (and `empty-tortilla-separator decorative={false}`
 * for dividers — inside a `role="menu"` a divider must be a real `role="separator"`) in the
 * default slot. The trigger area listens for `contextmenu` events and floats the menu at the
 * pointer.
 *
 * The trigger area also responds to keyboard activation:
 * - `ContextMenu` key — opens the menu centred on the trigger element
 * - `Shift+F10` — same as `ContextMenu` key
 *
 * The trigger area is a Tab stop exposed as a named group (`triggerLabel`), described by a
 * hint (`triggerHint`) that tells a screen-reader user how to open the menu from the keyboard.
 * The hint element is `hidden`: a description may point at a hidden element, and its text is
 * still the description, in every browser. So the hint is read once, with the area, when focus
 * lands on it. Inside the area as visually hidden text it was also content: a reader spoke it
 * as the group's text and again as its description, and a touch reader stopped on a keyboard
 * hint it has no use for.
 * `show()` opens the menu centred on it, `hide()` closes it.
 *
 * ## Touch
 * A finger held still on the trigger area for `longPressDelay` ms opens the menu at the finger
 * (a long press) — iOS Safari sends no `contextmenu` for a touch, so this is the only
 * way in there. The iOS callout (the "copy / look up" bubble) is suppressed on the area; on
 * Android the native `contextmenu` that follows the same press is absorbed, not a second open.
 *
 * ## Composition
 * `empty-tortilla-dropdown-menu` in its `manual` mode — the same popover + menu relay a menu
 * button uses, anchored to a virtual element at the pointer (`strategy="fixed"`, so the panel
 * is placed against the viewport and flipped away from its edges). It brings the roving focus,
 * `Home`/`End` and type-ahead of the APG menu pattern, focus on the first item when it opens,
 * closing on selection, Escape, an outside click and tabbing away, and focus return to the
 * trigger area. What stays here is only where the menu opens: the right-click, the keyboard
 * keys and the long press, and any outside press (a right-click elsewhere included) closing it.
 *
 * ## Slots
 * - `trigger` — the element(s) that the user right-clicks (or keyboard-activates) to open the menu
 * - (default) — `empty-tortilla-menu-item` elements
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="trigger"]`, then the composed popover's `[data-part="panel"]`
 *   and the menu's `[data-empty-tortilla-component-name="menu"]`
 * - **State CSS**: `[data-part="panel"][data-state="open"]`, `[data-state="closed"]`
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="context-menu"]` or the `empty-tortilla-context-menu` tag.
 * @part trigger - `<div>` wrapping the trigger slot (the `role="group"` Tab stop)
 * @part trigger-hint - The `hidden` text that describes the trigger area (never shown or read as content)
 * @part panel - The floating panel `<div>` (rendered by the composed popover)
 */
@Component({
  tag: 'empty-tortilla-context-menu',
  shadow: false,
})
export class EmptyTortillaContextMenu {
  @Element() host!: HTMLElement;

  /** The composed dropdown-menu: where an item appended to this host after load belongs. */
  private _dropdownEl?: HTMLElement;
  /** The trigger area the right-click, keyboard and long press open from. */
  private _triggerEl?: HTMLElement;
  /** A touch long press opened the menu and its finger is still down. */
  private _longPressOpen = false;
  private _stopOutside: (() => void) | null = null;

  /**
   * Late items join the composed dropdown, which adopts them into its menu; the long press on
   * the trigger area. Both re-attached after a DOM move.
   */
  private _wiring = whileConnected(() => {
    const stopChildren = observeChildren(this.host, () =>
      adoptStrays(this.host, this._dropdownEl, { accept: (c) => !c.hasAttribute('slot') }),
    );
    const trigger = this._triggerEl;
    const stopLongPress = trigger
      ? onLongPress(trigger, {
          delay: () => this.longPressDelay ?? 500,
          onLongPress: (e) => {
            this._longPressOpen = true;
            this._openAt(e.clientX, e.clientY);
          },
          onEnd: () => {
            this._longPressOpen = false;
          },
        })
      : () => {};
    // `active` is still false while this setup runs, so install directly: a menu that is open
    // when the wiring starts (loaded with `open`, or moved while open) needs it too.
    if (this.open) this._installOutside();
    return () => {
      stopChildren();
      stopLongPress();
      this._unwatchOutside();
    };
  });

  componentDidLoad() {
    this._wiring.start();
  }

  connectedCallback() {
    this._wiring.resume();
  }

  disconnectedCallback() {
    this._wiring.stop();
  }

  // --- State ---

  /** Whether the menu is open. Set it to open or close the menu; it follows the user too. */
  @Prop({ mutable: true, reflect: true }) open: boolean = false;

  /** Whether the menu starts open (centred on the trigger area), when `open` is not set. */
  @Prop() defaultOpen?: boolean;

  /** Accessible name for the menu. A host `aria-label` is moved here. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Accessible name of the trigger area, the Tab stop that opens the menu. */
  @Prop() triggerLabel?: string;

  /**
   * Describes the trigger area to a screen reader: how to open the menu from the keyboard. An
   * empty string removes the hint.
   */
  @Prop() triggerHint: string = TRIGGER_HINT;

  /** An `open` set from outside watches for outside presses the same way a right-click does. */
  @Watch('open')
  onOpenChange(open: boolean) {
    if (open) this._watchOutside();
    else this._unwatchOutside();
  }

  private readonly _uid = uniqueId('empty-tortilla-context-menu');
  /** The open state the events last reported (the loaded state, at first). */
  private _reported = false;

  componentWillLoad() {
    const hostLabel = this.host.getAttribute('aria-label');
    if (hostLabel) {
      this.host.removeAttribute('aria-label');
      this.ariaLabel ??= hostLabel;
    }
    if (this.defaultOpen !== undefined) this.open = this.defaultOpen;
    this._reported = !!this.open;
  }

  /** How long (ms) a touch must be held on the trigger area to open the menu. */
  @Prop() longPressDelay: number = 500;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the trigger `<div>`. */
  @Prop() triggerClass?: string;

  /** CSS class(es) on the floating panel. */
  @Prop() panelClass?: string;

  /** CSS class(es) on the menu. */
  @Prop() menuClass?: string;

  /** CSS class(es) written onto every item. */
  @Prop() itemClass?: string;

  // --- Events ---

  /**
   * Fires when a menu item is selected, with its `value` (and `checked`, for toggle items) —
   * the same detail as `empty-tortilla-menu` and `empty-tortilla-dropdown-menu`.
   */
  @Event() emptyTortillaContextMenuSelect!: EventEmitter<{ value: string; checked?: boolean }>;

  /** Fires when the menu opens, however it was opened (never for the state it loads in). */
  @Event() emptyTortillaContextMenuOpen!: EventEmitter<void>;

  /** Fires when the menu closes, however it was closed. */
  @Event() emptyTortillaContextMenuClose!: EventEmitter<void>;

  /** Opens the menu centred on the trigger area, as the Menu key does. */
  @Method()
  async show() {
    this._openAtTrigger();
  }

  /** Closes the menu. */
  @Method()
  async hide() {
    this._setOpen(false);
  }

  /**
   * Where the panel is anchored: a floating-ui virtual element at the pointer (or the centre
   * of the trigger, for keyboard activation). A new object per open, so the popover sees the
   * change and repositions.
   */
  @State() private _anchor?: ReferenceElement;

  private anchorAt(x: number, y: number): ReferenceElement {
    return {
      getBoundingClientRect: () => ({
        x,
        y,
        top: y,
        left: x,
        right: x,
        bottom: y,
        width: 0,
        height: 0,
      }),
    };
  }

  private _setOpen(next: boolean) {
    if (next) this._watchOutside();
    else this._unwatchOutside();
    if (this.open === next) return;
    this.open = next;
  }

  /** Emits Open or Close once per change, as the composed dropdown reports them. */
  private _report(open: boolean) {
    if (open === this._reported) return;
    this._reported = open;
    if (open) this.emptyTortillaContextMenuOpen.emit();
    else this.emptyTortillaContextMenuClose.emit();
  }

  /**
   * Opens at a viewport point, or re-anchors there when already open — and then focus goes
   * back to the first item, as on every open (the dropdown only moves it when it opens).
   */
  private _openAt(x: number, y: number) {
    const wasOpen = this.open;
    this._anchor = this.anchorAt(x, y);
    this._setOpen(true);
    if (wasOpen) {
      requestAnimationFrame(() => {
        this.host.querySelector<MenuEl>('empty-tortilla-menu')?.focusFirst?.();
      });
    }
  }

  /**
   * Any press outside closes the menu — a right-click elsewhere included, which fires no
   * `click` for the composed popover to see, so a second context menu never opens beside a
   * stale first one. A press inside the host (a second right-click on the area) re-anchors.
   */
  private _watchOutside() {
    if (this._wiring.active) this._installOutside();
  }

  private _installOutside() {
    if (this._stopOutside) return;
    this._stopOutside = onPointerDownOutside(this.host, () => this._setOpen(false));
  }

  private _unwatchOutside() {
    this._stopOutside?.();
    this._stopOutside = null;
  }

  // --- Composed dropdown relay ---

  // Only the composed dropdown's own events: a dropdown menu inside the trigger area emits the
  // same names through it, and they are not this menu's state.
  private _handleOpen = (e: CustomEvent<void>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this._setOpen(true);
    this._report(true);
  };

  private _handleClose = (e: CustomEvent<void>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this._setOpen(false);
    this._report(false);
  };

  private _handleSelect = (e: CustomEvent<{ value: string; checked?: boolean }>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this.emptyTortillaContextMenuSelect.emit(e.detail);
  };

  // --- Trigger ---

  @Listen('keydown')
  handleTriggerKeydown(event: KeyboardEvent) {
    const isContextMenuKey = event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey);
    if (!isContextMenuKey) return;
    event.preventDefault();
    this._openAtTrigger();
  }

  private _openAtTrigger() {
    const triggerEl = this.host.querySelector<HTMLElement>('[data-part="trigger"]');
    if (!triggerEl) return;
    const rect = triggerEl.getBoundingClientRect();
    this._openAt(rect.left + rect.width / 2, rect.top + rect.height / 2);
  }

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
    // Android follows a touch long press with its own `contextmenu`: already open at the finger.
    if (this._longPressOpen && this.open) return;
    this._openAt(e.clientX, e.clientY);
  };

  render() {
    const hint = this.triggerHint ?? TRIGGER_HINT;
    return (
      <div data-empty-tortilla-component-name="context-menu" class={this.outerClass}>
        <empty-tortilla-dropdown-menu
          ref={(el) => (this._dropdownEl = el as HTMLElement)}
          openOn="manual"
          open={this.open}
          anchor={this._anchor}
          strategy="fixed"
          placement="bottom-start"
          menuLabel={this.ariaLabel ?? undefined}
          panelClass={this.panelClass}
          menuClass={this.menuClass}
          itemClass={this.itemClass}
          onEmptyTortillaDropdownMenuOpen={this._handleOpen}
          onEmptyTortillaDropdownMenuClose={this._handleClose}
          onEmptyTortillaDropdownMenuSelect={this._handleSelect}
        >
          {/* A named group, not a role-less focusable: it does not take its name from its
              whole content, and the hint says how to open the menu from the keyboard. The
              hint is `hidden`, so it is the description and nothing else (see the class doc).
              (`?? TRIGGER_HINT`: a non-mutable prop's default can read as undefined on
              newSpecPage()'s first pass.) */}
          <div
            slot="trigger"
            data-part="trigger"
            role="group"
            tabindex="0"
            aria-label={this.triggerLabel || undefined}
            aria-describedby={hint ? `${this._uid}-hint` : undefined}
            class={this.triggerClass}
            style={{ '-webkit-touch-callout': 'none' }}
            ref={(el) => (this._triggerEl = el as HTMLElement)}
            onContextMenu={this.handleContextMenu}
          >
            <slot name="trigger" />
            {hint && (
              <span id={`${this._uid}-hint`} data-part="trigger-hint" hidden>
                {hint}
              </span>
            )}
          </div>
          <slot />
        </empty-tortilla-dropdown-menu>
      </div>
    );
  }
}
