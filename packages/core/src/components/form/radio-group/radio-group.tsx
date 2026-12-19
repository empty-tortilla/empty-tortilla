import {
  Component,
  Element,
  Event,
  EventEmitter,
  Listen,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import {
  adoptHostAria,
  commitChange,
  formControl,
  watchHostWrites,
} from '../../../utils/form-control';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { type LiveMode } from '../../../utils/live';
import { nameInnerGroup } from '../checkbox-group/group-name';

interface RadioElement extends HTMLElement {
  value?: string;
  checked?: boolean;
  defaultChecked?: boolean;
}

/**
 * `empty-tortilla-radio-group` — headless radio group rendered as a `<fieldset>`.
 *
 * Wrap `empty-tortilla-radio` children inside this component to manage single-selection.
 * The group tells each child radio whether it is checked; `disabled` and `readonly` reach them
 * through the composed fieldset (see below).
 *
 * ## Value and form
 * `value` is the picked radio's value. A pick writes it and fires
 * `emptyTortillaRadioGroupChange` with it; the event is cancelable, and `preventDefault()` puts
 * the previous pick back. Setting `value` from script fires nothing, and always updates the
 * radios, even to the value it already holds. `defaultValue` is the start value when `value` is
 * unset (without either, a radio authored `checked` is the start value), and what a form reset
 * returns to (without one, the value the group loaded with).
 *
 * The group's host submits `value` under `name` (nothing while no radio is picked, as native
 * radios); the radios submit nothing themselves. It follows `form="id"`, resets, is restored by
 * the browser and is disabled by a `<fieldset disabled>`. `required` makes it invalid
 * (`valueMissing`, with `requiredMessage`) until a radio is picked, and `invalid` makes it
 * invalid with `errorText`; a blocked submit focuses the checked radio, else the first enabled
 * one. The host has `checkValidity()`, `reportValidity()`, `setCustomValidity()`, `validity` and
 * `validationMessage`. A read-only group is submitted but never invalid.
 *
 * ## Composition
 * The `<fieldset role="radiogroup">` — legend, helper and error text, `aria-describedby`,
 * `aria-required`/`aria-readonly`, the native disabled cascade and read-only propagation — is
 * `empty-tortilla-fieldset`, rendered inside this component. This component owns only the
 * selection and its form value; it never writes a radio's own `disabled`/`readonly` prop, so a
 * radio the consumer disabled or locked individually stays exactly as the consumer left it.
 *
 * ## Slots
 * - `legend` — the group label; falls back to the `label` prop
 * - (default) — `empty-tortilla-radio` items
 * - `helper` — helper text; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; only shown when `invalid` is set
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="..."]` selectors — `helper`/`error` are the composed fieldset's parts
 *
 * The outer element (the host, whose only child is the composed `empty-tortilla-fieldset`)
 * carries no `data-part`; select it with `[data-empty-tortilla-component-name="radio-group"]`
 * or the `empty-tortilla-radio-group` tag.
 * @part items - `<div>` wrapping the slotted radios
 *
 * The legend is composed via `empty-tortilla-label` (`as="legend"`) — its own parts
 * (`start`/`end`/`required-indicator`) live one level deeper, inside
 * `empty-tortilla-radio-group empty-tortilla-label`.
 */
@Component({
  tag: 'empty-tortilla-radio-group',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaRadioGroup {
  @Element() host!: HTMLElement;

  /** The value the group loaded with: the reset target when there is no `defaultValue`. */
  private loadedValue?: string | null;

  private fc = formControl({
    name: () => this.name,
    value: () => this.current(),
    anchor: () => this.anchor(),
    validity: () => {
      if (this.invalid) return { flags: { customError: true }, message: this.errorText };
      if (this.required && this.current() === null) {
        return {
          flags: { valueMissing: true },
          message: this.errorText || (this.requiredMessage ?? 'Select an option'),
        };
      }
      return undefined;
    },
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: ([v]) => {
      this.value = v;
      this.notifyChildren();
    },
  });

  // --- State ---

  /** The value of the picked radio. Setting it fires no event. */
  @Prop({ mutable: true }) value?: string;

  /** The start value when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string;

  /**
   * The name the group submits its value under. Works as an attribute or a property. Without
   * one the radios still act as one set but, like an unnamed native control, submit nothing.
   */
  @Prop() name?: string;

  /** Disables the entire group (via `<fieldset disabled>`). */
  @Prop({ reflect: true }) disabled?: boolean;

  /**
   * Locks the value without switching the control off: it stays focusable, tabbable
   * and selectable, and is announced read-only rather than disabled. Inherited from
   * an ancestor `empty-tortilla-fieldset` with `readonly` set.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /**
   * A choice is required: the legend shows the required marker, the radiogroup is
   * `aria-required`, and until a radio is checked the group fails constraint validation with
   * `valueMissing` (a native submit focuses the first radio and shows `requiredMessage`).
   */
  @Prop({ reflect: true }) required?: boolean;

  /**
   * Validation message while `required` and nothing is chosen, when no `errorText` is set
   * (an `errorText` is the message for every failure).
   */
  @Prop() requiredMessage: string = 'Select an option';

  /** Marks the group as invalid, showing the error slot/message; it then fails validation. */
  @Prop({ reflect: true }) invalid?: boolean;

  // --- Content ---

  /** Group label fallback (use `legend` slot for rich content). */
  @Prop() label?: string;

  /** Accessible name when there is no visible legend. A host `aria-label` moves here. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the group. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Helper text shown below the group. */
  @Prop() helperText?: string;

  /**
   * Error message shown when `invalid` is set. Also the group's constraint-validation
   * message.
   */
  @Prop() errorText?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<fieldset>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<legend>`. */
  @Prop() legendClass?: string;

  /** CSS class(es) on the items `<div>`. */
  @Prop() itemsClass?: string;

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
   * Fires when the user picks a radio, with its value (`null` when a form reset leaves nothing
   * picked). Cancelable: `preventDefault()` puts the previous pick back.
   */
  @Event({ cancelable: true }) emptyTortillaRadioGroupChange!: EventEmitter<string | null>;

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old pick back) still re-checks the radios.
    watchHostWrites(this.host, ['value'], () => {
      this.notifyChildren();
      this.fc.sync();
    });
    // After a DOM move the radio observer comes back, and what changed while detached is read.
    if (this._wiring.resume()) this.notifyChildren();
  }

  componentWillLoad() {
    // Root is the composed fieldset, so the component name lives on the host — same
    // convention as alert-dialog and checkbox-group.
    this.host.setAttribute('data-empty-tortilla-component-name', 'radio-group');
    if (this.loadedValue === undefined) {
      if (this.value === undefined || this.value === null) {
        this.value = this.defaultValue ?? this.authoredPick();
      }
      this.loadedValue = this.current();
    }
    // Before the radios' first render: a radio renders once the group has, so it paints its
    // `data-state` with the group's pick. Told only after load, a radio a framework created
    // (its `value` a property) painted a frame unchecked, its native input already checked.
    this.notifyChildren();
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  /** The value of a radio authored `checked` (or `default-checked`), as a native group starts. */
  private authoredPick(): string | undefined {
    const radio = this.radios().find(
      (r) =>
        r.checked === true ||
        r.defaultChecked === true ||
        r.hasAttribute('checked') ||
        r.hasAttribute('default-checked'),
    );
    return radio ? (radio.value ?? radio.getAttribute('value') ?? undefined) : undefined;
  }

  /** The value, `null` when nothing is picked. */
  private current(): string | null {
    return this.value === undefined || this.value === null ? null : this.value;
  }

  /** The radio a blocked submit focuses: the checked one, else the first enabled one. */
  private anchor(): HTMLElement | undefined {
    const inputs = Array.from(
      this.host.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
    ).filter((input) => !input.disabled);
    return inputs.find((input) => input.checked) ?? inputs[0];
  }

  componentDidRender() {
    nameInnerGroup(this.host, this.ariaLabel, this.ariaLabelledby);
    this.fc.sync();
  }

  /**
   * Back to `defaultValue` (else the loaded value). The radios inside leave the reset to the
   * group. A reset is not an edit, but a bound model must hear it: Change fires when the value
   * changed, and cannot be prevented.
   */
  formResetCallback() {
    const next = this.defaultValue ?? this.loadedValue ?? null;
    const changed = next !== this.current();
    this.value = next ?? undefined;
    this.notifyChildren();
    if (changed) this.emptyTortillaRadioGroupChange.emit(next);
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

  componentDidLoad() {
    this.notifyChildren();
    // The radios' inputs (the validity anchor) exist now.
    this.fc.sync();
    this._wiring.start();
  }

  disconnectedCallback() {
    this._wiring.stop();
    this.fc.disconnect();
  }

  /** The items `<div>` the radios belong in. */
  private _itemsEl?: HTMLElement;

  /**
   * A radio rendered later (an async option list, a conditional child) is adopted into the
   * group and given its checked state at once, so it joins the native arrow-key set without
   * waiting for a click; the validity anchor follows radios added or removed. Subtree: each
   * radio's own input appears only once that radio renders. Re-attached after a DOM move.
   */
  private _wiring = whileConnected(() =>
    observeChildren(
      this.host,
      (records) => {
        adoptStrays(this.host, this._itemsEl, { accept: (c) => !c.hasAttribute('slot') });
        if (!records.some(touchesRadios)) return;
        this.notifyChildren();
        this.fc.sync();
      },
      { subtree: true },
    ),
  );

  /** `value` set after load (a controlled binding, saved data) checks that radio. */
  @Watch('value')
  onValueChange() {
    this.notifyChildren();
    this.fc.sync();
  }

  @Listen('emptyTortillaRadioChange', { capture: true })
  handleRadioChange(event: CustomEvent<string>) {
    const target = event.target as HTMLElement;
    if (target.tagName !== 'EMPTY-TORTILLA-RADIO') return;
    if (target.closest('empty-tortilla-radio-group') !== this.host) return;
    event.stopPropagation();
    if (this.readonly || this.isDisabled) {
      // Refused: the radios show the group's value again.
      this.notifyChildren();
      return;
    }
    const next = event.detail;
    const previous = this.current();
    if (next === previous) return;
    commitChange(
      this.emptyTortillaRadioGroupChange,
      next,
      previous,
      (v) => {
        this.value = v ?? undefined;
        this.notifyChildren();
      },
      () => this.fc.sync(),
    );
  }

  /** This group's own radios (not a nested group's). */
  private radios(): RadioElement[] {
    return Array.from(this.host.querySelectorAll<RadioElement>('empty-tortilla-radio')).filter(
      (r) => r.closest('empty-tortilla-radio-group') === this.host,
    );
  }

  /**
   * Only the selection is pushed down. `disabled` and `readonly` reach each radio through the
   * composed fieldset — the native `<fieldset disabled>` cascade delivers `formDisabledCallback`
   * to every form-associated radio, and the fieldset's own read-only propagation sets their
   * `readonly` — so this component never writes a radio's own `disabled`/`readonly` prop. Each
   * radio's native input is set too, since a same-value write never reaches its render.
   */
  private notifyChildren() {
    const value = this.current();
    for (const radio of this.radios()) {
      const on = value !== null && (radio.value ?? radio.getAttribute('value')) === value;
      radio.checked = on;
      const input = radio.querySelector<HTMLInputElement>('input[type="radio"]');
      if (input && input.checked !== on) input.checked = on;
    }
  }

  render() {
    return (
      <empty-tortilla-fieldset
        errorLive={this.errorLive}
        groupRole="radiogroup"
        label={this.label}
        required={this.required}
        invalid={this.invalid}
        helperText={this.helperText}
        errorText={this.errorText}
        disabled={this.isDisabled}
        readonly={this.readonly}
        outerClass={this.outerClass}
        legendClass={this.legendClass}
        helperClass={this.helperClass}
        errorClass={this.errorClass}
      >
        <slot name="legend" slot="legend" />

        <div
          data-part="items"
          class={this.itemsClass}
          ref={(el) => (this._itemsEl = el as HTMLElement)}
        >
          <slot />
        </div>

        <slot name="helper" slot="helper" />
        <slot name="error" slot="error" />
      </empty-tortilla-fieldset>
    );
  }
}

const RADIO = 'empty-tortilla-radio, input[type="radio"]';

/** The mutation added or removed a radio (or a radio's input). */
function touchesRadios(record: MutationRecord): boolean {
  return [...Array.from(record.addedNodes), ...Array.from(record.removedNodes)].some((node) => {
    // `Element` here is Stencil's decorator, so test the node type instead of instanceof.
    if (node.nodeType !== Node.ELEMENT_NODE) return false;
    const el = node as HTMLElement;
    return el.matches(RADIO) || el.querySelector(RADIO) !== null;
  });
}
