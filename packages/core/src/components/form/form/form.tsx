import {
  Component,
  Element,
  Event,
  EventEmitter,
  Listen,
  Method,
  Prop,
  State,
  h,
} from '@stencil/core';
import { findFocusableTarget } from '../../../utils/focusable';
import { formatCount, type CountTemplate } from '../../../utils/format';
import { GENERIC_INVALID_MESSAGE, syncControlValidity } from '../../../utils/form-control';
import { resolveLocale } from '../../../utils/locale';
import { uniqueId } from '../../../utils/id';
import { whileConnected } from '../../../utils/while-connected';
import { liveMode, type LiveMode } from '../../../utils/live';
import { CONTROL_EDIT_EVENTS } from '../../../utils/control-edit-events';
import { Announcer, contentText, joinParts } from '../../../utils/announcer';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';

export interface FormError {
  /** The control's `name`, when it has one. */
  name?: string;
  /** What the summary and the announcement call the control. */
  label: string;
  /** The control's own validation message. */
  message: string;
  /** The invalid control. */
  element: HTMLElement;
}

/** A named field's value: what `FormData` gives, or an array when the name repeats. */
export type FormValues = Record<string, FormDataEntryValue | FormDataEntryValue[]>;

export interface FormSubmitDetail {
  /** Every named field, as `FormData` gives it. */
  formData: FormData;
  /** The same fields as a plain object; a repeated name becomes an array. */
  values: FormValues;
}

export interface FormChangeDetail {
  /** The `name` of the control that changed; unset for a programmatic `setValues`. */
  name?: string;
  /** Every named field, as a plain object. */
  values: FormValues;
  /** Whether the values differ from the ones the form loaded (or last reset) with. */
  dirty: boolean;
}

type Control = HTMLElement & {
  name?: string;
  value?: unknown;
  checked?: boolean;
  label?: string;
  errorText?: string;
  invalid?: boolean;
  validationMessage?: string;
  validity?: ValidityState;
  labels?: NodeListOf<HTMLLabelElement>;
  setCustomValidity?: (message: string) => void;
  errorLive?: string;
};

/** A `<fieldset>` is the platform's disabled cascade; this strips its box. */
const FIELDSET_RESET = { border: '0', margin: '0', padding: '0', minWidth: '0' };

/**
 * Moves focus to a control's focusable element and shows it (`focusVisible`), as a text
 * field always shows it. A checkbox, a radio or a switch focused from script after a mouse
 * press on Send would otherwise take focus without the ring, so nothing on screen says where
 * focus went. Focus only: nothing is clicked or toggled. Engines without the option ignore it.
 */
function focusControl(el: HTMLElement) {
  let target = findFocusableTarget(el);
  if (target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'radio') {
    // A radio set takes focus on its checked radio, where Tab lands too.
    target =
      el.querySelector<HTMLInputElement>('input[type="radio"]:checked:not([disabled])') ?? target;
  }
  target.focus({ focusVisible: true } as FocusOptions);
}

/**
 * `empty-tortilla-form` — the native `<form>` plus what it does not do for you.
 *
 * Validation stays the platform's: a `required` input, a `pattern`, a `min`, or one of this
 * library's controls setting its own `invalid`, all speak the constraint-validation API and
 * the form simply asks. What the component adds, on submit:
 *
 * 1. **An error summary** — a group, named by its heading, listing every invalid control by
 *    name, each entry a link that moves focus to it. Screen-reader users learn *what* is wrong
 *    and *where* in one announcement, instead of hunting for red text.
 * 2. **Focus on the summary** (the GOV.UK pattern), so what the user hears first is the whole
 *    list, and a keyboard user is one Tab from its first link. A summary link moves focus to its
 *    control: a checkbox, radio or switch is focused like a text field, with its focus ring
 *    showing even after a mouse press, and is never toggled. `focusFirstInvalid` focuses the
 *    first invalid control instead, the same way.
 * 3. **Every listed control marked invalid, with its message**, so focus on it says so: one of
 *    the library's controls is given `invalid` and the summary's message as `errorText` (its
 *    own error line shows it, silently — the summary already said it), a native control
 *    `aria-invalid="true"` and an `aria-describedby` to its message in the summary. The mark
 *    goes when the control leaves the summary, and what the control had before comes back. A
 *    control already `invalid` of your own is left as it is.
 * 4. **A busy state** — `busy` locks the form under a composed `empty-tortilla-block-ui`
 *    while the submission is in flight, so nothing is edited or re-submitted meanwhile.
 *
 * Once a submit has failed, the summary stays live: it re-checks on every edit — a native
 * `input`/`change`, or a library control's own `…Input`/`…Change` (`emptyTortillaTextFieldInput`,
 * `emptyTortillaSwitchChange`, …) — and drops entries as they are fixed. Between submits it
 * changes only when the set of failing controls does, keeping each message as the submit
 * showed it (a browser message that quotes the typed text would otherwise change on every
 * key), and those changes are announced politely; a failed submit or `setErrors` is read by
 * its focus on the summary (see "How the summary is read"). A control is listed once (a composed field's host, not also its inner input),
 * under its label without the required marker, with its own validation message. No schema, no
 * rules engine — the rules are on the controls, where the browser already reads them.
 *
 * ```html
 * <empty-tortilla-form>
 *   <empty-tortilla-text-field name="email" label="Email" required></empty-tortilla-text-field>
 *   <button type="submit">Send</button>
 * </empty-tortilla-form>
 * ```
 *
 * ## How the summary is read
 * Once, whole — the heading and every entry — and by one channel at a time.
 *
 * **When a submit (or `setErrors`) fails, focus moves to the summary** (`tabindex="-1"`), and
 * the focus announcement is the summary. Every reader announces a focused element by its
 * accessible name, while what else it says differs: some read only the name and role of a
 * focused container, some its content too, and some (VoiceOver among them) give a description
 * only after a pause, as a hint a user can turn off. So for as long as the summary has focus
 * its name is the whole summary: `aria-labelledby` a hidden text holding the heading and every
 * entry as its link reads, joined as the announcer joins parts (`joinParts`, a pause between
 * them) — "2 fields need attention. Email: Enter your email. Nickname: Enter a nickname",
 * then the role. For that same time its heading and its list belong, in the accessibility tree
 * only (`aria-owns`), to an empty element after it: a reader that reads a focused container's
 * content after its name (NVDA) would otherwise say the whole summary twice, and one that reads
 * the name alone loses nothing. Nothing moves on screen or in the Tab order, and the entries
 * are still there to read on, right after the summary.
 * When focus leaves it, its name is the heading again and its content its own, so a reader
 * browsing the page later meets the group by its heading and its entries once, as links. The announcer stays quiet for
 * that failure — a live message as well as the focus would read the summary twice, or be cut
 * off by the focus announcement — and nothing else is written while focus moves. GOV.UK's error
 * summary pairs the same focus move with a `role="alert"` inside, for its page loads (a form
 * posted to the server), where some readers say nothing for focus alone; on a page that stays,
 * that alert and the focus would both read the summary, and the APG keeps alerts away from
 * focus ("it is crucial they do not affect keyboard focus"). A focused element whose name holds
 * the message is the one presentation NVDA, JAWS, VoiceOver, TalkBack and Orca all give.
 *
 * **When focus does not move to the summary**, the visually hidden announcer
 * (`[data-part="summary-status"]`, `utils/announcer.ts`, present from the first render) reads
 * it: the heading and every entry as one entry, one text node (with a pause between them, see
 * `joinParts`), written once the summary has rendered and any
 * focus move is done, so it never races the focus change. That is the case with
 * `focusFirstInvalid` (the reader hears the focused control, "First name, invalid entry,
 * required, Please fill out this field", then the summary at `summaryLive`: an `assertive` one
 * may cut the control short, a `polite` one waits for it), after `validate()` (which moves no
 * focus), and when the summary already has focus (focusing it again announces nothing). A
 * re-check while editing that changes the list is said politely, as the user types.
 *
 * With `summary` off there is no summary to focus or read: a failed submit focuses the first
 * invalid control, whatever `focusFirstInvalid` says, and the control names its own error.
 *
 * ## Submitting
 * The form never navigates: `emptyTortillaFormSubmit` carries the `FormData` and a plain `values`
 * object, and the consumer does whatever a submit means. Set `nativeSubmit` to let the browser
 * submit the form after validation passes instead; `resetOnSubmit` clears the form once a
 * submit has passed.
 *
 * ## Validating before the submit
 * `validateOn="blur"` checks each control as it is left, `"input"` as it is typed in — only
 * the controls the user has touched, so nothing is red before they got to it; a submit then
 * checks everything, as always. The default, `"submit"`, is the quiet form.
 *
 * ## Errors the browser cannot know
 * `setErrors({ email: 'Already registered' })` puts a server's verdict on the controls — a
 * custom validity on a native input or a switch, `invalid` + `errorText` on one of the
 * library's fields — and shows the summary as a failed submit would. The summary announces
 * the messages once: a field's own error line stays silent while it shows a server error. A
 * control's server error clears the moment it is edited; `clearErrors()` drops them all.
 *
 * ## Values and dirtiness
 * `getValues()` reads the form at any time, `setValues()` fills it (a checkbox, radio or switch
 * is checked when the given value is `true`, its own value, or a list holding it; a control's
 * own inner inputs are never written). `emptyTortillaFormChange` fires on every edit with
 * the values and whether they differ from the ones the form loaded — or was last reset — with;
 * that is also `data-dirty` on the outer element and `isDirty()`. An edit is any control's
 * native `input`/`change` or its own `…Input`/`…Change` event (a switch or a
 * rating dispatch no native event), read once the control has rendered; one edit is one event,
 * however many of those it fired. After a reset the clean state is read once the controls
 * have re-rendered their reset values. With `warnOnLeave`, a dirty form asks before the page
 * is unloaded.
 *
 * ## Disabling everything
 * `disabled` wraps the controls in a `<fieldset disabled>` — the platform's own cascade, which
 * reaches native inputs and form-associated custom elements alike. It is a `<fieldset>` with
 * its box stripped, so the layout is untouched.
 *
 * ## Slots
 * - (default) — the controls and buttons
 * - `summary-heading` — replaces the built-in heading of the error summary
 * - `overlay` — what the busy overlay shows (a visible "Sending…" message), in place of the
 *   built-in spinner: forwarded to the composed block-ui's `overlay` slot.
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `summaryClass`, `summaryHeadingClass`, `summaryListClass`, `summaryLinkClass`, `contentClass`, `overlayClass`, `spinnerClass`
 * - **State CSS**: `[data-empty-tortilla-component-name="form"][data-state="invalid"|"busy"|"default"]`, `[data-dirty="true"]`
 *
 * The outer element carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="form"]` or the `empty-tortilla-form` tag.
 * @part form - The native `<form>`
 * @part summary - The error summary, a `role="group"` named by its heading (by the heading and
 *   every entry while it has focus), hidden until a submit fails, and focused then
 *   (`tabindex="-1"`)
 * @part summary-status - The visually hidden announcer that reads the summary
 * @part summary-heading - Its heading
 * @part summary-list - The `<ul>` of errors
 * @part summary-link - A link to one invalid control
 * @part fields - The `<fieldset>` around the slotted controls (box stripped; `disabled` lands here), inside the composed block-ui's `content`
 */
@Component({
  tag: 'empty-tortilla-form',
  shadow: false,
})
export class EmptyTortillaForm {
  @Element() host!: HTMLElement;

  /** Show the error summary when a submit fails. */
  @Prop() summary: boolean = true;

  /**
   * How urgently a screen reader hears the error summary when it is announced rather than
   * focused — after a failed submit with `focusFirstInvalid`, or `validate()`: `'assertive'`
   * (default) interrupts, `'polite'` waits for a pause, `'off'` says nothing; the summary is
   * still shown, and read when focus reaches it. A failed submit that focuses the summary (the
   * default) is read by that focus, not by this.
   */
  @Prop() summaryLive: LiveMode = 'assertive';

  /**
   * After a failed submit, move focus to the first invalid control instead of the error summary
   * (the default), and announce the summary at `summaryLive`. With `summary` off the first
   * invalid control is focused whatever this says: there is no summary to focus.
   */
  @Prop() focusFirstInvalid: boolean = false;

  /** Lock the form (composed `block-ui`) while a submission is in flight. */
  @Prop({ reflect: true }) busy: boolean = false;

  /** Let the browser submit the form natively once validation passes. */
  @Prop() nativeSubmit: boolean = false;

  /**
   * When controls are checked before any submit: never (`submit`), each as it loses focus
   * (`blur`), or on every keystroke (`input`) — only the ones the user has touched.
   */
  @Prop() validateOn: 'submit' | 'blur' | 'input' = 'submit';

  /** Disable every control, through a `<fieldset disabled>`. */
  @Prop({ reflect: true }) disabled: boolean = false;

  /** Reset the form after a submit passes validation. */
  @Prop() resetOnSubmit: boolean = false;

  /** Ask before the page is unloaded while the form is dirty (`beforeunload`). */
  @Prop() warnOnLeave: boolean = false;

  /**
   * Heading of the summary; `{count}` is the number of invalid controls. One text, or one per
   * plural form (`{ one, other, … }`; JSON in HTML).
   */
  @Prop() summaryLabel: CountTemplate = {
    one: '{count} field needs attention',
    other: '{count} fields need attention',
  };

  /** Fallback message for an invalid control that gives none. */
  @Prop() invalidLabel: string = 'This field is invalid';

  /** Announced by the block-ui while `busy`. */
  @Prop() busyLabel: string = 'Submitting';

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;

  /** BCP 47 locale for the numbers and plural forms in labels; the closest `lang` when unset. */
  @Prop() locale?: string;

  /** CSS class(es) on the summary. */
  @Prop() summaryClass?: string;

  /** CSS class(es) on the summary heading. */
  @Prop() summaryHeadingClass?: string;

  /** CSS class(es) on the summary list. */
  @Prop() summaryListClass?: string;

  /** CSS class(es) on each summary link. */
  @Prop() summaryLinkClass?: string;

  /** CSS class(es) on the content wrapper. */
  @Prop() contentClass?: string;

  /** CSS class(es) on the busy overlay (the composed block-ui's `overlay`). */
  @Prop() overlayClass?: string;

  /** CSS class(es) on the busy overlay's built-in spinner (its outer element). */
  @Prop() spinnerClass?: string;

  /**
   * How urgently a screen reader hears the busy label while the form submits: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() busyLive: LiveMode = 'polite';

  /** Fires when a submit passes validation. */
  @Event() emptyTortillaFormSubmit!: EventEmitter<FormSubmitDetail>;

  /** Fires when a submit fails validation, with every error. */
  @Event() emptyTortillaFormInvalid!: EventEmitter<{ errors: FormError[] }>;

  /** Fires on every edit (and `setValues`), with the values and whether the form is dirty. */
  @Event() emptyTortillaFormChange!: EventEmitter<FormChangeDetail>;

  /** The errors of the last check, empty when valid. */
  @State() private errors: FormError[] = [];

  /** A submit has been attempted: the summary re-checks live from here on. */
  @State() private submitted = false;

  /** The values differ from the loaded (or last reset) ones. */
  @State() private dirty = false;

  /** Reads the summary once it has rendered and focus has moved (see the class doc). */
  private announcer = new Announcer();
  /** Bumped by every summary change: an announcement still waiting for frames is dropped. */
  private announceSeq = 0;
  private headingId = uniqueId('empty-tortilla-form-summary-heading');
  /** The hidden text that names the summary while it has focus: the heading and every entry. */
  private nameId = uniqueId('empty-tortilla-form-summary-name');
  private listId = uniqueId('empty-tortilla-form-summary-list');
  /** Takes the summary's heading and list (`aria-owns`) while the summary has focus. */
  private contentOwnerEl?: HTMLElement;
  private nameEl?: HTMLElement;
  /** The summary has focus: its name is the whole summary (see "How the summary is read"). */
  @State() private summaryFocused = false;
  /**
   * Controls the form marked invalid because the summary lists them, with what they had
   * before (put back when the mark goes). Server errors (`serverErrors`) are marked apart.
   */
  private marks = new Map<
    Control,
    {
      invalid?: boolean;
      errorText?: string;
      errorLive?: string;
      ariaInvalid?: string | null;
      describedby?: string | null;
    }
  >();
  private formEl?: HTMLFormElement;
  private summaryEl?: HTMLElement;
  /** The values the form loaded, or was last reset, with — serialised for comparison. */
  private initialValues = '';
  /** The values of the last `emptyTortillaFormChange`, so one edit reported twice emits once. */
  private lastEmitted = '';
  /**
   * Controls whose library event arrived, handled once they have rendered, each with the
   * `editSeq` of its event — so an edit queued before `setErrors` does not spend the message
   * `setErrors` puts on that control afterwards.
   */
  private pendingEdits = new Map<Control | undefined, number>();
  private editSeq = 0;
  private editFrame?: number;
  /** A reset is settling: its controls' own change reports are not edits. */
  private resetting = false;
  /** Controls the user has left or typed in, for `validateOn` before the first submit. */
  private touched = new Set<HTMLElement>();
  /** Controls carrying a `setErrors` message, with what they had before, to put back. */
  private serverErrors = new Map<
    Control,
    { invalid?: boolean; errorText?: string; errorLive?: string; at: number }
  >();

  /**
   * The library controls' own edit events, on the inner `<form>` (JSX has no prop for them).
   * Each control's events carry its own name, so this is one listener per name in
   * `CONTROL_EDIT_EVENTS`, never this form's own `emptyTortillaFormChange`.
   */
  private wiring = whileConnected(() => {
    const form = this.formEl;
    for (const name of CONTROL_EDIT_EVENTS) form?.addEventListener(name, this.handleControlEdit);
    return () => {
      for (const name of CONTROL_EDIT_EVENTS) {
        form?.removeEventListener(name, this.handleControlEdit);
      }
      if (this.editFrame !== undefined && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(this.editFrame);
      }
      this.editFrame = undefined;
      this.pendingEdits.clear();
      this.announcer.stop();
    };
  });

  componentDidLoad() {
    // After the children: a form-associated control sets its form value in its own load.
    this.initialValues = this.serialize(this.readValues().values);
    this.lastEmitted = this.initialValues;
    this.wiring.start();
  }

  connectedCallback() {
    this.wiring.resume();
  }

  disconnectedCallback() {
    this.wiring.stop();
  }

  /** Validates every control and updates the summary. Resolves `true` when the form is valid. */
  @Method()
  async validate(): Promise<boolean> {
    return this.check().length === 0;
  }

  /** Submits the form as a submit button would — through validation. */
  @Method()
  async submit(): Promise<void> {
    this.formEl?.requestSubmit();
  }

  /** Resets the form and clears the summary; the reset values become the clean state. */
  @Method()
  async reset(): Promise<void> {
    this.formEl?.reset();
    this.afterReset();
  }

  /** Every named field, as a plain object. */
  @Method()
  async getValues(): Promise<FormValues> {
    return this.readValues().values;
  }

  /**
   * Fills the named controls. A checkbox or radio is checked when the given value is its own
   * (or, as an array, contains it); anything else takes the value as is.
   */
  @Method()
  async setValues(values: Record<string, unknown>): Promise<void> {
    const controls = this.controls();
    for (const [name, value] of Object.entries(values)) {
      const named = controls.filter((c) => this.nameOf(c) === name);
      for (const el of named) {
        // A native input inside a library control of the same name is that control's own
        // (a hidden submitter): the control is written, never its inner input.
        if (named.some((other) => other !== el && other.contains(el))) continue;
        this.writeValue(el, value);
      }
    }
    this.syncDirty(undefined, true);
  }

  /**
   * Puts errors the browser cannot know — a server's — on the named controls and shows the
   * summary. A control's message clears when it is edited; `clearErrors()` clears them all.
   */
  @Method()
  async setErrors(errors: Record<string, string>): Promise<void> {
    // A server error is put over what the control has of its own, not over the form's mark.
    this.unmarkAll();
    const controls = this.controls();
    for (const [name, message] of Object.entries(errors)) {
      const el = controls.find((c) => this.nameOf(c) === name);
      if (el) this.putServerError(el, message);
    }
    this.submitted = true;
    const found = this.check(undefined, false, this.focusesSummary() ? 'quiet' : 'say');
    if (found.length) this.focusAfterFailure(found);
  }

  /** Drops every `setErrors` message and hides the summary. */
  @Method()
  async clearErrors(): Promise<void> {
    for (const el of [...this.serverErrors.keys()]) this.dropServerError(el);
    this.unmarkAll();
    this.errors = [];
    this.summaryFocused = false;
    this.announceSeq++;
  }

  /** Whether the values differ from the ones the form loaded (or was last reset) with. */
  @Method()
  async isDirty(): Promise<boolean> {
    return this.dirty;
  }

  @Listen('beforeunload', { target: 'window' })
  handleBeforeUnload(e: BeforeUnloadEvent) {
    if (!(this.warnOnLeave ?? false) || !this.dirty) return;
    e.preventDefault();
    // Older engines want a string here; the text itself is never shown any more.
    e.returnValue = '';
  }

  // --- Values ---

  private controls(): Control[] {
    if (!this.formEl) return [];
    // mock-doc has no `form.elements`; the query is the same set for a plain form.
    const elements: ArrayLike<Element> =
      this.formEl.elements ?? this.formEl.querySelectorAll('input,select,textarea,button,[name]');
    return Array.from(elements).filter((el): el is Control => {
      if (el.nodeType !== 1 || el.closest('[data-part="summary"]')) return false;
      const tag = el.tagName.toLowerCase();
      // `form.elements` lists the fieldset around the controls (and, in mock-doc, the query
      // catches a slot fallback carrying `name`): neither is a control.
      return tag !== 'fieldset' && tag !== 'slot-fb';
    });
  }

  private readValues(): { formData: FormData; values: FormValues } {
    const values: FormValues = {};
    const add = (key: string, value: FormDataEntryValue) => {
      const prev = values[key];
      if (prev === undefined) values[key] = value;
      else if (Array.isArray(prev)) prev.push(value);
      else values[key] = [prev, value];
    };
    let formData: FormData;
    let entries = 0;
    try {
      formData = new FormData(this.formEl);
      formData.forEach?.((value, key) => {
        entries++;
        add(key, value);
      });
    } catch {
      formData = new FormData();
    }
    if (entries === 0) {
      // mock-doc's form is not a real HTMLFormElement (its FormData is empty): read the
      // controls themselves, the way the browser would have.
      for (const el of this.controls()) {
        const name = this.nameOf(el);
        if (!name || (el as HTMLButtonElement).type === 'submit') continue;
        if (this.isCheckable(el)) {
          if (el.checked) add(name, String(el.value ?? 'on'));
        } else if (Array.isArray(el.value)) {
          for (const v of el.value) add(name, String(v));
        } else if (el.value !== undefined && el.value !== null) {
          add(name, String(el.value));
        }
      }
    }
    return { formData, values };
  }

  /** A native `name` property, or the attribute a custom element carries in its place. */
  private nameOf(el: Control): string | undefined {
    return el.name || el.getAttribute('name') || undefined;
  }

  private isCheckable(el: Control): boolean {
    const type = (el as HTMLInputElement).type;
    if (type === 'checkbox' || type === 'radio') return true;
    // Every native input has a `checked` property; only a custom element's says anything.
    return el.tagName.includes('-') && 'checked' in el;
  }

  private writeValue(el: Control, value: unknown) {
    if (this.isCheckable(el)) {
      const own = String(el.value ?? 'on');
      el.checked =
        value === true || String(value) === own || (Array.isArray(value) && value.includes(own));
    } else {
      el.value = value == null ? '' : value;
    }
  }

  private serialize(values: FormValues): string {
    return JSON.stringify(
      Object.entries(values)
        .map(([k, v]) => [k, Array.isArray(v) ? v.map(String) : String(v)])
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
    );
  }

  /**
   * Refreshes `dirty` and emits `emptyTortillaFormChange`. An edit emits only when the values
   * differ from the last emission — a control reporting one edit through several events
   * (native `input` then `change`, or a native event and its own) is one event; `force` is
   * for `setValues`, which always reports.
   */
  private syncDirty(name: string | undefined, force = false) {
    const { values } = this.readValues();
    const serialized = this.serialize(values);
    this.dirty = serialized !== this.initialValues;
    if (!force && serialized === this.lastEmitted) return;
    this.lastEmitted = serialized;
    this.emptyTortillaFormChange.emit({ name, values, dirty: this.dirty });
  }

  /** Two frames: past the frame in which the controls re-render what they were given. */
  private afterRender(fn: () => void) {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => requestAnimationFrame(fn));
    } else fn();
  }

  private afterReset() {
    this.unmarkAll();
    this.errors = [];
    this.summaryFocused = false;
    this.announceSeq++;
    this.submitted = false;
    this.touched.clear();
    this.dirty = false;
    for (const el of [...this.serverErrors.keys()]) this.dropServerError(el);
    // reset() and the native reset event it fires share one settle.
    if (this.resetting) return;
    this.resetting = true;
    this.pendingEdits.clear();
    // The reset values are the new clean state, read once the controls have applied them:
    // a reset button's `reset` event fires before the controls' formResetCallbacks, and
    // what a composed control restores by rendering (a checkbox's input, a switch's hidden
    // input) lands in a later frame.
    this.afterRender(() => {
      this.initialValues = this.serialize(this.readValues().values);
      this.lastEmitted = this.initialValues;
      this.dirty = false;
      this.resetting = false;
    });
  }

  // --- Validation ---

  /**
   * Asks the form. `checkValidity()` fires `invalid` at every failing control — native or
   * form-associated custom element — and that event is the one place both kinds report.
   * `only` narrows the report to some controls (the touched ones, before a submit).
   *
   * `live` is a re-check while editing: a control still failing keeps the entry it had, so
   * the summary changes only when the set of failing controls does (a message that quotes
   * the typed text would otherwise be re-announced on every key).
   *
   * `announce: 'quiet'` is a failure whose focus move to the summary reads it: the announcer
   * says nothing, and anything it was still waiting to say is dropped.
   */
  private check(
    only?: (el: Control) => boolean,
    live = false,
    announce: 'say' | 'quiet' = 'say',
  ): FormError[] {
    const form = this.formEl;
    if (!form) return [];
    // The marks off first: the form asks each control for its own validity, not the mark's.
    this.unmarkAll();
    const invalid = new Set<HTMLElement>();
    const onInvalid = (e: Event) => {
      e.preventDefault(); // no native bubbles: the summary is the UI
      invalid.add(e.target as HTMLElement);
    };
    form.addEventListener('invalid', onInvalid, true);
    form.checkValidity();
    form.removeEventListener('invalid', onInvalid, true);
    // Document order, not report order. A composed control's host and its own inner input
    // can both fail; the host comes first and carries the name, the label and the
    // consumer's message, so the inner one is dropped — one entry per control.
    const failing = this.controls().filter((el) => invalid.has(el) && (!only || only(el)));
    const previous = new Map((this.errors ?? []).map((e) => [e.element, e]));
    const errors = failing
      .filter((el) => !failing.some((other) => other !== el && other.contains(el)))
      .map((el) => (live && previous.get(el)) || this.describe(el));
    const same =
      live &&
      errors.length === (this.errors ?? []).length &&
      errors.every((e, i) => e === this.errors[i]);
    if (!same) {
      this.errors = errors;
      if (!errors.length) this.summaryFocused = false;
      if (errors.length && (this.summary ?? true) && announce === 'say')
        this.announceSummary(!live);
      else this.announceSeq++;
    }
    this.markAll(errors);
    return errors;
  }

  // --- Marks: every listed control says it is invalid, with its message ---

  /** The id of an entry's message in the summary, which a native control is described by. */
  private messageId(el: HTMLElement): string {
    return `${el.id}-form-error`;
  }

  private markAll(errors: FormError[]) {
    for (const error of errors) {
      const el = error.element as Control;
      if (this.serverErrors.has(el) || this.marks.has(el)) continue;
      if ('invalid' in el) {
        // Already invalid of the consumer's own: it shows its own error.
        if (el.invalid) continue;
        this.marks.set(el, {
          invalid: el.invalid,
          errorText: el.errorText,
          errorLive: el.errorLive,
        });
        el.invalid = true;
        el.errorText = error.message;
        // Silent: the summary reads the messages, once.
        if ('errorLive' in el) el.errorLive = 'off';
        syncControlValidity(el);
      } else {
        const describedby = el.getAttribute('aria-describedby');
        this.marks.set(el, { ariaInvalid: el.getAttribute('aria-invalid'), describedby });
        el.setAttribute('aria-invalid', 'true');
        if (this.summary ?? true) {
          const id = this.messageId(el);
          const ids = (describedby ?? '').split(/\s+/).filter(Boolean);
          if (!ids.includes(id)) el.setAttribute('aria-describedby', [...ids, id].join(' '));
        }
      }
    }
  }

  /** Every mark off, with what each control had before put back. */
  private unmarkAll() {
    for (const [el, before] of this.marks) {
      if ('invalid' in el) {
        el.invalid = before.invalid;
        el.errorText = before.errorText;
        if ('errorLive' in el) el.errorLive = before.errorLive;
        syncControlValidity(el);
      } else {
        if (before.ariaInvalid === null || before.ariaInvalid === undefined)
          el.removeAttribute('aria-invalid');
        else el.setAttribute('aria-invalid', before.ariaInvalid);
        const id = this.messageId(el);
        const ids = (el.getAttribute('aria-describedby') ?? '')
          .split(/\s+/)
          .filter((t) => t && t !== id);
        if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
        else el.removeAttribute('aria-describedby');
      }
    }
    this.marks.clear();
  }

  // --- The summary read aloud ---

  /**
   * Reads the summary once it has rendered and any focus move has happened: two frames, past
   * the frame that renders it and focuses the first invalid control. `urgent` is a submit,
   * `validate()` or `setErrors` (at `summaryLive`); otherwise a re-check while editing, polite.
   */
  private announceSummary(urgent: boolean) {
    const seq = ++this.announceSeq;
    this.afterRender(() => {
      if (seq !== this.announceSeq) return;
      const errors = this.errors ?? [];
      if (!errors.length) return;
      const live = liveMode(this.summaryLive, 'assertive');
      this.announcer.announce(
        this.summaryParts(),
        urgent ? live : live === 'off' ? 'off' : 'polite',
      );
    });
  }

  /** The heading as shown — the `summary-heading` slot's content or `summaryLabel` — rendered. */
  private summaryHeadingText(): string {
    const shown = contentText(this.summaryEl?.querySelector('[data-part="summary-heading"]'));
    return (
      shown ||
      formatCount(
        this.summaryLabel ?? {
          one: '{count} field needs attention',
          other: '{count} fields need attention',
        },
        (this.errors ?? []).length,
        resolveLocale(this.host, this.locale),
      )
    );
  }

  private describe(el: Control): FormError {
    if (!el.id) el.id = uniqueId('empty-tortilla-form-control');
    // An inner input failing on its own: its host (the library control) owns the label.
    const owner = this.controlOf(el);
    const label =
      el.label ||
      (owner && owner !== el ? owner.label : undefined) ||
      // The property as well as the attribute: text-field moves its aria-label off the host
      // onto its input and keeps it as the `ariaLabel` prop.
      el.ariaLabel ||
      el.getAttribute('aria-label') ||
      this.labelText(el.labels?.[0]) ||
      el.getAttribute('placeholder') ||
      this.nameOf(el) ||
      el.id;
    // A control given no message reports the generic one: the form's own `invalidLabel`
    // (translatable here) stands in for it.
    const own = el.validationMessage === GENERIC_INVALID_MESSAGE ? '' : el.validationMessage;
    // A server error is the message, even before the control has re-validated with it.
    const server = this.serverErrors.has(el) ? el.errorText : undefined;
    const message =
      server ||
      own ||
      el.errorText ||
      el.getAttribute('data-error') ||
      (this.invalidLabel ?? 'This field is invalid');
    return { name: this.nameOf(el), label, message, element: el };
  }

  /** A `<label>`'s text without its `aria-hidden` parts (the required marker, an icon). */
  private labelText(label: HTMLLabelElement | undefined): string | undefined {
    if (!label) return undefined;
    const copy = label.cloneNode(true) as HTMLElement;
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    return copy.textContent?.trim() || undefined;
  }

  private putServerError(el: Control, message: string) {
    const before = this.serverErrors.get(el);
    this.serverErrors.set(el, {
      invalid: before ? before.invalid : el.invalid,
      errorText: before ? before.errorText : el.errorText,
      errorLive: before ? before.errorLive : el.errorLive,
      at: ++this.editSeq,
    });
    if ('invalid' in el) {
      // One of the library's controls: its own error line shows the message too — silently,
      // as the summary already announces it (once, not twice).
      el.invalid = true;
      el.errorText = message;
      if ('errorLive' in el) el.errorLive = 'off';
    } else {
      el.setCustomValidity?.(message);
    }
  }

  private dropServerError(el: Control) {
    const before = this.serverErrors.get(el);
    if (!before) return;
    this.serverErrors.delete(el);
    if ('invalid' in el) {
      el.invalid = before.invalid;
      el.errorText = before.errorText;
      if ('errorLive' in el) el.errorLive = before.errorLive;
    } else {
      el.setCustomValidity?.('');
    }
  }

  /**
   * Whether a failed submit moves focus to the summary (and so is read by that focus, not the
   * announcer): the default, unless `focusFirstInvalid` asks for the control or there is no
   * summary to focus.
   */
  private focusesSummary(): boolean {
    return (this.summary ?? true) && !(this.focusFirstInvalid ?? false);
  }

  private focusAfterFailure(errors: FormError[]) {
    // After the render that shows the summary, so the summary exists to be focused.
    const focusInvalid = () => {
      const summary = this.summaryEl;
      if (!this.focusesSummary() || !summary) {
        focusControl(errors[0].element);
        return;
      }
      if (document.activeElement === summary) {
        // Already on it: focusing it again announces nothing, so the announcer reads it.
        this.announceSummary(true);
        return;
      }
      // The whole summary as its name before focus lands, so the focus announcement is all of it.
      this.nameSummary(true);
      summary.focus();
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(focusInvalid);
    else focusInvalid();
  }

  /**
   * The summary's name: the whole summary while it has focus — the heading and every entry, in
   * one hidden text joined as the announcer joins them (`joinParts`: a pause between the heading
   * and each entry) — and the heading otherwise. Set on the element as well as in state, so it
   * is in place before the focus that reads it.
   */
  private nameSummary(whole: boolean) {
    this.summaryFocused = whole;
    // Never rendered by the template (its children are this method's), so a render leaves it.
    // Left as it is when focus goes: hidden and no longer referenced, it is read by nothing.
    if (whole && this.nameEl) this.nameEl.textContent = joinParts(this.summaryParts());
    this.summaryEl?.setAttribute('aria-labelledby', this.summaryLabelledby(whole));
    const owned = this.summaryOwned(whole);
    if (owned) this.contentOwnerEl?.setAttribute('aria-owns', owned);
    else this.contentOwnerEl?.removeAttribute('aria-owns');
  }

  /**
   * What the element after the summary owns in the accessibility tree: the summary's heading
   * and list while the summary has focus (its name says them, see "How the summary is read").
   */
  private summaryOwned(whole: boolean): string | undefined {
    return whole ? `${this.headingId} ${this.listId}` : undefined;
  }

  private summaryLabelledby(whole: boolean): string {
    return whole ? this.nameId : this.headingId;
  }

  /** The summary as it is read: its heading as shown, then each entry as its link reads. */
  private summaryParts(): string[] {
    return [
      this.summaryHeadingText(),
      ...(this.errors ?? []).map((e) => `${e.label}: ${e.message}`),
    ];
  }

  /** Focus left the summary itself (for one of its links, or anywhere): its name is the heading again. */
  private handleSummaryFocusOut = (e: FocusEvent) => {
    if (e.target !== this.summaryEl || !this.summaryFocused) return;
    this.nameSummary(false);
  };

  /**
   * The control an event inside the form belongs to. A form-associated custom element and
   * its own inner `<input>` are both in `form.elements`; the host comes first in document
   * order and is the one that carries the name, the props and the server error.
   */
  private controlOf(target: EventTarget | null): Control | undefined {
    const node = target as HTMLElement | null;
    if (!node) return undefined;
    return this.controls().find((c) => c === node || c.contains(node));
  }

  private handleSubmit = (e: Event) => {
    const form = this.formEl;
    if (!form) return;
    this.submitted = true;
    const errors = this.check(undefined, false, this.focusesSummary() ? 'quiet' : 'say');
    if (errors.length) {
      e.preventDefault();
      this.emptyTortillaFormInvalid.emit({ errors });
      this.focusAfterFailure(errors);
      return;
    }
    if (!(this.nativeSubmit ?? false)) e.preventDefault();
    this.emptyTortillaFormSubmit.emit(this.readValues());
    if ((this.resetOnSubmit ?? false) && !(this.nativeSubmit ?? false)) void this.reset();
  };

  /**
   * Every edit: a server error on the edited control is spent, the summary follows the fix
   * once a submit has failed (or the control is touched, with `validateOn="input"`), and the
   * dirty state and `emptyTortillaFormChange` are refreshed.
   */
  /**
   * Whether a control reporting `invalid` belongs to one the user has touched. The browser
   * fires the event at a composed field's own inner input as well as at its host, and the
   * host is what was touched.
   */
  private isTouched = (el: Control): boolean => {
    for (const t of this.touched) if (t === el || t.contains(el)) return true;
    return false;
  };

  /**
   * A native `input`/`change` is read at once — the value is already in the DOM. A library
   * control's own `…Input`/`…Change` (`CONTROL_EDIT_EVENTS`) is read once per frame, after the
   * control has rendered (a switch's hidden input only changes on render). Either way one
   * edit emits one `emptyTortillaFormChange` (see `syncDirty`).
   */
  private handleNativeEdit = (e: Event) => {
    if (this.resetting) return;
    this.liveCheck(this.controlOf(e.target), ++this.editSeq);
  };

  private handleControlEdit = (e: Event) => {
    if (this.resetting) return;
    this.pendingEdits.set(this.controlOf(e.target), ++this.editSeq);
    if (typeof requestAnimationFrame !== 'function') {
      this.flushEdits();
      return;
    }
    if (this.editFrame === undefined) {
      this.editFrame = requestAnimationFrame(() => {
        this.editFrame = requestAnimationFrame(() => this.flushEdits());
      });
    }
  };

  private flushEdits() {
    this.editFrame = undefined;
    const edits = [...this.pendingEdits];
    this.pendingEdits.clear();
    if (this.resetting) return;
    for (const [control, at] of edits) this.liveCheck(control, at);
  }

  private liveCheck(control: Control | undefined, at: number) {
    const serverError = control ? this.serverErrors.get(control) : undefined;
    if (control && serverError && at > serverError.at) this.dropServerError(control);
    if (this.submitted) {
      if ((this.errors ?? []).length || this.serverErrors.size) this.check(undefined, true);
    } else if ((this.validateOn ?? 'submit') !== 'submit') {
      // `input` touches the control being typed in; `blur` only re-checks the ones already
      // left, so a fix shows as it is typed but an untouched control stays quiet.
      if ((this.validateOn ?? 'submit') === 'input' && control) this.touched.add(control);
      if (this.touched.size) this.check(this.isTouched, true);
    }
    this.syncDirty(control ? this.nameOf(control) : undefined);
  }

  private handleFocusOut = (e: FocusEvent) => {
    if (this.submitted || (this.validateOn ?? 'submit') !== 'blur') return;
    const control = this.controlOf(e.target);
    if (!control) return;
    this.touched.add(control);
    this.check(this.isTouched, true);
  };

  private handleReset = () => this.afterReset();

  private handleSummaryLink = (e: Event, error: FormError) => {
    e.preventDefault();
    focusControl(error.element);
  };

  render() {
    const busy = this.busy ?? false;
    // Inline fallback: a @State default is dropped on newSpecPage's first pass.
    const errors = this.errors ?? [];
    const showSummary = (this.summary ?? true) && errors.length > 0;
    const heading = formatCount(
      this.summaryLabel ?? {
        one: '{count} field needs attention',
        other: '{count} fields need attention',
      },
      errors.length,
      resolveLocale(this.host, this.locale),
    );
    return (
      <div
        data-empty-tortilla-component-name="form"
        data-state={busy ? 'busy' : errors.length ? 'invalid' : 'default'}
        data-dirty={this.dirty ? 'true' : undefined}
        class={this.outerClass}
      >
        <div data-part="summary-status" style={SR_ONLY_STYLE} ref={this.announcer.attach} />
        <form
          data-part="form"
          // The summary is the validation UI; the browser's bubbles would double it.
          noValidate
          ref={(el) => (this.formEl = el)}
          onSubmit={this.handleSubmit}
          onReset={this.handleReset}
          onInput={this.handleNativeEdit}
          onChange={this.handleNativeEdit}
          onFocusout={this.handleFocusOut}
        >
          {/*
            Not a live region: a failed submit focuses it, and its name is then the whole
            summary; otherwise the announcer beside the form reads it (see the class doc).
          */}
          <div
            data-part="summary"
            class={this.summaryClass}
            role="group"
            aria-labelledby={this.summaryLabelledby(this.summaryFocused && showSummary)}
            tabIndex={-1}
            hidden={!showSummary}
            ref={(el) => (this.summaryEl = el)}
            onFocusout={this.handleSummaryFocusOut}
          >
            {/* Its name while it has focus (`nameSummary`): hidden, never met while browsing. */}
            <span id={this.nameId} hidden ref={(el) => (this.nameEl = el)} />
            {showSummary && (
              <div data-part="summary-heading" id={this.headingId} class={this.summaryHeadingClass}>
                <slot name="summary-heading">{heading}</slot>
              </div>
            )}
            {showSummary && (
              <ul data-part="summary-list" id={this.listId} class={this.summaryListClass}>
                {errors.map((error) => (
                  <li key={error.element.id}>
                    <a
                      data-part="summary-link"
                      class={this.summaryLinkClass}
                      href={`#${error.element.id}`}
                      onClick={(e) => this.handleSummaryLink(e, error)}
                    >
                      {error.label}: {/* A native control marked invalid is described by this. */}
                      <span id={this.messageId(error.element)}>{error.message}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {/* The summary's content while the summary has focus, for assistive technology only. */}
          <div
            style={SR_ONLY_STYLE}
            aria-owns={this.summaryOwned(this.summaryFocused && showSummary)}
            ref={(el) => (this.contentOwnerEl = el)}
          />
          <empty-tortilla-block-ui
            live={this.busyLive}
            blocked={busy}
            label={this.busyLabel ?? 'Submitting'}
            contentClass={this.contentClass}
            overlayClass={this.overlayClass}
            spinnerClass={this.spinnerClass}
          >
            <fieldset data-part="fields" disabled={this.disabled ?? false} style={FIELDSET_RESET}>
              <slot />
            </fieldset>
            {/* Same name: the polyfill relocates by the content's own `slot` attribute. */}
            <slot name="overlay" slot="overlay" />
          </empty-tortilla-block-ui>
        </form>
      </div>
    );
  }
}
