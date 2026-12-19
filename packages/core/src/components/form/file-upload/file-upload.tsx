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
import { formatBytes, formatNumber } from '../../../utils/number-format';
import { type CountTemplate, fillTemplate, formatCount } from '../../../utils/format';
import { SrStatus, nextAnnouncement } from '../../../utils/sr-status';
import { hasDefaultSlotContent, hasSlotContent } from '../../../utils/slots';
import {
  booleanAttribute,
  NO_FORM,
  adoptHostAria,
  commitChange,
  controlState,
  describedBy as describedByIds,
  formControl,
  hasHelper,
  joinIds,
} from '../../../utils/form-control';
import { resolveLocale } from '../../../utils/locale';
import { jsonProp } from '../../../utils/prop-value';
import { uniqueId } from '../../../utils/id';
import { observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { type LiveMode } from '../../../utils/live';
import { NOT_DRAWN_STYLE } from '../../../utils/visually-hidden';

/** The drop target's drag events, each counted or acted on by `handleTargetDrag`. */
const DRAG_EVENTS = ['dragenter', 'dragover', 'dragleave', 'drop'] as const;

/** Where a file stands in the consumer's upload; `idle` until `setFileState()` says otherwise. */
export type FileUploadState = 'idle' | 'uploading' | 'processing' | 'error' | 'done';

/** The text for each upload state (`fileStateLabels`). */
export type FileUploadStateLabels = Partial<Record<FileUploadState, string>>;

/** Why a file was refused: its type, its size, or one file too many. */
export type FileUploadRejectReason = 'type' | 'size' | 'count';

/** One refused file, in `emptyTortillaFileUploadReject`. */
export interface FileUploadRejection {
  file: File;
  reason: FileUploadRejectReason;
}

const FILES_ADDED: CountTemplate = { one: '{name} added', other: '{count} files added: {names}' };
const REJECT_COUNT: CountTemplate = {
  one: 'no more than {max} file',
  other: 'no more than {max} files',
};
const FILES_CHOSEN: CountTemplate = { one: '{name}', other: '{count} files chosen' };

/** The separator a list falls back to where `Intl.ListFormat` is missing. */
function listOf(items: string[], locale: string): string {
  const LF = (
    Intl as unknown as {
      ListFormat?: new (l: string, o: object) => { format(i: string[]): string };
    }
  ).ListFormat;
  if (!LF) return items.join(', ');
  try {
    return new LF(locale, { type: 'conjunction', style: 'long' }).format(items);
  } catch {
    return items.join(', ');
  }
}

/**
 * `empty-tortilla-file-upload` — headless file upload with drag-and-drop.
 *
 * ```html
 * <empty-tortilla-file-upload label="Upload files" multiple accept="image/*">
 *   Drop images here or click to browse
 * </empty-tortilla-file-upload>
 * ```
 *
 * ## Slots
 * - (default)        — content inside the dropzone (e.g. call-to-action text)
 * - `label`          — label content; falls back to the `label` prop. Composed via
 *   `empty-tortilla-label` (see its own doc comment), rendered as a real `<label for>`
 *   pointing at the dropzone `<button>`, so clicking the label text opens the file picker.
 *
 * ## Name
 * The dropzone button is named by the label (prop or slot) when there is one, else by its own
 * content (the default slot's call to action). With neither, `dropzoneLabel` names it;
 * `ariaLabel` always wins.
 *
 * ## Read-only and disabled
 * `readonly` keeps the files on show and the dropzone focusable (`aria-disabled="true"`), but
 * offers no picker, refuses a drag (`dropEffect: "none"`, no `drag-over`) and renders the rows
 * without remove buttons. `disabled` (or a disabled `<fieldset>`) also disables the dropzone and
 * every row's remove button. A refused drop is always cancelled, so the browser never opens the
 * dropped file instead.
 *
 * ## Focus after a removal
 * Removing a file with its remove button moves focus to the next row's remove button (or the
 * previous one, for the last row), and to the dropzone once the list is empty. Without a
 * dropzone (`showDropzone={false}`), the host that draws its own trigger returns focus itself
 * when `emptyTortillaFileUploadChange` reports the emptied list.
 *
 * ## Form
 * The host takes part in its form like a native `<input type="file">`: with `name`, it submits
 * every accepted file under that name (one entry per file; nothing while the list is empty).
 * `required` blocks a submit while no file is chosen (`valueMissing`, `requiredMessage`);
 * `invalid` blocks it with `errorText`. Read-only submits and is never invalid; disabled
 * submits nothing. A form reset goes back to `defaultValue` (an empty list without one).
 * Files cannot be restored by the browser (Back without the page cache), as on a native input.
 *
 * `accept` and `maxSize` only help the user choose: a file's type is read from its extension
 * and is trivially spoofed, so the server must check what it receives.
 *
 * ## Value
 * `value` is the list of accepted files (`File[]`). Choosing, dropping (or `addFiles()`) and
 * removing a file write it, then fire `emptyTortillaFileUploadChange` with the new list;
 * `preventDefault()` on it puts the previous list back. Setting `value` from script, and
 * `clearFiles()`, fire nothing.
 *
 * ## Single file
 * Without `multiple`, an accepted file replaces the chosen one; a refused file (or a drop with
 * no file in it) leaves it in place. `emptyTortillaFileUploadChange` fires only when the list changed.
 *
 * ## Without a dropzone
 * `showDropzone={false}` renders only the file list — for a host that draws its own trigger
 * elsewhere (a chat composer's attach button in its toolbar). That host opens the picker with
 * `openPicker()` and hands files over with `addFiles()`; both go through the same
 * `accept` / `maxSize` / `maxFiles` checks and events as the dropzone.
 *
 * ## Drop target
 * `dropTarget` (an element, or its id) makes a larger area take dropped files, such as the
 * whole composer around a component without its dropzone. While files are dragged over it,
 * the target has `data-drag-over="true"` and the outer element `data-state="drag-over"`, so it
 * can show a "Drop to attach" overlay. Crossing the target's own children never turns the
 * state off. A drop adds the files as `addFiles()` does. A drag that carries no files (selected
 * text) is left to the browser. Read-only or disabled, the target refuses the drag as the
 * dropzone does.
 *
 * ## Announcements and status
 * A screen reader hears what a sighted user sees happen: the drop zone (or the drop target)
 * being entered and left during a drag, the files added (count and names), each refused file with its reason, a file
 * removed, and a file's upload finishing or failing. Every phrase is a template prop; counts go
 * through `Intl.NumberFormat` (`locale`). `showStatus` adds a visible line under the dropzone
 * ("No file chosen" / "3 files chosen") that also describes the dropzone button.
 *
 * ## Upload state per file
 * The component does not upload; it shows what the consumer reports. `setFileState(file,
 * 'uploading' | 'processing' | 'error' | 'done', { message, progress })` puts `data-state` on that
 * file's row and renders the state as text (`fileStateLabels`), the message and the progress as
 * a percentage — never colour alone.
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="..."]` selectors
 * - **State CSS**: `[data-state="drag-over"]`, `[data-state="disabled"]`, `[data-state="readonly"]`, `[data-state="invalid"]`;
 *   `[data-drag-over="true"]` on the `dropTarget` element while files are dragged over it
 *
 * The outer element (outer `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="file-upload"]` or the `empty-tortilla-file-upload` tag.
 * @part dropzone     - Clickable/droppable `<button type="button">`
 * @part helper       - Helper text `<span>`
 * @part error        - Error message `<span>` with `role="alert"`
 * @part file-list    - `<ul>` containing accepted files
 * @part file-item    - `<li>` for each file, holding a composed `empty-tortilla-chip`
 * @part file-name    - File name `<span>` (inside the chip), with the whole name as its `title`
 * @part file-size    - Formatted size `<span>` (inside the chip)
 * @part close-button - Remove `<button>` per file (the composed chip's remove-button part)
 * @part status       - Visible status line `<span>` ("No file chosen"); only with `showStatus`
 * @part file-status  - A file's upload state as text `<span>`; only once `setFileState()` set one
 * @part file-progress - A file's progress as a percentage `<span>`
 * @part file-message - A file's message `<span>` (the error's reason, say)
 * @part announcer    - Visually hidden live region for the announcements
 *
 * The label is composed via `empty-tortilla-label` — its own parts (`start`/`end`/
 * `required-indicator`) live one level deeper, inside `empty-tortilla-file-upload
 * empty-tortilla-label`.
 */
@Component({
  tag: 'empty-tortilla-file-upload',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaFileUpload {
  @Element() host!: HTMLElement;

  private inputEl?: HTMLInputElement;
  private readonly uid = uniqueId('empty-tortilla-file-upload');
  /** A stable key per file, so removing one row never re-creates (and unfocuses) the others. */
  private readonly fileKeys = new WeakMap<File, string>();
  /** The row index to focus after a removal through its remove button, until the next render. */
  private focusAfterRemove?: number;
  private dropzoneEl?: HTMLButtonElement;
  private rootEl?: HTMLElement;
  /** The list the control loaded with: the reset target when there is no `defaultValue`. */
  private loadedValue?: File[];
  /** The `dropTarget` element the drag listeners are on. */
  private boundTarget?: HTMLElement;
  /**
   * `dragenter` minus `dragleave` seen on the drop target. Its children fire both as the
   * pointer crosses them (enter the next one, then leave the last), so the drag has left
   * only when this is back to 0.
   */
  private targetDepth = 0;

  private fc = formControl({
    name: () => this.name,
    value: () => this.files,
    anchor: () => this.dropzoneEl,
    validity: () => {
      if (this.required && this.files.length === 0)
        return {
          flags: { valueMissing: true },
          message: this.requiredMessage ?? 'Choose a file to continue',
        };
      if (this.invalid) return { flags: { customError: true }, message: this.errorText };
      return undefined;
    },
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    // No `restore`: the browser cannot restore files, as with a native file input.
  });
  /**
   * A framework may fill (or empty) the default slot's text after load: it is re-read on every
   * mutation, so the fallback `dropzoneLabel` never overrides visible text, nor goes missing
   * once the text is gone.
   */
  private slotWiring = whileConnected(() =>
    observeChildren(this.host, () => this.syncDefaultSlot(), {
      subtree: true,
      characterData: true,
    }),
  );

  // --- Props ---

  // --- Value and form ---

  /**
   * The accepted files. A user edit writes it, then fires `emptyTortillaFileUploadChange`;
   * setting it from script fires nothing.
   */
  @Prop({ mutable: true }) value?: File[];

  /** The start list when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: File[];

  /** The name the files are submitted under, one entry per file. Works as an attribute or a property. */
  @Prop() name?: string;

  /** A file must be chosen for the form to submit (`valueMissing`). */
  @Prop({ reflect: true }) required?: boolean;

  /** The validation message while `required` and no file is chosen. */
  @Prop() requiredMessage: string = 'Choose a file to continue';

  /** Said in the dropzone's description while `required` (the visible marker is hidden from screen readers). */
  @Prop() requiredLabel: string = 'Required';

  /**
   * Comma-separated MIME types or extensions, forwarded to the hidden file input; empty items
   * are ignored. A help for the user only: the server must check the files it receives.
   */
  @Prop() accept?: string;

  /** Allow selecting multiple files. */
  @Prop() multiple: boolean = false;

  /** Reject files larger than this size (bytes). Client-side only, like `accept`. */
  @Prop() maxSize?: number;

  /** Maximum number of accepted files (only meaningful with `multiple`). */
  @Prop() maxFiles?: number;

  /** Disables the dropzone and prevents file selection; nothing is submitted. */
  @Prop({ reflect: true }) disabled?: boolean;
  /**
   * Locks the value without switching the control off: it stays focusable, tabbable
   * and selectable, and is announced read-only rather than disabled. Inherited from
   * an ancestor `empty-tortilla-fieldset` with `readonly` set.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /** Visible label rendered above the dropzone, associated via a real `<label for>`. */
  @Prop() label?: string;

  /**
   * Accessible name of the dropzone button; overrides the label and the dropzone's content. A
   * host `aria-label` moves here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the dropzone button. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Accessible name of the dropzone when it has no label and no content of its own. */
  @Prop() dropzoneLabel: string = 'Upload files';

  /** Accessible name of each file's remove button; `{name}` is the file name. */
  @Prop() removeFileLabel: string = 'Remove {name}';

  /** BCP 47 locale for the file sizes; the page's own when unset. */
  @Prop() locale?: string;

  /**
   * `Intl.NumberFormat` options merged into the size formatting — `{ maximumFractionDigits: 0 }`,
   * … In HTML, a JSON attribute: `size-format='{"maximumFractionDigits":0}'`.
   */
  @Prop() sizeFormat?: Intl.NumberFormatOptions | string;

  /** Helper text shown below the dropzone. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is `true`. */
  @Prop() errorText?: string;

  /** Marks the component as invalid, showing `errorText`; the form does not submit. */
  @Prop({ reflect: true }) invalid?: boolean;

  // --- Announcements ---

  /** Announced when a drag enters the drop zone. */
  @Prop() dropZoneEnterText: string = 'Entered drop zone';

  /** Announced when a drag leaves the drop zone without dropping. */
  @Prop() dropZoneLeaveText: string = 'Left drop zone';

  /**
   * Announced when files are added; `{count}`, `{names}` (the names as a list in the locale's
   * words) and `{name}` (the first). A string, or one text per plural form — in HTML a JSON
   * attribute.
   */
  @Prop() filesAddedText: CountTemplate = {
    one: '{name} added',
    other: '{count} files added: {names}',
  };

  /** Announced per refused file; `{name}`, `{reason}` (one of the three reason props). */
  @Prop() fileRejectedText: string = '{name} not added: {reason}';

  /** Reason when a file's type is not in `accept`. */
  @Prop() rejectTypeText: string = 'file type not accepted';

  /** Reason when a file is larger than `maxSize`; `{max}` is the limit, formatted. */
  @Prop() rejectSizeText: string = 'larger than {max}';

  /**
   * Reason when `maxFiles` is reached; `{max}` and `{count}` are the limit. A string, or one
   * text per plural form of the limit — in HTML a JSON attribute.
   */
  @Prop() rejectCountText: CountTemplate = {
    one: 'no more than {max} file',
    other: 'no more than {max} files',
  };

  /** Announced when a file is removed; `{name}`. */
  @Prop() fileRemovedText: string = '{name} removed';

  /** Announced when a file's state becomes `done` or `error`; `{name}`, `{state}` (its label), `{message}`. */
  @Prop() fileStateText: string = '{name}: {state}';

  /**
   * Text for each upload state, shown on the row and announced. In HTML, a JSON attribute:
   * `file-state-labels='{"uploading":"Envoi","done":"Envoyé"}'`.
   */
  @Prop() fileStateLabels?: FileUploadStateLabels | string;

  // --- Visible status ---

  /** Render a visible status line under the dropzone, which also describes the dropzone button. */
  @Prop() showStatus: boolean = false;

  /** Status when no file is chosen. */
  @Prop() noFilesText: string = 'No file chosen';

  /**
   * Status with files chosen; `{count}`, `{name}` (the first file). A string, or one text per
   * plural form — in HTML a JSON attribute.
   */
  @Prop() filesChosenText: CountTemplate = { one: '{name}', other: '{count} files chosen' };

  /** CSS class(es) on `[data-part="status"]`. */
  @Prop() statusClass?: string;

  /** CSS class(es) on each `[data-part="file-status"]`. */
  @Prop() fileStatusClass?: string;

  /** CSS class(es) on `[data-empty-tortilla-component-name="file-upload"]`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the label's root (forwarded to `empty-tortilla-label`'s `outerClass`). */
  @Prop() labelClass?: string;

  /** CSS class(es) on the helper `<span>`. */
  @Prop() helperClass?: string;

  /** CSS class(es) on the error `<span>`. */
  @Prop() errorClass?: string;

  /**
   * Render the dropzone button (and its label, helper and error). Off: only the file list
   * renders — the host opens the picker with `openPicker()` and adds files with `addFiles()`.
   */
  @Prop() showDropzone: boolean = true;

  /** `show-dropzone="false"` turns it off, as on any other component (`booleanAttribute`). */
  @AttrDeserialize('showDropzone')
  readBooleanAttribute(value: string | null): boolean {
    return booleanAttribute(value);
  }

  /**
   * An element that takes dropped files as the dropzone does (the whole composer around a
   * component without its dropzone), or its id. It has `data-drag-over="true"` while files
   * are dragged over it.
   */
  @Prop() dropTarget?: string | HTMLElement;

  /** CSS class(es) on `[data-part="dropzone"]`. */
  @Prop() dropzoneClass?: string;

  /** CSS class(es) on `[data-part="file-list"]`. */
  @Prop() fileListClass?: string;

  /** CSS class(es) on each file's chip (the composed `empty-tortilla-chip`'s outer `<span>`). */
  @Prop() fileChipClass?: string;

  /** CSS class(es) on each file's remove `<button>` (the composed chip's `close-button`). */
  @Prop() fileRemoveClass?: string;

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

  // --- State ---

  /** A drag is over the dropzone. */
  @State() private isDragOver: boolean = false;
  /** Files are dragged over the `dropTarget` element. */
  @State() private targetDragOver: boolean = false;
  /** The default slot has content (at load, or filled in since): it names the dropzone. */
  @State() private hasSlottedContent = false;
  @State() private announcement = '';
  /** Upload state per file, as reported by `setFileState()`. Replaced, never mutated, so it re-renders. */
  @State() private fileStates = new Map<
    File,
    { state: FileUploadState; message?: string; progress?: number }
  >();

  // --- Events ---

  /**
   * Fires when the user changes the accepted file list (a pick, a drop, `addFiles()`, a
   * removal), with the new `File[]`. Cancelable: `preventDefault()` puts the previous list back.
   */
  @Event({ bubbles: true, composed: true, cancelable: true })
  emptyTortillaFileUploadChange!: EventEmitter<File[]>;

  /** Fires when files are rejected by `accept`, `maxSize`, or `maxFiles` constraints. */
  @Event({ bubbles: true, composed: true })
  emptyTortillaFileUploadReject!: EventEmitter<FileUploadRejection[]>;

  // --- Lifecycle ---

  componentWillLoad() {
    this.hasSlottedContent = hasDefaultSlotContent(this.host);
    if (this.loadedValue === undefined) {
      if (!Array.isArray(this.value)) this.value = [...(this.defaultValue ?? [])];
      this.loadedValue = [...this.value];
    }
    this.isDragOver = this.isDragOver || false;
    this.targetDragOver = this.targetDragOver || false;
    this.announcement = this.announcement || '';
    this.fileStates = this.fileStates || new Map();
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  componentDidLoad() {
    this.slotWiring.start();
    this.bindDropTarget();
  }

  connectedCallback() {
    this.fc.connect(this.host);
    if (this.slotWiring.resume()) this.syncDefaultSlot();
    this.bindDropTarget();
  }

  disconnectedCallback() {
    this.fc.disconnect();
    this.slotWiring.stop();
    this.bindDropTarget();
  }

  @Watch('dropTarget')
  onDropTargetChange() {
    this.bindDropTarget();
  }

  /** The form reads the new list at once, not after the next render. */
  @Watch('value')
  onValueChange() {
    this.fc.sync();
  }

  /**
   * Back to `defaultValue` (else the list the control loaded with). A reset is not an edit,
   * but a bound model must hear it: Change fires when the list changed, and cannot be
   * prevented.
   */
  formResetCallback() {
    const next = [...(this.defaultValue ?? this.loadedValue ?? [])];
    const current = this.files;
    this.fileStates = new Map();
    if (sameFiles(next, current)) return;
    this.value = next;
    this.emptyTortillaFileUploadChange.emit([...next]);
  }

  /** The accepted files: `value` as a list. */
  private get files(): File[] {
    return Array.isArray(this.value) ? this.value : [];
  }

  /** Writes a user edit and fires the cancelable Change; whether it stood. */
  private commit(next: File[]): boolean {
    const previous = [...this.files];
    return commitChange(
      this.emptyTortillaFileUploadChange,
      [...next],
      previous,
      (v) => {
        this.value = v;
      },
      () => this.fc.sync(),
    );
  }

  /**
   * Whether the default slot has content now: on the host (at load, or appended since) or
   * already relocated into the dropzone — an element without a `slot`, or non-blank text.
   */
  private syncDefaultSlot() {
    if (!this.rootEl) return;
    const has =
      hasDefaultSlotContent(this.host, this.rootEl) ||
      (!!this.dropzoneEl && hasDefaultSlotContent(this.dropzoneEl));
    if (has !== this.hasSlottedContent) this.hasSlottedContent = has;
  }

  componentDidRender() {
    this.fc.sync();
    // What was written is drawn: the next phrase starts a new announcement (`announce`).
    this.drawnAnnouncement = this.announcement;
    this.undrawnPhrases = [];
    // A target named by id may be rendered after this component loaded.
    this.bindDropTarget();
    const index = this.focusAfterRemove;
    if (index === undefined) return;
    this.focusAfterRemove = undefined;
    const buttons = this.host.querySelectorAll<HTMLElement>(
      '[data-part="file-item"] [data-part="close-button"]',
    );
    const next = buttons[Math.min(index, buttons.length - 1)];
    // The list is empty: back to the dropzone. Without one (`showDropzone={false}`) the host
    // that draws its own trigger owns focus: it hears the emptied list in `emptyTortillaFileUploadChange`
    // and puts focus where it belongs (chat-composer returns it to its text box).
    (next ?? this.dropzoneEl)?.focus();
  }

  // --- Private helpers ---

  /** Read-only or disabled: nothing the user does changes the files. */
  private get locked(): boolean {
    return this.isDisabled || !!this.readonly;
  }

  private keyOf(file: File): string {
    let key = this.fileKeys.get(file);
    if (!key) {
      key = uniqueId('file');
      this.fileKeys.set(file, key);
    }
    return key;
  }

  private openFilePicker = () => {
    if (this.locked) return;
    this.inputEl?.click();
  };

  /** The announcement the last render drew. */
  private drawnAnnouncement = '';
  /** Phrases written since that render: they are drawn together. */
  private undrawnPhrases: string[] = [];

  private announce(text: string) {
    // A live region says what a render changes in it. Two uploads that finish in the same
    // frame write twice before one render: the second phrase joins the first instead of
    // replacing it (only the last file was ever said).
    this.undrawnPhrases.push(text);
    // The same phrase twice in a row ("photo.jpg added" after removing and re-adding it) must
    // still be read.
    this.announcement = nextAnnouncement(this.drawnAnnouncement, this.undrawnPhrases.join('. '));
  }

  private stateLabel(state: FileUploadState): string {
    const defaults: Record<FileUploadState, string> = {
      idle: '',
      uploading: 'Uploading',
      processing: 'Processing',
      error: 'Failed',
      done: 'Uploaded',
    };
    return jsonProp<FileUploadStateLabels>(this.fileStateLabels)?.[state] ?? defaults[state];
  }

  /**
   * Sets where the drag is (`zone`: over the dropzone, `target`: over the drop target;
   * `undefined` leaves it), marks the target, and announces the drag as a whole coming in or
   * going out. A drop ends the drag without a "left" announcement.
   */
  private setDrag(zone: boolean | undefined, target: boolean | undefined, announce = true) {
    const before = this.isDragOver || this.targetDragOver;
    if (zone !== undefined) this.isDragOver = zone;
    if (target !== undefined && target !== this.targetDragOver) {
      this.targetDragOver = target;
      if (target) this.boundTarget?.setAttribute('data-drag-over', 'true');
      else this.boundTarget?.removeAttribute('data-drag-over');
    }
    const after = this.isDragOver || this.targetDragOver;
    if (announce && after !== before)
      this.announce(
        after
          ? (this.dropZoneEnterText ?? 'Entered drop zone')
          : (this.dropZoneLeaveText ?? 'Left drop zone'),
      );
  }

  private handleDragOver = (e: DragEvent) => {
    if (this.locked) {
      // Refused, visibly: no drop cursor, no drag-over state, nothing announced. Cancelled all
      // the same, so the drop that may follow reaches `handleDrop` (and is cancelled there).
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'none';
      return;
    }
    e.preventDefault();
    this.setDrag(true, undefined);
  };

  private handleDragLeave = (e: DragEvent) => {
    if (!this.host.contains(e.relatedTarget as Node)) this.setDrag(false, undefined);
  };

  private handleDrop = (e: DragEvent) => {
    // Always cancelled: an uncancelled drop is the browser's own, which opens the file.
    e.preventDefault();
    this.setDrag(false, undefined, false);
    if (this.locked) return;
    const transferred = e.dataTransfer?.files ? Array.from(e.dataTransfer.files) : [];
    this.processFiles(transferred);
  };

  // --- Drop target ---

  /** Moves the drag listener onto the current `dropTarget` (none while disconnected). */
  private bindDropTarget() {
    const ref = this.dropTarget;
    const next =
      !ref || !this.host.isConnected
        ? undefined
        : typeof ref === 'string'
          ? ((this.host.getRootNode() as Document | ShadowRoot).getElementById?.(ref) ?? undefined)
          : ref;
    const previous = this.boundTarget;
    if (next === previous) return;
    for (const type of DRAG_EVENTS) previous?.removeEventListener(type, this.handleTargetDrag);
    this.targetDepth = 0;
    this.setDrag(undefined, false, false);
    this.boundTarget = next;
    for (const type of DRAG_EVENTS) next?.addEventListener(type, this.handleTargetDrag);
  }

  /** The drop target's `dragenter`, `dragover`, `dragleave` and `drop`. */
  private handleTargetDrag = (e: DragEvent) => {
    const target = this.boundTarget;
    const types = e.dataTransfer?.types;
    // A drag that carries no files (selected text into a text box) is left to the browser.
    if (!target || !types || Array.prototype.indexOf.call(types, 'Files') < 0) return;
    const locked = this.locked;
    if (e.type === 'dragenter') {
      if (locked) return;
      this.targetDepth++;
      this.setDrag(undefined, true);
    } else if (e.type === 'dragover') {
      // Cancelled even when refused: the drop that may follow is ours to cancel.
      e.preventDefault();
      if (locked) {
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'none';
        return;
      }
      // A drag that began inside the target never entered it.
      this.targetDepth ||= 1;
      this.setDrag(undefined, true);
    } else if (e.type === 'dragleave') {
      this.targetDepth = Math.max(0, this.targetDepth - 1);
      // Where the engine says where the pointer went, that decides; elsewhere the count does.
      const to = e.relatedTarget as Node | null;
      if (to ? target.contains(to) : this.targetDepth > 0) return;
      this.targetDepth = 0;
      this.setDrag(undefined, false);
    } else if (e.type === 'drop') {
      this.targetDepth = 0;
      this.setDrag(false, false, false);
      // A dropzone inside the target has taken it already.
      if (e.defaultPrevented) return;
      // Cancelled, refused or not: an uncancelled drop opens the file in the browser.
      e.preventDefault();
      if (!locked) this.processFiles(Array.from(e.dataTransfer?.files ?? []));
    }
  };

  private handleInputChange = () => {
    if (this.isDisabled || this.readonly) return;
    const selected = this.inputEl?.files ? Array.from(this.inputEl.files) : [];
    this.processFiles(selected);
    if (this.inputEl) this.inputEl.value = '';
  };

  private processFiles(incoming: File[]) {
    const accepted: File[] = [];
    const rejected: FileUploadRejection[] = [];

    for (const file of incoming) {
      if (this.maxSize && file.size > this.maxSize) {
        rejected.push({ file, reason: 'size' });
        continue;
      }
      if (this.accept && !this.matchesAccept(file)) {
        rejected.push({ file, reason: 'type' });
        continue;
      }
      accepted.push(file);
    }

    let next: File[];
    if (this.multiple) {
      const combined = [...this.files, ...accepted];
      const limit = this.maxFiles;
      if (limit && combined.length > limit) {
        combined.slice(limit).forEach((f) => rejected.push({ file: f, reason: 'count' }));
        next = combined.slice(0, limit);
      } else {
        next = combined;
      }
    } else {
      // A refused file (or nothing at all) leaves the chosen one in place.
      next = accepted.length ? accepted.slice(0, 1) : this.files;
    }

    const current = this.files;
    const before = new Set(current);
    const changed = !sameFiles(next, current);
    const stood = changed ? this.commit(next) : true;
    if (rejected.length > 0) this.emptyTortillaFileUploadReject.emit(rejected);
    this.announceResult(stood ? next.filter((f) => !before.has(f)) : [], rejected);
  }

  /** The locale the counts, sizes and lists are written in. */
  private get lang(): string {
    return resolveLocale(this.host, this.locale);
  }

  private announceResult(added: File[], rejected: FileUploadRejection[]) {
    const phrases: string[] = [];
    const lang = this.lang;
    if (added.length > 0) {
      phrases.push(
        formatCount(this.filesAddedText ?? FILES_ADDED, added.length, lang, {
          name: added[0].name,
          names: listOf(
            added.map((f) => f.name),
            lang,
          ),
        }),
      );
    }
    for (const { file, reason } of rejected) {
      const why =
        reason === 'type'
          ? (this.rejectTypeText ?? 'file type not accepted')
          : reason === 'size'
            ? fillTemplate(this.rejectSizeText ?? 'larger than {max}', {
                max: this.maxSize ? this.formatSize(this.maxSize) : '',
              })
            : formatCount(this.rejectCountText ?? REJECT_COUNT, this.maxFiles ?? 0, lang, {
                max: formatNumber(this.maxFiles ?? 0, lang),
              });
      phrases.push(
        fillTemplate(this.fileRejectedText ?? '{name} not added: {reason}', {
          name: file.name,
          reason: why,
        }),
      );
    }
    if (phrases.length) this.announce(phrases.join('. '));
  }

  private matchesAccept(file: File): boolean {
    // An empty item (`"image/*,"`) is no type at all — not "any file without a MIME type".
    const types = (this.accept || '')
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);
    if (types.length === 0) return true;
    return types.some((t) => {
      if (t.startsWith('.')) return file.name.toLowerCase().endsWith(t);
      if (t.endsWith('/*')) return file.type.toLowerCase().startsWith(t.slice(0, -1));
      return file.type.toLowerCase() === t;
    });
  }

  /** Whether the removal stood (a prevented Change keeps the file). */
  private removeFile(index: number): boolean {
    if (this.locked) return false;
    const removed = this.files[index];
    const next = this.files.filter((_, i) => i !== index);
    if (!this.commit(next)) return false;
    if (removed && this.fileStates.has(removed)) {
      const states = new Map(this.fileStates);
      states.delete(removed);
      this.fileStates = states;
    }
    if (removed)
      this.announce(fillTemplate(this.fileRemovedText ?? '{name} removed', { name: removed.name }));
    return true;
  }

  /** A file's size in the locale's digits and unit (`Intl` `style: 'unit'`): `1.5 MB`, `840 kB`. */
  private formatSize(bytes: number): string {
    return formatBytes(bytes, this.lang, jsonProp<Intl.NumberFormatOptions>(this.sizeFormat));
  }

  // --- Public API ---

  /** Clear all accepted files. A programmatic write: fires no event. */
  @Method()
  async clearFiles(): Promise<void> {
    this.value = [];
    this.fileStates = new Map();
  }

  /**
   * Opens the native file picker, as a click on the dropzone does. Call it from a user
   * gesture (a click or a key press) — browsers only open a picker for one.
   */
  @Method()
  async openPicker(): Promise<void> {
    this.openFilePicker();
  }

  /**
   * Adds files as a drop would: checked against `accept`, `maxSize` and `maxFiles`, then
   * `emptyTortillaFileUploadChange` (and `emptyTortillaFileUploadReject` for the refused ones).
   */
  @Method()
  async addFiles(files: File[]): Promise<void> {
    if (this.isDisabled || this.readonly) return;
    this.processFiles(Array.from(files ?? []));
  }

  /**
   * Reports where a file stands in your upload: `uploading`, `processing`, `error`, `done` (or
   * `idle` to clear it). `file` is the `File` or its index in the list. The row gets
   * `data-state` and the state as text; `message` (an error's reason) and `progress` (0–1, shown
   * as a percentage) render beside it. `done` and `error` are announced.
   */
  @Method()
  async setFileState(
    file: File | number,
    state: FileUploadState,
    detail?: { message?: string; progress?: number },
  ): Promise<void> {
    const files = this.files;
    const target = typeof file === 'number' ? files[file] : file;
    if (!target || !files.includes(target)) return;
    const states = new Map(this.fileStates);
    if (state === 'idle') states.delete(target);
    else states.set(target, { state, message: detail?.message, progress: detail?.progress });
    this.fileStates = states;
    if (state === 'done' || state === 'error') {
      const label = this.stateLabel(state);
      const text = fillTemplate(this.fileStateText ?? '{name}: {state}', {
        name: target.name,
        state: label,
        message: detail?.message ?? '',
      });
      this.announce(
        detail?.message && !/\{message\}/.test(this.fileStateText ?? '')
          ? `${text}. ${detail.message}`
          : text,
      );
    }
  }

  /** Returns a copy of the current accepted file list. */
  @Method()
  async getFiles(): Promise<File[]> {
    return [...this.files];
  }

  // --- Render ---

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
    const dropzoneId = `${this.uid}-dropzone`;
    const hasLabel = !!this.label || hasSlotContent(this.host, 'label');
    const files = this.files;
    const lang = this.lang;
    const requiredId = `${this.uid}-required`;
    // No name of its own (label, content, `ariaLabel`): an external `<label for="host-id">` names it.
    const external =
      !hasLabel && !this.hasSlottedContent && !this.ariaLabel ? this.fc.labelIds() : undefined;
    const labelledBy = this.ariaLabelledby ?? external;

    const state = controlState(
      { disabled: this.isDisabled, readonly: this.readonly, invalid: this.invalid },
      this.isDragOver || this.targetDragOver ? 'drag-over' : 'default',
    );

    const statusId = `${this.uid}-status`;
    const showStatus = this.showStatus ?? false;
    const describedBy = joinIds(
      describedByIds(dropzoneId, {
        helper: hasHelper(this.host, this.helperText),
        error: !!this.invalid,
      }),
      showStatus ? statusId : undefined,
      // `aria-required` is not allowed on a button: the requirement is said in the description.
      this.required ? requiredId : undefined,
    );
    const statusText =
      files.length === 0
        ? (this.noFilesText ?? 'No file chosen')
        : formatCount(this.filesChosenText ?? FILES_CHOSEN, files.length, lang, {
            name: files[0].name,
          });

    return (
      <div
        ref={(el) => (this.rootEl = el)}
        data-empty-tortilla-component-name="file-upload"
        data-state={state}
        class={this.outerClass}
      >
        {/* Hidden file input — aria-hidden, triggered programmatically */}
        <input
          ref={(el) => (this.inputEl = el)}
          type="file"
          // No form owner: the host submits the files.
          form={NO_FORM}
          accept={this.accept}
          multiple={this.multiple || undefined}
          disabled={this.isDisabled}
          tabIndex={-1}
          aria-hidden="true"
          style={{ display: 'none' }}
          onChange={this.handleInputChange}
        />

        {(this.showDropzone ?? true) && (
          <empty-tortilla-field
            errorLive={this.errorLive}
            for={dropzoneId}
            // No label at all: no empty <label for> either — it would name the dropzone "" and
            // supersede the dropzone's own text (Chrome takes an associated label first).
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

            {/* Dropzone — a real <button> (labelable, natively focusable, gets Enter/Space
            activation for free) rather than a role="button" div. */}
            <button
              data-part="dropzone"
              class={this.dropzoneClass}
              type="button"
              id={dropzoneId}
              ref={(el) => (this.dropzoneEl = el as HTMLButtonElement)}
              disabled={this.isDisabled}
              // Read-only stays focusable, but says it cannot be used.
              aria-disabled={!this.isDisabled && this.readonly ? 'true' : undefined}
              aria-label={
                this.ariaLabel ??
                (!hasLabel && !this.hasSlottedContent && !labelledBy
                  ? (this.dropzoneLabel ?? 'Upload files')
                  : undefined)
              }
              aria-labelledby={labelledBy}
              aria-describedby={describedBy}
              data-state={state}
              onClick={this.openFilePicker}
              onDragOver={this.handleDragOver}
              onDragLeave={this.handleDragLeave}
              onDrop={this.handleDrop}
            >
              <slot />
            </button>
            {this.required && (
              // By an inline style, not `hidden`: it may join after the field's first render.
              <span key="required" id={requiredId} style={NOT_DRAWN_STYLE}>
                {this.requiredLabel ?? 'Required'}
              </span>
            )}
            <slot name="helper" slot="helper" />
            <slot name="error" slot="error" />
          </empty-tortilla-field>
        )}

        {(this.showDropzone ?? true) && showStatus && (
          <span data-part="status" id={statusId} class={this.statusClass}>
            {statusText}
          </span>
        )}

        <SrStatus live={this.live} part="announcer" text={this.announcement} />

        {/* File list */}
        {files.length > 0 && (
          <ul data-part="file-list" class={this.fileListClass}>
            {files.map((file, i) => {
              const upload = this.fileStates.get(file);
              return (
                <li key={this.keyOf(file)} data-part="file-item" data-state={upload?.state}>
                  {/* Each row is a removable chip — the same unit tag-input renders per value. */}
                  <empty-tortilla-chip
                    removable={!this.readonly}
                    disabled={this.isDisabled}
                    removeAriaLabel={fillTemplate(this.removeFileLabel ?? 'Remove {name}', {
                      name: file.name,
                    })}
                    outerClass={this.fileChipClass}
                    closeButtonClass={this.fileRemoveClass}
                    onEmptyTortillaChipRemove={(e: CustomEvent<void>) => {
                      e.stopPropagation();
                      if (this.locked) return;
                      this.focusAfterRemove = i;
                      this.removeFile(i);
                    }}
                  >
                    {/* The title keeps the whole name in reach when a stylesheet truncates it. */}
                    <span data-part="file-name" title={file.name}>
                      {file.name}
                    </span>
                    {/* A space between the parts: with none, an unstyled row and a screen
                        reader run them into one word ("report.txt1.2 kBFailed"). */}{' '}
                    <span data-part="file-size">{this.formatSize(file.size)}</span>
                    {upload && [
                      ' ',
                      <span data-part="file-status" class={this.fileStatusClass}>
                        {this.stateLabel(upload.state)}
                      </span>,
                    ]}
                    {upload?.progress !== undefined &&
                      upload.state === 'uploading' && [
                        ' ',
                        <span data-part="file-progress">
                          {formatNumber(upload.progress, lang, { style: 'percent' })}
                        </span>,
                      ]}
                    {upload?.message && [
                      ' ',
                      <span data-part="file-message">{upload.message}</span>,
                    ]}
                  </empty-tortilla-chip>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  }
}

/** The same files in the same order. */
function sameFiles(a: readonly File[], b: readonly File[]): boolean {
  return a.length === b.length && a.every((f, i) => f === b[i]);
}
