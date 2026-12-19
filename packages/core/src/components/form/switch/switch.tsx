import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import {
  adoptHostAria,
  commitChange,
  controlState,
  formControl,
} from '../../../utils/form-control';
import { uniqueId } from '../../../utils/id';

/**
 * `empty-tortilla-switch` — headless toggle switch using `role="switch"`.
 *
 * ## Composition
 * The control is `empty-tortilla-toggle` with `pressedRole="switch"`, in `manual` mode: the
 * `<button role="switch" aria-checked>`, its focus/blur reporting, `readonly` and the
 * `data-focused` marker are the toggle's. This component owns what makes it a form switch —
 * `checked`, `defaultChecked`, the form value, validity and reset, the composed label, and
 * the thumb inside the track.
 *
 * ## Value and form
 * A click (or Space/Enter on the track) flips `checked` and fires `emptyTortillaSwitchChange`
 * with the new state; it is cancelable, and `preventDefault()` flips it back. Setting
 * `checked` from script fires nothing. `defaultChecked` is the start state when `checked` is
 * unset, and what a form reset returns to (without one, the state the switch loaded with).
 *
 * Like a native checkbox, the host submits `value` (default `'on'`) under `name` while on, and
 * nothing while off; it follows `form="id"`, resets, is restored by the browser and is
 * disabled by a `<fieldset disabled>`. `required` makes an off switch invalid
 * (`valueMissing`, with `requiredMessage`), reported against the track button; the host has
 * `checkValidity()`, `reportValidity()`, `setCustomValidity()`, `validity` and
 * `validationMessage`. A read-only switch is submitted but never invalid. A `<label for>`
 * pointing at the host names the switch, and clicking it flips the switch.
 *
 * ## Slots
 * - (default) — label text; falls back to the `label` prop. Composed via `empty-tortilla-label`
 *   (see its own doc comment), rendered as a real `<label for>` pointing at the track button —
 *   `<button>` is a natively labelable element, so clicking the label text toggles the switch.
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `trackClass`, `thumbClass`, `labelClass` props — `trackClass`
 *   lands on the composed toggle's `<button>`
 * - **CSS**: target `[data-empty-tortilla-component-name="switch"]`, `[data-part="track"]` (the
 *   composed toggle's host; its `<button role="switch">` is `[data-part="track"] button`, or
 *   `[data-empty-tortilla-component-name="toggle"]`), `[data-part="thumb"]`
 * - **State CSS**: `[data-part="track"][data-state="checked"|"unchecked"|"disabled"|"readonly"]`;
 *   the button inside reports the toggle's own `on`/`off`, and `[data-focused]` while focused
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="switch"]` or the `empty-tortilla-switch` tag.
 * @part track - The composed `empty-tortilla-toggle`; the `<button role="switch">` is its root, one level in
 * @part thumb - The `<span>` inside the track button
 *
 * The label is composed via `empty-tortilla-label` — its own parts (`start`/`end`/
 * `required-indicator`) live one level deeper, inside `empty-tortilla-switch empty-tortilla-label`.
 */
@Component({
  tag: 'empty-tortilla-switch',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaSwitch {
  @Element() host!: HTMLElement;

  private _generatedId!: string;
  /** The state the switch loaded with: the reset target when there is no `defaultChecked`. */
  private loadedChecked?: boolean;

  private fc = formControl({
    name: () => this.name,
    // Off submits nothing, as an unchecked checkbox does.
    value: () => (this.checked ? (this.value ?? 'on') : null),
    anchor: () => this.trackButton(),
    validity: () =>
      this.required && !this.checked
        ? {
            flags: { valueMissing: true },
            message: this.requiredMessage ?? 'Turn this on to continue',
          }
        : undefined,
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: (entries) => {
      this.checked = entries.length > 0;
    },
    labelClick: 'click',
  });

  // --- State ---

  /** Whether the switch is on. Setting it fires no event. */
  @Prop({ mutable: true, reflect: true }) checked?: boolean;

  /** The start state when `checked` is unset, and what a form reset returns to. */
  @Prop() defaultChecked?: boolean;

  /** An off switch is invalid (`valueMissing`): "I accept the terms". */
  @Prop({ reflect: true }) required?: boolean;

  /** The message for an off `required` switch. */
  @Prop() requiredMessage: string = 'Turn this on to continue';

  /**
   * Locks the value without switching the control off: it stays focusable, tabbable
   * and selectable, and is announced read-only rather than disabled. Inherited from
   * an ancestor `empty-tortilla-fieldset` with `readonly` set.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /** Disables the switch. */
  @Prop({ reflect: true }) disabled?: boolean;

  // --- Content ---

  /** Visible label text fallback. */
  @Prop() label?: string;

  // --- Form ---

  /** The name the switch submits under while on. Works as an attribute or a property. */
  @Prop() name?: string;

  /** Value submitted while the switch is on. Defaults to `'on'`. */
  @Prop() value?: string;

  // --- Config ---

  /** Overrides the auto-generated id on the track button. */
  @Prop() inputId?: string;

  /** Accessible name when there is no visible label. A host `aria-label` moves here. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the switch. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /**
   * Id(s) of the element(s) that describe the switch (its `<button role="switch">`), rendered on
   * it. A host `aria-describedby` lands here, as does the helper and error an
   * `empty-tortilla-field` around it forwards.
   */
  @Prop() ariaDescribedby?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the track — the composed toggle's `<button>`. */
  @Prop() trackClass?: string;

  /** CSS class(es) on the thumb `<span>`. */
  @Prop() thumbClass?: string;

  /** CSS class(es) on the label `<span>`. */
  @Prop() labelClass?: string;

  // --- Events ---

  /**
   * Fires when the user flips the switch, with the new state. Cancelable:
   * `preventDefault()` flips it back.
   */
  @Event({ cancelable: true }) emptyTortillaSwitchChange!: EventEmitter<boolean>;

  /** Fires when the track button gains focus. */
  @Event() emptyTortillaSwitchFocus!: EventEmitter<FocusEvent>;

  /** Fires when the track button loses focus. */
  @Event() emptyTortillaSwitchBlur!: EventEmitter<FocusEvent>;

  connectedCallback() {
    this.fc.connect(this.host);
  }

  disconnectedCallback() {
    this.fc.disconnect();
  }

  /** The form reads the new state at once, not after the next render. */
  @Watch('checked')
  onCheckedChange() {
    this.fc.sync();
  }

  componentWillLoad() {
    this._generatedId = this._generatedId ?? uniqueId('empty-tortilla-switch');
    if (this.loadedChecked === undefined) {
      if (this.checked === undefined || this.checked === null) {
        this.checked = !!this.defaultChecked;
      }
      this.loadedChecked = !!this.checked;
    }
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  componentDidRender() {
    // The track button is the composed toggle's, which renders no `aria-labelledby` or
    // `aria-required` of its own: they are set on it here.
    const button = this.trackButton();
    if (button) {
      // Named by its own label (the prop or slotted text, both rendered in the composed label).
      const own = this.host.querySelector('empty-tortilla-label')?.textContent?.trim();
      const named = !!own || !!this.ariaLabel;
      const labelledby = this.ariaLabelledby ?? (named ? undefined : this.fc.labelIds());
      setAttr(button, 'aria-labelledby', labelledby);
      setAttr(button, 'aria-describedby', this.ariaDescribedby || undefined);
      setAttr(button, 'aria-required', this.required ? 'true' : undefined);
    }
    this.fc.sync();
  }

  /**
   * Back to `defaultChecked` (else the loaded state). A reset is not an edit, but a bound
   * model must hear it: Change fires when the state changed, and cannot be prevented.
   */
  formResetCallback() {
    const next = this.defaultChecked ?? this.loadedChecked ?? false;
    if (next === !!this.checked) return;
    this.checked = next;
    this.emptyTortillaSwitchChange.emit(next);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  /** The composed toggle's `<button role="switch">`, once rendered. */
  private trackButton(): HTMLButtonElement | null {
    return this.host.querySelector<HTMLButtonElement>('[data-part="track"] button');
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

  private getState(): string {
    return controlState(
      { disabled: this.isDisabled, readonly: this.readonly },
      this.checked ? 'checked' : 'unchecked',
    );
  }

  // The composed toggle is in `manual` mode: it only *requests* a flip, so read-only and
  // disabled are decided here, and its `emptyTortillaToggleChange` (a boolean, like this one's) is
  // stopped so a consumer hears exactly one change — this component's.
  private handleToggleRequest = (e: CustomEvent<boolean>) => {
    e.stopPropagation();
    if (this.isDisabled || this.readonly) return;
    const was = !!this.checked;
    commitChange(
      this.emptyTortillaSwitchChange,
      !was,
      was,
      (v) => (this.checked = v),
      () => this.fc.sync(),
    );
  };

  private handleFocus = (e: CustomEvent<FocusEvent>) => {
    e.stopPropagation();
    this.emptyTortillaSwitchFocus.emit(e.detail);
  };

  private handleBlur = (e: CustomEvent<FocusEvent>) => {
    e.stopPropagation();
    this.emptyTortillaSwitchBlur.emit(e.detail);
  };

  render() {
    const id = this.resolvedId();
    const state = this.getState();
    const hasLabel = this.label !== undefined;

    return (
      <div data-empty-tortilla-component-name="switch" data-state={state} class={this.outerClass}>
        <empty-tortilla-label
          for={id}
          contentSlotName="default"
          label={this.label}
          state={state}
          required={this.required}
          outerClass={this.labelClass}
        >
          <slot />
        </empty-tortilla-label>
        <empty-tortilla-toggle
          data-part="track"
          data-state={state}
          toggleId={id}
          pressedRole="switch"
          manual
          pressed={!!this.checked}
          disabled={this.isDisabled}
          readonly={this.readonly}
          ariaLabel={!hasLabel ? (this.ariaLabel ?? undefined) : undefined}
          outerClass={this.trackClass}
          onEmptyTortillaToggleChange={this.handleToggleRequest}
          onEmptyTortillaToggleFocus={this.handleFocus}
          onEmptyTortillaToggleBlur={this.handleBlur}
        >
          <span data-part="thumb" data-state={state} class={this.thumbClass} />
        </empty-tortilla-toggle>
      </div>
    );
  }
}

function setAttr(el: Element, name: string, value: string | undefined) {
  if (value === undefined) el.removeAttribute(name);
  else if (el.getAttribute(name) !== value) el.setAttribute(name, value);
}
