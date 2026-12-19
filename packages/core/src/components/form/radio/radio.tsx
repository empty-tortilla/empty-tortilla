import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import {
  adoptHostAria,
  commitChange,
  controlState,
  formControl,
  NO_FORM,
} from '../../../utils/form-control';
import { uniqueId } from '../../../utils/id';
import { hasSlotContent } from '../../../utils/slots';

interface RadioEl extends HTMLElement {
  value?: string;
  checked?: boolean;
  name?: string;
  required?: boolean;
  form?: HTMLFormElement | null;
}

/**
 * Each connected radio's re-sync (its native radio and its validity), for a set member to call
 * when the set's state changes: a required set is valid once any of its radios is checked.
 */
const syncers = new WeakMap<Element, () => void>();

/** One key per radio set's scope (a group, a form, a document): the inner radios' shared name. */
const scopeKeys = new WeakMap<object, string>();
function scopeKey(scope: object): string {
  let key = scopeKeys.get(scope);
  if (!key) scopeKeys.set(scope, (key = uniqueId('empty-tortilla-radio-set')));
  return key;
}

/**
 * `empty-tortilla-radio` — headless radio button.
 *
 * Use standalone or inside `empty-tortilla-radio-group` for managed single-selection.
 * Standalone radios that share a `name` (and form) act as one set, as native radios do: the
 * arrow keys move through it, picking one turns the others' `checked` off, and a form reset
 * returns each to its `defaultChecked` (else the `checked` it loaded with).
 *
 * ## Value and form
 * Picking a radio checks it and fires `emptyTortillaRadioChange` with its `value`; it is
 * cancelable, and `preventDefault()` puts the previous pick back. Setting `checked` from script
 * fires nothing, and always updates the radio, even to the state it already holds.
 *
 * Standalone, the host submits `value` (default `'on'`) under `name` while checked; it follows
 * `form="id"`, resets, is restored by the browser and is disabled by a `<fieldset disabled>`.
 * `required` makes the set invalid (`valueMissing`, with `requiredMessage`) until one of its
 * radios is checked. Inside `empty-tortilla-radio-group` the group submits and validates
 * instead, and a radio's own `name` is not used. A `<label for>` pointing at the host names the
 * radio, and clicking it picks the radio.
 *
 * ## Slots
 * - `label` — label text; falls back to the `label` prop
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="..."]` selectors
 * - **State CSS**: `[data-part="input"][data-state="checked"]`, `[data-state="disabled"]`, etc.
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="radio"]` or the `empty-tortilla-radio` tag.
 * @part field - `<div>` wrapping the input and label inline
 * @part input - The `<input type="radio">` element
 *
 * The label is composed via `empty-tortilla-label` — its own parts (`start`/`end`/
 * `required-indicator`) live one level deeper, inside `empty-tortilla-radio
 * empty-tortilla-label`.
 */
@Component({
  tag: 'empty-tortilla-radio',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaRadio {
  @Element() host!: HTMLElement;

  private _generatedId!: string;
  private inputEl?: HTMLInputElement;
  /** The state the radio loaded with: the reset target when there is no `defaultChecked`. */
  private loadedChecked?: boolean;

  private fc = formControl({
    // Inside a group the group submits the selection.
    name: () => (this.group ? undefined : this.name),
    value: () => (this.checked ? (this.value ?? 'on') : null),
    anchor: () => this.inputEl,
    validity: () =>
      !this.group && this.setRequired() && !this.members().some((r) => r.checked)
        ? {
            flags: { valueMissing: true },
            message: this.requiredMessage ?? 'Select an option',
          }
        : undefined,
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: (entries) => {
      if (!this.group) this.checked = entries.length > 0;
    },
    labelClick: 'click',
  });

  // --- Content ---

  /** Label text fallback (use `label` slot for rich content). */
  @Prop() label?: string;

  /** The value submitted while checked and emitted when picked. Required. */
  @Prop() value!: string;

  // --- State ---

  /** Whether this radio is currently selected. Setting it fires no event. */
  @Prop({ mutable: true, reflect: true }) checked?: boolean;

  /** The start state when `checked` is unset, and what a form reset returns to. */
  @Prop() defaultChecked?: boolean;

  /**
   * Locks the value without switching the control off: it stays focusable, tabbable
   * and selectable, and is announced read-only rather than disabled. Inherited from
   * an ancestor `empty-tortilla-fieldset` with `readonly` set.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /** Disables the radio. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** A standalone set with a required radio is invalid (`valueMissing`) until one is checked. */
  @Prop({ reflect: true }) required?: boolean;

  /** The validation message while a `required` standalone set has nothing checked. */
  @Prop() requiredMessage: string = 'Select an option';

  // --- Config ---

  /**
   * The name a standalone radio submits under while checked, and the set it belongs to (with
   * its form). Works as an attribute or a property. Not used inside `empty-tortilla-radio-group`,
   * which submits under its own `name`.
   */
  @Prop() name?: string;

  /** Overrides the auto-generated id used to link label and input. */
  @Prop() inputId?: string;

  /** Accessible name when there is no visible label. A host `aria-label` moves here. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the radio. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /**
   * Id(s) of the element(s) that describe the radio (its `<input type="radio">`), rendered on it. A
   * host `aria-describedby` lands here, as does the helper and error an `empty-tortilla-field`
   * around it forwards.
   */
  @Prop() ariaDescribedby?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the field `<div>`. */
  @Prop() fieldClass?: string;

  /** CSS class(es) on the `<input>`. */
  @Prop() inputClass?: string;

  /** CSS class(es) on the `<label>`. */
  @Prop() labelClass?: string;

  // --- Events ---

  /**
   * Fires when the user picks this radio, with its value. Cancelable: `preventDefault()` puts
   * the previous pick back.
   */
  @Event({ cancelable: true }) emptyTortillaRadioChange!: EventEmitter<string>;

  /** Fires when the input gains focus. */
  @Event() emptyTortillaRadioFocus!: EventEmitter<FocusEvent>;

  /** Fires when the input loses focus. */
  @Event() emptyTortillaRadioBlur!: EventEmitter<FocusEvent>;

  @State() private focused = false;

  connectedCallback() {
    this.fc.connect(this.host);
    syncers.set(this.host, () => {
      this.syncInput();
      this.fc.sync();
    });
    // After a move the set may differ (another form, a group).
    this.syncInputName();
  }

  disconnectedCallback() {
    this.fc.disconnect();
  }

  componentWillLoad() {
    this._generatedId = this._generatedId ?? uniqueId('empty-tortilla-radio');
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
    this.syncInputName();
    this.syncInput();
    this.fc.sync();
  }

  /** The platform moved the host to another form (`form="id"`, a move): another set. */
  formAssociatedCallback() {
    this.syncInputName();
    this.fc.sync();
  }

  @Watch('checked')
  onCheckedChange() {
    this.onCheckedWrite();
  }

  /**
   * A write of `checked`: the native radio shows it, and — as setting a native radio's
   * `checked` does — checking a standalone radio unchecks the rest of its set. Every member's
   * validity is re-read, since a required set's state is the set's.
   */
  private onCheckedWrite() {
    this.syncInput();
    if (this.checked && !this.group) {
      for (const radio of this.members()) {
        if (radio !== this.host && radio.checked) radio.checked = false;
      }
    }
    this.fc.sync();
    if (this.group) return;
    for (const radio of this.members()) {
      if (radio !== this.host) syncers.get(radio)?.();
    }
  }

  /**
   * Back to `defaultChecked` (else the loaded state). Inside a group the group restores the
   * selection instead. A reset is not an edit, but a bound model must hear it: Change fires
   * when the radio became the pick, and cannot be prevented.
   */
  formResetCallback() {
    if (this.group) return;
    const checked = this.defaultChecked ?? this.loadedChecked ?? false;
    const selected = checked && !this.checked;
    this.checked = checked;
    this.syncInput();
    if (selected) this.emptyTortillaRadioChange.emit(this.value);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  /** The radio group this radio belongs to, if any. */
  private get group(): HTMLElement | null {
    return this.host.closest('empty-tortilla-radio-group');
  }

  /**
   * The radios of this one's set, itself included: its group's, else — as for native radios —
   * those with the same `name` and form in the same tree that are not in a group. Unnamed and
   * ungrouped, a radio is a set of one.
   */
  private members(): RadioEl[] {
    const group = this.group;
    if (group) {
      return Array.from(group.querySelectorAll<RadioEl>('empty-tortilla-radio')).filter(
        (r) => r.closest('empty-tortilla-radio-group') === group,
      );
    }
    if (!this.name) return [this.host as RadioEl];
    const root = this.host.getRootNode() as Document | ShadowRoot;
    const form = this.fc.form();
    return Array.from(root.querySelectorAll<RadioEl>('empty-tortilla-radio')).filter(
      (r) =>
        r === this.host ||
        (r.name === this.name &&
          !r.closest('empty-tortilla-radio-group') &&
          (r.form ?? r.closest('form') ?? null) === form),
    );
  }

  private setRequired(): boolean {
    return this.members().some((r) => r.required);
  }

  /**
   * The inner radios carry no form owner (`form=""`) and so never submit; they share a name only
   * so the browser keeps them one set (one Tab stop, the arrow keys, one checked). The name is
   * the set's scope — the group, else the form (or the tree) plus `name` — so two forms' radios
   * named alike stay two sets, as native ones do.
   */
  private setName(): string | undefined {
    const group = this.group;
    if (group) return scopeKey(group);
    if (!this.name) return undefined;
    const scope = this.fc.form() ?? this.host.getRootNode();
    return `${scopeKey(scope)}:${this.name}`;
  }

  private syncInputName() {
    const input = this.inputEl;
    if (!input) return;
    const name = this.setName();
    if (name === undefined) {
      if (input.hasAttribute('name')) input.removeAttribute('name');
    } else if (input.name !== name) {
      input.name = name;
    }
  }

  /** The native radio shows `checked`. */
  private syncInput() {
    if (this.inputEl && this.inputEl.checked !== !!this.checked) {
      this.inputEl.checked = !!this.checked;
    }
  }

  private resolvedId(): string {
    return this.inputId ?? this._generatedId;
  }

  private getState(): string {
    return controlState(
      { disabled: this.isDisabled, readonly: this.readonly, focused: this.focused },
      this.checked ? 'checked' : 'unchecked',
    );
  }

  /** Named by its own label (the prop or slotted text) or `ariaLabel`. */
  private get hasOwnName(): boolean {
    return !!this.label || hasSlotContent(this.host, 'label') || !!this.ariaLabel;
  }

  /**
   * The user picked this radio (a click, the arrow keys, a label). The browser has already
   * moved the native check; the props follow, and a prevented Change puts the previous pick
   * back.
   */
  private handleChange = () => {
    if (this.readonly || this.isDisabled) {
      // Refused: every native radio of the set shows its prop again.
      for (const radio of this.members()) {
        const input = radio.querySelector<HTMLInputElement>('input[type="radio"]');
        if (input) input.checked = !!radio.checked;
      }
      return;
    }
    const previous = this.members().find((r) => r !== this.host && r.checked);
    // commitChange writes the pick, then — only when it is prevented — the previous one.
    const picks: Array<RadioEl | undefined> = [this.host, previous];
    commitChange(
      this.emptyTortillaRadioChange,
      this.value,
      previous?.value ?? '',
      () => this.pick(picks.shift()),
      () => this.fc.sync(),
    );
  };

  /** Checks `radio` and unchecks the rest of the set (none checked for `undefined`). */
  private pick(radio: RadioEl | undefined) {
    for (const member of this.members()) {
      const on = member === radio;
      member.checked = on;
      const input = member.querySelector<HTMLInputElement>('input[type="radio"]');
      if (input && input.checked !== on) input.checked = on;
    }
  }

  private handleFocus = (e: FocusEvent) => {
    this.focused = true;
    this.emptyTortillaRadioFocus.emit(e);
  };

  private handleBlur = (e: FocusEvent) => {
    this.focused = false;
    this.emptyTortillaRadioBlur.emit(e);
  };

  /**
   * Disabled by an ancestor `<fieldset disabled>` (or the form), rather than by the
   * `disabled` prop — kept out of that reflected prop on purpose, so re-enabling the
   * group releases the control again. Same pattern as empty-tortilla-text-field.
   */
  @State() private formDisabled = false;

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  render() {
    const id = this.resolvedId();
    const state = this.getState();

    return (
      <div data-empty-tortilla-component-name="radio" data-state={state} class={this.outerClass}>
        <div data-part="field" data-state={state} class={this.fieldClass}>
          <input
            data-part="input"
            data-state={state}
            class={this.inputClass}
            id={id}
            type="radio"
            // The host (or its group) submits: no form owner here. The set's shared name is
            // written in `syncInputName`.
            form={NO_FORM}
            value={this.value}
            checked={!!this.checked}
            disabled={this.isDisabled}
            // No aria-readonly here: ARIA doesn't allow it on role radio (axe
            // aria-allowed-attr). A read-only group says so on its radiogroup instead.
            onClick={(e: MouseEvent) => {
              if (this.readonly) e.preventDefault();
            }}
            ref={(el) => (this.inputEl = el as HTMLInputElement)}
            aria-label={this.ariaLabel ?? undefined}
            aria-labelledby={
              this.ariaLabelledby ?? (this.hasOwnName ? undefined : this.fc.labelIds())
            }
            aria-describedby={this.ariaDescribedby || undefined}
            aria-required={this.required && !this.group ? 'true' : undefined}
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
      </div>
    );
  }
}
