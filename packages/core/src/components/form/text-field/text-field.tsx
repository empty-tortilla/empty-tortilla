import {
  Component,
  Element,
  Event,
  EventEmitter,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import {
  NO_FORM,
  adoptHostAria,
  commitChange,
  controlState,
  describedBy,
  formControl,
  hasHelper,
  joinIds,
  nativeValidity,
  watchHostWrites,
  type ControlValidity,
} from '../../../utils/form-control';
import { countText, countUnits, countWords, overBy } from '../../../utils/char-count';
import { resolveLocale } from '../../../utils/locale';
import { hasSlotContent } from '../../../utils/slots';
import { NOT_DRAWN_STYLE } from '../../../utils/visually-hidden';
import { SrStatus } from '../../../utils/sr-status';
import { uniqueId } from '../../../utils/id';
import { type LiveMode } from '../../../utils/live';

/**
 * `empty-tortilla-text-field` — headless text input with label, helper, and error support.
 *
 * ## Multi-line
 * `multiline` renders a `<textarea>` in place of the `<input>` — the same field, the same
 * wrapper, prefix and suffix, a different control. `rows`, `cols` and `resize` apply then;
 * `type`, `min`/`max`/`step`, `pattern` and `fieldInputMode` do not (a textarea has none of
 * them) and are ignored. `empty-tortilla-textarea` is this mode as its own tag.
 *
 * ## Character count
 * `showCount` renders a `count` part after the input — "12 / 200" through `countLabel`, or the
 * bare count without `maxlength` — and announces it through a polite live region half a second
 * after typing stops (never on every keystroke). The control's description carries the count
 * too, so it is read when focus arrives, but through a hidden copy that stands still while the
 * field has focus and catches up when focus leaves: a reader that speaks a focused field's
 * description each time it changes (NVDA) would otherwise read the helper and the count after
 * every key.
 * With `showCount`, **`maxlength` becomes a soft limit**: it is no longer passed to the native
 * control, so typing continues past it, the count reads `overLimitLabel` ("3 over the limit"),
 * the field shows `data-state="invalid"` and the form's validity carries `tooLong` until the
 * text is back under the limit — the GOV.UK / USWDS character-count behaviour. Without
 * `showCount`, `maxlength` is the native hard stop it always was. Numbers go through
 * `Intl.NumberFormat` with `locale`.
 *
 * `maxwords` counts words (runs of non-space characters) instead of characters, against that
 * limit, with the same soft-limit behaviour; a `maxlength` set beside it stays the native hard
 * stop. `threshold` (a percentage of the limit) keeps the count hidden until the text reaches
 * that share of it: GOV.UK's "only show the count when it matters". The part stays in place,
 * not displayed (an inline `display: none`). While hidden, the count is also out of the
 * control's `aria-describedby`, and its live region is silent and empty: what it last said is
 * cleared, so a reader browsing the page does not meet "3 words too many" under a text that is
 * back within bounds. The id comes out of the description rather than relying on the element
 * being hidden: the accessible-name computation reads a hidden element that `aria-describedby`
 * points at, so every browser would still give the field the count as its description on
 * focus. It joins the description once it shows and focus has left.
 *
 * ## Value and form
 * `value` is the current text. Typing updates it and fires `emptyTortillaTextFieldInput`;
 * committing it (leaving the field, or Enter) fires `emptyTortillaTextFieldChange`, which is
 * cancelable: `preventDefault()` puts the previously committed text back. Writing `value`
 * from script, even to the text it already holds, always updates the field and fires nothing.
 * `defaultValue` is the start text and what a form reset returns to (without one, the text the
 * field loaded with).
 *
 * The host takes part in its form: it submits `value` under `name` (an empty field sends
 * `""`), follows `form="id"`, resets, is restored by the browser, and is disabled by a
 * `<fieldset disabled>`. A read-only field is submitted but never invalid. Its validity — the
 * native `required`, `type`, `pattern`, `minlength`, `min`/`max`/`step` checks, `invalid`, and
 * the soft limit below — is the host's (`checkValidity()`, `reportValidity()`,
 * `setCustomValidity()`, `validity`, `validationMessage`), reported against the input.
 * `requiredMessage` replaces the browser's message for an empty required field. A
 * `<label for>` pointing at the host names the input and focuses it.
 *
 * Enter in a single-line field fires `emptyTortillaTextFieldSubmit`, then submits the form
 * (through its default button) unless that event, or the keydown, was prevented.
 *
 * ## Slots
 * - `label` — label text; falls back to the `label` prop
 * - `helper` — helper text below the input; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; only rendered when `invalid` is set
 * - `prefix` — content placed inside the input wrapper, before the input (e.g. an icon)
 * - `suffix` — content placed inside the input wrapper, after the input (e.g. a clear button)
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="..."]` selectors
 * - **State CSS**: `[data-part="input"][data-state="invalid"]`, `[data-state="disabled"]`,
 *   `[data-state="readonly"]`, `[data-state="focused"]`
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="text-field"]` or the `empty-tortilla-text-field` tag.
 * @part input-wrapper - `<div>` wrapping prefix, input, suffix
 * @part prefix - `<span>` wrapping the prefix slot
 * @part input - The `<input>` element (a `<textarea>` with `multiline`)
 * @part suffix - `<span>` wrapping the suffix slot
 * @part count - Character or word count `<span>` (`showCount`; `data-state="default|over"`;
 *   not displayed, by an inline `display: none`, and out of the description while under
 *   `threshold`)
 * @part count-status - Visually-hidden live region announcing the count (debounced)
 * @part helper - Helper text `<span>` (rendered by the composed field)
 * @part error - Error message `<span>` (rendered by the composed field)
 *
 * The label, helper and error chrome is `empty-tortilla-field`, one level deeper — its `control`
 * part wraps the control markup, and the label's own parts (`start`/`end`/`required-indicator`)
 * sit inside `empty-tortilla-text-field empty-tortilla-field empty-tortilla-label`.
 */
@Component({
  tag: 'empty-tortilla-text-field',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaTextField {
  @Element() host!: HTMLElement;

  private _generatedId!: string;
  /** The text the field loaded with: the reset target when there is no `defaultValue`. */
  private loadedValue?: string;
  /** The text as last committed (or when focus arrived): what a prevented Change restores. */
  private committed = '';
  private controlEl?: HTMLInputElement | HTMLTextAreaElement;

  private fc = formControl({
    name: () => this.name,
    // An empty text field submits "", as a native one does.
    value: () => this.value ?? '',
    anchor: () => this.controlEl,
    validity: () => this.ownValidity(),
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: ([text]) => {
      this.value = text ?? '';
    },
  });

  // --- Content ---

  /** Label text fallback (use `label` slot for rich content). */
  @Prop() label?: string;

  /** Helper text shown below the input. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. */
  @Prop() errorText?: string;

  /** Placeholder text for the input. */
  @Prop() placeholder?: string;

  /**
   * The current text. A user edit updates it; writing it always updates the field, even with
   * the text it already holds.
   */
  @Prop({ mutable: true }) value?: string;

  /** The start text when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string;

  // --- State ---

  /** Marks the field as invalid, showing the error slot/message. */
  @Prop({ reflect: true }) invalid?: boolean;

  /** Disables the input. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Marks the field as required. */
  @Prop({ reflect: true }) required?: boolean;

  /** The message for an empty required field; the browser's own when unset. */
  @Prop() requiredMessage?: string;

  /** Makes the input read-only. */
  @Prop({ reflect: true }) readonly?: boolean;

  // --- Input attributes ---

  /** HTML input type. Defaults to "text". Ignored with `multiline`. */
  @Prop() type: string = 'text';

  // --- Multi-line ---

  /** Renders a `<textarea>` instead of an `<input>`. See the class doc. */
  @Prop() multiline?: boolean;

  /** Visible number of text lines (`multiline`). Defaults to `3`. */
  @Prop() rows?: number;

  /** Visible width in average character widths (`multiline`). Browser default when unset. */
  @Prop() cols?: number;

  /** CSS `resize` behaviour of the textarea (`multiline`). Defaults to `"vertical"`. */
  @Prop() resize: 'none' | 'vertical' | 'horizontal' | 'both' = 'vertical';

  /** The name the value is submitted under. Works as an attribute or a property. */
  @Prop() name?: string;

  /** `autocomplete` attribute. */
  @Prop() autocomplete?: string;

  /** Maximum character length. */
  @Prop() maxlength?: number;

  /** Minimum character length. */
  @Prop() minlength?: number;

  /** `min` attribute — for `type="number"`, `"date"`, `"time"` and friends. */
  @Prop() min?: number | string;

  /** `max` attribute — for `type="number"`, `"date"`, `"time"` and friends. */
  @Prop() max?: number | string;

  /** `step` attribute — for `type="number"`, `"date"`, `"time"` and friends. */
  @Prop() step?: number | string;

  /** `pattern` attribute — a regular expression the value must match for the form to submit. */
  @Prop() pattern?: string;

  /**
   * `inputmode` attribute (`"numeric"`, `"decimal"`, `"tel"`, `"email"`…), which picks the
   * virtual keyboard on touch devices without changing the input's `type`. Named
   * `fieldInputMode` because `inputMode` is already an `HTMLElement` property and cannot be a prop.
   */
  @Prop() fieldInputMode?: string;

  // --- ARIA ---

  /** Overrides the auto-generated id used to link label and input. */
  @Prop() inputId?: string;

  /** Additional description element IDs (space-separated). */
  @Prop() ariaDescribedby?: string;

  /**
   * Accessible name for the input when there is no visible label (a search box, a table-cell
   * editor). Rendered as `aria-label` on the input, not on the host.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the input (a column header). Rendered on the input. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Show a character count after the input; turns `maxlength` into a soft limit (see above). */
  @Prop() showCount: boolean = false;

  /** Count words instead of characters, against this soft limit (`showCount`). */
  @Prop() maxwords?: number;

  /**
   * Percentage (0–100) of the limit the text must reach before the count shows (`showCount`
   * with `maxlength` or `maxwords`). The count is always shown when unset.
   */
  @Prop() threshold?: number;

  /** Count text with a `maxlength`; `{count}` and `{max}`. Without one, the bare count shows. */
  @Prop() countLabel: string = '{count} / {max}';

  /** Count text while over the limit; `{over}` is the excess. */
  @Prop() overLimitLabel: string = '{over} over the limit';

  /** BCP 47 locale for the count's numbers; the closest `lang` when unset. */
  @Prop() locale?: string;

  /** CSS class(es) on the count. */
  @Prop() countClass?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<label>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the input wrapper `<div>`. */
  @Prop() inputWrapperClass?: string;

  /** CSS class(es) on the prefix `<span>`. */
  @Prop() prefixClass?: string;

  /** CSS class(es) on the `<input>`. */
  @Prop() inputClass?: string;

  /** CSS class(es) on the suffix `<span>`. */
  @Prop() suffixClass?: string;

  /** CSS class(es) on the helper `<span>`. */
  @Prop() helperClass?: string;

  /** CSS class(es) on the error `<span>`. */
  @Prop() errorClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements: `'polite'` (default)
   * waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the error message when it appears: `'polite'`
   * (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() errorLive: LiveMode = 'polite';

  // --- Events ---

  /** Fires on every edit while typing, with the current text. */
  @Event() emptyTortillaTextFieldInput!: EventEmitter<string>;

  /** Fires when the input loses focus. */
  @Event() emptyTortillaTextFieldBlur!: EventEmitter<FocusEvent>;

  /** Fires when the input gains focus. */
  @Event() emptyTortillaTextFieldFocus!: EventEmitter<FocusEvent>;

  /**
   * Fires when the user commits the text (leaving the field, Enter), with the text.
   * Cancelable: `preventDefault()` restores the text committed before.
   */
  @Event({ cancelable: true }) emptyTortillaTextFieldChange!: EventEmitter<string>;

  /**
   * Fires on Enter in a single-line field, with the text. The form is then submitted, unless
   * this event is prevented.
   */
  @Event({ cancelable: true }) emptyTortillaTextFieldSubmit!: EventEmitter<string>;

  @State() private focused = false;
  /** The count as last announced (debounced from typing). */
  @State() private countAnnouncement = '';
  private countTimer?: ReturnType<typeof setTimeout>;
  /**
   * The count as the control's description carries it (see "Character count"): refreshed on
   * every render without focus, left alone with it. `null` when the count is not part of the
   * description (counting off, or under `threshold`).
   */
  private describedCount: string | null = null;

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old text back) still reaches the input.
    watchHostWrites(this.host, ['value'], () => this.syncControl());
  }

  componentWillLoad() {
    this._generatedId = this._generatedId ?? uniqueId('empty-tortilla-text-field');
    if (this.loadedValue === undefined) {
      if (this.value === undefined && this.defaultValue !== undefined) {
        this.value = this.defaultValue;
      }
      this.loadedValue = this.value ?? '';
      this.committed = this.loadedValue;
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

  disconnectedCallback() {
    // reconnect: a pending count announcement is dropped; the next edit schedules another.
    clearTimeout(this.countTimer);

    this.fc.disconnect();
  }

  /** The form reads the new text and validity at once, not after the next render. */
  @Watch('value')
  @Watch('invalid')
  @Watch('errorText')
  @Watch('requiredMessage')
  onValueChange() {
    this.fc.sync();
  }

  /** The text field's own failure, else the native input's (see the class doc). */
  private ownValidity(): ControlValidity | undefined {
    if (this.invalid) return { flags: { customError: true }, message: this.errorText };
    if (this.overBy() > 0) return { flags: { tooLong: true }, message: this.countText() };
    return nativeValidity(this.controlEl, { valueMissing: this.requiredMessage });
  }

  // --- Character count ---

  private get counting(): boolean {
    return this.showCount === true;
  }

  /** Words with `maxwords`, characters (UTF-16 units, as `maxlength`) otherwise. */
  private charCount(): number {
    const text = this.value ?? '';
    return this.maxwords ? countWords(text) : countUnits(text);
  }

  /** The soft limit the count runs against: `maxwords` first, then `maxlength`. */
  private get limit(): number | undefined {
    return this.maxwords || this.maxlength || undefined;
  }

  /** How far the text is over the soft limit; 0 when counting is off or under the limit. */
  private overBy(): number {
    if (!this.counting) return 0;
    return overBy(this.charCount(), this.limit);
  }

  /** Under `threshold`: the count stays hidden and silent. */
  private belowThreshold(): boolean {
    const limit = this.limit;
    if (this.threshold === undefined || this.threshold === null || !limit) return false;
    return this.charCount() < (limit * this.threshold) / 100;
  }

  private countText(): string {
    return countText({
      count: this.charCount(),
      limit: this.limit,
      countLabel: this.countLabel,
      overLimitLabel: this.overLimitLabel,
      locale: resolveLocale(this.host, this.locale),
    });
  }

  private scheduleCountAnnouncement() {
    if (!this.counting) return;
    if (this.belowThreshold()) {
      // Silent from here; `componentWillRender` empties the region.
      clearTimeout(this.countTimer);
      return;
    }
    clearTimeout(this.countTimer);
    this.countTimer = setTimeout(() => {
      this.countAnnouncement = this.countText();
    }, 500);
  }

  /**
   * The `value` binding no-ops when the vnode value matches the last render, though the user's
   * typing (or a rejected edit) changed the real control since — so the prop is pushed onto
   * the control's DOM property after every render and on every outside write, guarded so it
   * never fights the user's own typing (which already lives in `.value` before this runs).
   */
  private syncControl() {
    const control = this.controlEl;
    if (!control) return;
    const next = this.value ?? '';
    if (control.value !== next) control.value = next;
  }

  /**
   * The count's live region says nothing while the count is off or under `threshold`, and
   * keeps nothing either: its last phrase ("3 words too many") would stay in the page as a
   * line a reader meets while browsing, and would be what the region holds when the count
   * shows again. Whatever brought the text back under (typing, a write to `value`, a reset),
   * the phrase goes before the render.
   */
  componentWillRender() {
    if (this.countAnnouncement && (!this.counting || this.belowThreshold())) {
      clearTimeout(this.countTimer);
      this.countAnnouncement = '';
    }
  }

  componentDidRender() {
    this.syncControl();
    // The control (the validity anchor) exists only from the first render, and is replaced
    // when `multiline` flips.
    this.fc.sync();
  }

  /**
   * The native control this component renders — the `<input>`, or the `<textarea>` with
   * `multiline` — for a composing component that must read the caret or write a value
   * directly (`empty-tortilla-input-mask`, `empty-tortilla-textarea`'s reveal animation),
   * rather than reaching into this component's DOM by selector.
   */
  @Method()
  async getInputElement(): Promise<HTMLInputElement | HTMLTextAreaElement | null> {
    return this.host.querySelector<HTMLInputElement | HTMLTextAreaElement>('[data-part="input"]');
  }

  /**
   * Back to `defaultValue` (else the loaded text). A reset is not an edit, but a bound model
   * must hear it: Change fires when the text changed, and cannot be prevented.
   */
  formResetCallback() {
    const next = this.defaultValue ?? this.loadedValue ?? '';
    const changed = next !== (this.value ?? '');
    this.value = next;
    this.committed = next;
    this.syncControl();
    if (changed) this.emptyTortillaTextFieldChange.emit(next);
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
      // A hidden element named by aria-describedby is still read (accname): drop the id instead.
      extra: joinIds(
        this.describedCount === null ? undefined : `${this.resolvedId()}-count-description`,
        this.ariaDescribedby,
      ),
    });
  }

  private getState(): string {
    return controlState({
      disabled: this.isDisabled,
      readonly: this.readonly,
      invalid: this.invalid || this.overBy() > 0,
      focused: this.focused,
    });
  }

  private handleInput = (e: InputEvent) => {
    const target = e.target as HTMLInputElement | HTMLTextAreaElement;
    this.value = target.value;
    this.emptyTortillaTextFieldInput.emit(target.value);
    this.scheduleCountAnnouncement();
  };

  private handleFocus = (e: FocusEvent) => {
    this.focused = true;
    this.committed = this.value ?? '';
    this.emptyTortillaTextFieldFocus.emit(e);
  };

  private handleBlur = (e: FocusEvent) => {
    this.focused = false;
    this.emptyTortillaTextFieldBlur.emit(e);
  };

  private handleChange = (e: Event) => {
    const target = e.target as HTMLInputElement | HTMLTextAreaElement;
    const previous = this.committed;
    if (target.value === previous) return;
    commitChange(
      this.emptyTortillaTextFieldChange,
      target.value,
      previous,
      (v) => {
        this.value = v;
        this.syncControl();
      },
      () => this.fc.sync(),
    );
    this.committed = this.value ?? '';
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    this.fc.submitOnEnter(e, () => this.emptyTortillaTextFieldSubmit.emit(this.value ?? ''));
  };

  render() {
    const id = this.resolvedId();
    const state = this.getState();
    if (!this.focused) {
      this.describedCount = this.counting && !this.belowThreshold() ? this.countText() : null;
    }
    const describedby = this.buildDescribedby();
    const over = this.overBy() > 0;
    // With a visible count the limit is soft: the native control gets no maxlength — unless the
    // count runs on words, when a maxlength beside it is still the hard stop.
    const nativeMaxlength = this.counting && !this.maxwords ? undefined : this.maxlength;
    const invalid = this.invalid || over;
    // No label content: render no <label> at all. An empty `<label for>` still wins the name
    // computation, giving the input the name '' over its aria-label, placeholder or title.
    const hideLabel = !this.label && !hasSlotContent(this.host, 'label');
    // A `<label for>` pointing at the host names the input when it has no name of its own.
    const labelledby =
      this.ariaLabelledby ?? (hideLabel && !this.ariaLabel ? this.fc.labelIds() : undefined);

    return (
      <div
        data-empty-tortilla-component-name="text-field"
        data-state={state}
        class={this.outerClass}
      >
        <empty-tortilla-field
          errorLive={this.errorLive}
          for={id}
          label={this.label}
          hideLabel={hideLabel}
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

          <div data-part="input-wrapper" data-state={state} class={this.inputWrapperClass}>
            <span data-part="prefix" class={this.prefixClass}>
              <slot name="prefix" />
            </span>

            {this.multiline ? (
              <textarea
                ref={(el) => (this.controlEl = el)}
                data-part="input"
                data-state={state}
                class={this.inputClass}
                id={id}
                // No name and no form owner: the host submits, validates and resets.
                form={NO_FORM}
                value={this.value}
                rows={this.rows || 3}
                cols={this.cols}
                style={{ resize: this.resize || 'vertical' }}
                placeholder={this.placeholder}
                disabled={this.isDisabled}
                required={this.required}
                readOnly={this.readonly}
                autocomplete={this.autocomplete}
                maxlength={nativeMaxlength}
                minlength={this.minlength}
                aria-invalid={invalid ? 'true' : undefined}
                aria-required={this.required ? 'true' : undefined}
                aria-label={this.ariaLabel ?? undefined}
                aria-labelledby={labelledby}
                aria-describedby={describedby}
                onInput={this.handleInput}
                onFocus={this.handleFocus}
                onBlur={this.handleBlur}
                onChange={this.handleChange}
              ></textarea>
            ) : (
              <input
                ref={(el) => (this.controlEl = el)}
                data-part="input"
                data-state={state}
                class={this.inputClass}
                id={id}
                type={this.type}
                // No name and no form owner: the host submits, validates and resets.
                form={NO_FORM}
                value={this.value}
                placeholder={this.placeholder}
                disabled={this.isDisabled}
                required={this.required}
                readOnly={this.readonly}
                autocomplete={this.autocomplete}
                maxlength={nativeMaxlength}
                minlength={this.minlength}
                min={this.min}
                max={this.max}
                step={this.step}
                pattern={this.pattern}
                inputmode={this.fieldInputMode}
                aria-invalid={invalid ? 'true' : undefined}
                aria-required={this.required ? 'true' : undefined}
                aria-label={this.ariaLabel ?? undefined}
                aria-labelledby={labelledby}
                aria-describedby={describedby}
                onInput={this.handleInput}
                onFocus={this.handleFocus}
                onBlur={this.handleBlur}
                onChange={this.handleChange}
                onKeyDown={this.handleKeyDown}
              />
            )}

            <span data-part="suffix" class={this.suffixClass}>
              <slot name="suffix" />
            </span>
          </div>

          {this.counting && (
            <span
              key="count"
              data-part="count"
              data-state={over ? 'over' : 'default'}
              id={`${id}-count`}
              class={this.countClass}
              style={this.belowThreshold() ? NOT_DRAWN_STYLE : undefined}
            >
              {this.countText()}
            </span>
          )}
          {this.describedCount !== null && (
            // Read only through aria-describedby (an element that is not drawn still describes).
            <span key="count-description" id={`${id}-count-description`} style={NOT_DRAWN_STYLE}>
              {this.describedCount}
            </span>
          )}
          {this.counting && (
            <SrStatus live={this.live} part="count-status" text={this.countAnnouncement} />
          )}

          <slot name="helper" slot="helper" />

          <slot name="error" slot="error" />
        </empty-tortilla-field>
      </div>
    );
  }
}
