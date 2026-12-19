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
  adoptHostAria,
  commitChange,
  controlState,
  formControl,
  watchHostWrites,
} from '../../../utils/form-control';
import { detachFromForm, relaySubmit, textValidity } from '../../../utils/composed-field';
import { hasSlotContent } from '../../../utils/slots';
import { uniqueId } from '../../../utils/id';
import { hasModifier, isComposing } from '../../../utils/keys';
import { toAsciiDigits } from '../../../utils/digits';
import { type LiveMode } from '../../../utils/live';

/** One resolved position in the mask: a fixed character, or a slot the user fills. */
type MaskSlot = { literal: string } | { token: RegExp };

/** A mask token and the characters it accepts. */
const TOKENS: Record<string, RegExp> = {
  '9': /[0-9]/,
  a: /[A-Za-z]/,
  '*': /[A-Za-z0-9]/,
};

type TextFieldEl = HTMLElement & {
  value?: string;
  getInputElement?: () => Promise<HTMLInputElement | HTMLTextAreaElement | null>;
};

/**
 * `empty-tortilla-input-mask` — headless pattern-constrained text input.
 *
 * Formats as you type against a mask, so a phone number, card number, date or postcode arrives
 * in one shape rather than fifteen.
 *
 * ```html
 * <empty-tortilla-input-mask label="Phone" mask="(999) 999-9999"></empty-tortilla-input-mask>
 * ```
 *
 * ## Mask syntax
 * - `9` — a digit (another numbering system's digits — Arabic-Indic, Persian… — are taken as 0–9)
 * - `a` — a letter
 * - `*` — a letter or digit
 * - `\` — escapes the next character, so `\9` is a literal "9"
 * - anything else — a literal, inserted automatically as the user reaches it
 *
 * ## Composition
 * The field itself — label, `<input>`, helper and error text, the `aria-describedby`/
 * `aria-invalid` wiring, `inputmode`, focus state — is `empty-tortilla-text-field`. This
 * component owns only the mask: it resolves the text-field's `<input>` once, through the
 * text-field's `getInputElement()`, and from then on reads the caret and writes the formatted
 * value straight onto it.
 *
 * ## What is actually hard here
 * Formatting a string is three lines. Two things around it are not, and they are what this
 * component is for:
 *
 * **The caret.** Rewriting the input's value moves the caret to the end. Type a digit in the
 * middle of a filled mask and it jumps away; every keystroke after that lands in the wrong
 * place. So the caret is re-derived after each edit from how many *significant* characters
 * precede it, not from a raw offset, and restored to the matching mask position.
 *
 * **Backspace over a literal.** With the caret just after the `)` in `(123) `, backspace
 * deletes the `)` — but the mask reinserts it immediately, so the value is unchanged and the
 * caret has moved. The key appears dead: press it ten times and nothing happens. Backspace is
 * therefore handled explicitly, deleting the nearest character the user actually typed and
 * skipping the literals in between. Forward Delete is the mirror image: it removes the next
 * typed character and leaves the caret where it was, so Home then Delete held down empties the
 * field. Both are handled on `keydown` and, for a soft keyboard that reports its keys as
 * `Unidentified`, on `beforeinput`. With Ctrl, Alt or Meta held (delete a word or a line) the
 * platform deletes and the result is re-masked.
 *
 * ## Value and form
 * `value` is the formatted text, as shown (`(555) 123-4567`); raw or formatted text may be
 * written, and is masked either way. Typing updates it and fires `emptyTortillaInputMaskInput`;
 * committing it (leaving the field, or Enter) fires `emptyTortillaInputMaskChange`, which is
 * cancelable: `preventDefault()` puts the previously committed text back. Both carry the
 * formatted text. The characters the user typed, without literals or placeholders
 * (`5551234567`), are `getRawValue()`, and the detail of `emptyTortillaInputMaskComplete`, which
 * fires when the last slot is filled. Writing `value` from script, even the text it already
 * holds, always updates the field and fires nothing. `defaultValue` is the start text and what a
 * form reset returns to (without one, the text the field loaded with).
 *
 * The host takes part in its form: it submits the formatted text under `name` — or the raw
 * characters with `unmask` — follows `form="id"`, resets, is restored by the browser, and is
 * disabled by a `<fieldset disabled>` (a disabled field submits nothing). A read-only field is
 * submitted but never invalid. Its validity — `required` (`requiredMessage`) and `invalid`
 * (`errorText`) — is the host's (`checkValidity()`, `reportValidity()`, `setCustomValidity()`,
 * `validity`, `validationMessage`), reported against the input. A `<label for>` pointing at the
 * host names the input and focuses it. Enter fires `emptyTortillaInputMaskSubmit`, then submits
 * the form unless that event was prevented.
 *
 * ## Accessibility
 * `inputmode` is derived from the mask, so a digits-only mask brings up a numeric keypad on
 * touch. The expected format is not self-evident from an empty field, so state it in
 * `helperText` — it is wired into `aria-describedby` and read with the field. `maskPlaceholder`
 * shows the shape in the field itself, at the cost of a screen reader reading the placeholder
 * characters aloud.
 *
 * ## Slots
 * - `label` — label text; falls back to the `label` prop
 * - `helper` — helper text below the input; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; only rendered when `invalid` is set
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="..."]` selectors — all rendered by the composed text-field
 * - **State CSS**: `[data-part="input"][data-state="invalid"]`, `[data-state="disabled"]`
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="input-mask"]` or the
 * `empty-tortilla-input-mask` tag.
 * @part input-wrapper - `<div>` wrapping the input (the composed text-field's)
 * @part input - The `<input>` element (the composed text-field's)
 * @part helper - Helper text `<span>` (the composed text-field's)
 * @part error - Error message `<span>` (the composed text-field's)
 */
@Component({
  tag: 'empty-tortilla-input-mask',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaInputMask {
  @Element() host!: HTMLElement;

  private inputEl?: HTMLInputElement;
  private fieldEl?: TextFieldEl;
  /** The text the field loaded with: the reset target when there is no `defaultValue`. */
  private loadedValue?: string;
  /** The text as last committed (or when focus arrived): what a prevented Change restores. */
  private committed = '';
  private readonly _generatedId = uniqueId('empty-tortilla-input-mask');

  private fc = formControl({
    name: () => this.name,
    // An empty field submits "", as a native one does; `unmask` submits the typed characters.
    value: () => (this.unmask ? this.rawValue() : (this.value ?? '')),
    anchor: () => this.inputEl,
    validity: () =>
      textValidity({
        control: this.inputEl,
        value: this.value,
        invalid: this.invalid,
        errorText: this.errorText,
        required: this.required,
        requiredMessage: this.requiredMessage,
      }),
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: ([text]) => {
      this.value = this.format(this.extract(text ?? ''));
      this.committed = this.value;
    },
  });

  // --- Content ---

  /** Label text fallback (use the `label` slot for rich content). */
  @Prop() label?: string;

  /** Helper text shown below the input — the natural place to state the expected format. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. */
  @Prop() errorText?: string;

  /** Placeholder text for the input. */
  @Prop() placeholder?: string;

  // --- Mask ---

  /** The mask pattern. See the class doc for the token syntax. */
  @Prop() mask: string = '';

  /**
   * Character shown in each unfilled slot, e.g. `_` to render `(___) ___-____`. When unset the
   * value simply stops at the first unfilled slot.
   *
   * It must be a character the mask does not accept — `_` against a digit or letter mask, for
   * instance. A placeholder the mask would take as input cannot be told apart from something
   * the user typed.
   */
  @Prop() maskPlaceholder?: string;

  /** Submit the raw typed characters instead of the formatted text. See the class doc. */
  @Prop() unmask: boolean = false;

  // --- Value ---

  /**
   * The formatted text. Raw or formatted text may be written, at load or later; it is masked
   * either way. A user edit updates it; writing it always updates the field, even with the
   * text it already holds.
   */
  @Prop({ mutable: true }) value?: string;

  /**
   * The start text when `value` is unset, and what a form reset returns to. Raw or formatted;
   * it is masked either way.
   */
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

  /** The name the value is submitted under. Works as an attribute or a property. */
  @Prop() name?: string;

  /**
   * Overrides the `inputmode` derived from the mask.
   *
   * Named `fieldInputMode` rather than `inputMode` because `inputMode` is a non-optional
   * `string` on every HTMLElement, so an optional prop of that name fails the generated React
   * wrapper's element-type constraint. Same collision class as `spoiler`'s `blurRadius`.
   */
  @Prop() fieldInputMode?: string;

  /** `autocomplete` attribute forwarded to the native input. */
  @Prop() autocomplete: string = 'off';

  // --- ARIA ---

  /** Overrides the auto-generated id used to link label and input. */
  @Prop() inputId?: string;

  /** Additional description element IDs (space-separated). */
  @Prop() ariaDescribedby?: string;

  /**
   * Accessible name for the input when there is no visible label. Rendered on the input, not
   * on the host.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the input. Rendered on the input. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<label>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the input wrapper `<div>`. */
  @Prop() inputWrapperClass?: string;

  /** CSS class(es) on the `<input>`. */
  @Prop() inputClass?: string;

  /** CSS class(es) on the helper `<span>`. */
  @Prop() helperClass?: string;

  /** CSS class(es) on the error `<span>`. */
  @Prop() errorClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements (the character count): `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the error message when it appears: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() errorLive: LiveMode = 'polite';

  // --- Events ---

  /** Fires on every edit while typing, with the formatted text. */
  @Event() emptyTortillaInputMaskInput!: EventEmitter<string>;

  /**
   * Fires when the user commits the text (leaving the field, Enter), with the formatted text.
   * Cancelable: `preventDefault()` restores the text committed before.
   */
  @Event({ cancelable: true }) emptyTortillaInputMaskChange!: EventEmitter<string>;

  /**
   * Fires on Enter, with the formatted text. The form is then submitted, unless this event is
   * prevented.
   */
  @Event({ cancelable: true }) emptyTortillaInputMaskSubmit!: EventEmitter<string>;

  /** Fires when the user fills the last slot of the mask, with the raw typed characters. */
  @Event() emptyTortillaInputMaskComplete!: EventEmitter<string>;

  /** Fires when the input gains focus. */
  @Event() emptyTortillaInputMaskFocus!: EventEmitter<FocusEvent>;

  /** Fires when the input loses focus. */
  @Event() emptyTortillaInputMaskBlur!: EventEmitter<FocusEvent>;

  @State() private focused = false;
  @State() private formDisabled = false;

  /** Tracks completeness so `emptyTortillaInputMaskComplete` fires on the transition, not every keystroke. */
  private wasComplete = false;

  // --- Mask parsing ---

  /**
   * The mask as a list of slots. Escapes are resolved here, once, rather than being re-checked
   * on every character of every pass.
   */
  private get slots(): MaskSlot[] {
    const mask = this.mask ?? '';
    const out: MaskSlot[] = [];
    for (let i = 0; i < mask.length; i++) {
      const ch = mask.charAt(i);
      if (ch === '\\') {
        const next = mask[i + 1];
        if (next !== undefined) {
          out.push({ literal: next });
          i++;
          continue;
        }
      }
      const token = TOKENS[ch];
      out.push(token ? { token } : { literal: ch });
    }
    return out;
  }

  /** Narrows a slot without a non-null assertion; an out-of-range index is not a literal. */
  private isLiteral(slot: MaskSlot | undefined): slot is { literal: string } {
    return !!slot && 'literal' in slot;
  }

  private get tokenCount(): number {
    return this.slots.filter((s) => 'token' in s).length;
  }

  /**
   * Strips a string down to the characters the mask would keep. Literals that happen to match a
   * token — a `9` inside `\9`, say — are handled by walking the slots rather than filtering by
   * character class alone.
   *
   * Placeholder characters are removed up front rather than walked past. A text input
   * *inserts*, it does not overwrite: typing into `(55_) ___-____` yields `(555_) ___-____`,
   * one character longer than the mask, and any attempt to keep the slot pointer aligned
   * through the leftover placeholders drifts and silently drops a digit a few keystrokes
   * later. Stripping them first makes the input indistinguishable from an unpadded one, which
   * is the case that already works. This is why `maskPlaceholder` must be a character the mask
   * does not accept.
   */
  private extract(input: string): string {
    const slots = this.slots;
    // No mask is no constraint. Without this the slot walk below breaks on its first
    // iteration and every character is discarded, so an unmasked field silently eats input.
    if (slots.length === 0) return input;
    const placeholder = this.maskPlaceholder;
    // Another numbering system's digits are digits too; one character for one, so a caret
    // count taken over a slice still lines up.
    const text = toAsciiDigits(placeholder ? input.split(placeholder).join('') : input);
    let raw = '';
    let si = 0;

    for (const ch of text) {
      // Skip past any literals the user typed or that were already inserted.
      while (si < slots.length && this.isLiteral(slots[si])) {
        if ((slots[si] as { literal: string }).literal === ch) break;
        si++;
      }
      const slot = slots[si];
      if (!slot) break;
      if ('literal' in slot) {
        if (slot.literal === ch) si++;
        continue;
      }
      if (slot.token.test(ch)) {
        raw += ch;
        si++;
      }
      // A character that does not match its slot is simply dropped.
    }
    return raw;
  }

  /** Formats raw characters into the mask. */
  private format(raw: string): string {
    const slots = this.slots;
    if (slots.length === 0) return raw;
    const placeholder = this.maskPlaceholder;
    let out = '';
    let ri = 0;

    for (const slot of slots) {
      if ('literal' in slot) {
        // Trailing literals are only emitted when something follows them, so an empty field
        // does not start life as "(" and a half-typed one does not trail a stray "-".
        if (ri >= raw.length && !placeholder) break;
        out += slot.literal;
        continue;
      }
      if (ri < raw.length) {
        out += raw[ri++];
      } else if (placeholder) {
        out += placeholder;
      } else {
        break;
      }
    }
    return out;
  }

  /** The display index just after the `count`-th significant character. */
  private caretForCount(count: number): number {
    if (count <= 0) return 0;
    const slots = this.slots;
    let seen = 0;
    for (let i = 0; i < slots.length; i++) {
      if (!this.isLiteral(slots[i])) {
        seen++;
        if (seen === count) return i + 1;
      }
    }
    return this.format(this.rawValue()).length;
  }

  private rawValue(): string {
    return this.extract(this.value ?? '');
  }

  /** The characters the user typed, without the mask's literals and placeholders. */
  @Method()
  async getRawValue(): Promise<string> {
    return this.rawValue();
  }

  /** Moves focus to the input. */
  @Method()
  async setFocus(): Promise<void> {
    this.inputEl?.focus();
  }

  private isComplete(raw: string): boolean {
    const total = this.tokenCount;
    return total > 0 && raw.length >= total;
  }

  // --- Lifecycle ---

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old text back) still reaches the input.
    watchHostWrites(this.host, ['value'], () => {
      if (!this.applying) this.pushToInput();
    });
  }

  disconnectedCallback() {
    this.fc.disconnect();
  }

  componentWillLoad() {
    if (this.loadedValue === undefined) {
      // `?? ''` rather than a branch on undefined: `format('')` is what renders the empty
      // placeholder shape — "(___) ___-____" — for a field that asked for one.
      const seed = this.value ?? this.defaultValue ?? '';
      this.value = this.format(this.extract(seed));
      this.loadedValue = this.value;
      this.committed = this.value;
      this.wasComplete = this.isComplete(this.rawValue());
    }
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  /** The value onto the composed field and its input, whatever they show now. */
  private pushToInput() {
    const v = this.value ?? '';
    if (this.fieldEl) this.fieldEl.value = v;
    if (this.inputEl && this.inputEl.value !== v) this.inputEl.value = v;
  }

  /**
   * The text-field's `<input>` is resolved once, through the method it exposes for exactly
   * this, rather than by reaching into its DOM by selector on every keystroke. The method is
   * asynchronous (a lazy-loaded text-field answers once it is ready), so a direct lookup
   * covers the first keystrokes until it does.
   */
  componentDidLoad() {
    const field = this.fieldEl;
    this.inputEl = field?.querySelector<HTMLInputElement>('input[data-part="input"]') ?? undefined;
    field?.getInputElement?.().then((input) => {
      if (input) this.inputEl = input as HTMLInputElement;
      this.fc.sync();
    });
    this.fc.sync();
  }

  componentDidRender() {
    this.fc.sync();
  }

  /** Set while `apply` writes `value`, whose completion it tracks itself. */
  private applying = false;

  /**
   * A value set from outside after load — an edit form prefilled asynchronously, a framework
   * re-binding — is masked like one present at load. `format(extract(x))` is idempotent, so a
   * formatted value passes straight through. Not a user edit, so no `emptyTortillaInputMaskComplete`.
   */
  @Watch('value')
  onValueChange(v?: string) {
    if (this.applying) return;
    const masked = this.format(this.extract(v ?? ''));
    if (masked !== (v ?? '')) {
      this.value = masked;
      return;
    }
    this.wasComplete = this.isComplete(this.rawValue());
    this.fc.sync();
  }

  @Watch('mask')
  onMaskChange() {
    // Re-mask what is already there rather than clearing it: a mask swapped at runtime (a
    // country change on a phone field, typically) should keep the digits the user has typed.
    this.value = this.format(this.extract(this.value ?? ''));
  }

  @Watch('invalid')
  @Watch('errorText')
  @Watch('required')
  @Watch('requiredMessage')
  @Watch('unmask')
  onValidityChange() {
    this.fc.sync();
  }

  /**
   * Back to `defaultValue` (else the loaded text). A reset is not an edit, but a bound model
   * must hear it: Change fires when the text changed, and cannot be prevented.
   */
  formResetCallback() {
    const next =
      this.defaultValue !== undefined
        ? this.format(this.extract(this.defaultValue))
        : (this.loadedValue ?? '');
    const changed = next !== (this.value ?? '');
    this.value = next;
    this.committed = next;
    this.wasComplete = this.isComplete(this.rawValue());
    this.pushToInput();
    this.fc.sync();
    if (changed) this.emptyTortillaInputMaskChange.emit(next);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  /** A user commit: Change with the text when it differs from the last commit. */
  private commit() {
    const next = this.value ?? '';
    const previous = this.committed;
    if (next === previous) return;
    commitChange(
      this.emptyTortillaInputMaskChange,
      next,
      previous,
      (v) => {
        this.applying = true;
        this.value = v;
        this.applying = false;
        this.wasComplete = this.isComplete(this.rawValue());
        this.pushToInput();
      },
      () => this.fc.sync(),
    );
    this.committed = this.value ?? '';
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  private resolvedId(): string {
    return this.inputId ?? this._generatedId;
  }

  private getState(): string {
    return controlState({
      disabled: this.isDisabled,
      readonly: this.readonly,
      invalid: this.invalid,
      focused: this.focused,
    });
  }

  /** `numeric` when every token in the mask is a digit slot; otherwise left to the browser. */
  private resolvedInputMode(): string | undefined {
    if (this.fieldInputMode) return this.fieldInputMode;
    const tokens = this.slots.filter((s) => 'token' in s) as Array<{ token: RegExp }>;
    if (tokens.length === 0) return undefined;
    return tokens.every((t) => t.token === TOKENS['9']) ? 'numeric' : undefined;
  }

  /**
   * Applies `raw` to the field and puts the caret after the `caretCount`-th significant
   * character. Setting `.value` directly is what moves the caret, so the two always travel
   * together.
   */
  private apply(raw: string, caretCount: number, emit: boolean) {
    const formatted = this.format(raw);
    this.applying = true;
    this.value = formatted;
    this.applying = false;
    // The text-field has already stored the raw keystroke as its own value and queued a
    // render. Handing it the formatted string now — before that render runs — means it finds
    // the input already holding what it would write, and a value that is not rewritten keeps
    // its caret. Left alone, it would write the raw value first and the caret would land at
    // the end.
    if (this.fieldEl) this.fieldEl.value = formatted;
    if (this.inputEl) {
      this.inputEl.value = formatted;
      const pos = Math.min(this.caretForCount(caretCount), formatted.length);
      // Guarded: setSelectionRange throws on input types that do not support selection, and
      // mock-doc does not implement it at all.
      try {
        this.inputEl.setSelectionRange?.(pos, pos);
      } catch {
        /* not selectable; the value is still correct */
      }
    }
    if (!emit) return;
    const rawNow = this.rawValue();
    const complete = this.isComplete(rawNow);
    this.emptyTortillaInputMaskInput.emit(formatted);
    if (complete && !this.wasComplete) this.emptyTortillaInputMaskComplete.emit(rawNow);
    this.wasComplete = complete;
  }

  // --- Handlers ---

  /** Formats what is in the input and restores the caret. Driven by the composed text-field's input event. */
  private handleInput = (e: InputEvent) => {
    const target = e.target as HTMLInputElement;
    const caret = target.selectionStart ?? target.value.length;
    // Count significant characters *before the caret*, not the caret offset itself: the offset
    // shifts by however many literals the reformat inserts, which is exactly what makes the
    // naive implementation jump to the end.
    const before = this.extract(target.value.slice(0, caret)).length;
    this.apply(this.extract(target.value), before, true);
  };

  /** The text-field's own `emptyTortillaTextFieldInput` carries only the string; the mask needs the input for its caret. */
  private handleInnerInput = (e: CustomEvent<string>) => {
    e.stopPropagation();
    if (!this.inputEl) return;
    this.handleInput({ target: this.inputEl } as unknown as InputEvent);
  };

  /** The text-field reports the native change; this component's own change is the commit below. */
  private handleInnerChange = (e: CustomEvent<string>) => {
    e.stopPropagation();
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.isDisabled || this.readonly) return;
    // A composing IME owns Enter (accept a candidate) and Backspace (edit the composition).
    if (isComposing(e)) return;

    // Enter commits; the composed field then reports Enter as its Submit (relayed below).
    if (e.key === 'Enter') {
      this.commit();
      return;
    }

    // Ctrl/Alt/Meta + Backspace/Delete delete a word or a line: the platform's, re-masked by
    // the input path afterwards.
    if (hasModifier(e)) return;
    if (e.key !== 'Backspace' && e.key !== 'Delete') return;
    if (this.deleteOne(e.target as HTMLInputElement, e.key === 'Delete')) e.preventDefault();
  };

  /**
   * The same deletion for a soft keyboard, whose keydown is `Unidentified` (keyCode 229) and so
   * never reaches the branch above: the `beforeinput` that follows names the edit instead. A
   * keydown that was handled cancelled the edit, so this does not run twice.
   */
  private handleBeforeInput = (e: InputEvent) => {
    if (this.isDisabled || this.readonly || isComposing(e)) return;
    const forward = e.inputType === 'deleteContentForward';
    if (!forward && e.inputType !== 'deleteContentBackward') return;
    if (this.deleteOne(e.target as HTMLInputElement, forward)) e.preventDefault();
  };

  /**
   * Deletes one typed character beside a collapsed caret — before it (`forward` false) or
   * after it — skipping the literals in between. True when it handled the key (the caller
   * cancels the native edit); a range selection and an edge with nothing to delete are left
   * to the browser.
   */
  private deleteOne(target: HTMLInputElement | null, forward: boolean): boolean {
    if (!target || typeof target.value !== 'string') return false;
    const start = target.selectionStart ?? 0;
    const end = target.selectionEnd ?? start;
    // Only the collapsed case needs help; a range selection deletes visible characters, which
    // is unambiguous, and the normal input path handles it.
    if (start !== end) return false;

    const before = this.extract(target.value.slice(0, start)).length;
    const raw = this.extract(target.value);
    if (forward) {
      // Nothing typed after the caret: nothing to delete.
      if (before >= raw.length) return false;
      // The caret keeps its count, so the next Delete takes the next character.
      this.apply(raw.slice(0, before) + raw.slice(before + 1), before, true);
      return true;
    }
    if (start === 0) return false;
    if (before === 0) {
      // Nothing but literals to the left. Left as-is, the key would silently do nothing;
      // instead the caret is moved back past them so the next press deletes something.
      try {
        this.inputEl?.setSelectionRange?.(0, 0);
      } catch {
        /* not selectable */
      }
      return true;
    }
    this.apply(raw.slice(0, before - 1) + raw.slice(before), before - 1, true);
    return true;
  }

  private handleFocus = (e: FocusEvent) => {
    this.focused = true;
    this.committed = this.value ?? '';
    this.emptyTortillaInputMaskFocus.emit(e);
  };

  private handleBlur = (e: FocusEvent) => {
    this.focused = false;
    this.commit();
    this.emptyTortillaInputMaskBlur.emit(e);
  };

  private handleInnerSubmit = (e: CustomEvent<string>) => {
    relaySubmit(
      e,
      () => this.emptyTortillaInputMaskSubmit.emit(this.value ?? ''),
      () => this.fc.form(),
    );
  };

  // The composed text-field's focus/blur, stopped there and re-emitted as this component's own.
  private handleInnerFocus = (e: CustomEvent<FocusEvent>) => {
    e.stopPropagation();
    this.handleFocus(e.detail);
  };

  private handleInnerBlur = (e: CustomEvent<FocusEvent>) => {
    e.stopPropagation();
    this.handleBlur(e.detail);
  };

  render() {
    const id = this.resolvedId();
    const state = this.getState();
    const noOwnName = !this.label && !hasSlotContent(this.host, 'label') && !this.ariaLabel;

    return (
      <div
        data-empty-tortilla-component-name="input-mask"
        data-state={state}
        class={this.outerClass}
        // Keydown is handled here, above the composed field: Backspace over a literal and
        // Enter-to-commit are mask concerns, and the text-field never sees them as its own.
        onKeyDown={this.handleKeyDown}
        // Stencil's JSX types have no `onBeforeinput`; the listener is wired all the same.
        {...({ onBeforeinput: this.handleBeforeInput } as Record<string, unknown>)}
      >
        <empty-tortilla-text-field
          ref={(el) => {
            this.fieldEl = el as unknown as TextFieldEl | undefined;
            // The host is the form control; the composed field is in no form.
            detachFromForm(this.fieldEl);
          }}
          live={this.live}
          errorLive={this.errorLive}
          type="text"
          inputId={id}
          label={this.label}
          helperText={this.helperText}
          errorText={this.errorText}
          placeholder={this.placeholder}
          value={this.value}
          invalid={this.invalid}
          disabled={this.isDisabled}
          required={this.required}
          readonly={this.readonly}
          autocomplete={this.autocomplete ?? 'off'}
          fieldInputMode={this.resolvedInputMode()}
          ariaDescribedby={this.ariaDescribedby}
          ariaLabel={this.ariaLabel ?? undefined}
          ariaLabelledby={this.ariaLabelledby ?? (noOwnName ? this.fc.labelIds() : undefined)}
          labelClass={this.labelClass}
          inputWrapperClass={this.inputWrapperClass}
          inputClass={this.inputClass}
          helperClass={this.helperClass}
          errorClass={this.errorClass}
          onEmptyTortillaTextFieldInput={this.handleInnerInput}
          onEmptyTortillaTextFieldChange={this.handleInnerChange}
          onEmptyTortillaTextFieldSubmit={this.handleInnerSubmit}
          onEmptyTortillaTextFieldFocus={this.handleInnerFocus}
          onEmptyTortillaTextFieldBlur={this.handleInnerBlur}
        >
          <slot name="label" slot="label" />
          <slot name="helper" slot="helper" />
          <slot name="error" slot="error" />
        </empty-tortilla-text-field>
      </div>
    );
  }
}
