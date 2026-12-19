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
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { isOwnEvent } from '../../../utils/shield-events';
import { CloseIcon } from '../../../utils/icons';
import { type LiveMode } from '../../../utils/live';
import { hasModifier, isComposing } from '../../../utils/keys';
import { rankByQuery, type RankEntry } from '../../../utils/search-match';
import type { ListboxHeading, ListboxOptionData } from '../../form/listbox/listbox';
import { uniqueId } from '../../../utils/id';
import { fillTemplate, formatCount, type CountTemplate } from '../../../utils/format';
import { Announcer, COMMIT_SETTLE_MS, contentText } from '../../../utils/announcer';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import { resolveLocale } from '../../../utils/locale';
import { focusWhenReady, initialFocusTarget, isRendered } from '../../../utils/focusable';
import {
  formatShortcut,
  isApplePlatform,
  isEditableTarget,
  matchesShortcut,
  parseShortcut,
  worksInFields,
  type PaletteShortcut,
} from './shortcut';

/** The heading class a wrapping `<empty-tortilla-command-palette-group>` gives its items. */
const groupClassOf = (group: Element | null): string | undefined => {
  if (!group) return undefined;
  const el = group as HTMLElement & { groupClass?: string };
  return el.groupClass ?? el.getAttribute('group-class') ?? undefined;
};

/**
 * An item's text without its named-slot children: the label fallback is the default slot's
 * content, not the `shortcut` hint beside it.
 */
const ownText = (node: Node): string => {
  let out = '';
  node.childNodes.forEach((c) => {
    if (c.nodeType === 3) out += c.textContent ?? '';
    else if (c.nodeType === 1 && !(c as Element).hasAttribute('slot')) out += ownText(c);
  });
  return out;
};

/** The heading a wrapping `<empty-tortilla-command-palette-group>` gives its items. */
const groupLabelOf = (group: Element | null): string | undefined => {
  if (!group) return undefined;
  const el = group as HTMLElement & { label?: string };
  return el.label ?? el.getAttribute('label') ?? undefined;
};

export interface ItemData {
  value: string;
  label: string;
  description?: string;
  keywords: string[];
  group?: string;
  /** From a wrapping `<empty-tortilla-command-palette-group>`: class(es) for its heading row. */
  groupClass?: string;
  disabled: boolean;
  recent: boolean;
  /** The item's `shortcut` slot content, cloned into its row by the listbox's `renderOption`. */
  shortcutEl?: Element;
  /** That content's markup, read only to tell whether it changed (never written back). */
  shortcutHtml?: string;
}

/**
 * Puts a copy of `source` in `target`, unless it already holds one: a node copy, not markup
 * assigned to `innerHTML`, so a page with a Trusted Types policy that forbids raw HTML works.
 */
function fillWithCopy(target: Element, source: Element) {
  const current = target.firstElementChild;
  if (current && current.outerHTML === source.outerHTML && target.childNodes.length === 1) return;
  while (target.firstChild) target.removeChild(target.firstChild);
  target.appendChild(source.cloneNode(true));
}

/**
 * One entry in a command palette `filterMode` array: either the name of a built-in matching
 * mode, or a custom predicate `(item, query) => boolean` a consumer supplies to match its own
 * way. Unlike the built-in modes (which only ever search `label` + `keywords`), a custom
 * predicate receives the full `ItemData` — including `description` — so it can match fields
 * the built-in modes deliberately don't. Custom predicates always receive the raw,
 * un-normalized text/query — `diacriticInsensitive`/`caseSensitive` only affect built-in modes.
 */
export type CommandPaletteFilterEntry = RankEntry<ItemData>;

interface CommandPaletteItemElement extends HTMLElement {
  value?: string;
  label?: string;
  description?: string;
  keywords?: string;
  group?: string;
  disabled?: boolean;
}

/**
 * `empty-tortilla-command-palette` — command palette / quick-open overlay with
 * keyboard navigation, built-in search, and pluggable async search augmentation.
 *
 * Place `<empty-tortilla-command-palette-item>` elements in the default slot.
 * Optionally wrap items in `<empty-tortilla-command-palette-group>` for section headings.
 *
 * ## Composition
 * The modal shell — overlay, focus trap, scroll lock, Escape and backdrop dismissal, focus
 * return to the trigger — is `empty-tortilla-dialog`, rendered inside this component with no
 * header and named by `label`. The results are `empty-tortilla-listbox` in its owner-driven
 * mode (`managedFocus={false}`): this component keeps focus in the input, ranks the items,
 * hands the rows down (group headings included) and points at the active one through
 * `aria-activedescendant`; the listbox renders the `<li role="option">`s and their
 * `active`/`disabled`/`recent` states. This component owns only the search itself.
 *
 * ## Opening shortcut
 * `shortcut` (Alt+K by default, ⌥K on a Mac) opens the palette from anywhere on the page; `""`
 * turns it off. The host publishes its readable form as `data-shortcut` ("⌥K", "Alt+K") so a
 * hint beside the trigger can show the right keys for the platform. One key press opens one
 * palette: with several on a page, the first one connected answers, so give the others `""`.
 *
 * ## Slots
 * - `trigger` — element that opens the palette (optional; on close focus returns to the element
 *   that had it when the palette opened — a field a shortcut was pressed in — or here when that
 *   element is gone)
 * - `loading` — custom loading indicator (shown when `loading` prop is `true`)
 * - `empty` — custom empty-state content (shown when the filtered list has zero items);
 *   falls back to the `emptyText` prop. Compose `empty-tortilla-empty-state` here for an
 *   icon/description/actions empty state instead of plain text.
 * - (default) — `<empty-tortilla-command-palette-item>` / `<empty-tortilla-command-palette-group>` elements
 *
 * ## Search augmentation
 * Set `filterMode="none"` to disable built-in filtering. Listen to `emptyTortillaCommandPaletteSearch`
 * to receive the query, update slotted items externally, and toggle `loading` while fetching.
 *
 * ## Styling
 * - **Tailwind**: use `overlayClass`, `panelClass`, `bodyClass`, `inputWrapperClass`, `inputClass`,
 *   `clearButtonClass`, `listClass`, `optionClass`, `groupClass`, `itemLabelClass`,
 *   `itemDescriptionClass`, `itemShortcutClass`, `emptyClass`, `loadingClass` props
 * - **CSS**: target `[data-part="overlay"]`, `[data-part="panel"]`, `[data-part="option"]`, etc.
 *   `overlay`, `panel` and `body` are the composed dialog's parts, `option`/`group` the composed
 *   listbox's — each one level deeper.
 * - **State CSS**: `[data-part="option"][data-state="active"]`, `[data-state="disabled"]`, `[data-state="recent"]`
 *
 * ## Groups and announcements
 * Items in a group (a wrapping `<empty-tortilla-command-palette-group>` or a `group`) are
 * rendered as a named group of options, so a screen reader says which group an option belongs
 * to. An option is named by its label alone and described by its description and shortcut
 * (the listbox's `data-option-label` / `data-option-description`), so they never run into its
 * name. A selection is announced (`selectedAnnouncement`, at `live`): at once with `keepOpen`,
 * and again when the same command is chosen twice. A selection that closes the palette is said
 * by a second announcer outside the panel (`[data-part="close-announcer"]`), whose lanes outlive
 * the panel's hiding, and only `COMMIT_SETTLE_MS` (400 ms) after the close: the close hands
 * focus back to the trigger, every reader answers that by presenting the trigger, and a message
 * written in that moment is dropped (as a combobox's pick is). Written after, a polite message is
 * queued behind the trigger's presentation instead, in every reader.
 *
 * Inside the panel, a visually hidden announcer (`[data-part="announcer"]`,
 * `utils/announcer.ts`) says what typing did, once typing pauses for half a second: how many
 * results there are (`resultsLabel`, through `Intl` for `locale`: "4 results", at `live`), or
 * the empty state's text when nothing matches (at `emptyLive`). With `loading` set, the count
 * waits until the results are in. Each message is one whole entry added to a live region that
 * has been in the panel since it rendered: the one form NVDA, JAWS, VoiceOver, TalkBack and
 * Orca all read the same way (a region that is shown with its text already in it, as the empty
 * state used to be, is silent in several of them). A selection that keeps the palette open is
 * said by the same announcer.
 *
 * ## Reduced motion
 * Set `disableAnimations` or use CSS:
 * ```css
 * \@media (prefers-reduced-motion: reduce) {
 *   [data-part="overlay"], [data-part="panel"] { transition: none !important; animation: none !important; }
 * }
 * ```
 *
 * The outer element, a structural `<div>` with `display: contents` (no box of its own), carries no
 * `data-part`;
 * select it with `[data-empty-tortilla-component-name="command-palette"]` or the `empty-tortilla-command-palette` tag.
 * @part overlay - The backdrop `<div>` (rendered by the composed dialog)
 * @part panel - The palette panel `<div>` (rendered by the composed dialog)
 * @part body - `<div>` around the search and the results (rendered by the composed dialog);
 *   the part (and a box) only while `bodyClass` is set
 * @part input-wrapper - Wrapper `<div>` around the search input
 * @part input - The search `<input>`
 * @part clear-button - Clear search `<button>`
 * @part list - The composed `empty-tortilla-listbox` host; its `<ul role="listbox">` is one level deeper (`listClass` lands on that `<ul>`)
 * @part option - Each `<li role="option">` (rendered by the composed listbox)
 * @part item-label - Item label `<span>`
 * @part item-description - Item description `<span>`
 * @part item-shortcut - Item keyboard shortcut slot wrapper
 * @part group - Each group's row `<li>`: its heading and its `<ul role="group">` of options (rendered by the composed listbox)
 * @part group-label - Group heading `<span>`, which names the group (rendered by the composed listbox)
 * @part empty - Empty-state `<div>`, a sibling of the list
 * @part loading - Loading-state `<div>`, a sibling of the list
 * @part announcer - Visually hidden announcer inside the panel: the result count, the empty state, a selection that keeps it open
 * @part close-announcer - Visually hidden announcer outside the panel, for a selection that closes it (written once focus is back on the trigger)
 */
/** How long typing must pause before the number of results is announced. */
const RESULTS_DELAY = 500;

const RESULTS: CountTemplate = { one: '{count} result', other: '{count} results' };

@Component({
  tag: 'empty-tortilla-command-palette',
  shadow: false,
})
export class EmptyTortillaCommandPalette {
  @Element() host!: HTMLElement;

  private _id!: string;
  private _inputId!: string;
  private _listId!: string;
  private _inputEl: HTMLInputElement | null = null;
  /** The hidden span the default slot renders into: where the data-carrier items live. */
  private _carrierEl?: HTMLElement;
  /** The item observer; re-attached after a DOM move. */
  private _wiring = whileConnected(() =>
    observeChildren(
      this.host,
      (records) => {
        // The announcers' entries are this component's own output, not a change of its items.
        const own = [this._announcerEl, this._closeAnnouncerEl];
        if (records.every((r) => own.some((el) => el?.contains(r.target)))) return;
        this._onChildrenChange();
      },
      {
        subtree: true,
        // The item and group data props reflect, so a property set by a framework wrapper lands
        // here as an attribute change too.
        attributeFilter: [
          'value',
          'label',
          'description',
          'keywords',
          'group',
          'disabled',
          'group-class',
        ],
      },
    ),
  );

  // --- Props ---

  /** Whether the palette is open. Set it to open or close the palette; it follows the user too. */
  @Prop({ mutable: true, reflect: true }) open: boolean = false;

  /** Whether the palette starts open, when `open` is not set. */
  @Prop() defaultOpen?: boolean;

  /** Placeholder text for the search input. */
  @Prop() placeholder: string = 'Search…';

  /** Text shown when the filtered list is empty. */
  @Prop() emptyText: string = 'No results found';

  /** Show a loading indicator (useful while async search results are fetching). */
  @Prop({ mutable: true }) loading: boolean = false;

  /** Close when pressing Escape. */
  @Prop({ mutable: true }) closeOnEscape: boolean = true;

  /** Close when clicking the overlay backdrop. */
  @Prop({ mutable: true }) closeOnOverlayClick: boolean = true;

  /**
   * When `true`, sets `data-no-animation` on the overlay element.
   * Use to suppress CSS transitions, or use `@media (prefers-reduced-motion: reduce)`.
   */
  @Prop() disableAnimations?: boolean;

  /** `aria-label` for the dialog and listbox. */
  @Prop() label: string = 'Command palette';

  /** Controlled search query. Sync with `emptyTortillaCommandPaletteSearch` for async filtering. */
  @Prop({ mutable: true }) inputValue?: string;

  /** Initial search query (uncontrolled). */
  @Prop() defaultInputValue?: string;

  /** Accessible name for the clear-search button. */
  @Prop() clearSearchLabel: string = 'Clear search';

  /**
   * What the live region announces after a selection: once the palette has closed, or at once
   * with `keepOpen`. `{label}` is the selected item's label.
   */
  @Prop() selectedAnnouncement: string = '{label} selected';

  /** Text of the loading state while `loading` is set; the `loading` slot replaces it. */
  @Prop() loadingText: string = 'Loading…';

  /**
   * Announced once typing pauses: how many results the search left. `{count}` is the number,
   * through `Intl.NumberFormat` for `locale`. One text, or one per plural form
   * (`{ one, other, … }`; JSON in HTML). With no results the empty state is said instead. An
   * empty string says nothing.
   */
  @Prop() resultsLabel: CountTemplate = { one: '{count} result', other: '{count} results' };

  /** BCP 47 locale for the numbers this component says; the closest `lang` when unset. */
  @Prop() locale?: string;

  /**
   * Built-in filter strategy. Item `label` + `keywords` are searched (not `description` —
   * see below). `none` disables built-in filtering — consumer drives results via
   * `emptyTortillaCommandPaletteSearch`.
   *
   * Accepts a single built-in mode name, an array of mode names (OR-composed — an item
   * matches if it satisfies *any* of them), or a custom predicate `(item, query) => boolean`
   * — bare, or mixed into the array alongside built-in mode names. There is no separate
   * "custom filter function" prop: a custom predicate is just another entry, and (unlike the
   * built-in modes) it receives the *full* `ItemData`, including `description`.
   *
   * Built-in modes: `exact`, `startsWith`, `wholeWord`, `wordStartsWith`, `acronym`,
   * `contains` (default), `endsWith`, `typo`, `fuzzy`.
   *
   * @example
   * ```ts
   * palette.filterMode = 'fuzzy';
   * palette.filterMode = ['startsWith', 'acronym'];
   * palette.filterMode = ['contains', (item, query) => item.description?.includes(query) ?? false];
   * ```
   */
  @Prop() filterMode: CommandPaletteFilterEntry | CommandPaletteFilterEntry[] | 'none' = 'contains';

  /**
   * Strip diacritics from both searched text and query before matching (e.g. "café" ~ "cafe").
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

  /** Show every item until the typed query reaches this length. Defaults to `0` (no gate). */
  @Prop() minQueryLength?: number;

  /** Cap the number of items shown after filtering/ranking (applied after recency sorting). */
  @Prop() maxResults?: number;

  /** Comma-separated item values to treat as recently used (floated to the top of results). */
  @Prop() recentValues?: string;

  /** When `true`, the palette stays open after an item is selected. */
  @Prop() keepOpen?: boolean;

  /** Where to move focus when the palette opens. */
  @Prop() initialFocus: 'input' | 'first-item' = 'input';

  /**
   * The keys that open the palette from anywhere on the page: modifiers and one key joined by
   * `+`, as in `"alt+k"`, `"mod+shift+p"` or `"/"`. `mod` is ⌘ on Apple platforms and Ctrl
   * elsewhere; `ctrl`, `meta`, `alt` and `shift` name one key each. `""` turns it off.
   *
   * The default, Alt+K (⌥K on a Mac), keeps the K most palettes use on a modifier nothing else
   * claims: ⌘K / Ctrl+K is the browser's search bar and Storybook's search, Ctrl+Shift+P is
   * Firefox's private window (a page cannot take it back), and no major browser, desktop or
   * Storybook binds Alt+K.
   *
   * It is heard on the document while the palette is in it. In a text field it fires only with
   * Ctrl or ⌘ (or Alt outside Apple platforms, where ⌥ types a character); otherwise the field
   * keeps the key. A key press another handler cancelled, or one while the palette is open,
   * opens nothing. The readable form is the host's `data-shortcut`.
   */
  @Prop() shortcut: string = 'alt+k';

  // --- Class props ---

  /** CSS class(es) on the overlay `<div>`. */
  @Prop() overlayClass?: string;

  /** CSS class(es) on the panel `<div>`. */
  @Prop() panelClass?: string;

  /**
   * CSS class(es) on the composed dialog's body `<div>`, which holds the search, the results and
   * the loading/empty states. It is the `body` part only while this is set; without it the
   * wrapper draws no box and the panel lays them out. With it the body is the box (`flex min-h-0 flex-1 flex-col`, the list
   * scrolling inside).
   */
  @Prop() bodyClass?: string;

  /** CSS class(es) on the input-wrapper `<div>`. */
  @Prop() inputWrapperClass?: string;

  /** CSS class(es) on the `<input>`. */
  @Prop() inputClass?: string;

  /** CSS class(es) on the composed listbox's `<ul role="listbox">`. */
  @Prop() listClass?: string;

  /** CSS class(es) on every result row (`<li role="option">`). */
  @Prop() optionClass?: string;

  /**
   * CSS class(es) on every group heading row. A wrapping
   * `<empty-tortilla-command-palette-group group-class>` sets its own heading's instead.
   */
  @Prop() groupClass?: string;

  /** CSS class(es) on each row's label `<span>`. */
  @Prop() itemLabelClass?: string;

  /** CSS class(es) on each row's description `<span>`. */
  @Prop() itemDescriptionClass?: string;

  /** CSS class(es) on each row's shortcut `<span>`. */
  @Prop() itemShortcutClass?: string;

  /** CSS class(es) on the clear-search `<button>`. */
  @Prop() clearButtonClass?: string;

  /** CSS class(es) on the empty-state `<div>`. */
  @Prop() emptyClass?: string;

  /** CSS class(es) on the loading-state `<div>`. */
  @Prop() loadingClass?: string;

  /**
   * How urgently a screen reader hears the option just selected: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the empty state when nothing matches: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() emptyLive: LiveMode = 'polite';

  // --- Events ---

  /** Fires when the palette opens, however it was opened (never for the state it loads in). */
  @Event({ bubbles: true, composed: true }) emptyTortillaCommandPaletteOpen!: EventEmitter<void>;

  /** Fires when the palette closes, however it was closed, after any exit animation. */
  @Event({ bubbles: true, composed: true }) emptyTortillaCommandPaletteClose!: EventEmitter<void>;

  /** Fires on every search input change (keystroke or clear). Use with `filterMode="none"` for async search. */
  @Event({ bubbles: true, composed: true }) emptyTortillaCommandPaletteSearch!: EventEmitter<{
    value: string;
  }>;

  /** Fires when an item is selected. */
  @Event({ bubbles: true, composed: true }) emptyTortillaCommandPaletteSelect!: EventEmitter<{
    value: string;
    label: string;
    group?: string;
  }>;

  /** Fires when the keyboard highlight moves to a new item. */
  @Event({ bubbles: true, composed: true }) emptyTortillaCommandPaletteHighlight!: EventEmitter<{
    value: string;
    label: string;
  }>;

  // --- Internal state ---

  @State() private _open: boolean = false;
  @State() private _inputText: string = '';
  @State() private _activeIndex: number = -1;
  @State() private _items: ItemData[] = [];
  /** Inside the panel: the result count, the empty state, a selection that keeps it open. */
  private announcer = new Announcer();
  private _announcerEl?: HTMLElement;
  /** The count waiting for typing to pause. */
  private _resultsTimer?: ReturnType<typeof setTimeout>;
  /** Typing paused while `loading`: the count is said once the results are in. */
  private _resultsPending = false;
  /**
   * Outside the panel: a selection that closed it, said `COMMIT_SETTLE_MS` after the close (see
   * "Groups and announcements").
   */
  private closeAnnouncer = new Announcer();
  private _closeAnnouncerEl?: HTMLElement;
  /** What to say once the palette has closed (a selection that closes it). */
  private _pendingAnnounce = '';
  /** The closing selection's message, waiting for focus to have come back. */
  private _closeTimer?: ReturnType<typeof setTimeout>;

  // --- Watchers ---

  @Watch('open')
  onOpenPropChange(val: boolean) {
    // The composed dialog is the source of truth: it re-renders from `_open`, then reports
    // back through its own open/close events, which is where this component's state settles.
    this._open = val;
  }

  @Watch('loading')
  onLoadingChange(loading: boolean) {
    // The results a paused search was waiting for are in: their count now.
    if (!loading && this._resultsPending) this._announceResults();
  }

  @Watch('shortcut')
  onShortcutChange() {
    this._readShortcut();
  }

  @Watch('inputValue')
  onInputValueChange(val: string | undefined) {
    this._inputText = val ?? '';
  }

  /** `recent` is baked into each item's data: set after a command runs, it re-sorts the list. */
  @Watch('recentValues')
  onRecentValuesChange() {
    this._rebuildItems();
  }

  // --- Lifecycle ---

  componentWillLoad() {
    this._id = uniqueId('empty-tortilla-command-palette');
    this._inputId = `${this._id}-input`;
    this._listId = `${this._id}-list`;

    // Normalize mutable prop defaults for mockdoc (Lesson 2026-04-20)
    // Non-mutable props (placeholder, emptyText, filterMode, label, initialFocus) use
    // inline fallbacks at the point of use instead of mutation here.
    if (this.closeOnEscape === undefined) this.closeOnEscape = true;
    if (this.closeOnOverlayClick === undefined) this.closeOnOverlayClick = true;
    if (this.loading === undefined) this.loading = false;
    if (!this._items) this._items = [];

    this._readShortcut();

    const initial = this.defaultOpen !== undefined ? this.defaultOpen : this.open;
    this._open = initial;
    this.open = initial;
    this._inputText = this.defaultInputValue ?? this.inputValue ?? '';
    // The items are read from the children before the first render, so a palette that loads
    // open paints its results at once. Read only after load, one built inside an animation
    // frame painted "No results found" first.
    this._rebuildItems();
  }

  componentDidLoad() {
    this._inputEl = this.host.querySelector<HTMLInputElement>('[data-part="input"]');

    // Again, for an item a framework filled in after it connected: a no-op when nothing changed.
    this._rebuildItems();
    this._wiring.start();
    if (this._open) this._focusWhenShown();
  }

  connectedCallback() {
    if (this._wiring.resume()) this._onChildrenChange();
  }

  disconnectedCallback() {
    this._wiring.stop();
    // reconnect: the wait for the panel to show is spent, not re-armed (the dialog's trap moves
    // focus in on its own after a move). A count still waiting is stale after a move too.
    this._stopFocus?.();
    this._stopFocus = null;
    this._stopResults();
    this.announcer.stop();
    this._stopCloseAnnounce();
  }

  /** Drops a closing selection's message that has not been written yet, and the written ones. */
  private _stopCloseAnnounce() {
    clearTimeout(this._closeTimer);
    this._closeTimer = undefined;
    this.closeAnnouncer.stop();
  }

  /** Drops a count still waiting for typing to pause (or for `loading` to end). */
  private _stopResults() {
    clearTimeout(this._resultsTimer);
    this._resultsTimer = undefined;
    this._resultsPending = false;
  }

  /** A changed search: its result count is said once typing pauses (WCAG 4.1.3). */
  private _scheduleResults() {
    this._stopResults();
    this._resultsTimer = setTimeout(() => {
      this._resultsTimer = undefined;
      // Still fetching: the count is said when `loading` ends.
      if (this.loading) this._resultsPending = true;
      else this._announceResults();
    }, RESULTS_DELAY);
  }

  /** How many results the search left, or the empty state's text when it left none. */
  private _announceResults() {
    this._resultsPending = false;
    if (!this._open) return;
    const count = this._visibleItems.length;
    if (count > 0) {
      const text = formatCount(
        this.resultsLabel ?? RESULTS,
        count,
        resolveLocale(this.host, this.locale),
      );
      if (text) this.announcer.announce(text, this.live);
      return;
    }
    const empty = this.host.querySelector('[data-part="empty"]');
    const text = contentText(empty) || this.emptyText || 'No results found';
    this.announcer.announce(text, this.emptyLive);
  }

  /** Stops the wait for the panel to show (see `_focusWhenShown`). */
  private _stopFocus: (() => void) | null = null;

  /**
   * Focus goes in, to where the dialog's trap would put it (an `[autofocus]` element, else the
   * search input), in the frame the panel first shows. The trap does it two frames after the
   * panel shows, so the palette painted its first frames with no focus and no caret; it then
   * finds focus inside already and leaves it.
   */
  private _focusWhenShown() {
    this._stopFocus?.();
    this._stopFocus = focusWhenReady(
      () => {
        if (!this._open) return false;
        const panel = this.host.querySelector<HTMLElement>('[data-part="panel"]');
        const input = this._inputEl;
        if (!panel || !input || panel.hidden || !isRendered(input)) return null;
        if (panel.contains(document.activeElement)) return false;
        return initialFocusTarget(panel);
      },
      { root: this.host },
    );
  }

  /**
   * Items appended after load (the async-search flow: clear, then append the ranked results)
   * stay direct children of the host — or of a group — until a render relocates them, out of
   * order. Adopted into their carrier span first, in document order, so the list reads them in
   * the order they were added.
   */
  private _onChildrenChange() {
    const isCarrier = (c: HTMLElement) =>
      c.tagName === 'EMPTY-TORTILLA-COMMAND-PALETTE-ITEM' ||
      c.tagName === 'EMPTY-TORTILLA-COMMAND-PALETTE-GROUP';
    adoptStrays(this.host, this._carrierEl, { accept: isCarrier });
    this.host.querySelectorAll('empty-tortilla-command-palette-group').forEach((group) => {
      const span = group.querySelector(
        '[data-empty-tortilla-component-name="command-palette-group"]',
      );
      adoptStrays(group, span, {
        accept: (c) => c.tagName === 'EMPTY-TORTILLA-COMMAND-PALETTE-ITEM',
      });
    });
    this._rebuildItems();
  }

  // --- Opening shortcut ---

  /** `shortcut` as keys, read once per change (`null`: off). */
  private _shortcut: PaletteShortcut | null = null;
  private _apple = false;

  /** Parses `shortcut` and publishes its readable form as `data-shortcut` (none when off). */
  private _readShortcut() {
    this._apple = isApplePlatform();
    // `??`: newSpecPage()'s first pass leaves a non-mutable prop's initializer unapplied.
    this._shortcut = parseShortcut(this.shortcut ?? 'alt+k', this._apple);
    if (this._shortcut)
      this.host.setAttribute('data-shortcut', formatShortcut(this._shortcut, this._apple));
    else this.host.removeAttribute('data-shortcut');
  }

  /**
   * Heard on the document; Stencil adds the listener on connect and removes it on disconnect.
   * It cancels the key press it uses, so a second palette with the same shortcut (and the
   * browser) leaves it alone.
   */
  @Listen('keydown', { target: 'document' })
  onDocumentKeyDown(e: KeyboardEvent) {
    const s = this._shortcut;
    if (!s || e.defaultPrevented || isComposing(e) || !matchesShortcut(e, s)) return;
    const target = (e.composedPath?.()[0] ?? e.target) as EventTarget | null;
    if (isEditableTarget(target) && !worksInFields(s, this._apple)) return;
    e.preventDefault();
    if (this.open) return;
    void this.show();
  }

  // --- Public API ---

  /** Programmatically open the palette (also during its exit animation, which it cancels). */
  @Method()
  async show() {
    this.open = true;
    // Closed by Escape or the backdrop, the composed dialog keeps `open` until its exit
    // animation ends, so the binding sees no change: it is asked directly, and it cancels the
    // close.
    await this.innerDialog()?.show();
  }

  private innerDialog(): (HTMLElement & { show(): Promise<void> }) | null {
    const el = this.host.querySelector<HTMLElement & { show(): Promise<void> }>(
      'empty-tortilla-dialog',
    );
    return el && el.closest('empty-tortilla-command-palette') === this.host ? el : null;
  }

  /** Programmatically close the palette. */
  @Method()
  async hide() {
    this.open = false;
  }

  /** Move focus to the search input. */
  @Method()
  async focusInput() {
    this._inputEl?.focus();
  }

  /** Clear the current search query. */
  @Method()
  async clearSearch() {
    this._clearInput();
  }

  // --- Composed dialog relay ---

  /**
   * Stopped at the child so a consumer listening on this element never sees the dialog's own
   * `emptyTortillaDialogOpen`/`Close`; this component's `emptyTortillaCommandPaletteOpen`/`Close`
   * is emitted in its place.
   */
  // Only the composed dialog's own events: a dialog opened from a result row emits the same
  // names through it, and its close must not close the palette.
  private _handleDialogOpen = (e: CustomEvent<void>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this._open = true;
    this.open = true;
    this._inputText = this.defaultInputValue ?? this.inputValue ?? '';
    this._activeIndex = -1;
    this._pendingAnnounce = '';
    // Opened again before the last close's message was written: the input is what is presented now.
    clearTimeout(this._closeTimer);
    this._closeTimer = undefined;
    this.emptyTortillaCommandPaletteOpen.emit();
    this._focusWhenShown();
    // The dialog itself focuses the first focusable element in the panel, which is the input;
    // `first-item` additionally highlights the first navigable result.
    if ((this.initialFocus || 'input') === 'first-item') {
      requestAnimationFrame(() => {
        const items = this._visibleItems;
        const first = items.find((i) => !i.disabled);
        if (first) {
          this._activeIndex = items.indexOf(first);
          this.emptyTortillaCommandPaletteHighlight.emit({
            value: first.value,
            label: first.label,
          });
        }
      });
    }
  };

  private _handleDialogClose = (e: CustomEvent<void>) => {
    if (!isOwnEvent(e)) return;
    e.stopPropagation();
    this._stopFocus?.();
    this._stopFocus = null;
    this._open = false;
    this.open = false;
    this._inputText = '';
    this._activeIndex = -1;
    this._stopResults();
    // Outside the panel (the render that hides it would swallow a message inside), and once
    // focus is back on the trigger: the reader presents the trigger as focus lands, which drops
    // a message written in that moment; written after, it is queued behind (`COMMIT_SETTLE_MS`).
    if (this._pendingAnnounce) {
      const text = this._pendingAnnounce;
      this._pendingAnnounce = '';
      clearTimeout(this._closeTimer);
      this._closeTimer = setTimeout(() => {
        this._closeTimer = undefined;
        this.closeAnnouncer.announce(text, this.live);
      }, COMMIT_SETTLE_MS);
    }
    this.emptyTortillaCommandPaletteClose.emit();
  };

  // --- Private ---

  private _rebuildItems() {
    const recentSet = new Set(
      (this.recentValues ?? '')
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean),
    );

    const els = Array.from(
      this.host.querySelectorAll<CommandPaletteItemElement>('empty-tortilla-command-palette-item'),
    );

    const newItems: ItemData[] = els.map((el) => {
      const rawKeywords = el.keywords ?? el.getAttribute('keywords') ?? '';
      const value = el.value ?? el.getAttribute('value') ?? '';
      const groupEl = el.closest('empty-tortilla-command-palette-group');
      const shortcut = el.querySelector('[slot="shortcut"]');
      return {
        value,
        label: el.label ?? el.getAttribute('label') ?? ownText(el).trim(),
        description: el.description ?? el.getAttribute('description') ?? undefined,
        keywords: rawKeywords
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean),
        group: el.group ?? el.getAttribute('group') ?? groupLabelOf(groupEl),
        groupClass: groupClassOf(groupEl),
        disabled: el.disabled === true || el.hasAttribute('disabled'),
        recent: recentSet.has(value),
        shortcutEl: shortcut ?? undefined,
        shortcutHtml: shortcut?.outerHTML || undefined,
      };
    });

    // Skip update when items haven't changed — prevents an infinite MutationObserver →
    // Stencil re-render loop where every re-render causes a DOM change that re-fires
    // the observer, which queues another render via a new [] reference, starving rAF.
    if (
      newItems.length === this._items.length &&
      newItems.every((item, i) => {
        const old = this._items[i];
        return (
          item.value === old.value &&
          item.label === old.label &&
          item.description === old.description &&
          item.keywords.join(',') === old.keywords.join(',') &&
          item.group === old.group &&
          item.groupClass === old.groupClass &&
          item.disabled === old.disabled &&
          item.recent === old.recent &&
          item.shortcutHtml === old.shortcutHtml
        );
      })
    ) {
      return;
    }

    this._items = newItems;
  }

  private get _filteredItems(): ItemData[] {
    // Inline fallback, not a component default: newSpecPage()'s first pass doesn't apply a
    // non-mutable @Prop's declared initializer.
    const filterMode = this.filterMode || 'contains';

    if (this._inputText.trim().length < (this.minQueryLength ?? 0)) {
      return this._sortByRecent(this._items);
    }
    if (!this._inputText) return this._sortByRecent(this._items);
    if (filterMode === 'none') return this._sortByRecent(this._items);

    const base = rankByQuery(
      this._items,
      (i) => [i.label, ...i.keywords],
      this._inputText,
      filterMode,
      {
        diacriticInsensitive: this.diacriticInsensitive,
        caseSensitive: this.caseSensitive,
        multiTerm: this.multiTerm,
      },
    );

    // `maxResults` applies after recency sorting, so a recent item is never cut in favour of
    // a better-scored one that was not.
    const sorted = this._sortByRecent(base);
    return this.maxResults != null ? sorted.slice(0, this.maxResults) : sorted;
  }

  private _sortByRecent(items: ItemData[]): ItemData[] {
    if (!this.recentValues) return items;
    return [...items].sort((a, b) => {
      if (a.recent && !b.recent) return -1;
      if (!a.recent && b.recent) return 1;
      return 0;
    });
  }

  private _computeGroups(
    items: ItemData[],
  ): Array<{ label?: string; class?: string; items: ItemData[] }> {
    if (!items.some((i) => i.group)) {
      return [{ items }];
    }
    const groupMap = new Map<string, ItemData[]>();
    const ungrouped: ItemData[] = [];
    for (const item of items) {
      if (item.group) {
        if (!groupMap.has(item.group)) groupMap.set(item.group, []);
        groupMap.get(item.group)?.push(item);
      } else {
        ungrouped.push(item);
      }
    }
    const result: Array<{ label?: string; class?: string; items: ItemData[] }> = [];
    if (ungrouped.length > 0) result.push({ items: ungrouped });
    for (const [label, groupItems] of groupMap.entries()) {
      // The heading's class comes from the wrapping group element, when there is one.
      const cls = groupItems.find((i) => i.groupClass)?.groupClass;
      result.push({ label, class: cls, items: groupItems });
    }
    return result;
  }

  /**
   * The rows the listbox renders — group headings interleaved with options, in display
   * order — and the options alone in that same order. `_activeIndex` indexes the latter, so
   * keyboard movement follows what is on screen: ungrouped items first, then each group.
   */
  private _layout(items: ItemData[]): {
    rows: Array<ListboxOptionData | ListboxHeading>;
    flat: ItemData[];
  } {
    const rows: Array<ListboxOptionData | ListboxHeading> = [];
    const flat: ItemData[] = [];
    for (const group of this._computeGroups(items)) {
      // `wrap`: the options are a named `role="group"` (the APG grouped listbox), so a screen
      // reader hears the group on entry and two same-named options in different groups differ.
      if (group.label)
        rows.push({
          heading: group.label,
          class: group.class ?? this.groupClass,
          wrap: true,
          count: group.items.length,
        });
      for (const item of group.items) {
        rows.push({
          value: item.value,
          label: item.label,
          disabled: item.disabled,
          state: item.recent ? 'recent' : undefined,
        });
        flat.push(item);
      }
    }
    return { rows, flat };
  }

  private get _visibleItems(): ItemData[] {
    return this._layout(this._filteredItems).flat;
  }

  /** Looked up by `_renderOption`, which the listbox calls with only the row data. */
  private _itemsByValue = new Map<string, ItemData>();

  /** The composed listbox names its options `<listId>-option-<index>`. */
  private _activeItemId(): string | undefined {
    return this._activeIndex >= 0 ? `${this._listId}-option-${this._activeIndex}` : undefined;
  }

  private _moveActive(delta: number) {
    const items = this._visibleItems;
    const navigable = items.filter((i) => !i.disabled);
    if (navigable.length === 0) return;

    const currentNavIdx = this._activeIndex >= 0 ? navigable.indexOf(items[this._activeIndex]) : -1;

    let nextNavIdx = currentNavIdx + delta;
    if (nextNavIdx < 0) nextNavIdx = navigable.length - 1;
    if (nextNavIdx >= navigable.length) nextNavIdx = 0;

    const nextItem = navigable[nextNavIdx];
    const nextGlobalIdx = items.indexOf(nextItem);
    // The listbox scrolls the active option into view itself when `activeIndex` changes.
    this._activeIndex = nextGlobalIdx;
    this.emptyTortillaCommandPaletteHighlight.emit({
      value: nextItem.value,
      label: nextItem.label,
    });
  }

  private _selectItem(item: ItemData) {
    if (item.disabled) return;
    const text = fillTemplate(this.selectedAnnouncement ?? '{label} selected', {
      label: item.label,
    });
    this.emptyTortillaCommandPaletteSelect.emit({
      value: item.value,
      label: item.label,
      group: item.group,
    });
    // A selection handler may itself have closed the palette or kept it open.
    if (!this.keepOpen && this.open) {
      // Said once the palette has closed, by the region outside it.
      this._pendingAnnounce = text;
      this.open = false;
    } else {
      // A new entry each time: the same command twice is said twice.
      this.announcer.announce(text, this.live);
      this._inputText = '';
      this._activeIndex = -1;
      this._inputEl?.focus();
    }
  }

  private _clearInput() {
    this._inputText = '';
    this._activeIndex = -1;
    if (this._open) this._scheduleResults();
    this.emptyTortillaCommandPaletteSearch.emit({ value: '' });
    this._inputEl?.focus();
  }

  // --- Handlers ---

  private _handleInputInput = (e: Event) => {
    const val = (e.target as HTMLInputElement).value;
    this._inputText = val;
    this._activeIndex = -1;
    this._scheduleResults();
    this.emptyTortillaCommandPaletteSearch.emit({ value: val });
  };

  private _handleInputKeyDown = (e: KeyboardEvent) => {
    // A composing IME owns Enter (accept a candidate) and the arrows (walk the candidates).
    if (isComposing(e)) return;
    // With a modifier the key is the search field's: Shift+Home selects the typed text,
    // Cmd+ArrowUp moves the caret, Alt+Arrow is the browser's.
    if (hasModifier(e, [])) return;
    const items = this._visibleItems;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this._moveActive(1);
        break;

      case 'ArrowUp':
        e.preventDefault();
        this._moveActive(-1);
        break;

      case 'Home':
        e.preventDefault();
        {
          const navigable = items.filter((i) => !i.disabled);
          if (navigable.length > 0) {
            const first = navigable[0];
            this._activeIndex = items.indexOf(first);
            this.emptyTortillaCommandPaletteHighlight.emit({
              value: first.value,
              label: first.label,
            });
          }
        }
        break;

      case 'End':
        e.preventDefault();
        {
          const navigable = items.filter((i) => !i.disabled);
          if (navigable.length > 0) {
            const last = navigable[navigable.length - 1];
            this._activeIndex = items.indexOf(last);
            this.emptyTortillaCommandPaletteHighlight.emit({
              value: last.value,
              label: last.label,
            });
          }
        }
        break;

      case 'Enter':
        e.preventDefault();
        if (this._activeIndex >= 0 && items[this._activeIndex]) {
          this._selectItem(items[this._activeIndex]);
        }
        break;
    }
  };

  // --- Composed listbox relay ---

  /**
   * A click on an option. The listbox's own change event is stopped here; this component's
   * `emptyTortillaCommandPaletteSelect` is the public one. A palette has no lasting selection, so the
   * click the listbox just recorded as its value is cleared again straight away.
   */
  private _handleListboxChange = (e: CustomEvent<string | string[]>) => {
    e.stopPropagation();
    if (typeof e.detail !== 'string') return;
    const value = e.detail;
    (e.target as HTMLElement & { value?: string }).value = '';
    const item = this._visibleItems.find((i) => i.value === value);
    if (item) this._selectItem(item);
  };

  /** The pointer moved over an option: it becomes the active one, as a hover did before. */
  private _handleListboxActive = (e: CustomEvent<{ index: number }>) => {
    e.stopPropagation();
    this._activeIndex = e.detail.index;
  };

  /**
   * One row's content — label, description, projected shortcut — for the listbox's
   * `renderOption`. The label names the row; the description and the shortcut describe it
   * (`data-option-label` / `data-option-description`), so they never run into the name.
   */
  private _renderOption = (option: ListboxOptionData) => {
    const item = this._itemsByValue.get(option.value);
    if (!item) return option.label;
    return [
      <span data-part="item-label" class={this.itemLabelClass} data-option-label>
        {item.label}
      </span>,
      item.description ? (
        <span
          data-part="item-description"
          class={this.itemDescriptionClass}
          data-option-description
        >
          {item.description}
        </span>
      ) : null,
      item.shortcutEl ? (
        <span
          data-part="item-shortcut"
          class={this.itemShortcutClass}
          data-option-description
          ref={(el) => el && item.shortcutEl && fillWithCopy(el, item.shortcutEl)}
        />
      ) : null,
    ];
  };

  render() {
    const items = this._filteredItems;
    const { rows, flat } = this._layout(items);
    this._itemsByValue = new Map(flat.map((i) => [i.value, i]));
    const label = this.label || 'Command palette';
    const placeholder = this.placeholder || 'Search…';
    const emptyText = this.emptyText || 'No results found';

    return (
      <div data-empty-tortilla-component-name="command-palette" style={{ display: 'contents' }}>
        {/* Hidden default slot for data-carrier items/groups */}
        <span
          aria-hidden="true"
          style={{ display: 'none' }}
          ref={(el) => (this._carrierEl = el as HTMLElement)}
        >
          <slot />
        </span>

        <empty-tortilla-dialog
          open={this._open}
          label={label}
          hideCloseButton
          closeOnEscape={this.closeOnEscape}
          closeOnOverlayClick={this.closeOnOverlayClick}
          disableAnimations={this.disableAnimations}
          overlayClass={this.overlayClass}
          panelClass={this.panelClass}
          bodyClass={this.bodyClass}
          onEmptyTortillaDialogOpen={this._handleDialogOpen}
          onEmptyTortillaDialogClose={this._handleDialogClose}
        >
          <slot name="trigger" />

          {/* Search input */}
          <div data-part="input-wrapper" class={this.inputWrapperClass}>
            <input
              data-part="input"
              id={this._inputId}
              class={this.inputClass}
              type="text"
              role="combobox"
              aria-expanded={this._open ? 'true' : 'false'}
              aria-controls={this._listId}
              aria-activedescendant={this._activeItemId()}
              aria-autocomplete="list"
              placeholder={placeholder}
              value={this._inputText}
              onInput={this._handleInputInput}
              onKeyDown={this._handleInputKeyDown}
            />
            {this._inputText && (
              <button
                data-part="clear-button"
                class={this.clearButtonClass}
                type="button"
                aria-label={this.clearSearchLabel ?? 'Clear search'}
                tabindex={-1}
                onClick={() => this._clearInput()}
              >
                <CloseIcon />
              </button>
            )}
          </div>

          {/* Visually hidden announcer: the result count, the empty state, a selection that
              keeps the palette open (see "Groups and announcements") */}
          <div
            data-part="announcer"
            style={SR_ONLY_STYLE}
            ref={(el) => {
              this._announcerEl = el;
              this.announcer.attach(el);
            }}
          />

          {/* Results: the composed listbox renders the rows (`renderOption` adds the
              description and shortcut); loading and empty states are siblings, since a
              listbox may only contain options and group headings. */}
          <empty-tortilla-listbox
            data-part="list"
            listboxId={this._listId}
            managedFocus={false}
            // No rows while closed: a palette of hundreds of commands builds none of them
            // until it opens.
            options={this.loading || !this._open ? [] : rows}
            activeIndex={this._activeIndex}
            activeIsSelected
            ariaLabel={label}
            busy={this.loading}
            outerClass={this.listClass}
            optionClass={this.optionClass}
            renderOption={this._renderOption}
            onEmptyTortillaListboxChange={this._handleListboxChange}
            onEmptyTortillaListboxActiveChange={this._handleListboxActive}
          />
          {/* Both stay in the DOM and toggle `hidden`: with `shadow: false`, content moved into
              a slot is lost when the element holding that slot is unmounted, so a slot that
              comes and goes would drop the consumer's own loading/empty content. */}
          <div
            data-part="loading"
            class={this.loadingClass}
            role="presentation"
            hidden={!this.loading}
          >
            <slot name="loading">{this.loadingText ?? 'Loading…'}</slot>
          </div>
          {/* Not a live region: shown with its text already in it, it is silent in several
              readers. The announcer says it once typing pauses, at `emptyLive`. */}
          <div data-part="empty" class={this.emptyClass} hidden={this.loading || items.length > 0}>
            <slot name="empty">{emptyText}</slot>
          </div>
        </empty-tortilla-dialog>

        {/* Outside the panel: a selection that closes the palette is said once it has closed
            (inside, the render that hides the panel would swallow it). */}
        <div
          data-part="close-announcer"
          style={SR_ONLY_STYLE}
          ref={(el) => {
            this._closeAnnouncerEl = el;
            this.closeAnnouncer.attach(el);
          }}
        />
      </div>
    );
  }
}
