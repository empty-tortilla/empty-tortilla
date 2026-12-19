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
import { hasSlotContent } from '../../../utils/slots';
import { fillTemplate } from '../../../utils/format';
import { formatNumber } from '../../../utils/number-format';
import { toAsciiDigits } from '../../../utils/digits';
import { resolveLocale } from '../../../utils/locale';
import {
  NO_FORM,
  adoptHostAria,
  commitChange,
  controlState,
  describedBy,
  formControl,
  hasHelper,
  joinIds,
  requestFormSubmit,
  watchHostWrites,
} from '../../../utils/form-control';
import { uniqueId } from '../../../utils/id';
import { hasModifier, isComposing } from '../../../utils/keys';
import { type LiveMode } from '../../../utils/live';

/**
 * `empty-tortilla-input-otp` — headless one-time-code input: one single-character
 * box per position, with the keyboard behaviour a code entry needs.
 *
 * Typing a character fills the box and moves on; Backspace clears the box (or steps back into
 * the previous one when empty), Delete clears it in place; ArrowLeft/ArrowRight, Home and End
 * move between boxes; pasting a whole code distributes it from the focused box onward. The first box
 * carries `autocomplete="one-time-code"`, so a code arriving by SMS can be filled by the
 * platform. `emptyTortillaInputOtpComplete` fires once every box is filled.
 *
 * The boxes have no `maxlength`: a code that arrives in one input event — the platform's
 * one-time-code autofill, a keyboard suggestion, an IME commit — is distributed from that box
 * like a paste, and a character typed into a filled box replaces it, selected or not. In
 * numeric mode the decimal digits of other numbering systems (Arabic-Indic, Persian,
 * Devanagari…) are accepted and stored as `0`–`9`.
 *
 * The last box is the one exception: a character typed after the one it holds has no next box
 * to go to and is dropped, so a code typed one character too long stays the code that was
 * completed (`12345` in four boxes is `1234`: one Complete, one `autosubmit`). To change the
 * last character, type over it while it is selected (focusing or clicking a box selects its
 * character) or delete it first.
 *
 * A code reads left to right in every language, so the boxes are always laid out left to
 * right (`dir="ltr"` on the group), on a right-to-left page too, and ArrowLeft always moves to
 * the earlier box.
 *
 * ## Value and form
 * `value` is the characters typed so far, in order. Each edit (a character typed, deleted or
 * pasted) updates it and fires `emptyTortillaInputOtpChange`, which is cancelable:
 * `preventDefault()` puts the previous characters back. Writing `value` from script (to `''`
 * after a refused code, say), even the value it already holds, always puts the boxes in that
 * state and fires nothing. `defaultValue` is the start value and what a form reset returns to
 * (without one, the value the code loaded with).
 *
 * The host takes part in its form: it submits the joined characters under `name`, follows
 * `form="id"`, resets, is restored by the browser, and is disabled by a `<fieldset disabled>`.
 * A read-only code is submitted but never invalid. `required` asks for a complete code
 * (`valueMissing`, `requiredMessage`); `invalid` shows `errorText`. The validity is the host's
 * (`checkValidity()`, `reportValidity()`, `setCustomValidity()`, `validity`,
 * `validationMessage`), reported against the first box. A `<label for>` pointing at the host
 * names the group and focuses the first box.
 *
 * The label targets the first box, which also carries the helper/error description; every box
 * carries `aria-invalid` (a state the `group` role does not support).
 *
 * ## Submitting on completion
 * `autosubmit` submits the host's form (through its default button, as Enter would, so its
 * validation and `submit` listeners run) the moment the last box is filled by typing or pasting — never on a reset or a
 * controlled `value`. Call `preventDefault()` on `emptyTortillaInputOtpComplete` to hold one submission
 * back. Without a form it does nothing; listen for `emptyTortillaInputOtpComplete` instead.
 *
 * ## Masking
 * `mask` shows `maskChar` (•) in each filled box instead of the character — for a PIN typed
 * where others can see the screen. The boxes stay `type="text"` with the numeric keyboard
 * hint, so the platform's one-time-code autofill and the soft keyboard behave as before; the
 * real characters are what the events, the form value and `value` carry.
 *
 * ```html
 * <empty-tortilla-input-otp label="Verification code" length="6"></empty-tortilla-input-otp>
 * ```
 *
 * ## Slots
 * - `label` — label content; falls back to the `label` prop
 * - `helper` — helper text below the boxes; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; only rendered when `invalid`
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `labelClass`, `groupClass`, `inputClass`, `helperClass`, `errorClass`
 * - **CSS**: target `[data-part="group"]`, `[data-part="input"]` (`[data-index]` per box)
 * - **State CSS**: `[data-empty-tortilla-component-name="input-otp"][data-state="disabled|readonly|invalid|default"]`
 *
 * The outer element (outer `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="input-otp"]` or the `empty-tortilla-input-otp` tag.
 * @part group - The `<div role="group">` holding the boxes
 * @part input - Each single-character `<input>`
 * @part helper - Helper text `<span>`
 * @part error - Error message `<span>`
 */
@Component({
  tag: 'empty-tortilla-input-otp',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaInputOtp {
  @Element() host!: HTMLElement;

  /** The value the code loaded with: the reset target when there is no `defaultValue`. */
  private loadedValue?: string;

  private fc = formControl({
    name: () => this.name,
    value: () => (this.chars ?? []).join(''),
    anchor: () => this.host.querySelector<HTMLElement>('[data-part="input"]'),
    validity: () => {
      if (this.invalid) return { flags: { customError: true }, message: this.errorText };
      const filled = (this.chars ?? []).filter(Boolean).length;
      if (this.required && filled < this.resolvedLength) {
        return { flags: { valueMissing: true }, message: this.requiredMessage };
      }
      return undefined;
    },
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: ([text]) => this.applyValue(text ?? ''),
  });

  /** Number of character boxes. */
  @Prop() length: number = 4;

  /**
   * The characters typed so far, in order. A user edit updates it; writing it always puts the
   * boxes in that state, even with the value it already holds.
   */
  @Prop({ mutable: true }) value?: string;

  /** The start value when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string;

  /** Disables every box. */
  @Prop({ reflect: true }) disabled: boolean = false;

  /** Locks the value without disabling the boxes. */
  @Prop({ reflect: true }) readonly: boolean = false;

  /** Marks the code as invalid, showing the error slot/message. */
  @Prop({ reflect: true }) invalid: boolean = false;

  /** Asks for a complete code: the form is not submitted until every box is filled. */
  @Prop({ reflect: true }) required: boolean = false;

  /** The message for an incomplete required code; a generic one when unset. */
  @Prop() requiredMessage?: string;

  /** Placeholder shown in an empty box. */
  @Prop() placeholder: string = '○';

  /** Visible label (use the `label` slot for rich content). */
  @Prop() label?: string;

  /** Accessible name for the group when there is no visible label. Rendered on the group. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the group. Rendered on the group. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Accessible name of each digit input; `{index}` (1-based) and `{total}`. */
  @Prop() digitLabel: string = 'Digit {index} of {total}';

  /** Helper text shown below the boxes. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. */
  @Prop() errorText?: string;

  /** The name the joined characters are submitted under. Works as an attribute or a property. */
  @Prop() name?: string;

  /**
   * `'numeric'` (default) restricts every slot to digits 0-9 — typed and pasted
   * non-digit characters are rejected outright, not just hinted via the soft
   * keyboard/`pattern` attribute; another numbering system's digits are stored as 0-9.
   * `'text'` accepts any single character. Any other value behaves as `'numeric'`.
   */
  // Typed `string`, not a union: the type has to be identical to `HTMLElement.inputMode` in
  // lib.dom, or the element interface does not compile (TS2320). Only `'text'` is compared.
  @Prop() inputMode: string = 'numeric';
  /** Submit the owning form once every box is filled by the user. See the class doc. */
  @Prop() autosubmit: boolean = false;

  /** Show `maskChar` in filled boxes instead of the characters. See the class doc. */
  @Prop() mask: boolean = false;

  /** Character shown in a filled box while `mask` is on. */
  @Prop() maskChar: string = '•';

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** BCP 47 locale for the numbers in labels and announcements; the closest `lang` when unset. */
  @Prop() locale?: string;

  /** CSS class(es) on the `<label>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the `role="group"` box container. */
  @Prop() groupClass?: string;

  /** CSS class(es) on each box `<input>`. */
  @Prop() inputClass?: string;

  /** CSS class(es) on the helper `<span>`. */
  @Prop() helperClass?: string;

  /** CSS class(es) on the error `<span>`. */
  @Prop() errorClass?: string;

  /**
   * How urgently a screen reader hears the error message when it appears: `'polite'`
   * (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() errorLive: LiveMode = 'polite';

  /**
   * Fires on every edit by the user, with the characters typed so far. Cancelable:
   * `preventDefault()` puts the previous characters back.
   */
  @Event({ cancelable: true }) emptyTortillaInputOtpChange!: EventEmitter<string>;

  /** Fires once every box is filled, with the complete code. */
  @Event() emptyTortillaInputOtpComplete!: EventEmitter<string>;

  @State() private chars: string[] = [];

  private _id = uniqueId('empty-tortilla-input-otp');

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old code back) still resets the boxes.
    watchHostWrites(this.host, ['value'], () => {
      if (!this.internalWrite) this.applyValue(this.value ?? '');
    });
  }

  disconnectedCallback() {
    this.fc.disconnect();
  }

  componentWillLoad() {
    if (this.loadedValue === undefined) {
      if (this.value === undefined && this.defaultValue !== undefined) {
        this.value = this.defaultValue;
      }
      this.loadedValue = this.value ?? '';
      this.chars = this.split(this.loadedValue);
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
    // The boxes (the validity anchor) exist only from the first render.
    this.fc.sync();
  }

  /** Set while this component writes `value` itself, so the watcher skips its own echo. */
  private internalWrite = false;

  private split(v: string): string[] {
    return Array.from({ length: this.resolvedLength }, (_, i) => v[i] ?? '');
  }

  /** The boxes from `v`: a programmatic write, a reset, a restore. No event. */
  private applyValue(v: string) {
    this.chars = this.split(v);
    this.writeValue();
    // Written straight to the boxes: when the same value is set twice, or inside a handler of
    // the keystroke that has not rendered yet, the vdom sees no change and writes nothing.
    this.writeBoxes();
    this.fc.sync();
  }

  @Watch('value')
  onValueChange(v: string) {
    // Re-deriving the boxes from the joined string would shift characters across an empty box.
    if (this.internalWrite) return;
    this.applyValue(v ?? '');
  }

  /** Mirrors `chars` into `value` without re-entering the watcher. */
  private writeValue() {
    this.internalWrite = true;
    this.value = this.chars.join('');
    this.internalWrite = false;
  }

  private writeBoxes() {
    this.host.querySelectorAll<HTMLInputElement>('[data-part="input"]').forEach((box, i) => {
      const shown = this.display(this.chars[i] ?? '');
      if (box.value !== shown) box.value = shown;
    });
  }

  @Watch('invalid')
  @Watch('errorText')
  @Watch('required')
  @Watch('requiredMessage')
  onValidityChange() {
    this.fc.sync();
  }

  /**
   * Back to `defaultValue` (else the loaded value). A reset is not an edit, but a bound model
   * must hear it: Change fires when the value changed, and cannot be prevented.
   */
  formResetCallback() {
    const next = this.split(this.defaultValue ?? this.loadedValue ?? '').join('');
    const changed = next !== this.chars.join('');
    this.applyValue(next);
    if (changed) this.emptyTortillaInputOtpChange.emit(next);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  /** Moves focus to the first empty box (the last box when the code is complete). */
  @Method()
  async setFocus(): Promise<void> {
    const empty = this.chars.findIndex((c) => !c);
    this.focusAt(empty === -1 ? this.resolvedLength - 1 : empty);
  }

  private get resolvedLength(): number {
    return this.length || 4;
  }

  private focusAt(index: number) {
    const inputs = this.host.querySelectorAll<HTMLInputElement>('[data-part="input"]');
    inputs[index]?.focus();
  }

  /**
   * Only ever called for the user's own typing, deleting or pasting: `next` replaces the
   * boxes, and a prevented Change puts `previous` back. False when it was prevented.
   */
  private commit(next: string[], previous: string[]): boolean {
    const stood = commitChange(
      this.emptyTortillaInputOtpChange,
      next.join(''),
      previous.join(''),
      (v) => {
        this.chars = v === next.join('') ? next : previous;
        this.writeValue();
        this.writeBoxes();
        this.fc.sync();
      },
    );
    if (!stood) return false;
    const val = this.chars.join('');
    if (val.length === this.resolvedLength && !this.chars.includes('')) {
      const complete = this.emptyTortillaInputOtpComplete.emit(val);
      if (this.autosubmit && !complete.defaultPrevented) requestFormSubmit(this.fc.form());
    }
    return true;
  }

  /** What a box shows for a stored character. */
  private display(char: string): string {
    return char && this.mask ? (this.maskChar ?? '•') : char;
  }

  /** The characters of `text` a box accepts, in order: digits (as 0-9) or non-space. */
  private accepted(text: string): string[] {
    // `!== 'text'`: numeric is the default, also when a framework passes `undefined`.
    return this.inputMode !== 'text'
      ? Array.from(toAsciiDigits(text)).filter((c) => /^[0-9]$/.test(c))
      : Array.from(text).filter((c) => !/\s/.test(c));
  }

  /**
   * Writes `text` into the boxes from `start` onward — a paste, or a whole code arriving in one
   * input event (one-time-code autofill, a keyboard suggestion, an IME commit) — and focuses
   * the box after the last one written (or the last box).
   */
  private fillFrom(start: number, text: string) {
    const chars = this.accepted(text);
    if (chars.length === 0) {
      this.writeBoxes();
      return;
    }
    const previous = this.chars;
    const next = [...this.chars];
    chars.forEach((c, i) => {
      if (start + i < this.resolvedLength) next[start + i] = c;
    });
    // The box the text arrived in holds all of it until written back (the vdom may see no
    // change for it): `commit` writes every box.
    if (this.commit(next, previous)) {
      this.focusAt(Math.min(start + chars.length, this.resolvedLength - 1));
    }
  }

  private handleInput = (e: InputEvent, index: number) => {
    const input = e.target as HTMLInputElement;
    // A typed character is the event's data: in a filled box with the caret after its
    // character the box holds both, and the new one replaces the old. Anything else (autofill,
    // a suggestion, a drop) is read from the box.
    const inserted = e.inputType?.startsWith('insert') && e.data ? e.data : undefined;
    const text = inserted ?? input.value;
    if (Array.from(text).length > 1) {
      this.fillFrom(index, text);
      return;
    }
    // One character too many: typed beside the last box's own character (the box holds both,
    // so nothing was selected), it has no next box to go to. Dropped (see the class doc).
    if (
      inserted !== undefined &&
      index === this.resolvedLength - 1 &&
      this.chars[index] &&
      input.value !== inserted
    ) {
      input.value = this.display(this.chars[index]);
      return;
    }
    const [char = ''] = this.accepted(text);
    if (text && !char) {
      // Reject the keystroke — revert the DOM value directly rather than via a
      // re-render: `this.chars`/the `value` prop never changed, so Stencil's
      // vdom diff would otherwise skip writing `.value` back at all, leaving
      // the rejected character visible despite state saying it isn't there.
      input.value = this.display(this.chars[index] ?? '');
      return;
    }
    const previous = this.chars;
    const next = [...this.chars];
    next[index] = char;
    // The box may hold more than the character (the replaced one), or show the mask character
    // already, so the vdom would write nothing: `commit` writes it.
    if (this.commit(next, previous) && char && index < this.resolvedLength - 1) {
      this.focusAt(index + 1);
    }
  };

  private handleKeyDown = (e: KeyboardEvent, index: number) => {
    if (this.isDisabled || this.readonly) return;
    // Alt+ArrowLeft is Back, Ctrl+Backspace deletes a word (the input path then clears the
    // box): only the bare keys are the boxes'. A composing IME owns its keys too.
    if (isComposing(e) || hasModifier(e)) return;
    // The group is always left to right (see the class doc), so the arrows are not mirrored.
    switch (e.key) {
      case 'Backspace':
        e.preventDefault();
        if (this.chars[index]) {
          const next = [...this.chars];
          next[index] = '';
          this.commit(next, this.chars);
        } else if (index > 0) {
          const next = [...this.chars];
          next[index - 1] = '';
          if (this.commit(next, this.chars)) this.focusAt(index - 1);
        }
        break;
      case 'Delete':
        if (this.chars[index]) {
          e.preventDefault();
          const next = [...this.chars];
          next[index] = '';
          this.commit(next, this.chars);
        }
        break;
      case 'ArrowLeft':
        e.preventDefault();
        if (index > 0) this.focusAt(index - 1);
        break;
      case 'ArrowRight':
        e.preventDefault();
        if (index < this.resolvedLength - 1) this.focusAt(index + 1);
        break;
      case 'Home':
        e.preventDefault();
        this.focusAt(0);
        break;
      case 'End':
        e.preventDefault();
        this.focusAt(this.resolvedLength - 1);
        break;
    }
  };

  private handlePaste = (e: ClipboardEvent, startIndex: number) => {
    e.preventDefault();
    if (this.isDisabled || this.readonly) return;
    this.fillFrom(startIndex, e.clipboardData?.getData('text') ?? '');
  };

  /** Focus or a click selects the box's character, so the next one typed replaces it. */
  private handleFocus = (e: Event) => {
    (e.target as HTMLInputElement).select?.();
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
    const len = this.resolvedLength;
    const labelId = `${this._id}-label`;
    const state = controlState({
      disabled: this.isDisabled,
      readonly: this.readonly,
      invalid: this.invalid,
    });
    const hasLabel = !!this.label || hasSlotContent(this.host, 'label');
    // A `<label for>` pointing at the host names the group when it has no name of its own.
    const external = !hasLabel && !this.ariaLabel ? this.fc.labelIds() : undefined;
    const labelledby = joinIds(this.ariaLabelledby, hasLabel && labelId, external);
    const groupLabel = this.ariaLabel || this.label || 'One-time password';
    const locale = resolveLocale(this.host, this.locale);
    // The label targets the first box (a `<div role="group">` is not labelable, so a click on
    // the label focused nothing); the helper and error ids derive from it.
    const firstId = `${this._id}-0`;
    const described = describedBy(firstId, {
      helper: hasHelper(this.host, this.helperText),
      error: !!this.invalid,
    });

    return (
      <div
        data-empty-tortilla-component-name="input-otp"
        data-state={state}
        class={this.outerClass}
      >
        <empty-tortilla-field
          errorLive={this.errorLive}
          for={firstId}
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
            data-part="group"
            id={this._id}
            role="group"
            // A code reads left to right in every language (see the class doc).
            dir="ltr"
            aria-label={!labelledby ? groupLabel : undefined}
            aria-labelledby={labelledby}
            aria-describedby={described}
            aria-disabled={this.isDisabled ? 'true' : undefined}
            class={this.groupClass}
          >
            {Array.from({ length: len }, (_, i) => (
              <input
                key={i}
                id={`${this._id}-${i}`}
                data-part="input"
                data-index={i}
                data-state={state}
                type="text"
                // No form owner: the host submits, validates and resets.
                form={NO_FORM}
                inputMode={this.inputMode !== 'text' ? 'numeric' : 'text'}
                // A masked box shows the mask character, which `[0-9]*` would reject — and an
                // invalid box blocks the owning form's submission (`autosubmit` included).
                // The filtering on input is what keeps the characters numeric either way.
                pattern={this.inputMode !== 'text' && !this.mask ? '[0-9]*' : undefined}
                // No maxlength: a whole code arriving in one input event is distributed (see
                // the class doc), and a filled box takes a typed replacement without a selection.
                value={this.display(this.chars[i] ?? '')}
                placeholder={this.placeholder}
                disabled={this.isDisabled}
                readOnly={this.readonly}
                aria-label={fillTemplate(this.digitLabel ?? 'Digit {index} of {total}', {
                  index: formatNumber(i + 1, locale),
                  total: formatNumber(len, locale),
                })}
                autocomplete={i === 0 ? 'one-time-code' : 'off'}
                aria-invalid={this.invalid ? 'true' : undefined}
                aria-required={i === 0 && this.required ? 'true' : undefined}
                // On the first box only: every box would re-read it on each auto-advance.
                aria-describedby={i === 0 ? described : undefined}
                class={this.inputClass}
                onInput={(e: InputEvent) => this.handleInput(e, i)}
                onKeyDown={(e: KeyboardEvent) => this.handleKeyDown(e, i)}
                onPaste={(e: ClipboardEvent) => this.handlePaste(e, i)}
                onFocus={this.handleFocus}
                // A click on the box that already has focus leaves a caret: selected again.
                onClick={this.handleFocus}
              />
            ))}
          </div>
          <slot name="helper" slot="helper" />
          <slot name="error" slot="error" />
        </empty-tortilla-field>
      </div>
    );
  }
}
