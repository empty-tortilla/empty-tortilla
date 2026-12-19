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
import { fillTemplate, formatCount, type CountTemplate } from '../../../utils/format';
import {
  booleanAttribute,
  NO_FORM,
  adoptHostAria,
  commitChange,
  controlState,
  describedBy,
  formControl,
  hasHelper,
  joinIds,
  watchHostWrites,
  type ControlValidity,
} from '../../../utils/form-control';
import { logicalArrowKey } from '../../../utils/direction';
import { getActiveElement, isRendered } from '../../../utils/focusable';
import { resolveLocale } from '../../../utils/locale';
import { formatNumber } from '../../../utils/number-format';
import { toList } from '../../../utils/prop-value';
import { SrStatus, nextAnnouncement } from '../../../utils/sr-status';
import { COMMIT_SETTLE_MS } from '../../../utils/announcer';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import { hasSlotContent } from '../../../utils/slots';
import { uniqueId } from '../../../utils/id';
import { hasModifier, isComposing } from '../../../utils/keys';
import { type LiveMode } from '../../../utils/live';
import { CloseIcon } from '../../../utils/icons';

/** Why a tag was not added — the `emptyTortillaTagInputReject` detail's `reason`. */
export type TagRejectReason = 'duplicate' | 'invalid' | 'max';

/** The `emptyTortillaTagInputReject` detail. */
export interface TagRejectDetail {
  tag: string;
  reason: TagRejectReason;
  message?: string;
}

/** The `emptyTortillaTagInputEdit` detail. */
export interface TagEditDetail {
  index: number;
  from: string;
  to: string;
}

/** Accepts (`true`), refuses (`false`) or refuses with a message (a string) a tag. */
export type TagValidator = (tag: string, tags: string[]) => boolean | string;

const DEFAULT_MAX_TAGS: CountTemplate = { one: 'Up to {max} tag', other: 'Up to {max} tags' };
const DEFAULT_HINT = 'Arrow back from the start of the field to reach the tags';
/** How many frames focus waits for a tag that is new on the page to draw itself (see `_handToTag`). */
const HAND_OVER_FRAMES = 30;
const DEFAULT_SUMMARY: CountTemplate = {
  one: '{count} tag: {tags}',
  other: '{count} tags: {tags}',
};

/**
 * A key per tag that the removal of another tag leaves as it was: its text, and which tag of
 * that text it is (two tags share a text only with `allowDuplicates`). A tag keeps its element
 * while its key stands, so focus put on a neighbour before the render that takes a tag away
 * is still there after it. An index in the key would give every later tag a new element.
 */
function tagKeys(tags: string[]): string[] {
  const seen = new Map<string, number>();
  return tags.map((tag) => {
    const nth = seen.get(tag) ?? 0;
    seen.set(tag, nth + 1);
    return `${nth}-${tag}`;
  });
}

/** `tags` as a list in `locale` ("red, blue and green"), or comma-joined without Intl.ListFormat. */
function listText(tags: string[], locale: string): string {
  const ListFormat = (
    Intl as unknown as {
      ListFormat?: new (l: string, o: object) => { format(v: string[]): string };
    }
  ).ListFormat;
  if (!ListFormat) return tags.join(', ');
  try {
    return new ListFormat(locale, { type: 'conjunction' }).format(tags);
  } catch {
    return tags.join(', ');
  }
}

/**
 * `empty-tortilla-tag-input` — multi-value tag (chip) input.
 *
 * Type into the field and press Enter, Tab, or a delimiter character to create a tag.
 * Press Backspace on an empty input to remove the last tag.
 *
 * ## Keyboard between tags
 * The tags are a grid (`role="grid"`, the `tags` part, named by `tagsLabel`: "Skills tags"),
 * the model of React Aria's TagGroup: each tag is a row (the `tag` part) holding two cells, its
 * text (`tag-text`, the cell focus goes to) and its remove button. The input is the field's one
 * Tab stop and stays outside the grid; no tag cell and no remove button is in the Tab order.
 * While there are tags the `tags-wrapper` takes focus too (`tabindex="-1"`, so never by Tab)
 * and hands it to the input at once, for a reader that moves focus itself to whatever takes it
 * after its reading cursor (NVDA's Tab in browse mode): the first such thing in the field is
 * then the box, and so the input, not a tag, and not the grid, which Firefox reports as
 * focusable and which has no box to focus.
 * With the caret at the start of the input, ArrowLeft moves focus onto the last tag; on a tag,
 * ArrowLeft/ArrowRight (and ArrowUp/ArrowDown, a reader's row keys) move between tags,
 * ArrowRight past the last returns to the input, Home and End jump to the first and the last
 * tag, Escape goes back to the input, Backspace removes the tag and focuses the one before it
 * (else the one after), Delete removes it and focuses the one after (else the one before), and
 * focus goes back to the input once no tag is left. The arrows
 * follow the reading direction (swapped under RTL). With `editable`, Enter or F2 (or a
 * double-click) turns the tag into an inline input, a grid cell's edit mode: Enter commits,
 * Escape cancels, an empty commit removes the tag. Focus is never on nothing on the way: a
 * removed tag's neighbour takes it before the tag leaves the page, and a tag and its editor are
 * both on the page (the one on its way out out of sight) until focus has gone from the one to
 * the other. Each tag cell is described by one
 * hidden hint per field (`tagHintText`, or `editableTagHintText` with `editable`) that names
 * those keys.
 *
 * Why a grid: a focus target with no widget role (the role-less `<span tabindex="-1">` this
 * once was) makes NVDA, JAWS and Orca leave focus mode as focus lands on it, so the next arrow
 * moves the reader's own cursor and Delete removes nothing. Every desktop reader keeps its keys
 * in focus mode on a grid's cells (NVDA, JAWS and Orca switch to it for a grid descendant), so
 * the arrows and Delete reach the field; VoiceOver and the touch readers read each cell, and
 * the remove buttons stay in the tree for a swipe or a double-tap, which is their way to remove
 * a tag. The grid's wrapper, the rows and the remove cells are `display: contents`, so the
 * pills and the input stay the tags-wrapper's flex items (the layout before the grid); the
 * roles stay in the accessibility tree, as the tabs' `tablist` does on overflow-list's
 * `display: contents` items. A read-only field's grid is `aria-readonly` (its rows have no
 * remove cell), a disabled one's `aria-disabled`.
 *
 * At `maxTags` the input stays enabled and focused — it is the field's one Tab stop, and the
 * way to the tags — but a further tag is refused (`reason: 'max'`, announced as
 * `maxTagsText`). A refused Tab does not hold focus: the text stays in the input and focus
 * moves on. A refused edit is reopened by Enter, but cancelled (the tag keeps its text) when
 * the editor loses focus.
 *
 * ## Paste, duplicates and validation
 * Pasting text that holds a delimiter or a line break adds one tag per piece (`addOnPaste`).
 * Duplicates are refused unless `allowDuplicates` is set, and `validate` can refuse any tag —
 * return `false` or a message. A refused tag stays in the input, fires
 * `emptyTortillaTagInputReject` and is announced (`duplicateTagText`, the validator's message, or
 * `invalidTagText`). Removals are announced too (`tagRemovedText`).
 *
 * ## Value and form
 * `value` is the list of tags (`string[]`; in HTML a comma list or a JSON array,
 * `value="red,blue"`). Adding, removing or editing a tag updates it and fires
 * `emptyTortillaTagInputChange` with the new list, which is cancelable: `preventDefault()`
 * puts the previous tags back (and then no Add, Remove or Edit fires). Writing `value` from
 * script, even with the list it already holds, always updates the tags and fires nothing; so
 * do `addTag()`, `removeTag()` and `clearTags()`. `defaultValue` is the start list when `value`
 * is unset and what a form reset returns to (without one, the tags the field loaded with); a
 * reset fires Change once when the tags changed.
 *
 * The host takes part in its form: it submits one entry per tag under `name` (no tags, no
 * entry), follows `form="id"`, resets, is restored by the browser, and is disabled by a
 * `<fieldset disabled>`. A read-only field is submitted but never invalid. Enter with text in
 * the input adds a tag; Enter in an empty input fires `emptyTortillaTagInputSubmit` with the
 * tags and then submits the form, unless that event was prevented. A `<label for>` pointing
 * at the host names the input and focuses it.
 *
 * The input is described by a summary of the tags already in it (`tagsSummaryText`) and how
 * to reach them (`inputHintText`); an added tag is announced (`tagAddedText`).
 *
 * ## Required
 * With `required` and no tags the field fails constraint validation with `valueMissing`: a
 * native submit is blocked, focuses the text input and shows `requiredMessage` (`errorText`,
 * when set, is the message for every failure).
 *
 * ## Slots
 * - `label` — label text; falls back to the `label` prop
 * - `helper` — helper text; falls back to the `helperText` prop
 * - `error` — error message; falls back to `errorText` (rendered when `invalid`)
 *
 * ## Composition
 * Each tag's pill is an `empty-tortilla-chip` rather than hand-rolled markup. `tagClass` is
 * forwarded to the chip's `outerClass`; in CSS the visible pill is the chip's own root, so
 * target `[data-part="tag"] [data-empty-tortilla-component-name="chip"]`. The remove button is
 * the tag input's own (the chip's has no grid cell to sit in), inside the pill where the
 * chip's sat, with the same `close-button` part and `tagRemoveClass`. The chip host is the
 * row and is `display: contents`, so it stays out of the layout and the pill remains the flex
 * item of `[data-part="tags-wrapper"]`, exactly as before.
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="..."]` selectors
 * - **State CSS**: `[data-state="focused"]`, `[data-state="invalid"]`, `[data-state="disabled"]`
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="tag-input"]` or the `empty-tortilla-tag-input` tag.
 * @part tags-wrapper - `<div>` holding tags + text input (`tabindex="-1"` while there are tags: focus on it goes to the input)
 * @part tags - The `role="grid"` `<div>` around the tags (`display: contents`; only while there are tags)
 * @part tag - Each tag — an `empty-tortilla-chip` host element, a `role="row"` of the grid
 * @part tag-text - Text `<span>` slotted into the chip: the tag's `role="gridcell"`, the one focus goes to
 * @part tag-remove-cell - The `role="gridcell"` `<span>` around the remove button (`display: contents`)
 * @part close-button - Remove `<button>`, inside the pill (was `tag-remove` before the chip composition)
 * @part input - The text `<input>` element
 * @part tag-edit-input - The inline `<input>` that replaces a tag while it is edited (`editable`)
 * @part tag-hint - Hidden key hint (`hidden`): read only as the description of every tag (`tagHintText`)
 * @part tags-summary - Hidden summary of the tags (`hidden`): read only as the input's description
 * @part announcer - Visually hidden live region for additions, removals and refused tags
 * @part helper - Helper text `<span>` (rendered by the composed field)
 * @part error - Error message `<span>` (rendered by the composed field)
 *
 * The label, helper and error chrome is `empty-tortilla-field`, one level deeper — its `control`
 * part wraps the control markup, and the label's own parts (`start`/`end`/`required-indicator`)
 * sit inside `empty-tortilla-tag-input empty-tortilla-field empty-tortilla-label`.
 */
@Component({
  tag: 'empty-tortilla-tag-input',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaTagInput {
  @Element() host!: HTMLElement;

  private _id!: string;
  /** The tags the field loaded with: the reset target when there is no `defaultValue`. */
  private _loadedValue?: string[];
  private _inputEl: HTMLInputElement | null = null;

  private fc = formControl({
    name: () => this.name,
    // One entry per tag; no tags, no entry (as a multiple select with nothing chosen).
    value: () => this._tags,
    anchor: () => this._inputEl,
    validity: () => this._ownValidity(),
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: (entries) => {
      this.value = [...entries];
    },
  });

  // --- Content ---

  /** Label text (use `label` slot for rich content). */
  @Prop() label?: string;

  /** Helper text shown below the field. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. */
  @Prop() errorText?: string;

  /** Placeholder shown when there are no tags and the input is empty. */
  @Prop() placeholder?: string;

  /** Accessible name of each tag's remove button; `{tag}` is the tag's text. */
  @Prop() removeTagLabel: string = 'Remove {tag}';

  /**
   * Accessible name of the inline editor (`editable`); `{label}` is the field's `label` prop,
   * `{tag}` the tag's text. Without a `label` prop the editor is named by the tag's text alone.
   */
  @Prop() editTagLabel: string = '{label}: {tag}';

  /**
   * Accessible name of the grid that holds the tags; `{label}` is the field's label (its
   * `label` prop, else its `aria-label`, else the text of the elements that name it).
   */
  @Prop() tagsLabel: string = '{label} tags';

  /** Description of every tag's keys when the tags are not `editable`. */
  @Prop() tagHintText: string = 'Delete or Backspace removes the tag';

  /** Description of every tag's keys with `editable`. */
  @Prop() editableTagHintText: string = 'Enter or F2 edits the tag; Delete or Backspace removes it';

  // --- Value ---

  /**
   * The tags. A user edit updates it; writing it always updates the tags, even with the list
   * they already hold. In HTML: a comma list or a JSON array.
   */
  @Prop({ mutable: true }) value?: string[] | string;

  /** The start tags when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string[] | string;

  // --- Config ---

  /**
   * Characters that trigger tag creation (each char is a separate delimiter).
   * Defaults to `','`.
   */
  @Prop() delimiter: string = ',';

  /** Whether Tab commits the current input as a tag. Defaults to `true`. */
  @Prop() addOnTab: boolean = true;

  /** Whether blurring the input commits any pending text as a tag. Defaults to `true`. */
  @Prop() addOnBlur: boolean = true;

  /** Maximum number of tags allowed. No limit when unset. */
  @Prop() maxTags?: number;

  /** Whether pasted text holding delimiters or line breaks becomes one tag per piece. */
  @Prop() addOnPaste: boolean = true;

  /** `attr="false"` turns each of these off, as on any other component (`booleanAttribute`). */
  @AttrDeserialize('addOnTab')
  @AttrDeserialize('addOnBlur')
  @AttrDeserialize('addOnPaste')
  readBooleanAttribute(value: string | null): boolean {
    return booleanAttribute(value);
  }

  /** Whether the same tag may be added more than once. */
  @Prop() allowDuplicates: boolean = false;

  /**
   * Whether a tag can be edited in place: Enter or F2 on a focused tag, or a double-click,
   * turns it into an input.
   */
  @Prop() editable: boolean = false;

  /**
   * Accepts or refuses a tag before it is added (or an edit before it is committed). Return
   * `true` to accept, `false` to refuse, or a string — the refusal message, announced.
   */
  @Prop() validate?: TagValidator;

  // --- Announcements ---

  /** Announced when the user adds a tag; `{tag}` is its text. */
  @Prop() tagAddedText: string = '{tag} added';

  /** Announced when a tag is removed; `{tag}` is its text. */
  @Prop() tagRemovedText: string = '{tag} removed';

  /**
   * Hidden summary describing the input while it holds tags: a string or one per plural form
   * (`{ one, other }`; a JSON attribute in HTML). `{count}` is the number of tags, `{tags}` the
   * tags as a list.
   */
  @Prop() tagsSummaryText: CountTemplate = DEFAULT_SUMMARY;

  /** Hidden hint describing the input while it holds tags: the key that reaches them. */
  @Prop() inputHintText: string = DEFAULT_HINT;

  /** Announced when a duplicate is refused; `{tag}` is its text. */
  @Prop() duplicateTagText: string = '{tag} is already added';

  /** Announced when `validate` returns `false`; `{tag}` is its text. */
  @Prop() invalidTagText: string = '{tag} is not valid';

  /**
   * Announced when a tag is refused at `maxTags`: a string or one per plural form
   * (`{ one, other }`); `{max}` is the limit, in `locale`.
   */
  @Prop() maxTagsText: CountTemplate = DEFAULT_MAX_TAGS;

  /** BCP 47 locale for the numbers and lists in announcements; the closest `lang` when unset. */
  @Prop() locale?: string;

  // --- State ---

  /** Disables the field and all remove buttons. */
  @Prop({ reflect: true }) disabled?: boolean;
  /**
   * Locks the value without switching the control off: it stays focusable, tabbable
   * and selectable, and is announced read-only rather than disabled. Inherited from
   * an ancestor `empty-tortilla-fieldset` with `readonly` set.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /** Marks the field as invalid, showing the error message. */
  @Prop({ reflect: true }) invalid?: boolean;

  /**
   * At least one tag is required: the label shows the required marker, the input is
   * `aria-required`, and with no tags the field fails constraint validation with
   * `valueMissing` (a native submit focuses the input and shows `requiredMessage`).
   */
  @Prop({ reflect: true }) required?: boolean;

  /**
   * Validation message while `required` and there are no tags, when no `errorText` is set
   * (an `errorText` is the message for every failure).
   */
  @Prop() requiredMessage: string = 'Add at least one tag';

  /**
   * The name the tags are submitted under, one entry per tag. Works as an attribute or a
   * property.
   */
  @Prop() name?: string;

  // --- ARIA ---

  /** Overrides the auto-generated `id` used to link label and input. */
  @Prop() inputId?: string;

  /** Extra ids for the input's `aria-describedby`, after the helper and error ids. */
  @Prop() ariaDescribedby?: string;

  /** Accessible name of the input when there is no visible label. Rendered on the input. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the input. Rendered on the input. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<label>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the tags-wrapper `<div>`. */
  @Prop() tagsWrapperClass?: string;

  /** CSS class(es) on each tag `<span>`. */
  @Prop() tagClass?: string;

  /** CSS class(es) on each tag remove `<button>`. */
  @Prop() tagRemoveClass?: string;

  /** CSS class(es) on the text `<input>`. */
  @Prop() inputClass?: string;

  /** CSS class(es) on the inline input of a tag being edited (`editable`). */
  @Prop() tagEditInputClass?: string;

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

  /**
   * Fires when the user adds, removes or edits a tag, with the new list. Cancelable:
   * `preventDefault()` puts the previous tags back. Also fires once after a form reset that
   * changed the tags.
   */
  @Event({ cancelable: true }) emptyTortillaTagInputChange!: EventEmitter<string[]>;

  /** Fires after the user added a tag (and Change was not prevented), with the tag. */
  @Event() emptyTortillaTagInputAdd!: EventEmitter<string>;

  /** Fires after the user removed a tag (and Change was not prevented), with the tag. */
  @Event() emptyTortillaTagInputRemove!: EventEmitter<string>;

  /** Fires when a tag is refused — a duplicate, refused by `validate`, or past `maxTags`. */
  @Event() emptyTortillaTagInputReject!: EventEmitter<TagRejectDetail>;

  /** Fires after the user committed an edited tag with new text. */
  @Event() emptyTortillaTagInputEdit!: EventEmitter<TagEditDetail>;

  /**
   * Fires on Enter in an empty input, with the tags. The form is then submitted, unless this
   * event is prevented.
   */
  @Event({ cancelable: true }) emptyTortillaTagInputSubmit!: EventEmitter<string[]>;

  /** Fires when the input gains focus. */
  @Event() emptyTortillaTagInputFocus!: EventEmitter<FocusEvent>;

  /** Fires when the input loses focus. */
  @Event() emptyTortillaTagInputBlur!: EventEmitter<FocusEvent>;

  // --- Internal state ---

  @State() private _tags: string[] = [];
  @State() private _inputValue: string = '';
  @State() private _focused: boolean = false;
  /** Index of the tag being edited in place, or -1. */
  @State() private _editingIndex = -1;
  /**
   * The editor has just opened: its tag is still on the page, out of sight, holding focus
   * until the editor is there to take it. The next render drops the tag (`_handToEditor`).
   */
  @State() private _openingEdit = false;
  /**
   * The same on the way out: the tag (by index, else -1) whose editor is still on the page,
   * out of sight, holding focus until its tag is back to take it.
   */
  @State() private _closingEdit = -1;
  @State() private _announcement = '';

  // --- Watchers ---

  /** The tags follow `value` (an array, a JSON array or a comma list). */
  @Watch('value')
  onValueChange() {
    this._readValue();
  }

  @Watch('invalid')
  @Watch('errorText')
  @Watch('required')
  @Watch('requiredMessage')
  _syncValidity() {
    this.fc.sync();
  }

  /** `value` onto the tags, and the form, at once. Idempotent: never writes `value`. */
  private _readValue() {
    const next = toList(this.value);
    if (next.length !== this._tags.length || next.some((t, i) => t !== this._tags[i])) {
      this._tags = next;
    }
    this.fc.sync();
  }

  private _ownValidity(): ControlValidity | undefined {
    if (this.invalid) return { flags: { customError: true }, message: this.errorText };
    if (this.required && !this._tags?.length) {
      return {
        flags: { valueMissing: true },
        message: this.errorText || (this.requiredMessage ?? 'Add at least one tag'),
      };
    }
    return undefined;
  }

  // --- Lifecycle ---

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-list write (a binding putting the old tags back) still reaches the tags.
    watchHostWrites(this.host, ['value'], () => this._readValue());
  }

  disconnectedCallback() {
    this.fc.disconnect();
    // reconnect: a removal's announcement still waiting is dropped with the field, and the
    // next one starts its own timer; nothing to wire again.
    clearTimeout(this._settleTimer);
    this._settleTimer = undefined;
  }

  componentWillLoad() {
    this._id = this._id ?? uniqueId('empty-tortilla-tag-input');
    if (this._loadedValue === undefined) {
      const initial = toList(this.value !== undefined ? this.value : this.defaultValue);
      this._tags = [...initial];
      this._loadedValue = [...initial];
      if (this.value === undefined) this.value = [...initial];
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
    this._inputEl = this.host.querySelector<HTMLInputElement>('[data-part="input"]');
    this.fc.sync();
    this._settleFocus();
  }

  /**
   * Back to `defaultValue` (else the loaded tags). A reset is not an edit, but a bound model
   * must hear it: Change fires when the tags changed, and cannot be prevented.
   */
  formResetCallback() {
    const next =
      this.defaultValue !== undefined ? toList(this.defaultValue) : [...(this._loadedValue ?? [])];
    const changed = next.length !== this._tags.length || next.some((t, i) => t !== this._tags[i]);
    this._writeTags(next);
    this._inputValue = '';
    if (this._inputEl) this._inputEl.value = '';
    if (changed) this.emptyTortillaTagInputChange.emit([...next]);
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

  // --- Public API ---

  /**
   * Add a tag from script, checked as a typed one is (duplicates, `maxTags`, `validate`).
   * Fires no event. Resolves whether it was added.
   */
  @Method()
  async addTag(tag: string): Promise<boolean> {
    const value = tag.trim();
    if (!value || this._refusal(value, this._tags, true)) return false;
    this._writeTags([...this._tags, value]);
    return true;
  }

  /** Remove a tag by value from script. Fires no event; no-op if the tag does not exist. */
  @Method()
  async removeTag(tag: string) {
    const index = this._tags.indexOf(tag);
    if (index >= 0) this._writeTags(this._tags.filter((_, i) => i !== index));
  }

  /** Remove all tags from script. Fires no event. */
  @Method()
  async clearTags() {
    this._writeTags([]);
  }

  /** Return the current tags array (snapshot). */
  @Method()
  async getTags(): Promise<string[]> {
    return [...this._tags];
  }

  /** Focuses the text input. */
  @Method()
  async setFocus(): Promise<void> {
    this._inputEl?.focus();
  }

  // --- Private ---

  /** Writes the tags and `value` (a programmatic or reset write: no event). */
  private _writeTags(tags: string[]) {
    this._tags = [...tags];
    this.value = [...tags];
    this.fc.sync();
  }

  /**
   * A user edit of the tags, through the cancelable Change: writes `next`, emits Change, and
   * puts the previous tags back when it is prevented. Returns whether the edit stood.
   */
  private _commitTags(next: string[]): boolean {
    const previous = [...this._tags];
    return commitChange(
      this.emptyTortillaTagInputChange,
      [...next],
      previous,
      (v) => this._writeTags(v),
      () => this.fc.sync(),
    );
  }

  /** An announcement waiting for the focus move it came with (see `_announce`). */
  private _settleTimer?: ReturnType<typeof setTimeout>;

  /**
   * Repeating the same phrase must still be read. `afterFocusMove`: the change also moves focus
   * (a tag removed from the tags, focus to its neighbour or the input). Every reader answers a
   * focus move by presenting the newly focused element, which drops a message written in the
   * same moment (Orca never said "b removed"), so the message is written `COMMIT_SETTLE_MS`
   * later, once that presentation has begun, and is queued behind it. A newer message replaces
   * one still waiting.
   */
  private _announce(text: string, afterFocusMove = false) {
    clearTimeout(this._settleTimer);
    this._settleTimer = undefined;
    if (!afterFocusMove) {
      this._announcement = nextAnnouncement(this._announcement, text);
      return;
    }
    this._settleTimer = setTimeout(() => {
      this._settleTimer = undefined;
      this._announcement = nextAnnouncement(this._announcement, text);
    }, COMMIT_SETTLE_MS);
  }

  /**
   * Why `tag` cannot join `others`, or null when it can. `others` excludes the tag being
   * edited, so an unchanged edit is not its own duplicate.
   */
  private _refusal(
    tag: string,
    others: string[],
    checkMax: boolean,
  ): { reason: TagRejectReason; message?: string } | null {
    if (!this.allowDuplicates && others.includes(tag)) {
      return {
        reason: 'duplicate',
        message: fillTemplate(this.duplicateTagText ?? '{tag} is already added', { tag }),
      };
    }
    if (checkMax && this.maxTags !== undefined && others.length >= this.maxTags) {
      const locale = resolveLocale(this.host, this.locale);
      return {
        reason: 'max',
        message: formatCount(this.maxTagsText ?? DEFAULT_MAX_TAGS, this.maxTags, locale, {
          max: formatNumber(this.maxTags, locale),
        }),
      };
    }
    const verdict = this.validate?.(tag, [...others]);
    if (verdict === false || typeof verdict === 'string') {
      return {
        reason: 'invalid',
        message:
          typeof verdict === 'string' && verdict
            ? verdict
            : fillTemplate(this.invalidTagText ?? '{tag} is not valid', { tag }),
      };
    }
    return null;
  }

  private _reject(tag: string, refusal: { reason: TagRejectReason; message?: string }) {
    this.emptyTortillaTagInputReject.emit({ tag, ...refusal });
    if (refusal.message) this._announce(refusal.message);
  }

  /** Adds `raw` (trimmed); true when it was added. */
  private _addTag(raw: string): boolean {
    if (this.readonly) return false;
    const tag = raw.trim();
    if (!tag) return false;
    const refusal = this._refusal(tag, this._tags, true);
    if (refusal) {
      this._reject(tag, refusal);
      return false;
    }
    // A prevented Change keeps the text in the input, as a refused tag does.
    if (!this._commitTags([...this._tags, tag])) return false;
    this.emptyTortillaTagInputAdd.emit(tag);
    this._announce(fillTemplate(this.tagAddedText ?? '{tag} added', { tag }));
    return true;
  }

  /** `afterFocusMove`: focus moves with the removal, so its announcement waits (`_announce`). */
  private _removeTagByIndex(index: number, afterFocusMove = false) {
    if (this.readonly) return;
    const removed = this._tags[index];
    if (!this._commitTags(this._tags.filter((_, i) => i !== index))) return;
    this.emptyTortillaTagInputRemove.emit(removed);
    this._announce(
      fillTemplate(this.tagRemovedText ?? '{tag} removed', { tag: removed }),
      afterFocusMove,
    );
  }

  /** Commits the input's text as a tag; the text stays when the tag is refused. */
  private _commitInput() {
    if (!this._inputValue.trim()) return;
    if (this._addTag(this._inputValue)) {
      this._inputValue = '';
      if (this._inputEl) this._inputEl.value = '';
    }
  }

  // --- Tag focus and editing ---

  private _tagEls(): HTMLElement[] {
    return Array.from(this.host.querySelectorAll<HTMLElement>('[data-part="tag-text"]'));
  }

  /**
   * The text cell of tag `index`, found by the tag's key and not by its place on the page: a
   * key can come before the render its predecessor asked for (a held Delete), and the page
   * then still shows a tag that is gone.
   */
  private _tagCell(index: number): HTMLElement | undefined {
    const key = tagKeys(this._tags)[index];
    if (key === undefined) return undefined;
    return this._tagEls().find((el) => el.getAttribute('data-tag-key') === key);
  }

  /**
   * Focuses tag `index`, or the input when `index` is past the last tag or the tag has no
   * element yet. Returns whether the tag took it.
   */
  private _focusTag(index: number): boolean {
    const cell = this._tagCell(index);
    if (cell) cell.focus();
    else this._inputEl?.focus();
    return !!cell;
  }

  /**
   * Where focus belongs once the render in hand is in place: the editor that render opens, or
   * a tag (by index; the input when past the last).
   *
   * Focus never waits for a frame on nothing. A tag that goes away hands focus to its
   * neighbour before the render (the neighbour keeps its element: `tagKeys`), and an editor
   * and its tag are both on the page, the one that is leaving out of sight, until focus has
   * gone from the one to the other. A frame with focus on the page's body is a `focusout` to nowhere for whatever
   * listens above the field: a form that checks on blur, a popover that closes when focus
   * leaves it.
   */
  private _focusAfterRender: 'editor' | number | null = null;

  /**
   * The tag meant by `_focusAfterRender` had no element before the render (two tags of one
   * text, with `allowDuplicates`), so the input holds focus for it until the render.
   */
  private _focusHeldByInput = false;

  /** A tag is gone: focus to tag `index` (the input past the last) at once, and after the render. */
  private _focusTagNow(index: number) {
    this._focusHeldByInput = !this._focusTag(index) && index < this._tags.length;
    this._focusAfterRender = index;
  }

  /** After every render: focus to where `_focusAfterRender` says, if it is not there yet. */
  private _settleFocus() {
    const want = this._focusAfterRender;
    if (want === null) return;
    this._focusAfterRender = null;
    if (want === 'editor') {
      requestAnimationFrame(() => this._handToEditor());
      return;
    }
    const held = this._focusHeldByInput;
    this._focusHeldByInput = false;
    this._handToTag(want, held);
  }

  /**
   * Focus from a tag to its editor, a frame after the render that put the editor on the page;
   * the tag holds it till then, out of sight. Given within that render, with the tag leaving
   * the page in the next one, a reader's own picture of the page lost track: NVDA with Firefox
   * left its cursor on the tag that was gone (on the editor after 2 openings of 15, after
   * every one a frame later, 2026-12-13), and Enter in browse mode then clicked the text its
   * cursor had fallen on, which closed the editor.
   */
  private _handToEditor() {
    // Unless the edit is over already, or another focus move has been asked for since.
    if (this._editingIndex !== -1 && this._focusAfterRender === null && this.host.isConnected) {
      const input = this.host.querySelector<HTMLInputElement>('[data-part="tag-edit-input"]');
      input?.focus();
      // (Not in every DOM a spec runs on.)
      input?.select?.();
    }
    // The tag has given its focus away: the next render takes it off the page.
    this._openingEdit = false;
  }

  /**
   * Focus to tag `index` from what holds it for the tag: its closing editor, the input
   * (`heldByInput`), or nothing. As soon as the tag can take it and keep it: a tag the render
   * has just put on the page is a chip that has not drawn itself yet. Until it has (a frame,
   * as a rule) its text takes no focus in the lazy build, where a chip is not shown before, and
   * would lose it in the others, where the chip moves the text into what it draws. The holder
   * keeps focus till then, and a closing editor leaves the page only after. Focus the user
   * has moved elsewhere since is left where it is.
   */
  private _handToTag(index: number, heldByInput: boolean, frames = 0) {
    // The editor has given its focus away (or has none to give): the next render takes it
    // off the page. Asked for after the render hook this can run in, where a state change is
    // reported as a mistake by a dev build.
    const done = () =>
      queueMicrotask(() => {
        if (this._closingEdit === index) this._closingEdit = -1;
      });
    // Another focus move has been asked for since, or the field is gone.
    if (this._focusAfterRender !== null || !this.host.isConnected) return done();
    const isEditor = (el: Element | null) => el?.getAttribute('data-part') === 'tag-edit-input';
    const active = getActiveElement();
    const holder =
      !active ||
      active === document.body ||
      isEditor(active) ||
      (heldByInput && active === this._inputEl);
    if (!holder) return done();
    const cell = this._tagCell(index);
    if (!cell) {
      this._inputEl?.focus();
      return done();
    }
    // Drawn: shown, and no longer the chip's own child (the chip has taken it in).
    const drawn = isRendered(cell) && cell.parentElement !== cell.closest('[data-part="tag"]');
    if (!drawn && frames < HAND_OVER_FRAMES) {
      requestAnimationFrame(() => this._handToTag(index, heldByInput, frames + 1));
      return;
    }
    cell.focus();
    // A tag that did not take it: the input, so that the editor does not take focus off the
    // page with it.
    if (isEditor(getActiveElement())) this._inputEl?.focus();
    done();
  }

  /** The text of the tag under edit when its editor opened: the editor's name until it is gone. */
  private _editingFrom = '';

  private _startEdit(index: number) {
    if (!this.editable || this.readonly || this.isDisabled) return;
    this._editingFrom = this._tags[index] ?? '';
    this._closingEdit = -1;
    this._openingEdit = true;
    this._editingIndex = index;
    this._focusAfterRender = 'editor';
  }

  /**
   * Closes the editor of tag `index`. From a key (Enter, Escape) focus goes back to the tag:
   * the editor stays for the render that shows the tag again (`_closingEdit`). `fromBlur`:
   * focus has already gone where the user sent it, and nothing pulls it back.
   */
  private _closeEdit(index: number, fromBlur = false) {
    this._editingIndex = -1;
    if (fromBlur) return;
    this._closingEdit = index;
    this._focusAfterRender = index;
  }

  /**
   * `fromBlur`: the editor lost focus (Tab, a click elsewhere). Focus has gone where the user
   * sent it, so nothing pulls it back, and a refused edit is cancelled rather than reopened —
   * reopening would re-grab focus on every blur, a keyboard trap.
   */
  private _commitEdit(index: number, raw: string, fromBlur = false) {
    if (this._editingIndex !== index) return;
    const from = this._tags[index];
    const to = raw.trim();
    if (!to) {
      const before = this._tags.length;
      this._removeTagByIndex(index, !fromBlur);
      // A prevented removal keeps the tag: the editor closes on it.
      if (this._tags.length === before) return this._closeEdit(index, fromBlur);
      // The tag is gone and its editor goes with it: focus to the tag that takes its place
      // (the input after the last one), before the render, on the element it keeps.
      this._editingIndex = -1;
      if (!fromBlur) this._focusTagNow(index);
      return;
    }
    if (to !== from) {
      const others = this._tags.filter((_, i) => i !== index);
      const refusal = this._refusal(to, others, false);
      if (refusal) {
        this._reject(to, refusal);
        // The tag keeps its text; the refusal was announced.
        if (fromBlur) {
          this._editingIndex = -1;
          return;
        }
        // The editor stays open on the refused text, so it can be corrected.
        requestAnimationFrame(() => {
          const input = this.host.querySelector<HTMLInputElement>('[data-part="tag-edit-input"]');
          if (input) {
            input.value = to;
            input.focus();
          }
        });
        return;
      }
      if (this._commitTags(this._tags.map((t, i) => (i === index ? to : t)))) {
        this.emptyTortillaTagInputEdit.emit({ index, from, to });
      }
    }
    this._closeEdit(index, fromBlur);
  }

  private _cancelEdit(index: number) {
    this._closeEdit(index);
  }

  private _handleTagKeyDown = (e: KeyboardEvent) => {
    // Alt+ArrowLeft is Back, Ctrl+Backspace deletes a word elsewhere: not this tag's keys.
    if (hasModifier(e)) return;
    // Its editor is opening and takes focus in a frame: nothing is this tag's till then.
    if (this._openingEdit) return;
    // The tag by its key, not by an index kept from the last render: after a removal the
    // tags that follow have moved up one before the page shows it.
    const key = (e.currentTarget as HTMLElement).getAttribute('data-tag-key') ?? '';
    const index = tagKeys(this._tags).indexOf(key);
    if (index === -1) return;
    const last = this._tags.length - 1;
    switch (logicalArrowKey(e.key, this.host)) {
      // Each tag is a row of the grid, so Up/Down (a reader's row keys) move as Left/Right do.
      case 'ArrowLeft':
      case 'ArrowUp':
        e.preventDefault();
        this._focusTag(Math.max(0, index - 1));
        return;
      case 'ArrowRight':
      case 'ArrowDown':
        e.preventDefault();
        this._focusTag(index + 1);
        return;
      case 'Home':
        e.preventDefault();
        this._focusTag(0);
        return;
      case 'End':
        e.preventDefault();
        this._focusTag(last);
        return;
      case 'Escape':
        // Back to the input: it is Escape out of the grid, not out of an enclosing dialog.
        e.preventDefault();
        e.stopPropagation();
        this._inputEl?.focus();
        return;
      case 'Backspace':
      case 'Delete': {
        e.preventDefault();
        if (this.readonly || this.isDisabled) return;
        const before = this._tags.length;
        this._removeTagByIndex(index, true);
        const count = this._tags.length;
        // A prevented removal keeps the tag, and focus on it.
        if (count === before) return;
        // Focus to a neighbour: Backspace the one before (else after), Delete the one after
        // (else before); the input once none is left. At once, on the element the neighbour
        // keeps through the render that takes this tag away (`_focusAfterRender`).
        const next = e.key === 'Backspace' ? Math.max(0, index - 1) : Math.min(index, count - 1);
        this._focusTagNow(count === 0 ? 0 : next);
        return;
      }
      case 'Enter':
      case 'F2':
        if (!this.editable) return;
        e.preventDefault();
        this._startEdit(index);
        return;
    }
  };

  private _handleEditKeyDown = (e: KeyboardEvent, index: number) => {
    // A composing IME owns Enter (accept a candidate) and Escape (dismiss the candidates).
    if (isComposing(e)) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      this._commitEdit(index, (e.target as HTMLInputElement).value);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      // Escape closes the editor, not an enclosing dialog.
      e.stopPropagation();
      this._cancelEdit(index);
    }
  };

  private _handlePaste = (e: ClipboardEvent) => {
    if (this.addOnPaste === false || this.readonly || this.isDisabled) return;
    const text = e.clipboardData?.getData('text') ?? '';
    // Every delimiter character and every line break splits.
    const chars = (this.delimiter || ',').replace(/[\\\]^-]/g, '\\$&');
    const pieces: string[] = text.split(new RegExp(`[${chars}\\r\\n]+`));
    // A paste with nothing to split is ordinary typing.
    if (pieces.length < 2) return;
    e.preventDefault();
    const typed = this._inputValue ?? '';
    const refused: string[] = [];
    pieces.forEach((piece, i) => {
      // The first piece completes whatever was already typed.
      const tag = (i === 0 ? typed + piece : piece).trim();
      if (tag && !this._addTag(tag)) refused.push(tag);
    });
    const rest = refused.join(this.delimiter?.[0] ?? ',');
    this._inputValue = rest;
    if (this._inputEl) this._inputEl.value = rest;
  };

  /** A Tab whose commit was refused: the blur it causes must not refuse the text again. */
  private _skipBlurCommit = false;

  private _handleKeyDown = (e: KeyboardEvent) => {
    this._skipBlurCommit = false;
    // A composing IME owns Enter: it accepts a candidate, it does not commit a tag.
    if (isComposing(e)) return;
    // Alt/Ctrl/Meta + Enter, Backspace or ArrowLeft are the field's or the browser's.
    if (hasModifier(e)) return;
    if (e.key === 'Enter') {
      // Enter with text adds a tag; in an empty input it submits, as Enter in a text field does.
      if (this._inputValue.trim()) {
        e.preventDefault();
        this._commitInput();
      } else {
        this.fc.submitOnEnter(e, () => this.emptyTortillaTagInputSubmit.emit([...this._tags]));
      }
      return;
    }

    if (e.key === 'Tab' && this.addOnTab !== false && this._inputValue.trim()) {
      // Tab stays in the field only when it added a tag (to type the next one). A refused tag
      // stays in the input and Tab moves on as usual: never a trap.
      if (this._addTag(this._inputValue)) {
        e.preventDefault();
        this._inputValue = '';
        if (this._inputEl) this._inputEl.value = '';
      } else {
        this._skipBlurCommit = true;
      }
      return;
    }

    if (e.key === 'Backspace' && !this._inputValue && this._tags.length > 0) {
      this._removeTagByIndex(this._tags.length - 1);
      return;
    }

    // ArrowLeft with the caret at the very start walks onto the last tag.
    const input = e.target as HTMLInputElement;
    if (
      logicalArrowKey(e.key, this.host) === 'ArrowLeft' &&
      this._tags.length > 0 &&
      !e.shiftKey &&
      (input.selectionStart ?? 0) === 0 &&
      (input.selectionEnd ?? 0) === 0
    ) {
      e.preventDefault();
      this._focusTag(this._tags.length - 1);
    }
  };

  private _handleInput = (e: InputEvent) => {
    // A delimiter inside an open IME composition is text; the split waits for it to end.
    if (isComposing(e)) {
      this._inputValue = (e.target as HTMLInputElement).value;
      return;
    }
    this._splitTyped(e.target as HTMLInputElement);
  };

  /** The composition is over: what it typed may end in a delimiter now. */
  private _handleCompositionEnd = (e: CompositionEvent) => {
    this._splitTyped(e.target as HTMLInputElement);
  };

  /** A typed delimiter at the end turns what precedes it into a tag. */
  private _splitTyped(target: HTMLInputElement) {
    const val = target.value;

    const delimiter = this.delimiter || ',';
    if (val.length > 0) {
      const lastChar = val[val.length - 1];
      if (delimiter.includes(lastChar)) {
        const tag = val.slice(0, -1).trim();
        // A refused tag stays in the input, without the delimiter, to be corrected.
        const keep = tag && !this._addTag(tag) ? tag : '';
        target.value = keep;
        this._inputValue = keep;
        return;
      }
    }

    this._inputValue = val;
  }

  private _handleFocus = (e: FocusEvent) => {
    this._focused = true;
    this.emptyTortillaTagInputFocus.emit(e);
  };

  private _handleBlur = (e: FocusEvent) => {
    if (this._skipBlurCommit) this._skipBlurCommit = false;
    else if (this.addOnBlur !== false && this._inputValue.trim()) {
      this._commitInput();
    }
    this._focused = false;
    this.emptyTortillaTagInputBlur.emit(e);
  };

  /**
   * While there are tags the field's box takes focus (`tabindex="-1"`: never by Tab) and
   * hands it to the input, as a click on it does. A screen reader can move focus to the next
   * thing that takes it after its reading cursor (NVDA's Tab in browse mode), and a browser
   * can report a grid as one that does (Firefox, every `role="grid"`): the tags' grid has no
   * box to focus, so that Tab did nothing, at every press, and the field was out of reach.
   * The box comes before the grid, so the reader's focus lands here and goes on to the input.
   */
  private _handleBoxFocus = (e: FocusEvent) => {
    if (e.target === e.currentTarget) this._inputEl?.focus();
  };

  /** The field's name as text, for the grid's name: the label, the aria-label, or what names it. */
  private _labelText(): string {
    if (this.label) return this.label;
    if (this.ariaLabel) return this.ariaLabel;
    const ids = (this.ariaLabelledby ?? this.fc.labelIds() ?? '').split(/\s+/).filter(Boolean);
    return ids
      .map((id) => this.host.ownerDocument?.getElementById(id)?.textContent?.trim() ?? '')
      .filter(Boolean)
      .join(' ');
  }

  private _getState(): string {
    return controlState({
      disabled: this.isDisabled,
      readonly: this.readonly,
      invalid: this.invalid,
      focused: this._focused,
    });
  }

  render() {
    const id = this.inputId ?? this._id;
    const state = this._getState();
    const described = describedBy(id, {
      helper: hasHelper(this.host, this.helperText),
      error: !!this.invalid,
      extra: this.ariaDescribedby,
    });
    // One hint per field names the tags' keys; there are none to name when they are inert.
    const hintId = `${id}-tag-hint`;
    const showHint = this._tags.length > 0 && !this.readonly && !this.isDisabled;
    // The input — the field's one Tab stop — says which tags it holds and how to reach them.
    const summaryId = `${id}-tags-summary`;
    const hasTags = this._tags.length > 0;
    const keys = tagKeys(this._tags);
    const locale = resolveLocale(this.host, this.locale);
    const summary = hasTags
      ? [
          formatCount(this.tagsSummaryText ?? DEFAULT_SUMMARY, this._tags.length, locale, {
            tags: listText(this._tags, locale),
          }),
          showHint ? (this.inputHintText ?? DEFAULT_HINT) : '',
        ]
          .filter(Boolean)
          .join('. ')
      : '';
    const gridName = hasTags
      ? fillTemplate(this.tagsLabel ?? '{label} tags', { label: this._labelText() }).trim()
      : '';
    const hasLabel = !!this.label || hasSlotContent(this.host, 'label');
    const labelledby =
      this.ariaLabelledby ?? (!hasLabel && !this.ariaLabel ? this.fc.labelIds() : undefined);

    return (
      <div
        data-empty-tortilla-component-name="tag-input"
        data-state={state}
        class={this.outerClass}
      >
        <empty-tortilla-field
          errorLive={this.errorLive}
          for={id}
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
            data-part="tags-wrapper"
            data-state={state}
            class={this.tagsWrapperClass}
            // While there are tags the box can take focus, for the input: see `_handleBoxFocus`.
            tabindex={hasTags && !this.isDisabled ? '-1' : undefined}
            onFocus={hasTags && !this.isDisabled ? this._handleBoxFocus : undefined}
            onClick={() => this._inputEl?.focus()}
          >
            {/* The tags are a grid (see "Keyboard between tags"): a reader keeps its keys in
                focus mode on a grid's cells. `display: contents` keeps each pill (and the
                input after them) a flex item of the tags-wrapper, as before the grid. No tags,
                no grid: a grid with no rows is invalid. */}
            {hasTags && (
              <div
                key="tags"
                data-part="tags"
                role="grid"
                aria-label={gridName || undefined}
                aria-readonly={this.readonly ? 'true' : undefined}
                aria-disabled={this.isDisabled ? 'true' : undefined}
                style={{ display: 'contents' }}
              >
                {this._tags.map((tag, i) => {
                  const editing = i === this._editingIndex;
                  // Its editor has just opened: the tag stays, out of sight, holding focus
                  // until the editor takes it a frame later (see `_handToEditor`).
                  // Not `aria-hidden`: it holds focus, and a browser refuses to hide that.
                  const opening = editing && this._openingEdit;
                  // Its editor is closing: the same for the editor, until the tag takes focus.
                  const closing = !editing && i === this._closingEdit;
                  // A closing editor keeps the name it had: it still holds focus, and a new
                  // name on what holds focus is read out (NVDA read the committed text twice,
                  // as the editor's name and then as the tag).
                  const editorTag = closing ? this._editingFrom : tag;
                  return [
                    // Each tag is an empty-tortilla-chip (the pill) and a row of the grid: its
                    // text is the row's first cell, the one focus goes to, and its remove button
                    // sits in the second, out of the Tab order but in the tree (touch readers
                    // swipe to it; a desktop reader's table keys reach it).
                    (!editing || opening) && (
                      <empty-tortilla-chip
                        key={keys[i]}
                        data-part="tag"
                        role="row"
                        // display:contents keeps the chip host out of the tags-wrapper's flex
                        // layout, so the chip's own root is the flex item and sizes to its
                        // content — exactly as the hand-rolled tag span did before.
                        style={opening ? SR_ONLY_STYLE : { display: 'contents' }}
                        data-state={state}
                        disabled={this.isDisabled}
                        outerClass={this.tagClass}
                      >
                        <span
                          data-part="tag-text"
                          data-tag-key={keys[i]}
                          role="gridcell"
                          // Reached by the arrow keys from the input, never by Tab — Tab stays one
                          // stop for the whole field.
                          tabindex={this.isDisabled ? undefined : '-1'}
                          // Described by the keys it takes (its remove button is out of the Tab
                          // order).
                          aria-describedby={showHint ? hintId : undefined}
                          onKeyDown={this._handleTagKeyDown}
                          // Only where a double-click does something: a listener alone makes
                          // browsers expose a click action ("clickable").
                          onDblClick={this.editable ? () => this._startEdit(i) : undefined}
                        >
                          {tag}
                        </span>
                        {!this.readonly && (
                          <span
                            data-part="tag-remove-cell"
                            role="gridcell"
                            style={{ display: 'contents' }}
                          >
                            <button
                              data-part="close-button"
                              class={this.tagRemoveClass}
                              type="button"
                              aria-label={fillTemplate(this.removeTagLabel ?? 'Remove {tag}', {
                                tag,
                              })}
                              tabindex={-1}
                              disabled={this.isDisabled}
                              onClick={(e: MouseEvent) => {
                                e.stopPropagation();
                                this._removeTagByIndex(i, true);
                                // At once: the button goes with its tag at the next render.
                                this._inputEl?.focus();
                              }}
                            >
                              <CloseIcon />
                            </button>
                          </span>
                        )}
                      </empty-tortilla-chip>
                    ),
                    (editing || closing) && (
                      // One editor at a time, so one key: it keeps its element (and focus)
                      // through the render in which the tag's text, and so the tag's key,
                      // changes.
                      <span
                        key="tag-editor"
                        role="row"
                        style={closing ? SR_ONLY_STYLE : { display: 'contents' }}
                      >
                        <span role="gridcell" style={{ display: 'contents' }}>
                          <input
                            data-part="tag-edit-input"
                            data-state={state}
                            class={this.tagEditInputClass}
                            type="text"
                            value={tag}
                            aria-label={
                              this.label
                                ? fillTemplate(this.editTagLabel ?? '{label}: {tag}', {
                                    label: this.label,
                                    tag: editorTag,
                                  })
                                : editorTag
                            }
                            onKeyDown={(e: KeyboardEvent) => this._handleEditKeyDown(e, i)}
                            // Leaving the editor commits, as Enter does.
                            onBlur={(e: FocusEvent) =>
                              this._commitEdit(i, (e.target as HTMLInputElement).value, true)
                            }
                            onClick={(e: MouseEvent) => e.stopPropagation()}
                          />
                        </span>
                      </span>
                    ),
                  ];
                })}
              </div>
            )}

            <input
              key="input"
              data-part="input"
              data-state={state}
              class={this.inputClass}
              id={id}
              type="text"
              // No name and no form owner: the host submits, validates and resets.
              form={NO_FORM}
              placeholder={this._tags.length === 0 ? this.placeholder : undefined}
              // Not disabled at `maxTags`: the input is the field's one Tab stop and the way
              // to the tags, so it stays focusable and a further tag is refused instead.
              disabled={this.isDisabled}
              readOnly={this.readonly}
              aria-readonly={this.readonly ? 'true' : undefined}
              aria-invalid={this.invalid ? 'true' : undefined}
              aria-required={this.required ? 'true' : undefined}
              aria-label={this.ariaLabel ?? undefined}
              aria-labelledby={labelledby}
              aria-describedby={joinIds(described, hasTags && summaryId)}
              onKeyDown={this._handleKeyDown}
              onInput={this._handleInput}
              onCompositionend={this._handleCompositionEnd}
              onFocus={this._handleFocus}
              onBlur={this._handleBlur}
              onPaste={this._handlePaste}
            />
          </div>

          <slot name="helper" slot="helper" />

          <slot name="error" slot="error" />
        </empty-tortilla-field>
        {/* The hint and the summary are read only as descriptions (of each tag, of the input):
            `hidden`, so that neither is a line of its own after the field for a reader that
            walks the page (a swipe, a browse cursor). A description is taken from hidden text. */}
        {showHint && (
          <span data-part="tag-hint" id={hintId} hidden>
            {this.editable
              ? (this.editableTagHintText ??
                'Enter or F2 edits the tag; Delete or Backspace removes it')
              : (this.tagHintText ?? 'Delete or Backspace removes the tag')}
          </span>
        )}
        {hasTags && (
          <span data-part="tags-summary" id={summaryId} hidden>
            {summary}
          </span>
        )}
        <SrStatus live={this.live} part="announcer" text={this._announcement} />
      </div>
    );
  }
}
