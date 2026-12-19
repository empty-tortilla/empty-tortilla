import {
  AttrDeserialize,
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
  adoptHostAria,
  booleanAttribute,
  commitChange,
  formControl,
  watchHostWrites,
} from '../../../utils/form-control';
import { detachFromForm, relaySubmit, textValidity } from '../../../utils/composed-field';
import { hasSlotContent } from '../../../utils/slots';
import { SrStatus } from '../../../utils/sr-status';
import { type LiveMode } from '../../../utils/live';

type TextFieldEl = HTMLElement & {
  value?: string;
  getInputElement?: () => Promise<HTMLInputElement | HTMLTextAreaElement | null>;
};

/**
 * `empty-tortilla-password-input` — password field with a show/hide toggle.
 *
 * A preset over `empty-tortilla-text-field`: renders an inner text-field whose `type`
 * switches between `"password"` and `"text"`, with a toggle `<button>` composed into its
 * `suffix` slot. The label, helper, error and input are the text-field's; this component is
 * the form control, owns the show/hide toggle, and adds an optional strength-meter slot
 * (cf. Radix's Password Toggle Field).
 *
 * ```html
 * <empty-tortilla-password-input label="Password" name="password"></empty-tortilla-password-input>
 * ```
 *
 * ## Value and form
 * `value` is the current text. Typing updates it and fires `emptyTortillaPasswordInputInput`;
 * committing it (leaving the field, or Enter) fires `emptyTortillaPasswordInputChange`, which
 * is cancelable: `preventDefault()` puts the previously committed text back. Writing `value`
 * from script, even to the text it already holds, always updates the field and fires nothing.
 * `defaultValue` is the start text and what a form reset returns to (without one, the text the
 * field loaded with).
 *
 * The host takes part in its form: it submits `value` under `name` (an empty field sends
 * `""`), follows `form="id"`, resets, is restored by the browser, and is disabled by a
 * `<fieldset disabled>`. A read-only field is submitted but never invalid. Its validity —
 * `required`, `minlength` and `invalid` — is the host's (`checkValidity()`,
 * `reportValidity()`, `setCustomValidity()`, `validity`, `validationMessage`), reported against
 * the input. `requiredMessage` replaces the browser's message for an empty required field. A
 * `<label for>` pointing at the host names the input and focuses it. Enter fires
 * `emptyTortillaPasswordInputSubmit`, then submits the form unless that event was prevented.
 *
 * ## Slots
 * - `label` — forwarded to the inner text-field's own `label` slot
 * - `prefix` — forwarded to the inner text-field's own `prefix` slot (e.g. a lock icon)
 * - `helper` — forwarded to the inner text-field's own `helper` slot
 * - `error` — forwarded to the inner text-field's own `error` slot
 * - `show-icon` / `hide-icon` — override the toggle button's *content* for each state
 *   (an icon instead of text, say) while this component still owns the actual
 *   `<button>` — falls back to the `showLabel`/`hideLabel` prop text. Content here
 *   must not itself be interactive/focusable (nesting a focusable element inside a
 *   `<button>` is invalid HTML) — for that, use `toggle` instead.
 * - `toggle` — replace the toggle *control* entirely, when `show-icon`/`hide-icon`
 *   aren't enough — e.g. a `<empty-tortilla-tooltip>` wrapping its own real
 *   `<button>` trigger, which needs to be the actual focusable element itself, not
 *   content nested inside one. When this slot has content, this component renders a
 *   plain, non-interactive `display:contents` wrapper instead of its own `<button>`
 *   (same technique `empty-tortilla-command-palette` uses for its own consumer-owned
 *   `trigger` slot) and only listens for the click bubbling up from whatever's
 *   inside — the slotted content is entirely responsible for its own focusability,
 *   keyboard activation, and accessible name/description (this component's own
 *   `showLabel`/`hideLabel` no longer apply, since there's no single
 *   element left to put them on). The wrapper still carries
 *   `data-state="revealed"|"hidden"` so slotted content can style/swap itself via CSS
 *   without this component needing to know its shape.
 * - `strength` — optional strength-meter content, rendered below the field (e.g. an
 *   `empty-tortilla-progress` bar); this component computes nothing itself, it only
 *   provides the slot — the consumer supplies whatever strength logic/UI they want
 *
 * ## Privacy
 * A shown password is hidden again when its form submits or resets (`hideOnSubmit`), so it is
 * not left on screen on the next page or after an error round-trip. The input never gets
 * `spellcheck` or auto-capitalisation (a spell checker can send the value to a server), and
 * every change of visibility is announced (`revealedAnnouncement` / `hiddenAnnouncement`) —
 * the toggle's changing name alone is easy to miss.
 *
 * ## The built-in toggle
 * A plain button (composed `empty-tortilla-button`) whose accessible name is the next action —
 * `showLabel` while masked, `hideLabel` while shown — with no `aria-pressed` (the APG Button
 * pattern: a label that changes with the state replaces the pressed state). With `disabled` or
 * `readonly` it is disabled: read-only refuses the reveal, and says so.
 *
 * ## Styling
 * `outerClass` styles this component's own outer wrapper; every other `*Class` prop
 * (`labelClass`/`inputWrapperClass`/`prefixClass`/`inputClass`/`helperClass`/`errorClass`)
 * forwards straight to the inner `empty-tortilla-text-field`'s identically-named prop,
 * plus this component's own `toggleButtonClass`/`strengthClass`; CSS via `[data-part="..."]`
 * — the inner text-field's own parts live one level deeper, inside
 * `empty-tortilla-password-input empty-tortilla-text-field`.
 *
 * The outer element (outer wrapper `<div>` (holds the field + the optional `strength` block below it)) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="password-input"]` or the `empty-tortilla-password-input` tag.
 * @part input-wrapper - `<div>` wrapping prefix, input, toggle button (rendered by the inner text-field)
 * @part prefix - `<span>` wrapping the prefix slot
 * @part input - The `<input>` element, `type="password"` or `type="text"` depending on `revealed`
 * @part toggle-button - Show/hide toggle — the composed `empty-tortilla-button` by default (its
 *   `<button>` one level inside), or a plain
 *   `display:contents` wrapper `<div>` when the `toggle` slot is used
 * @part helper - Helper text `<span>`
 * @part error - Error message `<span>`
 * @part strength - `<div>` wrapping the `strength` slot; only rendered when that slot has content
 * @part announcer - Visually hidden live region announcing the visibility changes
 */
@Component({
  tag: 'empty-tortilla-password-input',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaPasswordInput {
  @Element() host!: HTMLElement;

  /** The text the field loaded with: the reset target when there is no `defaultValue`. */
  private loadedValue?: string;
  /** The text as last committed (or when focus arrived): what a prevented Change restores. */
  private committed = '';

  private fc = formControl({
    name: () => this.name,
    // An empty field submits "", as a native one does.
    value: () => this.value ?? '',
    anchor: () => this.controlEl(),
    validity: () =>
      textValidity({
        control: this.controlEl(),
        value: this.value,
        invalid: this.invalid,
        errorText: this.errorText,
        required: this.required,
        requiredMessage: this.requiredMessage,
      }),
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: ([text]) => {
      this.value = text ?? '';
    },
  });

  // --- Content (forwarded to the inner text-field) ---

  /** Label text fallback (use `label` slot for rich content). */
  @Prop() label?: string;

  /** Helper text shown below the field. */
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

  // --- State (forwarded) ---

  /** Marks the field as invalid, showing the error slot/message. */
  @Prop({ reflect: true }) invalid?: boolean;

  /** Disables the field. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Marks the field as required. */
  @Prop({ reflect: true }) required?: boolean;

  /** The message for an empty required field; the browser's own when unset. */
  @Prop() requiredMessage?: string;

  /** Makes the field read-only. */
  @Prop({ reflect: true }) readonly?: boolean;

  // --- Input attributes (forwarded) ---

  /** The name the value is submitted under. Works as an attribute or a property. */
  @Prop() name?: string;

  /**
   * `autocomplete` attribute. No default — set `"current-password"` for a login
   * form or `"new-password"` for a signup/reset form, per the HTML spec's own
   * distinction (unlike `empty-tortilla-text-field`, a bare `"password"` isn't a
   * meaningful value here, so this is left for the consumer to choose deliberately).
   */
  @Prop() autocomplete?: string;

  /** Maximum character length. */
  @Prop() maxlength?: number;

  /** Minimum character length. */
  @Prop() minlength?: number;

  // --- ARIA (forwarded) ---

  /** Overrides the auto-generated id used to link label and input. */
  @Prop() inputId?: string;

  /** Additional description element IDs (space-separated). */
  @Prop() ariaDescribedby?: string;

  /**
   * Accessible name for the input when there is no visible label. Rendered on the input, not
   * on the host (a host `aria-label` moves there).
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the input. Rendered on the input. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  // --- Visibility toggle ---

  /** Whether the value is currently shown as plain text (`true`) or masked (`false`). */
  @Prop({ mutable: true, reflect: true }) revealed: boolean = false;

  /** Fallback text/accessible name for the toggle when the value is currently hidden. */
  @Prop() showLabel: string = 'Show password';

  /** Fallback text/accessible name for the toggle when the value is currently visible. */
  @Prop() hideLabel: string = 'Hide password';

  /** Hide a shown password again when the owning form submits or resets. */
  @Prop() hideOnSubmit: boolean = true;

  /** `hide-on-submit="false"` turns it off, as on any other component (`booleanAttribute`). */
  @AttrDeserialize('hideOnSubmit')
  readBooleanAttribute(value: string | null): boolean {
    return booleanAttribute(value);
  }

  /** Announced when the password becomes visible. */
  @Prop() revealedAnnouncement: string = 'Your password is visible';

  /** Announced when the password is hidden again. */
  @Prop() hiddenAnnouncement: string = 'Your password is hidden';

  @State() private announcement = '';

  // --- Class props ---

  /** CSS class(es) on this component's own outer wrapper `<div>` — not forwarded to
   *  the inner text-field, which has no visible box of its own here. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<label>` (forwarded). */
  @Prop() labelClass?: string;

  /** CSS class(es) on the input wrapper `<div>` (forwarded). */
  @Prop() inputWrapperClass?: string;

  /** CSS class(es) on the prefix `<span>` (forwarded). */
  @Prop() prefixClass?: string;

  /** CSS class(es) on the `<input>` (forwarded). */
  @Prop() inputClass?: string;

  /** CSS class(es) on the helper `<span>` (forwarded). */
  @Prop() helperClass?: string;

  /** CSS class(es) on the error `<span>` (forwarded). */
  @Prop() errorClass?: string;

  /** CSS class(es) on the show/hide toggle's `<button>` (the composed button's root). */
  @Prop() toggleButtonClass?: string;

  /** CSS class(es) on the `strength` slot wrapper `<div>`. */
  @Prop() strengthClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements: `'polite'` (default)
   * waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the error message when it appears: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() errorLive: LiveMode = 'polite';

  // --- Events ---
  // Forwarded from the inner text-field (stopped there, re-emitted here) rather than
  // left to bubble raw — same encapsulation convention as every other composed
  // component in this library (e.g. date-time-picker's own inner time-picker).

  /** Fires on every edit while typing, with the current text. */
  @Event() emptyTortillaPasswordInputInput!: EventEmitter<string>;

  /**
   * Fires when the user commits the text (leaving the field, Enter), with the text.
   * Cancelable: `preventDefault()` restores the text committed before.
   */
  @Event({ cancelable: true }) emptyTortillaPasswordInputChange!: EventEmitter<string>;

  /**
   * Fires on Enter, with the text. The form is then submitted, unless this event is
   * prevented.
   */
  @Event({ cancelable: true }) emptyTortillaPasswordInputSubmit!: EventEmitter<string>;

  /** Fires when the input gains focus. */
  @Event() emptyTortillaPasswordInputFocus!: EventEmitter<FocusEvent>;

  /** Fires when the input loses focus. */
  @Event() emptyTortillaPasswordInputBlur!: EventEmitter<FocusEvent>;

  /** Fires when the toggle is clicked, with the new `revealed` value. */
  @Event() emptyTortillaPasswordInputRevealedChange!: EventEmitter<boolean>;

  // `value` follows the inner field, so `el.value` reads what was typed.
  private handleInput = (e: CustomEvent<string>) => {
    e.stopPropagation();
    this.value = e.detail;
    this.emptyTortillaPasswordInputInput.emit(e.detail);
  };

  private handleChange = (e: CustomEvent<string>) => {
    e.stopPropagation();
    const previous = this.committed;
    const stood = commitChange(
      this.emptyTortillaPasswordInputChange,
      e.detail,
      previous,
      (v) => {
        this.value = v;
      },
      () => this.fc.sync(),
    );
    // The composed field puts its own previous text back when its Change is prevented.
    if (!stood) e.preventDefault();
    this.committed = this.value ?? '';
  };

  private handleSubmit = (e: CustomEvent<string>) => {
    relaySubmit(
      e,
      () => this.emptyTortillaPasswordInputSubmit.emit(this.value ?? ''),
      () => this.fc.form(),
    );
  };

  private handleFocus = (e: CustomEvent<FocusEvent>) => {
    e.stopPropagation();
    this.committed = this.value ?? '';
    this.emptyTortillaPasswordInputFocus.emit(e.detail);
  };

  private handleBlur = (e: CustomEvent<FocusEvent>) => {
    e.stopPropagation();
    this.emptyTortillaPasswordInputBlur.emit(e.detail);
  };

  private toggleRevealed = () => {
    if (this.isDisabled || this.readonly) return;
    this.setRevealed(!this.revealed);
  };

  private setRevealed(revealed: boolean) {
    this.revealed = revealed;
    this.announcement = revealed
      ? (this.revealedAnnouncement ?? 'Your password is visible')
      : (this.hiddenAnnouncement ?? 'Your password is hidden');
    this.emptyTortillaPasswordInputRevealedChange.emit(revealed);
  }

  /**
   * Submit or reset of the form this field sits in. Listened for on the document (capture), not
   * on `closest('form')`: the form may not exist yet when this connects, or be rendered by a
   * composing component around the field.
   */
  private handleFormEvent = (e: Event) => {
    if (!this.revealed || !(this.hideOnSubmit ?? true)) return;
    // The host's own form: the `form="id"` one, else the ancestor.
    const form = this.fc.form() ?? this.host.closest('form');
    if (form && e.target === form) this.setRevealed(false);
  };

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old text back) still reaches the input.
    watchHostWrites(this.host, ['value'], () => this.pushValue());
    document.addEventListener('submit', this.handleFormEvent, true);
    document.addEventListener('reset', this.handleFormEvent, true);
  }

  componentWillLoad() {
    if (this.loadedValue === undefined) {
      if (this.value === undefined && this.defaultValue !== undefined) {
        this.value = this.defaultValue;
      }
      this.loadedValue = this.value ?? '';
      this.committed = this.loadedValue;
    }
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  disconnectedCallback() {
    this.fc.disconnect();
    document.removeEventListener('submit', this.handleFormEvent, true);
    document.removeEventListener('reset', this.handleFormEvent, true);
  }

  @Watch('value')
  @Watch('invalid')
  @Watch('errorText')
  @Watch('required')
  @Watch('requiredMessage')
  onValueChange() {
    this.fc.sync();
  }

  /** The composed `<input>` (the validity anchor), once rendered. */
  private controlEl(): HTMLInputElement | null {
    return this.host.querySelector<HTMLInputElement>('input[data-part="input"]');
  }

  /**
   * The value onto the composed field, even when it is unchanged (Stencil skips an unchanged
   * prop, and the user's typing changed the input since): the field re-syncs its control.
   */
  private pushValue() {
    if (this.fieldEl) this.fieldEl.value = this.value ?? '';
  }

  /** Moves focus into the input. */
  @Method()
  async setFocus(): Promise<void> {
    this.controlEl()?.focus();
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
    this.pushValue();
    if (changed) this.emptyTortillaPasswordInputChange.emit(next);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  /**
   * Disabled by an ancestor `<fieldset disabled>` (or the form), rather than by the
   * `disabled` prop — kept out of that reflected prop, so re-enabling the group releases the
   * control again. Same pattern as empty-tortilla-text-field.
   */
  @State() private formDisabled = false;

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  /**
   * `spellcheck`/`autocapitalize`/`autocorrect` off on the inner text-field's `<input>`, which
   * has no props for them. The input is resolved through the text-field's public
   * `getInputElement()` (as input-mask does), not by reaching into its DOM by selector, and
   * re-resolved only if a re-render replaced it.
   */
  private fieldEl?: TextFieldEl;
  private inputEl?: HTMLInputElement | HTMLTextAreaElement | null;

  componentDidLoad() {
    this.resolveInput();
  }

  componentDidRender() {
    if (this.inputEl && !this.inputEl.isConnected) this.resolveInput();
    else this.applyPrivacyAttributes();
    this.fc.sync();
  }

  private resolveInput() {
    void this.fieldEl?.getInputElement?.().then((input) => {
      this.inputEl = input;
      this.applyPrivacyAttributes();
    });
  }

  private applyPrivacyAttributes() {
    const input = this.inputEl;
    if (!input) return;
    if (input.getAttribute('spellcheck') !== 'false') input.setAttribute('spellcheck', 'false');
    // Firefox stores `off` as its synonym `none`: either is already done.
    if (!/^(off|none)$/.test(input.getAttribute('autocapitalize') ?? '')) {
      input.setAttribute('autocapitalize', 'off');
    }
    if (input.getAttribute('autocorrect') !== 'off') input.setAttribute('autocorrect', 'off');
  }

  /** The composed button's click, stopped so it never reaches the consumer as this field's. */
  private handleToggleClick = (e: CustomEvent<MouseEvent>) => {
    e.stopPropagation();
    this.toggleRevealed();
  };

  render() {
    const hasStrengthSlot = hasSlotContent(this.host, 'strength');
    const hasCustomToggle = hasSlotContent(this.host, 'toggle');
    // Inline fallbacks, not component defaults: newSpecPage()'s first pass doesn't
    // apply a non-mutable @Prop's declared initializer.
    const showLabel = this.showLabel || 'Show password';
    const hideLabel = this.hideLabel || 'Hide password';
    // A `<label for>` pointing at this host names the input when it has no name of its own.
    const unnamed = !this.label && !hasSlotContent(this.host, 'label') && !this.ariaLabel;
    const labelledby = this.ariaLabelledby ?? (unnamed ? this.fc.labelIds() : undefined);

    return (
      <div data-empty-tortilla-component-name="password-input" class={this.outerClass}>
        <empty-tortilla-text-field
          live={this.live}
          errorLive={this.errorLive}
          ref={(el) => {
            this.fieldEl = el as TextFieldEl | undefined;
            // This host submits, validates and resets; the composed field is in no form.
            detachFromForm(el);
          }}
          type={this.revealed ? 'text' : 'password'}
          label={this.label}
          helperText={this.helperText}
          errorText={this.errorText}
          placeholder={this.placeholder}
          value={this.value}
          invalid={this.invalid}
          disabled={this.isDisabled}
          required={this.required}
          readonly={this.readonly}
          autocomplete={this.autocomplete}
          maxlength={this.maxlength}
          minlength={this.minlength}
          inputId={this.inputId}
          ariaDescribedby={this.ariaDescribedby}
          ariaLabel={this.ariaLabel ?? undefined}
          ariaLabelledby={labelledby}
          labelClass={this.labelClass}
          inputWrapperClass={this.inputWrapperClass}
          prefixClass={this.prefixClass}
          inputClass={this.inputClass}
          helperClass={this.helperClass}
          errorClass={this.errorClass}
          onEmptyTortillaTextFieldInput={this.handleInput}
          onEmptyTortillaTextFieldChange={this.handleChange}
          onEmptyTortillaTextFieldSubmit={this.handleSubmit}
          onEmptyTortillaTextFieldFocus={this.handleFocus}
          onEmptyTortillaTextFieldBlur={this.handleBlur}
        >
          <slot name="label" slot="label" />
          <slot name="prefix" slot="prefix" />
          <slot name="helper" slot="helper" />
          <slot name="error" slot="error" />
          {hasCustomToggle ? (
            // Consumer-owned toggle (e.g. a tooltip wrapping its own real <button>
            // trigger): a plain, non-interactive wrapper that only relays the click
            // bubbling up, rather than a <button> of its own — nesting a focusable
            // element inside a <button> is invalid HTML, so this component must not
            // force one here. Same technique as command-palette's own `trigger` slot.
            <div
              slot="suffix"
              data-part="toggle-button"
              class={this.toggleButtonClass}
              data-state={this.revealed ? 'revealed' : 'hidden'}
              style={{ display: 'contents' }}
              onClick={this.toggleRevealed}
            >
              <slot name="toggle" />
            </div>
          ) : (
            // The built-in control is a plain `empty-tortilla-button` whose name says the
            // next action ("Show password" / "Hide password"). No `aria-pressed`: per the APG
            // Button pattern a toggle whose label changes must not also expose a pressed state,
            // or it reads "Hide password, pressed" while the password is shown; the announcer
            // reports the state. Read-only refuses the flip, so the button is disabled there
            // too rather than operable-looking and inert. Its `<button>` sits one level inside
            // this part. Both icon slots stay mounted and are toggled with `hidden` — a slot
            // that unmounts loses its projected content.
            <empty-tortilla-button
              slot="suffix"
              data-part="toggle-button"
              data-state={this.revealed ? 'revealed' : 'hidden'}
              disabled={this.isDisabled || !!this.readonly}
              ariaLabel={this.revealed ? hideLabel : showLabel}
              outerClass={this.toggleButtonClass}
              onEmptyTortillaButtonClick={this.handleToggleClick}
            >
              <span hidden={!this.revealed}>
                <slot name="hide-icon">{hideLabel}</slot>
              </span>
              <span hidden={this.revealed}>
                <slot name="show-icon">{showLabel}</slot>
              </span>
            </empty-tortilla-button>
          )}
        </empty-tortilla-text-field>
        <SrStatus live={this.live} part="announcer" text={this.announcement} />
        {hasStrengthSlot && (
          <div data-part="strength" class={this.strengthClass}>
            <slot name="strength" />
          </div>
        )}
      </div>
    );
  }
}
