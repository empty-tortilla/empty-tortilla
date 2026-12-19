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
import { detachFromForm, textValidity } from '../../../utils/composed-field';
import { countText, countUnits, countWords, overBy } from '../../../utils/char-count';
import { type CountTemplate } from '../../../utils/format';
import { resolveLocale } from '../../../utils/locale';
import { prefersReducedMotion } from '../../../utils/reduced-motion';
import { hasSlotContent } from '../../../utils/slots';
import { type LiveMode } from '../../../utils/live';

type TextFieldEl = HTMLElement & {
  value?: string;
  getInputElement?: () => Promise<HTMLInputElement | HTMLTextAreaElement | null>;
};

/** How long a finished reveal holds `data-state="animating"` before it settles (ms). */
const REVEAL_SETTLE_MS = 400;

/** A count template as the composed text-field takes it: a string (plural forms as JSON). */
const asTemplateString = (t: CountTemplate | undefined, fallback: string): string =>
  t === undefined || t === null ? fallback : typeof t === 'string' ? t : JSON.stringify(t);

/**
 * `empty-tortilla-textarea` — headless multi-line text field with
 * label, helper, and error support.
 *
 * ## Composition
 * A preset over `empty-tortilla-text-field` in its `multiline` mode: the `<textarea>`, its
 * `rows`/`cols`/`resize`, the label/helper/error chrome and the character count are the
 * text-field's, one level deeper. This tag is the form control, and adds the one thing a
 * textarea has that a single-line field does not: the initial-value reveal animation.
 *
 * ## Value and form
 * `value` is the current text. Typing updates it and fires `emptyTortillaTextareaInput`;
 * leaving the field after a change fires `emptyTortillaTextareaChange`, which is cancelable:
 * `preventDefault()` puts the previously committed text back. Writing `value` from script,
 * even to the text it already holds, always updates the textarea and fires nothing.
 * `defaultValue` is the start text and what a form reset returns to (without one, the text the
 * textarea loaded with).
 *
 * The host takes part in its form: it submits `value` under `name` (an empty textarea sends
 * `""`), follows `form="id"`, resets, is restored by the browser, and is disabled by a
 * `<fieldset disabled>`. A read-only textarea is submitted but never invalid. Its validity —
 * `required`, `minlength`, `invalid` and the soft limit of a shown count — is the host's
 * (`checkValidity()`, `reportValidity()`, `setCustomValidity()`, `validity`,
 * `validationMessage`), reported against the textarea. `requiredMessage` replaces the
 * browser's message for an empty required field. A `<label for>` pointing at the host names
 * the textarea and focuses it.
 *
 * ## Slots
 * - `label` — label text; falls back to the `label` prop
 * - `helper` — helper text below the textarea; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; only rendered when `invalid` is set
 *
 * ## Initial-value typing animation
 * Set `animateInitialValue` to reveal a non-empty `value` present at mount as
 * a typewriter-style reveal instead of showing it instantly — useful for
 * demos/onboarding. Only the value already on the component when it first
 * renders is animated; typing by the user, or `value` changing afterwards, is
 * never animated — and either one during the reveal ends it at once, the full value in
 * place, so the control never shows text other than `value` while the user edits it. Moving
 * or removing the element during the reveal ends it too, with the full value in place.
 * Tune the reveal speed with `initialValueAnimationDuration`
 * (ms, total time to reveal the whole string). Once the whole text is in, the field stays
 * `data-state="animating"` for a beat (400 ms) before it settles, so a style keyed to that
 * state ends after the last character has landed, not with it. Skipped automatically (the
 * text simply appears) when the user has `prefers-reduced-motion: reduce` set, or when
 * `disabled`.
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="..."]` selectors — the parts are the composed text-field's
 * - **State CSS**: `[data-empty-tortilla-component-name="textarea"][data-state="invalid"]`,
 *   `[data-state="disabled"]`, `[data-state="readonly"]`, `[data-state="focused"]`, and
 *   `data-state="animating"` on the outer element while the initial-value reveal is in progress
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="textarea"]` or the `empty-tortilla-textarea` tag.
 * @part input - The `<textarea>` element (rendered by the composed text-field)
 * @part input-wrapper - `<div>` around the textarea (rendered by the composed text-field)
 * @part count - Character or word count `<span>` (`showCount`, `maxwords`, `threshold`; rendered by the composed text-field)
 * @part helper - Helper text `<span>` (rendered by the composed field)
 * @part error - Error message `<span>` (rendered by the composed field)
 *
 * The label, helper and error chrome is `empty-tortilla-field`, two levels deeper — inside
 * `empty-tortilla-textarea empty-tortilla-text-field empty-tortilla-field`.
 */
@Component({
  tag: 'empty-tortilla-textarea',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaTextarea {
  @Element() host!: HTMLElement;

  /** The text the textarea loaded with: the reset target when there is no `defaultValue`. */
  private loadedValue?: string;
  /** The text as last committed (or when focus arrived): what a prevented Change restores. */
  private committed = '';
  /** The value present at first render: the only one the reveal animates. */
  private initialValue?: string;
  private fieldEl?: TextFieldEl;
  /** The reveal ran (or was skipped) once: a moved element never replays it. */
  private revealed = false;

  private fc = formControl({
    name: () => this.name,
    // An empty textarea submits "", as a native one does.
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
        tooLong: this.overBy() > 0 ? this.countText() : undefined,
      }),
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: ([text]) => {
      this.value = text ?? '';
    },
  });

  // --- Content ---

  /** Label text fallback (use `label` slot for rich content). */
  @Prop() label?: string;

  /** Helper text shown below the textarea. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. */
  @Prop() errorText?: string;

  /** Placeholder text for the textarea. */
  @Prop() placeholder?: string;

  /**
   * The current text. A user edit updates it; writing it always updates the textarea, even
   * with the text it already holds.
   */
  @Prop({ mutable: true }) value?: string;

  /** The start text when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string;

  // --- Initial-value animation ---

  /**
   * When `true` and the component mounts with a non-empty `value`, reveals
   * it as a typewriter-style animation instead of showing it instantly.
   * Off by default. Never affects later value changes (typing or prop
   * updates) — only the value present at first render.
   */
  @Prop() animateInitialValue?: boolean;

  /** Total duration (ms) of the initial-value typing reveal, before its settling beat. */
  @Prop() initialValueAnimationDuration: number = 800;

  // --- State ---

  /** Marks the field as invalid, showing the error slot/message. */
  @Prop({ reflect: true }) invalid?: boolean;

  /** Disables the textarea. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Marks the field as required. */
  @Prop({ reflect: true }) required?: boolean;

  /** The message for an empty required field; the browser's own when unset. */
  @Prop() requiredMessage?: string;

  /** Makes the textarea read-only. */
  @Prop({ reflect: true }) readonly?: boolean;

  // --- Textarea attributes ---

  /** Visible number of text lines. Defaults to `3`. */
  @Prop({ mutable: true }) rows: number = 3;

  /** Visible width in average character widths. Browser default applies when unset. */
  @Prop() cols?: number;

  /** CSS `resize` behaviour for the textarea. Defaults to `"vertical"`. */
  @Prop({ mutable: true }) resize: 'none' | 'vertical' | 'horizontal' | 'both' = 'vertical';

  /** The name the value is submitted under. Works as an attribute or a property. */
  @Prop() name?: string;

  /** `autocomplete` attribute. */
  @Prop() autocomplete?: string;

  /** Maximum character length. */
  @Prop() maxlength?: number;

  /** Show a character count after the textarea; turns `maxlength` into a soft limit (see `text-field`). */
  @Prop() showCount: boolean = false;

  /** Count words instead of characters, against this soft limit (`showCount`; see `text-field`). */
  @Prop() maxwords?: number;

  /** Percentage (0–100) of the limit the text must reach before the count shows (`showCount`). */
  @Prop() threshold?: number;

  /**
   * Count text with a `maxlength`; `{count}` and `{max}`. A string, or one text per plural
   * form of the count (`{ "one": "…", "other": "…" }`, JSON in HTML).
   */
  @Prop() countLabel: CountTemplate = '{count} / {max}';

  /**
   * Count text while over the limit; `{over}` is the excess. A string, or one text per plural
   * form of the excess (JSON in HTML).
   */
  @Prop() overLimitLabel: CountTemplate = '{over} over the limit';

  /** BCP 47 locale for the count's numbers and plural forms; the closest `lang` when unset. */
  @Prop() locale?: string;

  /** CSS class(es) on the count. */
  @Prop() countClass?: string;

  /** Minimum character length. */
  @Prop() minlength?: number;

  // --- ARIA ---

  /** Overrides the auto-generated id used to link label and textarea. */
  @Prop() inputId?: string;

  /** Additional description element IDs (space-separated). */
  @Prop() ariaDescribedby?: string;

  /**
   * Accessible name for the textarea when there is no visible label. Rendered on the
   * textarea, not on the host (a host `aria-label` moves there).
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the textarea. Rendered on the textarea. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<label>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the `<textarea>`. */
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

  /** Fires on every edit while typing, with the current text. */
  @Event() emptyTortillaTextareaInput!: EventEmitter<string>;

  /** Fires when the textarea loses focus. */
  @Event() emptyTortillaTextareaBlur!: EventEmitter<FocusEvent>;

  /** Fires when the textarea gains focus. */
  @Event() emptyTortillaTextareaFocus!: EventEmitter<FocusEvent>;

  /**
   * Fires when the user commits the text (leaving the textarea after a change), with the
   * text. Cancelable: `preventDefault()` restores the text committed before.
   */
  @Event({ cancelable: true }) emptyTortillaTextareaChange!: EventEmitter<string>;

  @State() private focused = false;
  @State() private animatingInitialValue = false;

  private initialValueAnimationTimer?: ReturnType<typeof setInterval>;

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old text back) still reaches the textarea.
    watchHostWrites(this.host, ['value'], () => this.pushValue());
  }

  componentWillLoad() {
    if (this.rows === undefined) this.rows = 3;
    if (this.resize === undefined) this.resize = 'vertical';
    if (this.loadedValue === undefined) {
      if (this.value === undefined && this.defaultValue !== undefined) {
        this.value = this.defaultValue;
      }
      this.loadedValue = this.value ?? '';
      this.committed = this.loadedValue;
      this.initialValue = this.value;
    }
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  componentDidLoad() {
    if (this.revealed) return;
    this.revealed = true;
    if (this.shouldAnimateInitialValue()) void this.playInitialValueAnimation();
  }

  componentDidRender() {
    this.fc.sync();
  }

  disconnectedCallback() {
    // A reveal cut short by a move or removal leaves the full value in place, not "Hel".
    this.finishInitialValueAnimation();
    this.fc.disconnect();
  }

  @Watch('invalid')
  @Watch('errorText')
  @Watch('required')
  @Watch('requiredMessage')
  onValidityInput() {
    this.fc.sync();
  }

  /** The composed `<textarea>` (the validity anchor), once rendered. */
  private controlEl(): HTMLTextAreaElement | null {
    return this.host.querySelector<HTMLTextAreaElement>('textarea[data-part="input"]');
  }

  /**
   * The value onto the composed field, even when it is unchanged (Stencil skips an unchanged
   * prop, and the user's typing changed the textarea since): the field re-syncs its control.
   */
  private pushValue() {
    const field = this.fieldEl;
    if (field && !this.animatingInitialValue) field.value = this.value ?? '';
  }

  // --- Character count (the soft limit is part of this host's validity) ---

  private overBy(): number {
    if (!this.showCount) return 0;
    const text = this.value ?? '';
    const count = this.maxwords ? countWords(text) : countUnits(text);
    return overBy(count, this.maxwords || this.maxlength || undefined);
  }

  private countText(): string {
    const text = this.value ?? '';
    return countText({
      count: this.maxwords ? countWords(text) : countUnits(text),
      limit: this.maxwords || this.maxlength || undefined,
      countLabel: this.countLabel,
      overLimitLabel: this.overLimitLabel,
      locale: resolveLocale(this.host, this.locale),
    });
  }

  /**
   * The native `<textarea>` this component renders, through the composed text-field's own
   * method — for a composing component (`empty-tortilla-chat-composer` fits its rows to the
   * text) that must read or write the control directly rather than by selector.
   */
  @Method()
  async getInputElement(): Promise<HTMLInputElement | HTMLTextAreaElement | null> {
    return (await this.fieldEl?.getInputElement?.()) ?? null;
  }

  /** Moves focus into the textarea. */
  @Method()
  async setFocus(): Promise<void> {
    (await this.getInputElement())?.focus();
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
    if (changed) this.emptyTortillaTextareaChange.emit(next);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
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

  // --- Initial-value animation ---

  private shouldAnimateInitialValue(): boolean {
    return Boolean(
      this.animateInitialValue && this.value && !this.isDisabled && !prefersReducedMotion(),
    );
  }

  /** The control the reveal writes to, for `finishInitialValueAnimation` to put the value back. */
  private revealControl?: Promise<HTMLInputElement | HTMLTextAreaElement | null | undefined>;

  private async playInitialValueAnimation() {
    this.revealControl = this.fieldEl?.getInputElement?.();
    const control = await this.revealControl;
    const target = this.value ?? '';
    // Focused, changed or moved while the control was being resolved: nothing to reveal.
    if (!control || !target || target !== this.initialValue || this.focused) return;
    if (!this.host.isConnected) return;

    this.animatingInitialValue = true;
    control.value = '';

    const duration =
      this.initialValueAnimationDuration > 0 ? this.initialValueAnimationDuration : 800;
    const stepMs = Math.max(8, duration / target.length);
    let revealed = 0;

    this.initialValueAnimationTimer = setInterval(() => {
      revealed++;
      if (!control.isConnected) {
        this.finishInitialValueAnimation();
        return;
      }
      control.value = target.slice(0, revealed);
      if (revealed < target.length) return;
      // The whole text is in. It stays `animating` for a beat before it settles, so the last
      // characters are seen landing, and a style keyed to the state (a tint, a "Drafting…"
      // line) ends after the text is complete, not on the same frame as its last character.
      clearInterval(this.initialValueAnimationTimer);
      this.initialValueAnimationTimer = setTimeout(
        () => this.clearInitialValueAnimation(),
        Math.max(stepMs, REVEAL_SETTLE_MS),
      );
    }, stepMs);
  }

  /**
   * Ends a running reveal with the full current value in the control: on focus (before any
   * typing can land on a truncated value), on a `value` change (typed or set), which is
   * always instant, and on a disconnect.
   */
  @Watch('value')
  finishInitialValueAnimation() {
    this.fc.sync();
    if (!this.initialValueAnimationTimer && !this.animatingInitialValue) return;
    this.clearInitialValueAnimation();
    this.revealControl?.then((control) => {
      if (control && control.value !== (this.value ?? '')) control.value = this.value ?? '';
    });
  }

  private clearInitialValueAnimation() {
    if (this.initialValueAnimationTimer) {
      // The typing interval, or the settle timeout after it: one pool of ids in browsers.
      clearInterval(this.initialValueAnimationTimer);
      clearTimeout(this.initialValueAnimationTimer);
      this.initialValueAnimationTimer = undefined;
    }
    this.animatingInitialValue = false;
  }

  // --- Relays: the composed text-field's events are stopped and re-emitted as this tag's ---

  private handleInput = (e: CustomEvent<string>) => {
    e.stopPropagation();
    this.value = e.detail;
    this.emptyTortillaTextareaInput.emit(e.detail);
  };

  private handleChange = (e: CustomEvent<string>) => {
    e.stopPropagation();
    const previous = this.committed;
    const stood = commitChange(
      this.emptyTortillaTextareaChange,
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

  private handleFocus = (e: CustomEvent<FocusEvent>) => {
    e.stopPropagation();
    this.finishInitialValueAnimation();
    this.focused = true;
    this.committed = this.value ?? '';
    this.emptyTortillaTextareaFocus.emit(e.detail);
  };

  private handleBlur = (e: CustomEvent<FocusEvent>) => {
    e.stopPropagation();
    this.focused = false;
    this.emptyTortillaTextareaBlur.emit(e.detail);
  };

  render() {
    const state = controlState(
      {
        disabled: this.isDisabled,
        readonly: this.readonly,
        invalid: this.invalid,
        focused: this.focused && !this.animatingInitialValue,
      },
      this.animatingInitialValue ? 'animating' : 'default',
    );
    // A `<label for>` pointing at this host names the textarea when it has no name of its own.
    const unnamed = !this.label && !hasSlotContent(this.host, 'label') && !this.ariaLabel;
    const labelledby = this.ariaLabelledby ?? (unnamed ? this.fc.labelIds() : undefined);

    return (
      <div data-empty-tortilla-component-name="textarea" data-state={state} class={this.outerClass}>
        <empty-tortilla-text-field
          live={this.live}
          errorLive={this.errorLive}
          ref={(el) => {
            this.fieldEl = el as TextFieldEl | undefined;
            // This host submits, validates and resets; the composed field is in no form.
            detachFromForm(el);
          }}
          multiline
          rows={this.rows || 3}
          cols={this.cols}
          resize={this.resize || 'vertical'}
          label={this.label}
          helperText={this.helperText}
          errorText={this.errorText}
          placeholder={this.placeholder}
          value={this.value}
          invalid={this.invalid}
          // A form-level disable delivered to this tag reaches the control through the prop.
          disabled={this.isDisabled}
          required={this.required}
          readonly={this.readonly}
          autocomplete={this.autocomplete}
          maxlength={this.maxlength}
          minlength={this.minlength}
          showCount={this.showCount ?? false}
          maxwords={this.maxwords}
          threshold={this.threshold}
          countLabel={asTemplateString(this.countLabel, '{count} / {max}')}
          overLimitLabel={asTemplateString(this.overLimitLabel, '{over} over the limit')}
          locale={this.locale}
          countClass={this.countClass}
          inputId={this.inputId}
          ariaDescribedby={this.ariaDescribedby}
          ariaLabel={this.ariaLabel ?? undefined}
          ariaLabelledby={labelledby}
          labelClass={this.labelClass}
          inputClass={this.inputClass}
          helperClass={this.helperClass}
          errorClass={this.errorClass}
          onEmptyTortillaTextFieldInput={this.handleInput}
          onEmptyTortillaTextFieldChange={this.handleChange}
          onEmptyTortillaTextFieldFocus={this.handleFocus}
          onEmptyTortillaTextFieldBlur={this.handleBlur}
        >
          <slot name="label" slot="label" />
          <slot name="helper" slot="helper" />
          <slot name="error" slot="error" />
        </empty-tortilla-text-field>
      </div>
    );
  }
}
