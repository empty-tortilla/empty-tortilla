import {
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
import { fillTemplate, formatCount, type CountTemplate } from '../../../utils/format';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { ChevronDownIcon, CloseIcon } from '../../../utils/icons';
import { Announcer, COMMIT_SETTLE_MS } from '../../../utils/announcer';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import { resolveLocale } from '../../../utils/locale';
import { hasModifier, isComposing, type Modifier } from '../../../utils/keys';
import { logicalArrowKey } from '../../../utils/direction';
import { getActiveElement } from '../../../utils/focusable';
import type { Placement, Strategy } from '../../../utils/floating';
import {
  matchRanges,
  rankByQuery,
  type RankEntry,
  type SearchFilterMode,
} from '../../../utils/search-match';
import type { ListboxHeading, ListboxOptionData } from '../listbox/listbox';
import {
  NO_FORM,
  adoptHostAria,
  commitChange,
  controlState,
  describedBy,
  formControl,
  hasHelper,
  joinIds,
  watchHostWrites,
} from '../../../utils/form-control';
import { toList } from '../../../utils/prop-value';
import { isOwnEvent } from '../../../utils/shield-events';
import { hasSlotContent } from '../../../utils/slots';
import { uniqueId } from '../../../utils/id';
import {
  createOptionFocusHandOver,
  createRepresenter,
  isHandOverEvent,
} from '../../../utils/option-focus';
import { type LiveMode } from '../../../utils/live';

export interface OptionData {
  value: string;
  label: string;
  disabled: boolean;
  /** Options sharing a `group` are listed together under a heading with that text. */
  group?: string;
}

interface ComboboxOptionElement extends HTMLElement {
  value?: string;
  label?: string;
  disabled?: boolean;
  group?: string;
}

/**
 * One entry in a combobox `filterMode` array: either the name of a built-in matching mode,
 * or a custom predicate `(option, query) => boolean` a consumer supplies to match its own way.
 * Custom predicates always receive the raw, un-normalized text/query — `diacriticInsensitive`
 * and `caseSensitive` only affect built-in modes.
 */
export type ComboboxFilterEntry = RankEntry<OptionData>;

/** A value of `empty-tortilla-combobox`: one value, an array with `multiple`, or none. */
export type ComboboxValue = string | string[] | null;

/** How long typing must pause before the number of results is announced. */
const RESULTS_DELAY = 500;

const RESULTS: CountTemplate = { one: '{count} result', other: '{count} results' };
const CHIPS_LABEL = '{label} selected values';
const CHIP_HINT = 'Delete or Backspace removes the value';
const SELECTION_HINT = 'Arrow back from the start of the field to reach the selected values';

/** The rows a closed combobox gives its listbox: one array, so a re-render is no new list. */
const NO_ROWS: Array<ListboxOptionData | ListboxHeading> = [];

/** Every create row made, so a row the list hands back is told from an option. */
const CREATE_ROWS = new WeakSet<object>();

/**
 * The plus before the create row's text: a character, as the library's close glyph is, so bare
 * markup keeps it on the text's line. Decoration (`aria-hidden`): the text names the row.
 */
const PlusIcon = () => (
  <span data-part="create-icon" aria-hidden="true">
    +
  </span>
);

/**
 * `empty-tortilla-combobox` — combobox / autocomplete with keyboard navigation and
 * built-in filtering.
 *
 * ## Composition
 * The popup list is `empty-tortilla-listbox` in its data-driven, externally-focused mode:
 * this component keeps DOM focus in the input, ranks the options and moves the cursor; the
 * listbox renders the `<li role="option">`s, their ids, `aria-selected` and `data-state`,
 * and reports clicks and pointer hover back. As in the APG combobox examples, `aria-selected`
 * marks the active option (the one `aria-activedescendant` names; listbox `activeIsSelected`),
 * while `data-state` still tells `active` from `selected` apart for styling; with `multiple`
 * it marks the selection. The list floats inside `empty-tortilla-popover`
 * (manual mode, anchored to the input wrapper), which positions it with flip and shift,
 * repositions it on scroll, on resize and when its size changes, and dismisses it on an
 * outside click; `strategy`,
 * `zIndex` and `offset` pass through. Escape stays here, because closed-plus-Escape clears the selection.
 * The options are rendered only while the list is open; `virtualize` renders only the ones in
 * view of a long list (give the panel's list a height through `panelClass`).
 * The `listbox` part is the popover host; its `panel` (the positioned box, which takes
 * `panelClass`) and the `<ul role="listbox">` sit inside it.
 *
 * Place `<empty-tortilla-combobox-option>` elements in the default slot, or pass `options`
 * (strings, or `{ value, label, disabled }` objects) — or both.
 *
 * ## Strict or free text
 * By default the value must be one of the options: text that matches nothing is reverted to
 * the selected option's label when the list closes. With `allowCustomValue`, whatever text is
 * in the input is committed as the value on blur or Enter, whether or not it matches — the
 * suggestions become an assist, not a constraint. `empty-tortilla-autocomplete` is exactly
 * that mode, as its own tag.
 *
 * ## Reopening over a selection
 * Once an option is selected the input holds its label, and that text is a value, not a query:
 * a list opened over it (a click, the trigger, ArrowDown, `openOnFocus`, `show()`) shows every
 * option, with nothing marked by `highlightMatches`, as a select would. ArrowDown or ArrowUp
 * then starts from the selected option. The first character typed or deleted makes the text a
 * query again and the list is filtered by it until it closes. Free text (`allowCustomValue`)
 * is always a query: its list is the suggestions for the text in the input.
 *
 * ## Multiple
 * With `multiple` the combobox is a filterable multi-select (`aria-multiselectable` on the
 * list): choosing an option toggles it in `value` (an array) and clears the query, the list
 * stays open, and each selected value shows as a removable `empty-tortilla-chip` before the
 * input (`chip` part). Backspace in an empty input removes the last one. With a `name`, every
 * value is submitted as its own entry.
 *
 * The input is the field's one Tab stop: the chips' remove buttons are out of the Tab order,
 * as the clear and trigger buttons are, so Tab reaches the input at once however many values
 * there are. By keyboard a value is removed by Backspace in the empty input (the last one), by
 * picking its option again in the list (a created value has a row there too, see
 * "Creatable"), or from its chip (see "Keyboard between the values"); the remove buttons stay
 * buttons to a pointer, to a touch screen reader's swipe and to a desktop reader's browse
 * mode.
 *
 * ## Keyboard between the values
 * The chips are a grid, as `empty-tortilla-tag-input`'s tags are (`role="grid"` on the `chips`
 * part while there is a value, named by `chipsLabel`: "Skills selected values"): each chip is
 * a row holding two cells, its text (`chip-text`, the cell focus goes to) and its remove
 * button. With the caret at the start of the input, ArrowLeft closes the list and moves focus
 * onto the last chip; on a chip, ArrowLeft/ArrowRight (and ArrowUp/ArrowDown, a reader's row
 * keys) move between chips, ArrowRight past the last returns to the input, Home and End jump
 * to the first and the last chip, Escape goes back to the input, Backspace removes the value
 * and focuses the chip before it (else the one after), Delete removes it and focuses the one
 * after (else the one before), and focus goes back to the input once no value is left. The
 * arrows follow the reading direction (swapped under RTL). Focus moves to the neighbour before
 * the chip is taken away, so it is never dropped on the page.
 *
 * While there are values the input is described by how to reach them (`selectionHint`), and
 * each chip by the keys that remove it (`chipHint`). A read-only field's chips are reached and
 * read the same way and have no remove key (the grid is `aria-readonly`); a disabled one's
 * are not focusable (`aria-disabled`).
 *
 * A move between the input and a chip is not the field being left: no Blur and no Focus is
 * emitted, the native `focusout`/`focusin` stop at the host, and coming back does not reopen
 * the list (`openOnFocus`). Why a grid: see tag-input's "Keyboard between tags". A reader with
 * a browse mode keeps its keys in focus mode on a grid's cells, so the arrows and Delete reach
 * the field; the remove buttons stay in the tree for a touch reader's swipe and double-tap.
 *
 * While there are chips the `input-wrapper` takes focus too (`tabindex="-1"`, so never by
 * Tab) and hands it to the input at once. It is there for a reader that moves focus itself to
 * whatever takes it after its reading cursor (NVDA's Tab in browse mode): the first such thing
 * in the field is then the box, and so the input, not a chip, and not the grid, which Firefox
 * reports as focusable and which has no box to focus. A press on the box moves focus as it
 * does without chips.
 *
 * The chips sit in an element of their own (`chips`, `display: contents`, so each chip is
 * still laid out by the input wrapper), and the input comes right after it. That keeps the
 * input the same element, with its focus, caret and text, whatever comes and goes around it:
 * with the chips as its direct siblings, the render that removed the last chip and the clear
 * button together made a new input, and focus fell to the page under a keyboard user's hands
 * (Backspace on the last value, Escape, the clear button, the only selected option taken off).
 *
 * ## Creatable
 * `multiple` with `allowCustomValue` also takes new values. While the typed text is none of the
 * options and none of the values, the list ends with a create row (`createLabel`, "Create
 * “Stencil”"): a plus (`create-icon` part) and the text, in a `create-label` span inside the
 * row's `<li>`. Picking it, or Enter with nothing highlighted, adds the text as a value and
 * announces it (`createdAnnouncement`); text that names an option (in the case `caseSensitive`
 * asks for) adds that option instead. A chip whose value is none of the options carries
 * `data-custom="true"`, so a created value can look different from a suggested one.
 *
 * A created value has no option to pick again, so while it is selected it has a row of its
 * own in the list: after the options and before the create row, selected, and filtered by the
 * query as they are (by `contains` under `filterMode="none"`, whose options are the server's).
 * Picking that row removes the value, as picking a selected option does, and the row goes with
 * it. That is how the keyboard removes a created value that is not the last one.
 *
 * ## Value and form
 * `value` is the selected option's value (with `allowCustomValue`, the committed text), an
 * array with `multiple` (in HTML a comma list), and `null` when nothing is selected. A pick,
 * a removal or a clear writes it and fires `emptyTortillaComboboxChange` with the new value; it
 * is cancelable, and `preventDefault()` puts the old value back. Setting `value` (or
 * `inputValue`) from script fires nothing and always updates the input, even to the value it
 * holds. `defaultValue` is the start value when `value` is unset.
 *
 * The host submits: one entry per selected value under `name` (the text itself with
 * `allowCustomValue`), nothing when nothing is selected. It follows `form="id"`, returns to
 * `defaultValue` (else the value it loaded with) on a form reset, is restored by the browser
 * and is disabled by a `<fieldset disabled>`. `required` makes an empty combobox invalid
 * (`valueMissing`, with `requiredMessage`), reported against the input; the host has
 * `checkValidity()`, `reportValidity()`, `setCustomValidity()`, `validity` and
 * `validationMessage`. With `allowCustomValue`, Enter with nothing highlighted submits the form.
 *
 * ## Names
 * `label` (or the `label` slot) names the input and its list. Without one, `ariaLabel` (a host
 * `aria-label` moves to it) or `ariaLabelledby` does, then a `<label for>` pointing at the host.
 *
 * ## Groups
 * Options with a `group` (the attribute on `combobox-option`, the field in `options`) are listed
 * together under a heading, each group a `role="group"` labelled by it; ungrouped options come
 * first. Filtering keeps the ranking inside each group.
 *
 * ## Async
 * `loading` marks the list busy (`aria-busy`), shows `loadingText` in place of the empty state
 * and announces it politely; `promptText` replaces the empty state while nothing has been typed
 * yet ("Type to search"). Pair them with `filterMode="none"` and `emptyTortillaComboboxInputChange`.
 *
 * ## Keyboard
 * ArrowDown/ArrowUp move through the options, PageUp/PageDown jump to the first/last; Enter
 * picks (toggles, in `multiple`); Tab picks the highlighted option and moves on (single-select);
 * Escape closes, and on a closed list clears the selection when there is one (never while
 * read-only or disabled); with nothing to clear it is left alone, so an enclosing dialog or
 * popover still closes on it. Alt+ArrowDown opens too; other Ctrl,
 * Alt or Meta combinations are left to the text field, and every key is left to an IME while it
 * composes (Enter then accepts a candidate, not an option). `openOnFocus` opens the list when the
 * input gains focus; `highlightMatches` wraps the matched text of each option in a `<mark>`
 * (`match` part), following the same matching modes as the ranking.
 *
 * ## Announcements
 * Everything the combobox says goes through a visually hidden announcer
 * (`[data-part="announcer"]`, `utils/announcer.ts`): one entry, holding the whole message,
 * added to a live region that has been in the page since the first render, at `live`. That is
 * the one form NVDA, JAWS, VoiceOver (macOS and iOS), TalkBack and Orca all read the same way;
 * a region whose text is swapped as the list filters is read in pieces, late, or not at all.
 *
 * - **While typing**, once typing pauses for half a second, the number of results
 *   (`resultsLabel`, through `Intl` for `locale`: "3 results"), or what an open list with
 *   nothing in it shows: the prompt (`promptText`) or the empty state (`emptyText`, or the
 *   `empty` slot's text). With `loading` set, the count waits for the results to arrive, and
 *   the start of `loading` says `loadingText`. Set `loading` while an async list is fetched.
 *   Each is said once: results that arrive empty say the empty state as their count, and the
 *   empty state appearing in the list then is not said again.
 * - **A pick** (`selectedAnnouncement`) and **a clear** (`clearedAnnouncement`) are written a
 *   moment after the list closes: closing makes every reader present the input again, and a
 *   message written at that instant is dropped; written after, it is read once that
 *   presentation is done. The input already holds the new text when that happens.
 * - In `multiple`, an option added (`selectedAnnouncement`) and a value created by Enter with
 *   nothing highlighted (`createdAnnouncement`) keep the list open and the cursor where it is:
 *   said at once. A removal (`deselectedAnnouncement`) and a pick whose row is gone from under
 *   the cursor (the create row; a created value's own row) wait that same moment: a reader
 *   answers the first by moving to a value still selected, the second by presenting the input
 *   again, and a message written at that instant is dropped (Orca, 2026-12-12). A chip's
 *   remove button waits it too: focus comes back to the input from the button, and the reader
 *   presents the input. So does Backspace or Delete on a chip: focus moves to a neighbour,
 *   which the reader presents. Backspace is pressed in the input, which keeps focus: said at
 *   once.
 * - An open list's prompt or empty state, when it appears without typing (opening the list),
 *   is said a moment after the list opens, for the same reason.
 *
 * Typing again drops a confirmation still waiting to be written: it is stale by then.
 *
 * ## A pick made through a screen reader
 * The options are focusable so that a touch screen reader reaches them, and its activation of
 * one (TalkBack's double-tap) focuses the option, then clicks it; the list hands that focus
 * back to the input at once (see `empty-tortilla-listbox`, "Options are focusable, never Tab
 * stops"). The pick then closes the list, and the reader's own cursor, which was on the
 * option, has nothing under it: TalkBack drops it to the top of the page, though focus never
 * left the input. So after such a pick the input is presented again by a focus change: focus
 * leaves it and comes back 150 ms later (`utils/option-focus.ts`), and the reader lands on the
 * field and reads it with its new value, then the confirmation (which waits for that return
 * as it waits for the list to close). Nothing is emitted for that
 * leave and return (no Blur, no Focus; the native `focusout` and `focusin` stop at the host,
 * as do those of the option's own moment of focus, so a form that checks on blur does not take
 * them for a leave), the list does not reopen (`openOnFocus`), and no text is committed
 * (`allowCustomValue`). If focus goes somewhere else in that moment, it stays
 * there and the Blur is reported. A pick by key, by mouse or by a plain tap does none of this,
 * and neither does a toggle in `multiple`, where the list stays open.
 *
 * ## Slots
 * - (default) — `<empty-tortilla-combobox-option>` elements
 * - `label` — label text; falls back to the `label` prop
 * - `helper` — helper text; falls back to the `helperText` prop
 * - `error` — error message; falls back to the `errorText` prop; only rendered when `invalid`
 * - `empty` — empty-state content; falls back to the `emptyText` prop
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `labelClass`, `inputClass`, `clearButtonClass`,
 *   `triggerButtonClass`, `panelClass`, `optionClass`, `emptyClass`, `promptClass`,
 *   `chipClass`, `chipRemoveClass`, `createLabelClass`, `helperClass`, `errorClass`
 * - **CSS**: target `[data-part="..."]` selectors
 * - **State CSS**: `[data-empty-tortilla-component-name="combobox"][data-state="open"]`, `[data-state="disabled"]`, `[data-state="invalid"]`
 * - **Note**: each hidden `empty-tortilla-combobox-option` data-carrier also has its own
 *   `[data-empty-tortilla-component-name="combobox"]` (harmless in practice — it's always inline `display:none`), but
 *   prefer `[data-empty-tortilla-component-name="combobox"]` for this component's own root
 *   to stay unambiguous.
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="combobox"]` or the `empty-tortilla-combobox` tag.
 * @part input - `<input>` element
 * @part clear-button - Clear `<button>`
 * @part trigger-button - Open/close toggle `<button>`
 * @part chevron - Chevron `<svg>` inside the trigger button; `data-open="true"` while the list is open
 * @part listbox - The composed popover around the `<ul role="listbox">`; the positioned panel is its `panel` part
 * @part option - `<li role="option">` (rendered by the composed listbox)
 * @part match - `<mark>` around the matched text of an option (`highlightMatches`)
 * @part chips - The `<div>` around the chips in `multiple` mode (`display: contents`, so each chip is laid out by the input wrapper; there with no chips too); a `role="grid"` while there are chips
 * @part chip - Each selected value in `multiple` mode — an `empty-tortilla-chip` host, a `role="row"` of the grid; `data-custom="true"` when the value is none of the options
 * @part chip-text - Text `<span>` slotted into the chip: the value's `role="gridcell"`, the one the arrow keys focus
 * @part chip-remove-cell - The `role="gridcell"` `<span>` around a chip's remove button (`display: contents`)
 * @part close-button - A chip's remove `<button>` (`chipRemoveClass`)
 * @part chip-hint - Hidden text that describes every chip: the keys that remove it (`chipHint`)
 * @part selection-hint - Hidden text that describes the input while there are values: how to reach them (`selectionHint`)
 * @part create-label - The create row's content `<span>`: the plus and the text (`multiple` with `allowCustomValue`)
 * @part create-icon - The plus `<span>` inside `create-label`
 * @part loading - Loading `<div>` (`loading`)
 * @part prompt - Prompt `<div>` shown before anything is typed (`promptText`)
 * @part empty - Empty-state `<div>`
 * @part helper - Helper text `<span>` (rendered by the composed field)
 * @part error - Error text `<span>` (rendered by the composed field)
 * @part announcer - Visually hidden announcer: the result count, a pick, a clear (see "Announcements")
 *
 * The label, helper and error chrome is `empty-tortilla-field`, one level deeper — its `control`
 * part wraps the control markup, and the label's own parts (`start`/`end`/`required-indicator`)
 * sit inside `empty-tortilla-combobox empty-tortilla-field empty-tortilla-label`.
 */
@Component({
  tag: 'empty-tortilla-combobox',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaCombobox {
  @Element() host!: HTMLElement;

  private fc = formControl({
    name: () => this.name,
    value: () => {
      if (this.multiple) return this._selectedValues ?? [];
      // Free text is a text field: it sends what it holds, `""` included.
      if (this.allowCustomValue) return this._selectedValue ?? '';
      return this._selectedValue ? this._selectedValue : null;
    },
    anchor: () => this._inputEl,
    validity: () => {
      if (this.invalid) return { flags: { customError: true }, message: this.errorText };
      if (this.required && !this.hasSelection) {
        return {
          flags: { valueMissing: true },
          message: this.requiredMessage ?? 'Select an option',
        };
      }
      return undefined;
    },
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: (entries) => {
      this.value = this.multiple ? entries : (entries[0] ?? null);
    },
  });

  private _id!: string;
  private _inputEl: HTMLInputElement | null = null;
  private _inputWrapperEl: HTMLElement | null = null;
  private _popoverEl: (HTMLElement & { reposition?: () => Promise<void> }) | null = null;
  private _repositionNext = false;
  /** The rendered root, whose leading children are the slotted option data-carriers. */
  private _rootEl?: HTMLElement;

  /**
   * The option observer; re-attached after a DOM move. An option appended to the host after
   * load is adopted next to the others first, so the list shows it in the order it was added
   * rather than wherever a later render relocates it.
   */
  private _wiring = whileConnected(() =>
    observeChildren(
      this.host,
      (records) => {
        // The list's own rows render inside the popover: those are this component's output,
        // not a change of its options (re-reading them would render again).
        // The announcer's entries are its own too.
        const popover = this._popoverEl;
        const announcer = this._announcerEl;
        if (
          records.every(
            (r) =>
              (popover && popover.contains(r.target)) ||
              (announcer && announcer.contains(r.target)),
          )
        )
          return;
        const root = this._rootEl;
        if (root) {
          const opts = Array.from(root.children).filter(
            (c) => c.tagName === 'EMPTY-TORTILLA-COMBOBOX-OPTION',
          );
          adoptStrays(this.host, root, {
            accept: (c) => !c.hasAttribute('slot'),
            before: opts.length ? opts[opts.length - 1].nextSibling : root.firstChild,
          });
        }
        this._rebuildOptions();
      },
      { subtree: true, attributeFilter: ['value', 'label', 'disabled', 'group'] },
    ),
  );

  // --- Props ---

  /**
   * The selected value (the committed text with `allowCustomValue`), an array with
   * `multiple` (in HTML a comma list), `null` for none. A pick writes it; setting it fires no
   * event.
   */
  @Prop({ mutable: true }) value?: ComboboxValue;

  /** The start value when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string | string[];

  /** Multi-select: options toggle in `value`, shown as removable chips. See the class doc. */
  @Prop() multiple?: boolean;

  /**
   * Whether the list is open. Setting it opens or closes the list (a read-only or disabled
   * combobox stays closed).
   */
  @Prop({ mutable: true }) open: boolean = false;

  /** The list's open state at load, when `open` is not set. */
  @Prop() defaultOpen?: boolean;

  /** Open the list as soon as the input gains focus, not only on typing or ArrowDown. */
  @Prop() openOnFocus?: boolean;

  /** Options are being fetched: the list is `aria-busy` and shows `loadingText`. */
  @Prop() loading?: boolean;

  /** Shown in the open list while `loading`, and announced to assistive tech. */
  @Prop() loadingText: string = 'Loading…';

  /**
   * Shown in the open list in place of `emptyText` while there are no options and nothing (or
   * less than `minQueryLength`) has been typed — "Type to search" for an async list.
   */
  @Prop() promptText?: string;

  /** Wrap the part of each option's label the query matched in a `<mark>` (`match` part). */
  @Prop() highlightMatches?: boolean;

  /**
   * The input's text (the query). Setting it fires nothing and always updates the input.
   * Set `filterMode="none"` for async filtering.
   */
  @Prop({ mutable: true }) inputValue?: string;

  /** Placeholder text for the input. */
  @Prop() placeholder?: string;

  /**
   * Options given as data rather than children — plain strings (value and label alike) or
   * `{ value, label, disabled }` objects. Merged after any slotted `combobox-option`s.
   */
  @Prop() options?:
    | string[]
    | Array<{ value: string; label?: string; disabled?: boolean; group?: string }>;

  /**
   * Commit the typed text itself as the value on blur or Enter when no option is chosen,
   * instead of reverting to the last selected option. See the class doc.
   */
  @Prop() allowCustomValue?: boolean;

  /** Hides the open/close toggle button after the input. */
  @Prop() hideTriggerButton?: boolean;

  /** The name the value submits under. Works as an attribute or a property. */
  @Prop() name?: string;

  /** An empty combobox is invalid (`valueMissing`), and blocks its form's submit. */
  @Prop() required?: boolean;

  /** The validation message while `required` and nothing is selected. */
  @Prop() requiredMessage: string = 'Select an option';

  /**
   * `autocomplete` attribute forwarded to the native input. Defaults to `"off"` — this
   * component provides its own suggestion UI, so the browser's autofill would compete with it.
   */
  @Prop() autocomplete: string = 'off';

  /** Additional description element IDs (space-separated). */
  @Prop() ariaDescribedby?: string;

  /**
   * Accessible name when there is no visible label; it names the list too. A host
   * `aria-label` moves here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the input. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** Disables the combobox. */
  @Prop({ reflect: true }) disabled?: boolean;
  /**
   * Locks the value without switching the control off: it stays focusable, tabbable
   * and selectable, and is announced read-only rather than disabled. Inherited from
   * an ancestor `empty-tortilla-fieldset` with `readonly` set.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /** Marks the combobox as invalid. */
  @Prop({ reflect: true }) invalid?: boolean;

  /** Label text; also the fallback for the `label` slot. */
  @Prop() label?: string;

  /** Accessible name for the clear button. */
  @Prop() clearLabel: string = 'Clear selection';

  /** Accessible name of the toggle button while the list is closed. */
  @Prop() openLabel: string = 'Open options';

  /** Accessible name of the toggle button while the list is open. */
  @Prop() closeLabel: string = 'Close options';

  /** Announced to assistive tech when an option is chosen; `{label}` is the option's label. */
  @Prop() selectedAnnouncement: string = '{label} selected';

  /**
   * Announced once typing pauses: how many options match. `{count}` is the number, through
   * `Intl.NumberFormat` for `locale`. One text, or one per plural form (`{ one, other, … }`;
   * JSON in HTML). With nothing matching, the empty state (or the prompt) is said instead.
   * An empty string says nothing.
   */
  @Prop() resultsLabel: CountTemplate = { one: '{count} result', other: '{count} results' };

  /** BCP 47 locale for the numbers this component says; the closest `lang` when unset. */
  @Prop() locale?: string;

  /** Announced to assistive tech when the selection is cleared (clear button or Escape). */
  @Prop() clearedAnnouncement: string = 'Selection cleared';

  /** `multiple`: announced when a value is removed; `{label}` is the option's label. */
  @Prop() deselectedAnnouncement: string = '{label} removed';

  /**
   * `multiple` with `allowCustomValue`: the text of the row that adds what is typed as a new
   * value, shown last in the list while the text is none of the options and none of the values;
   * `{label}` is the text. An empty string leaves the row out (Enter still adds the text).
   */
  @Prop() createLabel: string = 'Create “{label}”';

  /**
   * `multiple` with `allowCustomValue`: announced when typed text is added as a new value;
   * `{label}` is the text.
   */
  @Prop() createdAnnouncement: string = '{label} created';

  /** `multiple`: accessible name of a chip's remove button; `{label}` is the value's label. */
  @Prop() removeLabel: string = 'Remove {label}';

  /**
   * `multiple`: accessible name of the chips' grid; `{label}` is the field's name. See
   * "Keyboard between the values".
   */
  @Prop() chipsLabel: string = CHIPS_LABEL;

  /**
   * `multiple`: what each chip says after its value: the keys that remove it. An empty string
   * says nothing.
   */
  @Prop() chipHint: string = CHIP_HINT;

  /**
   * `multiple`: what the input says after its name while there are values: how to reach them.
   * An empty string says nothing.
   */
  @Prop() selectionHint: string = SELECTION_HINT;

  /** Text shown when the filter matches nothing; falls back to the `empty` slot. */
  @Prop() emptyText: string = 'No options';

  /** Helper text shown below the combobox. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. */
  @Prop() errorText?: string;

  /** Show a clear button when a value is selected. */
  @Prop() clearable?: boolean;

  /**
   * How to filter options by the input text. `none` disables built-in filtering (for async).
   *
   * Accepts a single built-in mode name, an array of mode names (OR-composed — an option
   * matches if it satisfies *any* of them), or a custom predicate `(option, query) => boolean`
   * — bare, or mixed into the array alongside built-in mode names. There is no separate
   * "custom filter function" prop: a custom predicate is just another entry.
   *
   * Built-in modes: `exact`, `startsWith`, `wholeWord`, `wordStartsWith`, `acronym`,
   * `contains` (default), `endsWith`, `typo`, `fuzzy`.
   *
   * @example
   * ```ts
   * combobox.filterMode = 'fuzzy';
   * combobox.filterMode = ['startsWith', 'acronym'];
   * combobox.filterMode = ['startsWith', 'acronym', (option, query) => option.value.startsWith('#' + query)];
   * ```
   */
  @Prop() filterMode: ComboboxFilterEntry | ComboboxFilterEntry[] | 'none' = 'contains';

  /**
   * Strip diacritics from both option label and query before matching (e.g. "café" ~ "cafe").
   * Applies only to built-in modes — a custom predicate entry always receives the raw text.
   */
  @Prop() diacriticInsensitive?: boolean;

  /**
   * Match with exact case instead of the default case-insensitive comparison. Applies only
   * to built-in modes — a custom predicate entry always receives the raw text.
   */
  @Prop() caseSensitive?: boolean;

  /**
   * Require every whitespace-separated term of the typed query to match (AND across terms),
   * while each term is still OR-composed across every active `filterMode` entry as usual.
   * When enabled, a custom predicate entry is invoked once *per term* (receiving one word,
   * not the full typed string) rather than once with the whole input.
   */
  @Prop() multiTerm?: boolean;

  /** Show every option until the typed query reaches this length. Defaults to `0` (no gate). */
  @Prop() minQueryLength?: number;

  /** Cap the number of options shown after filtering/ranking. */
  @Prop() maxResults?: number;

  /** Preferred listbox placement relative to the input. */
  @Prop() placement: Placement = 'bottom-start';

  /**
   * CSS positioning strategy for the list. `fixed` keeps it visible when the combobox sits
   * inside an `overflow: hidden` or transformed container (a dialog, a scrolling form).
   */
  @Prop() strategy: Strategy = 'absolute';

  /** Inline `z-index` for the list's panel, when it opens inside a stacking context. */
  @Prop() zIndex?: number;

  /**
   * Gap in px between the input and the list. The default clears a 2 px focus ring with a 2 px
   * offset, which a list 4 px away touched.
   */
  @Prop() offset: number = 8;

  /**
   * Render only the options in view of the scrolling list (thousands of users, every time
   * zone). Give the list a height and `overflow: auto`; group headings are flat while it is on.
   */
  @Prop() virtualize: boolean = false;

  /** Override the auto-generated id. */
  @Prop() inputId?: string;

  /** When `true`, sets `data-no-animation` on the listbox so transitions can be skipped. */
  @Prop({ reflect: true }) disableAnimations?: boolean;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<label>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the input wrapper `<div>`. */
  @Prop() inputWrapperClass?: string;

  /** CSS class(es) on the `<input>`. */
  @Prop() inputClass?: string;

  /** CSS class(es) on the clear `<button>` (`clear-button` part). */
  @Prop() clearButtonClass?: string;

  /** CSS class(es) on the open/close toggle `<button>` (`trigger-button` part). */
  @Prop() triggerButtonClass?: string;

  /** CSS class(es) on the chevron `<svg>` inside the trigger button. */
  @Prop() chevronClass?: string;

  /** CSS class(es) on the floating panel — the composed popover's positioned box. */
  @Prop() panelClass?: string;

  /** CSS class(es) on each `<li role="option">`. */
  @Prop() optionClass?: string;

  /** CSS class(es) on the empty-state `<div>`. */
  @Prop() emptyClass?: string;

  /** CSS class(es) on the prompt `<div>` (`promptText`). */
  @Prop() promptClass?: string;

  /** CSS class(es) on the loading `<div>`. */
  @Prop() loadingClass?: string;

  /** CSS class(es) on each group heading row (`group` part of the composed listbox). */
  @Prop() groupClass?: string;

  /** CSS class(es) on each `<mark>` around matched text. */
  @Prop() matchClass?: string;

  /** CSS class(es) on each selected-value chip's own root (`multiple`). */
  @Prop() chipClass?: string;

  /** CSS class(es) on each chip's remove `<button>` (`multiple`). */
  @Prop() chipRemoveClass?: string;

  /** CSS class(es) on the create row's content `<span>` (`create-label` part). */
  @Prop() createLabelClass?: string;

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
   * Fires when the user changes the value, with the new `value`: the option's value (or the
   * text, with `allowCustomValue`), the whole array in `multiple`, `null` once cleared.
   * Cancelable: `preventDefault()` puts the previous value back.
   */
  @Event({ cancelable: true }) emptyTortillaComboboxChange!: EventEmitter<ComboboxValue>;

  /** Fires on every input keystroke (for async filtering). */
  @Event() emptyTortillaComboboxInputChange!: EventEmitter<{ value: string }>;

  /** Fires when the list opens (a gesture, `open`, `show()`); never at load. */
  @Event() emptyTortillaComboboxOpen!: EventEmitter<void>;

  /** Fires when the list closes (a gesture, a pick, `open`, `hide()`). */
  @Event() emptyTortillaComboboxClose!: EventEmitter<void>;

  /** Fires when the input gains focus. */
  @Event() emptyTortillaComboboxFocus!: EventEmitter<FocusEvent>;

  /** Fires when the input loses focus. */
  @Event() emptyTortillaComboboxBlur!: EventEmitter<FocusEvent>;

  // --- Internal state ---

  @State() private _open = false;
  @State() private _inputText = '';
  @State() private _activeIndex = -1;
  @State() private _options: OptionData[] = [];
  @State() private _selectedValue?: string;
  @State() private _selectedValues: string[] = [];
  @State() private _selectedLabel = '';
  @State() private _focused = false;

  /** Speaks every message, whole, at `live` (see "Announcements"). */
  private announcer = new Announcer();
  private _announcerEl?: HTMLElement;
  /** The count waiting for typing to pause. */
  private _resultsTimer?: ReturnType<typeof setTimeout>;
  /** Typing paused while `loading`: the count is said once the results are in. */
  private _resultsPending = false;
  /** A pick's or a clear's confirmation, waiting for the input's re-presentation. */
  private _settleTimer?: ReturnType<typeof setTimeout>;
  private _settleText?: string;
  /** The prompt or empty state last seen, so it is said once when it appears. */
  private _lastStatus = '';

  /** The value the combobox loaded with: the reset target when there is no `defaultValue`. */
  private loadedValue?: ComboboxValue;
  private loaded = false;
  /** Set around a programmatic `focus()` so `openOnFocus` does not reopen a list just closed. */
  private _quietFocus = false;
  /** Focus lent to an option a screen reader activated, and handed straight back. */
  private _optionFocus = createOptionFocusHandOver(() => this._popoverEl);
  /**
   * The input's leave and return after a reader's pick (`representInput`). The blur of that
   * leave is handled after all if focus went somewhere else meanwhile.
   */
  private _represent = createRepresenter({
    left: (e) => this.handleInputBlur(e),
    // The confirmation waits for this presentation, as it waits for any other: written while
    // the reader is only starting on the field (and a phone's keyboard on its own
    // announcement), it was dropped two times in five (TalkBack, 2026-12-07).
    returned: () => {
      if (this._settleTimer !== undefined) this.settleSoon();
    },
  });

  // --- Watchers ---

  @Watch('value')
  @Watch('multiple')
  onValueChange() {
    this.readValue();
    // The form reads the new value at once, not after the next render.
    this.fc.sync();
  }

  /** `value` into the selection state: the array in `multiple`, else one value and its label. */
  private readValue() {
    const val = this.value;
    if (this.multiple) {
      this._selectedValues = toList(val);
      return;
    }
    const one = Array.isArray(val) ? val[0] : val;
    this._selectedValue = one === null || one === undefined ? undefined : String(one);
    this._selectedLabel = this.labelFor(this._selectedValue);
    if (!this._open) {
      this._inputText = this._selectedLabel;
    }
  }

  /** The value in the shape of `value`: the array in `multiple`, else the value or `null`. */
  private current(): ComboboxValue {
    if (this.multiple) return [...(this._selectedValues ?? [])];
    return this._selectedValue === undefined || this._selectedValue === ''
      ? null
      : this._selectedValue;
  }

  @Watch('invalid')
  @Watch('required')
  @Watch('allowCustomValue')
  onValidityInputChange() {
    this.fc.sync();
  }

  @Watch('loading')
  onLoadingChange(loading: boolean | undefined) {
    if (loading && this._open) this.say(this.loadingText ?? 'Loading…');
    // The results a paused query was waiting for are in: their count now.
    else if (!loading && this._resultsPending) this.announceResults();
  }

  @Watch('options')
  onOptionsChange() {
    // A late or racing response replaced the list while it is open: the cursor follows the
    // option it was on, by value, or goes, rather than landing on whatever took its index.
    const active = this.filteredOptions[this._activeIndex]?.value;
    this._rebuildOptions();
    if (this._activeIndex >= 0) {
      const opts = this.filteredOptions;
      this._activeIndex =
        active === undefined ? -1 : opts.findIndex((o) => o.value === active && !o.disabled);
    }
  }

  /** The text shown for a value: its option's label, or — with `allowCustomValue` — the value itself. */
  private labelFor(val: string | undefined): string {
    if (val === undefined || val === '') return '';
    const match = this._options.find((o) => o.value === val);
    if (match) return match.label;
    return this.allowCustomValue ? val : '';
  }

  @Watch('inputValue')
  onInputValueChange(val: string | undefined) {
    this._inputText = val ?? '';
  }

  // --- Lifecycle ---

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old value or text back) still re-syncs the
    // input, which kept what the user typed.
    watchHostWrites(this.host, ['value', 'inputValue'], (prop) => {
      if (prop === 'inputValue') this._inputText = this.inputValue ?? '';
      else this.readValue();
      this.syncInput();
    });
    // After a DOM move: the option observer comes back and the options are read again.
    if (this._wiring.resume()) this._rebuildOptions();
  }

  /** The input shows `_inputText`, whatever the user typed over it since the last render. */
  private syncInput() {
    const input = this._inputEl;
    if (input && input.value !== (this._inputText ?? '')) input.value = this._inputText ?? '';
  }

  /**
   * Back to `defaultValue` (else the value the combobox loaded with). A reset is not an edit,
   * but a bound model must hear it: Change fires when the value changed, and cannot be
   * prevented.
   */
  formResetCallback() {
    const before = JSON.stringify(this.current());
    const next = this.defaultValue ?? this.loadedValue ?? null;
    this.value = Array.isArray(next) ? [...next] : next;
    this.readValue();
    this._inputText = this.multiple ? '' : this._selectedLabel;
    this._lastCommitted = this._selectedValue;
    this.syncInput();
    if (JSON.stringify(this.current()) === before) return;
    this.emptyTortillaComboboxChange.emit(this.current());
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  componentWillLoad() {
    this._id = this._id ?? uniqueId('empty-tortilla-combobox');
    // Ensure state is initialized before the first render (test env guard).
    if (!this._options) this._options = [];
    if (this._inputText === undefined) this._inputText = '';
    if (this._selectedLabel === undefined) this._selectedLabel = '';
    if (!this._selectedValues) this._selectedValues = [];
    if (!this.loaded) {
      this.loaded = true;
      if ((this.value === undefined || this.value === null) && this.defaultValue !== undefined) {
        this.value = Array.isArray(this.defaultValue) ? [...this.defaultValue] : this.defaultValue;
      }
      this.readValue();
      this.loadedValue = this.current();
      this._lastCommitted = this._selectedValue;
    }
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
    // Open at load (`open` / `defaultOpen`): no event, the state it loads in.
    if (this.defaultOpen && !this.open) this.open = true;
    this._open = !!this.open && !this.isDisabled && !this.readonly;
    this.open = this._open;
    this._ready = true;
    // With free text the value is its own label, so it can show before any option is known.
    this._inputText =
      this.inputValue ??
      (this.allowCustomValue && !this.multiple ? (this._selectedValue ?? '') : '');
    // The options are read from the children before the first render, so the input paints
    // with the value's label and an open list with its options. Read only after load, a
    // combobox built inside an animation frame painted an empty input, or "No options", first.
    this._rebuildOptions();
  }

  componentDidLoad() {
    this._inputEl = this.host.querySelector<HTMLInputElement>('[data-part="input"]');
    // Again, for an option that rendered its own text (a framework's late children).
    this._rebuildOptions();
    this._wiring.start();
    // The list is anchored to the input wrapper, whose ref is set during the first render,
    // after the popover's props were read. Handed over now, a list that loads open is placed
    // (the popover places it on the change) before its first frame paints, not at some later
    // render.
    const popover = this._popoverEl as (HTMLElement & { anchor?: unknown }) | null;
    if (popover && this._inputWrapperEl && popover.anchor !== this._inputWrapperEl) {
      popover.anchor = this._inputWrapperEl;
    }
  }

  componentDidRender() {
    this.syncInput();
    // The input (the validity anchor) exists from the first render.
    this.fc.sync();
    // An open list's prompt or empty state is said once, when it appears — unless a typed
    // query is waiting for its count, which says it then. It appears as the list opens, which
    // the reader answers by presenting the input again: written after that has begun.
    const opts = this.filteredOptions;
    const status = this.listStatus(opts, this.listShown(opts));
    if (status !== this._lastStatus) {
      this._lastStatus = status;
      if (status && !this._resultsTimer && !this._resultsPending) this.say(status, true);
    }
  }

  disconnectedCallback() {
    this.fc.disconnect();
    this._wiring.stop();
    // reconnect: nothing to re-arm; the next message writes through the same container.
    this.cancelResults();
    this.dropSettle();
    this._represent.cancel();
    this.announcer.stop();
  }

  // --- Announcements ---

  /**
   * Speaks `text` through the announcer at `live`. `settle`: the message confirms something
   * that makes the reader present the input again (the list closing, focus coming back), so it
   * is written once that has begun (`COMMIT_SETTLE_MS`); a newer one replaces it.
   */
  private say(text: string, settle = false) {
    if (!settle) {
      this.announcer.announce(text, this.live);
      return;
    }
    this._settleText = text;
    this.settleSoon();
  }

  /** (Re)starts the wait of the confirmation in hand: `COMMIT_SETTLE_MS` from now. */
  private settleSoon() {
    clearTimeout(this._settleTimer);
    this._settleTimer = setTimeout(() => {
      const text = this._settleText;
      this._settleTimer = undefined;
      this._settleText = undefined;
      if (text) this.announcer.announce(text, this.live);
    }, COMMIT_SETTLE_MS);
  }

  /** Drops a confirmation still waiting: it is stale (typing went on, the component left). */
  private dropSettle() {
    clearTimeout(this._settleTimer);
    this._settleTimer = undefined;
    this._settleText = undefined;
  }

  /** Drops a count still waiting for typing to pause (or for `loading` to end). */
  private cancelResults() {
    clearTimeout(this._resultsTimer);
    this._resultsTimer = undefined;
    this._resultsPending = false;
  }

  /** A typed query: its count is said once typing pauses (WCAG 4.1.3). */
  private scheduleResults() {
    this.cancelResults();
    this._resultsTimer = setTimeout(() => {
      this._resultsTimer = undefined;
      // Still fetching: the count is said when `loading` ends.
      if (this.loading) this._resultsPending = true;
      else this.announceResults();
    }, RESULTS_DELAY);
  }

  /**
   * How many options the open list shows, or what it shows instead of options. The status it
   * stands for is recorded as said, so the render that shows it (a query that waited for
   * `loading` ends with nothing to show) does not say it a second time.
   */
  private announceResults() {
    this._resultsPending = false;
    const opts = this.filteredOptions;
    const open = this.listShown(opts);
    if (!open) return;
    const status = this.listStatus(opts, open);
    this._lastStatus = status;
    const text = opts.length
      ? formatCount(
          this.resultsLabel ?? RESULTS,
          opts.length,
          resolveLocale(this.host, this.locale),
        )
      : status;
    if (text) this.say(text);
  }

  // --- Public API ---

  /** Opens the list. */
  @Method()
  async show() {
    this.openList();
  }

  /** Closes the list. */
  @Method()
  async hide() {
    this.closeList();
  }

  /** Set once loaded: the open state at load fires no event. */
  private _ready = false;

  @Watch('open')
  onOpenPropChange(open: boolean) {
    if (!this._ready) return;
    if (open && !this._open) this.openList();
    else if (!open && this._open) this.closeList();
    // A locked combobox stays closed: the prop follows the list.
    if (!!open !== this._open) this.open = this._open;
  }

  // --- Private ---

  private resolvedId(): string {
    return this.inputId ?? this._id;
  }

  private listboxId(): string {
    return `${this.resolvedId()}-listbox`;
  }

  /** The composed listbox names its options `<listboxId>-option-<index>`. */
  private optionId(index: number): string {
    return `${this.listboxId()}-option-${index}`;
  }

  private _rebuildOptions() {
    const els = Array.from(
      this.host.querySelectorAll<ComboboxOptionElement>('empty-tortilla-combobox-option'),
    );
    const fromChildren = els.map((el) => ({
      value: el.value ?? el.getAttribute('value') ?? '',
      label: el.label ?? el.getAttribute('label') ?? el.textContent?.trim() ?? '',
      disabled: el.disabled === true || el.hasAttribute('disabled'),
      group: el.group ?? el.getAttribute('group') ?? undefined,
    }));
    const fromProp = (this.options ?? []).map((o) =>
      typeof o === 'string'
        ? { value: o, label: o, disabled: false }
        : { value: o.value, label: o.label ?? o.value, disabled: !!o.disabled, group: o.group },
    );
    this._options = [...fromChildren, ...fromProp];

    // Sync selected label if value is already set
    if (this._selectedValue !== undefined) {
      const label = this.labelFor(this._selectedValue);
      if (label) {
        this._selectedLabel = label;
        if (!this._open) {
          this._inputText = this._selectedLabel;
        }
      }
    }
  }

  /**
   * The text in the input was put there by the component (the selection's label), not typed:
   * set as the list opens, dropped by the first edit (see "Reopening over a selection").
   */
  private _pristine = true;

  /**
   * The open list is not filtered by the input's text: a strict single-select whose text is
   * still its selected option's label, untouched since the list opened.
   */
  private get showsAll(): boolean {
    return (
      this._pristine &&
      !this.multiple &&
      !this.allowCustomValue &&
      !!this._selectedValue &&
      !!this._inputText &&
      this._inputText === this._selectedLabel
    );
  }

  /** What the list is filtered and marked by: the typed text, or nothing over a selection. */
  private get query(): string {
    return this.showsAll ? '' : (this._inputText ?? '');
  }

  /** The last ranking, kept while nothing it depends on changed (it runs per key and render). */
  private _filterCache?: { key: unknown[]; result: OptionData[] };

  /**
   * The rows the cursor moves through: the options ranked, then gathered by `group` (ungrouped
   * first), then the create row when there is one.
   */
  private get filteredOptions(): OptionData[] {
    const key = [
      this._options,
      this._inputText,
      this.showsAll,
      this.filterMode,
      this.minQueryLength,
      this.maxResults,
      this.allowCustomValue,
      this.diacriticInsensitive,
      this.caseSensitive,
      this.multiTerm,
      // The create row's.
      this.multiple,
      this._selectedValues,
      this.createLabel,
      this.isDisabled,
      this.readonly,
    ];
    const c = this._filterCache;
    if (c && c.key.length === key.length && c.key.every((k, i) => k === key[i])) return c.result;
    const result = this.computeFiltered();
    result.push(...this.createdRows());
    const create = this.createRow();
    if (create) result.push(create);
    this._filterCache = { key, result };
    return result;
  }

  private computeFiltered(): OptionData[] {
    const ranked = this.rankedOptions;
    // A copy: the create row is pushed onto it, and the ranking may hand back the options.
    if (!ranked.some((o) => o.group)) return [...ranked];
    const groups: Array<{ name: string; items: OptionData[] }> = [{ name: '', items: [] }];
    for (const o of ranked) {
      const name = o.group ?? '';
      let group = groups.find((g) => g.name === name);
      if (!group) {
        group = { name, items: [] };
        groups.push(group);
      }
      group.items.push(o);
    }
    return ([] as OptionData[]).concat(...groups.map((g) => g.items));
  }

  private _rowsCache?: {
    opts: OptionData[];
    groupClass?: string;
    rows: Array<ListboxOptionData | ListboxHeading>;
  };

  /** The listbox rows: `opts` with a wrapping heading before each group (kept while unchanged). */
  private listRows(opts: OptionData[]): Array<ListboxOptionData | ListboxHeading> {
    const c = this._rowsCache;
    if (c && c.opts === opts && c.groupClass === this.groupClass) return c.rows;
    const rows: Array<ListboxOptionData | ListboxHeading> = [];
    let current: string | undefined;
    // Each group holds a count of options, so an ungrouped row after the last group (the create
    // row) stays out of it.
    let heading: ListboxHeading | undefined;
    for (const o of opts) {
      if (o.group && o.group !== current) {
        heading = { heading: o.group, wrap: true, class: this.groupClass, count: 0 };
        rows.push(heading);
      } else if (!o.group) {
        heading = undefined;
      }
      if (heading) heading.count = (heading.count ?? 0) + 1;
      current = o.group;
      rows.push(o);
    }
    this._rowsCache = { opts, groupClass: this.groupClass, rows };
    return rows;
  }

  /** `a` and `b` are the same text, in the case `caseSensitive` asks for. */
  private sameText(a: string, b: string): boolean {
    return this.caseSensitive ? a === b : a.toLowerCase() === b.toLowerCase();
  }

  /** The option whose label or value is `text`. */
  private exactOption(text: string): OptionData | undefined {
    return this._options.find((o) => this.sameText(o.label, text) || this.sameText(o.value, text));
  }

  /**
   * `multiple` with `allowCustomValue`: the selected values that are none of the options, as
   * rows of their own after the options, so that a created value is unpicked in the list like
   * any other (see "Creatable"). Matched against the query as the options are; the options of
   * `filterMode="none"` are the server's answer, so there the rows are matched by `contains`.
   */
  private createdRows(): OptionData[] {
    if (!this.multiple || !this.allowCustomValue) return [];
    const rows = (this._selectedValues ?? [])
      .filter((v) => !this._options.some((o) => o.value === v))
      .map((v) => ({ value: v, label: v, disabled: false }));
    const query = this.query;
    // Below the query threshold free text lists nothing (see `rankedOptions`).
    if (!rows.length || query.trim().length < (this.minQueryLength ?? 0)) return [];
    if (!query) return rows;
    const filterMode = this.filterMode || 'contains';
    return rankByQuery(
      rows,
      (o) => [o.label],
      query,
      filterMode === 'none' ? 'contains' : filterMode,
      {
        diacriticInsensitive: this.diacriticInsensitive,
        caseSensitive: this.caseSensitive,
        multiTerm: this.multiTerm,
      },
    );
  }

  /**
   * `multiple` with `allowCustomValue`: the row that adds the typed text as a new value, while
   * that text is none of the options and none of the values.
   */
  private createRow(): OptionData | undefined {
    const text = (this._inputText ?? '').trim();
    if (
      !text ||
      !this.multiple ||
      !this.allowCustomValue ||
      this.createLabel === '' ||
      this.isDisabled ||
      this.readonly ||
      this.exactOption(text) ||
      (this._selectedValues ?? []).some((v) => this.sameText(v, text))
    ) {
      return undefined;
    }
    const row = {
      value: text,
      label: fillTemplate(this.createLabel ?? 'Create “{label}”', { label: text }),
      disabled: false,
    };
    CREATE_ROWS.add(row);
    return row;
  }

  /** The create row the list shows now, if any: always the last row. */
  private get shownCreateRow(): OptionData | undefined {
    const opts = this.filteredOptions;
    const last = opts[opts.length - 1];
    return last && CREATE_ROWS.has(last) ? last : undefined;
  }

  private get rankedOptions(): OptionData[] {
    // Below the query threshold a strict combobox still lists everything; free text lists
    // nothing — suggestions there are earned by typing, not offered up front.
    const query = this.query;
    if (query.trim().length < (this.minQueryLength ?? 0)) {
      return this.allowCustomValue ? [] : this._options;
    }
    if (!query) return this._options;
    // Inline fallback, not a component default: newSpecPage()'s first pass doesn't apply a
    // non-mutable @Prop's declared initializer.
    const filterMode = this.filterMode || 'contains';
    if (filterMode === 'none') return this._options;

    return rankByQuery(this._options, (o) => [o.label], query, filterMode, {
      diacriticInsensitive: this.diacriticInsensitive,
      caseSensitive: this.caseSensitive,
      multiTerm: this.multiTerm,
      maxResults: this.maxResults,
    });
  }

  private openList() {
    // Read-only can select nothing, so there is nothing to open a list for.
    if (this._open || this.isDisabled || this.readonly) return;
    this._open = true;
    this.open = true;
    this._activeIndex = -1;
    // Whatever the input holds as the list opens is not a query yet.
    this._pristine = true;
    this.emptyTortillaComboboxOpen.emit();
  }

  private closeList(restoreInput = true) {
    if (!this._open) return;
    // A count still waiting is about a list that is gone.
    this.cancelResults();
    this._open = false;
    this.open = false;
    this._activeIndex = -1;
    // Free text is the value: closing never throws away what was typed.
    if (restoreInput && !this.allowCustomValue) {
      // A multi-select's input only ever holds the query.
      this._inputText = this.multiple ? '' : (this._selectedLabel ?? '');
    }
    this.emptyTortillaComboboxClose.emit();
  }

  /** The value last committed through this component, so a commit of the same text is not re-announced. */
  private _lastCommitted?: string;

  /** `allowCustomValue`: commit whatever is typed, matching option or not. */
  private commitCustomValue() {
    const text = this._inputText;
    const match = this._options.find((o) => o.label === text || o.value === text);
    const value = match ? match.value : text;
    const label = match ? match.label : text;
    // Compared with the last *commit*, not with `value`: a composer mirrors the text back into
    // `value` on every keystroke, which would otherwise make the commit look like a no-op.
    if (this._lastCommitted === value) {
      this._selectedValue = value;
      this._selectedLabel = label;
      this.value = value;
      return;
    }
    const previous = this._lastCommitted ?? null;
    const stood = commitChange(
      this.emptyTortillaComboboxChange,
      value,
      previous,
      (v) => {
        this.value = v;
        this.readValue();
      },
      () => this.fc.sync(),
    );
    if (stood) {
      this._lastCommitted = value;
      this._selectedLabel = label;
    } else {
      // Rejected: the text goes back to the value that stands.
      this._inputText = this._selectedLabel;
      this.syncInput();
    }
  }

  /** Focuses the input without letting `openOnFocus` reopen the list. */
  private focusInput() {
    this._quietFocus = true;
    this._inputEl?.focus();
    this._quietFocus = false;
  }

  /**
   * Presents the input again after a pick made through a screen reader's activation of an
   * option (see "A pick made through a screen reader"): focus leaves the input now and returns
   * `REPRESENT_MS` later, when the list and the option the reader's cursor was on are gone.
   * `handleInputBlur` and `handleInputFocus` let the pair pass in silence. Focus that has gone
   * somewhere else by then stays there, and the held blur is handled as the leave it was.
   */
  private representInput() {
    const input = this._inputEl;
    if (!input) return;
    this._optionFocus.forget();
    // The native `focusout` of a leave that turns out real is sent from the input by the
    // representer: an ancestor that checks on blur hears of it then (`shieldInnerFocus`).
    this._represent.run(input);
  }

  /**
   * The focus moves the combobox makes inside itself are not the control being left: to an
   * option a screen reader activated and straight back, and off the input and back after such
   * a pick (`representInput`), and between the input, the chips and the box that hands the
   * input a reader's focus. Their native events stop here. A form that checks on blur answers
   * a `focusout` from its controls, and would show "required" in the middle of a pick.
   */
  @Listen('focusout')
  @Listen('focusin')
  shieldInnerFocus(e: FocusEvent) {
    if (
      this._represent.owns(e) ||
      isHandOverEvent(e, this._inputEl, this._popoverEl) ||
      (this.isInField(e.target) &&
        this.isInField(e.relatedTarget) &&
        !(this._arrivingByBox && e.type === 'focusin'))
    ) {
      e.stopPropagation();
    }
  }

  // --- The values' grid (see "Keyboard between the values") ---

  /**
   * Each value's text cell, the one the arrow keys focus. Kept by value, and walked in the
   * order of the values in state, never in the order of the page: a key can come before the
   * render its predecessor asked for (a held Delete), and the page then still shows a chip
   * whose value is gone. Focus sent to that chip would be dropped with it.
   */
  private _chipCellEls = new Map<string, HTMLElement>();

  /** The cell of the value at `index`, once it is on the page. */
  private chipCellAt(index: number): HTMLElement | undefined {
    const value = (this._selectedValues ?? [])[index];
    const cell = value === undefined ? undefined : this._chipCellEls.get(value);
    return cell?.isConnected ? cell : undefined;
  }

  /** Focuses the chip of the value at `index`; the input when there is none there. */
  private focusChipAt(index: number) {
    const cell = this.chipCellAt(index);
    if (cell) cell.focus();
    else this.focusInput();
  }

  private isChipCell(node: EventTarget | null): boolean {
    const el = node as HTMLElement | null;
    return (
      !!el && el.getAttribute?.('data-part') === 'chip-text' && !!this._inputWrapperEl?.contains(el)
    );
  }

  /**
   * The input, one of the chips' cells, or the box that hands a reader's focus to the input
   * (`handleBoxFocus`): the places focus goes to and from within the field.
   */
  private isInField(node: EventTarget | null): boolean {
    return (
      (!!node && (node === this._inputEl || node === this._inputWrapperEl)) || this.isChipCell(node)
    );
  }

  /** Focus came to a chip from outside the field (a script, a reader's own cursor). */
  private handleChipFocus = (e: FocusEvent) => {
    if (this.isInField(e.relatedTarget)) return;
    this._focused = true;
    this.emptyTortillaComboboxFocus.emit(e);
  };

  /** Focus left the field from a chip: the leave the input's blur would have reported. */
  private handleChipBlur = (e: FocusEvent) => {
    if (this.isInField(e.relatedTarget)) return;
    this._focused = false;
    this.emptyTortillaComboboxBlur.emit(e);
  };

  private handleChipKeyDown = (e: KeyboardEvent, value: string) => {
    // Alt+ArrowLeft is Back, Ctrl+Backspace deletes a word elsewhere: not this chip's keys.
    if (hasModifier(e)) return;
    const values = this._selectedValues ?? [];
    // Where the value is now, not where its chip was rendered (see `_chipCellEls`).
    const index = values.indexOf(value);
    switch (logicalArrowKey(e.key, this.host)) {
      // Each chip is a row of the grid, so Up/Down (a reader's row keys) move as Left/Right do.
      case 'ArrowLeft':
      case 'ArrowUp':
        e.preventDefault();
        this.focusChipAt(Math.max(0, index - 1));
        return;
      case 'ArrowRight':
      case 'ArrowDown':
        e.preventDefault();
        // Past the last one: the input.
        this.focusChipAt(index === -1 ? values.length : index + 1);
        return;
      case 'Home':
        e.preventDefault();
        this.focusChipAt(0);
        return;
      case 'End':
        e.preventDefault();
        this.focusChipAt(values.length - 1);
        return;
      case 'Escape':
        // Back to the input: it is Escape out of the grid, not out of an enclosing dialog.
        e.preventDefault();
        e.stopPropagation();
        this.focusInput();
        return;
      case 'Backspace':
      case 'Delete':
        e.preventDefault();
        this.removeFromChip(value, e.key === 'Backspace');
        return;
    }
  };

  /**
   * Backspace or Delete on a chip: takes its value out and moves focus to a neighbour,
   * Backspace to the one before (else after), Delete to the one after (else before), and to
   * the input once none is left. The move is made here, before the render that takes the chip
   * away: a focused element that is removed drops focus on the page. A prevented removal keeps
   * the chip and focus where they are. Focus moves, so the confirmation waits (see
   * "Announcements").
   */
  private removeFromChip(value: string, backwards: boolean) {
    if (this.isDisabled || this.readonly) return;
    const values = this._selectedValues ?? [];
    const index = values.indexOf(value);
    // A chip whose value is already gone (its render is still to come): nothing to remove.
    if (index === -1) return this.focusChipAt(values.length - 1);
    const label = this.labelOf(value);
    if (!this.commitValues(values.filter((v) => v !== value))) return;
    // The values have closed up: the one after is at `index` now, the one before at `index - 1`.
    const left = (this._selectedValues ?? []).length;
    const after = index < left ? index : index - 1;
    this.focusChipAt(backwards && index > 0 ? index - 1 : after);
    this.sayToggled(label, false, true);
  }

  /** The field's name as text, for the name of the values' grid. */
  private labelText(id: string): string {
    if (this.label) return this.label;
    const doc = this.host.ownerDocument;
    const textOf = (ids: string | undefined) =>
      (ids ?? '')
        .split(/\s+/)
        .filter(Boolean)
        .map((i) => doc?.getElementById(i)?.textContent?.trim() ?? '')
        .filter(Boolean)
        .join(' ');
    if (hasSlotContent(this.host, 'label')) return textOf(`${id}-label`);
    if (this.ariaLabelledby) return textOf(this.ariaLabelledby);
    return this.ariaLabel ?? textOf(this.fc.labelIds());
  }

  private labelOf(value: string): string {
    return this._options.find((o) => o.value === value)?.label ?? value;
  }

  /**
   * `multiple`: a user change of the selection, through the cancelable Change. Returns whether
   * it stood; the caller says what changed, and when.
   */
  private commitValues(next: string[]): boolean {
    return commitChange(
      this.emptyTortillaComboboxChange,
      next,
      [...(this._selectedValues ?? [])],
      (v) => {
        this.value = v;
        this._selectedValues = toList(v);
      },
      () => this.fc.sync(),
    );
  }

  /** `multiple`: the confirmation of one value toggled, "… selected" or "… removed". */
  private sayToggled(label: string, added: boolean, settle = false) {
    const template = added
      ? (this.selectedAnnouncement ?? '{label} selected')
      : (this.deselectedAnnouncement ?? '{label} removed');
    this.say(fillTemplate(template, { label }), settle);
  }

  /** `multiple`: toggles `option`, clears the query and keeps the cursor on the option. */
  private toggleOption(option: OptionData): boolean {
    if (this.isDisabled || this.readonly || option.disabled) return false;
    // The query is cleared: a count still waiting for it is stale.
    this.cancelResults();
    const has = (this._selectedValues ?? []).includes(option.value);
    const next = has
      ? (this._selectedValues ?? []).filter((v) => v !== option.value)
      : [...this._selectedValues, option.value];
    const cursor = this._activeIndex !== -1;
    const stood = this.commitValues(next);
    this._inputText = '';
    this._activeIndex = this.filteredOptions.findIndex((o) => o.value === option.value);
    // Said once the reader has answered the change itself, as after a pick that closes the
    // list: a removal (a reader that follows the list's selection moves to a value still
    // selected), and a pick whose row is gone from under the cursor (a created value's own
    // row), after which the input is presented again. Said at once, both were dropped
    // (Orca, 2026-12-12).
    if (stood) this.sayToggled(option.label, !has, has || (cursor && this._activeIndex === -1));
    this._repositionNext = true;
    this.focusInput();
    return stood;
  }

  /**
   * `multiple` with `allowCustomValue`: adds the typed `text` — the option it names, or else a
   * new value of its own, announced with `createdAnnouncement` — and clears the query. A value
   * already chosen stays as it is. Returns whether a value was added.
   */
  private addTyped(text: string): boolean {
    if (this.isDisabled || this.readonly) return false;
    this.cancelResults();
    const match = this.exactOption(text);
    const values = this._selectedValues ?? [];
    // Picked with the cursor on a row (the create row): the row goes with the query and the
    // reader presents the input again, so the confirmation waits for that (see `toggleOption`).
    const cursor = this._activeIndex !== -1;
    let stood = false;
    if (match && !match.disabled && !values.includes(match.value)) {
      stood = this.commitValues([...values, match.value]);
      if (stood) this.sayToggled(match.label, true, cursor);
    } else if (!match && !values.some((v) => this.sameText(v, text))) {
      stood = this.commitValues([...values, text]);
      if (stood) {
        this.say(
          fillTemplate(this.createdAnnouncement ?? '{label} created', { label: text }),
          cursor,
        );
      }
    }
    this._inputText = '';
    this._activeIndex = -1;
    this._repositionNext = true;
    this.focusInput();
    return stood;
  }

  /**
   * `multiple`: takes `value` out and puts focus in the input. `settle`: the removal came from
   * outside the input (a chip's remove button, under a pointer or a screen reader's cursor), so
   * focus comes back to the input, the reader presents it, and the confirmation waits for that
   * as it does after a pick that closes the list. Said at once it was dropped by Orca and came
   * before the field's own reading in NVDA (2026-12-12). Backspace is pressed in the input,
   * which keeps focus: nothing is presented again, and it is said at once.
   */
  private removeValue(value: string, settle = false) {
    if (this.isDisabled || this.readonly) return;
    const label = this.labelOf(value);
    const stood = this.commitValues((this._selectedValues ?? []).filter((v) => v !== value));
    if (stood) this.sayToggled(label, false, settle);
    this.focusInput();
  }

  /** A pick (a toggle in `multiple`); returns whether it stood. */
  private selectOption(option: OptionData): boolean {
    if (CREATE_ROWS.has(option)) return this.addTyped(option.value);
    if (this.multiple) return this.toggleOption(option);
    // A panel that was already open when the group (or the prop) disabled the
    // component would otherwise still commit a value on click or Enter.
    if (this.isDisabled || this.readonly || option.disabled) return false;
    // The option that is already the value: the list closes on it, and nothing changed.
    const stood =
      option.value === this._selectedValue ||
      commitChange(
        this.emptyTortillaComboboxChange,
        option.value,
        this.current(),
        (v) => {
          this.value = v;
          this.readValue();
        },
        () => this.fc.sync(),
      );
    if (stood) {
      // The list closes on the pick: said once the input has been presented again.
      this.say(
        fillTemplate(this.selectedAnnouncement ?? '{label} selected', { label: option.label }),
        true,
      );
      this._inputText = option.label;
      this._lastCommitted = option.value;
      this.closeList(false);
    } else {
      // Rejected: the list closes on the value that stands.
      this.closeList(true);
    }
    this.syncInput();
    this.focusInput();
    return stood;
  }

  /** There is a value to clear: one selected option, or at least one in `multiple`. */
  private get hasSelection(): boolean {
    return this.multiple
      ? (this._selectedValues ?? []).length > 0
      : this._selectedValue !== undefined && this._selectedValue !== '';
  }

  private clearSelection() {
    // A locked control never changes value, whichever way the clear was asked for.
    if (this.isDisabled || this.readonly) return;
    const cleared = this.clearedAnnouncement ?? 'Selection cleared';
    if (this.multiple) {
      if (this.commitValues([])) this.say(cleared, true);
      this._inputText = '';
      this.focusInput();
      return;
    }
    const stood = commitChange(
      this.emptyTortillaComboboxChange,
      null,
      this.current(),
      (v) => {
        this.value = v;
        this.readValue();
      },
      () => this.fc.sync(),
    );
    if (stood) {
      this.say(cleared, true);
      this._lastCommitted = undefined;
      this._inputText = '';
    } else {
      this._inputText = this._selectedLabel;
    }
    this.syncInput();
    this.focusInput();
  }

  /** PageUp/PageDown: the first (`-1`) or last (`1`) enabled option. */
  private moveToEdge(direction: -1 | 1) {
    const opts = this.filteredOptions;
    const indices = opts.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0);
    if (indices.length === 0) return;
    this._activeIndex = direction < 0 ? indices[0] : indices[indices.length - 1];
  }

  /**
   * The cursor onto the selected option of a list that opened whole over it; false when the
   * list is filtered, or that option is not there to take it.
   */
  private moveToSelected(): boolean {
    if (!this.showsAll) return false;
    const index = this.filteredOptions.findIndex(
      (o) => o.value === this._selectedValue && !o.disabled,
    );
    if (index < 0) return false;
    this._activeIndex = index;
    return true;
  }

  private moveActive(delta: number) {
    const opts = this.filteredOptions;
    if (opts.length === 0) return;
    // No cursor yet in a list that opened whole over its selection: it starts there.
    if (this._activeIndex === -1 && this.moveToSelected()) return;
    // Nothing highlighted yet: ArrowUp starts from the end, ArrowDown from the start.
    let next =
      this._activeIndex === -1 ? (delta < 0 ? opts.length - 1 : 0) : this._activeIndex + delta;
    // Skip disabled options
    const max = opts.length - 1;
    while (next >= 0 && next <= max && opts[next].disabled) {
      next += delta;
    }
    if (next < 0) next = 0;
    if (next > max) next = max;
    // If landed on disabled, find next non-disabled
    if (opts[next]?.disabled) return;
    this._activeIndex = next;
  }

  // Outside-click dismissal is the composed popover's; it reports back through
  // `handlePopoverClose`, which folds the close into this component's own state.

  // --- Handlers ---

  private handleInputClick = () => {
    if (!this._open) {
      this.openList();
    }
  };

  private handleInputInput = (e: Event) => {
    // The input is natively readOnly, so typing cannot reach here — this covers a
    // programmatic input event.
    if (this.readonly) return;
    const val = (e.target as HTMLInputElement).value;
    this._inputText = val;
    this._activeIndex = -1;
    // A new query: a confirmation still waiting is stale, and the count waits for a pause.
    this.dropSettle();
    this.scheduleResults();
    this.emptyTortillaComboboxInputChange.emit({ value: val });
    if (!this._open) {
      this.openList();
    } else {
      // The filtered list changes height; the panel repositions once the new rows are in.
      this._repositionNext = true;
    }
    // Edited: from here the text is a query (after `openList`, which starts every list whole).
    this._pristine = false;
  };

  componentDidUpdate() {
    if (this._repositionNext) {
      this._repositionNext = false;
      void this._popoverEl?.reposition?.();
    }
  }

  // The composed popover's open/close are stopped here: this component emits its own pair,
  // and a close the popover decided on (an outside click) lands in `closeList`. A consumer's
  // own popover inside the list bubbles the same names through it: those are left alone.
  private handlePopoverOpen = (e: CustomEvent<void>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
  };

  private handlePopoverClose = (e: CustomEvent<void>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this.closeList();
  };

  private handleInputKeyDown = (e: KeyboardEvent) => {
    // The user goes on by key: a pick that follows is the keyboard's, not a reader's click.
    this._optionFocus.forget();
    // A composing IME owns Enter (accept a candidate), the arrows (walk the candidates) and
    // Escape (dismiss them).
    if (isComposing(e)) return;
    const opts = this.filteredOptions;
    // Alt+ArrowDown/Up open and walk the list (APG); any other Alt, Ctrl or Meta combination
    // with an arrow, a Page key, Backspace or Enter is the text field's or the browser's
    // (Cmd+ArrowDown moves the caret to the end on macOS).
    const vertical = e.key === 'ArrowDown' || e.key === 'ArrowUp';
    const owned: Modifier[] = vertical ? ['shift', 'alt'] : ['shift'];
    if (e.key !== 'Escape' && e.key !== 'Tab' && hasModifier(e, owned)) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (!this._open) {
          this.openList();
          // Only once the list really opened (read-only does not), and on an enabled option:
          // the selected one in a list that opens whole over it, else the first.
          if (this._open && !this.moveToSelected()) this.moveToEdge(-1);
        } else {
          this.moveActive(1);
        }
        break;

      case 'ArrowUp':
        e.preventDefault();
        if (this._open) {
          this.moveActive(-1);
        }
        break;

      case 'PageUp':
      case 'PageDown':
        if (this._open) {
          e.preventDefault();
          this.moveToEdge(e.key === 'PageUp' ? -1 : 1);
        }
        break;

      case 'ArrowLeft':
      case 'ArrowRight': {
        // The arrow back, with the caret at the very start, walks onto the last value (see
        // "Keyboard between the values"). The list is the input's: it closes on the way.
        const input = e.target as HTMLInputElement;
        if (
          logicalArrowKey(e.key, this.host) !== 'ArrowLeft' ||
          !this.multiple ||
          e.shiftKey ||
          (input.selectionStart ?? 0) !== 0 ||
          (input.selectionEnd ?? 0) !== 0
        )
          break;
        const last = this.chipCellAt((this._selectedValues ?? []).length - 1);
        if (!last) break;
        e.preventDefault();
        this.closeList();
        last.focus();
        break;
      }

      case 'Backspace':
        // An empty query in a multi-select: Backspace takes back the last value.
        if (this.multiple && this._inputText === '' && (this._selectedValues ?? []).length) {
          e.preventDefault();
          this.removeValue(this._selectedValues[(this._selectedValues ?? []).length - 1]);
        }
        break;

      case 'Enter':
        if (this._open && this._activeIndex >= 0 && opts[this._activeIndex]) {
          e.preventDefault();
          this.selectOption(opts[this._activeIndex]);
        } else if (this.multiple && this.allowCustomValue) {
          // Free text in a multi-select: Enter adds what is typed — the option it names, or a
          // value of its own, as the create row does.
          const text = this._inputText.trim();
          if (text) {
            e.preventDefault();
            this.addTyped(text);
          }
        } else if (this.allowCustomValue) {
          // Free text: Enter commits what is typed (and closes) — and, with nothing
          // highlighted, submits a wrapping form, as Enter in a text field does.
          this.closeList();
          this.commitCustomValue();
          this.fc.submitOnEnter(e, () => undefined);
        } else {
          e.preventDefault();
          if (this._open && opts.length === 1 && !opts[0].disabled) this.selectOption(opts[0]);
        }
        break;

      case 'Escape':
        // The key is taken only when it does something visible; otherwise it is left to an
        // enclosing dialog or popover, which skips closing on a prevented Escape.
        if (this._open) {
          if (this.listShown()) e.preventDefault();
          this.closeList();
        } else if (
          !this.allowCustomValue &&
          !this.readonly &&
          !this.isDisabled &&
          this.hasSelection
        ) {
          e.preventDefault();
          this.clearSelection();
        }
        break;

      case 'Tab':
        // The highlighted option is taken on the way out (single-select); focus still moves on.
        if (this._open && !this.multiple && this._activeIndex >= 0 && opts[this._activeIndex]) {
          this.selectOption(opts[this._activeIndex]);
        } else if (this._open) {
          this.closeList();
        }
        break;
    }
  };

  private handleInputFocus = (e: FocusEvent) => {
    // Back after a reader's pick (`representInput`), or put back early by the user: never left.
    if (this._represent.returning()) return;
    const held = this._focused;
    this._focused = true;
    // Back from an option a screen reader focused on its way to clicking it: never left.
    if (this._optionFocus.returning()) return;
    // Back from one of the field's own chips: never left either.
    if (this.isChipCell(e.relatedTarget)) return;
    // Back from the field's own box, which a reader focused while the field held focus
    // (`handleBoxFocus`): never left. Coming in through the box from outside is an arrival.
    if (held && e.relatedTarget && e.relatedTarget === this._inputWrapperEl) return;
    if (this.openOnFocus && !this._quietFocus) this.openList();
    this.emptyTortillaComboboxFocus.emit(e);
  };

  private handleInputBlur = (e: FocusEvent) => {
    // The leave `representInput` makes on purpose: held, and handled only if focus does not
    // come back.
    if (this._represent.leaving(e)) return;
    // To one of the list's own options (focusable for touch screen readers): the listbox hands
    // focus back at once and the click that picks follows. Closing here, or committing the
    // typed text, would take the option away before it.
    if (this._optionFocus.leaving(e)) return;
    // Onto one of the field's own chips (the arrow path): the field is not left. The list was
    // closed on the way, and a chip's own blur reports the leave if focus goes on from there.
    if (this.isChipCell(e.relatedTarget)) return;
    // Onto the field's own box (a reader's focus): it comes straight back (`handleBoxFocus`).
    if (e.relatedTarget && e.relatedTarget === this._inputWrapperEl) return;
    this._focused = false;
    if (this.allowCustomValue && !this.multiple && !this.isDisabled && !this.readonly) {
      this.closeList();
      this.commitCustomValue();
    } else if (!this.host.contains(e.relatedTarget as Node | null)) {
      // Focus left by a route with no Tab keydown and no outside click — a script, a screen
      // reader, a soft keyboard's next-field key: the list must not stay open over the page.
      // The list, trigger and clear button swallow mousedown, so using them never blurs.
      this.closeList();
    }
    this.emptyTortillaComboboxBlur.emit(e);
  };

  /**
   * While there are chips the field's box takes focus (`tabindex="-1"`: never by Tab) and
   * hands it to the input. A screen reader can move focus to the next thing that takes it
   * after its reading cursor (NVDA's Tab in browse mode), and a browser can report a grid as
   * one that does (Firefox, every `role="grid"`): the chips' grid has no box to focus, so
   * that Tab did nothing, at every press, and the field was out of reach. The box comes
   * before the grid, so the reader's focus lands here and goes on to the input, the one Tab
   * stop. The step through the box is a move inside the field (`isInField`).
   */
  private handleBoxFocus = (e: FocusEvent) => {
    if (e.target !== e.currentTarget) return;
    // From outside the field this is an arrival: the input's `focusin` is the one an ancestor
    // hears (the box's own is not sent once focus has moved on). See `shieldInnerFocus`.
    this._arrivingByBox = !this._focused;
    this.focusInput();
    this._arrivingByBox = false;
  };
  private _arrivingByBox = false;

  /**
   * A press on the box itself (its padding, the gaps between the chips) does what it does on
   * a box that takes no focus: what held focus loses it, and nothing takes it.
   */
  private handleBoxMouseDown = (e: MouseEvent) => {
    if (e.target !== e.currentTarget) return;
    e.preventDefault();
    getActiveElement()?.blur();
  };

  /** The trigger and clear buttons never take focus from the input (Safari's null relatedTarget). */
  private keepInputFocus = (e: MouseEvent) => {
    e.preventDefault();
  };

  private handleTriggerClick = (e: MouseEvent) => {
    e.preventDefault();
    if (this._open) {
      this.closeList();
    } else {
      this.openList();
    }
    this.focusInput();
  };

  /**
   * The composed listbox's own selection event, stopped here; this component's is emitted by
   * selectOption. When that is rejected (prevented, or the control is locked), the listbox's
   * is too, so the list puts its old selection back.
   */
  private handleListboxChange = (e: CustomEvent<string | string[]>) => {
    e.stopPropagation();
    if (!this.applyListboxChange(e.detail)) e.preventDefault();
  };

  private applyListboxChange(detail: string | string[]): boolean {
    if (Array.isArray(detail)) {
      if (!this.multiple || this.isDisabled || this.readonly) return false;
      const next = detail;
      const added = next.filter((v) => !(this._selectedValues ?? []).includes(v));
      const removed = (this._selectedValues ?? []).filter((v) => !next.includes(v));
      const one = added.length + removed.length === 1 ? (added[0] ?? removed[0]) : undefined;
      const create = this.shownCreateRow;
      // A click on the create row adds the typed text.
      if (create && added.length === 1 && !removed.length && one === create.value) {
        return this.addTyped(create.value);
      }
      const option =
        one !== undefined
          ? (this._options.find((o) => o.value === one) ??
            // A created value's own row: toggled (and announced) like an option.
            this.createdRows().find((o) => o.value === one))
          : undefined;
      // A click toggles one option; a Shift+click range takes the listbox's whole selection, but
      // in pick order like every other change here: the chips already chosen keep their place,
      // the range's new ones follow (the listbox reports its selection in option order).
      if (option) {
        const stood = this.toggleOption(option);
        // A reader's activation of a row that is gone with the pick (a created value's own
        // row): its cursor has nothing under it and falls to the top of the page, so the
        // input is presented again, as after a pick that closes the list. The list stays
        // open (TalkBack, 2026-12-12).
        if (stood && this._activeIndex === -1 && this._optionFocus.recent()) this.representInput();
        return stood;
      }
      const current = this._selectedValues ?? [];
      return this.commitValues([...current.filter((v) => next.includes(v)), ...added]);
    }
    const option = this.filteredOptions.find((o) => o.value === detail);
    if (!option) return false;
    const stood = this.selectOption(option);
    // A click that followed an option's focus is a reader's activation: the list has closed
    // under its cursor, so the input is presented again.
    if (!this._open && this._optionFocus.recent()) this.representInput();
    return stood;
  }

  /** A slotted option's value/label/disabled/group changed as a property — see `combobox-option`. */
  @Listen('emptyTortillaComboboxOptionChange')
  onOptionPropChange(e: Event) {
    e.stopPropagation();
    this._rebuildOptions();
  }

  private handleListboxActive = (e: CustomEvent<{ index: number }>) => {
    e.stopPropagation();
    this._activeIndex = e.detail.index;
  };

  // Mousedown, not click, is what would first blur the input — and in free-text mode blur
  // commits the typed text before the click could pick the option. Swallow it.
  private handleListMouseDown = (e: MouseEvent) => {
    e.preventDefault();
  };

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

  // Becoming disabled closes the list: leaving an open panel behind lets the user
  // keep interacting with a control that is, by every other measure, off.
  @Watch('disabled')
  @Watch('formDisabled')
  onDisabledChange() {
    if (this.isDisabled) this.closeList();
    this.fc.sync();
  }

  /** The popup is shown: open, except free text with no suggestions, which stays closed. */
  private listShown(opts: OptionData[] = this.filteredOptions): boolean {
    return this._open && !(this.allowCustomValue && opts.length === 0 && !this.loading);
  }

  /** Whether the open list shows the prompt in place of the empty state. */
  private showsPrompt(opts: OptionData[]): boolean {
    return (
      !!this.promptText &&
      !this.loading &&
      opts.length === 0 &&
      this._inputText.trim().length < Math.max(1, this.minQueryLength ?? 0)
    );
  }

  /**
   * What an open list with nothing in it says — the prompt, or the empty state (the `empty`
   * slot's text when one is given). Sighted users see it appear without a focus move, so it is
   * a status message for the live region too (WCAG 4.1.3). Empty while there are options.
   */
  private listStatus(opts: OptionData[], listOpen: boolean): string {
    if (!listOpen || this.loading || opts.length > 0) return '';
    if (this.showsPrompt(opts)) return this.promptText ?? '';
    if (this.allowCustomValue) return '';
    const slotted = this.host.querySelector('[slot="empty"]')?.textContent?.trim();
    return slotted || (this.emptyText ?? 'No options');
  }

  /**
   * A row of the list: the create row's plus and text (`create-label` part), else the label,
   * with its matches marked under `highlightMatches`.
   */
  private renderRow = (option: ListboxOptionData) => {
    if (CREATE_ROWS.has(option)) {
      return (
        <span data-part="create-label" class={this.createLabelClass} data-option-label>
          <PlusIcon /> {option.label}
        </span>
      );
    }
    // The row is named by this part alone (the listbox links it), so a marked-up label is one
    // name, without the list marker of a bare `<ul>` in front of it.
    return (
      <span data-option-label>
        {this.highlightMatches ? this.renderMatch(option) : option.label}
      </span>
    );
  };

  /** `highlightMatches`: the label with the query's matches wrapped in `<mark>`s. */
  private renderMatch = (option: ListboxOptionData) => {
    const label = option.label;
    const query = this.query;
    const filterMode = this.filterMode || 'contains';
    if (!query || filterMode === 'none' || query.trim().length < (this.minQueryLength ?? 0)) {
      return label;
    }
    const entries = Array.isArray(filterMode) ? filterMode : [filterMode];
    const modes = entries.filter((m): m is SearchFilterMode => typeof m === 'string');
    if (!modes.length) return label;
    const ranges = matchRanges(label, query, modes, {
      diacriticInsensitive: this.diacriticInsensitive,
      caseSensitive: this.caseSensitive,
      multiTerm: this.multiTerm,
    });
    if (!ranges.length) return label;
    const out: unknown[] = [];
    let at = 0;
    for (const [start, end] of ranges) {
      if (start > at) out.push(label.slice(at, start));
      out.push(
        <mark data-part="match" class={this.matchClass}>
          {label.slice(start, end)}
        </mark>,
      );
      at = end;
    }
    if (at < label.length) out.push(label.slice(at));
    return out;
  };

  render() {
    const id = this.resolvedId();
    const listboxId = this.listboxId();
    const opts = this.filteredOptions;
    const multiple = !!this.multiple;
    const values = this._selectedValues ?? [];
    const loading = !!this.loading;
    const showPrompt = this.showsPrompt(opts);
    // Library-wide ladder, then this component's own: `open` outranks `focused` (an open list
    // is always focused), and the resting token is `closed`.
    const state = controlState(
      {
        disabled: this.isDisabled,
        readonly: this.readonly,
        invalid: this.invalid,
        focused: this._focused && !this._open,
      },
      this._open ? 'open' : 'closed',
    );
    const describedby = describedBy(id, {
      helper: hasHelper(this.host, this.helperText),
      error: !!this.invalid,
      extra: this.ariaDescribedby,
    });
    // Free text has no "no options" state to show: an empty list simply stays closed.
    const listOpen = this.listShown(opts);
    // The visible label (the prop or the slot) names the input and the list; without one, the
    // invisible name does, then a `<label for>` pointing at the host.
    const hasLabel = !!this.label || hasSlotContent(this.host, 'label');
    const labelId = `${id}-label`;
    const labelledby = hasLabel
      ? undefined
      : (this.ariaLabelledby ?? (this.ariaLabel ? undefined : this.fc.labelIds()));
    // Only into a list that is shown, and only at an option that is there.
    const activeShown = listOpen && this._activeIndex >= 0 && !!opts[this._activeIndex];
    // The values' grid (see "Keyboard between the values"). No chips, no grid: a grid with no
    // rows is invalid. The hints name keys: none where the chips are inert.
    const hasChips = multiple && values.length > 0;
    const chipsName = hasChips
      ? fillTemplate(this.chipsLabel ?? CHIPS_LABEL, { label: this.labelText(id) }).trim()
      : '';
    const chipHint =
      hasChips && !this.isDisabled && !this.readonly ? (this.chipHint ?? CHIP_HINT) : '';
    const selectionHint =
      hasChips && !this.isDisabled ? (this.selectionHint ?? SELECTION_HINT) : '';
    const boxTakesFocus = hasChips && !this.isDisabled;
    const chipHintId = `${id}-chip-hint`;
    const selectionHintId = `${id}-selection-hint`;

    return (
      <div
        data-empty-tortilla-component-name="combobox"
        data-state={state}
        class={this.outerClass}
        ref={(el) => (this._rootEl = el as HTMLElement)}
      >
        {/* Hidden slot for option data-carriers */}
        <slot />

        {/* Visually hidden announcer: every message, whole (see "Announcements") */}
        <div
          data-part="announcer"
          style={SR_ONLY_STYLE}
          ref={(el) => {
            this._announcerEl = el;
            this.announcer.attach(el);
          }}
        />

        {/* Label */}
        <empty-tortilla-field
          errorLive={this.errorLive}
          for={id}
          labelId={hasLabel ? labelId : undefined}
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

          {/* Input wrapper — also the element the list is anchored to */}
          <div
            data-part="input-wrapper"
            data-state={state}
            class={this.inputWrapperClass}
            // While there are chips the box can take focus, for the input: see `handleBoxFocus`.
            tabindex={boxTakesFocus ? '-1' : undefined}
            onFocus={boxTakesFocus ? this.handleBoxFocus : undefined}
            onMouseDown={boxTakesFocus ? this.handleBoxMouseDown : undefined}
            ref={(el) => (this._inputWrapperEl = el ?? null)}
          >
            {/* The chips have an element of their own, there in `multiple` with or without
                chips, so that the input after it keeps its place among its siblings whatever
                comes and goes around it (see "Multiple"). `display: contents`: each chip is
                still a box of the input wrapper, as the input is. */}
            {multiple && (
              <div
                key="chips"
                data-part="chips"
                role={hasChips ? 'grid' : undefined}
                aria-label={chipsName || undefined}
                aria-readonly={hasChips && this.readonly ? 'true' : undefined}
                aria-disabled={hasChips && this.isDisabled ? 'true' : undefined}
                style={{ display: 'contents' }}
              >
                {values.map((v) => {
                  const label = this.labelOf(v);
                  return (
                    // Each chip is a row of the grid: its text is the row's first cell, the one
                    // focus goes to, and its remove button sits in the second, out of the Tab
                    // order but in the tree (a touch reader swipes to it; a desktop reader's
                    // browse mode and table keys reach it).
                    <empty-tortilla-chip
                      key={v}
                      data-part="chip"
                      role="row"
                      style={{ display: 'contents' }}
                      data-state={state}
                      // A value that is none of the options: one the user created.
                      data-custom={this._options.some((o) => o.value === v) ? undefined : 'true'}
                      disabled={this.isDisabled}
                      outerClass={this.chipClass}
                    >
                      <span
                        data-part="chip-text"
                        role="gridcell"
                        // Reached by the arrow keys from the input, never by Tab: the input is
                        // the one Tab stop (see "Multiple").
                        tabindex={this.isDisabled ? undefined : '-1'}
                        aria-describedby={chipHint ? chipHintId : undefined}
                        ref={(el) => {
                          if (el) this._chipCellEls.set(v, el);
                          else this._chipCellEls.delete(v);
                        }}
                        onKeyDown={(e: KeyboardEvent) => this.handleChipKeyDown(e, v)}
                        onFocus={this.handleChipFocus}
                        onBlur={this.handleChipBlur}
                        // A press on the text moves focus nowhere, as before it was a cell.
                        onMouseDown={this.keepInputFocus}
                      >
                        {label}
                      </span>
                      {!this.readonly && (
                        <span
                          data-part="chip-remove-cell"
                          role="gridcell"
                          style={{ display: 'contents' }}
                        >
                          <button
                            data-part="close-button"
                            class={this.chipRemoveClass}
                            type="button"
                            aria-label={fillTemplate(this.removeLabel ?? 'Remove {label}', {
                              label,
                            })}
                            tabindex={-1}
                            disabled={this.isDisabled}
                            onClick={(e: MouseEvent) => {
                              e.stopPropagation();
                              this.removeValue(v, true);
                            }}
                          >
                            <CloseIcon />
                          </button>
                        </span>
                      )}
                    </empty-tortilla-chip>
                  );
                })}
              </div>
            )}
            <input
              key="input"
              data-part="input"
              id={id}
              class={this.inputClass}
              type="text"
              role="combobox"
              // The host submits: the input has no name and no form owner.
              form={NO_FORM}
              autocomplete={this.autocomplete ?? 'off'}
              placeholder={this.placeholder}
              disabled={this.isDisabled}
              readOnly={this.readonly}
              aria-label={hasLabel || labelledby ? undefined : (this.ariaLabel ?? undefined)}
              aria-labelledby={labelledby}
              aria-required={this.required ? 'true' : undefined}
              aria-readonly={this.readonly ? 'true' : undefined}
              aria-expanded={listOpen ? 'true' : 'false'}
              aria-controls={listboxId}
              // Only into a list that is shown: a closed popup's options are not rendered visibly.
              aria-activedescendant={activeShown ? this.optionId(this._activeIndex) : undefined}
              aria-autocomplete="list"
              aria-invalid={this.invalid ? 'true' : undefined}
              aria-describedby={joinIds(describedby, selectionHint && selectionHintId)}
              value={this._inputText}
              onInput={this.handleInputInput}
              onClick={this.handleInputClick}
              onKeyDown={this.handleInputKeyDown}
              onFocus={this.handleInputFocus}
              onBlur={this.handleInputBlur}
            />

            {/* Read-only locks the value, so there is nothing for a clear button to do. */}
            {this.clearable &&
              !this.readonly &&
              (multiple ? values.length > 0 : this._selectedValue) && (
                <button
                  key="clear-button"
                  data-part="clear-button"
                  class={this.clearButtonClass}
                  type="button"
                  aria-label={this.clearLabel ?? 'Clear selection'}
                  disabled={this.isDisabled}
                  onMouseDown={this.keepInputFocus}
                  onClick={() => this.clearSelection()}
                  tabindex={-1}
                >
                  <CloseIcon />
                </button>
              )}

            {!this.hideTriggerButton && (
              <button
                key="trigger-button"
                data-part="trigger-button"
                class={this.triggerButtonClass}
                type="button"
                aria-label={
                  this._open
                    ? (this.closeLabel ?? 'Close options')
                    : (this.openLabel ?? 'Open options')
                }
                aria-expanded={this._open ? 'true' : 'false'}
                aria-controls={listboxId}
                disabled={this.isDisabled}
                onMouseDown={this.keepInputFocus}
                onClick={this.handleTriggerClick}
                tabindex={-1}
              >
                <ChevronDownIcon open={this._open} class={this.chevronClass} size="1em" />
              </button>
            )}
          </div>

          {/*
            Listbox: the composed popover positions, hides and dismisses; its panel is one
            level deeper. The `listbox` part stays on the popover host, with `hidden` mirrored
            onto it so the part reads closed the way the old wrapper did.
          */}
          <empty-tortilla-popover
            data-part="listbox"
            data-state={listOpen ? 'open' : 'closed'}
            hidden={!listOpen}
            ref={(el) => (this._popoverEl = el ?? null)}
            openOn="manual"
            open={listOpen}
            anchor={this._inputWrapperEl ?? undefined}
            placement={this.placement ?? 'bottom-start'}
            offset={this.offset ?? 8}
            strategy={this.strategy}
            zIndex={this.zIndex}
            closeOnEscape={false}
            panelClass={this.panelClass}
            disableAnimations={this.disableAnimations}
            onMouseDown={this.handleListMouseDown}
            onEmptyTortillaPopoverOpen={this.handlePopoverOpen}
            onEmptyTortillaPopoverClose={this.handlePopoverClose}
          >
            <div
              data-part="loading"
              class={this.loadingClass}
              role="presentation"
              hidden={!(loading && listOpen)}
            >
              {this.loadingText ?? 'Loading…'}
            </div>
            <empty-tortilla-listbox
              listboxId={listboxId}
              managedFocus={false}
              // Only while shown: a closed combobox keeps no `<li>` per option.
              options={listOpen ? this.listRows(opts) : NO_ROWS}
              activeIndex={this._activeIndex}
              multiple={multiple}
              // APG combobox listbox: aria-selected marks the option aria-activedescendant
              // names (a multiple list keeps it for the selection); data-state is unchanged.
              activeIsSelected={!multiple}
              value={multiple ? values : (this._selectedValue ?? null)}
              busy={loading}
              virtualize={!!this.virtualize}
              renderOption={
                this.highlightMatches || this.shownCreateRow ? this.renderRow : undefined
              }
              // Named by the label, by reference, so a slotted label names it too.
              ariaLabelledby={hasLabel ? labelId : labelledby}
              ariaLabel={hasLabel || labelledby ? undefined : (this.ariaLabel ?? undefined)}
              optionClass={this.optionClass}
              onEmptyTortillaListboxChange={this.handleListboxChange}
              onEmptyTortillaListboxActiveChange={this.handleListboxActive}
            />
            {/*
              Always mounted, toggled with `hidden`: this slot sits inside the composed popover's
              host, and a slot that first appears after mount never receives its projected
              content (the rule copy-button and command-palette record).
            */}
            <div
              data-part="empty"
              class={this.emptyClass}
              role="presentation"
              hidden={!(opts.length === 0 && !this.allowCustomValue && !loading && !showPrompt)}
            >
              <slot name="empty">{this.emptyText ?? 'No options'}</slot>
            </div>
            <div
              data-part="prompt"
              class={this.promptClass}
              role="presentation"
              hidden={!showPrompt}
            >
              {this.promptText}
            </div>
          </empty-tortilla-popover>

          {/* Helper */}
          <slot name="helper" slot="helper" />

          {/* Error */}
          <slot name="error" slot="error" />
        </empty-tortilla-field>
        {/* Read as descriptions (of each chip, of the input), never met on their own. */}
        {chipHint && (
          <span data-part="chip-hint" id={chipHintId} hidden>
            {chipHint}
          </span>
        )}
        {selectionHint && (
          <span data-part="selection-hint" id={selectionHintId} hidden>
            {selectionHint}
          </span>
        )}
      </div>
    );
  }
}
