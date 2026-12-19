import {
  Component,
  Element,
  Event,
  EventEmitter,
  Listen,
  Prop,
  State,
  Watch,
  forceUpdate,
  h,
} from '@stencil/core';
import {
  adoptHostAria,
  commitChange,
  formControl,
  watchHostWrites,
} from '../../../utils/form-control';
import { toList } from '../../../utils/prop-value';
import { inlineArrowKeys } from '../../../utils/direction';
import { applyRovingTabindex, nextRovingIndex } from '../../../utils/roving-focus';
import { SR_ONLY_STYLE } from '../../../utils/visually-hidden';
import { uniqueId } from '../../../utils/id';
import { hasModifier } from '../../../utils/keys';
import { adoptStrays, observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';

/** Each item's composed toggle — the real `<button>` that takes focus. */
const ITEM_BTN = 'button[data-empty-tortilla-component-name="toggle"]';

interface ToggleGroupItemEl extends HTMLElement {
  value?: string;
  pressed?: boolean;
  pressedRole?: 'button' | 'radio';
  groupDisabled?: boolean;
  groupFocusableWhenDisabled?: boolean;
  disabled?: boolean;
}

/**
 * `empty-tortilla-toggle-group` — headless toggle group.
 *
 * This is also the library's answer to a "segmented control" (`type="single"`
 * styled as a pill-shaped row of buttons, one always selected) — that's a purely
 * visual variant of this same component, not a separate one; see the
 * `SegmentedControl` story for a styled example.
 *
 * Use with `empty-tortilla-toggle-group-item` children:
 * ```html
 * <empty-tortilla-toggle-group type="single" aria-label="Text alignment">
 *   <empty-tortilla-toggle-group-item value="left" label="Left"></empty-tortilla-toggle-group-item>
 *   <empty-tortilla-toggle-group-item value="center" label="Center"></empty-tortilla-toggle-group-item>
 *   <empty-tortilla-toggle-group-item value="right" label="Right"></empty-tortilla-toggle-group-item>
 * </empty-tortilla-toggle-group>
 * ```
 *
 * ## Value and form
 * `value` is the selection, always a list of item values (`string[]`) in the prop and in
 * `emptyTortillaToggleGroupChange` — one item at most in `single` mode. In HTML, `value` and
 * `defaultValue` also take a comma list (`value="bold,italic"`) or a JSON array. A click or an
 * arrow key writes `value` and then fires the change, which is cancelable: `preventDefault()`
 * puts the previous selection back. Setting `value` from script fires nothing. `defaultValue`
 * is the start selection when `value` is unset, and what a form reset returns to (without one,
 * the selection the group loaded with).
 *
 * The host submits one entry per selected value under `name`, follows `form="id"`, resets, is
 * restored by the browser and is disabled by a `<fieldset disabled>`. `required` makes an
 * empty selection invalid (`valueMissing`, with `requiredMessage`), reported against the
 * group's Tab stop. A read-only group is submitted but never invalid. A `<label for>` pointing
 * at the host names the group, and clicking it focuses the Tab stop.
 *
 * ## Behavior
 * - `type="single"` — a radio group: at most one item selected, and once one is, the user
 *   cannot empty the group (pressing the selected item again does nothing, as on a native
 *   radio); ARIA `radiogroup`/`radio`; roving tabindex; the arrow keys move focus *and* select
 *   (a radio group's "select as you move"), except when read-only or onto a focusable disabled
 *   item; Tab leaves the group from the focused item
 * - `type="single"` with `deselectable` — at most one item selected, and pressing the selected
 *   item again clears it. A radio cannot be unchecked (a reader would say "not selected, radio
 *   button" for something no radio does), so the items are toggle buttons here: ARIA
 *   `group`/`button[aria-pressed]`, the arrow keys move focus only and Space/Enter/click
 *   toggles, as in `multiple`; pressing another item moves the selection to it
 * - `type="multiple"` — any number of items selected; ARIA `group`/`button[aria-pressed]`; roving tabindex, Space/Enter toggles focused item
 *
 * Each item composes `empty-tortilla-toggle`: the group only decides the selection and tells
 * every item its `pressed`/`pressedRole`, and keeps one roving Tab stop across the toggles'
 * buttons. Items added, removed or disabled after load are picked up as they change, so the
 * group always keeps exactly one Tab stop.
 *
 * `readonly` is `aria-readonly` on the `radiogroup` in `single` mode; ARIA has no read-only
 * state for a `group`, so in `multiple` mode (and `single` with `deselectable`) only
 * `data-readonly` marks it.
 *
 * ## Focusable when disabled
 * With `focusableWhenDisabled`, disabled items (the group's `disabled`, an item's own, or a
 * `<fieldset disabled>`) stay reachable: their buttons keep the roving Tab stop and the arrow
 * keys, are `aria-disabled="true"` instead of `disabled`, and selecting them does nothing.
 * `disabledReason` is read as each disabled button's description (`aria-describedby`).
 *
 * ## Slots
 * - (default) — `empty-tortilla-toggle-group-item` elements
 *
 * ## Styling
 * - **Tailwind**: use `outerClass` prop
 * - **CSS**: target `[data-empty-tortilla-component-name="toggle-group"]`; each item's button is
 *   `[data-empty-tortilla-component-name="toggle"]`, with `[data-state="on"|"off"]`
 *
 * The outer element (the outer `<div>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="toggle-group"]` or the `empty-tortilla-toggle-group` tag.
 * @part disabled-reason - Visually hidden `<span>` holding `disabledReason` (with `focusableWhenDisabled`)
 */
@Component({
  tag: 'empty-tortilla-toggle-group',
  shadow: false,
  formAssociated: true,
})
export class EmptyTortillaToggleGroup {
  @Element() host!: HTMLElement;

  // --- Behavior ---

  /** Selection mode. `single` allows at most one selected item; `multiple` allows any number. */
  @Prop({ mutable: true }) type: 'single' | 'multiple' = 'single';

  /**
   * `single` mode: pressing the selected item again clears the selection. The items are then
   * toggle buttons in a `group` (`aria-pressed`) rather than radios, which cannot be unchecked,
   * and the arrow keys move focus without selecting. Without it a `single` group is a radio
   * group, never emptied by the user. Ignored in `multiple` mode, where every item toggles.
   */
  @Prop() deselectable?: boolean;

  /**
   * The selected item values. A user pick writes it; setting it fires no event. In HTML, a
   * comma list or a JSON array.
   */
  @Prop({ mutable: true }) value?: string[] | string;

  /**
   * The start selection when `value` is unset, and what a form reset returns to. Same format
   * as `value`.
   */
  @Prop() defaultValue?: string[] | string;

  /** The name the selection submits under, one entry per value. Works as an attribute or a property. */
  @Prop() name?: string;

  /** An empty selection is invalid (`valueMissing`). */
  @Prop({ reflect: true }) required?: boolean;

  /** The message for an empty `required` group. */
  @Prop() requiredMessage: string = 'Select an option';

  /**
   * Locks the value without switching the control off: it stays focusable, tabbable
   * and selectable, and is announced read-only rather than disabled. Inherited from
   * an ancestor `empty-tortilla-fieldset` with `readonly` set.
   */
  @Prop({ reflect: true }) readonly?: boolean;

  /** Disables all items in the group. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Orientation used for keyboard navigation in `single` mode. */
  @Prop({ mutable: true }) orientation: 'horizontal' | 'vertical' = 'horizontal';

  /**
   * Keeps disabled items focusable: `aria-disabled="true"` instead of `disabled`, selection
   * blocked. See "Focusable when disabled".
   */
  @Prop() focusableWhenDisabled?: boolean;

  /** Why the items are disabled; read as each disabled button's description. */
  @Prop() disabledReason?: string;

  // --- Accessibility ---

  /**
   * The group's accessible name, when nothing visible names it. A host `aria-label` moves
   * here, onto the `radiogroup`/`group` element.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the group. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /**
   * Id(s) of the element(s) that describe the group (its `radiogroup` or `group` element), rendered
   * on it. A host `aria-describedby` lands here, as does the helper and error an
   * `empty-tortilla-field` around it forwards.
   */
  @Prop() ariaDescribedby?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  // --- State ---

  @State() private _values: Set<string> = new Set();

  /** Tracks which button holds tabindex=0 in multiple mode (roving tabindex). */
  @State() private _rovingIndex: number = 0;

  // --- Events ---

  /**
   * Fires when the user changes the selection, with the selected values (`string[]`, in
   * `single` mode too). Cancelable: `preventDefault()` puts the previous selection back.
   */
  @Event({ cancelable: true }) emptyTortillaToggleGroupChange!: EventEmitter<string[]>;

  /** The selection the group loaded with: the reset target when there is no `defaultValue`. */
  private _loaded?: string[];

  private fc = formControl({
    name: () => this.name,
    value: () => [...(this._values ?? [])],
    anchor: () => this.tabStop(),
    validity: () =>
      this.required && !(this._values?.size ?? 0)
        ? {
            flags: { valueMissing: true },
            message: this.requiredMessage ?? 'Select an option',
          }
        : undefined,
    disabled: () => this.isDisabled,
    readonly: () => !!this.readonly,
    restore: (entries) => {
      this.value = this.normalise(entries);
    },
  });

  // --- Watchers ---

  @Watch('value')
  onValuePropChange() {
    this.applyValue();
  }

  @Watch('type')
  onTypeChange() {
    this.applyValue();
  }

  // --- Lifecycle ---

  componentWillLoad() {
    if (this.type === undefined) this.type = 'single';
    if (this.orientation === undefined) this.orientation = 'horizontal';
    if (!this._values) this._values = new Set();
    if (this._rovingIndex === undefined) this._rovingIndex = 0;
    if (this._loaded === undefined) {
      if (this.value === undefined || this.value === null) {
        this.value = this.normalise(toList(this.defaultValue));
      }
      this.applyValue();
      this._loaded = [...this._values];
    }
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  componentDidLoad() {
    this.syncAria();
    this._wiring.start();
  }

  connectedCallback() {
    this.fc.connect(this.host);
    // A same-value write (a binding putting the old selection back) still re-syncs the items.
    watchHostWrites(this.host, ['value'], () => {
      this.applyValue();
      forceUpdate(this);
    });
    if (this._wiring.resume()) this.syncAria();
  }

  disconnectedCallback() {
    this.fc.disconnect();
    this._wiring.stop();
  }

  /**
   * Back to `defaultValue` (else the loaded selection). A reset is not an edit, but a bound
   * model must hear it: Change fires when the selection changed, and cannot be prevented.
   */
  formResetCallback() {
    const next = this.normalise(
      this.defaultValue !== undefined && this.defaultValue !== null
        ? toList(this.defaultValue)
        : (this._loaded ?? []),
    );
    const before = [...(this._values ?? [])];
    this.value = next;
    this.applyValue();
    if (!sameList(before, next)) this.emptyTortillaToggleGroupChange.emit(next);
  }

  formStateRestoreCallback(state: unknown) {
    this.fc.restore(state);
  }

  /** The `value` prop as the selection set; `single` keeps the first value only. */
  private applyValue() {
    this._values = new Set(this.normalise(toList(this.value)));
    this.syncAria();
    this.fc.sync();
  }

  /**
   * The radio group: `single` mode without `deselectable`. Everything a radio group does that
   * a group of toggle buttons does not hangs on this: the roles, select-as-you-move, the Tab
   * stop on the selected item, and a selection the user cannot empty.
   */
  private get radios(): boolean {
    return (this.type || 'single') !== 'multiple' && !this.deselectable;
  }

  /** A list as the selection holds it: no duplicates, at most one item in `single` mode. */
  private normalise(list: string[]): string[] {
    const unique = Array.from(new Set(list));
    return this.type === 'multiple' ? unique : unique.slice(0, 1);
  }

  /** The button holding the roving Tab stop (the validity anchor and a label's focus target). */
  private tabStop(): HTMLElement | null {
    const buttons = this.getItemButtons();
    return buttons.find((b) => b.tabIndex === 0) ?? buttons[0] ?? null;
  }

  /** The rendered `role="radiogroup"`/`group` element the items belong in. */
  private _rootEl?: HTMLElement;

  /**
   * Items rendered, removed or disabled after load: an item appended to the host is moved into
   * the group element, and the roles, selection and the one Tab stop are re-applied, so the
   * group never drops out of the Tab order. Subtree: each item's button appears only once it
   * renders. `syncAria` writes only what differs, and `tabindex` is outside the filter, so the
   * observer settles. Re-attached after a DOM move.
   */
  private _wiring = whileConnected(() =>
    observeChildren(
      this.host,
      () => {
        adoptStrays(this.host, this._rootEl, {
          before: this._rootEl?.querySelector('[data-part="disabled-reason"]'),
        });
        this.syncAria();
      },
      { subtree: true, attributeFilter: ['disabled'] },
    ),
  );

  /** Whether focus is on one of the items: the single-mode Tab stop then follows it. */
  private _focusInside = false;

  componentDidRender() {
    this.syncAria();
    this.fc.sync();
  }

  // --- Private ---

  private getItemButtons(): HTMLButtonElement[] {
    return Array.from(this.host.querySelectorAll<HTMLButtonElement>(ITEM_BTN));
  }

  private getEnabledItemButtons(): HTMLButtonElement[] {
    return this.getItemButtons().filter((btn) => !btn.disabled && !btn.hasAttribute('disabled'));
  }

  private getItems(): ToggleGroupItemEl[] {
    return Array.from(
      this.host.querySelectorAll<ToggleGroupItemEl>('empty-tortilla-toggle-group-item'),
    );
  }

  /**
   * The selection is the group's; the rendering of it is each item's composed toggle. So the
   * group writes *props* onto the items — `pressed`, `pressedRole`, `groupDisabled` — and only
   * the roving `tabindex` directly onto the buttons, which is the one thing that is the
   * group's to own.
   */
  private syncAria() {
    const radios = this.radios;
    const values = this._values || new Set<string>();

    this.getItems().forEach((item) => {
      const val = item.value ?? item.getAttribute('value') ?? '';
      const isSelected = values.has(val);
      if (item.pressed !== isSelected) item.pressed = isSelected;
      const role = radios ? 'radio' : 'button';
      if (item.pressedRole !== role) item.pressedRole = role;
      if (item.groupDisabled !== this.isDisabled) item.groupDisabled = this.isDisabled;
      const focusable = !!this.focusableWhenDisabled;
      if (item.groupFocusableWhenDisabled !== focusable)
        item.groupFocusableWhenDisabled = focusable;
      this.syncSoftDisabled(item);
    });

    const buttons = this.getItemButtons();
    const enabled = (btn: HTMLElement) => !btn.hasAttribute('disabled');
    let active: number;
    if (radios && !this._focusInside) {
      // The selected item is the Tab stop; the util falls back to the first enabled one.
      active = buttons.findIndex((btn) => values.has(btn.getAttribute('data-value') ?? ''));
    } else {
      // While focus is inside, the Tab stop is the focused item — even one the arrows did not
      // select (read-only, a focusable disabled item, a controlled value not yet written) — so
      // Tab leaves the group from there instead of landing back on the selected item.
      active = this._rovingIndex ?? 0;
    }
    applyRovingTabindex(buttons, active, enabled);
  }

  private reasonId = uniqueId('empty-tortilla-toggle-group-reason');

  /**
   * A focusable disabled item's button: `aria-disabled` and the reason as its description.
   * Written here because the composed toggle renders neither (so its re-renders never undo it);
   * `data-soft-disabled` marks what this method owns, so it only ever removes its own.
   */
  private syncSoftDisabled(item: ToggleGroupItemEl) {
    const btn = item.querySelector<HTMLElement>(ITEM_BTN);
    if (!btn) return;
    const itemDisabled = !!item.disabled || item.hasAttribute('disabled') || this.isDisabled;
    const soft = itemDisabled && !!this.focusableWhenDisabled;
    if (soft) {
      btn.setAttribute('aria-disabled', 'true');
      btn.setAttribute('data-soft-disabled', '');
      if (this.disabledReason) btn.setAttribute('aria-describedby', this.reasonId);
      else btn.removeAttribute('aria-describedby');
    } else if (btn.hasAttribute('data-soft-disabled')) {
      btn.removeAttribute('aria-disabled');
      btn.removeAttribute('aria-describedby');
      btn.removeAttribute('data-soft-disabled');
    }
  }

  /**
   * Single mode, from the arrow keys: select `val`, never toggle it off. A no-op when it is
   * already the selection.
   */
  private selectOnly(val: string) {
    const current = this._values || new Set<string>();
    if (current.size === 1 && current.has(val)) return;
    this.commit([val]);
  }

  /** A user edit: written first (a listener reads `value`), undone when the Change is prevented. */
  private commit(next: string[]) {
    const previous = [...(this._values ?? [])];
    commitChange(
      this.emptyTortillaToggleGroupChange,
      next,
      previous,
      (v) => {
        this.value = [...v];
        this.applyValue();
      },
      () => this.fc.sync(),
    );
  }

  private selectValue(val: string) {
    const current = this._values || new Set<string>();
    let next: Set<string>;
    if (this.type !== 'multiple') {
      if (current.has(val)) {
        // The selected item again: a radio stays checked; only `deselectable` clears it.
        if (!this.deselectable) return;
        next = new Set();
      } else {
        next = new Set([val]);
      }
    } else {
      next = new Set(current);
      if (next.has(val)) {
        next.delete(val);
      } else {
        next.add(val);
      }
    }

    this.commit(Array.from(next));
  }

  // --- Event delegation ---

  @Listen('emptyTortillaToggleGroupItemSelect')
  handleItemSelect(event: CustomEvent<{ value: string }>) {
    event.stopPropagation();
    if (this.readonly) return;
    this.selectValue(event.detail.value);
  }

  @Listen('focusin')
  handleFocusIn(event: FocusEvent) {
    // Keep _rovingIndex in sync when a button gains focus (e.g. via click or programmatic focus)
    const target = (event.target as HTMLElement).closest(ITEM_BTN) as HTMLButtonElement | null;
    if (!target) return;
    const all = this.getItemButtons();
    const idx = all.indexOf(target);
    this._focusInside = true;
    if (idx !== -1 && idx !== this._rovingIndex) {
      this._rovingIndex = idx;
    } else {
      this.syncAria();
    }
  }

  @Listen('focusout')
  handleFocusOut(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (next && this.host.contains(next)) return;
    // Left the group: the Tab stop goes back to the selected item.
    this._focusInside = false;
    this.syncAria();
  }

  @Listen('keydown')
  handleKeyDown(event: KeyboardEvent) {
    const target = (event.target as HTMLElement).closest(ITEM_BTN) as HTMLButtonElement | null;
    if (!target) return;
    // Alt+Arrow is the browser's Back/Forward; a native radio group ignores modified arrows.
    if (hasModifier(event)) return;

    const enabled = this.getEnabledItemButtons();
    if (enabled.length === 0) return;
    const currentIndex = enabled.indexOf(target);
    if (currentIndex === -1) return;

    // Inline arrows swap under RTL; the block axis never reverses.
    const keys = inlineArrowKeys(
      this.host,
      this.orientation !== 'vertical' ? 'horizontal' : 'vertical',
    );
    const newIndex = nextRovingIndex(currentIndex, event.key, enabled.length, keys);
    if (newIndex != null) event.preventDefault();

    if (newIndex != null) {
      const btn = enabled[newIndex];
      btn.focus();
      // Update roving index on the full button list to keep syncAria correct
      const all = this.getItemButtons();
      const allIndex = all.indexOf(btn);
      if (allIndex !== -1) this._rovingIndex = allIndex;
      // A radio group selects as it moves (APG), but never onto a soft-disabled item. Toggle
      // buttons (`multiple`, or `single` with `deselectable`) only move focus.
      const val = btn.getAttribute('data-value');
      if (this.radios && !this.readonly && val && !btn.hasAttribute('data-soft-disabled'))
        this.selectOnly(val);
    }
  }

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

  @Watch('disabled')
  @Watch('formDisabled')
  @Watch('focusableWhenDisabled')
  @Watch('disabledReason')
  @Watch('deselectable')
  onDisabledChange() {
    this.syncAria();
  }

  render() {
    // The radio semantics, or toggle buttons in a group (see "Behavior").
    const isSingle = this.radios;

    return (
      <div
        data-empty-tortilla-component-name="toggle-group"
        class={this.outerClass}
        role={isSingle ? 'radiogroup' : 'group'}
        aria-label={this.ariaLabel ?? undefined}
        aria-labelledby={this.ariaLabelledby ?? (this.ariaLabel ? undefined : this.fc.labelIds())}
        aria-describedby={this.ariaDescribedby || undefined}
        aria-orientation={isSingle ? this.orientation : undefined}
        // ARIA has aria-required for a radiogroup, not for a group (axe aria-allowed-attr).
        aria-required={isSingle && this.required ? 'true' : undefined}
        aria-disabled={this.isDisabled ? 'true' : undefined}
        // ARIA has aria-readonly for a radiogroup, not for a group (axe aria-allowed-attr).
        aria-readonly={isSingle && this.readonly ? 'true' : undefined}
        data-readonly={this.readonly ? '' : undefined}
        data-disabled={this.isDisabled ? '' : undefined}
        ref={(el) => (this._rootEl = el as HTMLElement)}
      >
        <slot />
        {this.focusableWhenDisabled && this.disabledReason && (
          // aria-hidden: a group may only own its items; aria-describedby still reads it.
          <span
            data-part="disabled-reason"
            id={this.reasonId}
            aria-hidden="true"
            style={SR_ONLY_STYLE}
          >
            {this.disabledReason}
          </span>
        )}
      </div>
    );
  }
}

function sameList(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}
