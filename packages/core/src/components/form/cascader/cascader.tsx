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
import { hasSlotContent } from '../../../utils/slots';
import {
  adoptHostAria,
  commitChange,
  controlState,
  describedBy,
  formControl,
  hasHelper,
} from '../../../utils/form-control';
import { toList } from '../../../utils/prop-value';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import type { Placement, Strategy } from '../../../utils/floating';
import { createSelectTrigger, SelectTrigger } from '../../../utils/select-trigger';
import { shieldInnerEvents } from '../../../utils/shield-events';
import { logicalArrowKey } from '../../../utils/direction';
import { uniqueId } from '../../../utils/id';
import { focusWhenReady } from '../../../utils/focusable';
import { type LiveMode } from '../../../utils/live';

interface CascaderNode {
  value: string;
  label: string;
  disabled: boolean;
  children?: CascaderNode[];
}

interface CascaderOptionElement extends HTMLElement {
  value?: string;
  label?: string;
  disabled?: boolean;
}

/** One option element's own fields, read from its props with its attributes as fallback. */
function readOptionFields(el: CascaderOptionElement): Omit<CascaderNode, 'children'> {
  return {
    value: el.value ?? el.getAttribute('value') ?? '',
    label: el.label ?? el.getAttribute('label') ?? el.textContent?.trim() ?? '',
    disabled: el.disabled === true || el.hasAttribute('disabled'),
  };
}

interface ListboxElement extends HTMLElement {
  value?: string | string[] | null;
}

/**
 * `empty-tortilla-cascader` — headless hierarchical select ("cascading" dropdown).
 *
 * Composes `empty-tortilla-popover` (positioning/outside-click/Escape) and one
 * `empty-tortilla-listbox` per revealed level — no new positioning or single-select keyboard
 * logic of its own. Selecting an option in one column either reveals the next column (the
 * option has children) or commits the full path and closes the panel (the option is a leaf).
 *
 * Place the full option tree as nested `empty-tortilla-cascader-option` elements in the
 * default slot:
 *
 * ```html
 * <empty-tortilla-cascader label="Location" placeholder="Select a location">
 *   <empty-tortilla-cascader-option value="ny" label="New York">
 *     <empty-tortilla-cascader-option value="nyc" label="New York City">
 *       <empty-tortilla-cascader-option value="manhattan" label="Manhattan"></empty-tortilla-cascader-option>
 *     </empty-tortilla-cascader-option>
 *   </empty-tortilla-cascader-option>
 *   <empty-tortilla-cascader-option value="ca" label="California"></empty-tortilla-cascader-option>
 * </empty-tortilla-cascader>
 * ```
 *
 * `value` is the full path from root to the selected node (`['ny', 'nyc', 'manhattan']`). By
 * default only a **leaf** selection commits `value`; set `changeOnSelect` to also commit a
 * branch node's own (partial) path the moment it's picked, in addition to still revealing its
 * children for a deeper pick.
 *
 * **Implementation note**: like `empty-tortilla-transfer`, the original
 * `empty-tortilla-cascader-option` tree is read once in `componentWillLoad()` (before
 * `render()` replaces it — there is no `<slot>` for it anywhere) as a data source, then removed;
 * each revealed column re-renders its own *fresh* `empty-tortilla-listbox-option` elements from
 * that captured data. A changed `value`, `label` or `disabled` on an existing option is reflected
 * (the option reports it, see `empty-tortilla-cascader-option`); adding or removing option
 * elements after mount isn't — re-mount the component if a use case needs that. Nested options are matched to their parent via
 * `element.closest('empty-tortilla-cascader-option')` rather than `element.children`, since the
 * latter stops finding real children once a component has relocated its own light-DOM content
 * one level deeper on its first render (the same class of gotcha logged for
 * `empty-tortilla-avatar-group`) — `closest()` finds the right ancestor either way.
 *
 * ## Keyboard
 * `Enter`/`Space` or `ArrowDown`/`ArrowUp` (`Alt+ArrowDown` too) on the trigger opens the panel
 * and moves focus into the first column (the same trigger as `select`'s). Focus leaving the control — `Tab` out of the panel, a click on another field —
 * closes it.
 * Within a column, `ArrowUp`/`ArrowDown`/`Home`/`End`/type-ahead move the cursor **without
 * selecting** — each column's listbox runs with `selectionFollowsFocus={false}`, since
 * selecting here navigates, and the default selection-follows-focus model would make the
 * first `ArrowDown` commit an option, open its children and steal focus, leaving the rest of
 * the column unreachable. `ArrowRight` steps into the focused option's children (revealing
 * the next column and focusing it, without committing); `ArrowLeft` steps back out, collapsing
 * the current column and focusing the parent (a no-op in the first column — `Escape` is what
 * closes the panel). `Enter`/`Space` selects: a branch reveals and focuses its children, a leaf commits
 * the path and closes — picking the leaf that is already the value just closes, with no event.
 * `Escape` closes and returns focus to the trigger.
 *
 * A branch option says it has sub-options (`branchText`, read after its label), and the
 * branch being browsed is `aria-current` rather than selected: only the committed path is
 * `aria-selected`.
 *
 * ## Value and form
 * `value` is the committed path (in HTML a comma list). A commit writes it and fires
 * `emptyTortillaCascaderChange` with the path; it is cancelable, and `preventDefault()` keeps
 * the old path. Setting `value` from script fires nothing. `defaultValue` is the start path
 * when `value` is unset.
 *
 * The host submits one entry per level under `name` (nothing with no path), follows
 * `form="id"`, returns to `defaultValue` (else the path it loaded with) on a form reset, is
 * restored by the browser and is disabled by a `<fieldset disabled>` (`data-state="disabled"`).
 * `required` makes an empty cascader invalid (`valueMissing`, with `requiredMessage`), reported
 * against the trigger; the host has `checkValidity()`, `reportValidity()`,
 * `setCustomValidity()`, `validity` and `validationMessage`.
 *
 * ## Open state
 * `show()` / `hide()`, `open` and `defaultOpen` open and close the panel;
 * `emptyTortillaCascaderOpen` / `emptyTortillaCascaderClose` fire on every open-state change
 * after load, whatever caused it (never for the state it loads in).
 * `placement`, `strategy` and `zIndex` pass to the composed popover: `strategy="fixed"` keeps
 * the panel whole inside a scrolling or clipped container.
 *
 * ## Names
 * `label` (or the `label` slot) names the trigger and the popup. Without one, `ariaLabel` (a
 * host `aria-label` moves to it) or `ariaLabelledby` names both, then a `<label for>` pointing
 * at the host, then the placeholder (the popup falls back to `popupLabel`).
 *
 * ## Slots
 * - `label`  — label text; falls back to the `label` prop
 * - `helper` — helper text below the field; falls back to the `helperText` prop
 * - `error`  — error message; only rendered when `invalid` is set; falls back to `errorText`
 * - (default) — the full `empty-tortilla-cascader-option` tree (captured once, see above)
 *
 * ## Events
 * - `emptyTortillaCascaderChange` — fires with the newly committed path (`string[]`) whenever a
 *   leaf is selected, or a branch is selected with `changeOnSelect`; `null` when a form reset
 *   empties it
 * - `emptyTortillaCascaderOpen` / `emptyTortillaCascaderClose` — the panel opened or closed
 *   (the internal popover's own events are stopped, so each reaches a listener once)
 *
 * ## Styling
 * - **Tailwind**: use `*Class` props
 * - **CSS**: target `[data-part="..."]` selectors
 * - **State CSS**: `[data-part="trigger-button"][data-state="invalid"]`, `[data-state="disabled"]`
 * - **Note**: each revealed column's `empty-tortilla-listbox` (and its own
 *   `empty-tortilla-listbox-option` children) is also `[data-empty-tortilla-component-name="cascader"]` one level deeper —
 *   target `[data-empty-tortilla-component-name="cascader"]` to reach only this root.
 *
 * The outer element (outer container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="cascader"]` or the `empty-tortilla-cascader` tag.
 * @part trigger-button - Trigger `<button>` that opens/closes the panel (`triggerButtonClass`)
 * @part trigger-label - Text span inside the trigger
 * @part chevron - Chevron `<svg>` inside the trigger; carries `data-open` while the panel is open — rotate it yourself
 * @part panel-columns - `<div>` wrapping every revealed column (or the tree, when vertical; `panelColumnsClass`)
 * @part column - `<div>` wrapping a single revealed `empty-tortilla-listbox` column (horizontal only)
 * @part option-label - Text span inside a rendered option (horizontal only)
 * @part branch-indicator - `›` indicator shown on an option that has children (both orientations)
 * @part branch-text - The visually hidden `branchText` in a branch option (horizontal only)
 * @part helper - Helper text `<span>` (rendered by the composed field)
 * @part error - Error message `<span>` (rendered by the composed field)
 *
 * The label, helper and error chrome is `empty-tortilla-field`, one level deeper — its `control`
 * part wraps the control markup, and the label's own parts (`start`/`end`/`required-indicator`)
 * sit inside `empty-tortilla-cascader empty-tortilla-field empty-tortilla-label`. Each column's `empty-tortilla-listbox`/`empty-tortilla-listbox-option`s
 * are composed directly too, one level deeper still — see the disambiguation note above.
 *
 * In `orientation="vertical"` the columns are replaced by a single `empty-tortilla-tree`, so
 * the rows are that component's parts instead (`item`/`label`/`indicator`/`children` inside
 * `empty-tortilla-tree-item`, `role="treeitem"` rather than `role="option"`). CSS written
 * against `[data-empty-tortilla-component-name="listbox-option"]` therefore does not apply in
 * vertical mode, and vice versa — target `[data-empty-tortilla-component-name="tree-item"]`
 * there, or use the `treeClass`/`treeItemClass` hooks.
 */
@Component({
  tag: 'empty-tortilla-cascader',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaCascader {
  @Element() host!: HTMLElement;

  private _generatedId!: string;
  private _columnListboxEls: (ListboxElement | undefined)[] = [];
  /** Column awaiting keyboard focus once it has actually rendered — see `focusColumn()`. */
  private _pendingFocusColumn: number | null = null;
  /**
   * The composed tree, in vertical mode only. Looked up live rather than held from a `ref`:
   * unlike the column refs (whose elements are recreated as columns come and go), the tree is
   * one stable element, so its ref callback fires only on mount — a per-render reset of a
   * cached handle would clear it and never see it set again, silently dropping every
   * subsequent selection and leaking the tree's own change event to the consumer.
   */
  private get treeEl(): HTMLElement | null {
    if (this.orientation !== 'vertical') return null;
    return this.host.querySelector<HTMLElement>('empty-tortilla-tree');
  }
  /** Set when the vertical tree still owes keyboard focus — see `flushPendingTreeFocus()`. */
  private _pendingFocusTree = false;
  /**
   * The committed state the open tree was built from (vertical only), fixed until the panel
   * closes — see `renderTreeNodes()`.
   */
  private _treeSeed?: { selected?: string; expandedKeys: string[]; expanded: Set<string> };
  /** Stops waiting for a focus target that has not rendered yet — see `focusWhenReady()`. */
  private _stopFocusWait?: () => void;
  /** The path the cascader loaded with: the reset target when there is no `defaultValue`. */
  private loadedValue?: string[];
  private loaded = false;

  private fc = formControl({
    name: () => this.name,
    value: () => this.path(),
    anchor: () => this.host.querySelector<HTMLElement>('[data-part="trigger-button"]'),
    validity: () => {
      if (this.invalid) return { flags: { customError: true }, message: this.errorText };
      if (this.required && this.path().length === 0) {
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
      this.value = entries.length ? entries : undefined;
    },
  });

  /** The committed path as a list (`value` may be a comma list from HTML). */
  private path(): string[] {
    return toList(this.value);
  }

  constructor() {
    this._generatedId = uniqueId('empty-tortilla-cascader');
  }

  // --- Content ---

  /** Label text fallback (use `label` slot for rich content). */
  @Prop() label?: string;

  /** Helper text shown below the field. */
  @Prop() helperText?: string;

  /** Error message shown when `invalid` is set. */
  @Prop() errorText?: string;

  /** Placeholder shown in the trigger when nothing is selected. */
  @Prop({ mutable: true }) placeholder: string = 'Select...';

  /** Joins each level's label in the trigger, e.g. `"New York / New York City / Manhattan"`. */
  @Prop({ mutable: true }) separator: string = ' / ';

  /**
   * Panel layout.
   *
   * - `horizontal` (default) — the classic Miller-column cascader: each revealed level is a
   *   new `empty-tortilla-listbox` column to the right of the last. ArrowUp/Down move within
   *   a column; ArrowRight/Left step between them.
   * - `vertical` — one `empty-tortilla-tree`, where each level nests *directly underneath*
   *   its parent row. Navigation collapses onto ArrowUp/Down, which walk every visible row
   *   across all levels; ArrowRight steps into an open branch and ArrowLeft back out to its
   *   parent, and Enter (or a click) opens and closes a branch — the composed tree's own map,
   *   where only Enter toggles. The panel opens with the committed row's branches open and the
   *   keyboard on that row (else on the first).
   *
   * The two orientations render different inner components, so their styling hooks differ:
   * horizontal uses `columnClass`/`listboxClass`/`optionClass`, vertical uses
   * `treeClass`/`treeItemClass`. `branchIndicatorClass` and every trigger/panel hook apply to
   * both. See the `@part` list for the parts each one exposes.
   */
  @Prop({ reflect: true }) orientation: 'horizontal' | 'vertical' = 'horizontal';

  // --- Value ---

  /**
   * The committed path of values from root to the selected node (in HTML a comma list). A
   * commit writes it; setting it fires no event.
   */
  @Prop({ mutable: true }) value?: string[] | null;

  /** The start path when `value` is unset, and what a form reset returns to. */
  @Prop() defaultValue?: string[];

  /** When `true`, selecting a branch (non-leaf) option also commits its own partial path,
   * in addition to still revealing its children. Off by default — only a leaf commits. */
  @Prop() changeOnSelect?: boolean;

  // --- State ---

  /** Marks the field as invalid, showing the error slot/message. */
  @Prop({ reflect: true }) invalid?: boolean;

  /** Disables the trigger and every column. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** An empty cascader is invalid (`valueMissing`), and blocks its form's submit at the trigger. */
  @Prop() required?: boolean;

  /** The validation message while `required` and nothing is selected. */
  @Prop() requiredMessage: string = 'Select an option';

  /** Prevents opening the panel or changing the value; the trigger stays focusable/readable. */
  @Prop({ reflect: true }) readonly?: boolean;

  // --- Form ---

  /** The name the path submits under, one entry per level. Works as an attribute or a property. */
  @Prop() name?: string;

  // --- Overlay ---

  /** Whether the panel is open. */
  @Prop({ mutable: true }) open: boolean = false;

  /** The panel's open state at load, when `open` is not set. */
  @Prop() defaultOpen?: boolean;

  /** Where the panel opens relative to the trigger. */
  @Prop() placement: Placement = 'bottom-start';

  /**
   * The panel's CSS positioning. `fixed` keeps it whole when the cascader sits in a scrolling,
   * clipped or transformed container (a dialog body, a table cell).
   */
  @Prop() strategy: Strategy = 'absolute';

  /** An inline `z-index` for the panel, when it opens inside a stacking context. */
  @Prop() zIndex?: number;

  // --- ARIA ---

  /** Overrides the auto-generated id used for the trigger/label association. */
  @Prop() triggerId?: string;

  /** Additional description element IDs (space-separated). */
  @Prop() ariaDescribedby?: string;

  /**
   * Accessible name when there is no visible label: it names the trigger and the popup. A
   * host `aria-label` moves here.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the trigger and the popup. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /**
   * Accessible name of the popup (the first column, or the tree) when the field has no label
   * and no `ariaLabel`. Also names a deeper column whose parent has no label.
   */
  @Prop() popupLabel: string = 'Options';

  /**
   * Read after a branch option's label (visually hidden), so assistive tech knows it opens a
   * sub-level rather than committing.
   */
  @Prop() branchText: string = 'has sub-options';

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the `<label>`. */
  @Prop() labelClass?: string;

  /** CSS class(es) on the internal popover's own root `<div>`. */
  @Prop() popoverClass?: string;

  /** CSS class(es) on the trigger `<button>` (`trigger-button` part). */
  @Prop() triggerButtonClass?: string;

  /** CSS class(es) on the trigger's text span. */
  @Prop() triggerLabelClass?: string;

  /** CSS class(es) on the chevron `<svg>`. */
  @Prop() chevronClass?: string;

  /** CSS class(es) on the internal popover's panel `<div>`. */
  @Prop() panelClass?: string;

  /** CSS class(es) on the `<div>` wrapping every revealed column (`panel-columns` part). */
  @Prop() panelColumnsClass?: string;

  /** CSS class(es) on each column's wrapping `<div>`. */
  @Prop() columnClass?: string;

  /** CSS class(es) forwarded to each column's `empty-tortilla-listbox` (its own `outerClass`). */
  @Prop() listboxClass?: string;

  /** CSS class(es) on each column's options (the listbox's own `optionClass`). */
  @Prop() optionClass?: string;

  /** CSS class(es) on the composed `empty-tortilla-tree`'s own root (vertical only). */
  @Prop() treeClass?: string;

  /** CSS class(es) on each composed `empty-tortilla-tree-item`'s root (vertical only). */
  @Prop() treeItemClass?: string;

  /** CSS class(es) on each option's text `<span>` (`[data-part="option-label"]`). */
  @Prop() optionLabelClass?: string;

  /** CSS class(es) on the `›` indicator shown on a branch option (`[data-part="branch-indicator"]`). */
  @Prop() branchIndicatorClass?: string;

  /** CSS class(es) on the helper `<span>`. */
  @Prop() helperClass?: string;

  /** CSS class(es) on the error `<span>`. */
  @Prop() errorClass?: string;

  /**
   * How urgently a screen reader hears the error message when it appears: `'polite'`
   * (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() errorLive: LiveMode = 'polite';

  // --- Events ---

  /**
   * Fires with the committed path whenever the user selects a leaf (or a branch, with
   * `changeOnSelect`); `null` when a form reset empties it. Cancelable: `preventDefault()`
   * keeps the previous path.
   */
  @Event({ cancelable: true }) emptyTortillaCascaderChange!: EventEmitter<string[] | null>;

  /** The panel opened (a gesture, `open`, `show()`); never at load. */
  @Event() emptyTortillaCascaderOpen!: EventEmitter<void>;

  /** The panel closed (a gesture, a pick, `open`, `hide()`). */
  @Event() emptyTortillaCascaderClose!: EventEmitter<void>;

  // --- Internal state ---

  /** The full option tree, captured once on load. See the class doc's "Implementation note". */
  @State() private roots: CascaderNode[] = [];

  /** Each captured (now detached) option element and the node read from it. */
  private nodeByEl = new Map<Element, CascaderNode>();

  /**
   * An option's prop changed after load: re-read that one node and re-render. The option
   * elements are detached by then, so the event bubbles only to the top-level option of its
   * subtree, which is where this listener is attached.
   */
  private onOptionPropChange = (e: Event) => {
    e.stopPropagation();
    const el = e.target as CascaderOptionElement;
    const node = this.nodeByEl.get(el);
    if (!node) return;
    Object.assign(node, readOptionFields(el));
    this.roots = [...this.roots];
  };

  /** The currently-browsed path while the panel is open — drives which columns show. Reset
   * from `value` every time the panel opens; not itself the committed value. */
  @State() private activePath: string[] = [];

  /**
   * Disabled by an ancestor `<fieldset disabled>` (or the form), rather than by the `disabled`
   * prop — kept out of that reflected prop so re-enabling the group releases the control.
   * Read both through `isDisabled`.
   */
  @State() private formDisabled = false;

  private get isDisabled(): boolean {
    return !!this.disabled || this.formDisabled;
  }

  formDisabledCallback(disabled: boolean) {
    this.formDisabled = disabled;
    if (disabled) this.open = false;
  }

  connectedCallback() {
    this.fc.connect(this.host);
  }

  disconnectedCallback() {
    this.fc.disconnect();
    // reconnect: a pending focus is dropped; the next open asks again.
    this.cancelFocusWait();
    this.trigger.disconnect();
  }

  /** The form reads the new path (and its validity) at once, not after the next render. */
  @Watch('value')
  @Watch('invalid')
  @Watch('required')
  @Watch('disabled')
  onFormStateChange() {
    this.fc.sync();
  }

  /**
   * Back to `defaultValue` (else the path the cascader loaded with). A reset is not an edit,
   * but a bound model must hear it: Change fires when the path changed, and cannot be prevented.
   */
  formResetCallback() {
    const before = this.path();
    const next = this.defaultValue ?? this.loadedValue;
    this.value = next?.length ? [...next] : undefined;
    const after = this.path();
    if (before.length === after.length && before.every((v, i) => v === after[i])) return;
    this.emptyTortillaCascaderChange.emit(after.length ? after : null);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  // --- Public API ---

  /** Opens the panel. */
  @Method()
  async show() {
    if (this.isDisabled || this.readonly) return;
    this.open = true;
  }

  /** Closes the panel. */
  @Method()
  async hide() {
    this.open = false;
  }

  componentWillLoad() {
    // @Prop() class-field defaults get clobbered to undefined on newSpecPage()'s first pass
    // — initialize explicitly rather than relying on `= '...'`.
    if (!this.placeholder) this.placeholder = 'Select...';
    if (this.separator === undefined || this.separator === null) this.separator = ' / ';
    if (!this.loaded) {
      this.loaded = true;
      if ((this.value === undefined || this.value === null) && this.defaultValue !== undefined) {
        this.value = [...this.defaultValue];
      }
      const loaded = this.path();
      this.loadedValue = loaded.length ? loaded : undefined;
    }
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
    // `open` carries the class-field default `false` in a browser, so `defaultOpen` is applied
    // whenever it is set and `open` is not (the popover's own pattern).
    if (this.defaultOpen !== undefined && this.defaultOpen !== null && !this.open) {
      this.open = !!this.defaultOpen;
    } else {
      this.open = !!this.open;
    }
    // @State() class-field defaults get clobbered to undefined on newSpecPage()'s first pass
    // — activePath is otherwise only ever assigned lazily (when the popover reports an open),
    // which can run too late to protect the very render that flips `open` to true (e.g. a
    // consumer setting `.open = true` directly rather than going through a real trigger click).
    if (!this.activePath) this.activePath = [];
    // Opened at load (`open`/`defaultOpen`): no popover open event comes, so seed the columns.
    if (this.open) this.activePath = this.path();

    // Read the option tree from the original light-DOM children BEFORE this component's own
    // render() replaces them — see the class doc's "Implementation note" for why every
    // revealed column re-renders fresh option elements from this captured data instead of
    // re-parenting these original elements later, and why parent/child pairing goes through
    // closest() rather than el.children.
    const allOptionEls = Array.from(
      this.host.querySelectorAll<CascaderOptionElement>('empty-tortilla-cascader-option'),
    );
    const nodeByEl = new Map<Element, CascaderNode>();
    this.nodeByEl = nodeByEl;
    const roots: CascaderNode[] = [];
    for (const el of allOptionEls) {
      const node: CascaderNode = readOptionFields(el);
      nodeByEl.set(el, node);
      const parentEl = el.parentElement?.closest<Element>('empty-tortilla-cascader-option');
      const parentNode = parentEl ? nodeByEl.get(parentEl) : undefined;
      if (parentNode) {
        (parentNode.children ??= []).push(node);
      } else {
        roots.push(node);
      }
    }
    this.roots = roots;
    // Only the top-level elements need removing — a removed element takes its own descendant
    // (nested) empty-tortilla-cascader-option elements with it (same as transfer's approach).
    // Each detached top-level option still hears its subtree's prop changes.
    allOptionEls
      .filter((el) => !el.parentElement?.closest('empty-tortilla-cascader-option'))
      .forEach((el) => {
        el.remove();
        el.addEventListener('emptyTortillaCascaderOptionChange', this.onOptionPropChange);
      });
  }

  // --- Helpers ---

  /**
   * Vertical mode keys each `empty-tortilla-tree-item` by its FULL path, not by the node's own
   * value, so a selection maps back to a path with no lookup and no uniqueness requirement —
   * the same option value may legitimately appear under two different parents. U+0001 is the
   * joiner precisely because no real option value contains it; a comma would collide with
   * `empty-tortilla-tree`'s own comma-separated `defaultExpanded` string form (which is why
   * that prop was widened to accept an array, the form used below).
   */
  private static readonly PATH_SEP = '\u0001';

  private pathKey(path: string[]): string {
    return path.join(EmptyTortillaCascader.PATH_SEP);
  }

  private parsePathKey(key: string): string[] {
    return key.split(EmptyTortillaCascader.PATH_SEP);
  }

  /** Walks `roots` to the node a path names, or `undefined` if the path does not resolve. */
  private nodeAtPath(path: string[]): CascaderNode | undefined {
    let level = this.roots;
    let node: CascaderNode | undefined;
    for (const v of path) {
      node = level.find((n) => n.value === v);
      if (!node) return undefined;
      level = node.children ?? [];
    }
    return node;
  }

  /**
   * Path keys of every *branch* on `path` (the committed value), so reopening the panel shows
   * the chosen leaf already revealed rather than making the user walk back down to it. The
   * full path is excluded when it is a leaf — expanding a leaf means nothing.
   */
  private expandedKeysFor(path: string[]): string[] {
    const keys: string[] = [];
    for (let i = 1; i <= path.length; i++) {
      const slice = path.slice(0, i);
      if (this.nodeAtPath(slice)?.children?.length) keys.push(this.pathKey(slice));
    }
    return keys;
  }

  /** Builds the currently-visible columns from `roots` + `activePath`: always at least the
   * root column, plus one more for each level whose selected node has children. */
  private computeColumns(): CascaderNode[][] {
    const columns: CascaderNode[][] = [this.roots];
    let level = this.roots;
    for (const v of this.activePath) {
      const node = level.find((n) => n.value === v);
      if (!node?.children?.length) break;
      level = node.children;
      columns.push(level);
    }
    return columns;
  }

  /** Resolves each level's label for a given path, walking from `roots`. */
  private getLabelPath(path: string[]): string[] {
    const labels: string[] = [];
    let level = this.roots;
    for (const v of path) {
      const node = level.find((n) => n.value === v);
      if (!node) break;
      labels.push(node.label);
      level = node.children ?? [];
    }
    return labels;
  }

  /** The id prefix of the parts that name option `index` of column `level` (its label, its branch text). */
  private optionPartId(level: number, index: number): string {
    return `${this._generatedId}-option-${level}-${index}`;
  }

  /** The ids that name option `index` of column `level`: its label, then a branch's text. */
  private optionNameIds(level: number, index: number, branch: boolean): string {
    const base = this.optionPartId(level, index);
    return (branch ? [`${base}-label`, `${base}-branch`] : [`${base}-label`]).join(' ');
  }

  /** aria-label for a column past the root: the label of the node whose children it shows. */
  private columnAriaLabel(level: number): string {
    const labels = this.getLabelPath(this.activePath.slice(0, level));
    return labels.length ? labels[labels.length - 1] : (this.popupLabel ?? 'Options');
  }

  private getTriggerLabel(): string {
    const path = this.path();
    if (path.length === 0) return this.placeholder;
    const labels = this.getLabelPath(path);
    return labels.length ? labels.join(this.separator) : this.placeholder;
  }

  private buildDescribedby(): string | undefined {
    return describedBy(this.triggerId ?? this._generatedId, {
      helper: hasHelper(this.host, this.helperText),
      error: !!this.invalid,
      extra: this.ariaDescribedby,
    });
  }

  private getState(): string {
    // The library-wide ladder (`disabled` › `readonly` › `invalid`): a locked value cannot be
    // corrected, so read-only outranks invalid here as it does in every other control.
    return controlState(
      { disabled: this.isDisabled, readonly: this.readonly, invalid: this.invalid },
      this.open ? 'open' : 'closed',
    );
  }

  // --- Trigger and popover relay ---

  /**
   * The trigger, the popover's open/close (stopped at the popover, re-emitted as this
   * component's own), the arrow keys that open it and the close when focus leaves the control
   * (`utils/select-trigger.tsx`).
   */
  private trigger = createSelectTrigger({
    host: () => this.host,
    isDisabled: () => this.isDisabled,
    isReadonly: () => !!this.readonly,
    isOpen: () => this.open,
    setOpen: (open) => (this.open = open),
    opened: () => {
      // Re-derive the browsed path from the actual committed value every time the panel
      // opens, discarding any never-committed browsing from a previous, since-closed session.
      this.activePath = this.path();
      this.emptyTortillaCascaderOpen.emit();
      if (this.orientation === 'vertical') this.focusTree();
      else this.focusColumn(0);
    },
    closed: () => {
      this.cancelFocusWait();
      this.emptyTortillaCascaderClose.emit();
    },
  });

  /**
   * Focuses what `find` returns inside `root` as soon as it can take focus, so the frame that
   * first paints the panel already has the keyboard on the right option (`utils/when-ready`:
   * a composed child renders after the render that created it and is unfocusable until it is
   * hydrated; the wait retries on each DOM change, before that frame paints). A newer request
   * replaces a pending one; closing the panel drops it.
   *
   * Not `componentOnReady()`: only the lazy-loaded build has it. The custom-elements build
   * (what the framework wrappers and Storybook load) does not, so the vertical tree never
   * received focus there, and `ArrowRight` revealed a column without moving into it.
   */
  private focusWhenReady(root: HTMLElement, find: () => HTMLElement | null | undefined) {
    this.cancelFocusWait();
    // reconnect: the wait lasts one open; a move drops it and the next open asks again.
    this._stopFocusWait = focusWhenReady(() => find(), { root });
  }

  private cancelFocusWait() {
    this._stopFocusWait?.();
    this._stopFocusWait = undefined;
  }

  /**
   * Vertical counterpart to `focusColumn()`: puts the keyboard on the tree's selected row, or
   * its first row when nothing is committed yet. Recorded rather than performed for the same
   * reason — the tree does not exist on the tick that opens the panel — and flushed from
   * `componentDidRender()` once it does.
   */
  private focusTree() {
    this._pendingFocusTree = true;
    this.flushPendingTreeFocus();
  }

  private flushPendingTreeFocus() {
    if (!this._pendingFocusTree) return;
    const tree = this.treeEl;
    if (!tree) return; // not rendered yet — a later render will pick this up
    this._pendingFocusTree = false;

    // The row the tree was built with as selected (the committed path), else the first.
    const selectedKey = this._treeSeed?.selected;
    this.focusWhenReady(tree, () => {
      // A scan rather than an attribute selector: the path keys embed arbitrary option values,
      // and CSS.escape is unavailable under mock-doc (so an unescaped selector would be a
      // real-browser-only pass), while a plain scan behaves identically in both. The property
      // rather than the attribute: the item reflects `value` only when it renders.
      const items = Array.from(
        tree.querySelectorAll<HTMLElement & { value?: string }>('empty-tortilla-tree-item'),
      );
      const item = selectedKey
        ? items.find((el) => (el.value ?? el.getAttribute('value')) === selectedKey)
        : items[0];
      // The item's own row, once that item has rendered it (a descendant's row comes later in
      // document order, but may exist first).
      const row = item?.querySelector<HTMLElement>('[data-part="item"]');
      return row?.closest('empty-tortilla-tree-item') === item ? row : null;
    });
  }

  /** Moves keyboard focus into a revealed column's own `<ul role="listbox">` (its single roving
   * tab stop) — called on open (column 0) and whenever a branch reveals a new deeper column, so
   * keyboard users land straight in the newly-visible options without hunting for them. Lands
   * once the state change that revealed the column has rendered it, before that frame paints. */
  private focusColumn(level: number) {
    // Recorded, not performed: the column being focused usually does not exist yet (the state
    // change that reveals it has not rendered), and a bare requestAnimationFrame races
    // Stencil's own render — when the render lost that race the focus silently went nowhere
    // and the panel opened with the keyboard still outside it, so arrow keys did nothing.
    // componentDidRender below retries until the column is actually there.
    this._pendingFocusColumn = level;
    this.flushPendingColumnFocus();
  }

  componentDidRender() {
    // The trigger (the validity anchor) exists only from the first render.
    this.fc.sync();
    this._wireInnerEvents();
    this.flushPendingColumnFocus();
    this.flushPendingTreeFocus();
  }

  private flushPendingColumnFocus() {
    const level = this._pendingFocusColumn;
    if (level === null) return;
    const columnEl = this._columnListboxEls[level];
    if (!columnEl) return; // not rendered yet — a later render will pick this up
    this._pendingFocusColumn = null;

    // Matched by component-name, not `[data-empty-tortilla-component-name="cascader"]`: every option's own <li> is ALSO
    // [data-empty-tortilla-component-name="cascader"] (it's listbox-option's root), so that selector relies purely on the
    // <ul> happening to come first in document order — the same collision class that already
    // bit this component's trigger button and its CSS-styled story.
    // Focused synchronously whenever the listbox has already rendered its own <ul> — that keeps
    // rapid key repeats (holding ArrowRight through several levels) landing on the column the
    // user is actually in. A new column's listbox has not rendered yet: wait for its <ul>.
    this.focusWhenReady(columnEl, () =>
      columnEl.querySelector<HTMLElement>('[data-empty-tortilla-component-name="listbox"]'),
    );
  }

  /**
   * The value of a column's currently *focused* option. Read from the option's own
   * `data-state` token rather than the listbox's `value`, because cascader's columns run with
   * `selectionFollowsFocus={false}` — `value` holds the last committed choice, which is not
   * where the cursor is. `~=` (not `=`) because `data-state` can hold both tokens at once
   * ("selected active"), per listbox's own JSDoc.
   */
  private activeOptionValue(level: number): string | undefined {
    const columnEl = this._columnListboxEls[level];
    if (!columnEl) return undefined;
    // A plain scan, not `:has(…)`: mock-doc's selector engine is limited (it rejects `:scope`
    // outright), so exotic selectors pass in a real browser and silently fail under
    // newSpecPage — the same reason avatar-group swapped its own `:scope` query for a scan.
    const optionEls = Array.from(
      columnEl.querySelectorAll<HTMLElement & { value?: string }>('empty-tortilla-listbox-option'),
    );
    const activeEl = optionEls.find((el) =>
      (
        el
          .querySelector('[data-empty-tortilla-component-name="listbox-option"]')
          ?.getAttribute('data-state') ?? ''
      )
        .split(/\s+/)
        .includes('active'),
    );
    return activeEl?.value ?? activeEl?.getAttribute('value') ?? undefined;
  }

  // --- Column selection ---

  /**
   * Wired onto each composed listbox and onto the vertical tree, and stopped there.
   *
   * The listboxes emit `emptyTortillaListboxChange` and the tree `emptyTortillaTreeChange` —
   * internal column state, not the cascader's committed path — and both would reach a listener
   * on this host once bubbled. A consumer hears only `emptyTortillaCascaderChange`; stopping
   * them at the child is what keeps the composed parts' events from leaking out, whenever the
   * consumer's listener was registered. See `shieldInnerEvents`.
   */
  private _shieldedInner = new WeakSet<Element>();

  private _wireInnerEvents() {
    shieldInnerEvents(
      this.host,
      'empty-tortilla-listbox, empty-tortilla-tree',
      ['emptyTortillaListboxChange', 'emptyTortillaTreeChange'],
      (e) => this.handleInnerChange(e as CustomEvent<string | string[] | null>),
      // Columns are re-created on every navigation, so the WeakSet is what keeps each one
      // wired exactly once while still catching newly revealed columns.
      this._shieldedInner,
    );
  }

  /** Whether `path` is the committed value. */
  private isCommitted(path: string[]): boolean {
    const value = this.path();
    return path.length === value.length && path.every((v, i) => v === value[i]);
  }

  /**
   * The committed value's option in column `level`, when that column is on the committed path
   * (every level before it browses the committed one); `null` otherwise. It alone is
   * `aria-selected`: the branch being browsed is `current`, not selected.
   */
  private committedAt(level: number): string | null {
    const value = this.path();
    for (let i = 0; i < level; i++) if (this.activePath[i] !== value[i]) return null;
    return value[level] ?? null;
  }

  /**
   * Vertical: activating the row that is already the committed value (a click, Space or Enter
   * on it) is "keep this", not the tree's own deselect toggle. Caught on the way down, before
   * the tree sees it: the row stays selected, a leaf closes the panel, and a branch only opens
   * or closes. No change event — the value did not change.
   */
  @Listen('emptyTortillaTreeItemSelect', { capture: true })
  @Listen('emptyTortillaTreeItemActivate', { capture: true })
  handleTreeActivateCapture(e: Event) {
    if (this.orientation !== 'vertical' || this.isDisabled || this.readonly) return;
    const item = (e.target as HTMLElement | null)?.closest?.('empty-tortilla-tree-item');
    const key = item?.getAttribute('value');
    const path = this.path();
    if (!item || !key || !path.length || key !== this.pathKey(path)) return;
    e.stopPropagation();
    if (this.nodeAtPath(path)?.children?.length) {
      // events-relay: the tree's own open/close request for a row, as its indicator sends it.
      item.dispatchEvent(
        new CustomEvent('emptyTortillaTreeItemToggle', { bubbles: true, detail: { value: key } }),
      );
    } else {
      this.trigger.setOpen(false);
    }
  }

  /**
   * Horizontal: Enter/Space or a click on the leaf that is already the value. The column's
   * listbox reports no change for its own value, so without this the panel would stay open.
   */
  private closeOnCommittedLeaf(level: number, value: string | undefined) {
    if (value === undefined || this.isDisabled || this.readonly) return;
    const path = [...this.activePath.slice(0, level), value];
    const node = this.computeColumns()[level]?.find((n) => n.value === value);
    if (!node || node.disabled || node.children?.length || !this.isCommitted(path)) return;
    requestAnimationFrame(() => this.trigger.setOpen(false));
  }

  private handleColumnClick = (e: MouseEvent) => {
    const option = (e.target as HTMLElement | null)?.closest?.<HTMLElement & { value?: string }>(
      'empty-tortilla-listbox-option',
    );
    if (!option) return;
    const level = this._columnListboxEls.findIndex((el) => el?.contains(option));
    if (level === -1) return;
    this.closeOnCommittedLeaf(level, option.value ?? option.getAttribute('value') ?? undefined);
  };

  private handleInnerChange(e: CustomEvent<string | string[] | null>) {
    if (this.treeEl && e.target === this.treeEl) {
      if (this.isDisabled || this.readonly) return;
      this.handleTreeSelect(e.detail as string | string[]);
      return;
    }

    const level = this._columnListboxEls.indexOf(e.target as ListboxElement);
    if (level === -1) return;
    // A column's own selection never stands: which option is selected (the committed path)
    // and which is browsed are this component's, rendered back into the column.
    e.preventDefault();
    if (this.isDisabled || this.readonly) return;
    const value = typeof e.detail === 'string' ? e.detail : undefined;
    if (value === undefined) return;

    const columns = this.computeColumns();
    const node = columns[level]?.find((n) => n.value === value);
    if (!node || node.disabled) return;

    const nextPath = [...this.activePath.slice(0, level), value];
    this.activePath = nextPath;

    const hasChildren = !!node.children?.length;
    if (!hasChildren) {
      this.commit(nextPath);
      this.trigger.setOpen(false);
    } else {
      if (this.changeOnSelect && !this.isCommitted(nextPath)) this.commit(nextPath);
      this.focusColumn(level + 1);
    }
  }

  /**
   * Vertical mode's counterpart to `handleColumnChange`. The composed tree reports the full
   * path key of whatever row was chosen, so there is no per-level bookkeeping to do: resolve
   * the node, then apply the same commit rules the columns use — a leaf commits and closes, a
   * branch only commits when `changeOnSelect` is on.
   *
   * Revealing the branch is deliberately NOT done here: the tree owns its own expansion and
   * has already toggled it (cascader passes `expandOnSelect`), so doing it again would fight
   * the component that just did it.
   */
  private handleTreeSelect(raw: string | string[]) {
    const key = Array.isArray(raw) ? raw[0] : raw;
    // The tree deselects on a second click of an already-selected row and reports an empty
    // value for it. That is a tree-level gesture with no cascader meaning — a committed value
    // is cleared by the consumer or a form reset, never by re-clicking the row it came from —
    // so hold the current value rather than blanking it.
    if (!key) return;

    const path = this.parsePathKey(key);
    const node = this.nodeAtPath(path);
    if (!node || node.disabled) return;

    // activePath is deliberately NOT updated here. It exists to drive which columns the
    // horizontal layout renders; vertical has no columns and the tree owns its own expansion,
    // so writing it would only produce a state change during the tree's own render pass —
    // which Stencil flags as a render-phase mutation — for a value nothing then reads.

    if (!node.children?.length) {
      if (!this.isCommitted(path)) this.commit(path);
      this.trigger.setOpen(false);
    } else if (this.changeOnSelect && !this.isCommitted(path)) {
      this.commit(path);
    }
  }

  /**
   * `ArrowRight`/`ArrowLeft` move between columns — the canonical navigation for a
   * column/"Miller column" view (macOS Finder, every cascader implementation), and the only
   * way to walk *back* out of a branch without reaching for the mouse. The composed listbox
   * handles ArrowUp/Down/Home/End/type-ahead within a column and deliberately ignores the
   * horizontal keys (it never calls `stopPropagation`), so they bubble up here untouched.
   */
  @Listen('keydown')
  handleKeyDown(e: KeyboardEvent) {
    if (!this.open || this.isDisabled || this.readonly) return;
    if ((e.key === 'Enter' || e.key === ' ') && this.orientation !== 'vertical') {
      const level = this._columnListboxEls.findIndex((el) => el?.contains(e.target as Node));
      if (level !== -1) this.closeOnCommittedLeaf(level, this.activeOptionValue(level));
      return;
    }
    // Horizontal only. In vertical mode the composed tree implements ArrowRight/Left itself
    // (expand/collapse, the APG tree pattern) and there are no columns to step between; the
    // `level === -1` guard below would bail anyway, but returning on orientation says why.
    if (this.orientation === 'vertical') return;
    // Normalised so everything below reads as pure LTR: the columns march along the inline
    // axis, so under RTL they open leftwards and ArrowLeft is what steps *into* a branch.
    const key = logicalArrowKey(e.key, this.host);
    if (key !== 'ArrowRight' && key !== 'ArrowLeft') return;

    const level = this._columnListboxEls.findIndex((el) => el?.contains(e.target as Node));
    if (level === -1) return;

    if (key === 'ArrowRight') {
      // Step into the focused option's children, if it has any. Reveals the next column the
      // same way selecting the branch would, without committing a value — a cursor move
      // deeper, not a choice.
      const activeValue = this.activeOptionValue(level);
      if (activeValue === undefined) return;
      const node = this.computeColumns()[level]?.find((n) => n.value === activeValue);
      if (!node?.children?.length || node.disabled) return;
      e.preventDefault();
      this.activePath = [...this.activePath.slice(0, level), activeValue];
      this.focusColumn(level + 1);
    } else {
      // Step back out of this branch: collapse this column away (truncating the browsed path)
      // and return focus to the parent. Moving focus alone is not enough — with every revealed
      // column keeping its own cursor, a focus-only move changes nothing on screen, so the key
      // reads as broken even though it worked. Dropping the level makes "back" visible: the
      // panel shrinks, and the parent branch stops being marked selected since you are no
      // longer inside it. The parent's own cursor stays where it was, so ArrowRight steps
      // straight back in.
      if (level === 0) return;
      e.preventDefault();
      this.activePath = this.activePath.slice(0, level - 1);
      this.focusColumn(level - 1);
    }
  }

  /** A user commit, through the cancelable Change. Returns whether it stood. */
  private commit(path: string[]): boolean {
    const previous = this.path();
    return commitChange(
      this.emptyTortillaCascaderChange,
      [...path],
      previous.length ? previous : null,
      (v) => (this.value = v ?? undefined),
      () => this.fc.sync(),
    );
  }

  /**
   * Recursively renders the option tree as nested `empty-tortilla-tree-item`s — the nesting is
   * what puts each level directly underneath its parent, since tree-item renders its children
   * inside its own `role="group"` rather than as a sibling column.
   *
   * `label` goes through tree-item's prop rather than its `label` slot on purpose: that slot
   * renders `<slot name="label">{this.label}</slot>`, and assigning real children to a slot
   * that also has fallback content leaves a hidden duplicate of the fallback in the DOM (the
   * same class of bug as the listbox-option labels in the horizontal path), which
   * would make every row match text queries twice. The indicator slot has no fallback, so
   * supplying content there is safe — and only branches render one at all, since tree-item
   * omits the indicator entirely for a leaf and the span would otherwise be orphaned.
   */
  private renderTreeNodes(
    nodes: CascaderNode[],
    parentPath: string[],
    seed: { selected?: string; expanded: Set<string> },
  ) {
    return nodes.map((node) => {
      const path = [...parentPath, node.value];
      const key = this.pathKey(path);
      const children = node.children ?? [];
      const hasChildren = children.length > 0;
      return (
        <empty-tortilla-tree-item
          key={key}
          value={key}
          label={node.label}
          disabled={node.disabled}
          // The tree pushes its `defaultSelected`/`defaultExpanded` onto its items only after
          // they have all rendered once, closed and unselected, so the panel used to open on
          // a collapsed tree and expand to the committed row a frame later. Each item is
          // created with the same state instead. The seed is fixed while the panel is open,
          // so a later render never writes it over the tree's own state.
          selected={key === seed.selected}
          expanded={seed.expanded.has(key)}
          outerClass={this.treeItemClass}
        >
          {hasChildren && (
            <span
              slot="indicator"
              data-part="branch-indicator"
              class={this.branchIndicatorClass}
              aria-hidden="true"
            >
              ›
            </span>
          )}
          {hasChildren && this.renderTreeNodes(children, path, seed)}
        </empty-tortilla-tree-item>
      );
    });
  }

  render() {
    const id = this.triggerId ?? this._generatedId;
    const state = this.getState();
    const describedby = this.buildDescribedby();
    const isVertical = this.orientation === 'vertical';
    // The popup's content: while open, and while it closes with focus still inside it
    // (`showsContent`), so the focused column or tree is not removed under the focus.
    const shown = this.trigger.showsContent();
    const columns = shown && !isVertical ? this.computeColumns() : [];
    this._columnListboxEls = [];
    const committedPath = this.path();
    // Taken when the tree is created and kept until it goes (the panel has closed).
    if (!isVertical || !shown) this._treeSeed = undefined;
    else if (!this._treeSeed) {
      const expandedKeys = this.expandedKeysFor(committedPath);
      this._treeSeed = {
        selected: committedPath.length ? this.pathKey(committedPath) : undefined,
        expandedKeys,
        expanded: new Set(expandedKeys),
      };
    }
    const treeSeed = this._treeSeed;

    // A combobox takes no name from its content (that is its value), so without a label the
    // trigger is named by `ariaLabel`, then the placeholder it shows. The popup is named by the
    // label — the prop or the slot, by reference — then by what names the trigger, then by
    // `popupLabel`.
    const hasLabel = !!this.label || hasSlotContent(this.host, 'label');
    const labelId = `${id}-label`;
    const labelledby = hasLabel
      ? undefined
      : (this.ariaLabelledby ?? (this.ariaLabel ? undefined : this.fc.labelIds()));
    const popupLabelledby = hasLabel ? labelId : labelledby;
    const popupName = popupLabelledby ? undefined : this.ariaLabel || this.popupLabel || 'Options';

    return (
      <div
        data-empty-tortilla-component-name="cascader"
        data-state={state}
        class={this.outerClass}
        onFocusin={this.trigger.handleFocusIn}
        onFocusout={this.trigger.handleFocusOut}
        onKeyDown={this.trigger.handleKeyDownWithin}
      >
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

          <empty-tortilla-popover
            // Focus is this component's own: it moves it to its columns itself.
            focusOnOpen={false}
            open={this.open}
            placement={this.placement ?? 'bottom-start'}
            strategy={this.strategy ?? 'absolute'}
            zIndex={this.zIndex}
            closeOnOutsideClick
            closeOnEscape
            outerClass={this.popoverClass}
            panelClass={this.panelClass}
            onEmptyTortillaPopoverOpen={this.trigger.relayPopoverOpen}
            onEmptyTortillaPopoverClose={this.trigger.relayPopoverClose}
          >
            <SelectTrigger
              controller={this.trigger}
              id={id}
              state={state}
              popup={isVertical ? 'tree' : 'listbox'}
              labelled={hasLabel}
              ariaLabel={this.ariaLabel}
              ariaLabelledby={labelledby}
              placeholder={this.placeholder}
              text={this.getTriggerLabel()}
              empty={committedPath.length === 0}
              open={this.open}
              disabled={this.isDisabled}
              readonly={this.readonly}
              invalid={this.invalid}
              required={this.required}
              describedby={describedby}
              triggerClass={this.triggerButtonClass}
              triggerLabelClass={this.triggerLabelClass}
              chevronClass={this.chevronClass}
            />

            <div data-part="panel-columns" class={this.panelColumnsClass}>
              {treeSeed && (
                <empty-tortilla-tree
                  outerClass={this.treeClass}
                  ariaLabel={popupName}
                  ariaLabelledby={popupLabelledby}
                  disabled={this.isDisabled}
                  // Clicking a branch row is the gesture that opens it in a cascader, so the
                  // row does double duty here. Off by default on the tree itself, where the
                  // APG pattern keeps selecting and expanding on separate targets.
                  expandOnSelect
                  // Array form, not the comma-separated string: path keys embed arbitrary
                  // option values, which may themselves contain commas.
                  defaultExpanded={treeSeed.expandedKeys}
                  defaultSelected={treeSeed.selected}
                >
                  {this.renderTreeNodes(this.roots, [], treeSeed)}
                </empty-tortilla-tree>
              )}
              {columns.map((nodes, level) => (
                <div
                  key={`col-${level}`}
                  data-part="column"
                  class={this.columnClass}
                  onClick={this.handleColumnClick}
                >
                  <empty-tortilla-listbox
                    // Only the committed path is selected; the browsed branch is `current`.
                    value={this.committedAt(level)}
                    // Selecting an option in a cascader column navigates into it, so the
                    // listbox's default "selection follows focus" would make arrowing down a
                    // column impossible: the first ArrowDown would commit the option it landed
                    // on, reveal its children and move focus into them, leaving every option
                    // below it unreachable by keyboard. Cursor movement stays inert here;
                    // Enter/Space/ArrowRight/click are what actually navigate.
                    selectionFollowsFocus={false}
                    ariaLabel={level === 0 ? popupName : this.columnAriaLabel(level)}
                    ariaLabelledby={level === 0 ? popupLabelledby : undefined}
                    disabled={this.isDisabled}
                    outerClass={this.listboxClass}
                    optionClass={this.optionClass}
                    ref={(el) => (this._columnListboxEls[level] = el as ListboxElement)}
                  >
                    {nodes.map((node, index) => (
                      // No `label` prop here, deliberately — listbox-option's own
                      // `<slot>{this.label}</slot>` renders a hidden `<slot-fb>` fallback
                      // duplicate of it whenever *real* children are also assigned (which they
                      // always are here, the option-label span), matching the same lit-marker
                      // class of bug: a query like `getByText(node.label)` then finds
                      // TWO matching nodes (the visible span and the hidden fallback), even
                      // though only one is ever visible. Passing only real children, no prop,
                      // avoids the fallback rendering at all. listbox's own `_rebuildOptions()`
                      // falls back to `el.textContent` for its internal label bookkeeping
                      // (typeahead, aria) when no `label` prop is set, which is exactly this
                      // span's text (plus the indicator glyph for a branch option, harmless).
                      // Named by its label and the branch text only (`aria-labelledby`): the
                      // decorative chevron, and the marker a bare list draws, stay out of the
                      // name ("New York, has sub-options", not "• New York›").
                      <empty-tortilla-listbox-option
                        key={node.value}
                        value={node.value}
                        disabled={node.disabled}
                        current={this.activePath[level] === node.value}
                        ariaLabelledby={this.optionNameIds(
                          level,
                          index,
                          !!node.children && node.children.length > 0,
                        )}
                      >
                        <span
                          data-part="option-label"
                          id={`${this.optionPartId(level, index)}-label`}
                          class={this.optionLabelClass}
                        >
                          {node.label}
                        </span>
                        {node.children &&
                          node.children.length > 0 && [
                            <span
                              data-part="branch-text"
                              id={`${this.optionPartId(level, index)}-branch`}
                              style={SR_ONLY_STYLE}
                            >
                              {`, ${this.branchText ?? 'has sub-options'}`}
                            </span>,
                            <span
                              data-part="branch-indicator"
                              class={this.branchIndicatorClass}
                              aria-hidden="true"
                            >
                              ›
                            </span>,
                          ]}
                      </empty-tortilla-listbox-option>
                    ))}
                  </empty-tortilla-listbox>
                </div>
              ))}
            </div>
          </empty-tortilla-popover>

          <slot name="helper" slot="helper" />

          <slot name="error" slot="error" />
        </empty-tortilla-field>
      </div>
    );
  }
}
