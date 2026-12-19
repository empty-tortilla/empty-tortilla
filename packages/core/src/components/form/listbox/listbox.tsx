import {
  AttrDeserialize,
  Component,
  Element,
  Listen,
  Event,
  EventEmitter,
  Prop,
  State,
  Watch,
  h,
  forceUpdate,
} from '@stencil/core';
import { createWindow, type VirtualWindow, type WindowState } from '../../../utils/virtualize';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import {
  adoptHostAria,
  booleanAttribute,
  commitChange,
  controlState,
  formControl,
} from '../../../utils/form-control';
import { toList } from '../../../utils/prop-value';
import { inOptionOrder } from './option-order';
import { inlineArrowKeys } from '../../../utils/direction';
import { uniqueId } from '../../../utils/id';
import { hasModifier } from '../../../utils/keys';
import { createTypeahead, isTypeaheadKey } from '../../../utils/typeahead';

/** One option given as data (the `options` prop) rather than as a slotted child. */
export interface ListboxOptionData {
  value: string;
  label: string;
  disabled?: boolean;
  /** An extra `data-state` token for the row when it is neither selected nor active (`recent`, say). */
  state?: string;
}

/** A non-selectable heading row between groups of options, in the `options` prop. */
export interface ListboxHeading {
  heading: string;
  /** CSS class(es) on the heading row. */
  class?: string;
  /** CSS class(es) on the heading text `<span>` (`group-label` part). */
  labelClass?: string;
  /**
   * Wrap the options that follow, up to the next heading, in a `<ul role="group">` labelled by
   * the heading — the APG grouped listbox, so a screen reader names the group on entry. The
   * heading row then contains the group (`group` part) with the options inside its
   * `group-options` part. Ignored while `virtualize` is on (rows stay flat).
   */
  wrap?: boolean;
  /**
   * With `wrap`: how many of the options that follow the group holds; the options after them
   * are ungrouped again until the next heading. Unset, the group runs to the next heading —
   * set it when loose options follow a group, as an `<option>` after an `<optgroup>` does.
   */
  count?: number;
}

interface OptionData {
  value: string;
  label: string;
  disabled: boolean;
  /** The slotted element, when the option came from a child; absent for data-driven options. */
  el?: HTMLElement;
  state?: string;
  data?: ListboxOptionData;
}

interface ListboxOptionElement extends HTMLElement {
  value?: string;
  label?: string;
  disabled?: boolean;
}

/**
 * Structural, on every list and row the listbox draws: no `::marker`. A list marker is chrome a
 * listbox has no use for, and browsers expose it as text of the item (see "Option names").
 */
const NO_MARKER = { listStyle: 'none' };

/**
 * `empty-tortilla-listbox` — headless listbox. Single-select by
 * default; set `multiple` for multi-select (see "Keyboard" below).
 *
 * Use with `empty-tortilla-listbox-option` children:
 * ```html
 * <empty-tortilla-listbox aria-label="Favourite fruit" value="apple">
 *   <empty-tortilla-listbox-option value="apple" label="Apple"></empty-tortilla-listbox-option>
 *   <empty-tortilla-listbox-option value="banana" label="Banana"></empty-tortilla-listbox-option>
 * </empty-tortilla-listbox>
 * ```
 *
 * Distinct from `empty-tortilla-combobox`'s internal listbox: this is the
 * always-visible ARIA `listbox` widget on its own (`role="listbox"` on the
 * root, `role="option"` per child), not a popup attached to a text input.
 * `empty-tortilla-combobox-option` elements are hidden data-carriers the
 * combobox re-renders itself; `empty-tortilla-listbox-option` elements
 * render their own real, visible `<li>` — the parent only *coordinates*
 * them (active/selected state, ids) rather than owning their markup,
 * following the same external-attribute-write technique
 * `empty-tortilla-toggle-group` uses for its real button children.
 *
 * ## Keyboard
 * Single-select mode (default) follows the APG "selection follows focus"
 * pattern (like a native `<select size>`): `ArrowUp`/`ArrowDown` move the
 * active option *and* select it immediately; `Home`/`End` jump to the
 * first/last enabled option; typing jumps to the next option whose label
 * starts with the typed text (standard type-ahead, resets after a short
 * pause; the same letter again cycles through the options starting with it).
 * `Enter`/`Space` re-confirm the active option (a no-op in this
 * model, included for consumers coming from a "confirm" mental model).
 * `PageUp`/`PageDown` jump to the first/last enabled option too, as `Home`/`End` do (the
 * Headless UI and `empty-tortilla-combobox` reading).
 * These keys act only unmodified (or with `Shift` for a range, and `Ctrl+Shift+Home`/`End`
 * in `multiple` mode): Alt, Ctrl or Meta with an arrow is the browser's (Alt+ArrowLeft is Back).
 *
 * Set `selectionFollowsFocus={false}` to opt single-select mode out of that:
 * cursor movement then only moves the active option (no commit, no
 * `emptyTortillaListboxChange`), and `Enter`/`Space`/click become the only way to
 * select — the right model whenever selecting an option *does* something
 * beyond selecting it (`empty-tortilla-cascader`'s columns, where selecting
 * a branch navigates into it).
 *
 * `multiple` mode follows the APG multi-selectable listbox pattern instead:
 * focus and selection are independent. `ArrowUp`/`ArrowDown`/`Home`/`End`/
 * type-ahead only move the active option; they never change what's
 * selected. `Enter`/`Space`, or a click, toggle the active/clicked option's
 * membership in `value` without affecting any other option's selection.
 * Ranges: `Shift`+click, `Shift`+`ArrowUp`/`ArrowDown`/`Home`/`End` and
 * `Shift`+`Space`/`Enter` select every enabled option between the *anchor* —
 * the option last clicked, toggled or arrowed to without `Shift` — and the
 * target, replacing the range the previous `Shift` gesture selected from that
 * anchor (so `Shift`+`ArrowUp` after `Shift`+`ArrowDown` shrinks the range
 * again) while leaving selections made elsewhere alone. `Ctrl`/`⌘`+`A` selects
 * every enabled option, and clears the selection when every enabled option is
 * already selected (by `Ctrl`+`A` or by hand). A `Shift`+click never selects the
 * options' text. Ranges work over data-driven and slotted options alike, and
 * over the options a `virtualize`d list has not rendered.
 *
 * ## Orientation and grid layout
 * `orientation="horizontal"` lays the options out along the inline axis: `ArrowLeft`/`ArrowRight`
 * (swapped under RTL) move the cursor, `ArrowUp`/`ArrowDown` are left to the page, and the list
 * says `aria-orientation="horizontal"`. `layout="grid"` is for options laid out in rows and
 * columns (a card or swatch picker): the inline arrows step one option, `ArrowUp`/`ArrowDown`
 * one row — `columns` options, or as many as the stylesheet put on the first row when
 * `columns` is unset — skipping disabled options in the same column. The roles stay
 * `listbox`/`option`, as React Aria's grid-layout ListBox keeps them. The layout itself is the
 * stylesheet's: style the list through `[data-orientation]` / `[data-layout="grid"]`. Neither
 * applies while `virtualize` is on, which lays rows out vertically.
 *
 * ## Value and form
 * `value` is the selected option's value, or with `multiple` an array of values (in HTML a
 * comma list: `value="apple,pear"`). A pick writes it and fires `emptyTortillaListboxChange`
 * with the new value; it is cancelable, and `preventDefault()` puts the old one back. Setting
 * `value` from script fires nothing. `defaultValue` is the start value when `value` is unset.
 * With `multiple` the values run in option order, as a native `<select multiple>` lists its
 * selection, whatever order they were picked in: a pick, a reset, a restore, `defaultValue`,
 * the Change detail and the form entries all keep it.
 *
 * With a `name` the listbox is a form control: it submits one entry per selected value (nothing
 * when none is), follows `form="id"`, returns to `defaultValue` (else the value it loaded with)
 * on a form reset, is restored by the browser and is disabled by a `<fieldset disabled>`.
 * `required` makes an empty selection invalid (`valueMissing`, with `requiredMessage`); the host
 * has `checkValidity()`, `reportValidity()`, `validity` and `validationMessage`. Without a
 * `name` it is a widget its owner drives (a select's or a combobox's popup): it submits nothing,
 * and a form reset or restore leaves it to that owner.
 *
 * ## Data-driven options and external focus
 * A composing component that already holds its options as data — a combobox filtering a list,
 * a command palette ranking it — passes them through `options` (with `{ heading }` rows for
 * group headings) and the listbox renders the `<li role="option">`s itself, with
 * `renderOption` for anything richer than a label. Such an owner keeps DOM focus in its own
 * input and merely *points* at the active option, so it sets `managedFocus={false}`: the
 * listbox then takes no `tabindex`, handles no keys, and follows the owner's `activeIndex`
 * (announcing hover through `emptyTortillaListboxActiveChange`) — the owner puts
 * `aria-activedescendant="<listboxId>-option-<index>"` on its input. Clicking an option still
 * reports through `emptyTortillaListboxChange`. A combobox popup also sets `activeIsSelected`, so
 * `aria-selected="true"` marks the option `aria-activedescendant` names (the APG combobox
 * examples) while `data-state` still tells `active` from `selected`.
 *
 * ## Options are focusable, never Tab stops
 * Every option carries `tabindex="-1"`. The keyboard model does not use it: the list (or its
 * owner's input) keeps DOM focus and names the active option with `aria-activedescendant`, and
 * Tab still meets one stop. It is there for what does not arrive by key. Chrome leaves an
 * option that cannot take focus out of the tree it gives Android, so TalkBack read "list box"
 * and then the end of the page; a focusable option is read, and reached by swipe, like any
 * other item. A reader's activation of an option (TalkBack's double-tap, a desktop reader's
 * click from its reading cursor) focuses the option first and clicks it second. So focus
 * landing on an option is handed straight on: a list that manages focus takes it itself, with
 * the cursor on that option (nothing is selected; the click that follows selects), and a list
 * driven by an owner (`managedFocus={false}`) gives it back to the element that controls it
 * (`aria-controls`), reporting the option through `emptyTortillaListboxActiveChange` as a
 * hover does. Focus never rests on an option, the arrow keys never start from one, and a
 * pointer press ends on the list as it always did (a task after the press rather than within
 * it, so a native drag starting from the option is not cancelled).
 * An owner that closes on its input's blur ignores this one hand-over (`utils/option-focus`).
 *
 * ## Option names
 * An option is named from its content. Content that is more than its label — a description, a
 * shortcut, an avatar — and the list marker a bare `<ul>` draws run into that name
 * ("• Ada LovelaceMathematician"). So a row that `renderOption` draws marks its label part
 * `data-option-label` and its secondary parts `data-option-description`, and the listbox names
 * the row from the label (`aria-labelledby`) and describes it with the rest
 * (`aria-describedby`): "Ada Lovelace", then "Mathematician", in every screen reader, since
 * naming by reference is the accessible-name computation's first rule. A slotted
 * `empty-tortilla-listbox-option` takes `ariaLabelledby` / `ariaDescribedby` for the same.
 *
 * No list marker. The listbox's `<ul>`s and every `<li>` it draws (options, headings, the
 * virtual spacers), and each `empty-tortilla-listbox-option`'s `<li>`, carry an inline
 * `list-style: none`: a structural style, like a dialog's `display: none`, not a look. A
 * `::marker` means nothing in a listbox, and Chromium, Firefox and WebKit all expose it as
 * text at the start of the item. Readers that speak an option by its name (NVDA, JAWS,
 * VoiceOver, TalkBack) never needed it gone, but Orca speaks a list item by its own text line
 * when it has one and by its name only when it has none: with the label in its own element (an
 * id for `aria-labelledby`), the line held only the marker, and Orca read "• " where the name
 * belonged. Without a marker the line holds no text and every reader reads the name, then the
 * description. Naming by reference stays (rather than naming from content with the
 * description moved out some other way): `aria-labelledby` / `aria-describedby` are the
 * name and description sources with the widest support, and they keep a marked-up label (a
 * highlighted match, an avatar beside it) one name. A consumer who wants markers back styles
 * the list with `!important`; Tailwind's preflight already sets `list-style: none`.
 *
 * ## Slots
 * - (default) — `empty-tortilla-listbox-option` elements (ignored when `options` is given)
 *
 * ## Styling
 * - **Tailwind**: use `outerClass` on the listbox; `optionClass` on each option
 * - **CSS**: target `[data-empty-tortilla-component-name="listbox"]` for the listbox itself; each
 *   slotted option is its own `empty-tortilla-listbox-option` component, whose `<li>` is
 *   `[data-empty-tortilla-component-name="listbox-option"]`; an option rendered from `options`
 *   is `[data-part="option"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="listbox-option"][data-state~="selected"]`,
 *   `[data-state~="active"]`, `[data-state="disabled"]`, `[data-state="default"]` — `data-state`
 *   can hold two space-separated tokens at once (`"selected active"`, when the keyboard-active
 *   option is also selected), so match a single token with the `~=` "contains word" operator
 *   (e.g. `[data-state~="active"]`) rather than `[data-state="active"]`, which would miss it.
 *
 * The outer element (the `<ul role="listbox">` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="listbox"]` or the `empty-tortilla-listbox` tag.
 * Slotted options are their own `empty-tortilla-listbox-option` components one level deeper.
 * @part option - Each `<li role="option">` rendered from the `options` prop
 * @part group - A heading row `<li role="presentation">` from a `{ heading }` entry in `options`
 * @part group-label - The heading text `<span>`
 * @part group-options - The `<ul role="group">` around a `{ heading, wrap: true }` group's options
 */
@Component({
  tag: 'empty-tortilla-listbox',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaListbox {
  @Element() host!: HTMLElement;

  /** The value the listbox loaded with: the reset target when there is no `defaultValue`. */
  private loadedValue?: string | string[] | null;
  private loaded = false;

  private fc = formControl({
    name: () => this.name,
    // Without a name the listbox is its owner's widget and submits nothing (see the class doc).
    value: () => (this.name ? this.selectedValues() : null),
    anchor: () => this._rootEl,
    validity: () =>
      this.required && this.selectedValues().length === 0
        ? {
            flags: { valueMissing: true },
            message: this.requiredMessage ?? 'Select an option',
          }
        : undefined,
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: (entries) => {
      if (!this.name) return;
      this.value = this.multiple ? this.ordered(entries) : (entries[0] ?? null);
    },
  });

  private _id!: string;
  /** The rendered `role="listbox"` element. */
  private _rootEl?: HTMLElement;

  /**
   * The option observer; re-attached after a DOM move. An option appended to the host after
   * load is adopted into the list first, so it is read — and reached by End — in the order it
   * was added rather than wherever a later render relocates it.
   */
  private _wiring = whileConnected(() =>
    observeChildren(
      this.host,
      () => {
        // Data-driven rows are this listbox's own render: re-reading them on every render
        // would render again (and again, until the DOM settles).
        if (this.options) return;
        adoptStrays(this.host, this._rootEl);
        this._rebuildOptions();
      },
      { subtree: true, attributeFilter: ['value', 'label', 'disabled'] },
    ),
  );
  private _typeahead = createTypeahead();

  // --- Props ---

  /**
   * The selected value, or with `multiple` an array of values in option order (in HTML a comma
   * list). A pick writes it; setting it fires no event.
   */
  @Prop({ mutable: true }) value?: string | string[] | null;

  /**
   * The start value when `value` is unset, and what a form reset returns to. With `multiple`
   * it is taken in option order.
   */
  @Prop() defaultValue?: string | string[];

  /**
   * Enables multi-select mode: selection is independent of focus (click/`Enter`/`Space`
   * toggle an option's own membership; arrow keys only move the active option). See the
   * "Keyboard" section above. `value` is then an array.
   */
  @Prop() multiple: boolean = false;

  /** The name the selection submits under. Works as an attribute or a property. */
  @Prop() name?: string;

  /** An empty selection is invalid (`valueMissing`). */
  @Prop() required?: boolean;

  /** The message for an empty `required` listbox. */
  @Prop() requiredMessage: string = 'Select an option';

  /**
   * Single-select only: whether moving the cursor (arrow keys, `Home`/`End`, type-ahead)
   * also commits the newly-focused option — the WAI-ARIA APG's "selection follows focus"
   * model, and the default here.
   *
   * Set `false` when selecting an option does something *beyond* selecting it, so that
   * merely arrowing over an option can't trigger that side effect: the cursor moves and
   * `aria-activedescendant`/`data-state` follow it, but nothing is committed and no
   * `emptyTortillaListboxChange` fires until `Enter`/`Space`/click. `empty-tortilla-cascader`
   * composes columns this way — there, "selecting" a branch navigates into it, so
   * selection-following-focus would make arrowing down a column impossible.
   *
   * Ignored in `multiple` mode, which always keeps focus and selection independent.
   */
  @Prop() selectionFollowsFocus: boolean = true;

  /**
   * Axis the options run along, deciding which arrow keys move the cursor: `vertical`
   * (`ArrowUp`/`ArrowDown`) or `horizontal` (`ArrowLeft`/`ArrowRight`, swapped under RTL).
   * Ignored with `layout="grid"`, where both pairs move. See the class doc.
   */
  @Prop() orientation: 'vertical' | 'horizontal' = 'vertical';

  /**
   * `grid` for options laid out in rows and columns: the inline arrows step one option,
   * `ArrowUp`/`ArrowDown` one row. See the class doc.
   */
  @Prop() layout: 'list' | 'grid' = 'list';

  /**
   * `layout="grid"`: options per row, for `ArrowUp`/`ArrowDown`. Unset, it is measured from the
   * rendered options (how many share the first row), so a responsive grid keeps working.
   */
  @Prop() columns?: number;

  /** Disables the whole listbox (all options, removes it from the tab order). */
  @Prop({ reflect: true }) disabled?: boolean;
  /**
   * Locks the value without switching the control off: it stays focusable, tabbable
   * and selectable, and is announced read-only rather than disabled. Inherited from
   * an ancestor `empty-tortilla-fieldset` with `readonly` set.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /**
   * Options as data, rendered by the listbox itself — instead of slotted
   * `empty-tortilla-listbox-option` children. `{ heading }` entries render as non-selectable
   * group headings. See the class doc.
   */
  @Prop() options?: Array<ListboxOptionData | ListboxHeading>;

  /**
   * Custom content for a data-driven option; defaults to its label. Mark the part that names
   * the option `data-option-label` and the parts that describe it `data-option-description`:
   * the row is then named by that part alone (`aria-labelledby`) and described by the others
   * (`aria-describedby`), so a description, a shortcut or a list marker never runs into the
   * name ("Ada LovelaceMathematician", "• Ada Lovelace"). See "Option names" in the class doc.
   */
  @Prop() renderOption?: (option: ListboxOptionData, index: number) => unknown;

  /**
   * `true` (the default): the listbox is focusable and handles its own keys. `false`: an owner
   * that keeps focus elsewhere drives it through `activeIndex` — no `tabindex`, no key handling,
   * no `aria-activedescendant` of its own. See the class doc.
   */
  @Prop() managedFocus: boolean = true;

  /** `attr="false"` turns each of these off, as on any other component (`booleanAttribute`). */
  @AttrDeserialize('selectionFollowsFocus')
  @AttrDeserialize('managedFocus')
  readBooleanAttribute(value: string | null): boolean {
    return booleanAttribute(value);
  }

  /** The active (cursor) option index, for an owner driving the listbox with `managedFocus={false}`. */
  @Prop() activeIndex?: number;

  /**
   * Single-select, for an owner's popup (a combobox): `aria-selected="true"` goes on the active
   * option — the one the owner's `aria-activedescendant` names — rather than on `value`'s, as the
   * APG combobox listbox examples do (VoiceOver reads the active option by it). `data-state` is
   * unchanged (`active`, `selected`, `selected active`), so styling still tells the two apart.
   * Ignored with `multiple`, whose `aria-selected` is the selection.
   */
  @Prop() activeIsSelected: boolean = false;

  /** Seeds the `<ul>`'s id (and its options' ids, `<listboxId>-option-<index>`) so an owner can reference them. */
  @Prop() listboxId?: string;

  /**
   * Accessible name for the listbox, when no label references it. A host `aria-label` moves
   * here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the listbox. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /**
   * Id(s) of the element(s) that describe the listbox (its `<ul role="listbox">`), rendered on it.
   * A host `aria-describedby` lands here, as does the helper and error an `empty-tortilla-field`
   * around it forwards.
   */
  @Prop() ariaDescribedby?: string;

  /**
   * Marks the list as loading (`aria-busy="true"`), for an owner that fetches its options
   * asynchronously — `empty-tortilla-command-palette` while a search is in flight.
   */
  @Prop() busy?: boolean;

  // --- Virtualisation (data mode) ---

  /**
   * With `options`: render only the rows in view of the scrolling box (the `<ul>` when the
   * stylesheet gives it a height and `overflow: auto`, else the host), `spacer` rows keeping the
   * scroll length, `aria-setsize`/`aria-posinset` on every option so the set stays whole for
   * assistive technology; the active option is always rendered so `aria-activedescendant`
   * resolves.
   */
  @Prop() virtualize: boolean = false;

  /** Estimated option height in px before a row is measured. */
  @Prop() optionHeight: number = 36;

  /** Rows rendered beyond each edge of the view. */
  @Prop() overscan: number = 6;

  // --- Class props ---

  /** CSS class(es) on the outer `<ul>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on every option's `<li>` (in place of each slotted option's own `itemClass`). */
  @Prop() optionClass?: string;

  // --- Events ---

  /**
   * Fires when the user changes the selection, with the new `value`: a string, or with
   * `multiple` the array, in option order. Cancelable: `preventDefault()` puts the previous
   * value back.
   */
  @Event({ cancelable: true }) emptyTortillaListboxChange!: EventEmitter<string | string[]>;

  /**
   * `managedFocus={false}` only: the pointer moved over an option, or a screen reader put
   * focus on it (the listbox hands that focus back to the owner's input), so the owner may
   * make it the active one.
   */
  @Event() emptyTortillaListboxActiveChange!: EventEmitter<{ index: number }>;

  // --- Internal state ---

  @State() private _activeIndex = -1;
  @State() private _options: OptionData[] = [];
  /**
   * `multiple`: the option a `Shift` range extends from, and the selection as it stood before
   * the first `Shift` gesture from that anchor — the range is always laid over that base.
   */
  private _anchorIndex = -1;
  private _rangeBase?: string[];

  // --- Watchers ---

  @Watch('value')
  @Watch('multiple')
  @Watch('activeIsSelected')
  onValueChange() {
    this._selectedCache = undefined;
    this.syncOptions();
    // The form reads the new value at once, not after the next render.
    this.fc.sync();
  }

  @Watch('optionClass')
  onOptionClassChange() {
    this.syncOptions();
  }

  /**
   * The selected values as a list: `value` in single mode is a list of one (none when unset);
   * with `multiple` in option order, whatever order a script wrote them in.
   */
  private selectedValues(): string[] {
    const v = this.value;
    if (this.multiple) return this.ordered(v);
    if (Array.isArray(v)) return v.length ? [String(v[0])] : [];
    return v === undefined || v === null ? [] : [v];
  }

  /** `multiple`: a value (an array, a comma list) as the list it selects, in option order. */
  private ordered(v: unknown): string[] {
    return inOptionOrder(toList(v), this._options ?? []);
  }

  /** The selected values as a set, built once per value (a membership test per option). */
  private _selectedCache?: { value: unknown; multiple: boolean; set: Set<string> };

  private selectedSet(): Set<string> {
    const c = this._selectedCache;
    if (c && c.value === this.value && c.multiple === !!this.multiple) return c.set;
    const set = new Set(this.selectedValues());
    this._selectedCache = { value: this.value, multiple: !!this.multiple, set };
    return set;
  }

  /** The single-mode value, as a string (`undefined` when nothing is selected). */
  private get single(): string | undefined {
    return this.multiple ? undefined : this.selectedValues()[0];
  }

  @Watch('options')
  onOptionsChange() {
    this._rebuildOptions();
  }

  @Watch('activeIndex')
  onActiveIndexChange(next: number | undefined) {
    if (this.managedFocus !== false) return;
    this._activeIndex = next ?? -1;
    this.syncOptions();
    this.scrollActiveIntoView();
  }

  private scrollActiveIntoView() {
    if (this._activeIndex < 0) return;
    if (this.virtualize && this._vwin) {
      // Windowed: scroll the box to the row, recompute the window now so the option exists,
      // and finish with the element's own scrollIntoView once it has rendered.
      const row = this.rowIndexOfOption(this._activeIndex);
      if (row >= 0) {
        this._vwin.scrollToIndex(row, 'nearest');
        this._vwin.refresh();
        this._pendingActiveScroll = true;
        forceUpdate(this);
        return;
      }
    }
    const li = this.host.querySelector<HTMLElement>(`[id="${this.optionId(this._activeIndex)}"]`);
    li?.scrollIntoView?.({ block: 'nearest' });
  }

  private _pendingActiveScroll = false;

  // --- Virtualisation ---

  private _vwin?: VirtualWindow;
  private _scrollEl?: HTMLElement;

  /** The row (heading or option) at which option `i` sits in `options`. */
  private rowIndexOfOption(i: number): number {
    const rows = this.options ?? [];
    let seen = -1;
    for (let r = 0; r < rows.length; r += 1) {
      if (!('heading' in rows[r])) {
        seen += 1;
        if (seen === i) return r;
      }
    }
    return -1;
  }

  private windowState(): WindowState {
    const count = (this.options ?? []).length;
    return this._vwin?.state ?? { start: 0, end: count, padStart: 0, padEnd: 0 };
  }

  private ensureWindow() {
    if (!this.virtualize || !this.options) return;
    if (!this._vwin) {
      this._vwin = createWindow({
        count: this.options.length,
        estimate: this.optionHeight ?? 36,
        overscan: this.overscan ?? 6,
        pinned: () => {
          const row = this.rowIndexOfOption(this._activeIndex);
          return row >= 0 ? [row] : [];
        },
        onChange: () => forceUpdate(this),
      });
    }
    if (!this._scrollEl) {
      const ul = this.host.querySelector<HTMLElement>('ul');
      const scrolls = (el: HTMLElement | null) => {
        if (!el || typeof getComputedStyle !== 'function') return false;
        const o = getComputedStyle(el).overflowY;
        return o === 'auto' || o === 'scroll';
      };
      const el = scrolls(ul) ? ul : scrolls(this.host) ? this.host : ul;
      if (el) {
        this._scrollEl = el;
        this._vwin.update({ scrollEl: el });
      }
    }
  }

  private dropWindow() {
    this._vwin?.destroy();
    this._vwin = undefined;
    this._scrollEl = undefined;
  }

  @Watch('virtualize')
  onVirtualizeChange(on: boolean) {
    if (!on) this.dropWindow();
  }

  @Watch('optionHeight')
  @Watch('overscan')
  onWindowConfigChange() {
    this._vwin?.update({ estimate: this.optionHeight ?? 36, overscan: this.overscan ?? 6 });
  }

  // --- Lifecycle ---

  componentWillLoad() {
    this._id = this.listboxId ?? this._id ?? uniqueId('empty-tortilla-listbox');
    // Initialize before any prop set below can trigger a watcher that reads it.
    if (!this._options) this._options = [];
    if (this.managedFocus === false && this.activeIndex !== undefined) {
      this._activeIndex = this.activeIndex;
    }
    if (!this.loaded) {
      this.loaded = true;
      // The options first, slotted ones too: a `multiple` `defaultValue` is taken in their order.
      this._rebuildOptions();
      if ((this.value === undefined || this.value === null) && this.defaultValue !== undefined) {
        this.value = this.multiple
          ? this.ordered(this.defaultValue)
          : Array.isArray(this.defaultValue)
            ? [...this.defaultValue]
            : this.defaultValue;
      }
      // A multiple selection starts as a list, empty when nothing seeds it.
      if (this.multiple && (this.value === undefined || this.value === null)) this.value = [];
      this.loadedValue = Array.isArray(this.value) ? [...this.value] : this.value;
    }
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
    // Data-driven options are known before the first render; slotted ones are read on load.
    if (this.options) this._rebuildOptions();
  }

  /**
   * Back to `defaultValue` (else the loaded value), with a `name` only: a nameless listbox is
   * its owner's to reset. A reset is not an edit, but a bound model must hear it: Change fires
   * when the value changed, and cannot be prevented.
   */
  formResetCallback() {
    if (!this.name) return;
    const next = this.defaultValue ?? this.loadedValue;
    const before = this.selectedValues();
    this.value = this.multiple
      ? this.ordered(next)
      : Array.isArray(next)
        ? [...next]
        : (next ?? null);
    const after = this.selectedValues();
    if (before.length === after.length && before.every((v, i) => v === after[i])) return;
    (this.emptyTortillaListboxChange as EventEmitter<string | string[] | null>).emit(
      this.multiple ? after : (after[0] ?? null),
    );
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  componentDidLoad() {
    this._rebuildOptions();
    this._wiring.start();
  }

  connectedCallback() {
    this.fc.connect(this.host);
    // Options added while the element was detached (or after a move) are read again.
    if (this._wiring.resume()) this._rebuildOptions();
  }

  componentDidRender() {
    this.fc.sync();
    this.syncOptions();
    this.syncWindow();
    this.linkOptionParts();
    if (this._pendingActiveScroll) {
      this._pendingActiveScroll = false;
      const li = this.host.querySelector<HTMLElement>(`[id="${this.optionId(this._activeIndex)}"]`);
      li?.scrollIntoView?.({ block: 'nearest' });
    }
  }

  /**
   * After a render: each `renderOption` row is named by its `[data-option-label]` part and
   * described by its `[data-option-description]` parts, in order. The ids follow the row's
   * own (which follows its index), so they are rewritten every time: a row that moved to
   * another index never leaves a stale id behind for a neighbour to collide with.
   */
  private linkOptionParts() {
    if (!this.options || !this.renderOption || !this._rootEl) return;
    const rows = Array.from(this._rootEl.querySelectorAll<HTMLElement>('[data-part="option"]'));
    for (const li of rows) {
      if (!li.id) continue;
      const own = (el: Element) => el.closest('[data-part="option"]') === li;
      const label = Array.from(li.querySelectorAll<HTMLElement>('[data-option-label]')).find(own);
      if (label) {
        label.id = `${li.id}-label`;
        if (li.getAttribute('aria-labelledby') !== label.id)
          li.setAttribute('aria-labelledby', label.id);
      } else li.removeAttribute('aria-labelledby');
      const ids = Array.from(li.querySelectorAll<HTMLElement>('[data-option-description]'))
        .filter(own)
        .map((el, n) => (el.id = `${li.id}-description${n ? `-${n + 1}` : ''}`));
      if (ids.length) {
        const value = ids.join(' ');
        if (li.getAttribute('aria-describedby') !== value)
          li.setAttribute('aria-describedby', value);
      } else li.removeAttribute('aria-describedby');
    }
  }

  /** After a render: the window learns the row count, the scroll box, and each row's height. */
  private syncWindow() {
    if (!this.virtualize || !this.options) return;
    this.ensureWindow();
    const win = this._vwin;
    if (!win) return;
    win.update({ count: this.options.length });
    this.host
      .querySelectorAll<HTMLElement>('[data-part="option"], [data-part="group"]')
      .forEach((li) => {
        const rows = this.options ?? [];
        const idx =
          li.getAttribute('data-part') === 'option'
            ? this.rowIndexOfOption(Number(li.getAttribute('data-index')))
            : rows.findIndex(
                (r) => 'heading' in r && `heading-${r.heading}` === li.getAttribute('data-key'),
              );
        if (idx >= 0) win.measure(idx, li);
      });
  }

  /** An option's value/label/disabled changed as a property — see `listbox-option`. */
  @Listen('emptyTortillaListboxOptionChange')
  onOptionPropChange(e: Event) {
    e.stopPropagation();
    if (this.options) return;
    this._rebuildOptions();
    this.syncOptions();
  }

  disconnectedCallback() {
    this.fc.disconnect();
    this._wiring.stop();
    this._typeahead.clear();
    this.dropWindow();
  }

  // --- Private: option discovery ---

  private optionId(index: number): string {
    return `${this._id}-option-${index}`;
  }

  private _rebuildOptions() {
    let next: OptionData[];
    if (this.options) {
      next = this.options
        .filter((row): row is ListboxOptionData => !('heading' in row))
        .map((data) => ({
          value: data.value,
          label: data.label,
          disabled: !!data.disabled,
          state: data.state,
          data,
        }));
    } else {
      const els = Array.from(
        this.host.querySelectorAll<ListboxOptionElement>('empty-tortilla-listbox-option'),
      );
      next = els.map((el) => ({
        value: el.value ?? el.getAttribute('value') ?? '',
        label: el.label ?? el.getAttribute('label') ?? el.textContent?.trim() ?? '',
        disabled: el.disabled === true || el.hasAttribute('disabled'),
        el,
      }));
    }
    // An unchanged registry is not a new state: the options' own renders (each slotted option
    // rendering its `<li>`) reach the observer too, and a new array would render again.
    const prev = this._options ?? [];
    const same =
      prev.length === next.length &&
      next.every(
        (o, i) =>
          o.value === prev[i].value &&
          o.label === prev[i].label &&
          o.disabled === prev[i].disabled &&
          o.el === prev[i].el &&
          o.state === prev[i].state &&
          o.data === prev[i].data,
      );
    if (!same) this._options = next;
    if (this.managedFocus === false) {
      this._activeIndex = this.activeIndex ?? -1;
    }

    if (this.managedFocus === false) {
      // The owner's cursor, not the selection, is the active option.
    } else if (this.multiple) {
      const selected = this.selectedSet();
      if (this._activeIndex === -1 && selected.size) {
        const idx = this._options.findIndex((o) => selected.has(o.value));
        if (idx !== -1) this._activeIndex = idx;
      }
    } else if (this.single !== undefined) {
      const idx = this._options.findIndex((o) => o.value === this.single);
      if (idx !== -1) this._activeIndex = idx;
    }

    if (this.managedFocus !== false) {
      // The list shrank (or the cursor's option was disabled): `aria-activedescendant` must not
      // go on naming an option that is gone. Back to the selection, or to no cursor at all.
      const stale = (i: number) => i >= this._options.length || !!this._options[i]?.disabled;
      if (stale(this._activeIndex)) this._activeIndex = this.selectedIndex();
      if (stale(this._anchorIndex)) {
        this._anchorIndex = this._activeIndex;
        this._rangeBase = undefined;
      }
    }

    this.syncOptions();
  }

  /** The selected enabled option's index (the first one in `multiple`), or `-1`. */
  private selectedIndex(): number {
    const selected = this.selectedSet();
    return this._options.findIndex((o) => !o.disabled && selected.has(o.value));
  }

  /** Whether `option` is in the selection. */
  private isSelected(option: OptionData): boolean {
    return this.selectedSet().has(option.value);
  }

  /** An option's `aria-selected`: the selection, or the active option under `activeIsSelected`. */
  private ariaSelected(option: OptionData, index: number): 'true' | 'false' {
    const selected =
      this.activeIsSelected && !this.multiple
        ? index === this._activeIndex && !option.disabled
        : this.isSelected(option);
    return selected ? 'true' : 'false';
  }

  /** The `data-state` tokens of one option: `selected`/`active` combined, else disabled/extra/default. */
  private optionState(option: OptionData, index: number): string {
    const isSelected = this.isSelected(option);
    const isActive = index === this._activeIndex;
    if (option.disabled) return 'disabled';
    if (isSelected && isActive) return 'selected active';
    if (isSelected) return 'selected';
    if (isActive) return 'active';
    return option.state ?? 'default';
  }

  /**
   * Writes id/role/aria-selected/aria-disabled/data-state onto each *slotted* option's own
   * rendered `<li>`. Data-driven options render those from `render()` directly.
   */
  /**
   * The list's pointer to its active option, written with the options' own state and not left
   * to the next render (which writes the same value): the cursor moves inside an event, and a
   * reader told of that event reads the list as it is then. See `handleFocus`.
   */
  private nameActiveOption() {
    const list = this._rootEl;
    if (!list || this.managedFocus === false) return;
    if (this._activeIndex >= 0) {
      list.setAttribute('aria-activedescendant', this.optionId(this._activeIndex));
    } else {
      list.removeAttribute('aria-activedescendant');
    }
  }

  private syncOptions() {
    this.nameActiveOption();
    (this._options || []).forEach((option, i) => {
      if (!option.el) return;
      const li = option.el.querySelector<HTMLElement>(
        '[data-empty-tortilla-component-name="listbox-option"]',
      );
      if (!li) return;
      const isSelected = this.isSelected(option);
      const isActive = i === this._activeIndex;
      li.id = this.optionId(i);
      li.setAttribute('aria-selected', this.ariaSelected(option, i));
      if (option.disabled) {
        li.setAttribute('aria-disabled', 'true');
      } else {
        li.removeAttribute('aria-disabled');
      }
      // `selected` and `active` (keyboard-focused) can both be true at once — e.g. arrowing
      // onto an already-selected option, or the initial active-on-load pick in `multiple`
      // mode. A single mutually-exclusive value can't represent that combination (it would
      // silently prioritize one and lose the other, making it impossible for a consumer to
      // ever show focus on a selected option). Space-separated tokens, matched with the CSS
      // `~=` "contains word" selector, is the same convention `combobox`'s own option list
      // already uses for this identical combined-state case.
      let state: string;
      if (option.disabled) {
        state = 'disabled';
      } else if (isSelected && isActive) {
        state = 'selected active';
      } else if (isSelected) {
        state = 'selected';
      } else if (isActive) {
        state = 'active';
      } else {
        state = 'default';
      }
      li.setAttribute('data-state', state);
      if (this.optionClass) li.setAttribute('class', this.optionClass);
    });
  }

  // --- Private: selection ---

  private get enabledIndices(): number[] {
    return this._options.map((_, i) => i).filter((i) => !this._options[i].disabled);
  }

  private selectIndex(index: number) {
    const option = this._options[index];
    if (!option || option.disabled) return;
    this._lentCursor = false;
    // Read-only still moves the active option — arrow keys and clicks reposition the
    // cursor — it just never commits a new value.
    this._activeIndex = index;
    this._anchorIndex = index;
    this._rangeBase = undefined;
    if (this.readonly) return;
    if (this.multiple) {
      this.toggleValue(option);
    } else if (this.single !== option.value || this.managedFocus === false) {
      // An owner-driven listbox (`managedFocus={false}`) only reaches here through a click,
      // and the owner needs to hear every one of them — re-picking the already selected
      // option must still close a combobox or run a palette command.
      commitChange(
        this.emptyTortillaListboxChange as EventEmitter<string | string[] | null>,
        option.value,
        this.value ?? null,
        (v) => (this.value = v),
        () => this.fc.sync(),
      );
    }
    this.syncOptions();
    this.scrollActiveIntoView();
  }

  /**
   * Toggles `option`'s own membership in `values`, leaving every other option untouched. An
   * added value takes its option's place, not the end.
   */
  private toggleValue(option: OptionData) {
    const current = this.selectedValues();
    const next = current.includes(option.value)
      ? current.filter((v) => v !== option.value)
      : this.ordered([...current, option.value]);
    this.emitValues(next);
  }

  /** Moves `_activeIndex` only — used by `multiple` mode, where focus and selection are independent. */
  private setActiveIndex(index: number) {
    this._activeIndex = index;
    // A plain move re-anchors: the next Shift gesture extends from here.
    this._anchorIndex = index;
    this._rangeBase = undefined;
    this.syncOptions();
    this.scrollActiveIntoView();
  }

  /** `multiple`: a user change of the selection, through the cancelable Change. */
  private emitValues(next: string[]) {
    commitChange(
      this.emptyTortillaListboxChange,
      next,
      this.selectedValues(),
      (v) => (this.value = v),
      () => this.fc.sync(),
    );
  }

  /**
   * `multiple`: selects every enabled option from the anchor to `index` (inclusive) on top of
   * the selection that stood before the first Shift gesture from that anchor — so a second
   * gesture replaces the first range rather than piling onto it, and selections made elsewhere
   * stay. Works on `_options`, so a `virtualize`d list's unrendered options are included.
   */
  private selectRange(index: number) {
    const target = this._options[index];
    if (!target || target.disabled) return;
    if (this._anchorIndex < 0 || !this._options[this._anchorIndex]) {
      this._anchorIndex = this._activeIndex >= 0 ? this._activeIndex : index;
    }
    this._activeIndex = index;
    if (this.readonly) {
      this.syncOptions();
      this.scrollActiveIntoView();
      return;
    }
    const [from, to] = [this._anchorIndex, index].sort((a, b) => a - b);
    const range = this._options
      .slice(from, to + 1)
      .filter((o) => !o.disabled)
      .map((o) => o.value);
    const base = (this._rangeBase ??= this.selectedValues());
    const next = this.ordered([...base, ...range.filter((v) => !base.includes(v))]);
    const current = this.selectedValues();
    if (next.length !== current.length || next.some((v, i) => v !== current[i])) {
      this.emitValues(next);
    }
    this.syncOptions();
    this.scrollActiveIntoView();
  }

  /**
   * `multiple`: `Ctrl`/`⌘`+`A` — every enabled option; when they are all selected already,
   * however they got there, the selection is cleared instead.
   */
  private selectAll() {
    if (this.readonly) return;
    const all = this._options.filter((o) => !o.disabled).map((o) => o.value);
    const current = this.selectedSet();
    const complete = all.length > 0 && all.every((v) => current.has(v));
    this._rangeBase = undefined;
    this.emitValues(complete ? [] : all);
    this.syncOptions();
  }

  /**
   * Single entry point for every cursor movement (arrows, Home/End, type-ahead): whether
   * moving the cursor also commits is one decision, made here. Multi-select never commits
   * on move, and single-select only does so while `selectionFollowsFocus` is on. Keeping
   * this in one place stops the three call sites from drifting apart — they previously
   * each carried their own copy of this branch, so a fix to one could miss the others.
   */
  private moveCursorTo(index: number) {
    this._lentCursor = false;
    // `selectionFollowsFocus` is a non-mutable @Prop with a `true` default, so a framework
    // setting it to an explicit `undefined` (an unset lit `.selectionFollowsFocus=` binding,
    // say) clobbers that default — treat only an explicit `false` as opting out.
    if (this.multiple || this.selectionFollowsFocus === false) {
      this.setActiveIndex(index);
    } else {
      this.selectIndex(index);
    }
  }

  /** The enabled option `delta` steps from the active one (the first/last when none is active). */
  private stepIndex(delta: number): number {
    const enabled = this.enabledIndices;
    if (enabled.length === 0) return -1;
    const currentPos = enabled.indexOf(this._activeIndex);
    let nextPos = currentPos === -1 ? (delta > 0 ? 0 : enabled.length - 1) : currentPos + delta;
    nextPos = Math.max(0, Math.min(enabled.length - 1, nextPos));
    return enabled[nextPos];
  }

  /**
   * `layout="grid"`: the option one row (`columns` options) up or down from the active one,
   * skipping disabled options in that column; `-1` past the first or last row.
   */
  private gridRowStep(direction: 1 | -1): number {
    if (this._activeIndex < 0) return this.edgeIndex(direction > 0 ? 'first' : 'last');
    const stride = direction * this.gridColumns();
    for (let i = this._activeIndex + stride; i >= 0 && i < this._options.length; i += stride) {
      if (!this._options[i].disabled) return i;
    }
    return -1;
  }

  /** `columns`, or how many rendered options share the first option's row (1 with no layout). */
  private gridColumns(): number {
    if (this.columns && this.columns > 0) return Math.floor(this.columns);
    const els = this.options
      ? Array.from(this.host.querySelectorAll<HTMLElement>('[data-part="option"]'))
      : this._options
          .map((o) =>
            o.el?.querySelector<HTMLElement>(
              '[data-empty-tortilla-component-name="listbox-option"]',
            ),
          )
          .filter((el): el is HTMLElement => !!el);
    const first = els[0]?.getBoundingClientRect();
    if (!first || first.height === 0) return 1;
    const count = els.filter(
      (el) => Math.abs(el.getBoundingClientRect().top - first.top) < first.height / 2,
    ).length;
    return Math.max(1, count);
  }

  /** Where an arrow key moves the cursor for the orientation and layout; `null` when it doesn't. */
  private arrowTarget(key: string): number | null {
    const grid = this.layout === 'grid';
    const inline = inlineArrowKeys(this.host, 'horizontal');
    if (grid || this.orientation === 'horizontal') {
      if (key === inline.nextKey) return this.stepIndex(1);
      if (key === inline.prevKey) return this.stepIndex(-1);
    }
    if (grid) {
      if (key === 'ArrowDown') return this.gridRowStep(1);
      if (key === 'ArrowUp') return this.gridRowStep(-1);
    } else if (this.orientation !== 'horizontal') {
      if (key === 'ArrowDown') return this.stepIndex(1);
      if (key === 'ArrowUp') return this.stepIndex(-1);
    }
    return null;
  }

  private edgeIndex(edge: 'first' | 'last'): number {
    const enabled = this.enabledIndices;
    if (enabled.length === 0) return -1;
    return edge === 'first' ? enabled[0] : enabled[enabled.length - 1];
  }

  /** A cursor key: with `Shift` in `multiple` mode it selects the range to the target instead. */
  private moveOrExtend(index: number, shift: boolean) {
    if (index < 0) return;
    if (shift && this.multiple) this.selectRange(index);
    else this.moveCursorTo(index);
  }

  private typeahead(char: string) {
    const match = this._typeahead.next(
      char,
      this._options.map((o) => o.label),
      this._activeIndex,
      (i) => !!this._options[i].disabled,
    );
    if (match !== -1) this.moveCursorTo(match);
  }

  // --- Handlers ---

  /**
   * A `Shift`+click extends the range; the browser would also extend a text selection from the
   * anchor to the clicked option, so that default is cancelled. Cancelling `mousedown` also stops
   * the focus move, so a managed list takes focus itself.
   */
  private handleMouseDown = (e: MouseEvent) => {
    if (this.isDisabled) return;
    const list = e.currentTarget as HTMLElement | null;
    const managed = this.managedFocus !== false;
    const focusing = managed && !!list && list.ownerDocument.activeElement !== list;
    if (managed) {
      // The focus this press gives the list (through the pressed option, see
      // `handleOptionFocus`, or below) is a pointer focus: the click places the cursor (and
      // the range anchor) itself. Seeding it in `handleFocus` would scroll the list to the
      // first option between mousedown and mouseup, so the click would miss, and would anchor
      // a first Shift+click's range at the first option. Set on every press, focused list or
      // not: the pressed option takes focus for a moment either way. The flag outlives this
      // task only until the next one: a press that never focused the list (one a consumer
      // cancelled) must not swallow a later keyboard focus.
      this._pointerFocus = true;
      setTimeout(() => (this._pointerFocus = false));
    }
    if (!e.shiftKey || !this.multiple) return;
    e.preventDefault();
    if (focusing) list?.focus();
  };

  /** Set by a mousedown, whose focus is the pointer's: `handleFocus` leaves the cursor alone. */
  private _pointerFocus = false;

  /** The index of the option a rendered `<li>` stands for, or -1. */
  private indexOfRow(li: Element | null): number {
    if (!li) return -1;
    if (this.options) return Number(li.getAttribute('data-index') ?? -1);
    return this._options.findIndex(
      (o) => o.el?.querySelector('[data-empty-tortilla-component-name="listbox-option"]') === li,
    );
  }

  /** The element that drives an owner-driven list: the field whose `aria-controls` names it. */
  private controller(): HTMLElement | null {
    const list = this._rootEl;
    if (!list?.id) return null;
    const scope = list.getRootNode() as Document | ShadowRoot;
    const owners = Array.from(
      scope.querySelectorAll?.<HTMLElement>('[aria-controls]') ?? [],
    ).filter((el) => (el.getAttribute('aria-controls') ?? '').split(/\s+/).includes(list.id));
    // The field, when a button names the list too (a combobox's open button).
    const field = 'input, textarea, [contenteditable], [role="combobox"], [role="textbox"]';
    return owners.find((el) => el.matches(field)) ?? owners[0] ?? null;
  }

  /**
   * Focus landed on an option itself (see "Options are focusable, never Tab stops"): a pointer
   * press on it, or a screen reader activating it, which focuses first and clicks second. It
   * is handed on. A managed list takes it, at once with the cursor on that option for a
   * reader (lent when it is not the selected one of a single-select list, so nothing is
   * selected by the focus alone and the list is as it was if no click follows), and a task
   * later with no cursor for a press (the click places it). An owner-driven list gives it
   * back to its owner's input and reports the option as it reports a hover. Focus on
   * something inside an option (a consumer's button in `renderOption`) is not the option's,
   * and is left where it is.
   */
  private handleOptionFocus = (e: FocusEvent) => {
    const list = this._rootEl;
    const li = e.target as HTMLElement | null;
    if (!list || !li || li === list || li.getAttribute('role') !== 'option') return;
    if (li.closest('[role="listbox"]') !== list) return;
    const index = this.indexOfRow(li);
    const option = this._options[index];
    const usable = !!option && !option.disabled && !this.isDisabled;
    if (this.managedFocus === false) {
      if (usable) this.emptyTortillaListboxActiveChange.emit({ index });
      this.controller()?.focus({ preventScroll: true });
      return;
    }
    if (this._pointerFocus) {
      // A press: the list takes focus a task later, still as a pointer focus (`handleFocus`
      // places no cursor). Not here: Chromium drops the native drag a press may be starting
      // when focus is moved from inside the focus event of that press (`transfer`'s rows).
      setTimeout(() => {
        if (list.ownerDocument.activeElement !== li) return;
        this._pointerFocus = true;
        list.focus({ preventScroll: true });
        this._pointerFocus = false;
      });
      return;
    }
    if (usable) {
      this._activeIndex = index;
      this._anchorIndex = index;
      this._rangeBase = undefined;
      this._lentCursor =
        !this.multiple && this.selectionFollowsFocus !== false && !this.isSelected(option);
      this.syncOptions();
    }
    list.focus({ preventScroll: true });
  };

  private handleClick = (e: MouseEvent) => {
    if (this.isDisabled) return;
    const target = e.target as HTMLElement;
    const pick = (index: number) => {
      if (index < 0) return;
      if (e.shiftKey && this.multiple) this.selectRange(index);
      else this.selectIndex(index);
    };
    pick(
      this.indexOfRow(
        target.closest(
          this.options
            ? '[data-part="option"]'
            : '[data-empty-tortilla-component-name="listbox-option"]',
        ),
      ),
    );
  };

  /**
   * Places the cursor when a `selectionFollowsFocus={false}` or `multiple` listbox receives
   * focus with none set, per the APG: "if none of the options are selected before the listbox
   * receives focus, the first option receives focus" (the selected option — the first selected
   * one in `multiple` — gets it when there is one). The selection is not touched. Without it,
   * `Enter`/`Space` are inert until the user first presses an arrow key — very visible in
   * `empty-tortilla-cascader`, where stepping into a column would land focus on a column with
   * nothing highlighted and an apparently dead Enter key, and in `select multiple` and
   * `transfer`, where Space after opening or tabbing in did nothing. Not on the focus a pointer
   * press gives the list (see `handleMouseDown`): the click places the cursor itself.
   *
   * In the default single-select (selection-follows-focus) mode with nothing selected, the
   * cursor is placed but only lent (`_lentCursor`): the first option is the active descendant
   * and nothing is selected, so tabbing through still commits no value and fires no
   * `emptyTortillaListboxChange`. Without an active option the focus sits on the list itself,
   * and a reader with a browse mode keeps the arrow keys for its own cursor (NVDA switches to
   * focus mode for a focused option, not for a list: the arrows, End and type-ahead never
   * reached the listbox). From there the keys do what they do from any cursor (the APG's
   * single-select listbox): ArrowDown moves to the second option and picks it, ArrowUp, Space
   * and Enter pick the first, the one a reader has just announced. (Before the cursor was lent,
   * the first ArrowDown picked the first option; kept that way, it would answer the option just
   * read with a press that changes nothing a reader says.) It is taken back when focus leaves
   * without a pick.
   *
   * Either way the list names that option (`aria-activedescendant`) before the focus event
   * ends (`syncOptions`): a list that takes focus and names its active option a render later
   * is first presented as a list with none. NVDA then read the list and its first option, left
   * focus mode, read the option again and came back: heard at every level of the cascader,
   * whose lists take focus as they open.
   */
  private handleFocus = () => {
    if (this.isDisabled || this._pointerFocus) return;
    if (this._activeIndex !== -1) return;
    const enabled = this.enabledIndices;
    if (enabled.length === 0) return;
    const selectedIndex = this.selectedIndex();
    this.setActiveIndex(selectedIndex !== -1 ? selectedIndex : enabled[0]);
    this._lentCursor = !this.multiple && this.selectionFollowsFocus !== false;
  };

  /** A cursor `handleFocus` lent to a single-select list with nothing selected (see there). */
  private _lentCursor = false;

  /** Focus left with the lent cursor unused: the list is back to having no active option. */
  private handleBlur = () => {
    if (!this._lentCursor) return;
    this._lentCursor = false;
    this._activeIndex = -1;
    this._anchorIndex = -1;
    this.syncOptions();
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    // keys: not a text input (the list's own keydown; an owner's field keeps its keys, and its
    // IME, to itself — `controller()` only names such a field to hand focus back to it)
    if (this.isDisabled) return;

    if (this.multiple && (e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      this.selectAll();
      return;
    }
    // Shift extends a range; Ctrl joins it only for the APG's Ctrl+Shift+Home/End. Any other
    // modifier makes the key the browser's (Alt+ArrowLeft is Back) — not prevented, not moved.
    if (hasModifier(e, this.multiple && e.shiftKey ? ['shift', 'ctrl'] : ['shift'])) {
      return;
    }
    const arrow = this.arrowTarget(e.key);
    if (arrow !== null) {
      e.preventDefault();
      this.moveOrExtend(arrow, e.shiftKey);
      return;
    }
    switch (e.key) {
      case 'Home':
      case 'PageUp':
        e.preventDefault();
        this.moveOrExtend(this.edgeIndex('first'), e.shiftKey);
        break;
      case 'End':
      case 'PageDown':
        e.preventDefault();
        this.moveOrExtend(this.edgeIndex('last'), e.shiftKey);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (this._activeIndex < 0) break;
        if (e.shiftKey && this.multiple) this.selectRange(this._activeIndex);
        else this.selectIndex(this._activeIndex);
        break;
      default:
        if (isTypeaheadKey(e)) this.typeahead(e.key);
    }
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

  /** The rows of a data-driven listbox: headings interleaved with options, in `options` order. */
  private renderRows() {
    const rows = this.options ?? [];
    const windowed = this.virtualize;
    const w = windowed ? this.windowState() : undefined;
    const optionCount = rows.filter((r) => !('heading' in r)).length;
    let index = -1;
    const out: unknown[] = [];
    if (w && w.padStart > 0)
      out.push(
        <li
          key="__spacer__start"
          data-part="spacer"
          role="presentation"
          aria-hidden="true"
          style={{ ...NO_MARKER, height: `${w.padStart}px` }}
        />,
      );
    // A `wrap` heading collects the options after it; the group is emitted once the next
    // heading (or the end) closes it, since a vnode's children are fixed when it is created.
    let group: { row: ListboxHeading; r: number; items: unknown[] } | null = null;
    const flush = () => {
      if (!group) return;
      const labelId = `${this._id}-group-${group.r}`;
      out.push(
        <li
          key={`heading-${group.row.heading}`}
          data-part="group"
          data-key={`heading-${group.row.heading}`}
          class={group.row.class}
          role="presentation"
          style={NO_MARKER}
        >
          <span data-part="group-label" id={labelId} class={group.row.labelClass}>
            {group.row.heading}
          </span>
          <ul data-part="group-options" role="group" aria-labelledby={labelId} style={NO_MARKER}>
            {group.items}
          </ul>
        </li>,
      );
      group = null;
    };
    rows.forEach((row, r) => {
      const isHeading = 'heading' in row;
      if (!isHeading) index += 1;
      if (w && (r < w.start || r >= w.end)) return;
      if (isHeading) {
        flush();
        if (row.wrap && !windowed) {
          group = { row, r, items: [] };
          if (row.count === 0) flush();
          return;
        }
        out.push(
          <li
            key={`heading-${row.heading}`}
            data-part="group"
            data-key={`heading-${row.heading}`}
            class={row.class}
            role="presentation"
            style={NO_MARKER}
          >
            <span data-part="group-label" class={row.labelClass}>
              {row.heading}
            </span>
          </li>,
        );
        return;
      }
      const i = index;
      const option = this._options[i];
      if (!option) return;
      (group ? group.items : out).push(
        <li
          key={option.value}
          id={this.optionId(i)}
          data-part="option"
          data-index={i}
          data-value={option.value}
          data-state={this.optionState(option, i)}
          class={this.optionClass}
          role="option"
          // Focusable, never a Tab stop: see "Options are focusable, never Tab stops".
          tabindex={-1}
          style={NO_MARKER}
          aria-selected={this.ariaSelected(option, i)}
          aria-disabled={option.disabled ? 'true' : undefined}
          aria-setsize={windowed ? optionCount : undefined}
          aria-posinset={windowed ? i + 1 : undefined}
          onMouseEnter={() => {
            if (this.managedFocus === false && !option.disabled) {
              this.emptyTortillaListboxActiveChange.emit({ index: i });
            }
          }}
        >
          {this.renderOption ? this.renderOption(row, i) : option.label}
        </li>,
      );
      // A counted group closes after its last option; what follows is ungrouped.
      const g = group as { row: ListboxHeading; items: unknown[] } | null;
      if (g && g.row.count !== undefined && g.items.length >= g.row.count) flush();
    });
    flush();
    if (w && w.padEnd > 0)
      out.push(
        <li
          key="__spacer__end"
          data-part="spacer"
          role="presentation"
          aria-hidden="true"
          style={{ ...NO_MARKER, height: `${w.padEnd}px` }}
        />,
      );
    return out;
  }

  render() {
    const state = controlState({ disabled: this.isDisabled, readonly: this.readonly });
    const managed = this.managedFocus !== false;
    // Named by its own props, else by a `<label for>` pointing at the host.
    const labelledby =
      this.ariaLabelledby ?? (this.ariaLabel || !managed ? undefined : this.fc.labelIds());
    const horizontal = this.layout !== 'grid' && this.orientation === 'horizontal';

    return (
      <ul
        id={this.listboxId ? this._id : undefined}
        data-empty-tortilla-component-name="listbox"
        ref={(el) => (this._rootEl = el as HTMLElement)}
        data-state={state}
        data-orientation={horizontal ? 'horizontal' : 'vertical'}
        data-layout={this.layout === 'grid' ? 'grid' : 'list'}
        class={this.outerClass}
        role="listbox"
        style={NO_MARKER}
        tabindex={managed ? (this.isDisabled ? -1 : 0) : undefined}
        aria-label={this.ariaLabel ?? undefined}
        aria-labelledby={labelledby}
        aria-describedby={this.ariaDescribedby || undefined}
        aria-required={this.required ? 'true' : undefined}
        aria-orientation={horizontal ? 'horizontal' : undefined}
        aria-multiselectable={this.multiple ? 'true' : undefined}
        aria-busy={this.busy ? 'true' : undefined}
        aria-disabled={this.isDisabled ? 'true' : undefined}
        aria-readonly={this.readonly ? 'true' : undefined}
        aria-activedescendant={
          managed && this._activeIndex >= 0 ? this.optionId(this._activeIndex) : undefined
        }
        onMouseDown={this.handleMouseDown}
        onClick={this.handleClick}
        onFocusin={this.handleOptionFocus}
        onFocus={managed ? this.handleFocus : undefined}
        onBlur={managed ? this.handleBlur : undefined}
        onKeyDown={managed ? this.handleKeyDown : undefined}
      >
        {this.options ? this.renderRows() : <slot />}
      </ul>
    );
  }
}
