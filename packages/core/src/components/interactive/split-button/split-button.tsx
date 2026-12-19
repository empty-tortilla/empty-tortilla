import { Component, Element, Event, EventEmitter, Prop, Watch, h } from '@stencil/core';

type TriggerEl = HTMLElement & { disabled?: boolean };

/** What counts as the slotted trigger's own control. */
const TRIGGER_CONTROL = 'button, empty-tortilla-button, input, a[href], [tabindex]';

/** Keys that open the menu from its trigger. */
const ACTIVATION_KEYS = new Set(['Enter', ' ', 'ArrowDown', 'ArrowUp']);

/**
 * `empty-tortilla-split-button` — a primary action with an attached menu of related ones.
 *
 * "Save" with a caret that opens "Save as…", "Save and close". The default is one click away;
 * the alternatives are one more.
 *
 * ```html
 * <empty-tortilla-split-button label="Save" menu-label="More save options">
 *   <empty-tortilla-menu-item value="as">Save as…</empty-tortilla-menu-item>
 *   <empty-tortilla-menu-item value="close">Save and close</empty-tortilla-menu-item>
 * </empty-tortilla-split-button>
 * ```
 *
 * ## Composition
 * `empty-tortilla-button-group` (the `role="group"` and its label) around
 * `empty-tortilla-button` (the primary action) and `empty-tortilla-dropdown-menu` (the trigger,
 * the floating panel, and the roving-focus menu inside it). This component adds only what is
 * specific to the pattern: the pairing and the two distinct accessible names.
 *
 * ## The group
 * The pair is a `role="group"` with no name by default: the two buttons name themselves
 * ("Save", "More save options"). Named after the primary, as it once was, the group was read
 * ahead of it with the same word ("Save grouping, Save button" in NVDA and JAWS; Orca dropped
 * the repeat), and a distinct default ("Save options") would only say again what the trigger
 * says. An unnamed group is not announced by any reader. `groupLabel` names it when a page
 * needs the pair told apart from another one.
 *
 * ## Two tab stops, not one
 * The primary and the menu trigger are separate buttons and each takes a tab stop, which is
 * what Radix, Ant and Base UI do. A single stop with an arrow key to reach the caret reads as
 * a roving-focus widget and sets the expectation that arrows move *between* actions — but there
 * are only two, and one of them opens a menu that then owns the arrows itself.
 *
 * ## The trigger needs its own name
 * A caret button labelled only by its glyph announces as "button"; labelled the same as the
 * primary it announces as a second "Save". `menuLabel` names it in terms of the primary
 * ("More save options"), so the two are told apart in a list of form controls.
 *
 * ## Slots
 * - (default) — `empty-tortilla-menu-item` elements for the menu
 * - `label` — rich content for the primary button, in place of the `label` prop
 * - `trigger` — replaces the built-in caret trigger entirely
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `buttonClass`, `triggerClass`, `panelClass`, `menuClass`, `itemClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="split-button"]`, then the composed
 *   children one level deeper
 *
 * The outer element carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="split-button"]` or the `empty-tortilla-split-button` tag.
 * @part action - The primary `empty-tortilla-button` wrapper
 * @part menu - The `empty-tortilla-dropdown-menu` wrapper
 */
@Component({
  tag: 'empty-tortilla-split-button',
  shadow: false,
})
export class EmptyTortillaSplitButton {
  @Element() host!: HTMLElement;

  /** Text on the primary button. */
  @Prop() label?: string;

  /**
   * Accessible name for the menu trigger. Name it in terms of the primary action, e.g.
   * "More save options" — see the class doc.
   */
  @Prop() menuLabel: string = 'More options';

  /** Accessible name for the pair; unnamed when unset (see "The group"). */
  @Prop() groupLabel?: string;

  /** Accessible name for the menu itself, announced when it opens. */
  @Prop() menuAriaLabel?: string;

  /**
   * Disables both the primary action and the menu trigger, a slotted `trigger` too: a
   * `<button>` or `empty-tortilla-button` (itself or inside a wrapper) is disabled, any other
   * focusable control gets `aria-disabled="true"`, and the menu never opens. Turning it off
   * again re-enables only what it disabled, never a trigger the consumer disabled themselves.
   */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Preferred placement of the menu panel. */
  @Prop() placement: 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' = 'bottom-end';

  /**
   * CSS positioning of the menu panel. `fixed` lets it escape a scrolling or clipping container
   * (an `overflow: auto` dialog body, a table cell). See `empty-tortilla-popover`'s `strategy`.
   */
  @Prop() strategy?: 'absolute' | 'fixed';

  /** Inline `z-index` for the menu panel. See `empty-tortilla-popover`'s `zIndex`. */
  @Prop() zIndex?: number;

  /** `type` of the primary button, for use inside a form. */
  @Prop() type: 'button' | 'submit' | 'reset' = 'button';

  /** CSS class(es) on the outer group. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the primary button. */
  @Prop() buttonClass?: string;

  /** CSS class(es) on the menu trigger. */
  @Prop() triggerClass?: string;

  /** CSS class(es) on the menu panel. */
  @Prop() panelClass?: string;

  /** CSS class(es) on the menu. */
  @Prop() menuClass?: string;

  /** CSS class(es) on each menu item. */
  @Prop() itemClass?: string;

  /** Fires when the primary action is clicked. */
  @Event() emptyTortillaSplitButtonClick!: EventEmitter<MouseEvent>;

  /**
   * Fires when a menu item is chosen. Detail matches `empty-tortilla-dropdown-menu`'s exactly
   * — a composite that reshapes its child's payload makes the two impossible to handle with
   * one function.
   */
  @Event() emptyTortillaSplitButtonSelect!: EventEmitter<{ value: string; checked?: boolean }>;

  /** The consumer's `slot="trigger"` element, captured before the slot polyfill moves it. */
  private customTrigger?: HTMLElement;
  /** The consumer's `slot="label"` element, captured the same way. */
  private slottedLabel?: HTMLElement;
  /** The control `disabled` disabled (so turning it off may undo exactly that), and how. */
  private disabledTrigger?: { el: TriggerEl; via: 'disabled' | 'aria-disabled' };

  componentWillLoad() {
    const children = Array.from(this.host.children) as HTMLElement[];
    this.customTrigger = children.find((c) => c.getAttribute('slot') === 'trigger');
    this.slottedLabel = children.find((c) => c.getAttribute('slot') === 'label');
    // Before the trigger's first render: a component trigger (`empty-tortilla-button`) renders
    // once this has, so it paints disabled. Set only after load, it painted one frame enabled.
    this.syncTriggerDisabled();
  }

  connectedCallback() {
    // Capture phase on the host: a disabled trigger's activation stops before the composed
    // dropdown's trigger wrapper hears it, whatever the trigger is.
    this.host.addEventListener('click', this.blockDisabledTrigger, true);
    this.host.addEventListener('keydown', this.blockDisabledTrigger, true);
  }

  disconnectedCallback() {
    this.host.removeEventListener('click', this.blockDisabledTrigger, true);
    this.host.removeEventListener('keydown', this.blockDisabledTrigger, true);
  }

  componentDidLoad() {
    this.syncTriggerDisabled();
  }

  /**
   * The focusable control of the slotted trigger: the trigger itself when it is one, else the
   * first control inside it (a wrapper `<span slot="trigger"><button>`).
   */
  private triggerControl(): TriggerEl | undefined {
    const trigger = this.customTrigger;
    if (!trigger) return undefined;
    if ('disabled' in trigger || trigger.matches(TRIGGER_CONTROL)) return trigger;
    return trigger.querySelector<TriggerEl>(TRIGGER_CONTROL) ?? trigger;
  }

  /**
   * The composed button-group is not handed `disabled`: the primary button and the
   * dropdown-menu take it as a prop, and a slotted trigger is set here, where it can be undone.
   */
  @Watch('disabled')
  syncTriggerDisabled() {
    const control = this.triggerControl();
    if (!control) return;
    if (this.disabled) {
      if (this.disabledTrigger) return;
      if ('disabled' in control) {
        if (control.disabled) return;
        control.disabled = true;
        this.disabledTrigger = { el: control, via: 'disabled' };
      } else {
        if (control.getAttribute('aria-disabled') === 'true') return;
        control.setAttribute('aria-disabled', 'true');
        this.disabledTrigger = { el: control, via: 'aria-disabled' };
      }
      return;
    }
    const undo = this.disabledTrigger;
    if (!undo) return;
    if (undo.via === 'disabled') undo.el.disabled = false;
    else undo.el.removeAttribute('aria-disabled');
    this.disabledTrigger = undefined;
  }

  /** While disabled, a click or an activation key on the slotted trigger does nothing. */
  private blockDisabledTrigger = (e: Event) => {
    if (!this.disabled || !this.customTrigger) return;
    if (!this.customTrigger.contains(e.target as Node)) return;
    if (e instanceof KeyboardEvent && !ACTIVATION_KEYS.has(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
  };

  private handleAction = (e: Event) => {
    // Stopped at the child, not with a host @Listen: the consumer's listener sits on this host,
    // which is an ancestor, so halting the child's event there is what reliably prevents them
    // receiving both it and ours (feedback-composed-event-shielding).
    e.stopPropagation();
    this.emptyTortillaSplitButtonClick.emit((e as CustomEvent<MouseEvent>).detail);
  };

  private handleSelect = (e: Event) => {
    e.stopPropagation();
    this.emptyTortillaSplitButtonSelect.emit(
      (e as CustomEvent<{ value: string; checked?: boolean }>).detail,
    );
  };

  render() {
    const label = this.label;
    const menuLabel = this.menuLabel ?? 'More options';

    return (
      <empty-tortilla-button-group
        data-empty-tortilla-component-name="split-button"
        // Unnamed unless `groupLabel` says otherwise (see "The group").
        ariaLabel={this.groupLabel || undefined}
        outerClass={this.outerClass}
      >
        <span data-part="action">
          <empty-tortilla-button
            label={label}
            type={this.type ?? 'button'}
            disabled={this.disabled}
            outerClass={this.buttonClass}
            onEmptyTortillaButtonClick={this.handleAction}
          >
            {this.slottedLabel && (
              // The consumer's element keeps its `slot="label"` when the polyfill relocates it,
              // and the inner button's default slot takes only unslotted children — so it would
              // be hidden beside the <button>. This wrapper is the unslotted child; `contents`
              // lays the label out as if it sat in the button's label part directly.
              <span style={{ display: 'contents' }}>
                <slot name="label" />
              </span>
            )}
          </empty-tortilla-button>
        </span>

        <span data-part="menu">
          <empty-tortilla-dropdown-menu
            triggerAriaLabel={menuLabel}
            menuLabel={this.menuAriaLabel ?? menuLabel}
            placement={this.placement ?? 'bottom-end'}
            strategy={this.strategy}
            zIndex={this.zIndex}
            disabled={this.disabled}
            triggerButtonClass={this.triggerClass}
            panelClass={this.panelClass}
            menuClass={this.menuClass}
            itemClass={this.itemClass}
            onEmptyTortillaDropdownMenuSelect={this.handleSelect}
          >
            <slot name="trigger" slot="trigger" />
            <slot />
          </empty-tortilla-dropdown-menu>
        </span>
      </empty-tortilla-button-group>
    );
  }
}
