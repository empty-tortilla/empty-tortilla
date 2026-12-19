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
import { hasDefaultSlotContent, hasSlotContent } from '../../../utils/slots';
import { isComposing } from '../../../utils/keys';
import {
  NO_FORM,
  adoptHostAria,
  commitChange,
  controlState,
  describedBy,
  formControl,
  hasHelper,
  joinIds,
  type ControlValidity,
} from '../../../utils/form-control';
import { uniqueId } from '../../../utils/id';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import { type LiveMode } from '../../../utils/live';

/**
 * `empty-tortilla-editable` — click-to-edit inline text.
 *
 * Displays as a plain `<button>` showing the current value; clicking it (or
 * pressing Enter/Space, since it's a real button) swaps to a text `<input>` for
 * editing. Enter or blurring away commits the typed value; Escape reverts to the
 * value the field had when editing started and returns focus to the display
 * button. Absorbs the PrimeReact "Inplace" pattern.
 *
 * ## Confirm/cancel buttons, keeping the editor open, multiline
 * `showActions` renders a confirm and a cancel button after the input (`confirmLabel`,
 * `cancelLabel`); moving focus between the input and them never commits. `keepOpenOnBlur`
 * leaves the editor open when focus leaves it, so only Enter, the confirm button or Escape end
 * the edit — the Atlassian inline-edit pattern for edits that need a deliberate confirm.
 * `multiline` edits in a `<textarea>` (`rows`): Enter adds a line, Ctrl/⌘+Enter commits.
 *
 * ## Value and form
 * `value` is the committed text. Typing edits a draft; committing it (Enter, leaving the
 * editor, the confirm button) writes `value` and fires `emptyTortillaEditableChange`, which is
 * cancelable: `preventDefault()` puts the text from before the edit back. Escape discards the
 * draft. Writing `value` from script fires nothing. `defaultValue` is the start text and what a
 * form reset returns to (without one, the text the field loaded with); a reset fires Change
 * once when the text changed. Setting `editing` from script opens the editor (with the
 * current text) or, set back to `false`, commits the draft.
 *
 * The host takes part in its form: it submits the committed `value` under `name` (an empty
 * field sends `""`, the draft is never submitted), follows `form="id"`, resets, is restored by
 * the browser, and is disabled by a `<fieldset disabled>`. A read-only field is submitted but
 * never invalid. `required` blocks the submit while the value is empty (`requiredMessage`),
 * `invalid` with `errorText` always does; the host has `checkValidity()`, `reportValidity()`,
 * `setCustomValidity()`, `validity` and `validationMessage`. Enter commits the edit and never
 * submits the form. A `<label for>` pointing at the host names the field and focuses it.
 *
 * Validation chrome (`invalid`/`errorText`/`helperText`/`required`) is built in
 * directly — activable without wrapping this component in anything else — and so is
 * a label: `label` (or the `label` slot) renders a real `<label>` tied to the display
 * button and the input alike, through the composed `empty-tortilla-field`. Use
 * `ariaLabel` instead when there is no room for a visible one.
 *
 * The display button is named by the label (or `ariaLabel`) *followed by the value it
 * shows* — "Document title Q3 Roadmap" — through `aria-labelledby`, so a screen reader hears
 * the current value without entering edit mode and speech input can target the visible text.
 * While `readonly` it stays focusable and is `aria-disabled="true"`: ARIA has no
 * `aria-readonly` for a button, and activating it does nothing. A required field's read view
 * says so in its description (`requiredText`), as a button cannot take `aria-required`.
 *
 * ```html
 * <empty-tortilla-editable value="Q3 Roadmap" aria-label="Document title"></empty-tortilla-editable>
 * <empty-tortilla-editable
 *   value=""
 *   required
 *   invalid
 *   error-text="A title is required"
 *   aria-label="Document title"
 * ></empty-tortilla-editable>
 * ```
 *
 * ## Slots
 * - (default) — overrides the display button's content; falls back to the `value`
 *   prop (or `placeholder`, when `value` is empty). Only affects the *display*
 *   mode — editing always operates on the plain-text `value` prop, since an
 *   `<input>` can't host rich slotted content.
 * - `label` — label content; falls back to the `label` prop
 * - `helper` — helper text below the field; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; only rendered when `invalid` is set
 *
 * ## Styling
 * - **Tailwind**: use the `*Class` props
 * - **CSS**: target `[data-part="..."]` selectors
 * - **State CSS**: `[data-empty-tortilla-component-name="editable"][data-state="disabled|invalid|readonly|editing|default"]`,
 *   `[data-part="display"][data-state="empty"]` (no value and no slot content set)
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="editable"]` or the `empty-tortilla-editable` tag.
 * @part display - The display `<button>`, shown while not editing
 * @part input - The `<input>` (or `<textarea>` with `multiline`), shown while editing
 * @part actions - `<div>` around the confirm and cancel buttons (`showActions`)
 * @part confirm-button - The confirm `<button>` (`showActions`)
 * @part cancel-button - The cancel `<button>` (`showActions`)
 * @part helper - Helper text `<span>` (rendered by the composed field)
 * @part error - Error message `<span>` (rendered by the composed field)
 *
 * The label, helper and error chrome is `empty-tortilla-field` — its `control` part wraps the
 * display button / input, one level deeper.
 */
@Component({
  tag: 'empty-tortilla-editable',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaEditable {
  @Element() host!: HTMLElement;

  private inputEl?: HTMLInputElement | HTMLTextAreaElement;
  private confirmEl?: HTMLButtonElement;
  private cancelEl?: HTMLButtonElement;
  /** The text the field loaded with: the reset target when there is no `defaultValue`. */
  private loadedValue?: string;
  /** The committed text when the edit began: what Escape and a prevented Change restore. */
  private valueBeforeEdit = '';
  /** An edit is open (the draft holds the text), however it was opened. */
  private session = false;
  private keyboardExit = false;
  private focusDisplayNext = false;
  private focusInputNext = false;
  private _generatedId!: string;

  private fc = formControl({
    name: () => this.name,
    // The committed text only: the draft of an open edit is not the field's value yet.
    value: () => this.value ?? '',
    anchor: () =>
      this.editing ? this.inputEl : this.host.querySelector<HTMLElement>('[data-part="display"]'),
    validity: () => this.ownValidity(),
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: ([text]) => {
      this.value = text ?? '';
    },
  });

  // --- Content ---

  /** The committed text. A commit updates it; writing it from script fires nothing. */
  @Prop({ mutable: true }) value?: string;

  /** The start text when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string;

  /** Placeholder shown in the input while editing, and as display text (dimmed via
   *  `[data-part="display"][data-state="empty"]`) when `value` is empty. */
  @Prop() placeholder?: string;

  /** Visible label text (use the `label` slot for rich content). */
  @Prop() label?: string;

  /** Helper text shown below the field. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. */
  @Prop() errorText?: string;

  // --- State ---

  /**
   * Whether the editor is open. Set it to `true` to open the editor with the current text, and
   * back to `false` to commit the draft.
   */
  @Prop({ mutable: true, reflect: true }) editing: boolean = false;

  /** Initial editing state (uncontrolled) — starts already in edit mode. */
  @Prop() defaultEditing?: boolean;

  /** Disables the field — the display button can't be clicked/focused into edit mode. */
  @Prop({ reflect: true }) disabled?: boolean;

  /**
   * Locks the value without switching the control off: the display button stays
   * focusable but clicking/activating it does not enter edit mode, and it is announced as
   * unavailable (`aria-disabled="true"`). Inherited from an ancestor
   * `empty-tortilla-fieldset` with `readonly` set.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /** Marks the field as invalid, showing the error slot/message. */
  @Prop({ reflect: true }) invalid?: boolean;

  /** Marks the field as required: an empty value blocks the form's submit. */
  @Prop({ reflect: true }) required?: boolean;

  /** The message for an empty required field; the browser's own when unset. */
  @Prop() requiredMessage?: string;

  /** Hidden text describing the read view of a required field (a button has no `aria-required`). */
  @Prop() requiredText: string = 'Required';

  // --- Config ---

  /** Renders confirm and cancel buttons beside the input while editing. */
  @Prop() showActions: boolean = false;

  /**
   * Keeps the editor open when focus leaves it, instead of committing: the edit ends only by
   * Enter, the confirm button, Escape or the cancel button.
   */
  @Prop() keepOpenOnBlur: boolean = false;

  /** Edits in a `<textarea>`: Enter adds a line, Ctrl/⌘+Enter commits. */
  @Prop() multiline: boolean = false;

  /** Visible rows of the `<textarea>` (`multiline`). */
  @Prop() rows?: number;

  /** Text (and accessible name) of the confirm button. */
  @Prop() confirmLabel: string = 'Save';

  /** Text (and accessible name) of the cancel button. */
  @Prop() cancelLabel: string = 'Cancel';

  /** The name the value is submitted under. Works as an attribute or a property. */
  @Prop() name?: string;

  /** Accessible name for the display button and input, when there's no visible label. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the field (a column header). */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Additional description element IDs (space-separated). */
  @Prop() ariaDescribedby?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<label>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the display `<button>`. */
  @Prop() displayClass?: string;

  /** CSS class(es) on the `<input>`. */
  @Prop() inputClass?: string;

  /** CSS class(es) on the actions `<div>` (`showActions`). */
  @Prop() actionsClass?: string;

  /** CSS class(es) on the confirm `<button>` (`showActions`). */
  @Prop() confirmButtonClass?: string;

  /** CSS class(es) on the cancel `<button>` (`showActions`). */
  @Prop() cancelButtonClass?: string;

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
   * Fires when the user commits a changed text (Enter, leaving the editor, the confirm
   * button), with the text. Cancelable: `preventDefault()` restores the text from before the
   * edit. Also fires once after a form reset that changed the text.
   */
  @Event({ cancelable: true }) emptyTortillaEditableChange!: EventEmitter<string>;

  /** Fires when the user opens or closes the editor (commit or cancel). */
  @Event() emptyTortillaEditableEdit!: EventEmitter<boolean>;

  /** The text being edited, while the editor is open. */
  @State() private draft = '';

  connectedCallback() {
    this.fc.connect(this.host);
  }

  disconnectedCallback() {
    this.fc.disconnect();
  }

  /**
   * Whether the consumer put real content in the default slot. Resolved here rather than
   * left to a `<slot>` with JSX fallback children: Stencil's light-DOM polyfill counts *any* child node
   * as assigned content — a whitespace text node or an HTML comment included — and hides the
   * `<slot-fb>` fallback when it finds one, so pretty-printed markup with the closing tag on
   * its own line would silently render nothing. `hasDefaultSlotContent` ignores blank text
   * and comments. (Browser-only: mock-doc does not reproduce it.)
   */
  @State() private hasSlottedContent = false;

  componentWillLoad() {
    this.hasSlottedContent = hasDefaultSlotContent(this.host);
    this._generatedId = this._generatedId ?? uniqueId('empty-tortilla-editable');
    if (this.loadedValue === undefined) {
      if (this.value === undefined && this.defaultValue !== undefined) {
        this.value = this.defaultValue;
      }
      this.loadedValue = this.value ?? '';
      if (this.editing || this.defaultEditing) {
        this.openSession();
        this.editing = true;
      }
    }
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  /** The form reads the new value and validity at once, not after the next render. */
  @Watch('value')
  @Watch('invalid')
  @Watch('errorText')
  @Watch('required')
  @Watch('requiredMessage')
  onValueChange() {
    this.fc.sync();
  }

  /**
   * `editing` written from outside: `true` opens the editor on the current text, `false`
   * commits the draft. The component's own writes happen with `session` already in step.
   */
  @Watch('editing')
  onEditingChange(next: boolean) {
    if (next && !this.session) {
      if (this.isDisabled || this.readonly) {
        this.editing = false;
        return;
      }
      this.openSession();
    } else if (!next && this.session) {
      this.closeSession(true);
    }
  }

  private ownValidity(): ControlValidity | undefined {
    if (this.invalid) return { flags: { customError: true }, message: this.errorText };
    if (this.required && !this.value) {
      return { flags: { valueMissing: true }, message: this.requiredMessage };
    }
    return undefined;
  }

  componentDidRender() {
    // Re-anchored after every render: the display and the input swap with `editing`.
    this.fc.sync();
    if (this.focusDisplayNext) {
      this.focusDisplayNext = false;
      this.host.querySelector<HTMLElement>('[data-part="display"]')?.focus();
    }
    if (this.focusInputNext) {
      this.focusInputNext = false;
      this.inputEl?.focus();
      // Guarded: HTMLInputElement.select() isn't implemented in Stencil's mock-doc
      // test environment (`button.disabled` is another such gap).
      if (typeof this.inputEl?.select === 'function') this.inputEl.select();
    }
  }

  /**
   * Back to `defaultValue` (else the loaded text), closing an open edit. A reset is not an
   * edit, but a bound model must hear it: Change fires when the text changed, and cannot be
   * prevented.
   */
  formResetCallback() {
    const next = this.defaultValue ?? this.loadedValue ?? '';
    const changed = next !== (this.value ?? '');
    this.session = false;
    this.editing = false;
    this.value = next;
    if (changed) this.emptyTortillaEditableChange.emit(next);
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

  /** Programmatically enter edit mode. No-op while disabled or readonly. Fires no event. */
  @Method()
  async edit(): Promise<void> {
    if (this.isDisabled || this.readonly || this.session) return;
    this.openSession();
    this.editing = true;
  }

  /** Focuses the field: the input while editing, else the display button. */
  @Method()
  async setFocus(): Promise<void> {
    const target = this.editing
      ? this.inputEl
      : this.host.querySelector<HTMLElement>('[data-part="display"]');
    target?.focus();
  }

  /** Starts an edit on the committed text, focusing the editor once it renders. */
  private openSession() {
    this.session = true;
    this.valueBeforeEdit = this.value ?? '';
    this.draft = this.valueBeforeEdit;
    this.focusInputNext = true;
  }

  /**
   * Ends the edit: `commit` writes the draft through a cancelable Change (when it differs),
   * otherwise it is discarded. `editing` may already be false (written from outside).
   */
  private closeSession(commit: boolean) {
    this.session = false;
    this.editing = false;
    const before = this.valueBeforeEdit;
    if (commit && this.draft !== before) {
      commitChange(
        this.emptyTortillaEditableChange,
        this.draft,
        before,
        (v) => (this.value = v),
        () => this.fc.sync(),
      );
    }
    if (this.keyboardExit) {
      this.keyboardExit = false;
      this.focusDisplayNext = true;
    }
  }

  private enterEdit = () => {
    if (this.isDisabled || this.readonly || this.session) return;
    this.openSession();
    this.editing = true;
    this.emptyTortillaEditableEdit.emit(true);
  };

  private commitEdit() {
    // Idempotent: removing the focused editor can fire one more blur after Enter committed.
    if (!this.session) return;
    this.closeSession(true);
    this.emptyTortillaEditableEdit.emit(false);
  }

  private cancelEdit() {
    if (!this.session) return;
    this.closeSession(false);
    this.emptyTortillaEditableEdit.emit(false);
  }

  private buildDescribedby(): string | undefined {
    return describedBy(this._generatedId ?? '', {
      helper: hasHelper(this.host, this.helperText),
      error: !!this.invalid,
      extra: this.ariaDescribedby,
    });
  }

  private handleInput = (e: InputEvent) => {
    this.draft = (e.target as HTMLInputElement | HTMLTextAreaElement).value;
  };

  /**
   * Focus leaving the input or an action button commits — unless it only moved between them,
   * or `keepOpenOnBlur` holds the editor open.
   */
  private handleBlur = (e: FocusEvent) => {
    const next = e.relatedTarget as Node | null;
    if (next && (next === this.inputEl || next === this.confirmEl || next === this.cancelEl)) {
      return;
    }
    if (this.keepOpenOnBlur) return;
    this.commitEdit();
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    // A composing IME owns Enter (accept a candidate) and Escape (dismiss the candidates):
    // neither commits nor cancels the edit.
    if (isComposing(e)) return;
    // In a textarea Enter is a new line; Ctrl/⌘+Enter commits.
    if (e.key === 'Enter' && (!this.multiline || e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      this.keyboardExit = true;
      this.commitEdit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      this.keyboardExit = true;
      this.cancelEdit();
    }
  };

  /** Escape on an action button cancels too, as it does in the input. */
  private handleActionKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    this.keyboardExit = true;
    this.cancelEdit();
  };

  // A pointer press on an action button must not take focus from the input first (Safari
  // does not focus buttons on click, so the blur would come with no related target).
  private keepInputFocus = (e: MouseEvent) => e.preventDefault();

  private handleConfirm = () => {
    this.keyboardExit = true;
    this.commitEdit();
  };

  private handleCancel = () => {
    this.keyboardExit = true;
    this.cancelEdit();
  };

  private renderEditor(state: string, describedby?: string, labelledby?: string) {
    const common = {
      'data-part': 'input',
      'data-state': state,
      class: this.inputClass,
      id: this._generatedId,
      // No name and no form owner: the host submits the committed value, validates and resets.
      form: NO_FORM,
      placeholder: this.placeholder,
      disabled: this.isDisabled,
      required: this.required,
      'aria-label': this.ariaLabel ?? undefined,
      'aria-labelledby': labelledby,
      'aria-invalid': this.invalid ? 'true' : undefined,
      'aria-required': this.required ? 'true' : undefined,
      'aria-describedby': describedby,
      onInput: this.handleInput,
      onBlur: this.handleBlur,
      onKeyDown: this.handleKeyDown,
    };
    const field = this.multiline ? (
      <textarea
        {...common}
        ref={(el) => (this.inputEl = el)}
        rows={this.rows}
        aria-multiline="true"
        value={this.draft}
      />
    ) : (
      <input {...common} ref={(el) => (this.inputEl = el)} type="text" value={this.draft} />
    );
    if (!this.showActions) return field;
    return [
      field,
      <div data-part="actions" data-state={state} class={this.actionsClass}>
        <button
          ref={(el) => (this.confirmEl = el)}
          data-part="confirm-button"
          type="button"
          class={this.confirmButtonClass}
          onMouseDown={this.keepInputFocus}
          onClick={this.handleConfirm}
          onBlur={this.handleBlur}
          onKeyDown={this.handleActionKeyDown}
        >
          {this.confirmLabel ?? 'Save'}
        </button>
        <button
          ref={(el) => (this.cancelEl = el)}
          data-part="cancel-button"
          type="button"
          class={this.cancelButtonClass}
          onMouseDown={this.keepInputFocus}
          onClick={this.handleCancel}
          onBlur={this.handleBlur}
          onKeyDown={this.handleActionKeyDown}
        >
          {this.cancelLabel ?? 'Cancel'}
        </button>
      </div>,
    ];
  }

  render() {
    // The library-wide ladder (`disabled` › `readonly` › `invalid`), then this component's own
    // `editing`: a read-only value cannot be corrected, so read-only outranks invalid.
    const state = controlState(
      { disabled: this.isDisabled, readonly: this.readonly, invalid: this.invalid },
      this.editing ? 'editing' : 'default',
    );
    const hasValue = !!this.value;
    // "empty" only overrides the plain default state — disabled/invalid/readonly/
    // editing stay visible even when there's no value, since those matter more.
    const displayState = !hasValue && state === 'default' ? 'empty' : state;
    const describedby = this.buildDescribedby();
    const id = this._generatedId;
    // The read view is named by its label *and* the value it shows (WCAG 2.5.3, and a reader
    // hears what the title is without entering edit mode): `aria-labelledby` = the label (or a
    // hidden span holding `ariaLabel`) then the button itself. With no name at all the label is
    // left out, so an empty `<label for>` cannot win the name over the button's content.
    const hasLabel = !!this.label || hasSlotContent(this.host, 'label');
    const hiddenName = !hasLabel && this.ariaLabel ? this.ariaLabel : undefined;
    // An `ariaLabelledby`, else a `<label for>` pointing at the host, when there is no own name.
    const outside =
      this.ariaLabelledby ?? (!hasLabel && !hiddenName ? this.fc.labelIds() : undefined);
    const nameId = hasLabel ? `${id}-label` : hiddenName ? `${id}-name` : outside;
    const displayLabelledby = nameId ? joinIds(nameId, id) : undefined;
    const requiredId = this.required ? `${id}-required` : undefined;

    return (
      <div data-empty-tortilla-component-name="editable" data-state={state} class={this.outerClass}>
        <empty-tortilla-field
          errorLive={this.errorLive}
          for={this._generatedId}
          labelId={`${id}-label`}
          hideLabel={!hasLabel}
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
          {this.editing
            ? this.renderEditor(state, describedby, outside)
            : [
                hiddenName && (
                  <span id={`${id}-name`} style={SR_ONLY_STYLE}>
                    {hiddenName}
                  </span>
                ),
                requiredId && (
                  <span id={requiredId} style={SR_ONLY_STYLE}>
                    {this.requiredText ?? 'Required'}
                  </span>
                ),
                <button
                  data-part="display"
                  data-state={displayState}
                  class={this.displayClass}
                  id={this._generatedId}
                  type="button"
                  disabled={this.isDisabled}
                  aria-labelledby={displayLabelledby}
                  aria-invalid={this.invalid ? 'true' : undefined}
                  // Read-only stays focusable and readable but cannot be activated: aria-readonly
                  // is not allowed on a button, so it is announced as unavailable (Decisions Log,
                  // 2026-11-15).
                  aria-disabled={this.readonly && !this.isDisabled ? 'true' : undefined}
                  // No aria-required: ARIA doesn't allow it on a button (axe aria-allowed-attr).
                  // The hidden `requiredText` says it in the description; the editor carries it.
                  aria-describedby={joinIds(describedby, requiredId)}
                  onClick={this.enterEdit}
                >
                  {this.hasSlottedContent ? <slot /> : this.value || this.placeholder}
                </button>,
              ]}
          <slot name="helper" slot="helper" />
          <slot name="error" slot="error" />
        </empty-tortilla-field>
      </div>
    );
  }
}
