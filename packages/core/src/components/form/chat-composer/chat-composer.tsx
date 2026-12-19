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
  controlState,
  formControl,
  requestFormSubmit,
  watchHostWrites,
  type ControlValidity,
} from '../../../utils/form-control';
import { countText, countUnits, overBy } from '../../../utils/char-count';
import { detachFromForm } from '../../../utils/composed-field';
import type { CountTemplate } from '../../../utils/format';
import { resolveLocale } from '../../../utils/locale';
import { jsonProp } from '../../../utils/prop-value';
import { whileConnected } from '../../../utils/while-connected';
import { resolveDirection } from '../../../utils/direction';
import { hasSlotContent } from '../../../utils/slots';
import { SrStatus } from '../../../utils/sr-status';
import { type LiveMode } from '../../../utils/live';
import { isComposing } from '../../../utils/keys';
import { observeChildren } from '../../../utils/observe-children';
import { htmlToText, sanitizeHtml, type SanitizeHtmlOptions } from '../../../utils/sanitize-html';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import type { MentionOption } from '../../../utils/mention';

type TextareaEl = HTMLElement & {
  getInputElement?: () => Promise<HTMLInputElement | HTMLTextAreaElement | null>;
  setFocus?: () => Promise<void>;
  value?: string;
};
type RichTextEl = HTMLElement & {
  format?: (command: string, value?: string) => Promise<void>;
  insertHtml?: (html: string) => Promise<void>;
  setFocus?: () => Promise<void>;
  value?: string;
};
type TextFieldEl = HTMLElement & {
  getInputElement?: () => Promise<HTMLInputElement | HTMLTextAreaElement | null>;
};
type FileUploadEl = HTMLElement & {
  getFiles?: () => Promise<File[]>;
  clearFiles?: () => Promise<void>;
  openPicker?: () => Promise<void>;
  addFiles?: (files: File[]) => Promise<void>;
};

import {
  COMPOSER_FORMATS as FORMATS,
  DEFAULT_FORMAT_LABELS,
  DEFAULT_LINK_LABELS,
  FORMAT_EXEC_COMMAND as EXEC_COMMAND,
  normalizeLinkUrl,
  type ComposerFormat,
  type ComposerFormatLabels,
  type ComposerLinkLabels,
} from './formats';
import { uniqueId } from '../../../utils/id';

const ZWSP = '\u200b';
const ZWSP_ALL = /\u200b/g;

/** What `emptyTortillaChatComposerSubmit` carries: the message, and the files with it. */
export interface ChatComposerSubmit {
  /** The text a reader sees (newlines at block boundaries in rich mode). */
  text: string;
  /** The sanitised HTML, in rich mode only. */
  html?: string;
  /** The attachments. */
  files: File[];
}

const DEFAULT_MENTION_STATUS: CountTemplate = {
  one: '{count} result available',
  other: '{count} results available',
};

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * `empty-tortilla-chat-composer` — the message box of a chat: a growing text box, a toolbar
 * for the consumer's actions, attachments as removable chips, and a send button.
 *
 * ## Model
 * The text is the value (`value` / `defaultValue`); the attachments ride along in
 * `emptyTortillaChatComposerSubmit` (`{ text, html?, files }`) and, when `attachmentsName` is
 * set, in the form's data (one entry per file).
 * Enter sends and Shift+Enter breaks the line (`submitOnEnter`; Ctrl/⌘+Enter always sends); a
 * key pressed while an IME is composing never sends. Send is disabled while the text is blank
 * and nothing is attached unless `allowEmpty`, while the text is over a `maxlength`, while
 * `busy` (a reply streaming in: the text stays editable, the root is `aria-busy`), while
 * `disabled` or `readonly`. `emptyTortillaChatComposerSubmit` is cancelable; when it goes through, the box
 * clears (`clearOnSubmit`) and, with `submitForm`, the parent form is asked to submit. With
 * `submitForm`, the form is validated first: while another field of it is invalid nothing is
 * sent and nothing is cleared — the browser points at that field and the draft stays (a
 * `novalidate` form skips the check). While a send is `busy`, `busyLabel` is announced through
 * a live region (the `send-status` part).
 *
 * `required` is met by text *or* an attachment: the composed text box is only `required`
 * while no file is attached, so a file alone never trips the box's own native check, and the
 * browser shows `requiredMessage` at the text box when neither is there.
 *
 * ## Value and form
 * `value` is the current text (HTML in rich mode). Typing updates it and fires
 * `emptyTortillaChatComposerInput` with it; leaving the box after an edit fires
 * `emptyTortillaChatComposerChange`, which is cancelable: `preventDefault()` puts back the text
 * the box had when it was focused. Writing `value` from script, even with the text it already
 * holds, always updates the box and fires nothing. `defaultValue` is the start text and what a
 * form reset returns to (without one, the text the box loaded with); a reset also empties the
 * attachments.
 *
 * The host takes part in its form: it submits the message under `name` (an empty box sends
 * `""`) and the files under `attachmentsName`, follows `form="id"`, resets, is restored by the
 * browser (the text; files cannot be), and is disabled by a `<fieldset disabled>`. A read-only
 * box is submitted but never invalid. Its validity is the host's (`checkValidity()`,
 * `reportValidity()`, `validity`, …), reported against the text box. A `<label for>` pointing
 * at the host names the box and focuses it. The composed text box and editor take no part in
 * the form themselves.
 *
 * The box grows with its content from `minRows` to `maxRows`: the textarea's `rows` is
 * recomputed on every input, the rich editor gets a min and max height from its own line
 * height — no stylesheet is needed for the resize, and none can fight it.
 *
 * ## Rich text
 * `richText` swaps the textarea for `empty-tortilla-rich-text`: the value and the form value
 * become HTML, `emptyTortillaChatComposerSubmit` carries both `text` (what a reader sees, newlines at block
 * boundaries) and `html`, and a small formatting toolbar (bold, italic, code, link, bulleted
 * and numbered list — `richToolbar`, named through `formatLabels`) sits in the footer before the
 * consumer's own `toolbar` slot. **The HTML is sanitised** by the editor on every path in and
 * out (`sanitize`, on by default; `sanitizeOptions` changes its allowlist, as on
 * `empty-tortilla-rich-text`); that protects the composer and the consumer's DOM, and is not a
 * substitute for sanitising again on the server. Under a Trusted Types CSP, allow the
 * library's policy with `trusted-types empty-tortilla`. In HTML, `formatLabels`, `linkLabels`
 * and `mentionOptions` are JSON attributes and `mentionTriggers` a comma list. The count,
 * when shown, counts the text a reader sees, and `maxlength` is a soft limit in both modes —
 * counted in the unit of a native `maxlength` (UTF-16 code units, the
 * same count the plain textarea shows); going over it is announced (`limit-status`).
 *
 * In a list, Shift+Enter adds the next item and Shift+Enter on an empty item leaves the list
 * (Enter still sends). **Link** (or Ctrl/⌘+K in the editor) opens a small link panel between
 * the text and the footer: an address field (`linkLabels`) with Add link, Cancel and — when
 * the caret is in a link, whose address it is prefilled with — Remove link. With a selection
 * the selection is linked; with none, the address is inserted as a link. `http(s)`, `mailto:`
 * and `tel:` are taken as typed, a bare host (`example.com`) gets `https://`, anything else is
 * refused with the field's error. Enter in the field adds, Escape closes; both put the caret
 * back where it was.
 *
 * **Mentions**: give `mentionOptions` and typing a trigger (`mentionTriggers`, `@` by default)
 * opens the editor's mention list at the caret — the model and keys of
 * `empty-tortilla-rich-text`, whose chips land in the HTML as `[data-part="mention"]`. While the
 * list is open, Enter and Tab pick the active option and never send. `startMention()` types
 * a trigger at the caret for a "Mention someone" button. Plain mode has no chips: `@` stays text.
 *
 * `insertText()` puts text at the last caret position in either mode — an emoji from a picker
 * in the `toolbar` slot, a snippet — even after focus moved to that picker.
 *
 * ## Keyboard
 * The parts render in reading order, so the Tab order is the order a sighted user sees:
 * 1. each attachment chip's remove button (the chips sit above the text);
 * 2. the text box — Tab leaves it, Enter sends, Shift+Enter breaks the line; the soft
 *    keyboard's Enter key says so (`enterkeyhint` `send`, or `enter` with `submitOnEnter` off);
 * 3. the footer toolbar, **one** Tab stop: the arrow keys (`Home`/`End`, wrapping, mirrored
 *    under RTL) move between the attach button, the formatting buttons and the consumer's
 *    `toolbar` slot, and Tab comes back to the button used last;
 * 4. send — its own stop after the toolbar, skipped while it is disabled (nothing to send).
 *
 * Focus is never dropped: a send from the Send button (keyboard, click or tap) puts focus back
 * in the text box for the next message — unless the `emptyTortillaChatComposerSubmit` handler moved it
 * somewhere on purpose — and a press on Send while typing never takes focus from the box, so
 * a phone's keyboard stays up. Removing an attachment moves focus to the next chip's remove
 * button (the previous one after the last), and to the text box once none is left.
 *
 * In code, the arrow key that moves forward in the writing direction (`ArrowRight`, or
 * `ArrowLeft` under RTL) steps out of it at its end; the other one walks back through it.
 *
 * Files can also be dropped anywhere on the composer (`data-drag-over="true"` while a drag
 * with files hovers it).
 *
 * ## Composition
 * `empty-tortilla-textarea` or `empty-tortilla-rich-text` (label, helper, error, count),
 * `empty-tortilla-file-upload` without its dropzone (`showDropzone={false}`: it keeps the files,
 * the checks — `accept`, `multiple`, `maxFiles`, `maxSize` pass straight through — and the
 * chips; the composer's own attach button opens its picker), `empty-tortilla-toolbar` around
 * the attach button, the formatting buttons and the `toolbar` slot, `empty-tortilla-button`
 * for send.
 *
 * ## Slots
 * - `label` — visible label; falls back to the `label` prop (`ariaLabel` names the box invisibly)
 * - `toolbar` — the consumer's action buttons (emoji, slash commands, …)
 * - `attach-icon` — content of the attach button (a paper clip); falls back to `attachLabel`
 * - `send-icon` — an icon inside the send button, before its label
 * - `helper` / `error` — the text box's helper and error content
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `fieldClass`, `textareaClass`, `editorClass`, `attachmentsClass`,
 *   `attachButtonClass`, `chipClass`, `footerClass`, `toolbarClass`, `formatButtonClass`,
 *   `sendClass`, `countClass`
 * - **CSS**: `[data-part="field"|"attachments"|"footer"|"toolbar"|"format-button"|"count"|"send"]`, then
 *   the composed tags' own parts (`[data-part="input"]`, `[data-part="editor"]`,
 *   `[data-part="file-item"]`, `[data-part="close-button"]`)
 * - **State CSS**: `[data-empty-tortilla-component-name="chat-composer"][data-state="disabled"|"readonly"|"invalid"|"busy"|"focused"|"default"]`,
 *   `[data-empty="true"]` while nothing can be sent, `[data-mode="plain"|"rich"]`,
 *   `[data-drag-over="true"]` while files are dragged over it;
 *   `[data-part="format-button"][aria-pressed="true"]` for a format that is on at the caret
 *
 * The outer element (outer `<div>`, `role="group"`) carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="chat-composer"]` or the `empty-tortilla-chat-composer` tag.
 * @part field - The composed `empty-tortilla-textarea` or `empty-tortilla-rich-text`
 * @part count - The character count in rich mode (`data-state="default|over"`); plain mode uses the textarea's own
 * @part limit-status - Visually-hidden live region announcing that the text went over `maxlength` (rich mode; plain mode uses the textarea's own `count-status`)
 * @part send-status - Visually-hidden live region announcing `busyLabel` while `busy`
 * @part attachments - `<div>` around the composed `empty-tortilla-file-upload` (the chips), before the field
 * @part footer - `<div>` holding the toolbar and the send button
 * @part toolbar - The composed `empty-tortilla-toolbar` (attach button, formatting buttons, the `toolbar` slot)
 * @part attach-button - The attach `<button>`, first in the toolbar; opens the file picker
 * @part attach-text - The attach button's text when no `attach-icon` is slotted
 * @part format-button - Each built-in formatting `<button>` (`data-command`, `aria-pressed`)
 * @part link-panel - `<div role="group">` between the field and the footer while the link panel is open
 * @part link-input - The composed `empty-tortilla-text-field` holding the link address
 * @part link-action - Each composed `empty-tortilla-button` of the link panel (`data-action="apply|remove|cancel"`)
 * @part send - The composed send `empty-tortilla-button`
 * @part send-icon - `display: contents` `<span>` inside the send button's `start-icon` holding the `send-icon` slot
 */
@Component({
  tag: 'empty-tortilla-chat-composer',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaChatComposer {
  @Element() host!: HTMLElement;

  private textareaEl?: TextareaEl;
  private richEl?: RichTextEl;
  private fileUploadEl?: FileUploadEl;
  /** The value the box loaded with: the reset target when there is no `defaultValue`. */
  private loaded?: string;
  /** The value when the box was focused: what a prevented Change puts back. */
  private committed = '';
  /** Set while a relay from the composed box writes `value`, which the box already shows. */
  private relaying = false;
  private _generatedId?: string;

  private fc = formControl({
    name: () => this.name,
    // An empty box submits "", as a text field does.
    value: () => this.message(),
    anchor: () => this.validityAnchor(),
    validity: () => this.ownValidity(),
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: ([v]) => {
      this.value = v ?? '';
    },
  });

  /** Slotted toolbar content coming and going, while connected (it survives a move). */
  private wiring = whileConnected(() =>
    observeChildren(this.host, () => {
      const has = hasSlotContent(this.host, 'toolbar');
      if (has !== this.hasToolbar) this.hasToolbar = has;
    }),
  );

  // --- Value ---

  /**
   * The message: plain text, or HTML in rich mode. Mirrors what is typed, so it can be read
   * back or set to replace the draft.
   */
  @Prop({ mutable: true }) value?: string;

  /** The start value when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string;

  /** The name the message is submitted under. Works as an attribute or a property. */
  @Prop() name?: string;

  /** When set, the attachments are appended to the form data under this name (one entry per file). */
  @Prop() attachmentsName?: string;

  // --- Content ---

  /** Visible label above the box. */
  @Prop() label?: string;

  /** Invisible name for the box when there is no visible label. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the box, in place of a visible label. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Placeholder shown while the box is empty. */
  @Prop() placeholder?: string;

  /** Helper text under the box. */
  @Prop() helperText?: string;

  /** Error text shown while `invalid`. */
  @Prop() errorText?: string;

  /** Validation message reported to the form while `required` and nothing can be sent. */
  @Prop() requiredMessage: string = 'Write a message or attach a file';

  /** Send button text. */
  @Prop() sendLabel: string = 'Send';

  /** Send button text while `busy`. */
  @Prop() busyLabel: string = 'Sending…';

  /** Attach button name (its visible content comes from the `attach-icon` slot, or this text). */
  @Prop() attachLabel: string = 'Attach files';

  /** Accessible name of the toolbar around the formatting buttons and the `toolbar` slot. */
  @Prop() toolbarLabel: string = 'Message tools';

  /** Accessible name of each chip's remove button; `{name}` is the file name. */
  @Prop() removeFileLabel: string = 'Remove {name}';

  /** Count text with a `maxlength`; `{count}` and `{max}`. Without one, the bare count shows. */
  @Prop() countLabel: string = '{count} / {max}';

  /** Count text while over the limit; `{over}` is how far. */
  @Prop() overLimitLabel: string = '{over} over the limit';

  /** Hide the send button's visible text (an icon-only button; the text stays its name). */
  @Prop() hideSendLabel: boolean = false;

  // --- Rich text ---

  /** Edit formatted text (`empty-tortilla-rich-text`) instead of plain text; the value is HTML. */
  @Prop({ reflect: true }) richText: boolean = false;

  /** Show the built-in formatting buttons in the footer toolbar (rich mode only). */
  @Prop() richToolbar: boolean = true;

  /** Sanitise the HTML on every path in and out of the editor (rich mode). Keep it on. */
  @Prop() sanitize: boolean = true;

  /**
   * The sanitiser's allowlist in rich mode (`allowedTags`, `allowedAttributes`,
   * `allowedSchemes`, `allowDataAttributes`), as on `empty-tortilla-rich-text`; JSON in HTML.
   */
  @Prop() sanitizeOptions?: SanitizeHtmlOptions | string;

  /**
   * Accessible names of the formatting buttons, keyed by format (`bold`, `italic`, `code`,
   * `link`, `bulletList`, `numberedList`). In HTML: a JSON attribute.
   */
  @Prop() formatLabels?: ComposerFormatLabels | string;

  /**
   * Wording of the link panel: `url`, `placeholder`, `apply`, `cancel`, `remove`, `invalid`.
   * In HTML: a JSON attribute.
   */
  @Prop() linkLabels?: ComposerLinkLabels | string;

  // --- Mentions (rich mode) ---

  /**
   * People (or anything) a trigger can mention; empty: no mention list. Rich mode only. In
   * HTML: a JSON array.
   */
  @Prop() mentionOptions: MentionOption[] | string = [];

  /** Characters that open the mention list at a word boundary. In HTML: a comma list or JSON. */
  @Prop() mentionTriggers: string[] | string = ['@'];

  /** Text announced when a mention query matches nobody. */
  @Prop() mentionEmptyText?: string;

  /**
   * Announcement of how many options match: one string, or one per plural form
   * (`{ one, other, … }`, JSON in HTML); `{count}` is the number.
   */
  @Prop() mentionStatusTemplate: CountTemplate = DEFAULT_MENTION_STATUS;

  /** Side of the caret the mention list prefers (it flips when there is no room); above by default, as the box sits at the bottom of a chat. */
  @Prop() mentionPlacement: 'top-start' | 'bottom-start' = 'top-start';

  // --- Behaviour ---

  /** Smallest height, in rows. */
  @Prop() minRows: number = 1;

  /** Largest height, in rows; the box scrolls past it. */
  @Prop() maxRows: number = 6;

  /** Soft length limit on the text a reader sees, shown by `showCount`; over it, send is disabled. */
  @Prop() maxlength?: number;

  /** Show the character count. */
  @Prop() showCount: boolean = false;

  /** Enter sends and Shift+Enter breaks the line. Off: Enter breaks the line, Ctrl/⌘+Enter sends. */
  @Prop() submitOnEnter: boolean = true;

  /** Allow sending with no text and no attachment. */
  @Prop() allowEmpty: boolean = false;

  /** Clear the text and attachments after a submit that was not cancelled. */
  @Prop() clearOnSubmit: boolean = true;

  /** After a submit that was not cancelled, also ask the parent `<form>` to submit. */
  @Prop() submitForm: boolean = false;

  /** Offer attachments (the attach button and the chips). */
  @Prop() attachments: boolean = true;

  /** Accepted file types, as the native `accept` attribute. */
  @Prop() accept?: string;

  /** Allow several attachments. */
  @Prop() multiple: boolean = true;

  /** `attr="false"` turns each of these off, as on any other component (`booleanAttribute`). */
  @AttrDeserialize('richToolbar')
  @AttrDeserialize('sanitize')
  @AttrDeserialize('submitOnEnter')
  @AttrDeserialize('clearOnSubmit')
  @AttrDeserialize('attachments')
  @AttrDeserialize('multiple')
  readBooleanAttribute(value: string | null): boolean {
    return booleanAttribute(value);
  }

  /** Most attachments accepted. */
  @Prop() maxFiles?: number;

  /** Largest attachment, in bytes. */
  @Prop() maxSize?: number;

  /**
   * BCP 47 locale for the numbers this component shows (the count, the file sizes); the
   * closest `lang` when unset.
   */
  @Prop() locale?: string;

  // --- State ---

  /** Switch the whole box off. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** A send is in flight: the send button is disabled, the text stays editable. */
  @Prop({ reflect: true }) busy: boolean = false;

  /** Lock the text without switching the box off. */
  @Prop({ reflect: true }) readonly?: boolean;

  /** A message is required for the parent form to be valid. */
  @Prop({ reflect: true }) required?: boolean;

  /** Mark the box invalid (shows `errorText`). */
  @Prop({ reflect: true }) invalid?: boolean;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the composed field's outer element. */
  @Prop() fieldClass?: string;

  /** CSS class(es) on the native `<textarea>` (plain mode). */
  @Prop() textareaClass?: string;

  /** CSS class(es) on the `contenteditable` editor (rich mode); falls back to `textareaClass`. */
  @Prop() editorClass?: string;

  /** CSS class(es) on the attachments row. */
  @Prop() attachmentsClass?: string;

  /** CSS class(es) on the attach button (`attach-button`). */
  @Prop() attachButtonClass?: string;

  /** CSS class(es) on each attachment chip. */
  @Prop() chipClass?: string;

  /** CSS class(es) on the footer row. */
  @Prop() footerClass?: string;

  /** CSS class(es) on the toolbar. */
  @Prop() toolbarClass?: string;

  /** CSS class(es) on each built-in formatting button (`format-button`). */
  @Prop() formatButtonClass?: string;

  /** CSS class(es) on the send button. */
  @Prop() sendClass?: string;

  /** CSS class(es) on the character count. */
  @Prop() countClass?: string;

  /** CSS class(es) on the link panel. */
  @Prop() linkPanelClass?: string;

  /** CSS class(es) on the link panel's address `<input>`. */
  @Prop() linkInputClass?: string;

  /** CSS class(es) on each of the link panel's buttons. */
  @Prop() linkButtonClass?: string;

  /** CSS class(es) on each mention chip in the editor. */
  @Prop() mentionClass?: string;

  /** CSS class(es) on the mention list. */
  @Prop() mentionListboxClass?: string;

  /** CSS class(es) on each option of the mention list. */
  @Prop() mentionOptionClass?: string;

  /**
   * How urgently a screen reader hears that the message went over the character limit (rich mode; plain mode passes it to the composed textarea's count): `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() limitLive: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the busy label while a message is sending: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() sendLive: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the error message when it appears: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() errorLive: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the mention suggestions count (rich mode): `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() mentionLive: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears an attachment added, removed or refused: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() attachmentLive: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the link panel's announcements and its URL error: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() linkLive: LiveMode = 'polite';

  // --- Events ---

  /** Fires on every edit with the current value (text, or HTML in rich mode). */
  @Event() emptyTortillaChatComposerInput!: EventEmitter<string>;

  /**
   * Fires when the box loses focus after an edit, with the value. Cancelable:
   * `preventDefault()` puts back the value the box had when it was focused.
   */
  @Event({ cancelable: true }) emptyTortillaChatComposerChange!: EventEmitter<string>;

  /**
   * Fires on send (Enter, the button, `submit()`); cancelable — `preventDefault()` keeps the
   * draft. `html` is set in rich mode only, and is the sanitised markup.
   */
  @Event({ cancelable: true }) emptyTortillaChatComposerSubmit!: EventEmitter<ChatComposerSubmit>;

  /** Fires when the attachment list changes. */
  @Event() emptyTortillaChatComposerAttach!: EventEmitter<{ files: File[] }>;

  @State() private text: string = '';
  @State() private html: string = '';
  @State() private files: File[] = [];
  @State() private rows: number = 1;
  @State() private focused = false;
  @State() private dragOver = false;
  @State() private hasToolbar = false;
  @State() private formDisabled = false;
  @State() private pressed: Partial<Record<ComposerFormat, boolean>> = {};
  @State() private linkOpen = false;
  @State() private linkValue = '';
  @State() private linkError?: string;
  @State() private linkEditing = false;
  /** What the over-limit live region says (rich mode); settles a moment after typing stops. */
  @State() private limitAnnouncement = '';
  /**
   * Rich mode: the count as the editor's description carries it, a hidden copy that stands
   * still while the box has focus (a reader that speaks a focused field's description each
   * time it changes would read the count after every key; see text-field's "Character count").
   * `null` without a count.
   */
  private describedCount: string | null = null;
  private limitTimer?: ReturnType<typeof setTimeout>;

  /** The editor's last selection, kept while focus is in a picker or the link panel. */
  private savedRange?: Range;
  private linkAnchor?: HTMLAnchorElement;
  private linkFieldEl?: TextFieldEl;
  private focusLinkField = false;

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old text back) still reaches the composed box.
    watchHostWrites(this.host, ['value'], () => {
      if (!this.relaying) this.pushToField();
    });
    if (this.wiring.resume()) this.hasToolbar = hasSlotContent(this.host, 'toolbar');
  }

  componentWillLoad() {
    this._generatedId = this._generatedId ?? uniqueId('empty-tortilla-chat-composer');
    if (this.loaded === undefined) {
      this.setContent(this.value ?? this.defaultValue ?? '');
      const start = this.opts.richText ? this.html : this.text;
      if (this.value !== undefined || this.defaultValue !== undefined) {
        if (this.value !== start) this.value = start;
      }
      this.loaded = start;
      this.committed = start;
    }
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
    this.files = this.files || [];
    this.pressed = this.pressed || {};
    this.rows = this.clampRows(this.minRows);
    this.focused = false;
    this.hasToolbar = hasSlotContent(this.host, 'toolbar');
    this.syncForm();
  }

  componentDidLoad() {
    this.wiring.start();
    void this.autosize();
  }

  componentDidRender() {
    // The control (the validity anchor) exists only from the first render.
    this.syncForm();
    this.syncEnterKeyHint();
    if (this.opts.richText) this.sizeEditor();
    if (this.focusLinkField && this.linkOpen) {
      this.focusLinkField = false;
      const focus = (input?: HTMLInputElement | HTMLTextAreaElement | null) => {
        input?.focus();
        input?.select?.();
      };
      // Straight away when the field has rendered its input, so no keystroke lands in the editor.
      const ready = this.linkFieldEl?.querySelector<HTMLInputElement>('input');
      if (ready) focus(ready);
      else void this.linkFieldEl?.getInputElement?.().then(focus);
    }
  }

  disconnectedCallback() {
    this.wiring.stop();
    this.unwatchSelection();
    clearTimeout(this.limitTimer);
    this.fc.disconnect();
  }

  /**
   * Back to `defaultValue` (else the loaded value), with no attachments. A reset is not an
   * edit, but a bound model must hear it: Change fires when the value changed, and cannot be
   * prevented.
   */
  formResetCallback() {
    const before = this.value ?? '';
    this.setContent(this.defaultValue ?? this.loaded ?? '');
    const next = this.opts.richText ? this.html : this.text;
    this.value = next;
    this.committed = next;
    this.pushToField();
    void this.fileUploadEl?.clearFiles?.();
    this.files = [];
    this.rows = this.clampRows(this.minRows);
    this.syncForm();
    if (next !== before) this.emptyTortillaChatComposerChange.emit(next);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
  }

  @Watch('value')
  onValueChange(v: string | undefined) {
    const next = v ?? '';
    if (next === (this.opts.richText ? this.html : this.text)) return;
    this.setContent(next);
    if (this.opts.richText && this.html !== next) {
      // Re-enters once with the clean markup, then settles.
      this.value = this.html;
      return;
    }
    this.pushToField();
    this.syncForm();
    void this.autosize();
  }

  @Watch('richText')
  onModeChange() {
    this.linkOpen = false;
    this.savedRange = undefined;
    // The same value read in the other mode: text becomes a paragraph, HTML becomes its text.
    this.setContent(this.value ?? '');
    this.value = this.opts.richText ? this.html : this.text;
    this.syncForm();
  }

  @Watch('required')
  @Watch('invalid')
  @Watch('errorText')
  @Watch('requiredMessage')
  @Watch('maxlength')
  onValidityInputsChange() {
    this.syncForm();
  }

  // --- Public API ---

  /** Send what is in the box. Resolves `true` when `emptyTortillaChatComposerSubmit` fired and was not cancelled. */
  @Method()
  async submit(): Promise<boolean> {
    if (!this.canSend()) return false;
    const detail: ChatComposerSubmit = {
      text: this.text,
      files: [...this.files],
    };
    if (this.opts.richText) detail.html = this.sentHtml();
    // A form that will refuse the submission (another field is invalid) must not cost the
    // draft: nothing is sent or cleared, and the browser points at the field to fix.
    const form = this.opts.submitForm ? this.fc.form() : null;
    if (form && !form.noValidate && form.reportValidity?.() === false) return false;
    const ev = this.emptyTortillaChatComposerSubmit.emit(detail);
    if (ev.defaultPrevented) return false;
    // The form goes first: `requestSubmit` runs constraint validation, and a `required` box
    // that had already been cleared would fail it and swallow the submission.
    if (this.opts.submitForm) requestFormSubmit(this.fc.form());
    if (this.opts.clearOnSubmit) await this.clear();
    return true;
  }

  /** Empty the text and the attachments. */
  @Method()
  async clear(): Promise<void> {
    this.text = '';
    this.html = '';
    this.value = '';
    await this.fileUploadEl?.clearFiles?.();
    this.files = [];
    this.rows = this.clampRows(this.minRows);
    this.committed = '';
    this.syncForm();
    // Each composed layer keeps its own copy of the text: written through, even when its
    // `value` binding already holds '' (the send beat its render of the last keystroke).
    this.pushToField();
  }

  /** Move focus into the text box. */
  @Method()
  async setFocus(): Promise<void> {
    if (this.opts.richText) {
      await this.richEl?.setFocus?.();
      return;
    }
    const control = await this.textareaEl?.getInputElement?.();
    control?.focus();
  }

  /** The current attachments. */
  @Method()
  async getFiles(): Promise<File[]> {
    return [...this.files];
  }

  /**
   * Runs one of the built-in formats on the editor's selection (rich mode) — what a formatting
   * button does when pressed.
   */
  @Method()
  async applyFormat(format: ComposerFormat): Promise<void> {
    if (!this.opts.richText || this.locked) return;
    const rich = this.richEl;
    if (!rich) return;
    const command = EXEC_COMMAND[format];
    if (command) {
      await rich.format?.(command);
    } else if (format === 'code') {
      await this.toggleCode(rich);
    } else if (format === 'link') {
      await this.toggleLink(rich);
    }
    this.syncPressed();
  }

  /**
   * Inserts text where the caret last was — in the editor or the textarea — replacing the
   * selection, as typing would (it reaches the value, the count and the undo stack). For a
   * picker in the `toolbar` slot: focus may have moved to it, the caret is remembered.
   */
  @Method()
  async insertText(text: string): Promise<void> {
    if (this.locked || !text) return;
    if (this.opts.richText) {
      if (!this.richEl) return;
      this.restoreSelection();
      await this.richEl.format?.('insertText', text);
      this.rememberSelection();
      return;
    }
    const control = (await this.textareaEl?.getInputElement?.()) as HTMLTextAreaElement | null;
    if (!control) return;
    const start = control.selectionStart ?? control.value.length;
    const end = control.selectionEnd ?? start;
    control.focus();
    control.setSelectionRange(start, end);
    let done: boolean;
    try {
      done = document.execCommand('insertText', false, text);
    } catch {
      done = false;
    }
    if (!done) {
      control.setRangeText(text, start, end, 'end');
      control.dispatchEvent(new globalThis.Event('input', { bubbles: true }));
    }
  }

  /**
   * Types a mention trigger at the caret (a space first when it would touch a word), which
   * opens the mention list — what a "Mention someone" button does. Rich mode with
   * `mentionOptions`; in plain mode it inserts the character.
   */
  @Method()
  async startMention(trigger: string = '@'): Promise<void> {
    if (this.locked) return;
    const char = trigger || '@';
    if (!this.opts.richText) {
      await this.insertText(char);
      return;
    }
    this.restoreSelection();
    const found = this.editorSelection();
    let before = '';
    if (found) {
      const { startContainer, startOffset } = found.range;
      if (startContainer.nodeType === 3 && startOffset > 0) {
        before = (startContainer as Text).data.charAt(startOffset - 1);
      } else if (startContainer.nodeType === 1 && startOffset > 0) {
        const prev = startContainer.childNodes[startOffset - 1];
        before = prev?.nodeType === 3 ? ((prev as Text).data.slice(-1) ?? '') : '';
      }
    }
    const pad = before && !/\s/.test(before) ? ' ' : '';
    await this.insertText(`${pad}${char}`);
  }

  // --- Helpers ---

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  private get locked(): boolean {
    return this.isDisabled || !!this.readonly;
  }

  // Defaults read with a fallback: an environment without prop defaults before the first
  // render (mock-doc) would otherwise see `undefined` where the class says `true`.
  private get opts() {
    return {
      attachments: this.attachments ?? true,
      multiple: this.multiple ?? true,
      submitOnEnter: this.submitOnEnter ?? true,
      allowEmpty: this.allowEmpty ?? false,
      clearOnSubmit: this.clearOnSubmit ?? true,
      submitForm: this.submitForm ?? false,
      hideSendLabel: this.hideSendLabel ?? false,
      busy: this.busy ?? false,
      richText: this.richText ?? false,
      richToolbar: this.richToolbar ?? true,
      sanitize: this.sanitize ?? true,
      showCount: this.showCount ?? false,
      sendLabel: this.sendLabel ?? 'Send',
      busyLabel: this.busyLabel ?? 'Sending…',
      attachLabel: this.attachLabel ?? 'Attach files',
      toolbarLabel: this.toolbarLabel ?? 'Message tools',
      removeFileLabel: this.removeFileLabel ?? 'Remove {name}',
      requiredMessage: this.requiredMessage ?? 'Write a message or attach a file',
      countLabel: this.countLabel ?? '{count} / {max}',
      overLimitLabel: this.overLimitLabel ?? '{over} over the limit',
    };
  }

  private resolvedId(): string {
    return this._generatedId ?? '';
  }

  private formatLabel(format: ComposerFormat): string {
    const labels = jsonProp<ComposerFormatLabels>(this.formatLabels);
    return (
      (typeof labels === 'object' ? labels?.[format] : undefined) ?? DEFAULT_FORMAT_LABELS[format]
    );
  }

  /**
   * Puts the current content into the composed box through its `value` property — a write
   * that reaches its DOM even when its binding already holds the same value.
   */
  private pushToField() {
    if (this.opts.richText) {
      if (this.richEl) this.richEl.value = this.html;
    } else if (this.textareaEl) {
      this.textareaEl.value = this.text;
    }
  }

  /** What the form gets under `name`: the text, or the HTML as sent in rich mode. */
  private message(): string {
    return this.opts.richText ? this.sentHtml() : (this.text ?? '');
  }

  /** Sets both readings of the content from one value, in the current mode. */
  private setContent(value: string) {
    if (this.opts.richText) {
      // The editor cleans what it is given as well; cleaning here keeps the value, the form
      // value and the event detail identical to what the editor holds.
      this.html = this.opts.sanitize
        ? sanitizeHtml(value, jsonProp<SanitizeHtmlOptions>(this.sanitizeOptions) ?? {})
        : value;
      this.text = htmlToText(this.html).replace(ZWSP_ALL, '');
    } else {
      this.text = value;
      this.html = '';
    }
  }

  /** The HTML as sent: without the zero-width markers the code toggle leaves behind. */
  private sentHtml(): string {
    return (this.html ?? '').replace(/<code>\u200b*<\/code>/g, '').replace(ZWSP_ALL, '');
  }

  private get isEmpty(): boolean {
    return (this.text ?? '').trim() === '' && (this.files ?? []).length === 0;
  }

  /** How far the text is over a soft `maxlength`; 0 when there is none or it is not reached. */
  private get over(): number {
    return overBy(this.charCount(), this.maxlength);
  }

  /** The unit of a native `maxlength` — the same count the plain mode's textarea shows. */
  private charCount(): number {
    return countUnits(this.text ?? '');
  }

  private countText(): string {
    return countText({
      count: this.charCount(),
      limit: this.maxlength,
      countLabel: this.opts.countLabel,
      overLimitLabel: this.opts.overLimitLabel,
      locale: resolveLocale(this.host, this.locale),
    });
  }

  /**
   * Rich mode has no text-field to announce its count: going over the limit (and how far) is
   * announced here, a moment after typing stops, and the region empties under the limit.
   */
  private scheduleLimitAnnouncement() {
    clearTimeout(this.limitTimer);
    if (!this.opts.richText || !this.opts.showCount) return;
    const text = this.over > 0 ? this.countText() : '';
    if (!text) {
      this.limitAnnouncement = '';
      return;
    }
    this.limitTimer = setTimeout(() => (this.limitAnnouncement = text), 500);
  }

  /**
   * The soft keyboard's Enter key says what Enter does here. Set on the composed native
   * control after each render (it has no prop for it), only when it differs.
   */
  private syncEnterKeyHint() {
    const control = this.opts.richText
      ? this.richEl?.querySelector<HTMLElement>('[data-part="editor"]')
      : this.textareaEl?.querySelector<HTMLElement>('textarea');
    const hint = this.opts.submitOnEnter ? 'send' : 'enter';
    if (control && control.getAttribute('enterkeyhint') !== hint) {
      control.setAttribute('enterkeyhint', hint);
    }
  }

  private canSend(): boolean {
    if (this.locked || this.opts.busy || this.over > 0) return false;
    return this.opts.allowEmpty || !this.isEmpty;
  }

  private clampRows(n: number): number {
    const lo = Math.max(1, this.minRows ?? 1);
    const hi = Math.max(lo, this.maxRows ?? 6);
    return Math.min(hi, Math.max(lo, Math.round(n) || lo));
  }

  /**
   * The message and the validity go to the form through `fc`; with `attachmentsName`, the
   * files go with the message, as one form value with an entry per file.
   */
  private syncForm() {
    this.fc.sync();
    const internals = this.fc.internals;
    if (!this.attachmentsName || typeof internals?.setFormValue !== 'function') return;
    let data: FormData | null = null;
    if (!this.isDisabled) {
      data = new FormData();
      if (this.name) data.append(this.name, this.message());
      for (const f of this.files ?? []) data.append(this.attachmentsName, f, f.name);
    }
    try {
      internals.setFormValue(data, JSON.stringify(this.isDisabled ? [] : [this.message()]));
    } catch {
      internals.setFormValue(data);
    }
  }

  /**
   * The composed textarea's control, or the rich-text editor: the anchor a blocked native
   * submit focuses and shows the message on.
   */
  private validityAnchor(): HTMLElement | null | undefined {
    return this.opts.richText
      ? this.richEl?.querySelector<HTMLElement>('[data-part="editor"]')
      : this.textareaEl?.querySelector<HTMLElement>('textarea');
  }

  /** `invalid`, then over a soft `maxlength`, then `required` with neither text nor a file. */
  private ownValidity(): ControlValidity | undefined {
    if (this.invalid) return { flags: { customError: true }, message: this.errorText };
    if (this.over > 0) return { flags: { tooLong: true }, message: this.countText() };
    if (this.required && this.isEmpty) {
      return { flags: { valueMissing: true }, message: this.opts.requiredMessage };
    }
    return undefined;
  }

  /**
   * Fits `rows` to the text: start at `minRows` and add a row while the control still
   * overflows, up to `maxRows`. Runs on the real control, so the consumer's font and padding
   * are what is measured; in an environment without layout (mock-doc) it stays at `minRows`.
   */
  private async autosize() {
    if (this.opts.richText) {
      this.sizeEditor();
      return;
    }
    const control = (await this.textareaEl?.getInputElement?.()) as HTMLTextAreaElement | null;
    if (!control || control.tagName !== 'TEXTAREA') return;
    const lo = this.clampRows(this.minRows);
    let rows = lo;
    control.rows = rows;
    const hi = this.clampRows(this.maxRows);
    while (rows < hi && control.scrollHeight > control.clientHeight) {
      rows++;
      control.rows = rows;
    }
    if (rows !== this.rows) this.rows = rows;
  }

  /**
   * The rich editor grows on its own; `minRows` / `maxRows` become a min and max height from
   * its computed line height (plus its own padding), and it scrolls past the max.
   */
  private sizeEditor() {
    const editor = this.richEl?.querySelector<HTMLElement>('[data-part="editor"]');
    if (!editor || typeof getComputedStyle !== 'function') return;
    const cs = getComputedStyle(editor);
    const line = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5 || 24;
    const pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const border = (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
    const extra = cs.boxSizing === 'border-box' ? pad + border : 0;
    const lo = this.clampRows(this.minRows);
    const hi = this.clampRows(this.maxRows);
    editor.style.minHeight = `${lo * line + extra}px`;
    editor.style.maxHeight = `${hi * line + extra}px`;
    editor.style.overflowY = 'auto';
  }

  // --- Rich formatting ---

  private editorSelection(): { sel: Selection; range: Range; editor: HTMLElement } | null {
    const editor = this.richEl?.querySelector<HTMLElement>('[data-part="editor"]');
    if (!editor || typeof window === 'undefined' || typeof window.getSelection !== 'function') {
      return null;
    }
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    const range = sel.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) return null;
    return { sel, range, editor };
  }

  /** The nearest `tag` around the caret, inside the editor, or null. */
  private enclosing(tag: string): HTMLElement | null {
    const found = this.editorSelection();
    // Focus on a toolbar button can leave no live selection in the editor: use the kept one.
    const editor = found?.editor ?? this.richEl?.querySelector<HTMLElement>('[data-part="editor"]');
    const range = found?.range ?? this.savedRange;
    if (!editor || !range) return null;
    let node: Node | null = range.startContainer;
    if (node.nodeType === 3) node = node.parentNode;
    const el = ((node as HTMLElement | null)?.closest?.(tag) ?? null) as HTMLElement | null;
    return el && editor.contains(el) && el !== editor ? el : null;
  }

  /**
   * Code, as Bold and Italic behave: a selection is wrapped (or, inside code, unwrapped); a
   * bare caret turns code on — an empty `<code>` holding a zero-width space, the caret inside,
   * so what is typed next is code. Pressed again at the end of the code (or the forward arrow
   * there — ArrowRight, ArrowLeft under RTL) it turns off: the caret steps out after it. A bare
   * caret in the middle of code unwraps it.
   */
  private async toggleCode(rich: RichTextEl) {
    this.restoreSelection();
    const found = this.editorSelection();
    if (!found) return;
    const code = this.enclosing('code');
    if (code && found.range.collapsed) {
      if (this.isCodeEmpty(code)) {
        this.removeEmptyCode(code, found.sel);
      } else if (this.caretAtEnd(code, found.range)) {
        this.exitCode(code, found.sel);
      } else {
        const range = document.createRange();
        range.selectNode(code);
        found.sel.removeAllRanges();
        found.sel.addRange(range);
        await rich.insertHtml?.(escapeHtml(this.codeText(code)));
      }
      this.notifyEditor();
      return;
    }
    if (code) {
      const range = document.createRange();
      range.selectNode(code);
      found.sel.removeAllRanges();
      found.sel.addRange(range);
      await rich.insertHtml?.(escapeHtml(this.codeText(code)));
      return;
    }
    const text = found.range.toString();
    if (text) {
      await rich.insertHtml?.(`<code>${escapeHtml(text)}</code>`);
      return;
    }
    // A bare caret: code on, for what is typed next.
    const el = document.createElement('code');
    const marker = document.createTextNode(ZWSP);
    el.appendChild(marker);
    found.range.insertNode(el);
    const inside = document.createRange();
    inside.setStart(marker, 1);
    inside.collapse(true);
    found.sel.removeAllRanges();
    found.sel.addRange(inside);
    this.notifyEditor();
  }

  private codeText(code: HTMLElement): string {
    return (code.textContent ?? '').replace(ZWSP_ALL, '');
  }

  private isCodeEmpty(code: HTMLElement): boolean {
    return this.codeText(code) === '';
  }

  /** Whether a collapsed range sits after the last visible character of `code`. */
  private caretAtEnd(code: HTMLElement, range: Range): boolean {
    const tail = document.createRange();
    tail.selectNodeContents(code);
    tail.setStart(range.endContainer, range.endOffset);
    return tail.toString().replace(ZWSP_ALL, '') === '';
  }

  /** Puts the caret just after `code`, in a text node of its own so typing lands outside. */
  private exitCode(code: HTMLElement, sel: Selection) {
    let next = code.nextSibling;
    if (!next || next.nodeType !== 3) {
      next = document.createTextNode(ZWSP);
      code.after(next);
    }
    // A caret at offset 0 of the next text is the same spot as the end of the code, and the
    // browser types into the code: a zero-width space gives the caret a place of its own.
    const text = next as Text;
    if (!text.data.startsWith(ZWSP)) text.insertData(0, ZWSP);
    const range = document.createRange();
    range.setStart(text, 1);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
  }

  private removeEmptyCode(code: HTMLElement, sel: Selection) {
    const marker = document.createTextNode('');
    code.replaceWith(marker);
    const range = document.createRange();
    range.setStart(marker, 0);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
  }

  /** Code turned on and left without typing anything is taken out again. */
  private dropStrayCode() {
    const editor = this.richEl?.querySelector<HTMLElement>('[data-part="editor"]');
    if (!editor) return;
    const here = this.enclosing('code');
    editor.querySelectorAll('code').forEach((code) => {
      if (code !== here && this.isCodeEmpty(code)) code.remove();
    });
  }

  /** Tells the editor its DOM changed outside a typed edit, so the value is read again. */
  private notifyEditor() {
    const editor = this.richEl?.querySelector<HTMLElement>('[data-part="editor"]');
    editor?.dispatchEvent(new globalThis.Event('input', { bubbles: true }));
    this.rememberSelection();
    this.syncPressed();
  }

  /**
   * Opens the link panel on the editor's selection, prefilled with the address of the link the
   * caret is in (then the panel can also remove it).
   */
  private async toggleLink(_rich: RichTextEl) {
    this.rememberSelection();
    const anchor = this.enclosing('a') as HTMLAnchorElement | null;
    this.linkAnchor = anchor ?? undefined;
    this.linkEditing = !!anchor;
    const selected = this.savedRange?.toString().trim() ?? '';
    this.linkValue = anchor?.getAttribute('href') ?? (normalizeLinkUrl(selected) ? selected : '');
    this.linkError = undefined;
    this.focusLinkField = true;
    this.linkOpen = true;
  }

  private linkLabel(key: keyof ComposerLinkLabels): string {
    const labels = jsonProp<ComposerLinkLabels>(this.linkLabels);
    return (typeof labels === 'object' ? labels?.[key] : undefined) ?? DEFAULT_LINK_LABELS[key];
  }

  /** Closes the panel and puts the caret back in the editor where it was. */
  private closeLink(restore = true) {
    this.linkOpen = false;
    this.linkError = undefined;
    this.linkAnchor = undefined;
    if (restore) {
      this.restoreSelection();
      void this.richEl?.setFocus?.().then(() => this.restoreSelection());
    }
  }

  private applyLink = async () => {
    const href = normalizeLinkUrl(this.linkValue);
    if (!href) {
      this.linkError = this.linkLabel('invalid');
      this.focusLinkField = true;
      return;
    }
    const rich = this.richEl;
    const anchor = this.linkAnchor;
    this.closeLink(false);
    if (!rich) return;
    this.restoreSelection();
    const found = this.editorSelection();
    if (anchor?.isConnected) {
      // Re-link the whole link, not only the part the caret was in.
      const range = document.createRange();
      range.selectNodeContents(anchor);
      found?.sel.removeAllRanges();
      found?.sel.addRange(range);
      await rich.format?.('createLink', href);
    } else if (!found || found.range.collapsed) {
      const text = this.linkValue.trim();
      await rich.insertHtml?.(`<a href="${escapeHtml(href)}">${escapeHtml(text)}</a>`);
    } else {
      await rich.format?.('createLink', href);
    }
    this.collapseAfterLink();
    this.syncPressed();
  };

  private removeLink = async () => {
    const rich = this.richEl;
    const anchor = this.linkAnchor;
    this.closeLink(false);
    if (!rich) return;
    this.restoreSelection();
    const found = this.editorSelection();
    if (anchor?.isConnected && found) {
      const range = document.createRange();
      range.selectNodeContents(anchor);
      found.sel.removeAllRanges();
      found.sel.addRange(range);
    }
    await rich.format?.('unlink');
    this.collapseAfterLink();
    this.syncPressed();
  };

  /** After linking, the caret goes to the end of the change so typing carries on after it. */
  private collapseAfterLink() {
    const found = this.editorSelection();
    if (!found) return;
    found.sel.collapseToEnd();
    this.rememberSelection();
  }

  private handleLinkKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.closeLink();
    } else if (e.key === 'Enter' && (e.target as HTMLElement).matches('input')) {
      e.preventDefault();
      e.stopPropagation();
      void this.applyLink();
    }
  };

  private handleLinkInput = (e: CustomEvent<string>) => {
    e.stopPropagation();
    this.linkValue = e.detail ?? '';
    if (this.linkError) this.linkError = undefined;
  };

  /** The link panel's composed controls report to the composer, not to the page. */
  private stopEvent = (e: Event) => e.stopPropagation();

  private handleLinkAction = (e: CustomEvent<MouseEvent>) => {
    e.stopPropagation();
    const action = (e.currentTarget as HTMLElement).getAttribute('data-action');
    if (action === 'apply') void this.applyLink();
    else if (action === 'remove') void this.removeLink();
    else this.closeLink();
  };

  // --- Selection memory ---

  /** Keeps the editor's current selection, so a picker or the link panel can put it back. */
  private rememberSelection() {
    const found = this.editorSelection();
    if (found) this.savedRange = found.range.cloneRange();
  }

  private restoreSelection() {
    const editor = this.richEl?.querySelector<HTMLElement>('[data-part="editor"]');
    const range = this.savedRange;
    if (!editor || typeof window === 'undefined' || typeof window.getSelection !== 'function') {
      return;
    }
    // The editor still holds a live selection: that one is current, the kept one may be stale.
    if (document.activeElement === editor && this.editorSelection()) {
      this.rememberSelection();
      return;
    }
    editor.focus();
    if (!range || !editor.contains(range.startContainer) || !editor.contains(range.endContainer)) {
      return;
    }
    const sel = window.getSelection();
    if (!sel) return;
    sel.removeAllRanges();
    sel.addRange(range);
  }

  /** `aria-pressed` for every formatting button, from the caret's position. */
  private syncPressed = () => {
    if (!this.opts.richText || typeof document === 'undefined') return;
    const state = (command: string) => {
      try {
        return typeof document.queryCommandState === 'function'
          ? document.queryCommandState(command)
          : false;
      } catch {
        return false;
      }
    };
    const next: Partial<Record<ComposerFormat, boolean>> = {
      bold: state('bold'),
      italic: state('italic'),
      bulletList: state('insertUnorderedList'),
      numberedList: state('insertOrderedList'),
      code: !!this.enclosing('code'),
      link: !!this.enclosing('a'),
    };
    const changed = FORMATS.some((f) => !!next[f] !== !!this.pressed[f]);
    if (changed) this.pressed = next;
    this.rememberSelection();
    this.dropStrayCode();
  };

  private watchSelection() {
    if (typeof document === 'undefined') return;
    document.addEventListener('selectionchange', this.syncPressed);
  }

  private unwatchSelection() {
    if (typeof document === 'undefined') return;
    document.removeEventListener('selectionchange', this.syncPressed);
  }

  /**
   * Bound to `pointerdown` and to `mousedown`. Cancelling `pointerdown` is enough where the
   * engine then drops the press's mouse events (Chromium, Firefox, Safari). `mousedown` is the
   * event whose default action moves focus, so it is cancelled as well: where it still arrives
   * after a tap (WebKit's WPE build under Playwright sends it as a separate mouse pointer), the
   * box would blur and be focused again, which closes and reopens a soft keyboard.
   */
  private handleFormatPress = (e: Event) => {
    // Keep the selection in the editor: a focused button has no selection to format.
    if ((e.target as HTMLElement).closest('[data-part="format-button"]')) e.preventDefault();
  };

  private handleFormatClick = (e: Event) => {
    const control = (e.target as HTMLElement).closest<HTMLElement>('[data-part="format-button"]');
    if (!control) return;
    e.preventDefault();
    const format = control.getAttribute('data-command') as ComposerFormat | null;
    if (format) void this.applyFormat(format);
  };

  // --- Relays from the composed controls ---

  private handleInput = (e: CustomEvent<string>) => {
    e.stopPropagation();
    const detail = e.detail ?? '';
    if (this.opts.richText) {
      // The editor's HTML is already sanitised with the same allowlist: only its text is read.
      this.html = detail;
      this.text = htmlToText(detail).replace(ZWSP_ALL, '');
    } else {
      this.setContent(detail);
    }
    this.relaying = true;
    try {
      this.value = this.opts.richText ? this.html : this.text;
    } finally {
      this.relaying = false;
    }
    this.syncForm();
    this.scheduleLimitAnnouncement();
    this.emptyTortillaChatComposerInput.emit(this.value);
    void this.autosize();
  };

  /**
   * The composed box committed (it lost focus after an edit): this host's Change, cancelable.
   * Prevented, the value goes back to what it was at focus, and so does the composed box.
   */
  private handleChange = (e: CustomEvent<string>) => {
    e.stopPropagation();
    const previous = this.committed;
    const next = this.value ?? '';
    if (next === previous) return;
    const stood = commitChange(
      this.emptyTortillaChatComposerChange,
      next,
      previous,
      (v) => {
        this.value = v;
      },
      () => this.fc.sync(),
    );
    if (!stood) e.preventDefault();
    this.committed = this.value ?? '';
  };

  private handleFocus = (e: CustomEvent<FocusEvent>) => {
    e.stopPropagation();
    this.committed = this.value ?? '';
    this.focused = true;
    if (this.opts.richText) {
      this.watchSelection();
      this.syncPressed();
    }
  };

  private handleBlur = (e: CustomEvent<FocusEvent>) => {
    e.stopPropagation();
    this.focused = false;
    // The last selectionchange may not have run yet: keep the caret as it is when focus leaves.
    this.rememberSelection();
    this.unwatchSelection();
  };

  private handleFiles = (e: CustomEvent<File[]>) => {
    e.stopPropagation();
    const before = this.files;
    const next = [...(e.detail ?? [])];
    // A chip removed from the keyboard takes its focused remove button with it.
    const chips = this.host.querySelector('[data-part="attachments"]');
    const focusInChips =
      typeof document !== 'undefined' && !!chips?.contains(document.activeElement);
    this.files = next;
    this.syncForm();
    this.emptyTortillaChatComposerAttach.emit({ files: [...this.files] });
    if (focusInChips && next.length < before.length) {
      const index = before.findIndex((f, i) => next[i] !== f);
      this.refocusAfterRemoval(index < 0 ? next.length : index);
    }
  };

  /**
   * Once the chips have re-rendered: the remove button now at `index` (the next file), else
   * the one before it, else the text box. Left alone if focus already went somewhere.
   */
  private refocusAfterRemoval(index: number) {
    const settle = () => {
      const active = document.activeElement;
      if (active && active !== document.body && active.isConnected) return;
      const buttons = Array.from(
        this.host.querySelectorAll<HTMLElement>(
          '[data-part="attachments"] [data-part="close-button"]',
        ),
      );
      const target = buttons[index] ?? buttons[index - 1];
      if (target) target.focus();
      else void this.setFocus();
    };
    // After the file list's own render, which Stencil runs on the next frame.
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => setTimeout(settle));
    } else {
      setTimeout(settle);
    }
  }

  private handleAttachClick = () => {
    if (this.locked) return;
    void this.fileUploadEl?.openPicker?.();
  };

  private dragHasFiles(e: DragEvent): boolean {
    return !!this.opts.attachments && !this.locked && !!e.dataTransfer?.types?.includes?.('Files');
  }

  private handleDragOver = (e: DragEvent) => {
    if (!this.dragHasFiles(e)) return;
    e.preventDefault();
    if (!this.dragOver) this.dragOver = true;
  };

  private handleDragLeave = (e: DragEvent) => {
    const root = e.currentTarget as HTMLElement;
    if (!root.contains(e.relatedTarget as Node | null)) this.dragOver = false;
  };

  private handleDrop = (e: DragEvent) => {
    this.dragOver = false;
    if (!this.dragHasFiles(e)) return;
    e.preventDefault();
    const dropped = e.dataTransfer?.files ? Array.from(e.dataTransfer.files) : [];
    if (dropped.length) void this.fileUploadEl?.addFiles?.(dropped);
  };

  /**
   * A send from the button puts focus back in the text box: the button turns disabled under
   * it once the box is empty, which would drop focus to the page — and on a phone close the
   * keyboard after every message. Not when the submit handler moved focus somewhere itself.
   */
  private handleSendClick = async (e: CustomEvent<MouseEvent>) => {
    e.stopPropagation();
    const within = typeof document !== 'undefined' && this.host.contains(document.activeElement);
    const sent = await this.submit();
    if (!sent || !within) return;
    const active = document.activeElement;
    if (!active || active === document.body || this.host.contains(active)) {
      await this.setFocus();
    }
  };

  /**
   * While the text box has focus, a press on Send leaves it there (the soft keyboard stays).
   * On `pointerdown` and on `mousedown`, for the reason given on `handleFormatPress`.
   */
  private handleSendPress = (e: Event) => {
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    if (active && active.closest('[data-part="field"]') && this.host.contains(active)) {
      e.preventDefault();
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.defaultPrevented) return;
    const target = e.target as HTMLElement | null;
    if (!target?.closest('textarea, [data-part="editor"]')) return;
    const accelerator = e.ctrlKey || e.metaKey;
    const inEditor = this.opts.richText && !!target.closest('[data-part="editor"]');
    if (inEditor && accelerator && !e.altKey && !e.shiftKey) {
      const key = e.key.toLowerCase();
      if (key === 'k' || key === 'e') {
        e.preventDefault();
        void this.applyFormat(key === 'k' ? 'link' : 'code');
        return;
      }
    }
    // The arrow that moves forward in the writing direction: ArrowLeft under RTL.
    const forward = resolveDirection(target) === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    if (inEditor && e.key === forward && !accelerator && !e.shiftKey && !e.altKey) {
      // At the end of code, the arrow steps out of it: the next word is plain again.
      const code = this.enclosing('code');
      const found = this.editorSelection();
      const after = code?.nextSibling;
      // Text right after the code: the browser's own step already leaves it.
      const textAfter = after?.nodeType === 3 && (after as Text).data.replace(ZWSP_ALL, '') !== '';
      if (code && found?.range.collapsed && this.caretAtEnd(code, found.range) && !textAfter) {
        e.preventDefault();
        this.exitCode(code, found.sel);
        // The step out added a text node: the editor reads its value again (as the Code
        // button's step does), or its next render would put the old markup back and the
        // caret at the start.
        this.notifyEditor();
      }
      return;
    }
    if (e.key !== 'Enter') return;
    // A composing IME uses Enter to accept a candidate, never to send.
    if (isComposing(e)) return;
    const sends = accelerator || (this.opts.submitOnEnter && !e.shiftKey && !e.altKey);
    if (!sends) {
      if (inEditor && e.shiftKey && !e.altKey) this.listBreak(e);
      return;
    }
    e.preventDefault();
    void this.submit();
  };

  /**
   * Shift+Enter in a list item: the next item, as Enter does in a document — or, on an empty
   * item, out of the list (the item becomes a paragraph after it). Elsewhere the browser's line
   * break stands.
   */
  private listBreak(e: KeyboardEvent) {
    const item = this.enclosing('li');
    const rich = this.richEl;
    if (!item || !rich || this.locked) return;
    e.preventDefault();
    const empty = (item.textContent ?? '').replace(/\u200b/g, '').trim() === '';
    if (empty) {
      const list = item.closest('ol, ul');
      void rich.format?.(list?.tagName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList');
    } else {
      void rich.format?.('insertParagraph');
    }
  }

  // --- Render ---

  private renderFormatGlyph(format: ComposerFormat) {
    switch (format) {
      case 'bold':
        return <b aria-hidden="true">B</b>;
      case 'italic':
        return <i aria-hidden="true">I</i>;
      case 'code':
        return <span aria-hidden="true">{'</>'}</span>;
      case 'link':
        return (
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        );
      case 'bulletList':
        return (
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M9 6h11M9 12h11M9 18h11"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
            <circle cx="4.5" cy="6" r="1.5" fill="currentColor" />
            <circle cx="4.5" cy="12" r="1.5" fill="currentColor" />
            <circle cx="4.5" cy="18" r="1.5" fill="currentColor" />
          </svg>
        );
      case 'numberedList':
        return (
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M10 6h10M10 12h10M10 18h10"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            />
            <text x="2" y="8" font-size="7" fill="currentColor" font-family="sans-serif">
              1
            </text>
            <text x="2" y="14" font-size="7" fill="currentColor" font-family="sans-serif">
              2
            </text>
            <text x="2" y="20" font-size="7" fill="currentColor" font-family="sans-serif">
              3
            </text>
          </svg>
        );
    }
  }

  private renderField(o: EmptyTortillaChatComposer['opts']) {
    const hasVisibleLabel = !!this.label || hasSlotContent(this.host, 'label');
    const hiddenName = !hasVisibleLabel ? (this.ariaLabel ?? undefined) : undefined;
    // A `<label for>` pointing at the host names the box when it has no name of its own.
    const labelledby =
      this.ariaLabelledby ?? (!hasVisibleLabel && !hiddenName ? this.fc.labelIds() : undefined);
    const id = this.resolvedId();
    // The composer's own rule is text *or* a file: the box is only required while text is
    // what is missing, so an attachment alone never trips the box's own native check.
    const required = !!this.required && this.files.length === 0;
    // Both modes take the same label, helper and error content. An invisible name goes to the
    // control as its aria-label — never as a hidden label, which would leave the required
    // mark standing alone where the label would be.
    const forwarded = [
      <slot name="label" slot="label" />,
      <slot name="helper" slot="helper" />,
      <slot name="error" slot="error" />,
    ];
    if (o.richText) {
      const counting = o.showCount;
      if (!this.focused) this.describedCount = counting ? this.countText() : null;
      return [
        <empty-tortilla-rich-text
          live={this.mentionLive}
          errorLive={this.errorLive}
          ref={(el) => {
            this.richEl = el as RichTextEl | undefined;
            // This host submits, validates and resets: the composed editor takes no part.
            detachFromForm(el);
          }}
          data-part="field"
          label={this.label}
          ariaLabel={hiddenName}
          ariaLabelledby={labelledby}
          placeholder={this.placeholder}
          helperText={this.helperText}
          errorText={this.errorText}
          value={this.html}
          sanitize={o.sanitize}
          sanitizeOptions={this.sanitizeOptions}
          options={this.mentionOptions ?? []}
          triggers={this.mentionTriggers ?? ['@']}
          emptyText={this.mentionEmptyText}
          statusTemplate={this.mentionStatusTemplate ?? DEFAULT_MENTION_STATUS}
          locale={this.locale}
          popupPlacement={this.mentionPlacement ?? 'top-start'}
          mentionClass={this.mentionClass}
          listboxClass={this.mentionListboxClass}
          optionClass={this.mentionOptionClass}
          disabled={this.isDisabled}
          readonly={this.readonly}
          required={required}
          invalid={!!this.invalid || this.over > 0}
          ariaDescribedby={this.describedCount === null ? undefined : `${id}-count-description`}
          outerClass={this.fieldClass}
          editorClass={this.editorClass ?? this.textareaClass}
          onEmptyTortillaRichTextInput={this.handleInput}
          onEmptyTortillaRichTextChange={this.handleChange}
          onEmptyTortillaRichTextFocus={this.handleFocus}
          onEmptyTortillaRichTextBlur={this.handleBlur}
        >
          {forwarded}
        </empty-tortilla-rich-text>,
        counting && (
          <span
            data-part="count"
            id={`${id}-count`}
            class={this.countClass}
            data-state={this.over > 0 ? 'over' : 'default'}
          >
            {this.countText()}
          </span>
        ),
        this.describedCount !== null && (
          // Read only through aria-describedby (a hidden element it points at still describes).
          <span id={`${id}-count-description`} hidden>
            {this.describedCount}
          </span>
        ),
        counting && (
          <SrStatus part="limit-status" text={this.limitAnnouncement} live={this.limitLive} />
        ),
      ];
    }
    return (
      <empty-tortilla-textarea
        ref={(el) => {
          this.textareaEl = el as TextareaEl | undefined;
          // This host submits, validates and resets: the composed textarea takes no part.
          detachFromForm(el);
        }}
        live={this.limitLive}
        errorLive={this.errorLive}
        data-part="field"
        label={this.label}
        ariaLabel={hiddenName}
        ariaLabelledby={labelledby}
        placeholder={this.placeholder}
        helperText={this.helperText}
        errorText={this.errorText}
        value={this.text}
        rows={this.rows}
        resize="none"
        maxlength={this.maxlength}
        showCount={o.showCount}
        countLabel={o.countLabel}
        overLimitLabel={o.overLimitLabel}
        locale={this.locale}
        disabled={this.isDisabled}
        readonly={this.readonly}
        required={required}
        invalid={this.invalid}
        outerClass={this.fieldClass}
        inputClass={this.textareaClass}
        countClass={this.countClass}
        onEmptyTortillaTextareaInput={this.handleInput}
        onEmptyTortillaTextareaChange={this.handleChange}
        onEmptyTortillaTextareaFocus={this.handleFocus}
        onEmptyTortillaTextareaBlur={this.handleBlur}
      >
        {forwarded}
      </empty-tortilla-textarea>
    );
  }

  private renderLinkPanel() {
    const id = this.resolvedId();
    const button = (action: 'apply' | 'remove' | 'cancel', label: string) => (
      <empty-tortilla-button
        data-part="link-action"
        data-action={action}
        type="button"
        label={label}
        outerClass={this.linkButtonClass}
        onEmptyTortillaButtonClick={this.handleLinkAction}
      />
    );
    return (
      <div
        data-part="link-panel"
        role="group"
        aria-labelledby={`${id}-link-title`}
        class={this.linkPanelClass}
        onKeyDown={this.handleLinkKeyDown}
      >
        <span id={`${id}-link-title`} style={SR_ONLY_STYLE}>
          {this.formatLabel('link')}
        </span>
        <empty-tortilla-text-field
          live={this.linkLive}
          errorLive={this.linkLive}
          ref={(el) => {
            this.linkFieldEl = el as TextFieldEl | undefined;
            detachFromForm(el);
          }}
          data-part="link-input"
          type="url"
          label={this.linkLabel('url')}
          placeholder={this.linkLabel('placeholder')}
          value={this.linkValue}
          autocomplete="url"
          invalid={!!this.linkError}
          errorText={this.linkError}
          inputClass={this.linkInputClass}
          onEmptyTortillaTextFieldInput={this.handleLinkInput}
          onEmptyTortillaTextFieldChange={this.stopEvent}
          onEmptyTortillaTextFieldFocus={this.stopEvent}
          onEmptyTortillaTextFieldBlur={this.stopEvent}
        />
        {button('apply', this.linkLabel('apply'))}
        {this.linkEditing && button('remove', this.linkLabel('remove'))}
        {button('cancel', this.linkLabel('cancel'))}
      </div>
    );
  }

  render() {
    const o = this.opts;
    const state = controlState(
      { disabled: this.isDisabled, readonly: this.readonly, invalid: this.invalid },
      o.busy ? 'busy' : this.focused ? 'focused' : 'default',
    );
    const hasAttachIcon = hasSlotContent(this.host, 'attach-icon');
    const sendText = o.busy ? o.busyLabel : o.sendLabel;
    const showFormats = o.richText && o.richToolbar;
    const showToolbar = o.attachments || this.hasToolbar || showFormats;

    return (
      <div
        data-empty-tortilla-component-name="chat-composer"
        role="group"
        aria-busy={o.busy ? 'true' : undefined}
        data-state={state}
        data-mode={o.richText ? 'rich' : 'plain'}
        data-empty={this.isEmpty ? 'true' : 'false'}
        data-drag-over={this.dragOver ? 'true' : undefined}
        class={this.outerClass}
        onKeyDown={this.handleKeyDown}
        onDragOver={this.handleDragOver}
        onDragLeave={this.handleDragLeave}
        onDrop={this.handleDrop}
      >
        {/* Reading order is Tab order: the chips sit above the text, so they come first. */}
        {o.attachments && (
          <div data-part="attachments" class={this.attachmentsClass}>
            <empty-tortilla-file-upload
              live={this.attachmentLive}
              errorLive={this.attachmentLive}
              ref={(el) => {
                this.fileUploadEl = el as FileUploadEl | undefined;
                detachFromForm(el);
              }}
              showDropzone={false}
              accept={this.accept}
              multiple={o.multiple}
              maxFiles={this.maxFiles}
              maxSize={this.maxSize}
              disabled={this.locked}
              locale={this.locale}
              removeFileLabel={o.removeFileLabel}
              fileChipClass={this.chipClass}
              onEmptyTortillaFileUploadChange={this.handleFiles}
            />
          </div>
        )}

        {this.renderField(o)}

        {o.richText && this.linkOpen && this.renderLinkPanel()}

        <div data-part="footer" class={this.footerClass}>
          {showToolbar && (
            <empty-tortilla-toolbar
              data-part="toolbar"
              label={o.toolbarLabel}
              outerClass={this.toolbarClass}
              onPointerDown={this.handleFormatPress}
              onMouseDown={this.handleFormatPress}
              onClick={this.handleFormatClick}
            >
              {o.attachments && (
                <button
                  type="button"
                  data-part="attach-button"
                  class={this.attachButtonClass}
                  aria-label={hasAttachIcon ? o.attachLabel : undefined}
                  title={o.attachLabel}
                  disabled={this.locked}
                  onClick={this.handleAttachClick}
                >
                  {hasAttachIcon ? (
                    <slot name="attach-icon" />
                  ) : (
                    <span data-part="attach-text">{o.attachLabel}</span>
                  )}
                </button>
              )}
              {showFormats &&
                FORMATS.map((format) => (
                  <button
                    key={format}
                    type="button"
                    data-part="format-button"
                    data-command={format}
                    class={this.formatButtonClass}
                    aria-label={this.formatLabel(format)}
                    title={this.formatLabel(format)}
                    aria-pressed={this.pressed[format] ? 'true' : 'false'}
                    disabled={this.locked}
                  >
                    {this.renderFormatGlyph(format)}
                  </button>
                ))}
              <slot name="toolbar" />
            </empty-tortilla-toolbar>
          )}
          <empty-tortilla-button
            data-part="send"
            type="button"
            label={o.hideSendLabel ? undefined : sendText}
            ariaLabel={sendText}
            disabled={!this.canSend()}
            outerClass={this.sendClass}
            onPointerDown={this.handleSendPress}
            onMouseDown={this.handleSendPress}
            onEmptyTortillaButtonClick={this.handleSendClick}
          >
            {/* A wrapper, not `<slot name="send-icon" slot="start-icon">`: light-DOM forwarding only
                works when the outer and inner slot names match. The span is this
                component's own node, so the button's pass moves it into `start-icon`, and this
                component's pass fills it with the consumer's icon. */}
            <span slot="start-icon" data-part="send-icon" style={{ display: 'contents' }}>
              <slot name="send-icon" />
            </span>
          </empty-tortilla-button>
        </div>
        {/* Always mounted, so the region exists before the busy label lands in it. */}
        <SrStatus part="send-status" text={o.busy ? o.busyLabel : ''} live={this.sendLive} />
      </div>
    );
  }
}
