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
import { toList } from '../../../utils/prop-value';
import { whileConnected } from '../../../utils/while-connected';
import { type LiveMode } from '../../../utils/live';
import { nameInnerGroup } from './group-name';
import { inOptionOrder } from '../listbox/option-order';

interface CheckboxElement extends HTMLElement {
  value?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
}

/**
 * `empty-tortilla-checkbox-group` — headless checkbox group rendered as a `<fieldset>`.
 *
 * Wrap `empty-tortilla-checkbox` children inside this component to manage a group of related
 * checkboxes as one value: the `value` list of the checked boxes' values.
 *
 * ## Value and form
 * Checking or unchecking a box writes `value` and fires `emptyTortillaCheckboxGroupChange` with
 * the new list; it is cancelable, and `preventDefault()` puts the previous list back. Setting
 * `value` from script fires nothing, and always updates the boxes, even to the list it already
 * holds. In HTML, `value` and `defaultValue` take a comma list (`value="ham,olives"`) or a JSON
 * array. `defaultValue` is the start value when `value` is unset (without either, the boxes
 * authored `checked` are the start value), and what a form reset returns to (without one, the
 * value the group loaded with).
 *
 * The group's host submits one entry per checked value under `name`, as native checkboxes
 * sharing a name do; the boxes inside submit nothing of their own unless given a `name`. It
 * follows `form="id"`, resets, is restored by the browser and is disabled by a
 * `<fieldset disabled>`. `required` makes it invalid (`valueMissing`, with `requiredMessage`)
 * until a box is checked, and `invalid` makes it invalid with `errorText`; a blocked submit
 * focuses the first enabled box. A required group also says so in its name (`requiredText`,
 * visually hidden in the legend), since a `group` cannot be `aria-required`. The host has
 * `checkValidity()`, `reportValidity()`, `setCustomValidity()`, `validity` and
 * `validationMessage`. A read-only group is submitted but never invalid.
 *
 * ## Composition
 * The `<fieldset>` — legend, helper and error text, `aria-describedby`, the native disabled
 * cascade and read-only propagation — is `empty-tortilla-fieldset`, rendered inside this
 * component. This component owns only the selection: the `value` list, keeping each
 * checkbox's `checked` in step with it, and its form value.
 *
 * ## Slots
 * - `legend` — the group label; falls back to the `label` prop
 * - (default) — `empty-tortilla-checkbox` items
 * - `helper` — helper text; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; only shown when `invalid` is set
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="..."]` selectors — `helper`/`error` are the composed fieldset's parts
 *
 * The outer element (the host, whose only child is the composed `empty-tortilla-fieldset`)
 * carries no `data-part`; select it with `[data-empty-tortilla-component-name="checkbox-group"]`
 * or the `empty-tortilla-checkbox-group` tag.
 * @part items - `<div>` wrapping the slotted checkboxes
 * @part required-text - Visually hidden `requiredText` in the legend, while `required`
 *
 * The legend is composed via `empty-tortilla-label` (`as="legend"`) — its own parts
 * (`start`/`end`/`required-indicator`) live one level deeper, inside
 * `empty-tortilla-checkbox-group empty-tortilla-label`.
 */
@Component({
  tag: 'empty-tortilla-checkbox-group',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaCheckboxGroup {
  @Element() host!: HTMLElement;

  /** The value the group loaded with: the reset target when there is no `defaultValue`. */
  private loadedValue?: string[];

  /** Set while a form reset is in flight: the checkboxes' own reset events are not edits. */
  private resetting = false;

  private fc = formControl({
    name: () => this.name,
    // One entry per checked value; nothing when none is checked.
    value: () => this.current(),
    anchor: () => this.anchor(),
    validity: () => {
      if (this.invalid) return { flags: { customError: true }, message: this.errorText };
      if (this.required && this.current().length === 0) {
        return {
          flags: { valueMissing: true },
          message: this.requiredMessage ?? 'Select at least one option',
        };
      }
      return undefined;
    },
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: (entries) => {
      this.value = entries;
      this.syncChildren();
    },
  });

  // --- State ---

  /**
   * The values of the checked boxes. Setting it fires no event. In HTML, a comma list or a JSON
   * array.
   */
  @Prop({ mutable: true }) value?: string[] | string;

  /** The start value when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string[] | string;

  /** The name the group submits each checked value under. Works as an attribute or a property. */
  @Prop() name?: string;

  /** Disables the entire group (via `<fieldset disabled>`). */
  @Prop({ reflect: true }) disabled?: boolean;

  /**
   * Locks the value without switching the control off: it stays focusable, tabbable
   * and selectable, and is announced read-only rather than disabled. Inherited from
   * an ancestor `empty-tortilla-fieldset` with `readonly` set.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /** Marks the group as invalid, showing the error slot/message; it then fails validation. */
  @Prop({ reflect: true }) invalid?: boolean;

  /**
   * At least one box must be checked: the legend shows the required marker and says
   * `requiredText`, and until then the group fails validation with `valueMissing`.
   */
  @Prop({ reflect: true }) required?: boolean;

  /** The validation message while `required` and nothing is checked. */
  @Prop() requiredMessage: string = 'Select at least one option';

  /** Visually hidden text in the legend of a `required` group, so the requirement is heard. */
  @Prop() requiredText: string = 'required';

  // --- Content ---

  /** Group label fallback (use `legend` slot for rich content). */
  @Prop() label?: string;

  /** Accessible name when there is no visible legend. A host `aria-label` moves here. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the group. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Helper text shown below the group. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set; also its validation message. */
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
   * Fires when the user checks or unchecks a box, with the new list of checked values.
   * Cancelable: `preventDefault()` puts the previous list back.
   */
  @Event({ cancelable: true }) emptyTortillaCheckboxGroupChange!: EventEmitter<string[]>;

  componentWillLoad() {
    // This component's own render() root is the composed <empty-tortilla-fieldset>, so
    // "its own root" is the host itself — written imperatively (not via <Host> JSX, which
    // throws in mock-doc for shadow:false), same convention as alert-dialog.
    this.host.setAttribute('data-empty-tortilla-component-name', 'checkbox-group');
    if (this.loadedValue === undefined) {
      if (this.value === undefined || this.value === null) {
        this.value =
          this.defaultValue !== undefined && this.defaultValue !== null
            ? toList(this.defaultValue)
            : this.authoredValue();
      } else if (!Array.isArray(this.value)) {
        this.value = toList(this.value);
      }
      this.loadedValue = this.current();
    }
    // Before the checkboxes' first render, as radio-group does: told only after load, a
    // checkbox a framework created (its `value` a property) painted a frame unchecked.
    this.syncChildren();
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  /** The values of the boxes authored `checked` (or `default-checked`). */
  private authoredValue(): string[] {
    // The children are in the DOM but may not be upgraded yet: read the attributes too.
    return this.checkboxes()
      .filter(
        (c) =>
          c.checked === true ||
          c.defaultChecked === true ||
          c.hasAttribute('checked') ||
          c.hasAttribute('default-checked'),
      )
      .map((c) => c.value ?? c.getAttribute('value') ?? '')
      .filter(Boolean);
  }

  /** `value` as a list: a comma list or JSON array written as a string is read as one. */
  private current(): string[] {
    return toList(this.value);
  }

  /** The box a blocked submit focuses: the first enabled one. */
  private anchor(): HTMLElement | undefined {
    return (
      Array.from(this.host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')).find(
        (input) => !input.disabled,
      ) ?? undefined
    );
  }

  /**
   * Back to `defaultValue` (else the loaded value). The platform calls the host first, then
   * each checkbox in tree order, and each checkbox resets to its *own* initial state (from
   * before the group pushed the selection down) and reports it — so those reports are
   * swallowed, and the group's value is restored after them, in a microtask. A reset is not an
   * edit, but a bound model must hear it: Change fires when the value changed, and cannot be
   * prevented.
   */
  formResetCallback() {
    this.resetting = true;
    const before = this.current();
    queueMicrotask(() => {
      this.resetting = false;
      const next =
        this.defaultValue !== undefined && this.defaultValue !== null
          ? toList(this.defaultValue)
          : [...(this.loadedValue ?? [])];
      this.value = next;
      // The @Watch does this too, but not when the array is equal by reference.
      this.syncChildren();
      if (!sameList(before, next)) this.emptyTortillaCheckboxGroupChange.emit(next);
    });
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  componentDidLoad() {
    this.syncChildren();
    this.fc.sync();
    this._wiring.start();
  }

  componentDidRender() {
    nameInnerGroup(this.host, this.ariaLabel, this.ariaLabelledby);
    this.fc.sync();
  }

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old list back) still re-checks the boxes.
    watchHostWrites(this.host, ['value'], () => {
      this.syncChildren();
      this.fc.sync();
    });
    if (this._wiring.resume()) this.syncChildren();
  }

  disconnectedCallback() {
    this._wiring.stop();
    this.fc.disconnect();
  }

  /** The items `<div>` the checkboxes belong in. */
  private _itemsEl?: HTMLElement;

  /**
   * A checkbox rendered later is adopted into the group and synced at once — checked when its
   * value is already in `value`. Re-attached after a DOM move.
   */
  private _wiring = whileConnected(() =>
    observeChildren(
      this.host,
      () => {
        adoptStrays(this.host, this._itemsEl, { accept: (c) => !c.hasAttribute('slot') });
        this.syncChildren();
        this.fc.sync();
      },
      { subtree: true },
    ),
  );

  /** `value` set after load (a controlled binding, saved data) checks those boxes. */
  @Watch('value')
  onValueChange() {
    if (typeof this.value === 'string') {
      // An attribute after load: kept as the list it means.
      this.value = toList(this.value);
      return;
    }
    this.syncChildren();
    this.fc.sync();
  }

  @Listen('emptyTortillaCheckboxChange', { capture: true })
  handleCheckboxChange(event: CustomEvent<boolean>) {
    const target = event.target as CheckboxElement;
    if (target.tagName !== 'EMPTY-TORTILLA-CHECKBOX') return;
    if (target.closest('empty-tortilla-checkbox-group') !== this.host) return;
    event.stopPropagation();
    if (this.resetting) return;
    if (this.readonly) {
      // Refused: the boxes show the group's value again.
      this.syncChildren();
      return;
    }

    const val = target.value;
    if (!val) return;

    const checked = event.detail;
    const previous = this.current();
    // Skip if the checkbox state hasn't actually changed (guards against duplicate events)
    if (checked === previous.includes(val)) return;

    // In the boxes' order, as native checkboxes submit, whatever order they were ticked in.
    const next = inOptionOrder(
      checked ? [...previous, val] : previous.filter((v) => v !== val),
      this.checkboxes().map((c) => ({ value: c.value ?? c.getAttribute('value') ?? '' })),
    );

    commitChange(
      this.emptyTortillaCheckboxGroupChange,
      next,
      previous,
      (v) => {
        this.value = v;
        this.syncChildren();
      },
      () => this.fc.sync(),
    );
  }

  /** This group's own checkboxes (not a nested group's). */
  private checkboxes(): CheckboxElement[] {
    return Array.from(
      this.host.querySelectorAll<CheckboxElement>('empty-tortilla-checkbox'),
    ).filter((c) => c.closest('empty-tortilla-checkbox-group') === this.host);
  }

  /**
   * Only the selection is pushed down. `disabled` and `readonly` reach each checkbox through
   * the composed fieldset — the native `<fieldset disabled>` cascade delivers
   * `formDisabledCallback` to every form-associated checkbox, and the fieldset's own read-only
   * propagation sets their `readonly` — so this component never writes a checkbox's own
   * `disabled`/`readonly` prop, and one the consumer disabled or locked individually stays
   * exactly as the consumer left it. The group submits the value, so no `name` is pushed down.
   */
  private syncChildren() {
    const valueSet = new Set(this.current());
    for (const checkbox of this.checkboxes()) {
      const value = checkbox.value ?? checkbox.getAttribute('value');
      if (value) checkbox.checked = valueSet.has(value);
    }
  }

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
    return (
      <empty-tortilla-fieldset
        errorLive={this.errorLive}
        label={this.label}
        required={this.required}
        // The fieldset's legend says "required" (visually hidden) after the label.
        requiredText={this.requiredText ?? 'required'}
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

function sameList(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return b.every((v) => set.has(v));
}
