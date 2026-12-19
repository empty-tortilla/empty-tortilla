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
import {
  adoptHostAria,
  booleanAttribute,
  commitChange,
  controlState,
  describedBy,
  formControl,
  hasHelper,
  watchHostWrites,
} from '../../../utils/form-control';
import { resolveLocale } from '../../../utils/locale';
import {
  detectMentionTrigger,
  filterMentionOptions,
  nextEnabledMention,
  type MentionInsert,
  type MentionOption,
  type MentionQuery,
} from '../../../utils/mention';
import { MentionList, mentionOptionId, mentionSlotNames } from '../../../utils/mention-list';
import { jsonProp, toList } from '../../../utils/prop-value';
import type { SearchFilterMode } from '../../../utils/search-match';
import {
  DEFAULT_ALLOWED_TAGS,
  isSanitized,
  sanitizeHtml,
  sanitizeUrl,
  trustedHTML,
  type SanitizeHtmlOptions,
} from '../../../utils/sanitize-html';
import { hasSlotContent } from '../../../utils/slots';
import { SrStatus } from '../../../utils/sr-status';
import { uniqueId } from '../../../utils/id';
import { createOptionFocusHandOver, isHandOverEvent } from '../../../utils/option-focus';
import { hasModifier, isComposing } from '../../../utils/keys';
import { type LiveMode } from '../../../utils/live';
import { whileConnected } from '../../../utils/while-connected';
import { observeMutations, type MutationWatch } from '../../../utils/observe-children';
import { NOT_DRAWN_STYLE } from '../../../utils/visually-hidden';

/** What `emptyTortillaRichTextMentionClick` reports about the chip. */
export interface RichTextMentionClick {
  trigger: string;
  value: string;
  label: string;
  element: HTMLElement;
}

/** Commands with an on/off state at the caret, the only ones a toolbar control toggles. */
const TOGGLE_COMMANDS = new Set([
  'bold',
  'italic',
  'underline',
  'strikethrough',
  'subscript',
  'superscript',
  'insertorderedlist',
  'insertunorderedlist',
  'justifyleft',
  'justifycenter',
  'justifyright',
  'justifyfull',
]);

/**
 * The commands `format()` (and so a toolbar control) runs; anything else is ignored. The ones
 * that take markup or a URL have their value checked first (see `format()`).
 */
const ALLOWED_COMMANDS = new Set([
  ...TOGGLE_COMMANDS,
  'indent',
  'outdent',
  'formatblock',
  'removeformat',
  'undo',
  'redo',
  'inserthorizontalrule',
  'insertparagraph',
  'insertlinebreak',
  'inserttext',
  'delete',
  'forwarddelete',
  'selectall',
  'unlink',
  'createlink',
  'insertimage',
  'inserthtml',
]);

/** The blocks `formatBlock` may make. */
const BLOCKS = new Set(['p', 'div', 'pre', 'blockquote', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

/** A block name as `queryCommandValue('formatBlock')` and `data-value` may spell it: `<H2>`, `h2`. */
const blockName = (value: string | null | undefined) =>
  (value ?? '').toLowerCase().replace(/[<>]/g, '').trim();

/** Marks a toolbar control the lock disabled, so unlocking undoes only that. */
const LOCK_MARK = 'data-rich-text-locked';

const DEFAULT_STATUS: CountTemplate = {
  one: '{count} result available',
  other: '{count} results available',
};

/**
 * `empty-tortilla-rich-text` — a `contenteditable` editor with a toolbar slot, @mentions,
 * and no engine.
 *
 * The value is HTML. The editor is the browser's own editing surface; the toolbar is whatever
 * controls you slot in, each naming a command with `data-command` (`bold`, `italic`,
 * `insertUnorderedList`, `formatBlock` with `data-value="h2"`, …) and the component runs it
 * through `document.execCommand` on the editor's current selection. Keyboard shortcuts
 * (`Ctrl/⌘+B/I/U`) are the browser's. No schema, no serialiser, no plugins: for a document
 * editor reach for a real engine; for a comment box, a note, a description field with a few
 * formats and a way to mention someone, this is the whole thing.
 *
 * ```html
 * <empty-tortilla-rich-text name="body" label="Description">
 *   <button slot="toolbar" data-command="bold">Bold</button>
 *   <button slot="toolbar" data-command="italic">Italic</button>
 * </empty-tortilla-rich-text>
 * ```
 *
 * ## The toolbar is a toolbar
 * The slotted controls are wrapped in a composed `empty-tortilla-toolbar`: one Tab stop,
 * arrows between them. Pressing a control keeps the editor's selection — the pointer-down is
 * cancelled so focus never leaves the text — and every control whose command is active at the
 * caret gets `aria-pressed="true"`, so a stylesheet can show which formats are on. Only toggle
 * commands carry `aria-pressed` (`bold`, `italic`, `underline`, `strikeThrough`, `subscript`,
 * `superscript`, the two lists, the four `justify*`) and `formatBlock` with a `data-value`,
 * which is pressed while the caret is in that block; a one-shot command (`undo`,
 * `removeFormat`, `insertHorizontalRule`, …) is a plain button and carries none.
 *
 * **Name every slotted control.** The controls are yours, so their accessible names are too:
 * the component adds the pressed state, never a name. A control that shows only a glyph or a
 * letter is read as that glyph ("B, toggle button", "• List"), so give it a name in its own
 * text or an `aria-label` in the page's language (`<button slot="toolbar"
 * data-command="bold" aria-label="Bold"><b>B</b></button>`). An `aria-label` is read by every
 * screen reader on a button; a `title` alone is not, and an icon needs `aria-hidden="true"` so
 * it is not read beside the name.
 *
 * Only editing commands run: the toggles above, `indent`, `outdent`, `formatBlock` (to `p`,
 * `div`, `pre`, `blockquote` or a heading), `removeFormat`, `undo`, `redo`,
 * `insertHorizontalRule`, `insertParagraph`, `insertLineBreak`, `insertText`, `delete`,
 * `forwardDelete`, `selectAll`, `unlink`, `createLink` and `insertImage` (their URL must pass
 * the URL check) and `insertHTML` (its markup is sanitised first). Any other command is
 * ignored.
 *
 * While `disabled` the controls are disabled too (`disabled` on a `<button>`, `aria-disabled`
 * on anything else); while `readonly` they are `aria-disabled="true"`. Only what the component
 * set is taken back when it unlocks — a control the consumer disabled itself stays disabled.
 *
 * ## Mentions
 * Give it `options` and typing a trigger character (`@` by default; `triggers` for `#`, `/`,
 * …) at a word boundary opens a filtered list at the caret — the same model and popup as
 * `empty-tortilla-mention`, with the field swapped for the editor. Choosing an option
 * replaces the trigger and the query with a **mention chip**: a non-editable
 * `<span data-part="mention" data-trigger="@" data-value="ada">@Ada Lovelace</span>` that
 * the caret steps over as one character, followed by a space so the next word starts
 * cleanly. The chip is part of the value — read the mentions back out of the saved HTML with
 * `[data-part="mention"]` — and `emptyTortillaRichTextMention` reports each insertion.
 * `emptyTortillaRichTextSearch` fires as the query changes, for fetching matches (with
 * `manualFilter`). In HTML, `options` is a JSON attribute and `triggers` a comma list or a
 * JSON array.
 *
 * A chip is only markup: anyone can paste one with any text. **On the server, check that a
 * chip's text matches the entity its `data-value` names before you notify or link anyone.**
 *
 * The list never takes focus: the editor keeps it and points at the active option with
 * `aria-activedescendant`, the count is announced through a live region (a `textbox` cannot
 * carry `aria-expanded`), and the keys are the mention field's: Up/Down move, Enter or Tab
 * insert, Escape closes and leaves the text alone (the list stays closed until the query
 * changes: more typing, or the caret somewhere else). The count text (`statusTemplate`) is
 * one string or one per plural form, with the number in `locale`.
 *
 * ### Changing or acting on a mention
 * A chip is one character to the caret: Backspace removes it whole, Shift+Arrow selects it.
 * **Clicking a chip selects it and opens the list with everyone** — the same affordance as a
 * mention already in the mention field — so choosing again replaces the chip whole (the space
 * after it is kept), typing replaces the name while the chip's trigger stays and narrows the
 * list, and Escape leaves the chip as it was. The click also fires
 * **`emptyTortillaRichTextMentionClick`** with the chip's trigger, value, label and element, for a
 * profile card, a link, a menu. The keyboard route to the same list and event: select the
 * chip (Shift+Arrow) and press Enter. While `readonly` or `disabled` a click still fires the
 * event, selects nothing and opens nothing.
 *
 * ## Everything else is HTML at the caret
 * `insertHtml()` puts markup where the caret is — an emoji from a picker, a link from a
 * dialog, an image once it has uploaded — and reads the value back. Anything a toolbar cannot
 * express as a command with a fixed `data-value` goes through it.
 *
 * ## Sanitised on the way in and out
 * The value is HTML, and HTML from a browser is untrusted on both sides. Every path into the
 * editor and out of it runs through the library's sanitiser (an allowlist built on the DOM,
 * never on strings): a `value` set from outside, a paste or drop, markup given to
 * `insertHtml()` or `format('insertHTML', …)`, and what the editor emits (the events and the
 * form value) — scripts, event handlers, `style`, `javascript:` URLs, foreign content and the
 * mutation-XSS tricks that survive regex filters are gone before anything renders. An edit
 * that adds only allowed markup is not sanitised again, so typing stays cheap in a long text.
 *
 * `sanitizeOptions` changes the allowlist (`allowedTags`, `allowedAttributes`,
 * `allowedSchemes`, `allowDataAttributes`; a JSON attribute in HTML) — to keep an `<img>` once
 * it has uploaded, say: `{ allowedTags: [...DEFAULT_ALLOWED_TAGS, 'img'], allowedAttributes:
 * { ...DEFAULT_ALLOWED_ATTRIBUTES, img: ['src', 'alt'] } }`. `sanitize` switches the sanitiser
 * off for a consumer who runs their own.
 *
 * **This protects the editor and your DOM; it is not a substitute for sanitising again on the
 * server.** The browser is the attacker's machine and the value it sends can be anything — never
 * trust client HTML.
 *
 * Under a Trusted Types CSP (`require-trusted-types-for 'script'`), allow the library's policy
 * with `trusted-types empty-tortilla`: the editor writes only sanitised markup through it. With
 * `sanitize` off the markup is written as a plain string, which such a CSP refuses.
 *
 * ## Value and form
 * `value` is the current HTML. Typing (or a toolbar command) updates it and fires
 * `emptyTortillaRichTextInput`; leaving the editor after an edit fires
 * `emptyTortillaRichTextChange`, which is cancelable: `preventDefault()` puts back the HTML the
 * editor had when it was focused. Writing `value` from script, even with the HTML it already
 * holds, always updates the editor and fires nothing. `defaultValue` is the start HTML and what
 * a form reset returns to (without one, the HTML the editor loaded with).
 *
 * The host takes part in its form: it submits `value` under `name` (an empty editor sends
 * `""`), follows `form="id"`, resets, is restored by the browser, and is disabled by a
 * `<fieldset disabled>`. A read-only editor is submitted but never invalid. `required` fails
 * while there is no text (`valueMissing`, with `requiredMessage`), `invalid` with `errorText`;
 * the validity is the host's (`checkValidity()`, `reportValidity()`, `validity`, …), reported
 * against the editor. A `<label for>` pointing at the host names the editor and focuses it.
 *
 * ## Label, helper and error
 * The chrome is the composed `empty-tortilla-field`, as for every other form control: a label
 * (prop or slot) names the editor through `aria-labelledby` and shows the required indicator,
 * the helper and error (prop or slot) describe it, and a click on the label focuses the editor.
 * Without a label, `ariaLabel` or `ariaLabelledby` names it.
 *
 * ## Slots
 * - `label` — the label content; falls back to the `label` prop
 * - `helper` — helper text under the editor; falls back to the `helperText` prop
 * - `error` — the error message; falls back to `errorText`; only rendered when `invalid` is set
 * - `toolbar` — the formatting controls (`[data-command]`, optional `[data-value]`)
 * - `placeholder` — replaces the `placeholder` text
 * - a slot named by an option's `slot` — rich content for that row of the mention list
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `labelClass`, `toolbarClass`, `editorClass`, `placeholderClass`, `mentionClass`, `listboxClass`, `optionClass`, `emptyClass`, `helperClass`, `errorClass`
 * - **State CSS**: `[data-empty-tortilla-component-name="rich-text"][data-state="focused"|"disabled"|"readonly"|"invalid"|"default"]`; `[data-part="editor"][data-empty="true"]`; `[data-part="option"][data-state="active"|"disabled"|"default"]`
 *
 * The outer element carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="rich-text"]` or the `empty-tortilla-rich-text` tag.
 * @part toolbar - Wrapper around the composed toolbar
 * @part editor - The `contenteditable` surface (`role="textbox"`, `aria-multiline`)
 * @part placeholder - Shown while the editor is empty
 * @part mention - An inserted mention chip, inside the editor (`data-trigger`, `data-value`); a click selects it, opens the list to replace it, and fires `emptyTortillaRichTextMentionClick`
 * @part listbox - `<div>` box of the mention popup (`listboxClass`, `data-anchor`), inside the composed popover: the composed `empty-tortilla-listbox` and its `<ul role="listbox">` sit inside it, beside the `empty` part
 * @part option - `<li role="option">` for each match (rendered by the composed listbox)
 * @part option-label - The option's primary text; not rendered for a projected option
 * @part option-description - The option's secondary text, when it has one
 * @part empty - `<div>` shown in place of the hidden listbox when the query matches nothing
 * @part status - Visually-hidden live region announcing how many options are available
 * @part helper - Helper text `<span>` (rendered by the composed field)
 * @part error - Error text `<span>`, `role="alert"` (rendered by the composed field)
 *
 * The label is the composed field's `empty-tortilla-label`, one level deeper (`labelClass`).
 */
@Component({
  tag: 'empty-tortilla-rich-text',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaRichText {
  @Element() host!: HTMLElement;

  private editorEl?: HTMLElement;
  private _generatedId?: string;
  /** The HTML the editor loaded with: the reset target when there is no `defaultValue`. */
  private loaded?: string;
  /** The HTML when the editor was focused: what a prevented Change puts back. */
  private committed = '';
  /** The editor's markup as last read or written here, so a render skips an unchanged value. */
  private lastRead?: string;
  /** Set while this component writes `value` from the editor, which is already up to date. */
  private reading = false;
  /** A change the mutation observer saw outside an edit that the allowlist refuses. */
  private pendingClean = false;
  private observer?: MutationWatch;

  private fc = formControl({
    name: () => this.name,
    // An empty editor submits "", as a text field does.
    value: () => this.value ?? '',
    anchor: () => this.editorEl,
    validity: () => {
      if (this.invalid) return { flags: { customError: true }, message: this.errorText };
      if (this.required && !this.hasText(this.value)) {
        return {
          flags: { valueMissing: true },
          message: this.errorText || (this.requiredMessage ?? 'Fill in this field'),
        };
      }
      return undefined;
    },
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: ([html]) => {
      this.value = this.clean(html ?? '');
    },
  });

  /**
   * The editor's mutations, while connected: what an edit added is checked against the
   * allowlist instead of sanitising the whole document on every keystroke.
   */
  private wiring = whileConnected(() => {
    const editor = this.editorEl;
    if (!editor) return;
    const watch = observeMutations(
      editor,
      (records) => {
        if (this.unclean(records)) this.pendingClean = true;
      },
      { childList: true, subtree: true, attributes: true },
    );
    if (!watch) return;
    this.observer = watch;
    return () => {
      watch.stop();
      this.observer = undefined;
    };
  });

  /**
   * The current HTML. A user edit updates it; writing it always updates the editor, even with
   * the HTML it already holds.
   */
  @Prop({ mutable: true }) value?: string;

  /** The start HTML when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string;

  /** The name the value is submitted under. Works as an attribute or a property. */
  @Prop() name?: string;

  /** Visible label and the editor's accessible name. */
  @Prop() label?: string;

  /** Invisible accessible name for the editor when there is no visible `label`. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the editor, in place of a visible label. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Helper text under the editor. */
  @Prop() helperText?: string;

  /** Error text, shown when `invalid`. */
  @Prop() errorText?: string;

  /** Shown while the editor is empty. */
  @Prop() placeholder?: string;

  /** Accessible name for the toolbar. */
  @Prop() toolbarLabel: string = 'Formatting';

  /** Disables editing and the toolbar (its controls are disabled too). */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Shows the content without allowing changes. */
  @Prop({ reflect: true }) readonly?: boolean;

  /**
   * Non-empty content is required for the form to be valid: while empty the editor fails
   * constraint validation with `valueMissing`, and a native submit focuses it and shows
   * `requiredMessage`.
   */
  @Prop({ reflect: true }) required?: boolean;

  /**
   * Validation message while `required` and the editor is empty, when no `errorText` is set
   * (an `errorText` is the message for every failure).
   */
  @Prop() requiredMessage: string = 'Fill in this field';

  /** Marks the editor invalid. */
  @Prop({ reflect: true }) invalid?: boolean;

  /** Extra ids for the editor's `aria-describedby`. */
  @Prop() ariaDescribedby?: string;

  /** Id for the editor. */
  @Prop() editorId?: string;

  /**
   * Run every value through the built-in allowlist sanitiser — on the way in
   * (a set `value`, a paste, `insertHtml()`) and on the way out (events, form value). Off only
   * for a consumer who sanitises themselves; the server must still sanitise again either way.
   */
  @Prop() sanitize: boolean = true;

  /**
   * The sanitiser's allowlist (`allowedTags`, `allowedAttributes`, `allowedSchemes`,
   * `allowDataAttributes`), replacing the defaults; a JSON attribute in HTML. See the class doc.
   */
  @Prop() sanitizeOptions?: SanitizeHtmlOptions | string;

  // --- Mentions ---

  /** Characters that open the mention list at a word boundary. In HTML: a comma list or JSON. */
  @Prop() triggers: string[] | string = ['@'];

  /** The mentionable entities; none, and no list ever opens. In HTML: a JSON array. */
  @Prop() options: MentionOption[] | string = [];

  /** One or more built-in match modes (OR-composed); see `search-match.ts`. */
  @Prop() filterMode: SearchFilterMode | SearchFilterMode[] = 'contains';

  /** Filter against `label` and `description` as well as `value`. */
  @Prop() searchDescription: boolean = true;

  /** Allow the query to contain spaces, for entities whose names do. */
  @Prop() allowSpaces: boolean = false;

  /** Caps the number of options shown, best-scored first. */
  @Prop() maxResults?: number;

  /** Insert a space after the mention chip, so the next word starts cleanly. */
  @Prop() insertSpace: boolean = true;

  /** `attr="false"` turns each of these off, as on any other component (`booleanAttribute`). */
  @AttrDeserialize('sanitize')
  @AttrDeserialize('searchDescription')
  @AttrDeserialize('insertSpace')
  readBooleanAttribute(value: string | null): boolean {
    return booleanAttribute(value);
  }

  /**
   * Skip local filtering and show `options` exactly as given — for when a consumer is fetching
   * matches itself in response to `emptyTortillaRichTextSearch`.
   */
  @Prop() manualFilter: boolean = false;

  /** Text shown when the query matches nothing. Leave unset to close the list instead. */
  @Prop() emptyText?: string;

  /**
   * Wording of the live region announcing how many options are available: one string, or one
   * per plural form (`{ one, other, … }`, JSON in HTML). `{count}` is the number. When nothing
   * matches, `emptyText` is announced instead.
   */
  @Prop() statusTemplate: CountTemplate = DEFAULT_STATUS;

  /** BCP 47 locale for the numbers this component shows; the closest `lang` when unset. */
  @Prop() locale?: string;

  /**
   * Which side of the caret the mention list prefers; it flips to the other when there is no
   * room. `top-start` suits an editor at the bottom of a surface (a chat composer).
   */
  @Prop() popupPlacement: 'bottom-start' | 'top-start' = 'bottom-start';

  // --- Class props ---

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the label. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the composed toolbar. */
  @Prop() toolbarClass?: string;

  /** CSS class(es) on the editor. */
  @Prop() editorClass?: string;

  /** CSS class(es) on the placeholder. */
  @Prop() placeholderClass?: string;

  /** CSS class(es) on each inserted mention chip. */
  @Prop() mentionClass?: string;

  /** CSS class(es) on the `listbox` part — the mention popup's box around the options. */
  @Prop() listboxClass?: string;

  /** CSS class(es) on each mention option `<li>`. */
  @Prop() optionClass?: string;

  /** CSS class(es) on the mention list's empty-state element. */
  @Prop() emptyClass?: string;

  /** CSS class(es) on the helper text. */
  @Prop() helperClass?: string;

  /** CSS class(es) on the error text. */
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

  /** Fires on every edit, with the HTML. */
  @Event() emptyTortillaRichTextInput!: EventEmitter<string>;

  /**
   * Fires when the editor loses focus after edits, with the HTML. Cancelable:
   * `preventDefault()` puts back the HTML the editor had when it was focused.
   */
  @Event({ cancelable: true }) emptyTortillaRichTextChange!: EventEmitter<string>;

  /** Fires whenever the active mention query changes — the hook for fetching matches. */
  @Event() emptyTortillaRichTextSearch!: EventEmitter<MentionQuery>;

  /** Fires when a mention chip is inserted; `value` is the HTML after insertion. */
  @Event() emptyTortillaRichTextMention!: EventEmitter<MentionInsert>;

  /**
   * Fires when a mention chip is clicked (which also selects it and opens the list, so a
   * choice or typing replaces it), or when a selected chip is activated with Enter.
   */
  @Event() emptyTortillaRichTextMentionClick!: EventEmitter<RichTextMentionClick>;

  /** Fires when the editor gains focus. */
  @Event() emptyTortillaRichTextFocus!: EventEmitter<FocusEvent>;

  /** Fires when the editor loses focus. */
  @Event() emptyTortillaRichTextBlur!: EventEmitter<FocusEvent>;

  @State() private focused = false;
  @State() private empty = true;
  @State() private formDisabled = false;
  @State() private hasToolbar = false;
  @State() private activeIndex = -1;
  /** Offset of the trigger character in `triggerNode`, or -1 while the list is closed. */
  @State() private triggerIndex = -1;
  @State() private query = '';
  private dirty = false;
  /** The text node the open mention query lives in. */
  private triggerNode?: Text;
  /** A live, collapsed range at the caret while the list is open — what the popup anchors to. */
  private caretRange?: Range;
  /** The chip a click or Enter opened the list for: a choice replaces it whole. */
  private replacingChip?: HTMLElement;
  /** The query the last `emptyTortillaRichTextSearch` was emitted for, so it fires only on change. */
  private lastSearch?: string;
  /**
   * The query Escape closed. The browser reports a caret move a task after the keystroke that
   * made it, so a `selectionchange` can still be queued when Escape lands; re-reading the same
   * caret then would open the list again straight after it was closed. Typing on or moving the
   * caret makes a different query, and the list comes back for that one. Held as the text node
   * and the `lastSearch` key (trigger offset and query) of the list that was open.
   */
  private dismissed?: [Text, string | undefined];

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old HTML back) still reaches the editor.
    watchHostWrites(this.host, ['value'], () => {
      if (!this.reading) this.pushValue(true);
    });
    // After a move: the observer comes back, and anything changed meanwhile is checked once.
    if (this.wiring.resume()) this.pendingClean = true;
  }

  componentWillLoad() {
    this._generatedId = this._generatedId ?? uniqueId('empty-tortilla-rich-text');
    this.hasToolbar = hasSlotContent(this.host, 'toolbar');
    if (this.loaded === undefined) {
      if (this.value === undefined && this.defaultValue !== undefined) {
        this.value = this.defaultValue;
      }
      if (this.value !== undefined) {
        const clean = this.clean(this.value);
        if (clean !== this.value) this.value = clean;
      }
      this.loaded = this.value ?? '';
      this.committed = this.loaded;
    }
    this.empty = !this.hasText(this.value);
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
    // Settled explicitly: a class-field initializer on @State is not applied on the first
    // render pass any more than one on @Prop is, and `undefined < 0` is false.
    this.triggerIndex = this.triggerIndex ?? -1;
    this.activeIndex = this.activeIndex ?? -1;
    this.query = this.query ?? '';
  }

  componentDidLoad() {
    this.pushValue();
    this.wiring.start();
  }

  componentDidRender() {
    // Skipped when the value is what the editor last held, so this never fights the typing.
    this.pushValue();
    this.syncControlLock();
    // The editor (the validity anchor) exists only from the first render.
    this.fc.sync();
  }

  disconnectedCallback() {
    // reconnect: the selection is watched only while focused, and the next focus re-adds it.
    this.unwatchSelection();
    this.wiring.stop();
    this.fc.disconnect();
  }

  @Watch('value')
  onValueChange(value: string | undefined) {
    if (value !== undefined) {
      const clean = this.clean(value);
      if (clean !== value) {
        // Re-enters this watcher once with the clean markup, then settles.
        this.value = clean;
        return;
      }
    }
    this.empty = !this.hasText(value);
    this.fc.sync();
  }

  /** A changed allowlist applies to the HTML already there. */
  @Watch('sanitize')
  @Watch('sanitizeOptions')
  onSanitizerChange() {
    this.optionsCache = undefined;
    this.onValueChange(this.value);
  }

  @Watch('invalid')
  @Watch('required')
  @Watch('errorText')
  @Watch('requiredMessage')
  onValidityChange() {
    this.fc.sync();
  }

  @Watch('readonly')
  @Watch('disabled')
  onLockChange() {
    if (this.locked) this.closeMention();
  }

  /**
   * Back to `defaultValue` (else the loaded HTML). A reset is not an edit, but a bound model
   * must hear it: Change fires when the HTML changed, and cannot be prevented.
   */
  formResetCallback() {
    const next = this.clean(this.defaultValue ?? this.loaded ?? '');
    const changed = next !== (this.value ?? '');
    this.value = next;
    this.committed = next;
    this.dirty = false;
    this.closeMention();
    this.pushValue(true);
    if (changed) this.emptyTortillaRichTextChange.emit(next);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
    if (disabled) this.closeMention();
  }

  /**
   * Runs an editing command on the current selection — what a slotted `[data-command]`
   * control does when pressed. `value` is the command's argument (`formatBlock` → `'h2'`).
   * Only the commands listed in the class doc run; `insertHTML` markup is sanitised and a
   * `createLink` / `insertImage` URL must pass the URL check, else nothing happens.
   */
  @Method()
  async format(command: string, value?: string): Promise<void> {
    if (this.locked || !this.editorEl) return;
    const name = (command ?? '').toLowerCase();
    if (!ALLOWED_COMMANDS.has(name)) return;
    let arg: string | undefined = value;
    if (name === 'inserthtml') {
      const clean = this.clean(value ?? '');
      if (!clean) return;
      arg = this.markup(clean);
    } else if (name === 'createlink' || name === 'insertimage') {
      arg = sanitizeUrl(value ?? '', this.sanitizeOpts.allowedSchemes);
      if (!arg) return;
    } else if (name === 'formatblock') {
      const block = blockName(value);
      if (!BLOCKS.has(block) || (this.sanitizing && !this.allowedTags.has(block))) return;
    } else if (name !== 'inserttext') {
      arg = undefined;
    }
    this.editorEl.focus();
    document.execCommand(command, false, arg);
    this.readValue();
    this.syncPressed();
  }

  /**
   * Inserts markup at the caret (replacing the selection, if any) and reads the value back —
   * an emoji, a link, an image, anything a fixed toolbar command cannot say. The markup is
   * sanitised first.
   */
  @Method()
  async insertHtml(html: string): Promise<void> {
    if (this.locked || !this.editorEl) return;
    this.editorEl.focus();
    document.execCommand('insertHTML', false, this.markup(this.clean(html)));
    this.readValue();
  }

  /** Focuses the editor. */
  @Method()
  async setFocus(): Promise<void> {
    this.editorEl?.focus();
  }

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  private get locked(): boolean {
    return this.isDisabled || !!this.readonly;
  }

  private resolvedId(): string {
    return this.editorId ?? this._generatedId ?? '';
  }

  private get listboxId(): string {
    return `${this.resolvedId()}-listbox`;
  }

  private optionId(index: number): string {
    return mentionOptionId(this.listboxId, index);
  }

  private hasText(html: string | undefined): boolean {
    if (!html) return false;
    // A lone <br> or empty block is what the browser leaves behind when everything is deleted.
    return (
      html
        .replace(/<br\s*\/?>/gi, '')
        .replace(/<[^>]*>/g, '')
        .trim().length > 0
    );
  }

  /** The mentionable entities, from a property or a JSON attribute. */
  private get mentionOptions(): MentionOption[] {
    const options = jsonProp<MentionOption[]>(this.options);
    return Array.isArray(options) ? options : [];
  }

  private get sanitizing(): boolean {
    return this.sanitize ?? true;
  }

  private optionsCache?: SanitizeHtmlOptions;

  /** `sanitizeOptions`, from a property or a JSON attribute. */
  private get sanitizeOpts(): SanitizeHtmlOptions {
    if (!this.optionsCache) {
      this.optionsCache = jsonProp<SanitizeHtmlOptions>(this.sanitizeOptions) ?? {};
    }
    return this.optionsCache;
  }

  private get allowedTags(): Set<string> {
    return new Set(this.sanitizeOpts.allowedTags ?? DEFAULT_ALLOWED_TAGS);
  }

  /** Sanitised markup for a Trusted Types sink; unsanitised markup (sanitize off) as it is. */
  private markup(html: string): string {
    return this.sanitizing ? trustedHTML(html) : html;
  }

  /**
   * Puts `value` into the editor. Skipped when it is the markup the editor last held (every
   * render calls this); `force` compares with the editor itself, for a same-value write.
   */
  private pushValue(force = false) {
    const el = this.editorEl;
    if (!el) return;
    const next = this.value ?? '';
    if (!force && next === this.lastRead) return;
    if (el.innerHTML !== next) el.innerHTML = this.markup(next);
    this.lastRead = next;
    // The editor's own write is clean: nothing for the observer to check.
    this.observer?.take();
    this.pendingClean = false;
  }

  /** The allowlist pass, or the markup as it came when `sanitize` is off. */
  private clean(html: string): string {
    return this.sanitizing ? sanitizeHtml(html, this.sanitizeOpts) : html;
  }

  /** Whether any of these mutations put something into the editor the allowlist refuses. */
  private unclean(records: MutationRecord[]): boolean {
    const editor = this.editorEl;
    if (!editor || !this.sanitizing) return false;
    const opts = this.sanitizeOpts;
    for (const r of records) {
      if (r.type === 'attributes') {
        const target = r.target as Element;
        if (target !== editor && editor.contains(target) && !isSanitized(target, opts)) return true;
      } else if (r.type === 'childList') {
        for (const node of Array.from(r.addedNodes)) {
          if (editor.contains(node) && !isSanitized(node, opts)) return true;
        }
      }
    }
    return false;
  }

  /**
   * Whether the editor needs the allowlist pass now: what changed since the last look, or the
   * whole editor where there is no mutation observer to say.
   */
  private needsClean(): boolean {
    if (!this.sanitizing) return false;
    if (!this.observer) return true;
    const dirty = this.pendingClean || this.unclean(this.observer.take());
    this.pendingClean = false;
    return dirty;
  }

  /**
   * Reads the editor. When the browser left something the allowlist refuses (a pasted
   * `style`, a dropped element), the editor is rewritten with the clean markup and the caret
   * put back where it was, so the DOM and the value never disagree.
   */
  private readValue() {
    const el = this.editorEl;
    if (!el) return;
    let html = el.innerHTML;
    if (this.needsClean()) {
      const clean = this.clean(html);
      if (clean !== html) {
        const caret = this.caretOffset();
        el.innerHTML = this.markup(clean);
        this.observer?.take();
        if (caret !== null) this.restoreCaret(caret);
        html = clean;
      }
    }
    this.lastRead = html;
    this.reading = true;
    try {
      this.value = html;
    } finally {
      this.reading = false;
    }
    this.dirty = true;
    this.emptyTortillaRichTextInput.emit(html);
  }

  /** The selection's focus as a character offset into the editor's text, or null without one. */
  private caretOffset(): number | null {
    const el = this.editorEl;
    if (!el || typeof window === 'undefined' || typeof window.getSelection !== 'function') {
      return null;
    }
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !sel.focusNode || !el.contains(sel.focusNode)) return null;
    const range = document.createRange();
    range.setStart(el, 0);
    range.setEnd(sel.focusNode, sel.focusOffset);
    return range.toString().length;
  }

  /** Puts a collapsed caret back at a character offset, clamped to the text that is there. */
  private restoreCaret(offset: number) {
    const el = this.editorEl;
    if (!el || typeof document.createTreeWalker !== 'function') return;
    const sel = window.getSelection();
    if (!sel) return;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let remaining = offset;
    let node = walker.nextNode() as Text | null;
    let last: Text | null = null;
    while (node) {
      last = node;
      if (remaining <= node.data.length) break;
      remaining -= node.data.length;
      node = walker.nextNode() as Text | null;
    }
    const range = document.createRange();
    if (node) range.setStart(node, remaining);
    else if (last) range.setStart(last, last.data.length);
    else range.setStart(el, el.childNodes.length);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
  }

  /**
   * A paste goes through the allowlist before it lands: the clipboard's HTML when it has any,
   * its text otherwise (as text, so nothing in it can be markup).
   */
  private handlePaste = (e: ClipboardEvent) => {
    if (this.locked || !this.sanitizing) return;
    const data = e.clipboardData;
    if (!data || typeof document.execCommand !== 'function') return;
    const html = data.getData('text/html');
    const text = data.getData('text/plain');
    if (!html && !text) return;
    e.preventDefault();
    if (html) document.execCommand('insertHTML', false, this.markup(this.clean(html)));
    else document.execCommand('insertText', false, text);
    this.readValue();
    this.syncMention();
  };

  // --- Toolbar ---

  private controls(): HTMLElement[] {
    return Array.from(
      this.host.querySelectorAll<HTMLElement>(
        '[slot="toolbar"] [data-command], [slot="toolbar"][data-command]',
      ),
    );
  }

  private handleToolbarPointerDown = (e: Event) => {
    // Keep the selection in the editor: a focused button has no selection to format.
    const control = (e.target as HTMLElement).closest('[data-command]');
    if (control) e.preventDefault();
  };

  private handleToolbarClick = (e: Event) => {
    const control = (e.target as HTMLElement).closest<HTMLElement>('[data-command]');
    if (!control) return;
    // A <button> defaults to type="submit": inside a form, a formatting control would submit
    // it. The command is the whole of what a toolbar click means.
    e.preventDefault();
    if (this.locked) return;
    const command = control.getAttribute('data-command');
    if (!command) return;
    void this.format(command, control.getAttribute('data-value') ?? undefined);
  };

  /**
   * `aria-pressed` on the toggle controls, from the state at the caret. A one-shot command
   * (undo, clear formatting, a rule) is not a toggle and carries none; `formatBlock` with a
   * `data-value` is pressed while the caret is in that block.
   */
  private syncPressed = () => {
    if (typeof document === 'undefined' || typeof document.queryCommandState !== 'function') return;
    for (const control of this.controls()) {
      const command = control.getAttribute('data-command');
      if (!command) continue;
      const name = command.toLowerCase();
      const value = control.getAttribute('data-value');
      let on: boolean;
      try {
        if (name === 'formatblock' && value) {
          const current =
            typeof document.queryCommandValue === 'function'
              ? document.queryCommandValue('formatBlock')
              : '';
          on = blockName(current) === blockName(value);
        } else if (TOGGLE_COMMANDS.has(name)) {
          on = document.queryCommandState(command);
        } else {
          control.removeAttribute('aria-pressed');
          continue;
        }
      } catch {
        // A command the browser does not know: leave it unpressed.
        on = false;
      }
      control.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  };

  /**
   * The toolbar controls follow the lock: disabled with the editor (`disabled` on a button,
   * `aria-disabled` otherwise), `aria-disabled` while read-only. Marked, so unlocking takes
   * back only what was set here and a control the consumer disabled stays disabled.
   *
   * Runs after every render, so it writes only on a change: the composed toolbar watches
   * these attributes, and re-setting them each render would re-sync its tabindex for nothing.
   */
  private syncControlLock() {
    for (const control of this.controls()) {
      const mark = control.getAttribute(LOCK_MARK);
      const wanted = !this.locked
        ? null
        : this.isDisabled && control.tagName === 'BUTTON'
          ? 'disabled'
          : 'aria';
      if (mark === wanted) continue;
      if (mark === 'disabled') control.removeAttribute('disabled');
      if (mark === 'aria') control.removeAttribute('aria-disabled');
      if (mark) control.removeAttribute(LOCK_MARK);
      if (wanted === 'disabled' && !control.hasAttribute('disabled')) {
        control.setAttribute('disabled', '');
        control.setAttribute(LOCK_MARK, 'disabled');
      } else if (wanted === 'aria' && !control.hasAttribute('aria-disabled')) {
        control.setAttribute('aria-disabled', 'true');
        control.setAttribute(LOCK_MARK, 'aria');
      }
    }
  }

  /** The caret moved, by any route: the pressed states and the mention query follow it. */
  private handleSelectionChange = () => {
    this.syncPressed();
    this.syncMention();
  };

  private watchSelection() {
    if (typeof document === 'undefined') return;
    document.addEventListener('selectionchange', this.handleSelectionChange);
  }

  private unwatchSelection() {
    if (typeof document === 'undefined') return;
    document.removeEventListener('selectionchange', this.handleSelectionChange);
  }

  // --- Mentions ---

  private get triggerChars(): string[] {
    // Inline fallback: newSpecPage() drops a non-mutable @Prop's declared default.
    const list = toList(this.triggers);
    return list.length ? list : ['@'];
  }

  private get filteredOptions(): MentionOption[] {
    return filterMentionOptions(this.mentionOptions, this.query ?? '', {
      mode: this.filterMode,
      searchDescription: this.searchDescription ?? true,
      manualFilter: this.manualFilter,
      maxResults: this.maxResults,
    });
  }

  private get isMentionOpen(): boolean {
    if ((this.triggerIndex ?? -1) < 0 || this.locked) return false;
    if (this.filteredOptions.length > 0) return true;
    // With no matches the list closes, unless there is something to say instead.
    return !!this.emptyText;
  }

  /** The collapsed selection inside the editor's text, or nothing to look at. */
  private caretIn(): { node: Text; offset: number; range: Range } | null {
    if (typeof window === 'undefined' || typeof window.getSelection !== 'function') return null;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !sel.isCollapsed || !this.editorEl) return null;
    const range = sel.getRangeAt(0);
    const node = range.startContainer;
    if (!this.editorEl.contains(node) || node.nodeType !== 3) return null;
    return { node: node as Text, offset: range.startOffset, range };
  }

  /**
   * Re-reads the text before the caret for a trigger. A mention query lives inside one text
   * node — a chip, a line break or a format boundary ends it — so the node's own text up to
   * the caret is the whole of what needs scanning.
   */
  private syncMention() {
    if (this.locked || !this.mentionOptions.length) {
      this.closeMention();
      return;
    }
    const chip = this.replacingChip;
    if (chip) {
      // The list opened for a chip stays as long as that chip is what is selected; once it is
      // typed over or the selection moves on, the caret decides again as usual.
      if (chip.isConnected && this.selectedChip() === chip) return;
      this.replacingChip = undefined;
    }
    const caret = this.caretIn();
    const found = caret
      ? detectMentionTrigger(
          caret.node.data,
          caret.offset,
          this.triggerChars,
          this.allowSpaces ?? false,
        )
      : null;
    const key = found ? `${found.index}:${found.query}` : '';
    const dismissed = this.dismissed;
    if (dismissed) {
      if (caret && dismissed[0] === caret.node && dismissed[1] === key) return;
      this.dismissed = undefined;
    }
    if (!caret || !found) {
      this.closeMention();
      return;
    }
    const changed =
      this.triggerNode !== caret.node ||
      this.triggerIndex !== found.index ||
      this.query !== found.query;
    this.triggerNode = caret.node;
    this.caretRange = caret.range.cloneRange();
    this.triggerIndex = found.index;
    this.query = found.query;
    // A new or narrowed query starts from the first match again, as the mention field does.
    if (changed || !this.filteredOptions[this.activeIndex]) {
      this.activeIndex = nextEnabledMention(this.filteredOptions, 0, 1);
    }
    if (this.lastSearch !== key) {
      this.lastSearch = key;
      this.emptyTortillaRichTextSearch.emit({
        trigger: caret.node.data[found.index] ?? '',
        query: found.query,
      });
    }
  }

  private closeMention() {
    if ((this.triggerIndex ?? -1) < 0 && !this.triggerNode && !this.replacingChip) return;
    this.triggerIndex = -1;
    this.query = '';
    this.activeIndex = -1;
    this.triggerNode = undefined;
    this.replacingChip = undefined;
    this.caretRange = undefined;
    this.lastSearch = undefined;
  }

  /**
   * Opens the list for a chip already in the text — everyone, the popup under the chip — so a
   * choice replaces it. Mirrors the mention field's click into an existing mention.
   */
  private openForChip(chip: HTMLElement) {
    if (this.locked || !this.mentionOptions.length) return;
    if (typeof document === 'undefined' || typeof document.createRange !== 'function') return;
    const range = document.createRange();
    range.selectNode(chip);
    this.replacingChip = chip;
    this.triggerNode = undefined;
    this.caretRange = range;
    this.triggerIndex = 0;
    this.query = '';
    this.activeIndex = nextEnabledMention(this.filteredOptions, 0, 1);
    const trigger = chip.getAttribute('data-trigger') ?? this.triggerChars[0] ?? '@';
    const key = `chip:${trigger}`;
    if (this.lastSearch !== key) {
      this.lastSearch = key;
      this.emptyTortillaRichTextSearch.emit({ trigger, query: '' });
    }
  }

  /**
   * A character typed while the list is open for a chip replaces the chip's name, not the
   * chip: the trigger stays in front of it and the list narrows, as in the mention field. A
   * trigger character typed starts a fresh mention of that kind instead.
   */
  private retypeChip(chip: HTMLElement, key: string) {
    const trigger = chip.getAttribute('data-trigger') ?? this.triggerChars[0] ?? '@';
    const text = document.createTextNode(
      this.triggerChars.includes(key) ? key : `${trigger}${key}`,
    );
    chip.replaceWith(text);
    const sel = window.getSelection();
    if (sel) {
      const r = document.createRange();
      r.setStart(text, text.data.length);
      r.collapse(true);
      sel.removeAllRanges();
      sel.addRange(r);
    }
    this.replacingChip = undefined;
    this.readValue();
    this.syncMention();
  }

  /** A zero-size virtual element at the caret; the editor itself when the caret has no box. */
  private mentionAnchor(): ReferenceElement | undefined {
    const range = this.caretRange;
    const editor = this.editorEl;
    if (!range || !editor) return editor;
    return {
      getBoundingClientRect: () => {
        const r = range.getBoundingClientRect();
        // An empty text node has no box: fall back to the editor's start.
        if (r.width === 0 && r.height === 0 && r.x === 0 && r.y === 0) {
          return editor.getBoundingClientRect();
        }
        return r;
      },
    };
  }

  /** Replaces the trigger and query with a chip, puts the caret after it, reads the value. */
  private insertMention(option: MentionOption) {
    if (option.disabled || typeof document === 'undefined') return;
    const old = this.replacingChip;
    const node = this.triggerNode;
    const start = this.triggerIndex ?? -1;
    let trigger: string;
    const range = document.createRange();
    if (old?.isConnected) {
      // The list was opened for a chip: the whole chip goes, its trigger carries over.
      trigger = old.getAttribute('data-trigger') ?? this.triggerChars[0] ?? '@';
      range.selectNode(old);
    } else if (node && start >= 0) {
      const caret = this.caretIn();
      const end =
        caret && caret.node === node
          ? caret.offset
          : Math.min(node.data.length, start + 1 + this.query.length);
      trigger = node.data[start] ?? '';
      range.setStart(node, start);
      range.setEnd(node, end);
    } else {
      return;
    }
    range.deleteContents();

    const chip = document.createElement('span');
    chip.setAttribute('data-part', 'mention');
    chip.setAttribute('data-trigger', trigger);
    chip.setAttribute('data-value', option.value);
    chip.setAttribute('contenteditable', 'false');
    if (this.mentionClass) chip.className = this.mentionClass;
    chip.textContent = `${trigger}${option.label ?? option.value}`;
    range.insertNode(chip);

    // The caret goes after the chip (and its space), where the reader carries on typing —
    // a no-break space, since a plain one at the end of a line has no width to stand on.
    let after: Node = chip;
    // Replacing a chip keeps the space that already followed it rather than adding a second.
    // `insertNode` splits the text node and may leave an empty remainder first: look past it.
    let next = chip.nextSibling;
    while (next && next.nodeType === 3 && (next as Text).data === '') next = next.nextSibling;
    const spaced = next?.nodeType === 3 && /^[\s\u00A0]/.test((next as Text).data);
    if ((this.insertSpace ?? true) && !spaced) {
      const space = document.createTextNode(' ');
      chip.after(space);
      after = space;
    }
    const sel = window.getSelection();
    if (sel) {
      const r = document.createRange();
      r.setStartAfter(after);
      r.collapse(true);
      sel.removeAllRanges();
      sel.addRange(r);
    }

    this.closeMention();
    this.readValue();
    this.emptyTortillaRichTextMention.emit({ trigger, option, value: this.value ?? '' });
  }

  /** The chip a click landed on, if it is one of the editor's own. */
  private chipOf(target: EventTarget | null): HTMLElement | null {
    const chip = (target as HTMLElement | null)?.closest?.<HTMLElement>('[data-part="mention"]');
    return chip && this.editorEl?.contains(chip) ? chip : null;
  }

  /**
   * The one chip the selection covers exactly, if that is what is selected. Browsers express
   * a selection around a non-editable span in different ways — the span as a node, or text
   * offsets on either side of it — so this asks what the range *contains*: one chip, and no
   * other text.
   */
  private selectedChip(): HTMLElement | null {
    if (typeof window === 'undefined' || typeof window.getSelection !== 'function') return null;
    const sel = window.getSelection();
    const editor = this.editorEl;
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed || !editor) return null;
    const range = sel.getRangeAt(0);
    const chips = Array.from(editor.querySelectorAll<HTMLElement>('[data-part="mention"]')).filter(
      (chip) => range.intersectsNode(chip),
    );
    if (chips.length !== 1) return null;
    return range.toString() === chips[0].textContent ? chips[0] : null;
  }

  private emitMentionClick(chip: HTMLElement) {
    this.emptyTortillaRichTextMentionClick.emit({
      trigger: chip.getAttribute('data-trigger') ?? '',
      value: chip.getAttribute('data-value') ?? '',
      label: chip.textContent ?? '',
      element: chip,
    });
  }

  /**
   * A click on a chip selects it whole — the browser then replaces it with whatever is typed
   * next, which is how a mention is changed — and reports it.
   */
  private handleEditorClick = (e: MouseEvent) => {
    const chip = this.chipOf(e.target);
    if (!chip) return;
    if (
      !this.locked &&
      typeof document !== 'undefined' &&
      typeof window.getSelection === 'function'
    ) {
      const sel = window.getSelection();
      if (sel) {
        const range = document.createRange();
        range.selectNode(chip);
        sel.removeAllRanges();
        sel.addRange(range);
      }
      this.openForChip(chip);
    }
    this.emitMentionClick(chip);
  };

  private handleEditorKeyDown = (e: KeyboardEvent) => {
    if (this.locked) return;
    // A composing IME owns Enter, Tab, the arrows and Escape (accept, walk or dismiss its
    // candidates) — even with the mention list open on the composing text.
    if (isComposing(e)) return;
    if (!this.isMentionOpen) {
      // Enter on a selected chip is the keyboard's click on it.
      if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const chip = this.selectedChip();
        if (chip) {
          e.preventDefault();
          this.openForChip(chip);
          this.emitMentionClick(chip);
        }
      }
      return;
    }
    const options = this.filteredOptions;
    // With a modifier the key is the editor's (Shift+Home selects, Ctrl+End jumps, Alt+Arrow is
    // the browser's); Shift still types a capital and Escape closes whatever is held.
    const typing = e.key.length === 1 || e.key === 'Enter' || e.key === 'Tab';
    if (e.key !== 'Escape' && hasModifier(e, typing ? ['shift'] : [])) return;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this.activeIndex = nextEnabledMention(options, this.activeIndex + 1, 1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        this.activeIndex = nextEnabledMention(options, this.activeIndex - 1, -1);
        break;
      case 'Home':
        e.preventDefault();
        this.activeIndex = nextEnabledMention(options, 0, 1);
        break;
      case 'End':
        e.preventDefault();
        this.activeIndex = nextEnabledMention(options, options.length - 1, -1);
        break;
      case 'Enter':
      case 'Tab': {
        const option = options[this.activeIndex];
        if (!option) return;
        // Only swallowed when it will actually insert something — otherwise Enter must still
        // break the line and Tab must still leave the editor.
        e.preventDefault();
        this.insertMention(option);
        break;
      }
      case 'Escape':
        e.preventDefault();
        // Closes the list only; the typed text (or the chip) stays, so Escape is never destructive.
        // It stays closed for this query: see `dismissed`.
        if (this.triggerNode) this.dismissed = [this.triggerNode, this.lastSearch];
        this.closeMention();
        break;
      default: {
        const chip = this.replacingChip;
        if (chip?.isConnected && e.key.length === 1) {
          e.preventDefault();
          this.retypeChip(chip, e.key);
        }
        break;
      }
    }
  };

  /**
   * The composed mention popover's own open/close never leave this component; a consumer's
   * popover in the list still reaches the page.
   */
  private stopPopoverEvent = (e: CustomEvent<void>) => {
    if (isOwnEvent(e)) e.stopPropagation();
  };

  /** Wording of the live region; overridable so the count is not stuck in English. */
  private statusText(count: number): string {
    if (count === 0) return this.emptyText ?? '';
    return formatCount(
      this.statusTemplate ?? DEFAULT_STATUS,
      count,
      resolveLocale(this.host, this.locale),
    );
  }

  // --- Editor ---

  private handleInput = () => {
    this.readValue();
    this.syncMention();
  };

  /** Focus lent to a suggestion a screen reader activated, and handed straight back. */
  private optionFocus = createOptionFocusHandOver(() => this.host);

  /**
   * That hand-over is not the field being left: its native `focusout` and `focusin` stop
   * here, so an ancestor that answers them (a form that checks on blur) does not take it for
   * a leave.
   */
  @Listen('focusout')
  @Listen('focusin')
  shieldHandOver(e: FocusEvent) {
    if (isHandOverEvent(e, this.editorEl, this.host)) e.stopPropagation();
  }

  private handleFocus = (e: FocusEvent) => {
    // Back from a suggestion a screen reader focused on its way to clicking it: never left.
    if (this.optionFocus.returning()) return;
    this.focused = true;
    this.committed = this.value ?? '';
    this.watchSelection();
    this.syncPressed();
    this.emptyTortillaRichTextFocus.emit(e);
  };

  private handleBlur = (e: FocusEvent) => {
    // To one of the list's own suggestions (focusable for touch screen readers): the listbox
    // hands focus back at once and the click that picks follows. Nothing closes or commits.
    if (this.optionFocus.leaving(e)) return;
    this.focused = false;
    this.unwatchSelection();
    this.closeMention();
    if (this.dirty) {
      this.dirty = false;
      const previous = this.committed;
      const next = this.value ?? '';
      if (next !== previous) {
        commitChange(
          this.emptyTortillaRichTextChange,
          next,
          previous,
          (v) => {
            this.value = v;
            this.pushValue(true);
          },
          () => this.fc.sync(),
        );
      }
      this.committed = this.value ?? '';
    }
    this.emptyTortillaRichTextBlur.emit(e);
  };

  /**
   * The pointer is over an option. Checked against the list as it is *now*: the hover can
   * come from the render before the last keystroke narrowed it, carrying an index into the
   * longer list.
   */
  private hoverOption(index: number) {
    const option = this.filteredOptions[index];
    if (option && !option.disabled) this.activeIndex = index;
  }

  /** A click on the editor's own label focuses it: a `<label for>` cannot reach a `div`. */
  private handleLabelClick = (e: MouseEvent) => {
    const label = (e.target as Element | null)?.closest?.('label');
    if (!label || label.htmlFor !== this.resolvedId() || this.isDisabled) return;
    if (!this.host.contains(label)) return;
    this.editorEl?.focus();
  };

  render() {
    const id = this.resolvedId();
    const state = controlState({
      disabled: this.isDisabled,
      readonly: this.readonly,
      invalid: this.invalid,
      focused: this.focused,
    });
    const described = describedBy(id, {
      helper: hasHelper(this.host, this.helperText),
      error: !!this.invalid,
      extra: this.ariaDescribedby,
    });
    const labelId = `${id}-label`;
    const hasLabel = !!this.label || hasSlotContent(this.host, 'label');
    // A `<label for>` pointing at the host names the editor when it has no name of its own.
    const labelledby =
      this.ariaLabelledby ??
      (hasLabel ? labelId : !this.ariaLabel ? this.fc.labelIds() : undefined);
    const mentionOpen = this.isMentionOpen;
    const options = this.filteredOptions;
    const activeId =
      mentionOpen && this.activeIndex >= 0 && options[this.activeIndex]
        ? this.optionId(this.activeIndex)
        : undefined;
    return (
      <div
        data-empty-tortilla-component-name="rich-text"
        data-state={state}
        class={this.outerClass}
        onClick={this.handleLabelClick}
      >
        <empty-tortilla-field
          errorLive={this.errorLive}
          for={id}
          labelId={labelId}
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
          <div
            data-part="toolbar"
            hidden={!this.hasToolbar}
            onPointerDown={this.handleToolbarPointerDown}
            onClick={this.handleToolbarClick}
          >
            <empty-tortilla-toolbar
              label={this.toolbarLabel ?? 'Formatting'}
              outerClass={this.toolbarClass}
            >
              <slot name="toolbar" />
            </empty-tortilla-toolbar>
          </div>
          <div
            data-part="editor"
            id={id}
            class={this.editorClass}
            role="textbox"
            aria-multiline="true"
            aria-labelledby={labelledby}
            aria-label={!labelledby ? (this.ariaLabel ?? undefined) : undefined}
            aria-describedby={described}
            aria-disabled={this.isDisabled ? 'true' : undefined}
            aria-readonly={this.readonly ? 'true' : undefined}
            aria-invalid={this.invalid ? 'true' : undefined}
            aria-required={this.required ? 'true' : undefined}
            // Not a combobox, and deliberately no aria-expanded — see the class doc.
            aria-autocomplete={this.mentionOptions.length ? 'list' : undefined}
            aria-controls={this.mentionOptions.length ? this.listboxId : undefined}
            aria-activedescendant={activeId}
            data-empty={this.empty ? 'true' : undefined}
            contentEditable={this.locked ? 'false' : 'true'}
            tabIndex={this.isDisabled ? -1 : 0}
            ref={(el) => (this.editorEl = el)}
            onInput={this.handleInput}
            onPaste={this.handlePaste}
            onClick={this.handleEditorClick}
            onKeyDown={this.handleEditorKeyDown}
            onFocus={this.handleFocus}
            onBlur={this.handleBlur}
          />
          {(this.placeholder || hasSlotContent(this.host, 'placeholder')) && (
            <div
              key="placeholder"
              data-part="placeholder"
              class={this.placeholderClass}
              // By an inline style, not `hidden`: a placeholder set after the field's first
              // render was drawn over the text (`NOT_DRAWN_STYLE`).
              style={this.empty ? undefined : NOT_DRAWN_STYLE}
              aria-hidden="true"
            >
              <slot name="placeholder">{this.placeholder}</slot>
            </div>
          )}
          {/*
            The mention popup floats inside a composed popover, anchored to a live range at the
            caret (`fixed`, since the caret is a point, not a box in flow). Shared with the
            mention field — see `utils/mention-list.tsx`.
          */}
          <MentionList
            id={this.listboxId}
            open={mentionOpen}
            anchor={this.mentionAnchor()}
            anchored={this.caretRange ? 'caret' : 'field'}
            placement={this.popupPlacement ?? 'bottom-start'}
            options={options}
            activeIndex={this.activeIndex}
            slots={mentionSlotNames(this.mentionOptions)}
            labelledby={hasLabel ? labelId : undefined}
            label={this.label ?? this.ariaLabel ?? undefined}
            emptyText={this.emptyText}
            listboxClass={this.listboxClass}
            optionClass={this.optionClass}
            emptyClass={this.emptyClass}
            onPick={(option) => this.insertMention(option)}
            onHover={(index) => this.hoverOption(index)}
            onPopoverEvent={this.stopPopoverEvent}
          />
          <SrStatus
            live={this.live}
            part="status"
            text={mentionOpen ? this.statusText(options.length) : ''}
          />
          <slot name="helper" slot="helper" />
          <slot name="error" slot="error" />
        </empty-tortilla-field>
      </div>
    );
  }
}
