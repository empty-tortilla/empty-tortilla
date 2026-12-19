import {
  Component,
  Element,
  Event,
  EventEmitter,
  Listen,
  Method,
  Prop,
  State,
  forceUpdate,
  h,
} from '@stencil/core';
import { logicalArrowKey } from '../../../utils/direction';
import { createFocusHandOver } from '../../../utils/hand-focus';
import { hasModifier } from '../../../utils/keys';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { applyRovingTabindex } from '../../../utils/roving-focus';
import { createTypeahead, isTypeaheadKey } from '../../../utils/typeahead';
import { whileConnected } from '../../../utils/while-connected';
import { adoptHostAria } from '../../../utils/form-control';

interface TreeItemEl extends HTMLElement {
  value?: string;
  selected: boolean;
  expanded: boolean;
  checkable: boolean;
  checked: boolean;
  indeterminate: boolean;
}

/** An item's value: the property, which is there before the item renders, else the attribute. */
const itemValue = (item: Element): string =>
  (item as TreeItemEl).value ?? item.getAttribute('value') ?? '';

/**
 * `empty-tortilla-tree` — headless tree view: the WAI-ARIA APG tree pattern over
 * nested `empty-tortilla-tree-item`s.
 *
 * ```html
 * <empty-tortilla-tree aria-label="Files" default-expanded="src">
 *   <empty-tortilla-tree-item value="src" label="src">
 *     <empty-tortilla-tree-item value="index" label="index.ts"></empty-tortilla-tree-item>
 *   </empty-tortilla-tree-item>
 * </empty-tortilla-tree>
 * ```
 *
 * The tree owns selection (`multiple` for a set) and expansion; each item reports a select,
 * toggle or activate intent and is told its `selected`/`expanded` state back.
 *
 * ## Keyboard
 * One Tab stop for the whole tree (roving tabindex): the row last focused — initially the
 * selected row, or the first — carries `tabindex="0"`, every other row `-1`, so leaving the
 * tree costs one Tab press however many rows it shows. Movement deliberately does not wrap:
 * the APG tree pattern stops at the first and last row, unlike a menu or a tablist.
 * The tree's own box takes focus as well (`tabindex="-1"`, so never by Tab) and passes it to
 * that row at once: a screen reader that sets focus on the tree itself (NVDA's Tab from its
 * reading cursor, in Firefox) lands on the row, where Tab would have gone.
 *
 * The arrows only move; one key opens and closes:
 * - **Enter** — the row's default action (APG "activate"): a branch opens or closes, a leaf
 *   selects (with `expandOnSelect` a branch selects *and* toggles, as a click does). It is
 *   the *only* key that opens or closes a branch.
 * - **Space** — selects the row.
 * - **`*`** — opens every branch at the row's level.
 * - **Typeahead** — a printable character moves focus to the next visible row whose label
 *   starts with it; characters typed within half a second build one query ("sr" → `src`), a
 *   repeated single character cycles through the matches. Focus only, never selection.
 * - `orientation="vertical"` (default, an indented list): Up/Down walk the visible rows,
 *   Right steps into an open branch (a closed one stays closed), Left steps out to the parent
 *   (the branch stays open).
 * - `orientation="horizontal"` (a top-down chart: siblings in a row, children below): the
 *   same map turned — Left/Right walk the siblings, Down steps into an open branch, Up steps
 *   out to the parent. Exposed as `aria-orientation`.
 * - `Home`/`End` — first and last row of the walk.
 * - **`multiple`** also switches on the APG's multi-select keys, on the *other* axis so
 *   nothing collides: Shift + next/prev moves and selects the range from the anchor (the
 *   last node selected or deselected by Space or a click) to the focused node — walking
 *   back shrinks the range, the Explorer model, rather than the APG's literal toggle —
 *   Shift+Space selects that same range without moving,
 *   Ctrl+Shift+Home / Ctrl+Shift+End select from the focused node to the first / last, Ctrl+A
 *   selects every visible node.
 *
 * This departs from the APG's vertical map on one point, by design: there Right opens a
 * closed branch and Left closes an open one, so a walk through the tree keeps toggling
 * branches. Here the arrows never change what is open, and Enter is the one toggle in both
 * orientations — every branch stays reachable and operable from the keyboard (WCAG 2.1.1),
 * the map is the same whichever way the tree is drawn, and focus goes only where you point it.
 * The inline arrows mirror under RTL in both orientations, as the APG specifies for trees.
 * Alt, and Ctrl/Meta outside the multi-select combinations above, leave the arrows, Home and
 * End to the browser (Alt+ArrowLeft is Back). A disabled row stays focusable but is never
 * selected, by Shift+Space either.
 *
 * ## Items added or removed after load
 * The tree watches its subtree: a row removed while it held the Tab stop hands it on, rows
 * added later get the tree's selection, expansion and check state, a leaf that receives
 * children becomes a branch (and a branch that loses them a leaf), and an item put directly
 * on the tree (or on an item) joins its `role="tree"` (or `role="group"`) in place.
 *
 * ## Methods
 * - `expandAll()` / `collapseAll()` — open or close every branch (the APG's `*` is per level).
 *   Collapsing moves focus that sat in a now-hidden row to its top-level row.
 *
 * ## Checkable (tri-state)
 * `checkable` gives every row a checkbox state: `aria-checked="true|false|mixed"` and a
 * `checkbox` indicator part on the item. Space (or a click on the indicator) toggles: checking
 * a branch checks its whole subtree, and children roll up — a branch reads `mixed` while some
 * but not all of its leaves are checked. The value is the set of checked **leaves**
 * (`emptyTortillaTreeCheck`, `defaultChecked`); selection and expansion are untouched, so a tree
 * can be selectable and checkable at once (Space checks, Enter still activates).
 *
 * ## Slots
 * - (default) — `empty-tortilla-tree-item` elements
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`; each item has its own `outerClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="tree"]`; items are
 *   `[data-empty-tortilla-component-name="tree-item"]` one level deeper
 * - **State CSS**: `[data-empty-tortilla-component-name="tree"][data-state="disabled|default"]`
 *
 * The outer element (the `<div role="tree">`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="tree"]` or the `empty-tortilla-tree` tag.
 */
@Component({
  tag: 'empty-tortilla-tree',
  shadow: false,
})
export class EmptyTortillaTree {
  @Element() host!: HTMLElement;

  /**
   * Allows more than one item to be selected; `emptyTortillaTreeChange` then carries an array,
   * and the APG's multi-select keys are on: Shift + next/prev selects the range from the
   * anchor to the focused node as you move, Shift+Space selects that range in place,
   * Ctrl+Shift+Home/End select to the ends, Ctrl+A selects all.
   */
  @Prop() multiple: boolean = false;

  /** Disables the whole tree. */
  @Prop({ reflect: true }) disabled: boolean = false;

  /**
   * Initially selected value(s) (uncontrolled). With `multiple`, it takes a list the way
   * `defaultExpanded` does: a comma-separated string is split on commas, an array is taken
   * verbatim. Without `multiple` a string is one value, taken whole (commas included), and an
   * array contributes only its first entry.
   */
  @Prop() defaultSelected?: string | string[];
  /**
   * Initially-expanded values. A comma-separated string is split on commas (the original
   * form); an array is taken verbatim, which is the only safe option when a value can itself
   * contain a comma — `empty-tortilla-cascader`'s vertical mode keys its items by full path,
   * so its values routinely would.
   */
  @Prop() defaultExpanded?: string | string[];
  /**
   * When `true`, selecting a branch item also toggles its expansion, so a single click both
   * chooses a branch and reveals its children. Off by default: the APG tree pattern keeps
   * the two separate (the twisty expands, the row selects), and that stays the behaviour for
   * every existing consumer. Turned on by `empty-tortilla-cascader`'s vertical mode, where
   * clicking a branch is precisely the gesture that should open it.
   */
  @Prop() expandOnSelect: boolean = false;

  /**
   * Which way the tree is laid out, for the arrow keys: `vertical` is an indented list,
   * `horizontal` a chart with siblings side by side and children below. The arrows only
   * move in either; Enter opens and closes.
   */
  @Prop({ reflect: true }) orientation: 'vertical' | 'horizontal' = 'vertical';

  /** Accessible name for the tree. An `aria-label` on the host is moved here. */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /**
   * Id(s) of the element(s) that name the tree — a visible heading or label. Takes the place
   * of `ariaLabel` (and its `Tree` fallback) when set. An `aria-labelledby` on the host is
   * moved here.
   */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /**
   * Id(s) of the element(s) that describe the tree (its `role="tree"` element), rendered on it. A
   * host `aria-describedby` lands here, as does the helper and error an `empty-tortilla-field`
   * around it forwards.
   */
  @Prop() ariaDescribedby?: string;

  /** Tri-state checkboxes on every row (see above). */
  @Prop() checkable: boolean = false;

  /** Leaves checked at load (array, or a comma-separated string). */
  @Prop() defaultChecked?: string | string[];

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /**
   * Fires when the user changes the selection: the selected value (`null` once nothing is
   * selected), or the array of values with `multiple`.
   */
  @Event({ bubbles: true, composed: true })
  emptyTortillaTreeChange!: EventEmitter<string | string[] | null>;

  /** Fires when the user changes the checked leaves (`checkable`): the checked values. */
  @Event({ bubbles: true, composed: true })
  emptyTortillaTreeCheck!: EventEmitter<string[]>;

  @State() private selectedValues!: Set<string>;
  @State() private expandedValues!: Set<string>;
  /** The checked leaves (`checkable`). */
  @State() private checkedValues!: Set<string>;

  componentWillLoad() {
    // A host aria-label names a role-less custom element: it moves to the tree.
    const aria = adoptHostAria(this.host, {
      ariaLabel: this.ariaLabel ?? undefined,
      ariaLabelledby: this.ariaLabelledby,
    });
    if (aria.ariaLabel) this.ariaLabel = aria.ariaLabel;
    if (aria.ariaLabelledby) this.ariaLabelledby = aria.ariaLabelledby;
    this.selectedValues = new Set(this.parseSelected(this.defaultSelected));
    this.expandedValues = new Set(this.parseExpanded(this.defaultExpanded));
    this.checkedValues = new Set(this.parseExpanded(this.defaultChecked));
    // Before the items' first render, not after it: an item renders once the tree has, so
    // it paints with the defaults. Told only in `componentDidLoad`, a tree created by a
    // re-render (a panel opening) painted a frame collapsed and unselected first.
    this.notifyChildren();
  }

  // ─── Checkable ───────────────────────────────────────────────────────────────

  /** The leaf items under (and including) an item host. */
  private leavesOf(host: Element): string[] {
    const all = Array.from(host.querySelectorAll('empty-tortilla-tree-item'));
    const leaves = all.filter((it) => !it.querySelector('empty-tortilla-tree-item'));
    if (leaves.length === 0) return [itemValue(host)];
    return leaves.map(itemValue);
  }

  private checkedStateOf(host: Element): 'true' | 'false' | 'mixed' {
    const leaves = this.leavesOf(host);
    const n = leaves.filter((v) => this.checkedValues.has(v)).length;
    if (n === 0) return 'false';
    return n === leaves.length ? 'true' : 'mixed';
  }

  @Listen('emptyTortillaTreeItemCheck')
  handleItemCheck(e: CustomEvent<{ value: string }>) {
    e.stopPropagation();
    if (this.disabled || !this.checkable) return;
    const host = (e.target as HTMLElement | null)?.closest?.('empty-tortilla-tree-item');
    if (!host) return;
    const leaves = this.leavesOf(host);
    const next = new Set(this.checkedValues);
    // A branch that is fully checked clears; anything else (unchecked, mixed) fills.
    const allChecked = leaves.every((v) => next.has(v));
    for (const v of leaves) {
      if (allChecked) next.delete(v);
      else next.add(v);
    }
    this.checkedValues = next;
    this.notifyChildren();
    this.emptyTortillaTreeCheck.emit([...next]);
  }

  /** `defaultSelected`: a list with `multiple` (like `parseExpanded`), else one value at most. */
  private parseSelected(input: string | string[] | undefined): string[] {
    if (this.multiple) return this.parseExpanded(input);
    const first = Array.isArray(input) ? input.find(Boolean) : input;
    return first ? [first] : [];
  }

  /** Array form is verbatim; string form keeps the original comma-split-and-trim behaviour. */
  private parseExpanded(input: string | string[] | undefined): string[] {
    if (!input) return [];
    if (Array.isArray(input)) return input.filter(Boolean);
    return input
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
  }

  /** The rendered `role="tree"` box. */
  private rootEl?: HTMLElement;

  /** The subtree observer; re-attached after a DOM move. */
  private wiring = whileConnected(() =>
    observeChildren(this.host, () => this.syncChildren(), { subtree: true }),
  );

  connectedCallback() {
    if (this.wiring.resume()) this.syncChildren();
  }

  componentDidLoad() {
    this.notifyChildren();
    this.syncRoving();
    this.wiring.start();
  }

  componentDidRender() {
    this.syncRoving();
  }

  disconnectedCallback() {
    this.typeaheadState.clear();
    this.wiring.stop();
  }

  /**
   * Items came or went, or a new item rendered its row. Unfiltered and idempotent: the
   * mutations it causes (an adopted item, a re-rendered branch) call it again and settle.
   */
  private syncChildren() {
    // An item left on the tree host, or on an item's host, joins the box it belongs in.
    this.adoptItems(this.host, this.rootEl);
    this.host.querySelectorAll<HTMLElement>('empty-tortilla-tree-item').forEach((item) => {
      const own = this.ownRoot(item);
      if (!own) return; // not rendered yet: its first render reads the DOM as it is now
      const group = Array.from(own.children).find(
        (el) => el.getAttribute('data-part') === 'children',
      ) as HTMLElement | undefined;
      // A leaf that got children, or a branch that lost them, re-renders its row and group.
      if (!!item.querySelector('empty-tortilla-tree-item') !== !!group) forceUpdate(item);
      else this.adoptItems(item, group);
    });
    if (this.rovingRow && !this.rovingRow.isConnected) this.rovingRow = null;
    this.notifyChildren();
    this.syncRoving();
  }

  /** A tree-item host's own rendered root (its children's roots sit deeper). */
  private ownRoot(item: HTMLElement): HTMLElement | undefined {
    return Array.from(item.children).find(
      (el) => el.getAttribute('data-empty-tortilla-component-name') === 'tree-item',
    ) as HTMLElement | undefined;
  }

  /** Moves tree-items that sit directly on `host` into `box`, keeping them before or after the rendered root. */
  private adoptItems(host: HTMLElement, box: HTMLElement | null | undefined) {
    if (!box) return;
    const isItem = (el: Element) => el.tagName.toLowerCase() === 'empty-tortilla-tree-item';
    const root = Array.from(host.children).find((el) => el.contains(box));
    const leading = (el: HTMLElement) =>
      !!root && !!(el.compareDocumentPosition(root) & Node.DOCUMENT_POSITION_FOLLOWING);
    adoptStrays(host, box, {
      accept: (el) => isItem(el) && leading(el),
      before: Array.from(box.children).find(isItem) ?? null,
    });
    adoptStrays(host, box, { accept: isItem });
  }

  /** Opens every branch. */
  @Method()
  async expandAll(): Promise<void> {
    const next = new Set(this.expandedValues);
    this.host.querySelectorAll('empty-tortilla-tree-item').forEach((item) => {
      if (item.querySelector('empty-tortilla-tree-item'))
        next.add(item.getAttribute('value') ?? '');
    });
    this.expandedValues = next;
    this.notifyChildren();
  }

  /** Closes every branch; focus inside a row that hides moves to its top-level row. */
  @Method()
  async collapseAll(): Promise<void> {
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    let top: Element | null = null;
    if (active && this.host.contains(active)) {
      let item = active.closest('empty-tortilla-tree-item');
      while (item?.parentElement?.closest('empty-tortilla-tree-item')) {
        item = item.parentElement.closest('empty-tortilla-tree-item');
      }
      top = item;
    }
    this.expandedValues = new Set();
    this.notifyChildren();
    if (top) {
      const row = this.rowOf(top);
      if (row && row !== active) {
        this.rovingRow = row;
        row.focus();
      }
    }
  }

  private typeaheadState = createTypeahead();

  /**
   * Typeahead: focus the next visible, enabled row whose label starts with the typed query
   * (`utils/typeahead`: the same character again cycles, a longer query keeps the row that
   * already matches).
   */
  private typeahead(char: string, active: HTMLElement) {
    const rows = this.getVisibleItems();
    const at = this.typeaheadState.next(
      char,
      rows.map((r) => this.rowLabel(r)),
      rows.indexOf(active),
      (i) => rows[i].getAttribute('aria-disabled') === 'true',
    );
    if (at !== -1) rows[at].focus();
  }

  /** A row's label text: its `label` slot, else the item's `label` prop — never the icon. */
  private rowLabel(row: HTMLElement): string {
    const slotted = row.querySelector('[slot="label"]');
    if (slotted) return (slotted.textContent ?? '').trim();
    const host = row.closest('empty-tortilla-tree-item') as
      | (HTMLElement & { label?: string })
      | null;
    return (host?.label ?? row.querySelector('[data-part="label"]')?.textContent ?? '').trim();
  }

  /** The row that holds the Tab stop, as an element — survives rows appearing and hiding. */
  private rovingRow: HTMLElement | null = null;

  /**
   * The node a Shift range extends from — the last one selected or deselected by Space or a
   * click — and the selection as it stood then. A Shift+move or Shift+Space replaces the
   * selection with that base plus the range from the anchor to the focused node, so walking
   * back shrinks the range instead of toggling nodes one by one (the Explorer / VS Code model).
   */
  private anchorValue?: string;
  private anchorBase: Set<string> = new Set();

  /**
   * Writes the single Tab stop onto the visible rows: the last-focused row if it is still
   * visible, else the selected row, else the first enabled one.
   */
  private syncRoving() {
    const all = Array.from(this.host.querySelectorAll<HTMLElement>('[data-part="item"]'));
    const visible = this.getVisibleItems();
    // A row that just got hidden (its branch collapsed) may still carry the Tab stop.
    const shown = new Set(visible);
    all.forEach((el) => {
      if (!shown.has(el)) el.setAttribute('tabindex', '-1');
    });
    if (visible.length === 0) return;
    const enabled = (el: HTMLElement) =>
      !this.disabled && el.getAttribute('aria-disabled') !== 'true';
    let index = this.rovingRow ? visible.indexOf(this.rovingRow) : -1;
    if (index === -1) {
      // Seeded from the tree's own selection, not from the rows' `aria-selected`: the rows
      // re-render asynchronously after `notifyChildren`, and this runs before they have.
      index = visible.findIndex((el) => {
        const value = el.closest('empty-tortilla-tree-item')?.getAttribute('value') ?? '';
        return this.selectedValues.has(value) && enabled(el);
      });
    }
    applyRovingTabindex(visible, index, enabled);
  }

  /**
   * The tree's box takes focus for its row (`tabindex="-1"`, never by Tab): a reader that
   * moves focus itself to what follows its cursor (NVDA's Tab in browse mode) is given the
   * box by Firefox, which reports every `role="tree"` as taking focus. It took none, so that
   * Tab did nothing and the tree was out of reach from the text above it
   * (`utils/hand-focus.ts`). Not while disabled: no row is a Tab stop then.
   */
  private handOver = createFocusHandOver(() => (this.disabled ? null : this.rootEl));

  @Listen('pointerdown', { capture: true })
  handlePress(e: PointerEvent) {
    this.handOver.press(e);
  }

  @Listen('focusin')
  handleFocusIn(e: FocusEvent) {
    this.handOver.focus(e);
    const row = (e.target as HTMLElement | null)?.closest?.(
      '[data-part="item"]',
    ) as HTMLElement | null;
    if (!row || !this.host.contains(row)) return;
    if (row !== this.rovingRow) {
      this.rovingRow = row;
      this.syncRoving();
    }
  }

  @Listen('emptyTortillaTreeItemSelect')
  handleItemSelect(e: CustomEvent<{ value: string }>) {
    if (this.disabled) return;
    e.stopPropagation();
    const itemHost = (e.target as HTMLElement | null)?.closest?.('empty-tortilla-tree-item');
    this.applySelect(e.detail.value, !!itemHost?.querySelector('empty-tortilla-tree-item'));
  }

  /** Enter: a branch's default action is to open or close, a leaf's to select. */
  @Listen('emptyTortillaTreeItemActivate')
  handleItemActivate(e: CustomEvent<{ value: string; branch: boolean }>) {
    if (this.disabled) return;
    e.stopPropagation();
    const { value, branch } = e.detail;
    if (branch && !this.expandOnSelect) this.setExpanded(value, !this.expandedValues.has(value));
    else this.applySelect(value, branch);
  }

  private applySelect(value: string, isBranch: boolean) {
    let next: Set<string>;
    if (this.multiple) {
      next = new Set(this.selectedValues);
      if (next.has(value)) next.delete(value);
      else next.add(value);
    } else {
      next = this.selectedValues.has(value) ? new Set() : new Set([value]);
    }
    this.selectedValues = next;
    this.anchorValue = value;
    this.anchorBase = new Set(next);

    // With expandOnSelect, a branch's row does double duty: it selects AND toggles. Done
    // before notifyChildren() so a single pass pushes both new states to the children.
    // Branch-ness is read from the item element itself (the same live-DOM check tree-item's
    // own render() makes) rather than from any cached model, so it stays correct for a tree
    // whose children were added after load.
    if (this.expandOnSelect && isBranch) {
      const nextExpanded = new Set(this.expandedValues);
      if (nextExpanded.has(value)) nextExpanded.delete(value);
      else nextExpanded.add(value);
      this.expandedValues = nextExpanded;
    }

    this.notifyChildren();
    this.emptyTortillaTreeChange.emit(this.multiple ? [...next] : ([...next][0] ?? null));
  }

  @Listen('emptyTortillaTreeItemToggle')
  handleItemToggle(e: CustomEvent<{ value: string }>) {
    if (this.disabled) return;
    e.stopPropagation();
    this.setExpanded(e.detail.value, !this.expandedValues.has(e.detail.value));
  }

  private setExpanded(value: string, open: boolean) {
    if (this.expandedValues.has(value) === open) return;
    const next = new Set(this.expandedValues);
    if (open) next.add(value);
    else next.delete(value);
    this.expandedValues = next;
    this.notifyChildren();
  }

  @Listen('keydown')
  handleKeyDown(e: KeyboardEvent) {
    if (this.disabled) return;
    const active = document.activeElement as HTMLElement | null;
    if (!active || !this.host.contains(active)) return;
    if (active.getAttribute('data-part') !== 'item') return;
    const itemHost = active.closest('empty-tortilla-tree-item') as HTMLElement | null;
    if (!itemHost) return;

    const horizontal = (this.orientation ?? 'vertical') === 'horizontal';
    // Normalised so the cases below read as pure LTR. The APG is explicit for trees: the
    // inline arrows swap in an RTL layout, whichever axis they serve here.
    const key = logicalArrowKey(e.key, this.host);
    const keys = horizontal
      ? { next: 'ArrowRight', prev: 'ArrowLeft', into: 'ArrowDown', out: 'ArrowUp' }
      : { next: 'ArrowDown', prev: 'ArrowUp', into: 'ArrowRight', out: 'ArrowLeft' };
    // What next/prev/Home/End walk: every visible row in an indented list, the row's
    // siblings in a chart (a child sits below its parent there, not after it).
    const walk = horizontal ? this.siblingRows(itemHost) : this.getVisibleItems();
    const idx = walk.indexOf(active);
    const value = itemHost.getAttribute('value') ?? '';
    const isBranch = !!itemHost.querySelector('empty-tortilla-tree-item');
    const isOpen = this.expandedValues.has(value);

    const range = Boolean(this.multiple);
    const ctrl = e.ctrlKey || e.metaKey;
    // Alt+Arrow is the browser's Back/Forward: no binding here owns Alt.
    if (hasModifier(e, ['shift', 'ctrl', 'meta'])) return;

    if (e.key === ' ' && e.shiftKey) {
      // Space itself is the item's; Shift+Space reaches here untouched.
      e.preventDefault();
      // A disabled row is focusable, never selected (the range path skips it too).
      if (active.getAttribute('aria-disabled') === 'true') return;
      if (range) this.selectRange(walk, this.anchorValue, value);
      else this.applySelect(value, isBranch);
    } else if (range && ctrl && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      this.selectRows(this.getVisibleItems(), value);
    } else if (range && ctrl && e.shiftKey && (key === 'Home' || key === 'End')) {
      e.preventDefault();
      this.selectRows(key === 'Home' ? walk.slice(0, idx + 1) : walk.slice(idx), value);
    } else if (ctrl) {
      // Ctrl/Cmd + a movement key is the browser's (Cmd+ArrowLeft is Back on macOS).
      return;
    } else if ((key === keys.next || key === keys.prev) && e.shiftKey && range) {
      e.preventDefault();
      const target = walk[key === keys.next ? idx + 1 : idx - 1];
      if (!target) return;
      target.focus();
      const targetValue = this.rowValue(target);
      if (targetValue !== undefined) this.selectRange(walk, this.anchorValue, targetValue);
    } else if (key === keys.next) {
      e.preventDefault();
      walk[idx + 1]?.focus();
    } else if (key === keys.prev) {
      e.preventDefault();
      walk[idx - 1]?.focus();
    } else if (key === 'Home') {
      e.preventDefault();
      walk[0]?.focus();
    } else if (key === 'End') {
      e.preventDefault();
      walk[walk.length - 1]?.focus();
    } else if (key === keys.into) {
      e.preventDefault();
      // Movement only: into an open branch's first child. A closed branch stays closed —
      // Enter is the one key that opens it.
      if (isBranch && isOpen) this.childRows(itemHost)[0]?.focus();
    } else if (key === keys.out) {
      e.preventDefault();
      // Movement only: to the parent row, the branch left open.
      this.parentRow(itemHost)?.focus();
    } else if (e.key === '*') {
      e.preventDefault();
      const next = new Set(this.expandedValues);
      for (const host of this.siblingHosts(itemHost)) {
        if (host.querySelector('empty-tortilla-tree-item')) {
          next.add(host.getAttribute('value') ?? '');
        }
      }
      this.expandedValues = next;
      this.notifyChildren();
    } else if (isTypeaheadKey(e)) {
      e.preventDefault();
      this.typeahead(e.key, active);
    }
  }

  private rowValue(row: HTMLElement): string | undefined {
    return row.closest('empty-tortilla-tree-item')?.getAttribute('value') ?? undefined;
  }

  /**
   * Shift+move / Shift+Space: the selection becomes the anchor's base plus every node from
   * the anchor to the focused one. The anchor stays put, so the range follows focus.
   */
  private selectRange(walk: HTMLElement[], from: string | undefined, to: string) {
    const values = walk.map((r) => this.rowValue(r));
    const a = from === undefined ? -1 : values.indexOf(from);
    const b = values.indexOf(to);
    if (b < 0) return;
    if (a < 0) {
      // No anchor yet (or it is out of this walk): the focused node starts one.
      this.anchorValue = to;
      this.anchorBase = new Set(this.selectedValues);
    }
    const [lo, hi] = a < 0 ? [b, b] : [Math.min(a, b), Math.max(a, b)];
    this.commitSelection(this.withRows(this.anchorBase, walk.slice(lo, hi + 1)));
  }

  /** Ctrl+A, Ctrl+Shift+Home/End: the rows added to the current selection, which becomes the new base. */
  private selectRows(rows: HTMLElement[], focusedValue: string) {
    const next = this.withRows(this.selectedValues, rows);
    this.anchorValue = focusedValue;
    this.anchorBase = new Set(next);
    this.commitSelection(next);
  }

  private withRows(base: Set<string>, rows: HTMLElement[]): Set<string> {
    const next = new Set(base);
    for (const row of rows) {
      if (row.getAttribute('aria-disabled') === 'true') continue;
      const v = this.rowValue(row);
      if (v !== undefined) next.add(v);
    }
    return next;
  }

  private commitSelection(next: Set<string>) {
    this.selectedValues = next;
    this.notifyChildren();
    this.emptyTortillaTreeChange.emit([...next]);
  }

  /** An item's own row: the first `item` part under it (its children's rows come later). */
  private rowOf(host: Element): HTMLElement | null {
    return host.querySelector<HTMLElement>('[data-part="item"]');
  }

  private siblingHosts(host: HTMLElement): HTMLElement[] {
    return Array.from(host.parentElement?.children ?? []).filter(
      (el): el is HTMLElement => el.tagName.toLowerCase() === 'empty-tortilla-tree-item',
    );
  }

  private siblingRows(host: HTMLElement): HTMLElement[] {
    return this.siblingHosts(host)
      .map((h) => this.rowOf(h))
      .filter((r): r is HTMLElement => !!r);
  }

  private childRows(host: HTMLElement): HTMLElement[] {
    const group = host.querySelector('[data-part="children"]');
    if (!group) return [];
    return Array.from(group.children)
      .filter((el) => el.tagName.toLowerCase() === 'empty-tortilla-tree-item')
      .map((h) => this.rowOf(h))
      .filter((r): r is HTMLElement => !!r);
  }

  private parentRow(host: HTMLElement): HTMLElement | null {
    const parent = host.parentElement?.closest('empty-tortilla-tree-item');
    return parent ? this.rowOf(parent) : null;
  }

  private getVisibleItems(): HTMLElement[] {
    return Array.from(this.host.querySelectorAll<HTMLElement>('[data-part="item"]')).filter(
      (el) => {
        let p = el.parentElement;
        while (p && p !== this.host) {
          if (p.getAttribute('data-part') === 'children' && p.hasAttribute('hidden')) return false;
          p = p.parentElement;
        }
        return true;
      },
    );
  }

  /**
   * Tells every item its state. Also from `componentWillLoad`, when an item a framework (or a
   * composing component) created has its `value` as a property only: the item reflects it to
   * the attribute when it renders.
   */
  private notifyChildren() {
    const checkable = this.checkable ?? false;
    this.host.querySelectorAll<TreeItemEl>('empty-tortilla-tree-item').forEach((item) => {
      const val = itemValue(item);
      item.selected = this.selectedValues.has(val);
      item.expanded = this.expandedValues.has(val);
      item.checkable = checkable;
      if (checkable) {
        const state = this.checkedStateOf(item);
        item.checked = state === 'true';
        item.indeterminate = state === 'mixed';
      }
    });
  }

  render() {
    return (
      <div
        ref={(el) => (this.rootEl = el)}
        data-empty-tortilla-component-name="tree"
        class={this.outerClass}
        role="tree"
        aria-orientation={
          (this.orientation ?? 'vertical') === 'horizontal' ? 'horizontal' : undefined
        }
        aria-label={this.ariaLabelledby ? (this.ariaLabel ?? undefined) : this.ariaLabel || 'Tree'}
        aria-labelledby={this.ariaLabelledby}
        aria-describedby={this.ariaDescribedby || undefined}
        aria-multiselectable={this.multiple ? 'true' : undefined}
        aria-disabled={this.disabled ? 'true' : undefined}
        data-state={this.disabled ? 'disabled' : 'default'}
        // Takes focus for its row: see `handOver`.
        tabindex={this.disabled ? undefined : '-1'}
      >
        <slot />
      </div>
    );
  }
}
