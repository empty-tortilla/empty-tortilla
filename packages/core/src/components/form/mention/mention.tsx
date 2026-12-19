import {
  AttrDeserialize,
  Component,
  Element,
  Event,
  EventEmitter,
  Listen,
  Method,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import { isOwnEvent } from '../../../utils/shield-events';
import type { ReferenceElement } from '../../../utils/floating';
import { formatCount, type CountTemplate } from '../../../utils/format';
import { resolveLocale } from '../../../utils/locale';
import { jsonProp, toList } from '../../../utils/prop-value';
import { SrStatus } from '../../../utils/sr-status';
import { hasModifier, isComposing } from '../../../utils/keys';
import {
  booleanAttribute,
  NO_FORM,
  adoptHostAria,
  commitChange,
  controlState,
  describedBy,
  formControl,
  hasHelper,
  nativeValidity,
  watchHostWrites,
  type ControlValidity,
} from '../../../utils/form-control';
import type { SearchFilterMode } from '../../../utils/search-match';
import {
  detectMentionTrigger,
  findMentionAt,
  filterMentionOptions,
  nextEnabledMention,
  type MentionInsert,
  type MentionOption,
  type MentionQuery,
} from '../../../utils/mention';
import { MentionList, mentionOptionId, mentionSlotNames } from '../../../utils/mention-list';
import { hasSlotContent } from '../../../utils/slots';
import { uniqueId } from '../../../utils/id';
import {
  createOptionFocusHandOver,
  createRepresenter,
  isHandOverEvent,
} from '../../../utils/option-focus';
import { type LiveMode } from '../../../utils/live';

const DEFAULT_STATUS: CountTemplate = {
  one: '{count} result available',
  other: '{count} results available',
};

/**
 * `empty-tortilla-mention` — headless @mention field.
 *
 * A multi-line field that opens a filtered list when a trigger character is typed at a word
 * boundary, and inserts the chosen entity at the caret.
 *
 * ```html
 * <empty-tortilla-mention label="Comment" .options=${[{ value: 'ada', label: 'Ada Lovelace' }]}>
 * </empty-tortilla-mention>
 * ```
 *
 * ## Distinct from `autocomplete` and `combobox`
 * Those complete the *whole field*. This completes a *token inside* the field: the list is
 * opened by a trigger character, filtered by the fragment after it, and closed again by a
 * space — the surrounding prose is untouched, and one field can hold any number of mentions.
 *
 * ## Why the list never takes focus
 * The caret must stay in the text where the reader is typing, so the list is navigated with
 * `aria-activedescendant` — the field keeps DOM focus and merely *points* at the active option
 * — rather than by moving focus into it. The list is a composed `empty-tortilla-listbox` in its
 * data-driven, externally-focused mode (`managedFocus={false}`), exactly as
 * `empty-tortilla-combobox` composes it: this component filters and moves the active option,
 * the listbox renders the options, scrolls the active one into view and reports a click or
 * hover back. Pressing an option never takes focus from the field; the pick happens on the
 * click, so a press can be abandoned by sliding off. The popup and the model — trigger
 * detection, filtering, the active walk — are shared with `empty-tortilla-rich-text`, which
 * mentions inside a contenteditable the same way.
 *
 * ## A suggestion picked through a screen reader
 * The suggestions are focusable so that a touch screen reader reaches them, and its activation
 * of one (TalkBack's double-tap) focuses it, then clicks it; the list hands that focus back to
 * the field at once (see `empty-tortilla-listbox`, "Options are focusable, never Tab stops").
 * The pick closes the list, and the reader's own cursor, which was on the suggestion, has
 * nothing under it: TalkBack dropped it to the top of the page, though focus never left the
 * field. So after such a pick the field is presented again by a focus change: focus leaves it
 * and comes back 150 ms later, the caret still after the inserted mention, and the reader
 * lands on the field and reads it. Nothing is emitted for that leave and return (no Blur, no
 * Focus, no Change; the native `focusout` and `focusin` stop at the host). If focus goes
 * somewhere else in that moment it stays there, and the leave is reported with its Change. A
 * pick by key, by mouse or by a plain tap never leaves the field.
 *
 * ## Why there is no `aria-expanded`, and a live region instead
 * The obvious move is to treat the field as a combobox and put `aria-expanded` on it. That is
 * invalid: the field's role is `textbox`, which supports `aria-activedescendant`,
 * `aria-autocomplete` and `aria-controls` but *not* `aria-expanded` — axe rejects it under
 * `aria-allowed-attr`, and it was written that way here until axe said so. Promoting the field
 * to `role="combobox"` would legalise the attribute at the cost of announcing a multi-line
 * prose field as a combobox, which it is not.
 *
 * So the opening of the list is announced the way it is announced for a `textbox`: a polite
 * live region reporting how many options are available. That is what a screen-reader user
 * actually needs — the count — rather than the fact of expansion.
 *
 * ## Value and form
 * `value` is the whole text, mentions included. Typing and inserting a mention update it and
 * fire `emptyTortillaMentionInput`; leaving the field with a changed text fires
 * `emptyTortillaMentionChange`, which is cancelable: `preventDefault()` puts the text from
 * before back. Writing `value` from script, even to the text it already holds, always updates
 * the field and fires nothing. `defaultValue` is the start text and what a form reset returns
 * to (without one, the text the field loaded with).
 *
 * The host takes part in its form: it submits `value` under `name` (an empty field sends
 * `""`), follows `form="id"`, resets, is restored by the browser, and is disabled by a
 * `<fieldset disabled>`. A read-only field is submitted but never invalid. `required`
 * (`requiredMessage`) and `invalid` (`errorText`) are the host's validity (`checkValidity()`,
 * `reportValidity()`, `setCustomValidity()`, `validity`, `validationMessage`), reported against
 * the field. With `multiline` off, Enter (when it inserts no mention) fires
 * `emptyTortillaMentionSubmit` and then submits the form unless that event was prevented. A
 * `<label for>` pointing at the host names the field and focuses it.
 *
 * In HTML, `triggers` is a comma list or a JSON array (`triggers="@,#"`) and `options` a JSON
 * array.
 *
 * ## Rich options
 * An option naming `slot: 'x'` projects the light-DOM child carrying `slot="x"` *into* that
 * option's row (forwarded into the composed listbox), so an avatar, an icon or any component
 * can sit in the list:
 *
 * ```html
 * <empty-tortilla-mention .options=${[{ value: 'ada', label: 'Ada Lovelace', slot: 'ada' }]}>
 *   <span slot="ada">
 *     <empty-tortilla-avatar name="Ada Lovelace"></empty-tortilla-avatar> Ada Lovelace
 *   </span>
 * </empty-tortilla-mention>
 * ```
 *
 * Projection rather than a child component, for the same reason `empty-tortilla-descriptions`
 * uses it: a child component's tag would sit between the `<ul role="listbox">` and its
 * `<li role="option">`, and a listbox's options must be its owned children.
 *
 * A projected row is named by the option's `label` (visually hidden text, the projected markup
 * `aria-hidden`), because arbitrary markup does not reliably produce a usable accessible name —
 * an avatar image plus a status dot could announce as almost anything.
 *
 * The list is named by the field's label (`aria-labelledby`), whether it comes from the `label`
 * prop or the `label` slot. Without a visible label, `ariaLabel` names both the field and the
 * list.
 *
 * ## Trigger detection
 * A trigger only opens the list at a word boundary — the start of the text, or after
 * whitespace. Without that rule an email address would open the list halfway through
 * `ada@example.com`, which is the single most common way this pattern misbehaves. The query
 * then runs from the trigger to the caret and ends at the first space, unless `allowSpaces` is
 * set for entities whose names contain them. A click into a mention already in the text
 * selects its name and lists everyone: choosing again replaces the whole mention, typing
 * replaces the name and narrows the list.
 *
 * ## Positioning
 * The popup is anchored to the caret, measured with a mirror element: a hidden copy of the
 * field's own box and text metrics, holding the text up to the caret, whose end position is
 * where the caret is. When those measurements are unavailable — during SSR, or in a test
 * environment with no layout — it falls back to anchoring under the field, so the list is
 * never left floating at the origin. Set `popupAnchor="field"` to always anchor under it.
 *
 * ## Keyboard
 * - `<trigger>` at a word boundary — opens the list
 * - `ArrowDown` / `ArrowUp` — move the active option (wrapping, skipping disabled ones)
 * - `Enter` / `Tab` — insert the active option
 * - `Escape` — close the list, leaving the typed text alone
 *
 * `Enter` only inserts while the list is open with an active option; otherwise it does what
 * `Enter` does in a textarea, which is insert a newline.
 *
 * ## Slots
 * - `label` — label text; falls back to the `label` prop
 * - `helper` — helper text below the field; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; only rendered when `invalid` is set
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="..."]` selectors
 * - **State CSS**: `[data-part="input"][data-state="invalid"]`, `[data-state="disabled"]`
 * - Option states: `[data-part="option"][data-state="active"]`, `[data-state="disabled"]`
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="mention"]` or the
 * `empty-tortilla-mention` tag.
 * @part input-wrapper - `<div>` wrapping the field and the popup
 * @part input - The `<textarea>` (or `<input>` when `multiline` is off)
 * @part listbox - `<div>` box of the popup (`listboxClass`, `data-anchor`): the composed `empty-tortilla-listbox` and its `<ul role="listbox">` sit inside it, beside the `empty` part
 * @part option - `<li role="option">` for each match (rendered by the composed listbox)
 * @part option-label - The option's primary text; not rendered for a projected option
 * @part option-description - The option's secondary text, when it has one
 * @part empty - `<div>` shown in place of the hidden listbox when the query matches nothing
 * @part status - Visually-hidden live region announcing how many options are available
 * @part helper - Helper text `<span>` (rendered by the composed field)
 * @part error - Error message `<span>` (rendered by the composed field)
 *
 * The label is composed via `empty-tortilla-label` — its own parts live one level deeper,
 * inside `empty-tortilla-mention empty-tortilla-label`.
 */
@Component({
  tag: 'empty-tortilla-mention',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaMention {
  @Element() host!: HTMLElement;

  private fieldEl?: HTMLTextAreaElement | HTMLInputElement;
  /** The text the field loaded with: the reset target when there is no `defaultValue`. */
  private loadedValue?: string;
  /** The text as last committed (or when focus arrived): what a prevented Change restores. */
  private committed = '';
  private readonly _generatedId = uniqueId('empty-tortilla-mention');

  private fc = formControl({
    name: () => this.name,
    // An empty field submits "", as a native textarea does.
    value: () => this.value ?? '',
    anchor: () => this.fieldEl,
    validity: () => this.ownValidity(),
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: ([text]) => {
      this.value = text ?? '';
    },
  });

  // --- Content ---

  /** Label text fallback (use the `label` slot for rich content). */
  @Prop() label?: string;

  /** Helper text shown below the field. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. */
  @Prop() errorText?: string;

  /** Placeholder text for the field. */
  @Prop() placeholder?: string;

  // --- Value ---

  /**
   * The whole field text, mentions included. A user edit updates it; writing it always updates
   * the field, even with the text it already holds.
   */
  @Prop({ mutable: true }) value?: string;

  /** The start text when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string;

  // --- Mentions ---

  /** Characters that open the list at a word boundary. In HTML: a comma list or a JSON array. */
  @Prop() triggers: string[] | string = ['@'];

  /** The mentionable entities. In HTML: a JSON array. */
  @Prop() options: MentionOption[] | string = [];

  /** One or more built-in match modes (OR-composed); see `search-match.ts`. */
  @Prop() filterMode: SearchFilterMode | SearchFilterMode[] = 'contains';

  /** Filter against `label` and `description` as well as `value`. */
  @Prop() searchDescription: boolean = true;

  /** Allow the query to contain spaces, for entities whose names do. */
  @Prop() allowSpaces: boolean = false;

  /** Caps the number of options shown, best-scored first. */
  @Prop() maxResults?: number;

  /** Insert a space after the mention, so the next word starts cleanly. */
  @Prop() insertSpace: boolean = true;

  /**
   * Skip local filtering and show `options` exactly as given — for when a consumer is fetching
   * matches itself in response to `emptyTortillaMentionSearch`.
   */
  @Prop() manualFilter: boolean = false;

  /** Text shown when the query matches nothing. Leave unset to close the list instead. */
  @Prop() emptyText?: string;

  /** Where the popup is anchored. */
  @Prop() popupAnchor: 'caret' | 'field' = 'caret';

  /**
   * Wording of the live region announcing how many options are available: a string, or one per
   * plural form (`{ one, other }`; a JSON attribute in HTML). `{count}` is the number. When
   * nothing matches, `emptyText` is announced instead.
   */
  @Prop() statusTemplate: CountTemplate = DEFAULT_STATUS;

  /** BCP 47 locale for the numbers this component shows; the closest `lang` when unset. */
  @Prop() locale?: string;

  // --- Field shape ---

  /** Render a `<textarea>` (default) rather than a single-line `<input>`. */
  @Prop() multiline: boolean = true;

  /** `attr="false"` turns each of these off, as on any other component (`booleanAttribute`). */
  @AttrDeserialize('searchDescription')
  @AttrDeserialize('insertSpace')
  @AttrDeserialize('multiline')
  readBooleanAttribute(value: string | null): boolean {
    return booleanAttribute(value);
  }

  /** `rows` on the textarea. */
  @Prop() rows: number = 3;

  // --- State ---

  /** Marks the field as invalid. */
  @Prop({ reflect: true }) invalid?: boolean;

  /** Disables the field. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Marks the field as required. */
  @Prop({ reflect: true }) required?: boolean;

  /** The message for an empty required field; the browser's own when unset. */
  @Prop() requiredMessage?: string;

  /** Makes the field read-only — the list never opens. */
  @Prop({ reflect: true }) readonly?: boolean;

  /** The name the value is submitted under. Works as an attribute or a property. */
  @Prop() name?: string;

  // --- ARIA ---

  /** Overrides the auto-generated id used to link label and field. */
  @Prop() inputId?: string;

  /** Additional description element IDs (space-separated). */
  @Prop() ariaDescribedby?: string;

  /**
   * Accessible name of the field and of its suggestion listbox when there is no visible label
   * (`label` prop or `label` slot, which win when given).
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the field when there is no visible label. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<label>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the field wrapper `<div>`. */
  @Prop() inputWrapperClass?: string;

  /** CSS class(es) on the field. */
  @Prop() inputClass?: string;

  /** CSS class(es) on the `listbox` part — the popup's box around the options. */
  @Prop() listboxClass?: string;

  /** CSS class(es) on each option `<li>`. */
  @Prop() optionClass?: string;

  /** CSS class(es) on the empty-state element. */
  @Prop() emptyClass?: string;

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

  /** Fires on every keystroke with the whole field text. */
  @Event() emptyTortillaMentionInput!: EventEmitter<string>;

  /**
   * Fires when the user leaves the field with a changed text, with the text. Cancelable:
   * `preventDefault()` restores the text committed before. Also fires once after a form reset
   * that changed the text.
   */
  @Event({ cancelable: true }) emptyTortillaMentionChange!: EventEmitter<string>;

  /**
   * Fires on Enter in a single-line field (`multiline` off) when Enter inserts no mention, with
   * the text. The form is then submitted, unless this event is prevented.
   */
  @Event({ cancelable: true }) emptyTortillaMentionSubmit!: EventEmitter<string>;

  /** Fires whenever the active query changes — the hook for fetching matches. */
  @Event() emptyTortillaMentionSearch!: EventEmitter<MentionQuery>;

  /** Fires when a mention is inserted. */
  @Event() emptyTortillaMention!: EventEmitter<MentionInsert>;

  /** Fires when the field gains focus. */
  @Event() emptyTortillaMentionFocus!: EventEmitter<FocusEvent>;

  /** Fires when the field loses focus. */
  @Event() emptyTortillaMentionBlur!: EventEmitter<FocusEvent>;

  @State() private focused = false;
  @State() private formDisabled = false;
  @State() private activeIndex = -1;
  /** Index in `value` of the trigger character currently driving the list, or -1. */
  @State() private triggerIndex = -1;
  @State() private query = '';
  @State() private caretOffset?: { left: number; top: number };

  private _wrapperEl?: HTMLElement;

  /**
   * What the popup is positioned against: a zero-size virtual element at the measured caret
   * (offsets are relative to the input wrapper, so they are added to its live rect on every
   * read), or the wrapper itself when the caret could not be measured.
   */
  private _popupAnchor(caret?: { left: number; top: number }): ReferenceElement | undefined {
    const wrapper = this._wrapperEl;
    if (!wrapper) return undefined;
    if (!caret) return wrapper;
    return {
      getBoundingClientRect: () => {
        const r = wrapper.getBoundingClientRect();
        const x = r.left + caret.left;
        const y = r.top + caret.top;
        return { x, y, left: x, top: y, right: x, bottom: y, width: 0, height: 0 };
      },
    };
  }

  /**
   * The composed popover's own open/close never leave this component; a consumer's popover in
   * the list (an option template's, say) still reaches the page.
   */
  private stopPopoverEvent = (e: CustomEvent<void>) => {
    if (isOwnEvent(e)) e.stopPropagation();
  };

  /** The query the last `emptyTortillaMentionSearch` was emitted for, so it fires only on change. */
  private lastSearch?: string;

  // --- Lifecycle ---

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old text back) still reaches the field.
    watchHostWrites(this.host, ['value'], () => this.syncControl());
  }

  disconnectedCallback() {
    this.fc.disconnect();
    this.represent.cancel();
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
    // Settled explicitly, because a class-field initializer on @State is not applied on the
    // first render pass any more than one on @Prop is. `triggerIndex` left undefined
    // made `triggerIndex < 0` false — undefined compares false against everything — so the
    // closed guard in `isOpen` fell through and the popup rendered open before a single
    // keystroke. A closed-on-first-render test now pins this.
    this.triggerIndex = this.triggerIndex ?? -1;
    this.activeIndex = this.activeIndex ?? -1;
    this.query = this.query ?? '';
  }

  /** The form reads the new text and validity at once, not after the next render. */
  @Watch('value')
  @Watch('invalid')
  @Watch('errorText')
  @Watch('requiredMessage')
  onValueChange() {
    this.fc.sync();
  }

  /**
   * New options while the list is open (a fetch answering `emptyTortillaMentionSearch`): the
   * active option stays the same entity when it is still listed, rather than whatever now sits
   * at its index.
   */
  @Watch('options')
  onOptionsChange(_next: unknown, previous: MentionOption[] | string) {
    if (this.triggerIndex < 0) return;
    const before = this.filterOptions(previous)[this.activeIndex]?.value;
    const now = this.filteredOptions;
    const kept = before === undefined ? -1 : now.findIndex((o) => o.value === before);
    this.activeIndex = kept >= 0 && !now[kept].disabled ? kept : this.nextEnabled(0, 1);
  }

  private ownValidity(): ControlValidity | undefined {
    if (this.invalid) return { flags: { customError: true }, message: this.errorText };
    if (this.required && !this.value) {
      return {
        flags: { valueMissing: true },
        message: this.requiredMessage || this.fieldEl?.validationMessage || undefined,
      };
    }
    return nativeValidity(this.fieldEl, { valueMissing: this.requiredMessage });
  }

  /**
   * The `value` binding no-ops when the vnode value matches the last render, though typing (or
   * a rejected edit) changed the field since: the prop is pushed onto the field after every
   * render and on every outside write.
   */
  private syncControl() {
    const field = this.fieldEl;
    if (!field) return;
    const next = this.value ?? '';
    if (field.value !== next) field.value = next;
  }

  componentDidRender() {
    this.syncControl();
    // The field (the validity anchor) exists only from the first render, and is replaced
    // when `multiline` flips.
    this.fc.sync();
  }

  /** Focuses the field. */
  @Method()
  async setFocus(): Promise<void> {
    this.fieldEl?.focus();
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
    this.closeList();
    this.syncControl();
    if (changed) this.emptyTortillaMentionChange.emit(next);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
    if (disabled) this.closeList();
  }

  @Watch('readonly')
  onReadonlyChange() {
    if (this.readonly) this.closeList();
  }

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  // --- Identity ---

  private resolvedId(): string {
    return this.inputId ?? this._generatedId;
  }

  private get listboxId(): string {
    return `${this.resolvedId()}-listbox`;
  }

  private optionId(index: number): string {
    return mentionOptionId(this.listboxId, index);
  }

  // --- Trigger detection ---

  private get triggerChars(): string[] {
    // Inline fallback: newSpecPage() drops a non-mutable @Prop's declared default.
    const list = toList(this.triggers);
    return list.length ? list : ['@'];
  }

  /** `options` as a list, whether given as a property or as a JSON attribute. */
  private optionList(options: MentionOption[] | string | undefined = this.options) {
    const list = jsonProp<MentionOption[]>(options);
    return Array.isArray(list) ? list : [];
  }

  private filterOptions(options: MentionOption[] | string | undefined): MentionOption[] {
    return filterMentionOptions(this.optionList(options), this.query, {
      mode: this.filterMode,
      searchDescription: this.searchDescription ?? true,
      manualFilter: this.manualFilter,
      maxResults: this.maxResults,
    });
  }

  private detectTrigger(text: string, caret: number): { index: number; query: string } | null {
    return detectMentionTrigger(text, caret, this.triggerChars, this.allowSpaces ?? false);
  }

  private get filteredOptions(): MentionOption[] {
    return this.filterOptions(this.options);
  }

  private get isOpen(): boolean {
    if (this.triggerIndex < 0 || this.isDisabled || this.readonly) return false;
    if (this.filteredOptions.length > 0) return true;
    // With no matches the list closes, unless there is something to say instead.
    return !!this.emptyText;
  }

  /** First selectable index at or after `from`, wrapping; -1 when every option is disabled. */
  private nextEnabled(from: number, step: number): number {
    return nextEnabledMention(this.filteredOptions, from, step);
  }

  // --- Caret measurement ---

  /**
   * Position of the caret relative to the field's padding box, measured with a mirror element.
   *
   * There is no API for this: a textarea exposes a character offset and nothing about where
   * that offset sits on screen. The mirror copies the field's own text metrics and box, holds
   * the text up to the caret, and reports where a marker span lands inside it.
   *
   * Returns undefined wherever layout is unavailable — SSR, mock-doc — so the caller can fall
   * back rather than anchor the popup at the origin.
   */
  private measureCaret(): { left: number; top: number } | undefined {
    const field = this.fieldEl;
    if (!field || typeof document === 'undefined' || typeof getComputedStyle !== 'function') {
      return undefined;
    }
    const caret = field.selectionStart;
    if (caret == null) return undefined;

    let computed: CSSStyleDeclaration;
    try {
      computed = getComputedStyle(field);
    } catch {
      return undefined;
    }
    // mock-doc implements getComputedStyle but resolves almost nothing, so a mirror built from
    // it would measure garbage. Treat a missing font as "no layout here".
    if (!computed.fontSize) return undefined;

    const mirror = document.createElement('div');
    const copy = [
      'boxSizing',
      'width',
      'paddingTop',
      'paddingRight',
      'paddingBottom',
      'paddingLeft',
      'borderTopWidth',
      'borderRightWidth',
      'borderBottomWidth',
      'borderLeftWidth',
      'fontFamily',
      'fontSize',
      'fontWeight',
      'fontStyle',
      'letterSpacing',
      'lineHeight',
      'textTransform',
      'wordSpacing',
      'textIndent',
    ] as const;
    for (const prop of copy) {
      (mirror.style as unknown as Record<string, string>)[prop] =
        (computed as unknown as Record<string, string>)[prop] ?? '';
    }
    mirror.style.position = 'absolute';
    mirror.style.visibility = 'hidden';
    mirror.style.whiteSpace = 'pre-wrap';
    mirror.style.overflowWrap = 'break-word';
    mirror.style.top = '0';
    mirror.style.left = '0';

    mirror.textContent = (this.value ?? '').slice(0, caret);
    const marker = document.createElement('span');
    // A zero-width space, so the marker has a box to measure without widening the line.
    marker.textContent = '​';
    mirror.appendChild(marker);

    const parent = field.parentElement ?? document.body;
    parent.appendChild(mirror);
    const left = marker.offsetLeft;
    const top = marker.offsetTop + marker.offsetHeight;
    parent.removeChild(mirror);

    if (!Number.isFinite(left) || !Number.isFinite(top)) return undefined;
    return { left: left - field.scrollLeft, top: top - field.scrollTop };
  }

  // --- List control ---

  private openFor(index: number, query: string) {
    this.triggerIndex = index;
    this.query = query;
    this.activeIndex = this.nextEnabled(0, 1);
    this.caretOffset = (this.popupAnchor ?? 'caret') === 'caret' ? this.measureCaret() : undefined;
    const key = `${index}:${query}`;
    if (this.lastSearch !== key) {
      this.lastSearch = key;
      this.emptyTortillaMentionSearch.emit({ trigger: (this.value ?? '')[index] ?? '', query });
    }
  }

  private closeList() {
    this.triggerIndex = -1;
    this.query = '';
    this.activeIndex = -1;
    this.caretOffset = undefined;
    this.lastSearch = undefined;
  }

  private syncFromField(field: HTMLTextAreaElement | HTMLInputElement) {
    const caret = field.selectionStart ?? field.value.length;
    const found = this.detectTrigger(field.value, caret);
    if (!found || this.isDisabled || this.readonly) {
      this.closeList();
      return;
    }
    this.openFor(found.index, found.query);
  }

  private insert(option: MentionOption) {
    if (option.disabled) return;
    const text = this.value ?? '';
    const start = this.triggerIndex;
    if (start < 0) return;
    const trigger = text[start] ?? '';
    const field = this.fieldEl;
    // Replaces up to the selection's end: the caret, or the end of a mention's selected name.
    const caret = field?.selectionEnd ?? start + 1 + this.query.length;
    // A space already there (a mention being replaced kept its own) is reused, not doubled.
    const spaced = /^[ \u00A0]/.test(text.slice(caret));
    const suffix = (this.insertSpace ?? true) && !spaced ? ' ' : '';
    const inserted = `${trigger}${option.value}${suffix}`;
    const next = text.slice(0, start) + inserted + text.slice(caret);

    this.value = next;
    this.closeList();
    this.emptyTortillaMentionInput.emit(next);
    this.emptyTortillaMention.emit({ trigger, option, value: next });

    // The caret goes after the inserted text, not to the end of the field — the whole point is
    // that the reader carries on typing where they were.
    const position = start + inserted.length + (spaced && (this.insertSpace ?? true) ? 1 : 0);
    if (field) {
      field.value = next;
      field.focus();
      try {
        field.setSelectionRange?.(position, position);
      } catch {
        /* not selectable */
      }
      // Picked through a screen reader's activation of the suggestion: its cursor was on the
      // suggestion, which is gone. The field is presented again, the caret where it is.
      if (this.optionFocus.recent()) {
        this.optionFocus.forget();
        this.represent.run(field);
      }
    }
  }

  // --- Handlers ---

  private handleInput = (e: InputEvent) => {
    const field = e.target as HTMLTextAreaElement;
    this.value = field.value;
    this.emptyTortillaMentionInput.emit(field.value);
    this.syncFromField(field);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    // A single-line field submits on Enter, unless the keydown below inserts a mention (it is
    // then prevented, which stops the submit as it stops a native one).
    if (!(this.multiline ?? true)) {
      this.fc.submitOnEnter(e, () => this.emptyTortillaMentionSubmit.emit(this.value ?? ''));
    }
    if (this.isDisabled || this.readonly) return;
    // The user goes on by key: a pick that follows is the keyboard's, not a reader's.
    this.optionFocus.forget();
    // A composing IME owns Enter, Tab, the arrows and Escape (accept, walk or dismiss its
    // candidates) — even with the list open on the composing text.
    if (isComposing(e)) return;

    // Arrow keys and clicks move the caret without firing `input`, so the list has to be
    // re-evaluated afterwards or it would keep filtering on a query the caret has left.
    if (!this.isOpen) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        queueMicrotask(() => this.fieldEl && this.syncFromField(this.fieldEl));
      }
      return;
    }

    const options = this.filteredOptions;
    // With a modifier the key is the textarea's (Shift+Home selects, Ctrl+End jumps, Alt+Arrow
    // is the browser's); only Escape closes the list whatever is held.
    if (
      e.key !== 'Escape' &&
      e.key !== 'ArrowLeft' &&
      e.key !== 'ArrowRight' &&
      hasModifier(e, e.key === 'Enter' || e.key === 'Tab' ? ['shift'] : [])
    ) {
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this.activeIndex = this.nextEnabled(this.activeIndex + 1, 1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        this.activeIndex = this.nextEnabled(this.activeIndex - 1, -1);
        break;
      case 'Home':
        e.preventDefault();
        this.activeIndex = this.nextEnabled(0, 1);
        break;
      case 'End':
        e.preventDefault();
        this.activeIndex = this.nextEnabled(options.length - 1, -1);
        break;
      case 'Enter':
      case 'Tab': {
        const option = options[this.activeIndex];
        if (!option) return;
        // Only swallowed when it will actually insert something — otherwise Enter must still
        // put a newline in the textarea and Tab must still leave the field.
        e.preventDefault();
        this.insert(option);
        break;
      }
      case 'Escape':
        e.preventDefault();
        // Closes the list only; the typed text stays, so Escape is never destructive.
        this.closeList();
        break;
      case 'ArrowLeft':
      case 'ArrowRight':
        queueMicrotask(() => this.fieldEl && this.syncFromField(this.fieldEl));
        break;
      default:
        break;
    }
  };

  /** Focus lent to a suggestion a screen reader activated, and handed straight back. */
  private optionFocus = createOptionFocusHandOver(() => this.host);

  /**
   * The field's leave and return after a pick made that way (`utils/option-focus.ts`, "After
   * the pick: the field is presented again"): the reader's cursor was on the suggestion, and
   * TalkBack dropped it to the top of the page once the list was gone. A blur that turns out
   * real (focus went elsewhere meanwhile) is handled as any other.
   */
  private represent = createRepresenter({ left: (e) => this.handleBlur(e) });

  /**
   * Neither is the field being left: the native `focusout` and `focusin` of the hand-over and
   * of that leave and return stop here, so an ancestor that answers them (a form that checks
   * on blur) does not take them for a leave.
   */
  @Listen('focusout')
  @Listen('focusin')
  shieldHandOver(e: FocusEvent) {
    if (this.represent.owns(e) || isHandOverEvent(e, this.fieldEl, this.host)) e.stopPropagation();
  }

  private handleFocus = (e: FocusEvent) => {
    // Back after a reader's pick (`represent`), or put back early by the user: never left.
    if (this.represent.returning()) return;
    // Back from a suggestion a screen reader focused on its way to clicking it: never left.
    if (this.optionFocus.returning()) return;
    this.focused = true;
    this.committed = this.value ?? '';
    this.emptyTortillaMentionFocus.emit(e);
  };

  private handleBlur = (e: FocusEvent) => {
    // The leave `represent` makes on purpose: kept, and handled only if focus does not return.
    if (this.represent.leaving(e)) return;
    // To one of the list's own suggestions (focusable for touch screen readers): the listbox
    // hands focus back at once and the click that picks follows. Nothing closes or commits.
    if (this.optionFocus.leaving(e)) return;
    this.focused = false;
    this.closeList();
    const previous = this.committed;
    const next = this.value ?? '';
    if (next !== previous) {
      commitChange(
        this.emptyTortillaMentionChange,
        next,
        previous,
        (v) => {
          this.value = v;
          this.syncControl();
        },
        () => this.fc.sync(),
      );
      this.committed = this.value ?? '';
    }
    this.emptyTortillaMentionBlur.emit(e);
  };

  /**
   * A click into a mention already in the text selects its name and lists everyone — the same
   * affordance as a chip in the rich-text editor: choosing again replaces the whole mention,
   * typing replaces the name (the trigger stays) and narrows the list as usual.
   */
  private handleFieldClick = () => {
    const field = this.fieldEl;
    if (!field) return;
    if (!this.isDisabled && !this.readonly) {
      const existing = findMentionAt(
        field.value,
        field.selectionStart ?? 0,
        this.triggerChars,
        this.optionList(),
      );
      if (existing) {
        try {
          field.setSelectionRange?.(existing.index + 1, existing.end);
        } catch {
          /* not selectable */
        }
        this.openFor(existing.index, '');
        return;
      }
    }
    this.syncFromField(field);
  };

  private buildDescribedby(): string | undefined {
    return describedBy(this.resolvedId(), {
      helper: hasHelper(this.host, this.helperText),
      error: !!this.invalid,
      extra: this.ariaDescribedby,
    });
  }

  /** Wording of the live region; overridable so the count is not stuck in English. */
  private statusText(count: number): string {
    if (count === 0) return this.emptyText ?? 'No results';
    return formatCount(
      this.statusTemplate ?? DEFAULT_STATUS,
      count,
      resolveLocale(this.host, this.locale),
    );
  }

  private getState(): string {
    return controlState({
      disabled: this.isDisabled,
      readonly: this.readonly,
      invalid: this.invalid,
      focused: this.focused,
    });
  }

  /**
   * The pointer is over an option. Checked against the list as it is *now*: the hover can
   * come from the render before the last keystroke narrowed it, carrying an index into the
   * longer list.
   */
  private hoverOption(index: number) {
    const option = this.filteredOptions[index];
    if (option && !option.disabled) this.activeIndex = index;
  }

  render() {
    const id = this.resolvedId();
    const state = this.getState();
    const isOpen = this.isOpen;
    const options = this.filteredOptions;
    const activeId =
      isOpen && this.activeIndex >= 0 && options[this.activeIndex]
        ? this.optionId(this.activeIndex)
        : undefined;

    const labelId = `${id}-label`;
    const hasLabel = !!this.label || hasSlotContent(this.host, 'label');
    // An `ariaLabelledby`, else a `<label for>` pointing at the host, when there is no own name.
    const labelledby =
      this.ariaLabelledby ?? (!hasLabel && !this.ariaLabel ? this.fc.labelIds() : undefined);

    const fieldProps = {
      ref: (el?: HTMLTextAreaElement | HTMLInputElement) => (this.fieldEl = el),
      'data-part': 'input',
      'data-state': state,
      class: this.inputClass,
      id,
      // No name and no form owner: the host submits, validates and resets.
      form: NO_FORM,
      value: this.value,
      placeholder: this.placeholder,
      disabled: this.isDisabled,
      required: this.required,
      readOnly: this.readonly,
      // Not role="combobox", and deliberately no aria-expanded — see the class doc.
      'aria-label': hasLabel ? undefined : (this.ariaLabel ?? undefined),
      'aria-labelledby': hasLabel ? undefined : labelledby,
      'aria-autocomplete': 'list',
      'aria-controls': this.listboxId,
      'aria-activedescendant': activeId,
      'aria-invalid': this.invalid ? 'true' : undefined,
      'aria-required': this.required ? 'true' : undefined,
      'aria-describedby': this.buildDescribedby(),
      onInput: this.handleInput,
      onKeyDown: this.handleKeyDown,
      onFocus: this.handleFocus,
      onBlur: this.handleBlur,
      onClick: this.handleFieldClick,
    };

    const anchored = this.caretOffset;
    // The caret measurement is a physical x offset and is correct in both directions, but the
    // field-anchored fallback is not: `left: 0` in RTL parks the popup against the field's
    // *end* rather than its start. Same class of mistake as the status indicator's translate
    // — a logical intent expressed with a physical property.

    return (
      <div data-empty-tortilla-component-name="mention" data-state={state} class={this.outerClass}>
        <empty-tortilla-field
          errorLive={this.errorLive}
          for={id}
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
            data-part="input-wrapper"
            data-state={state}
            class={this.inputWrapperClass}
            ref={(el) => (this._wrapperEl = el)}
          >
            {(this.multiline ?? true) ? (
              <textarea {...fieldProps} rows={this.rows ?? 3} />
            ) : (
              <input {...fieldProps} type="text" />
            )}

            {/*
              The popup floats inside `empty-tortilla-popover` (manual mode), anchored to the
              measured caret through a virtual element, or to the field when the caret cannot
              be measured. Shared with rich-text — see `utils/mention-list.tsx`.
            */}
            <MentionList
              id={this.listboxId}
              open={isOpen}
              anchor={this._popupAnchor(anchored)}
              anchored={anchored ? 'caret' : 'field'}
              options={options}
              activeIndex={this.activeIndex}
              slots={mentionSlotNames(this.optionList())}
              labelledby={hasLabel ? labelId : labelledby}
              label={this.label ?? this.ariaLabel ?? undefined}
              emptyText={this.emptyText}
              listboxClass={this.listboxClass}
              optionClass={this.optionClass}
              emptyClass={this.emptyClass}
              onPick={(option) => this.insert(option)}
              onHover={(index) => this.hoverOption(index)}
              onPopoverEvent={this.stopPopoverEvent}
            />
          </div>

          <SrStatus
            live={this.live}
            part="status"
            text={isOpen ? this.statusText(options.length) : ''}
          />

          <slot name="helper" slot="helper" />

          <slot name="error" slot="error" />
        </empty-tortilla-field>
      </div>
    );
  }
}
