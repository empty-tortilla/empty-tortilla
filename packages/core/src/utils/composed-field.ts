import { NO_FORM, nativeValidity, requestFormSubmit, type ControlValidity } from './form-control';

/**
 * Helpers for a value control that composes another one — `empty-tortilla-textarea`,
 * `-password-input`, `-input-mask` and `-number-field` render an `empty-tortilla-text-field`,
 * `empty-tortilla-chat-composer` renders a textarea or a rich-text.
 *
 * The outer host is the form control (`docs/form-controls.md`, "Composing another value
 * control"): it submits, validates, resets and restores. The inner host is form-associated
 * too, so left alone it would be a second control in the form — listed in `form.elements`,
 * a second error in a summary, and owned by the ancestor form even when the outer host has
 * `form="id"`. `detachFromForm` takes it out of every form.
 */

/**
 * Gives a composed form-associated host `form=""`: no form has an empty id, so it has no form
 * owner and is never submitted, validated, reset or restored by one. Use it in the inner host's
 * `ref`. (A `form={NO_FORM}` JSX attribute would go through the host's `form` property once
 * the inner control is connected, whose setter treats `""` as "remove".)
 */
export function detachFromForm(
  // Structural, not `Element`: a library element type with an `ariaLabel?: string` prop is not
  // assignable to `Element` in TypeScript.
  el: Pick<Element, 'getAttribute' | 'setAttribute'> | null | undefined,
): void {
  if (el && el.getAttribute('form') !== NO_FORM) el.setAttribute('form', NO_FORM);
}

export interface TextValidityOptions {
  /** The composed native `<input>` / `<textarea>` (its `minlength`, `pattern`, `type` checks). */
  control: HTMLInputElement | HTMLTextAreaElement | null | undefined;
  /** The value the outer host submits. */
  value: string | null | undefined;
  invalid?: boolean;
  errorText?: string;
  required?: boolean;
  requiredMessage?: string;
  /** The message when the text is over a soft limit (a `showCount` count), else unset. */
  tooLong?: string;
}

/**
 * The validity of a composing text control, in text-field's order: `invalid` (customError
 * with `errorText`), a soft limit (tooLong), `required` with an empty value (valueMissing with
 * `requiredMessage`, else the browser's message), then the composed control's own native
 * checks. `required` is checked here rather than read from the control, whose `required`
 * attribute the inner host renders a frame later.
 */
export function textValidity(o: TextValidityOptions): ControlValidity | undefined {
  if (o.invalid) return { flags: { customError: true }, message: o.errorText };
  if (o.tooLong) return { flags: { tooLong: true }, message: o.tooLong };
  if (o.required && !o.value) {
    const native = o.control?.validity?.valueMissing ? o.control.validationMessage : '';
    return { flags: { valueMissing: true }, message: o.requiredMessage || native || undefined };
  }
  return nativeValidity(o.control, { valueMissing: o.requiredMessage });
}

/**
 * A composed single-line field's `<Name>Submit` (Enter), relayed: stops the inner event,
 * emits the outer host's own Submit, and then — unless that was prevented — submits the
 * outer host's form, as `formControl().submitOnEnter` does. The inner host, detached from
 * every form, submits nothing itself.
 *
 * ```tsx
 * onEmptyTortillaTextFieldSubmit={(e) =>
 *   relaySubmit(e, () => this.emptyTortillaNumberFieldSubmit.emit(this.value ?? null), () => this.fc.form())
 * }
 * ```
 */
export function relaySubmit(
  inner: Event,
  emit: () => Event | undefined,
  form: () => HTMLFormElement | null,
): void {
  inner.stopPropagation();
  const submitted = emit();
  if (submitted?.defaultPrevented) return;
  requestFormSubmit(form());
}
