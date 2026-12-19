import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import { hasDefaultSlotContent } from '../../../utils/slots';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import { uniqueId } from '../../../utils/id';

type HostProp = 'role' | 'ariaLabel' | 'ariaLabelledby' | 'ariaDescribedby';

const HOST_ATTRIBUTES: ReadonlyArray<readonly [string, HostProp]> = [
  ['role', 'role'],
  ['aria-label', 'ariaLabel'],
  ['aria-labelledby', 'ariaLabelledby'],
  ['aria-describedby', 'ariaDescribedby'],
];

/**
 * `empty-tortilla-button` — headless button.
 *
 * ## Slots
 * - (default) — button label; falls back to the `label` prop
 * - `start-icon` — icon placed before the label
 * - `end-icon` — icon placed after the label
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `labelClass`, `startIconClass`, `endIconClass` props
 * - **CSS**: target `[data-empty-tortilla-component-name="button"]`, `[data-part="label"]`, etc.
 * - **State CSS**: `[data-empty-tortilla-component-name="button"][data-state="disabled"]`
 *
 * ## Focusable when disabled
 * A disabled `<button>` leaves the Tab order, so a keyboard or screen-reader user never learns
 * that it exists or why it is off. With `focusableWhenDisabled`, a disabled button keeps its Tab
 * stop and is `aria-disabled="true"` instead of `disabled`: clicks, Enter and Space do nothing
 * (no `emptyTortillaButtonClick`, no form submit or reset). `disabledReason` is then read as its
 * description (`aria-describedby`, alongside any of the consumer's). To show the reason as well,
 * put it in an `empty-tortilla-tooltip` around the button instead — the tooltip becomes the
 * description (it writes `aria-describedby` itself), so leave `disabledReason` unset there. A
 * `<fieldset disabled>` still disables the native button outright.
 *
 * ## Names and roles
 * `ariaLabel` names a button with no visible text, `ariaLabelledby` points at an element that
 * names it. A host `aria-label`, `aria-labelledby`, `aria-describedby` or `role` moves to the
 * inner `<button>` and is removed from the host, so the host never becomes a second widget.
 *
 * The outer element (the `<button>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="button"]` or the `empty-tortilla-button` tag.
 * @part label - The label `<span>` wrapping the default slot
 * @part start-icon - The `<span>` wrapping the start-icon slot
 * @part end-icon - The `<span>` wrapping the end-icon slot
 * @part disabled-reason - Visually hidden `<span>` holding `disabledReason` (while disabled)
 */
@Component({
  tag: 'empty-tortilla-button',
  shadow: false,
})
export class EmptyTortillaButton {
  @Element() host!: HTMLElement;

  // --- Content ---

  /** Fallback label text when no default slot content is provided. */
  @Prop() label?: string;

  // --- Class props (one per rendered element) ---

  /** CSS class(es) applied to the outer `<button>` element. */
  @Prop() outerClass?: string;

  /** CSS class(es) applied to the label `<span>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) applied to the start-icon wrapper `<span>`. */
  @Prop() startIconClass?: string;

  /** CSS class(es) applied to the end-icon wrapper `<span>`. */
  @Prop() endIconClass?: string;

  // --- State ---

  /** Disables the button. Sets `disabled`, `aria-disabled`, and `data-state="disabled"`. */
  @Prop({ reflect: true }) disabled?: boolean;

  /**
   * Keeps a disabled button in the Tab order: `aria-disabled="true"` instead of `disabled`, with
   * activation blocked. See "Focusable when disabled".
   */
  @Prop() focusableWhenDisabled?: boolean;

  /** Why the button is disabled; read as its description while it is disabled. */
  @Prop() disabledReason?: string;

  /** HTML button type. */
  @Prop({ mutable: true }) type: 'button' | 'submit' | 'reset' = 'button';

  // --- ARIA ---

  /**
   * Accessible name. Use when the button has no visible text (an icon-only button). A host
   * `aria-label` moves here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the button. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Space-separated list of element IDs that describe this button. */
  @Prop({ mutable: true }) ariaDescribedby?: string;

  /**
   * ARIA role for the inner `<button>`, when it acts as another widget: `menuitem`,
   * `menuitemcheckbox`, `menuitemradio`, `tab`, `link`, `switch`, `option`, `radio` or
   * `checkbox`. A host `role` moves here, so the role is on the button only.
   */
  @Prop({ mutable: true }) role: string | null = null;

  // --- Events ---

  /** Fires when the button is clicked (not fired when disabled). */
  @Event() emptyTortillaButtonClick!: EventEmitter<MouseEvent>;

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
    if (this.type === undefined) this.type = 'button';
    this.adoptHostAttributes();
  }

  /**
   * A host `role` or ARIA name written after load (plain HTML updated by script) moves to the
   * inner button too.
   */
  @Watch('role')
  @Watch('ariaLabel')
  @Watch('ariaLabelledby')
  @Watch('ariaDescribedby')
  onHostAriaChange() {
    this.adoptHostAttributes();
  }

  /**
   * Moves the host's ARIA attributes onto the props, then off the host: a role or a name on a
   * role-less custom element is a second, focusless widget around the real one (axe
   * aria-required-parent, aria-prohibited-attr). Removing an attribute resets its prop through
   * Stencil's attribute callback, so each value is read first and written back after.
   */
  private adoptHostAttributes() {
    for (const [attr, prop] of HOST_ATTRIBUTES) {
      if (!this.host.hasAttribute(attr)) continue;
      const value = this[prop] ?? this.host.getAttribute(attr);
      this.host.removeAttribute(attr);
      if (value !== null && value !== undefined)
        (this as unknown as Record<HostProp, unknown>)[prop] = value;
    }
  }

  private reasonId = uniqueId('empty-tortilla-button-reason');

  /** Disabled, but kept focusable: `aria-disabled` only, every activation swallowed here. */
  private get softDisabled(): boolean {
    return !!this.disabled && !!this.focusableWhenDisabled;
  }

  private handleClick = (e: MouseEvent) => {
    if (this.softDisabled) {
      // A submit/reset button would still submit or reset its form: the click is the
      // activation behaviour, so cancelling it is what keeps the button inert.
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    this.emptyTortillaButtonClick.emit(e);
  };

  render() {
    const state = this.disabled ? 'disabled' : 'default';
    const soft = this.softDisabled;
    const showReason = !!this.disabled && !!this.disabledReason;
    const describedby =
      [this.ariaDescribedby, showReason ? this.reasonId : undefined].filter(Boolean).join(' ') ||
      undefined;

    return (
      <button
        data-empty-tortilla-component-name="button"
        data-state={state}
        class={this.outerClass}
        type={this.type}
        disabled={this.disabled && !soft}
        role={this.role ?? undefined}
        aria-label={this.ariaLabel ?? undefined}
        aria-labelledby={this.ariaLabelledby}
        aria-describedby={describedby}
        aria-disabled={this.disabled ? 'true' : undefined}
        data-focusable-when-disabled={soft ? '' : undefined}
        onClick={this.handleClick}
      >
        <span data-part="start-icon" class={this.startIconClass}>
          <slot name="start-icon" />
        </span>
        <span data-part="label" class={this.labelClass}>
          {this.hasSlottedContent ? <slot /> : this.label}
        </span>
        <span data-part="end-icon" class={this.endIconClass}>
          <slot name="end-icon" />
        </span>
        {showReason && (
          // aria-hidden keeps the reason out of the button's name (computed from its content);
          // aria-describedby still reads hidden text.
          <span
            data-part="disabled-reason"
            id={this.reasonId}
            aria-hidden="true"
            style={SR_ONLY_STYLE}
          >
            {this.disabledReason}
          </span>
        )}
      </button>
    );
  }
}
