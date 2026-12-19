import { Component, Element, Event, EventEmitter, Listen, Prop, State, h } from '@stencil/core';
import { hasDefaultSlotContent } from '../../../utils/slots';
import { adoptHostAria, commitChange, controlState } from '../../../utils/form-control';

/**
 * `empty-tortilla-toggle` — headless two-state button: pressed or not.
 *
 * A `<button aria-pressed>` that flips on activation — bold in a toolbar, a filter chip, a
 * "show password" eye. Set `pressedRole="radio"` and it becomes one option of a radio set
 * (`role="radio"` + `aria-checked`), which is what `empty-tortilla-toggle-group` composes
 * for its `single` mode; `pressedRole="switch"` makes it an on/off switch (`role="switch"` +
 * `aria-checked`), which is what `empty-tortilla-switch` composes.
 *
 * `readonly` locks the state without switching the control off: it stays focusable and
 * activating it does nothing. ARIA allows `aria-readonly` only on the switch, so that is what a
 * `switch` carries; a pressed `button` is `aria-disabled="true"` instead (still focusable), and
 * a `radio` leaves it to its `radiogroup`, which is where ARIA puts a read-only radio set.
 *
 * The host gets no inline style: `hidden` and a consumer's display classes apply to it as to
 * any element, and a width on the button resolves against the surrounding container. A click
 * that lands on the host's own box rather than the button (an inline host's line box is not
 * the button's) is forwarded to the button.
 *
 * ## State
 * `pressed` is the current state; a user activation writes it and fires
 * `emptyTortillaToggleChange` with the new state. Cancel that event (`preventDefault()`) and the
 * toggle goes back. `defaultPressed` is the start state when `pressed` is unset. Writing
 * `pressed` from script fires nothing, and nothing fires at load.
 *
 * `manual` hands the decision to a parent: activating the toggle then only emits
 * `emptyTortillaToggleChange` with the *requested* state, and `pressed` must be set from outside —
 * a group enforcing exclusivity needs exactly that (the same rule `empty-tortilla-collapsible`
 * has for `empty-tortilla-accordion`).
 *
 * ## Slots
 * - (default) — button content; falls back to the `label` prop
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="toggle"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="toggle"][data-state="on"|"off"|"disabled"|"readonly"]`,
 *   `[data-focused]` while the button has focus
 *
 * The outer element (the `<button>` itself) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="toggle"]` or the `empty-tortilla-toggle` tag.
 */
@Component({
  tag: 'empty-tortilla-toggle',
  shadow: false,
})
export class EmptyTortillaToggle {
  @Element() host!: HTMLElement;

  /** Whether the toggle is pressed. A user activation writes it; see "State". */
  @Prop({ mutable: true, reflect: true }) pressed?: boolean;

  /** The start state when `pressed` is unset. */
  @Prop() defaultPressed?: boolean;

  /** Disables the toggle. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Locks the pressed state without disabling: still focusable, announced read-only. */
  @Prop({ reflect: true }) readonly?: boolean;

  /** `id` for the `<button>`, so a `<label for>` can name it. */
  @Prop() toggleId?: string;

  /**
   * Activating does not flip `pressed` itself — it only emits the requested state, and a
   * parent sets `pressed`. See the class doc.
   */
  @Prop() manual?: boolean;

  /** A value identifying this toggle within a group; rendered as `data-value`. */
  @Prop() value?: string;

  /** Fallback content when the default slot is empty. */
  @Prop() label?: string;

  /**
   * Accessible name, when the visible content is not one (an icon). A host `aria-label` moves
   * here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the toggle. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /**
   * `button` (the default) is a pressed button — `aria-pressed`. `radio` is one option of an
   * exclusive set — `role="radio"` + `aria-checked` — for a parent `role="radiogroup"`.
   * `switch` is an on/off control — `role="switch"` + `aria-checked`.
   */
  @Prop() pressedRole: 'button' | 'radio' | 'switch' = 'button';

  /** CSS class(es) on the `<button>`. */
  @Prop() outerClass?: string;

  /**
   * Fires when the user flips the toggle, with the new state; cancelable (the toggle then goes
   * back). In `manual` mode it fires with the *requested* state, which is not applied.
   */
  @Event({ cancelable: true }) emptyTortillaToggleChange!: EventEmitter<boolean>;

  /** Fires when the button gains focus. */
  @Event() emptyTortillaToggleFocus!: EventEmitter<FocusEvent>;

  /** Fires when the button loses focus. */
  @Event() emptyTortillaToggleBlur!: EventEmitter<FocusEvent>;

  @State() private focused = false;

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
    if (this.pressed === undefined || this.pressed === null) this.pressed = !!this.defaultPressed;
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  private buttonEl?: HTMLButtonElement;

  /**
   * The host is a custom element, so it defaults to `display: inline` — an inline box whose
   * height comes from the line box, not from the <button> inside it, so a click at the host's
   * centre can land on the host *beside* the button (Firefox's line box is taller).
   * That click is the button's. An inline style on the host used to close the gap, but it beat
   * the `hidden` attribute and every consumer class, so the click is forwarded instead — and
   * the host's own click stops here, so outside listeners see one click, the button's. A
   * disabled button takes no click, so then the host's click goes on unchanged.
   */
  @Listen('click')
  handleHostClick(event: MouseEvent) {
    if (event.target !== this.host || !this.buttonEl || this.buttonEl.disabled) return;
    event.stopPropagation();
    this.buttonEl.click();
  }

  private handleFocus = (e: FocusEvent) => {
    this.focused = true;
    this.emptyTortillaToggleFocus.emit(e);
  };

  private handleBlur = (e: FocusEvent) => {
    this.focused = false;
    this.emptyTortillaToggleBlur.emit(e);
  };

  private toggle = () => {
    if (this.disabled || this.readonly) return;
    const was = !!this.pressed;
    if (this.manual) {
      this.emptyTortillaToggleChange.emit(!was);
      return;
    }
    commitChange(this.emptyTortillaToggleChange, !was, was, (v) => (this.pressed = v));
  };

  render() {
    const role =
      this.pressedRole === 'radio' || this.pressedRole === 'switch' ? this.pressedRole : undefined;
    const pressed = !!this.pressed;
    const state = controlState(
      { disabled: this.disabled, readonly: this.readonly },
      pressed ? 'on' : 'off',
    );

    return (
      <button
        data-empty-tortilla-component-name="toggle"
        data-state={state}
        data-value={this.value}
        data-focused={this.focused ? 'true' : undefined}
        class={this.outerClass}
        id={this.toggleId}
        type="button"
        role={role}
        aria-pressed={role ? undefined : pressed ? 'true' : 'false'}
        aria-checked={role ? (pressed ? 'true' : 'false') : undefined}
        // aria-readonly is allowed on a switch only (axe aria-allowed-attr); a read-only
        // button says it with aria-disabled and keeps its focus. See the class doc.
        aria-readonly={this.readonly && role === 'switch' ? 'true' : undefined}
        aria-disabled={this.readonly && !role ? 'true' : undefined}
        aria-label={this.ariaLabel ?? undefined}
        aria-labelledby={this.ariaLabelledby}
        ref={(el) => (this.buttonEl = el as HTMLButtonElement)}
        disabled={this.disabled}
        onClick={this.toggle}
        onFocus={this.handleFocus}
        onBlur={this.handleBlur}
      >
        {this.hasSlottedContent ? <slot /> : this.label}
      </button>
    );
  }
}
