import { Component, Element, Event, EventEmitter, Prop, State, Watch, h } from '@stencil/core';
import { shieldInnerEvents } from '../../../utils/shield-events';
import { fillTemplate, formatCount, type CountTemplate } from '../../../utils/format';
import { formatNumber } from '../../../utils/number-format';
import { resolveLocale } from '../../../utils/locale';
import { toList } from '../../../utils/prop-value';
import { adoptHostAria, commitChange, formControl } from '../../../utils/form-control';
import { SrStatus, nextAnnouncement } from '../../../utils/sr-status';
import { resolveDirection } from '../../../utils/direction';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import { joinParts } from '../../../utils/announcer';
import { type LiveMode } from '../../../utils/live';

/** The default `dragCountLabel`. */
const DRAG_COUNT: CountTemplate = { one: '{count} item', other: '{count} items' };

/** Where the drag preview waits: rendered (a drag image must be), but off screen. */
const OFF_SCREEN = {
  position: 'fixed',
  top: '-1000px',
  left: '-1000px',
  pointerEvents: 'none',
};

interface TransferItem {
  value: string;
  label: string;
  disabled: boolean;
}

interface ListboxElement extends HTMLElement {
  value?: string | string[] | null;
}

interface ListboxOptionElement extends HTMLElement {
  value?: string;
  label?: string;
  disabled?: boolean;
}

/**
 * `empty-tortilla-transfer` — dual-pane picker for moving items between two lists.
 *
 * Composes two `empty-tortilla-listbox` elements in `multiple` mode (one per
 * pane) plus two move buttons — no new selection/keyboard logic of its own,
 * every interaction inside a pane (click-to-check, arrow keys, type-ahead) is
 * the listbox's own, already-accessible behavior.
 *
 * Place the full universe of items as `empty-tortilla-listbox-option`
 * elements in the default slot; `value` (an array of `value`s) decides which
 * ones currently sit in the **target** (right) pane — everything else sits
 * in the **source** (left) pane. Checking one or more items in a pane (the
 * listbox's own multi-select toggle) enables that pane's move button;
 * clicking it moves the checked items across and clears their checked state.
 *
 * Every move is announced through a polite live region (`movedToPaneLabel`, "2 moved to
 * Selected"). A move button with nothing to move is `aria-disabled="true"` rather than
 * natively disabled — it stays focusable, so the button the user just pressed keeps focus
 * after its own move (native `disabled` would drop focus to `<body>`); activating it then
 * does nothing. Only the `disabled` prop disables the buttons natively. The arrow glyphs
 * point at the destination pane in the reading direction (mirrored under RTL).
 *
 * ```html
 * <empty-tortilla-transfer source-label="Available" target-label="Selected">
 *   <empty-tortilla-listbox-option value="alice" label="Alice"></empty-tortilla-listbox-option>
 *   <empty-tortilla-listbox-option value="bob" label="Bob"></empty-tortilla-listbox-option>
 * </empty-tortilla-transfer>
 * ```
 *
 * **Implementation note**: the original `empty-tortilla-listbox-option`
 * children are read once in `componentWillLoad()` (before this component's
 * own `render()` replaces them — there is no `<slot>`) purely as an item-data
 * source (`value`/`label`/`disabled`); each pane then renders its own *fresh*
 * `empty-tortilla-listbox-option` elements from that data. This is
 * deliberate, not an oversight: re-parenting the *original* elements into an
 * already-mounted `empty-tortilla-listbox` later would miss that listbox's
 * one-time `<slot>` resolution (Stencil's light-DOM slot polyfill maps a
 * slot's real children once, at the render where the `<slot>` tag first
 * appears — not retroactively), leaving the moved elements sitting outside
 * the rendered `<ul>`. Re-rendering fresh, data-driven children each time
 * sidesteps that entirely. One consequence: the item universe is captured
 * once, on mount — adding/removing option elements after mount isn't
 * reflected; re-mount the component if a use case needs that.
 *
 * ## Slots
 * - (default) — the full universe of `empty-tortilla-listbox-option` elements (captured once, see above)
 *
 * ## Value and form
 * `value` is the list of values in the target pane (in HTML a comma list). A move (or a
 * reorder) writes it and fires `emptyTortillaTransferChange` with the new list; it is
 * cancelable, and `preventDefault()` puts the items back. Setting `value` from script fires
 * nothing. `defaultValue` is the start list when `value` is unset.
 *
 * The host submits one entry per target item under `name`, follows `form="id"`, returns to
 * `defaultValue` (else the list it loaded with) on a form reset, is restored by the browser and
 * is disabled by a `<fieldset disabled>`. `required` makes an empty target pane invalid
 * (`valueMissing`, with `requiredMessage`); the host has `checkValidity()`, `reportValidity()`,
 * `setCustomValidity()`, `validity` and `validationMessage`. `ariaLabel` / `ariaLabelledby`
 * (or a `<label for>` pointing at the host) name the whole control, a `group`.
 *
 * ## Events
 * - `emptyTortillaTransferChange` — fires with the new target-pane values (`string[]`) whenever
 *   the user moves items in either direction, or reorders them
 *
 * ## Drag to move (opt-in)
 * Set `dragToMove` to let an item be dragged from one pane and dropped on the other, as an
 * *additional* way to do exactly what the move buttons already do — never a replacement for
 * them, and off by default. Built on native HTML5 drag-and-drop (`draggable`, `dragstart`/
 * `dragover`/`drop`), so it inherits that API's own limits: no keyboard equivalent (the move
 * buttons remain the fully keyboard-accessible path regardless of this setting) and
 * inconsistent/poor support on mobile touch browsers (a touch consumer should rely on the
 * buttons). Deliberately sets no `aria-grabbed`/`aria-dropeffect` — both are deprecated in
 * current ARIA, and the already-accessible button flow makes them unnecessary. While an item
 * is dragged over a valid drop pane, that pane's `data-drag-over="true"` is set (removed on
 * drop/leave/drag end) for a hover-style CSS hook.
 *
 * Dragging a checked item takes every checked item of its pane with it, in the order the pane
 * shows them — the same items the move button would move. Dragging an unchecked item takes it
 * alone, and the checked ones stay checked. A drag of several items shows the `drag-preview`
 * part under the pointer in place of the browser's picture of the row ("3 items",
 * `dragCountLabel`), and every drag announces its count through the `status` live region.
 *
 * ## Orderable target (opt-in)
 * Set `orderableTarget` and the target pane becomes an ordered list: `value` is the order,
 * the pane renders in that order, and two buttons in the target pane's header — move up /
 * move down — shift the checked target items one place, announcing the result through a
 * polite live region. That is the whole of a "pick list" (a dual list where the chosen side
 * is a sequence, not a set): the columns of a report in display order, the steps of a
 * pipeline, the tracks of a playlist picked from a library. The buttons sit in the target
 * header rather than the middle column because they act on that pane alone — the middle
 * column is for moving between panes. Same button-driven, fully keyboard path as the move
 * buttons. With `dragToMove` as well, a drag *inside* the target pane reorders in place: the
 * dragged item is highlighted from the moment the drag starts and lands *before* the option
 * it is dropped on (that option carries `data-drag-over="true"` while the pointer is over
 * it), or at the end when dropped on the pane itself. Dragging one of several checked items
 * moves all of them together, in their current order — the same block move the buttons make.
 * Announced the same way, and never a replacement for the buttons. Without
 * `orderableTarget` the target pane keeps the source order, as before.
 *
 * ## Move all and select all (opt-in)
 * `moveAll` adds two buttons to the middle column that move every enabled item across in one
 * go — the whole source pane to the target, or the whole target pane back. `selectAll` puts an
 * `empty-tortilla-checkbox` in each pane's header that checks (or unchecks) every enabled item
 * in that pane, indeterminate while only some are; the pane's move button then moves them.
 * The checkbox's own `emptyTortillaCheckboxChange` is stopped at it, so it never reaches a listener on
 * this host. Disabled items are never moved or checked by either. The checkbox is
 * form-associated (it never submits: it has no `name`), so an enclosing form's reset returns
 * it to unchecked and that pane's checked items are cleared with it.
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="..."]` selectors
 * - **Note**: each pane's `empty-tortilla-listbox` (and its own
 *   `empty-tortilla-listbox-option` children) is also `[data-empty-tortilla-component-name="transfer"]` one level
 *   deeper — target `[data-empty-tortilla-component-name="transfer"]` to reach only this root.
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="transfer"]` or the `empty-tortilla-transfer` tag.
 * @part source-pane - Left/source pane `<div>`. Carries `data-drag-over="true"` while a
 *   dragged item (from the target pane) is over it, when `dragToMove` is set.
 * @part source-header - Source pane header `<div>` (label + count)
 * @part source-label - The source pane's visible label (`aria-hidden`; `source-heading` reads it)
 * @part source-count - The source pane's visible count (`aria-hidden`)
 * @part source-heading - Visually hidden text reading the label and count as one phrase (`countLabel`)
 * @part controls - `<div>` wrapping the two move buttons
 * @part move-to-target - Button moving checked source items to the target pane
 * @part move-to-source - Button moving checked target items back to the source pane
 * @part move-all-to-target - Button moving every enabled source item to the target pane (`moveAll`)
 * @part move-all-to-source - Button moving every enabled target item back (`moveAll`)
 * @part select-all - Each pane header's select-all `empty-tortilla-checkbox` host (`selectAll`);
 *   `data-pane` says which, `data-state` is `checked`/`indeterminate`/`unchecked`.
 *   `selectAllClass` reaches its native `<input>`
 * @part target-controls - `<span>` in the target header wrapping the two reorder buttons (`orderableTarget`)
 * @part move-up - Button moving checked target items one place earlier (`orderableTarget`)
 * @part move-down - Button moving checked target items one place later (`orderableTarget`)
 * @part status - The visually-hidden live region announcing a drag, a move between panes or a reorder
 * @part drag-preview - The picture a drag of several items shows under the pointer ("3 items",
 *   `dragCountLabel`; `dragToMove`). Kept off screen and hidden from assistive tech; style its
 *   look, not its position.
 * @part target-pane - Right/target pane `<div>`. Carries `data-drag-over="true"` while a
 *   dragged item (from the source pane) is over it, when `dragToMove` is set.
 * @part target-header - Target pane header `<div>` (label + count)
 * @part target-label - The target pane's visible label (`aria-hidden`; `target-heading` reads it)
 * @part target-count - The target pane's visible count (`aria-hidden`)
 * @part target-heading - Visually hidden text reading the label and count as one phrase (`countLabel`)
 *
 * Each pane's `empty-tortilla-listbox` is composed directly (its own parts live one
 * level deeper, under `[data-part="source-pane"]`/`[data-part="target-pane"]`
 * respectively — see the disambiguation note above), not exposed as a `transfer`-owned part.
 */
@Component({
  tag: 'empty-tortilla-transfer',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaTransfer {
  @Element() host!: HTMLElement;

  /** The list the transfer loaded with: the reset target when there is no `defaultValue`. */
  private loadedValue?: string[];

  private fc = formControl({
    name: () => this.name,
    value: () => this.target,
    anchor: () => this.host.querySelector<HTMLElement>('[role="listbox"]'),
    validity: () =>
      this.required && this.target.length === 0
        ? {
            flags: { valueMissing: true },
            message: this.requiredMessage ?? 'Choose at least one item',
          }
        : undefined,
    disabled: () => this.isDisabled,
    restore: (entries) => {
      this.value = entries;
    },
  });

  /** The target pane's values, as a list (`value` may be a comma list from HTML). */
  private get target(): string[] {
    return toList(this.value);
  }

  private sourceListboxEl?: ListboxElement;
  private targetListboxEl?: ListboxElement;

  // --- Content ---

  /** Label for the source (left) pane header. */
  @Prop({ mutable: true }) sourceLabel: string = 'Available';

  /** Label for the target (right) pane header. */
  @Prop({ mutable: true }) targetLabel: string = 'Selected';

  /** Accessible label for the "move to target" button. Falls back to `Move to {targetLabel}`. */
  @Prop() moveToTargetLabel?: string;

  /** Accessible label for the "move to source" button. Falls back to `Move to {sourceLabel}`. */
  @Prop() moveToSourceLabel?: string;

  // --- State ---

  /**
   * The values in the target (right) pane, in HTML a comma list; everything else sits in the
   * source pane. A move writes it; setting it fires no event.
   */
  @Prop({ mutable: true }) value?: string[];

  /** The start list when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string[];

  /** Disables both panes and both move buttons. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** The name the target values submit under, one entry each. Works as an attribute or a property. */
  @Prop() name?: string;

  /** An empty target pane is invalid (`valueMissing`). */
  @Prop() required?: boolean;

  /** The message for an empty `required` transfer. */
  @Prop() requiredMessage: string = 'Choose at least one item';

  /** Accessible name of the whole control (a `group`). A host `aria-label` moves here. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the control. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /**
   * Id(s) of the element(s) that describe the control (its `role="group"`), rendered on it. A host
   * `aria-describedby` lands here, as does the helper and error an `empty-tortilla-field` around it
   * forwards.
   */
  @Prop() ariaDescribedby?: string;

  /**
   * Opt-in: lets an item be dragged from one pane and dropped onto the other. Off by
   * default. See the class doc's "Drag to move" section for what this does and does not
   * cover (never a replacement for the move buttons, no keyboard equivalent, weak touch
   * support — all inherent to native HTML5 drag-and-drop, not a limitation of this prop).
   */
  @Prop() dragToMove?: boolean;

  /** Add move-all buttons to the middle column. See the class doc. */
  @Prop() moveAll?: boolean;

  /** Accessible name of the move-all-to-target button; `{pane}` is the target label. */
  @Prop() moveAllToTargetLabel: string = 'Move all to {pane}';

  /** Accessible name of the move-all-to-source button; `{pane}` is the source label. */
  @Prop() moveAllToSourceLabel: string = 'Move all to {pane}';

  /** Add a select-all checkbox to each pane header. See the class doc. */
  @Prop() selectAll?: boolean;

  /** Accessible name of a pane's select-all checkbox; `{pane}` is that pane's label. */
  @Prop() selectAllLabel: string = 'Select all in {pane}';

  /** Let the checked target items be moved up and down; `value` becomes the order. See the class doc. */
  @Prop() orderableTarget?: boolean;

  /** Accessible name for the move-up button. */
  @Prop() moveUpLabel: string = 'Move up';

  /** Accessible name for the move-down button. */
  @Prop() moveDownLabel: string = 'Move down';

  /** Announced after one item is reordered. `{item}`, `{position}` and `{total}` are substituted. */
  @Prop() movedLabel: string = '{item} moved to position {position} of {total}';

  /**
   * Announced after several items are reordered at once. `{count}` is substituted; one text
   * per plural form is allowed (`{ one, other }`, JSON in HTML).
   */
  @Prop() itemsMovedLabel: CountTemplate = '{count} items moved';

  /**
   * How a pane header reads its count, after the pane's label ("Available. 5 items"); the
   * visible count is the bare number. `{count}` (in `locale`) is substituted; one text per
   * plural form is allowed (`{ one, other }`, JSON in HTML).
   */
  @Prop() countLabel: CountTemplate = { one: '{count} item', other: '{count} items' };

  /**
   * Announced after items move between the panes. `{count}` (in `locale`) and `{pane}` (the
   * destination pane's label) are substituted; one text per plural form is allowed.
   */
  @Prop() movedToPaneLabel: CountTemplate = '{count} moved to {pane}';

  /**
   * How many items a drag carries (`dragToMove`): the drag preview of several items, and the
   * announcement when a drag starts. `{count}` (in `locale`) is substituted; one text per
   * plural form is allowed (`{ one, other }`, JSON in HTML).
   */
  @Prop() dragCountLabel: CountTemplate = { one: '{count} item', other: '{count} items' };

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** BCP 47 locale for the numbers in labels and announcements; the page's own when unset. */
  @Prop() locale?: string;

  /** CSS class(es) on each pane `<div>` (source and target). */
  @Prop() paneClass?: string;

  /** CSS class(es) on each pane's header `<div>`. */
  @Prop() headerClass?: string;

  /** CSS class(es) forwarded to each pane's `empty-tortilla-listbox` (its own `outerClass`). */
  @Prop() listboxClass?: string;

  /** CSS class(es) on every option row of both panes (each listbox's own `optionClass`). */
  @Prop() optionClass?: string;

  /** CSS class(es) on the controls `<div>` wrapping the two move buttons. */
  @Prop() controlsClass?: string;

  /** CSS class(es) applied to both move `<button>`s. */
  @Prop() moveButtonClass?: string;

  /** CSS class(es) on the target header's reorder group (`orderableTarget`). */
  @Prop() targetControlsClass?: string;

  /** CSS class(es) on each pane's select-all checkbox (`selectAll`). */
  @Prop() selectAllClass?: string;

  /** CSS class(es) on the drag preview of several items (`dragToMove`). */
  @Prop() dragPreviewClass?: string;

  /**
   * How urgently a screen reader hears this component's announcements: `'polite'` (default)
   * waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() live: LiveMode = 'polite';

  // --- Events ---

  /**
   * Fires with the new target-pane values whenever the user moves items in either direction
   * (or reorders them). Cancelable: `preventDefault()` puts them back.
   */
  @Event({ cancelable: true }) emptyTortillaTransferChange!: EventEmitter<string[]>;

  // --- Internal state ---

  /** The full item universe, captured once on load. See the class doc's "Implementation note". */
  @State() private allItems: TransferItem[] = [];

  /** Mirrors each pane's own currently-checked-for-move items (its listbox's own `values`). */
  @State() private sourceChecked: string[] = [];
  @State() private targetChecked: string[] = [];

  /** Which pane (if any) a dragged item currently sits over — drives `data-drag-over`. */
  @State() private dragOverPane: 'source' | 'target' | null = null;

  /** The last move or reorder announcement (the `status` live region). */
  @State() private reorderMessage = '';

  /** The target option a within-pane drag would land on (`orderableTarget` + `dragToMove`). */
  @State() private dragOverValue: string | null = null;

  /** The values a drag carries (the dragged item, or every checked item of its pane with it),
   * and which pane they came from. Plain instance fields, not @State — they don't drive any
   * rendered output directly. */
  private draggingValues: string[] = [];
  private draggingFrom: 'source' | 'target' | null = null;

  /** The `drag-preview` element; its text is written at drag start, outside the render. */
  private dragPreviewEl?: HTMLElement;

  connectedCallback() {
    this.fc.connect(this.host);
  }

  disconnectedCallback() {
    this.fc.disconnect();
  }

  /** The form reads the new list at once, not after the next render. */
  @Watch('value')
  @Watch('required')
  @Watch('disabled')
  onFormStateChange() {
    this.fc.sync();
  }

  /**
   * Back to `defaultValue` (else the list the transfer loaded with), with nothing checked. A
   * reset is not an edit, but a bound model must hear it: Change fires when the list changed,
   * and cannot be prevented.
   */
  formResetCallback() {
    const before = this.target;
    const next = [...(this.defaultValue ?? this.loadedValue ?? [])];
    this.value = next;
    this.clearChecked('source');
    this.clearChecked('target');
    if (before.length === next.length && before.every((v, i) => v === next[i])) return;
    this.emptyTortillaTransferChange.emit(next);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  /**
   * Disabled by an ancestor `<fieldset disabled>` (or the form), rather than by the
   * `disabled` prop — kept out of that reflected prop, so re-enabling the group releases the
   * control again. Read both through `isDisabled`.
   */
  @State() private formDisabled = false;

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
    this.fc.sync();
  }

  /** Nothing checked in `pane` any more. */
  private clearChecked(pane: 'source' | 'target') {
    const listbox = pane === 'source' ? this.sourceListboxEl : this.targetListboxEl;
    if (listbox) listbox.value = [];
    if (pane === 'source') this.sourceChecked = [];
    else this.targetChecked = [];
  }

  /** A user change of the target list, through the cancelable Change. Returns whether it stood. */
  private commit(next: string[]): boolean {
    return commitChange(
      this.emptyTortillaTransferChange,
      next,
      this.target,
      (v) => {
        this.value = v;
      },
      () => this.fc.sync(),
    );
  }

  componentWillLoad() {
    if (this.loadedValue === undefined) {
      // Unset, the list starts from `defaultValue`, else empty.
      if (this.value === undefined || this.value === null) {
        this.value = [...(this.defaultValue ?? [])];
      }
      this.loadedValue = this.target;
    }
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
    // @Prop()/@State() class-field defaults get clobbered to undefined on newSpecPage()'s
    // first pass — initialize explicitly rather than relying on `= '...'`/`= []`.
    if (!this.sourceLabel) this.sourceLabel = 'Available';
    if (!this.targetLabel) this.targetLabel = 'Selected';
    if (!this.sourceChecked) this.sourceChecked = [];
    if (!this.targetChecked) this.targetChecked = [];

    // Read the item universe from the original light-DOM children BEFORE this component's
    // own render() replaces them — see the class doc's "Implementation note" for why each
    // pane re-renders fresh option elements from this captured data instead of re-parenting
    // these original elements later. render() has no <slot> anywhere (there is nowhere for
    // these originals to be consumed), and without one Stencil does NOT remove untouched
    // light-DOM children on its own — they'd otherwise sit here as orphaned, unstyled,
    // ARIA-invalid duplicates (a `role="option"` with no `role="listbox"` ancestor) forever.
    // Remove them explicitly once their data is captured.
    const els = Array.from(
      this.host.querySelectorAll<ListboxOptionElement>('empty-tortilla-listbox-option'),
    );
    this.allItems = els.map((el) => ({
      value: el.value ?? el.getAttribute('value') ?? '',
      label: el.label ?? el.getAttribute('label') ?? el.textContent?.trim() ?? '',
      disabled: el.disabled === true || el.hasAttribute('disabled'),
    }));
    els.forEach((el) => el.remove());
  }

  /**
   * Wired onto each inner listbox rather than filtered in a host `@Listen`, and stopped there.
   *
   * Both listboxes emit `emptyTortillaListboxChange` — their "checked for move" state, shaped
   * `{ values, labels }` — and both would reach a listener on this host once bubbled. That is
   * internal state, not the transfer's value (`emptyTortillaTransferChange`), so it is stopped
   * at the listbox and never leaks to the consumer, whenever their listener was registered.
   * See `shieldInnerEvents`.
   */
  componentDidRender() {
    // Idempotent: the WeakSet means each listbox is wired exactly once, and a render that
    // recreates them wires the new ones.
    this._wireListboxes();
    // A change of the panes re-pushes their selections only once the values have moved (see
    // `resyncPending`).
    if (this.resyncPending) {
      this.resyncPending = false;
      if (this.sourceListboxEl) this.sourceListboxEl.value = [...(this.sourceChecked ?? [])];
      if (this.targetListboxEl) this.targetListboxEl.value = [...(this.targetChecked ?? [])];
    }
    this.fc.sync();
  }

  private _shieldedListboxes = new WeakSet<Element>();

  private _wireListboxes() {
    shieldInnerEvents(
      this.host,
      'empty-tortilla-listbox',
      ['emptyTortillaListboxChange'],
      (e) => this.handleListboxChange(e as CustomEvent<string | string[]>),
      this._shieldedListboxes,
    );
    // The select-all checkboxes' own change (a boolean) is not this component's either. It
    // is applied as the state it reports, never as a toggle: the checkbox is form-associated,
    // and an enclosing form's reset makes it emit its initial (unchecked) state — a toggle
    // would then check the whole pane.
    shieldInnerEvents(
      this.host,
      '[data-part="select-all"]',
      ['emptyTortillaCheckboxChange', 'emptyTortillaCheckboxFocus', 'emptyTortillaCheckboxBlur'],
      (e) => {
        if (e.type !== 'emptyTortillaCheckboxChange') return;
        const pane = (e.currentTarget as HTMLElement).getAttribute('data-pane');
        if (pane === 'source' || pane === 'target')
          this.setPaneAllChecked(pane, !!(e as CustomEvent<boolean>).detail);
      },
      this._shieldedListboxes,
    );
  }

  private handleListboxChange(e: CustomEvent<string | string[]>) {
    if (e.target !== this.sourceListboxEl && e.target !== this.targetListboxEl) return;
    const checked = Array.isArray(e.detail) ? e.detail : [];
    if (e.target === this.sourceListboxEl) {
      this.sourceChecked = checked;
    } else {
      this.targetChecked = checked;
    }
  }

  /** Moves `values` (already-known to be in the source pane) into the target pane. Shared by
   * the move-to-target button and the drag-to-move drop handler. */
  private moveValuesToTarget(values: string[]): boolean {
    if (values.length === 0) return false;
    const next = [...new Set([...this.target, ...values])];
    if (!this.commit(next)) return false;
    this.announcePaneMove(values.length, this.targetLabel);
    return true;
  }

  /** The result of a move between panes, for a screen-reader user who cannot see the counts. */
  private announcePaneMove(count: number, pane: string) {
    this.reorderMessage = nextAnnouncement(
      this.reorderMessage,
      formatCount(
        this.movedToPaneLabel ?? '{count} moved to {pane}',
        count,
        resolveLocale(this.host, this.locale),
        { pane },
      ),
    );
  }

  /** Moves `values` (already-known to be in the target pane) back into the source pane. Shared
   * by the move-to-source button and the drag-to-move drop handler. */
  private moveValuesToSource(values: string[]): boolean {
    if (values.length === 0) return false;
    const movingAway = new Set(values);
    const next = this.target.filter((v) => !movingAway.has(v));
    if (!this.commit(next)) return false;
    this.announcePaneMove(values.length, this.sourceLabel);
    return true;
  }

  private moveToTarget = () => {
    const checked = this.sourceChecked ?? [];
    if (checked.length === 0 || this.isDisabled) return;
    if (this.moveValuesToTarget(checked)) this.clearChecked('source');
  };

  private moveToSource = () => {
    const checked = this.targetChecked ?? [];
    if (checked.length === 0 || this.isDisabled) return;
    if (this.moveValuesToSource(checked)) this.clearChecked('target');
  };

  // --- Move all / select all (opt-in, see the class doc) ---

  private enabledValues(items: TransferItem[]): string[] {
    return items.filter((item) => !item.disabled).map((item) => item.value);
  }

  private paneItems(pane: 'source' | 'target'): TransferItem[] {
    const targetSet = new Set(this.target);
    return this.allItems.filter((item) => targetSet.has(item.value) === (pane === 'target'));
  }

  private moveAllToTarget = () => {
    if (this.isDisabled) return;
    if (this.moveValuesToTarget(this.enabledValues(this.paneItems('source')))) {
      this.clearChecked('source');
    }
  };

  private moveAllToSource = () => {
    if (this.isDisabled) return;
    if (this.moveValuesToSource(this.enabledValues(this.paneItems('target')))) {
      this.clearChecked('target');
    }
  };

  /** Checks every enabled item in `pane` (`all`), or none. A no-op when it already matches. */
  private setPaneAllChecked(pane: 'source' | 'target', all: boolean) {
    if (this.isDisabled) return;
    const enabled = this.enabledValues(this.paneItems(pane));
    const checked = (pane === 'source' ? this.sourceChecked : this.targetChecked) ?? [];
    const next = all ? enabled : [];
    if (next.length === checked.length && next.every((v) => checked.includes(v))) return;
    const listbox = pane === 'source' ? this.sourceListboxEl : this.targetListboxEl;
    if (listbox) listbox.value = [...next];
    if (pane === 'source') this.sourceChecked = next;
    else this.targetChecked = next;
  }

  /**
   * The composed `empty-tortilla-checkbox` (as select's select-all is), not a hand-rolled
   * native one: one tri-state control, one `data-state` vocabulary. Its name stays for
   * assistive tech only — a visually hidden label in its `label` slot. Its change event is
   * handled and stopped in `_wireListboxes`.
   */
  private renderSelectAll(pane: 'source' | 'target', items: TransferItem[]) {
    const enabled = this.enabledValues(items);
    const checked = new Set(pane === 'source' ? this.sourceChecked : this.targetChecked);
    const count = enabled.filter((v) => checked.has(v)).length;
    const all = enabled.length > 0 && count === enabled.length;
    const label = pane === 'source' ? this.sourceLabel : this.targetLabel;
    return (
      <empty-tortilla-checkbox
        /* live-not-forwarded: errorLive: a select-all box is never given an error */
        data-part="select-all"
        data-pane={pane}
        data-state={all ? 'checked' : count > 0 ? 'indeterminate' : 'unchecked'}
        checked={all}
        indeterminate={count > 0 && !all}
        disabled={this.isDisabled || enabled.length === 0}
        inputClass={this.selectAllClass}
      >
        <span slot="label" style={SR_ONLY_STYLE}>
          {fillTemplate(this.selectAllLabel ?? 'Select all in {pane}', { pane: label })}
        </span>
      </empty-tortilla-checkbox>
    );
  }

  // --- Orderable target (opt-in, see the class doc) ---

  /**
   * Shifts every checked target item one place in `direction`, keeping their relative order.
   * A checked item already at the edge, or blocked by another checked item at the edge, stays.
   */
  private moveChecked(direction: -1 | 1) {
    const checked = new Set(this.targetChecked ?? []);
    if (checked.size === 0) return;
    const order = [...this.target];
    const indexes = order.map((v, i) => (checked.has(v) ? i : -1)).filter((i) => i !== -1);
    if (direction === 1) indexes.reverse();
    let moved = 0;
    let boundary = direction === -1 ? -1 : order.length;
    for (const i of indexes) {
      const j = i + direction;
      if (j === boundary || checked.has(order[j])) {
        // Pinned against the edge (or against a checked neighbour that is): the boundary moves in.
        boundary = i;
        continue;
      }
      [order[i], order[j]] = [order[j], order[i]];
      moved++;
    }
    if (moved === 0) return;
    if (!this.commit(order)) return;
    if (checked.size === 1) this.announceMove([...checked][0], order);
    else this.announceItemsMoved(checked.size);
  }

  private announceItemsMoved(count: number) {
    this.reorderMessage = nextAnnouncement(
      this.reorderMessage,
      formatCount(
        this.itemsMovedLabel ?? '{count} items moved',
        count,
        resolveLocale(this.host, this.locale),
      ),
    );
  }

  private announceMove(value: string, order: string[]) {
    const item = this.allItems.find((it) => it.value === value);
    const locale = resolveLocale(this.host, this.locale);
    this.reorderMessage = nextAnnouncement(
      this.reorderMessage,
      fillTemplate(this.movedLabel ?? '{item} moved to position {position} of {total}', {
        item: item?.label ?? value,
        position: formatNumber(order.indexOf(value) + 1, locale),
        total: formatNumber(order.length, locale),
      }),
    );
  }

  /**
   * Drops the dragged items — the dragged one, or every checked one with it — as a block in
   * their current order before `before`, or at the end when `before` is unset. The same move
   * the header buttons make, reached by a drag inside the target pane, and announced the same
   * way.
   */
  private reorderBefore(dragged: string[], before: string | undefined) {
    const order = this.target;
    const moving = new Set(dragged);
    const block = order.filter((v) => moving.has(v));
    if (block.length === 0 || (before && block.includes(before))) return;
    const rest = order.filter((v) => !block.includes(v));
    const at = before ? rest.indexOf(before) : rest.length;
    if (at === -1) return;
    const next = [...rest.slice(0, at), ...block, ...rest.slice(at)];
    if (next.every((v, i) => v === order[i])) return;
    if (!this.commit(next)) return;
    if (block.length === 1) this.announceMove(block[0], next);
    else this.announceItemsMoved(block.length);
  }

  /**
   * When the panes change (a move, a reorder, a write of `value`) the option elements keep
   * their places and take on the values now at their positions (see the render), so each
   * listbox has to be told its selection again — *after* the render that moves the values, or
   * it computes the highlight against the old positions and the wrong rows light up for a
   * frame. Flagged here, pushed from `componentDidRender`.
   */
  private resyncPending = false;

  @Watch('value')
  onPanesChange() {
    this.resyncPending = true;
  }

  private optionValueFromEvent(e: Event): string | undefined {
    return (e.target as HTMLElement | null)?.closest?.<ListboxOptionElement>(
      'empty-tortilla-listbox-option',
    )?.value;
  }

  private moveUp = () => this.moveChecked(-1);
  private moveDown = () => this.moveChecked(1);

  // --- Drag to move (opt-in, see the class doc's "Drag to move" section) ---
  //
  // Events are delegated on each pane's own `<div>` (not bound per-option) — dragstart/
  // dragend/dragover/dragleave/drop all bubble, the same delegation approach `listbox`
  // itself uses for click/keydown on its `<ul>` rather than per-option handlers.

  private handleDragStart = (e: DragEvent, pane: 'source' | 'target') => {
    if (!this.dragToMove || this.isDisabled) return;
    const optionEl = (e.target as HTMLElement)?.closest<ListboxOptionElement>(
      'empty-tortilla-listbox-option',
    );
    const value = optionEl?.value;
    if (!optionEl || optionEl.disabled || !value) {
      e.preventDefault();
      return;
    }
    const checked = this.checkedIn(pane);
    const values = checked.includes(value) ? this.checkedInOrder(pane) : [value];
    this.draggingValues = values.includes(value) ? values : [value];
    this.draggingFrom = pane;
    const count = this.draggingValues.length;
    const text = formatCount(
      this.dragCountLabel ?? DRAG_COUNT,
      count,
      resolveLocale(this.host, this.locale),
    );
    if (e.dataTransfer) {
      e.dataTransfer.setData('text/plain', this.draggingValues.join('\n'));
      e.dataTransfer.effectAllowed = 'move';
      // One item: the browser's own picture of the row says what moves. Several: the preview
      // says how many. A drag image is taken from an element on the page, now, so its text is
      // written here rather than rendered.
      const preview = this.dragPreviewEl;
      if (count > 1 && preview && typeof e.dataTransfer.setDragImage === 'function') {
        preview.textContent = text;
        e.dataTransfer.setDragImage(preview, 0, 0);
      }
    }
    this.reorderMessage = nextAnnouncement(this.reorderMessage, text);
    // In an orderable target the thing being moved is highlighted from the moment the drag
    // starts: an unchecked item becomes the selection on its own; a checked one keeps the
    // whole selection, which will move with it.
    if (pane === 'target' && this.orderableTarget && !checked.includes(value)) {
      this.targetChecked = [value];
      if (this.targetListboxEl) this.targetListboxEl.value = [value];
    }
  };

  /** The checked values of `pane`, as its listbox reported them. */
  private checkedIn(pane: 'source' | 'target'): string[] {
    return (pane === 'source' ? this.sourceChecked : this.targetChecked) ?? [];
  }

  /** The checked, enabled values of `pane`, in the order the pane shows them. */
  private checkedInOrder(pane: 'source' | 'target'): string[] {
    const checked = new Set(this.checkedIn(pane));
    const enabled = new Set(this.enabledValues(this.allItems));
    const shown =
      pane === 'target' && this.orderableTarget
        ? this.target
        : this.paneItems(pane).map((item) => item.value);
    return shown.filter((v) => checked.has(v) && enabled.has(v));
  }

  /** `values` are no longer checked in `pane` (they left it); its other checked items stay. */
  private uncheck(pane: 'source' | 'target', values: string[]) {
    const gone = new Set(values);
    const next = this.checkedIn(pane).filter((v) => !gone.has(v));
    const listbox = pane === 'source' ? this.sourceListboxEl : this.targetListboxEl;
    if (listbox) listbox.value = [...next];
    if (pane === 'source') this.sourceChecked = next;
    else this.targetChecked = next;
  }

  private endDrag() {
    this.dragOverPane = null;
    this.dragOverValue = null;
    this.draggingValues = [];
    this.draggingFrom = null;
  }

  private handleDragEnd = () => this.endDrag();

  /** A drag that started in the target pane and is still over it reorders — when the pane is orderable. */
  private reordering(pane: 'source' | 'target'): boolean {
    return pane === 'target' && this.draggingFrom === 'target' && !!this.orderableTarget;
  }

  private handleDragOver = (e: DragEvent, pane: 'source' | 'target') => {
    if (!this.dragToMove || this.isDisabled || this.draggingFrom === null) return;
    if (this.reordering(pane)) {
      // Inside an orderable target pane the option under the pointer is where the item lands;
      // it is published on that option as `data-drag-over` for the same hover-style hook the
      // panes get. Over the pane but no option means "the end".
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      const over = this.optionValueFromEvent(e);
      const next = over && !this.draggingValues.includes(over) ? over : null;
      if (this.dragOverValue !== next) this.dragOverValue = next;
      return;
    }
    // Otherwise only the pane the drag did NOT originate from is a valid drop target —
    // dropping an item back into its own pane is a no-op transfer doesn't support.
    if (this.draggingFrom === pane) return;
    e.preventDefault(); // required for the browser to allow a drop here at all
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
    if (this.dragOverPane !== pane) this.dragOverPane = pane;
  };

  private handleDragLeave = (_e: DragEvent, pane: 'source' | 'target') => {
    if (this.dragOverPane === pane) this.dragOverPane = null;
    if (pane === 'target' && this.dragOverValue) this.dragOverValue = null;
  };

  private handleDrop = (e: DragEvent, pane: 'source' | 'target') => {
    if (!this.dragToMove || this.isDisabled || this.draggingFrom === null) return;
    const values = this.draggingValues;
    const from = this.draggingFrom;
    if (this.reordering(pane)) {
      e.preventDefault();
      const over = this.optionValueFromEvent(e);
      this.endDrag();
      // Dropped on one of the moving items: nowhere to go.
      if (over && values.includes(over)) return;
      this.reorderBefore(values, over);
      return;
    }
    if (from === pane) return;
    e.preventDefault();
    this.endDrag();
    if (values.length === 0) return;
    // The moved items leave their pane's checked set; any other item the user checked there
    // (a drag of an unchecked item leaves the checked ones behind) stays checked.
    const moved =
      pane === 'target' ? this.moveValuesToTarget(values) : this.moveValuesToSource(values);
    if (moved) this.uncheck(from, values);
  };

  /**
   * A pane header's label and count: shown side by side, read as one phrase. Two adjacent
   * spans ran together in the reader's text ("Available5"); the visible pair is `aria-hidden`
   * and one hidden text node says both, with a pause ("Available. 5 items").
   */
  private renderPaneHeading(
    pane: 'source' | 'target',
    label: string,
    count: number,
    locale: string,
  ) {
    const spoken = joinParts([
      label,
      formatCount(
        this.countLabel ?? { one: '{count} item', other: '{count} items' },
        count,
        locale,
      ),
    ]);
    return [
      <span data-part={`${pane}-label`} aria-hidden="true">
        {label}
      </span>,
      <span data-part={`${pane}-count`} aria-hidden="true">
        {formatNumber(count, locale)}
      </span>,
      <span data-part={`${pane}-heading`} style={SR_ONLY_STYLE}>
        {spoken}
      </span>,
    ];
  }

  render() {
    const target = this.target;
    const targetSet = new Set(target);
    const sourceItems = this.allItems.filter((item) => !targetSet.has(item.value));
    // With an orderable target, `value` is the order; otherwise the source order is kept.
    const byValue = new Map(this.allItems.map((item) => [item.value, item]));
    const targetItems = this.orderableTarget
      ? target.map((v) => byValue.get(v)).filter((item): item is TransferItem => !!item)
      : this.allItems.filter((item) => targetSet.has(item.value));
    const orderable = !!this.orderableTarget;
    const noneChecked = (this.targetChecked ?? []).length === 0;
    // The source pane comes first in the reading direction, so "to target" points forward:
    // right in LTR, left in RTL.
    const rtl = resolveDirection(this.host) === 'rtl';
    // Nothing to move: inert but focusable, so the button that just emptied its pane keeps
    // focus (see the class doc). Only the `disabled` prop disables natively.
    const disabled = this.isDisabled;
    const inert = (empty: boolean) => (!disabled && empty ? 'true' : undefined);
    const locale = resolveLocale(this.host, this.locale);
    // Named as a whole by its own props, else by a `<label for>` pointing at the host.
    const labelledby = this.ariaLabelledby ?? (this.ariaLabel ? undefined : this.fc.labelIds());
    const named = !!this.ariaLabel || !!labelledby || !!this.ariaDescribedby;
    const noSource = (this.sourceChecked ?? []).length === 0;
    const noTarget = (this.targetChecked ?? []).length === 0;
    const noneToTarget = this.enabledValues(sourceItems).length === 0;
    const noneToSource = this.enabledValues(targetItems).length === 0;

    return (
      <div
        data-empty-tortilla-component-name="transfer"
        data-state={disabled ? 'disabled' : 'default'}
        class={this.outerClass}
        role={named ? 'group' : undefined}
        aria-label={this.ariaLabel ?? undefined}
        aria-labelledby={labelledby}
        aria-describedby={this.ariaDescribedby || undefined}
      >
        <SrStatus live={this.live} part="status" text={this.reorderMessage} />
        {this.dragToMove && (
          // No children in the render: its text is written at drag start (see
          // `handleDragStart`), and a render must not put it back.
          <div
            data-part="drag-preview"
            class={this.dragPreviewClass}
            aria-hidden="true"
            style={OFF_SCREEN}
            ref={(el) => (this.dragPreviewEl = el)}
          ></div>
        )}
        <div
          data-part="source-pane"
          data-drag-over={this.dragOverPane === 'source' ? 'true' : undefined}
          class={this.paneClass}
          onDragStart={(e: DragEvent) => this.handleDragStart(e, 'source')}
          onDragEnd={this.handleDragEnd}
          onDragOver={(e: DragEvent) => this.handleDragOver(e, 'source')}
          onDragLeave={(e: DragEvent) => this.handleDragLeave(e, 'source')}
          onDrop={(e: DragEvent) => this.handleDrop(e, 'source')}
        >
          <div data-part="source-header" class={this.headerClass}>
            {this.selectAll && this.renderSelectAll('source', sourceItems)}
            {this.renderPaneHeading('source', this.sourceLabel, sourceItems.length, locale)}
          </div>
          <empty-tortilla-listbox
            multiple
            ariaLabel={this.sourceLabel}
            disabled={disabled}
            outerClass={this.listboxClass}
            optionClass={this.optionClass}
            ref={(el) => (this.sourceListboxEl = el as ListboxElement)}
          >
            {/*
              Unkeyed, as the target pane's are (see there): a keyed patch that took several
              items out of this pane left the rest out of order (Alice and Carol moved, and
              Bob landed after Erin).
            */}
            {sourceItems.map((item) => (
              <empty-tortilla-listbox-option
                value={item.value}
                label={item.label}
                disabled={item.disabled}
                draggable={this.dragToMove && !item.disabled}
              ></empty-tortilla-listbox-option>
            ))}
          </empty-tortilla-listbox>
        </div>

        <div data-part="controls" class={this.controlsClass}>
          <button
            type="button"
            data-part="move-to-target"
            class={this.moveButtonClass}
            disabled={disabled}
            aria-disabled={inert(noSource)}
            aria-label={this.moveToTargetLabel ?? `Move to ${this.targetLabel}`}
            onClick={this.moveToTarget}
          >
            {rtl ? '←' : '→'}
          </button>
          <button
            type="button"
            data-part="move-to-source"
            class={this.moveButtonClass}
            disabled={disabled}
            aria-disabled={inert(noTarget)}
            aria-label={this.moveToSourceLabel ?? `Move to ${this.sourceLabel}`}
            onClick={this.moveToSource}
          >
            {rtl ? '→' : '←'}
          </button>
          {this.moveAll && [
            <button
              type="button"
              data-part="move-all-to-target"
              class={this.moveButtonClass}
              disabled={disabled}
              aria-disabled={inert(noneToTarget)}
              aria-label={fillTemplate(this.moveAllToTargetLabel ?? 'Move all to {pane}', {
                pane: this.targetLabel,
              })}
              onClick={this.moveAllToTarget}
            >
              {rtl ? '⇇' : '⇉'}
            </button>,
            <button
              type="button"
              data-part="move-all-to-source"
              class={this.moveButtonClass}
              disabled={disabled}
              aria-disabled={inert(noneToSource)}
              aria-label={fillTemplate(this.moveAllToSourceLabel ?? 'Move all to {pane}', {
                pane: this.sourceLabel,
              })}
              onClick={this.moveAllToSource}
            >
              {rtl ? '⇉' : '⇇'}
            </button>,
          ]}
        </div>

        <div
          data-part="target-pane"
          data-drag-over={this.dragOverPane === 'target' ? 'true' : undefined}
          class={this.paneClass}
          onDragStart={(e: DragEvent) => this.handleDragStart(e, 'target')}
          onDragEnd={this.handleDragEnd}
          onDragOver={(e: DragEvent) => this.handleDragOver(e, 'target')}
          onDragLeave={(e: DragEvent) => this.handleDragLeave(e, 'target')}
          onDrop={(e: DragEvent) => this.handleDrop(e, 'target')}
        >
          <div data-part="target-header" class={this.headerClass}>
            {this.selectAll && this.renderSelectAll('target', targetItems)}
            {this.renderPaneHeading('target', this.targetLabel, targetItems.length, locale)}
            {orderable && (
              <span data-part="target-controls" class={this.targetControlsClass}>
                <button
                  type="button"
                  data-part="move-up"
                  class={this.moveButtonClass}
                  disabled={disabled || noneChecked}
                  aria-label={this.moveUpLabel ?? 'Move up'}
                  onClick={this.moveUp}
                >
                  ↑
                </button>
                <button
                  type="button"
                  data-part="move-down"
                  class={this.moveButtonClass}
                  disabled={disabled || noneChecked}
                  aria-label={this.moveDownLabel ?? 'Move down'}
                  onClick={this.moveDown}
                >
                  ↓
                </button>
              </span>
            )}
          </div>
          <empty-tortilla-listbox
            multiple
            ariaLabel={this.targetLabel}
            disabled={disabled}
            outerClass={this.listboxClass}
            optionClass={this.optionClass}
            ref={(el) => (this.targetListboxEl = el as ListboxElement)}
          >
            {/*
              Deliberately unkeyed: these options are slotted into the composed listbox, which
              relocates them into its own <ul>, and Stencil's keyed patch does not reliably
              move relocated nodes (a reorder announced correctly with the DOM left as it was,
              in both browsers). Patched by index instead, an option element stays put and
              takes on the value now at its position; the listbox's selection is re-pushed
              after every change of the panes so the highlight follows the value, not the slot.
            */}
            {targetItems.map((item) => (
              <empty-tortilla-listbox-option
                value={item.value}
                label={item.label}
                disabled={item.disabled}
                draggable={this.dragToMove && !item.disabled}
                data-drag-over={orderable && this.dragOverValue === item.value ? 'true' : undefined}
              ></empty-tortilla-listbox-option>
            ))}
          </empty-tortilla-listbox>
        </div>
      </div>
    );
  }
}
