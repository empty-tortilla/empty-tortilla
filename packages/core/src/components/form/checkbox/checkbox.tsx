import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import {
  adoptHostAria,
  commitChange,
  controlState,
  describedBy,
  formControl,
  hasHelper,
  NO_FORM,
} from '../../../utils/form-control';
import { uniqueId } from '../../../utils/id';
import { type LiveMode } from '../../../utils/live';
import { hasSlotContent } from '../../../utils/slots';

/**
 * `empty-tortilla-checkbox` — headless checkbox with label, helper, and error support.
 *
 * ## Value and form
 * A click (or Space) flips `checked`, clears `indeterminate` and fires
 * `emptyTortillaCheckboxChange` with the new state; it is cancelable, and `preventDefault()`
 * puts the box back as it was. Setting `checked` from script fires nothing, and always updates
 * the box, even to the state it already holds. `defaultChecked` is the start state when
 * `checked` is unset, and what a form reset returns to (without one, the state the box loaded
 * with).
 *
 * Like a native checkbox, the host submits `value` (default `'on'`) under `name` while checked
 * and nothing while unchecked; it follows `form="id"`, resets, is restored by the browser and
 * is disabled by a `<fieldset disabled>`. `required` makes an unchecked box invalid
 * (`valueMissing`, with `requiredMessage`) and `invalid` makes it invalid with `errorText`, both
 * reported against the box; the host has `checkValidity()`, `reportValidity()`,
 * `setCustomValidity()`, `validity` and `validationMessage`. A read-only box is submitted but
 * never invalid. A `<label for>` pointing at the host names the box, and clicking it flips it.
 *
 * ## Slots
 * - `label` — label text; falls back to the `label` prop
 * - `helper` — helper text below the checkbox; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; only rendered when `invalid` is set
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="..."]` selectors
 * - **State CSS**: `[data-part="input"][data-state="checked"]`, `[data-state="disabled"]`, etc.
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="checkbox"]` or the `empty-tortilla-checkbox` tag.
 * @part field - `<div>` wrapping the input and label inline
 * @part input - The `<input type="checkbox">` element
 * @part helper - Helper text `<span>` (rendered by the composed field)
 * @part error - Error message `<span>` (rendered by the composed field)
 *
 * The label is composed via `empty-tortilla-label` — its own parts (`start`/`end`/
 * `required-indicator`) live one level deeper, inside `empty-tortilla-checkbox
 * empty-tortilla-label`. Helper and error text come from `empty-tortilla-field` (composed
 * with `hideLabel`, since the label sits beside the box rather than above it), so the
 * `field` row and the helper/error spans are one level deeper than the outer element.
 */
@Component({
  tag: 'empty-tortilla-checkbox',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaCheckbox {
  @Element() host!: HTMLElement;

  private _generatedId!: string;
  private inputEl?: HTMLInputElement;
  /** The state the box loaded with: the reset target when there is no `defaultChecked`. */
  private loadedChecked?: boolean;
  private loadedIndeterminate?: boolean;

  private fc = formControl({
    name: () => this.name,
    // Unchecked submits nothing, as a native checkbox.
    value: () => (this.checked ? (this.value ?? 'on') : null),
    anchor: () => this.inputEl,
    validity: () => {
      if (this.invalid) return { flags: { customError: true }, message: this.errorText };
      if (this.required && !this.checked) {
        return {
          flags: { valueMissing: true },
          message: this.requiredMessage ?? 'Check this box to continue',
        };
      }
      return undefined;
    },
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: (entries) => {
      this.checked = entries.length > 0;
      this.indeterminate = false;
    },
    labelClick: 'click',
  });

  // --- Content ---

  /** Label text fallback (use `label` slot for rich content). */
  @Prop() label?: string;

  /** Helper text shown below the checkbox. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. */
  @Prop() errorText?: string;

  /** The value submitted under `name` while checked. Defaults to `'on'`. */
  @Prop() value?: string;

  // --- State ---

  /** Whether the checkbox is checked. Setting it fires no event. */
  @Prop({ mutable: true, reflect: true }) checked?: boolean;

  /** The start state when `checked` is unset, and what a form reset returns to. */
  @Prop() defaultChecked?: boolean;

  /** Whether the checkbox is in an indeterminate state. */
  @Prop({ mutable: true, reflect: true }) indeterminate: boolean = false;

  /** Marks the checkbox as invalid, showing the error slot/message. */
  @Prop({ reflect: true }) invalid?: boolean;

  /**
   * Locks the value without switching the control off: it stays focusable, tabbable
   * and selectable, and is announced read-only rather than disabled. Inherited from
   * an ancestor `empty-tortilla-fieldset` with `readonly` set.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /** Disables the checkbox. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** An unchecked box is invalid (`valueMissing`): "I accept the terms". */
  @Prop({ reflect: true }) required?: boolean;

  /** The validation message for an unchecked `required` box. */
  @Prop() requiredMessage: string = 'Check this box to continue';

  // --- Config ---

  /** The name the box submits under while checked. Works as an attribute or a property. */
  @Prop() name?: string;

  /** Overrides the auto-generated id used to link label and input. */
  @Prop() inputId?: string;

  /** Additional description element IDs (space-separated). */
  @Prop() ariaDescribedby?: string;

  /**
   * Accessible name for the input when there is no visible label (a "select row" or
   * "select all" box). Rendered as `aria-label` on the input; a host `aria-label` moves here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /**
   * Id(s) of the element(s) that name the input (a column header). Rendered on the input; a
   * host `aria-labelledby` moves here.
   */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the field `<div>`. */
  @Prop() fieldClass?: string;

  /** CSS class(es) on the `<input>`. */
  @Prop() inputClass?: string;

  /** CSS class(es) on the `<label>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the helper `<span>`. */
  @Prop() helperClass?: string;

  /** CSS class(es) on the error `<span>`. */
  @Prop() errorClass?: string;

  /**
   * How urgently a screen reader hears the error message when it appears: `'polite'`
   * (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() errorLive: LiveMode = 'polite';

  // --- Events ---

  /**
   * Fires when the user flips the box, with the new state. Cancelable: `preventDefault()`
   * puts the box back as it was.
   */
  @Event({ cancelable: true }) emptyTortillaCheckboxChange!: EventEmitter<boolean>;

  /** Fires when the input gains focus. */
  @Event() emptyTortillaCheckboxFocus!: EventEmitter<FocusEvent>;

  /** Fires when the input loses focus. */
  @Event() emptyTortillaCheckboxBlur!: EventEmitter<FocusEvent>;

  @State() private focused = false;

  connectedCallback() {
    this.fc.connect(this.host);
  }

  disconnectedCallback() {
    this.fc.disconnect();
  }

  componentWillLoad() {
    this._generatedId = this._generatedId ?? uniqueId('empty-tortilla-checkbox');
    if (this.loadedChecked === undefined) {
      if (this.checked === undefined || this.checked === null) {
        this.checked = !!this.defaultChecked;
      }
      this.loadedChecked = !!this.checked;
      this.loadedIndeterminate = !!this.indeterminate;
    }
    // The name belongs on the input: an `aria-label` left on the role-less host names nothing.
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  /**
   * The input is rendered with the `checked` *property*, so a write the vdom sees as "no
   * change" (a parent that bounces the prop within one tick, as checkbox-group does on reset)
   * would leave a stale native state behind. Mirror every write; the form reads it at once.
   * (`checked` is reflected, so it is not wrapped with `watchHostWrites`: Stencil drops an own
   * accessor on the host at the first attribute change. The native box is re-synced on every
   * render and every refused click instead, which is all a same-value write could fix.)
   */
  @Watch('checked')
  @Watch('indeterminate')
  onCheckedChange() {
    this.syncInput();
    this.fc.sync();
  }

  /** The native box shows the props. */
  private syncInput() {
    if (!this.inputEl) return;
    if (this.inputEl.checked !== !!this.checked) this.inputEl.checked = !!this.checked;
    if (this.inputEl.indeterminate !== !!this.indeterminate) {
      this.inputEl.indeterminate = !!this.indeterminate;
    }
  }

  /**
   * Back to `defaultChecked` (else the loaded state), and the loaded `indeterminate`. A reset is
   * not an edit, but a bound model must hear it: Change fires when the state changed, and
   * cannot be prevented.
   */
  formResetCallback() {
    const checked = this.defaultChecked ?? this.loadedChecked ?? false;
    const indeterminate = this.loadedIndeterminate ?? false;
    const changed = checked !== !!this.checked || indeterminate !== !!this.indeterminate;
    this.checked = checked;
    this.indeterminate = indeterminate;
    // By now the platform may have reset the input to its (never rendered) `checked`
    // attribute, while an unchanged prop triggers no re-render: write the native state back.
    this.syncInput();
    if (changed) this.emptyTortillaCheckboxChange.emit(checked);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  /**
   * Disabled by an ancestor `<fieldset disabled>` (or the form), rather than by the
   * `disabled` prop. Deliberately separate state: writing the form's disabled state
   * back into the reflected `disabled` prop would leave a `disabled` attribute on the
   * host that is indistinguishable from one the consumer set, and the platform then
   * never reports the change back — so re-enabling the group would leave the control
   * disabled forever. Read both through `isDisabled`.
   */
  @State() private formDisabled = false;

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  private resolvedId(): string {
    return this.inputId ?? this._generatedId;
  }

  private buildDescribedby(): string | undefined {
    return describedBy(this.resolvedId(), {
      helper: hasHelper(this.host, this.helperText),
      error: !!this.invalid,
      extra: this.ariaDescribedby,
    });
  }

  private getState(): string {
    return controlState(
      {
        disabled: this.isDisabled,
        readonly: this.readonly,
        invalid: this.invalid,
        focused: this.focused,
      },
      this.indeterminate ? 'indeterminate' : this.checked ? 'checked' : 'unchecked',
    );
  }

  componentDidRender() {
    // The input (the validity anchor) exists only from the first render.
    this.syncInput();
    this.fc.sync();
  }

  /** Named by its own label (the prop or slotted text) or `ariaLabel`. */
  private get hasOwnName(): boolean {
    return !!this.label || hasSlotContent(this.host, 'label') || !!this.ariaLabel;
  }

  private handleChange = (e: Event) => {
    const target = e.target as HTMLInputElement;
    if (this.readonly || this.isDisabled) {
      this.syncInput();
      return;
    }
    const was = { checked: !!this.checked, indeterminate: !!this.indeterminate };
    commitChange(
      this.emptyTortillaCheckboxChange,
      target.checked,
      was.checked,
      (v) => {
        this.checked = v;
        // A user flip clears the mixed state; a prevented one restores it.
        this.indeterminate = v === was.checked ? was.indeterminate : false;
        this.syncInput();
      },
      () => this.fc.sync(),
    );
  };

  private handleFocus = (e: FocusEvent) => {
    this.focused = true;
    this.emptyTortillaCheckboxFocus.emit(e);
  };

  private handleBlur = (e: FocusEvent) => {
    this.focused = false;
    this.emptyTortillaCheckboxBlur.emit(e);
  };

  render() {
    const id = this.resolvedId();
    const state = this.getState();
    const describedby = this.buildDescribedby();

    return (
      <div data-empty-tortilla-component-name="checkbox" data-state={state} class={this.outerClass}>
        {/* `hideLabel`: the label sits beside the box in the row below, not above it the way
            field lays a label out — field is composed for helper/error and their ids only. */}
        <empty-tortilla-field
          errorLive={this.errorLive}
          for={id}
          hideLabel
          invalid={this.invalid}
          state={state}
          helperText={this.helperText}
          errorText={this.errorText}
          helperClass={this.helperClass}
          errorClass={this.errorClass}
        >
          <div data-part="field" data-state={state} class={this.fieldClass}>
            <input
              data-part="input"
              data-state={state}
              class={this.inputClass}
              id={id}
              type="checkbox"
              // The host submits: the input has no form owner and no name.
              form={NO_FORM}
              checked={!!this.checked}
              disabled={this.isDisabled}
              value={this.value}
              aria-readonly={this.readonly ? 'true' : undefined}
              aria-invalid={this.invalid ? 'true' : undefined}
              aria-required={this.required ? 'true' : undefined}
              aria-describedby={describedby}
              aria-label={this.ariaLabel ?? undefined}
              aria-labelledby={
                this.ariaLabelledby ?? (this.hasOwnName ? undefined : this.fc.labelIds())
              }
              ref={(el) => (this.inputEl = el as HTMLInputElement)}
              // A native checkbox flips on click before any change handler runs, so
              // read-only has to refuse the click itself.
              onClick={(e: MouseEvent) => {
                if (this.readonly) e.preventDefault();
              }}
              onChange={this.handleChange}
              onFocus={this.handleFocus}
              onBlur={this.handleBlur}
            />
            <empty-tortilla-label
              for={id}
              label={this.label}
              required={this.required}
              state={state}
              outerClass={this.labelClass}
            >
              <slot name="label" />
            </empty-tortilla-label>
          </div>
          <slot name="helper" slot="helper" />
          <slot name="error" slot="error" />
        </empty-tortilla-field>
      </div>
    );
  }
}
