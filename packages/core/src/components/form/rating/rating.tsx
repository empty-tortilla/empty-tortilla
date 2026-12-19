import {
  Component,
  Element,
  Event,
  EventEmitter,
  Prop,
  State,
  Watch,
  forceUpdate,
  h,
} from '@stencil/core';
import { formatCount, type CountTemplate } from '../../../utils/format';
import { formatNumber } from '../../../utils/number-format';
import { hasSlotContent } from '../../../utils/slots';
import { logicalArrowKey } from '../../../utils/direction';
import {
  adoptHostAria,
  commitChange,
  controlState,
  describedBy,
  formControl,
  hasHelper,
  joinIds,
  watchHostWrites,
} from '../../../utils/form-control';
import { uniqueId } from '../../../utils/id';
import { type LiveMode } from '../../../utils/live';
import { resolveLocale } from '../../../utils/locale';
import { jsonProp } from '../../../utils/prop-value';
import { NOT_DRAWN_STYLE } from '../../../utils/visually-hidden';

/**
 * `empty-tortilla-rating` — headless star rating.
 *
 * Renders `max` star items and exposes a `role="slider"` control for keyboard
 * navigation. Click a filled star again to clear (set value to 0).
 *
 * ## Value and form
 * A click or a key that moves the value writes `value` (0 is no rating) and fires
 * `emptyTortillaRatingChange` with the number; it is cancelable, and `preventDefault()` puts
 * the previous value back. Setting `value` from script, even to the value it already holds,
 * moves the stars and fires nothing; a value that is not a number (`value=""`) is 0, and one
 * above `max` is `max`. `defaultValue` is the start value when `value` is unset, and what a
 * form reset returns to (without one, the value the rating loaded with).
 *
 * The host submits the value under `name` (a name set as a property works too), and nothing
 * while there is no rating; it follows `form="id"`, resets, is restored by the browser and is
 * disabled by a `<fieldset disabled>`. `required` makes no rating invalid (`valueMissing`, with
 * `requiredMessage`), reported against the stars, which read `requiredText` in their
 * description (a slider has no required state in ARIA). `invalid` + `errorText` is a custom
 * error. The host has `checkValidity()`, `reportValidity()`, `setCustomValidity()`, `validity`
 * and `validationMessage`. A read-only rating is submitted but never invalid.
 *
 * ## Names
 * The label (prop or slot) names the stars; without one, `ariaLabel` or `ariaLabelledby`
 * does, and a host `aria-label` / `aria-labelledby` moves there. A `<label for="host-id">`
 * names the stars when they have no name of their own, and clicking it focuses them.
 *
 * ## Slots
 * - `label` — label content; falls back to the `label` prop
 * - `helper` — helper text; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; only rendered when `invalid`
 *
 * ## Styling
 * - **Root**: `[data-empty-tortilla-component-name="rating"]`
 * - **Control** (the slider div): `[data-part="stars"]`
 * - **Item** (each star): `[data-part="item"]`
 * - **Item state**: `[data-part="item"][data-state="filled"]`, `[data-state="empty"]`
 * - **Root state**: `[data-empty-tortilla-component-name="rating"][data-state="disabled|readonly|invalid|default"]`
 *
 * The label, helper and error chrome is `empty-tortilla-field`, one level deeper — its own
 * `control` part wraps the stars, and the slider is named by the label through `aria-labelledby`.
 *
 * The outer element (outer wrapper `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="rating"]` or the `empty-tortilla-rating` tag.
 * @part stars - The `<div role="slider">` element
 * @part item - Each star `<span>`
 * @part required-text - Hidden `<span>` holding `requiredText`, read as the stars' description (while `required`)
 * @part helper - Helper text `<span>` (rendered by the composed field)
 * @part error - Error message `<span>` (rendered by the composed field)
 */
@Component({
  tag: 'empty-tortilla-rating',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaRating {
  @Element() host!: HTMLElement;

  private readonly _id = uniqueId('empty-tortilla-rating');
  private starsEl?: HTMLElement;
  /** The value the rating loaded with: the reset target when there is no `defaultValue`. */
  private _loaded?: number;

  private fc = formControl({
    name: () => this.name,
    // No rating submits nothing, so "not rated" is never read as zero stars.
    value: () => (this.currentValue ? String(this.currentValue) : null),
    anchor: () => this.starsEl,
    validity: () => {
      if (this.invalid) return { flags: { customError: true }, message: this.errorText };
      if (this.required && !this.currentValue) {
        return {
          flags: { valueMissing: true },
          message: this.requiredMessage ?? 'Choose a rating',
        };
      }
      return undefined;
    },
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: (entries) => {
      this.currentValue = this.normalise(entries.length ? Number(entries[0]) : 0);
      this.value = this.currentValue;
    },
  });

  /**
   * The current rating, 0 for none. A click or key writes it, then fires
   * `emptyTortillaRatingChange`; setting it fires nothing. Not a number (`value=""`) reads as 0,
   * above `max` as `max`.
   */
  @Prop({ mutable: true }) value?: number;

  /** The start value when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: number;

  /** Number of stars. */
  @Prop() max: number = 5;

  /** Prevents changing the value. */
  @Prop({ reflect: true }) readonly: boolean = false;

  /** Disables the widget entirely. */
  @Prop({ reflect: true }) disabled: boolean = false;

  /** No rating is invalid (`valueMissing`), and the label shows its required marker. */
  @Prop({ reflect: true }) required?: boolean;

  /** The validation message while `required` and there is no rating. */
  @Prop() requiredMessage: string = 'Choose a rating';

  /** Read in the stars' description while `required`, since a slider has no required state. */
  @Prop() requiredText: string = 'Required';

  /** Visible label text. */
  @Prop() label?: string;

  /** Accessible name when there is no visible label. A host `aria-label` moves here. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the stars. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /**
   * `aria-valuetext` of the slider; `{value}` and `{max}`. A string, or one text per plural
   * form chosen by `max` (`{ "one": "…", "other": "…" }`, a JSON attribute in HTML).
   */
  @Prop() valueText: CountTemplate = '{value} out of {max} stars';

  /** BCP 47 locale for the numbers this component shows; the page's own when unset. */
  @Prop() locale?: string;

  /**
   * `Intl.NumberFormat` options for those numbers — `{ maximumFractionDigits: 1 }`,
   * `{ style: 'percent' }`, … In HTML, a JSON attribute.
   */
  @Prop() numberFormat?: Intl.NumberFormatOptions | string;

  /** `aria-valuetext` when nothing is selected. */
  @Prop() emptyValueText: string = 'No rating';

  /** Helper text shown below the stars. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. Also the validation message then. */
  @Prop() errorText?: string;

  /** Marks the rating as invalid, showing the error slot/message; the form will not submit. */
  @Prop({ reflect: true }) invalid?: boolean;

  /** The name the value is submitted under. Works as an attribute or a property. */
  @Prop() name?: string;

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<label>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the `[data-part="stars"]` div. */
  @Prop() starsClass?: string;

  /** CSS class(es) on the helper `<span>`. */
  @Prop() helperClass?: string;

  /** CSS class(es) on the error `<span>`. */
  @Prop() errorClass?: string;

  /** CSS class(es) on each `[data-part="item"]` span. */
  @Prop() itemClass?: string;

  /**
   * How urgently a screen reader hears the error message when it appears: `'polite'`
   * (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() errorLive: LiveMode = 'polite';

  /**
   * Fires when the user changes the rating, with the new value (0 for none). Cancelable:
   * `preventDefault()` puts the previous value back.
   */
  @Event({ cancelable: true }) emptyTortillaRatingChange!: EventEmitter<number>;

  /** Fires when the stars gain focus. */
  @Event() emptyTortillaRatingFocus!: EventEmitter<FocusEvent>;

  /** Fires when the stars lose focus. */
  @Event() emptyTortillaRatingBlur!: EventEmitter<FocusEvent>;

  @State() private currentValue: number = 0;

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old value back) still moves the stars.
    watchHostWrites(this.host, ['value'], () => {
      this.currentValue = this.normalise(this.value ?? this.defaultValue);
      forceUpdate(this);
    });
  }

  disconnectedCallback() {
    this.fc.disconnect();
  }

  componentWillLoad() {
    this.currentValue = this.normalise(this.value ?? this.defaultValue);
    this._loaded ??= this.currentValue;
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  componentDidRender() {
    this.fc.sync();
  }

  @Watch('value')
  onValuePropChange(v?: number) {
    this.currentValue = this.normalise(v ?? this.defaultValue);
  }

  @Watch('max')
  onMaxChange() {
    this.currentValue = this.normalise(this.value ?? this.defaultValue);
  }

  /** The form reads the new value at once, not after the next render. */
  @Watch('currentValue')
  onCurrentChange() {
    this.fc.sync();
  }

  /**
   * Back to `defaultValue` (else the loaded value). A reset is not an edit, but a bound model
   * must hear it: Change fires when the value changed, and cannot be prevented.
   */
  formResetCallback() {
    const before = this.currentValue;
    this.currentValue = this.normalise(this.defaultValue ?? this._loaded);
    this.value = this.currentValue;
    if (this.currentValue !== before) this.emptyTortillaRatingChange.emit(this.currentValue);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  private get resolvedMax(): number {
    const max = Number(this.max);
    return Number.isFinite(max) && max > 0 ? Math.floor(max) : 5;
  }

  /** A value as a rating: a finite number inside 0–`max`; anything else (`NaN`) is 0. */
  private normalise(v: number | string | null | undefined): number {
    const n = typeof v === 'string' ? (v.trim() === '' ? NaN : Number(v)) : Number(v ?? NaN);
    return Number.isFinite(n) ? Math.min(this.resolvedMax, Math.max(0, n)) : 0;
  }

  private setValue(next: number) {
    if (this.isDisabled || this.readonly) return;
    if (next === this.currentValue) return;
    commitChange(
      this.emptyTortillaRatingChange,
      next,
      this.currentValue,
      (v) => {
        this.currentValue = v;
        this.value = v;
      },
      () => this.fc.sync(),
    );
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.isDisabled || this.readonly) return;
    const max = this.resolvedMax;
    // Normalised so the cases below read as pure LTR: under RTL the inline arrows swap,
    // because the item visually to the right is the *previous* one along the inline axis.
    switch (logicalArrowKey(e.key, this.host)) {
      case 'ArrowRight':
      case 'ArrowUp':
        e.preventDefault();
        this.setValue(Math.min(max, Math.floor(this.currentValue) + 1));
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        e.preventDefault();
        this.setValue(Math.max(0, Math.ceil(this.currentValue) - 1));
        break;
      case 'Home':
        e.preventDefault();
        this.setValue(0);
        break;
      case 'End':
        e.preventDefault();
        this.setValue(max);
        break;
    }
  };

  private handleItemClick(index: number) {
    // clicking the current value clears to 0
    this.setValue(index === this.currentValue ? 0 : index);
  }

  private handleFocus = (e: FocusEvent) => this.emptyTortillaRatingFocus.emit(e);

  private handleBlur = (e: FocusEvent) => this.emptyTortillaRatingBlur.emit(e);

  /**
   * Disabled by an ancestor `<fieldset disabled>` (or the form), rather than by the
   * `disabled` prop. Kept out of the reflected prop on purpose — see the same pattern
   * in empty-tortilla-text-field.
   */
  @State() private formDisabled = false;

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  /** The `aria-valuetext`: `emptyValueText` at 0, else `valueText` filled through Intl. */
  private spokenValue(value: number, max: number): string {
    if (value === 0) return this.emptyValueText ?? 'No rating';
    const locale = resolveLocale(this.host, this.locale);
    const options = jsonProp<Intl.NumberFormatOptions>(this.numberFormat);
    return formatCount(this.valueText ?? '{value} out of {max} stars', max, locale, {
      value: formatNumber(value, locale, options),
      max: formatNumber(max, locale, options),
    });
  }

  render() {
    const max = this.resolvedMax;
    const value = this.currentValue;
    const state = controlState({
      disabled: this.isDisabled,
      readonly: this.readonly,
      invalid: this.invalid,
    });
    const labelId = `${this._id}-label`;
    const requiredId = `${this._id}-required`;
    const hasLabel = !!this.label || hasSlotContent(this.host, 'label');
    // Named by `ariaLabelledby`, else its own label, else `ariaLabel`, else a <label for> at
    // the host, else the fallback name.
    const labelledby = this.ariaLabelledby
      ? joinIds(this.ariaLabelledby)
      : hasLabel
        ? labelId
        : this.ariaLabel
          ? undefined
          : this.fc.labelIds();
    const ariaLabel = labelledby ? undefined : this.ariaLabel || 'Rating';

    return (
      <div data-empty-tortilla-component-name="rating" data-state={state} class={this.outerClass}>
        <empty-tortilla-field
          errorLive={this.errorLive}
          for={this._id}
          labelId={labelId}
          label={this.label}
          required={this.required}
          invalid={this.invalid}
          state={state}
          helperText={this.helperText}
          errorText={this.errorText}
          labelClass={this.labelClass}
          helperClass={this.helperClass}
          errorClass={this.errorClass}
        >
          <slot name="label" slot="label" />
          <div
            data-part="stars"
            id={this._id}
            role="slider"
            aria-label={ariaLabel}
            aria-labelledby={labelledby}
            aria-valuemin={0}
            aria-valuemax={max}
            aria-valuenow={value}
            aria-valuetext={this.spokenValue(value, max)}
            aria-disabled={this.isDisabled ? 'true' : undefined}
            aria-readonly={this.readonly ? 'true' : undefined}
            aria-invalid={this.invalid ? 'true' : undefined}
            aria-describedby={joinIds(
              this.required && requiredId,
              describedBy(this._id, {
                helper: hasHelper(this.host, this.helperText),
                error: !!this.invalid,
              }),
            )}
            tabIndex={this.isDisabled ? -1 : 0}
            class={this.starsClass}
            ref={(el) => (this.starsEl = el as HTMLElement)}
            onKeyDown={this.handleKeyDown}
            onFocus={this.handleFocus}
            onBlur={this.handleBlur}
          >
            {Array.from({ length: max }, (_, i) => {
              const index = i + 1;
              const filled = index <= value;
              return (
                <span
                  key={index}
                  data-part="item"
                  data-index={index}
                  data-state={filled ? 'filled' : 'empty'}
                  aria-hidden="true"
                  class={this.itemClass}
                  onClick={() => this.handleItemClick(index)}
                >
                  ★
                </span>
              );
            })}
          </div>
          {this.required && (
            // Not drawn, yet still read through aria-describedby. By an inline style: it may
            // join after the field's first render (`NOT_DRAWN_STYLE`).
            <span
              key="required-text"
              data-part="required-text"
              id={requiredId}
              style={NOT_DRAWN_STYLE}
            >
              {this.requiredText ?? 'Required'}
            </span>
          )}
          <slot name="helper" slot="helper" />
          <slot name="error" slot="error" />
        </empty-tortilla-field>
      </div>
    );
  }
}
