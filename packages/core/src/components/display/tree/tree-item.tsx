import { Component, Element, Event, EventEmitter, Prop, h } from '@stencil/core';
import { FOCUSABLE_SELECTOR } from '../../../utils/focusable';

/**
 * `empty-tortilla-tree-item` — one node of `empty-tortilla-tree`: a `role="treeitem"` row, and
 * a `role="group"` of child items when any are nested inside it.
 *
 * The parent tree owns state: this component only reports a select (row click, Enter, Space)
 * or toggle (indicator click) intent through internal events, and renders the `selected`/
 * `expanded` it is given back. `aria-level` and `aria-expanded` are derived from the DOM at
 * render, so a branch stays correct however its children were added.
 *
 * ## Slots
 * - `label` — the row's label; falls back to the `label` prop
 * - `icon` — an icon before the label
 * - `indicator` — the expand/collapse twisty, branches only
 * - (default) — nested `empty-tortilla-tree-item`s, which make this item a branch
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `itemClass`, `indicatorClass`, `checkboxClass`, `labelClass`,
 *   `childrenClass`
 * - **CSS**: target `[data-part="item"|"indicator"|"label"|"children"]`
 * - **State CSS**: `[data-part="item"][data-state="selected|disabled|default"]`,
 *   `[data-part="indicator"][data-state="open|closed"]`
 *
 * The outer element (outer `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="tree-item"]` or the `empty-tortilla-tree-item` tag.
 * @part item - The `<div role="treeitem">` row
 * @part indicator - The expand/collapse `<span>` (branches only)
 * @part checkbox - Tri-state indicator `<span>` (`checkable`; `data-state="checked|unchecked|indeterminate"`; slot `checkbox` for a glyph)
 * @part label - `<span>` wrapping the icon and label slots
 * @part children - The `<div role="group">` of nested items (branches only)
 */
@Component({
  tag: 'empty-tortilla-tree-item',
  shadow: false,
})
export class EmptyTortillaTreeItem {
  @Element() host!: HTMLElement;

  /**
   * Reflected: `empty-tortilla-tree` identifies its items by `getAttribute('value')` (in
   * notifyChildren and the ArrowLeft/Right handlers), which silently found nothing when a
   * consumer rendered its items programmatically — Stencil sets a known component's prop as a
   * property, not an attribute, so nothing was there to read. Reflecting keeps the attribute
   * authoritative however the item was created.
   */
  @Prop({ reflect: true }) value!: string;
  /** Fallback label when the `label` slot is empty. */
  @Prop() label?: string;

  /** Whether this item is selected. Set by the parent tree. */
  @Prop({ mutable: true, reflect: true }) selected: boolean = false;

  /** Whether this branch is expanded. Set by the parent tree. */
  @Prop({ mutable: true }) expanded: boolean = false;

  /** Rows carry a tri-state checkbox. Written by the parent tree from its `checkable`. */
  @Prop({ mutable: true }) checkable: boolean = false;

  /** The row's checkbox state. Written by the parent tree (checked leaves roll up). */
  @Prop({ mutable: true, reflect: true }) checked: boolean = false;

  /**
   * Part of the branch is checked (`checkable`): the row reads `aria-checked="mixed"` and the
   * `checkbox` part `data-state="indeterminate"`. Set by the parent tree.
   */
  @Prop({ mutable: true, reflect: true }) indeterminate: boolean = false;

  /** CSS class(es) on the checkbox indicator (`checkable`). */
  @Prop() checkboxClass?: string;

  /** Disables this item. */
  @Prop({ reflect: true }) disabled: boolean = false;

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the row (`[data-part="item"]`, the `role="treeitem"` element). */
  @Prop() itemClass?: string;

  /** CSS class(es) on the expand/collapse indicator (branches only). */
  @Prop() indicatorClass?: string;

  /** CSS class(es) on the label wrapper (icon and label). */
  @Prop() labelClass?: string;

  /** CSS class(es) on the `role="group"` of nested items (branches only). */
  @Prop() childrenClass?: string;

  /**
   * The row was clicked, or activated with Enter (its keyboard equivalent). Fires before the
   * tree applies selection or expansion, on the item and bubbling up to the tree; the
   * indicator's own click (open/close only) does not fire it, nor does a disabled item.
   */
  @Event() emptyTortillaTreeItemClick!: EventEmitter<{
    value: string;
    label?: string;
    branch: boolean;
  }>;

  /** @internal Consumed by the parent tree: the row was activated. */
  @Event() emptyTortillaTreeItemSelect!: EventEmitter<{ value: string }>;

  /** @internal Consumed by the parent tree: the indicator was activated. */
  @Event() emptyTortillaTreeItemToggle!: EventEmitter<{ value: string }>;

  /** Internal: Space or the checkbox asked to toggle this row's check (`checkable`). */
  @Event() emptyTortillaTreeItemCheck!: EventEmitter<{ value: string }>;

  /** @internal Consumed by the parent tree: Enter on the row — its default action. */
  @Event() emptyTortillaTreeItemActivate!: EventEmitter<{ value: string; branch: boolean }>;

  private get isBranch(): boolean {
    return !!this.host.querySelector('empty-tortilla-tree-item');
  }

  private emitClick() {
    this.emptyTortillaTreeItemClick.emit({
      value: this.value,
      label: this.label,
      branch: this.isBranch,
    });
  }

  private handleLabelClick = (e: MouseEvent) => {
    // A click on a control slotted into the row (an action button — also what Enter or Space on
    // it dispatches) is that control's, not the row's.
    const row = e.currentTarget as HTMLElement;
    const control = (e.target as HTMLElement | null)?.closest?.(FOCUSABLE_SELECTOR);
    if (control && control !== row && row.contains(control)) return;
    if (this.disabled) return;
    this.emitClick();
    this.emptyTortillaTreeItemSelect.emit({ value: this.value });
  };

  private handleCheckboxClick = (e: MouseEvent) => {
    e.stopPropagation();
    if (this.disabled) return;
    this.emptyTortillaTreeItemCheck.emit({ value: this.value });
  };

  private handleIndicatorClick = (e: MouseEvent) => {
    e.stopPropagation();
    if (this.disabled) return;
    this.emptyTortillaTreeItemToggle.emit({ value: this.value });
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    // A key typed into a control slotted into the row (a rename input, an action button) is
    // that control's, not the row's.
    if (e.target !== e.currentTarget) return;
    if (this.disabled) return;
    if (e.key === ' ') {
      // Plain Space selects here; Shift+Space is the tree's (a range, with `multiple`).
      if (e.shiftKey) return;
      e.preventDefault();
      // A checkable tree: Space toggles the check (Enter still activates).
      if (this.checkable) this.emptyTortillaTreeItemCheck.emit({ value: this.value });
      else this.emptyTortillaTreeItemSelect.emit({ value: this.value });
    } else if (e.key === 'Enter') {
      // The APG's "activate": the tree decides what a row's default action is — a branch
      // opens or closes, a leaf selects.
      e.preventDefault();
      this.emitClick();
      this.emptyTortillaTreeItemActivate.emit({ value: this.value, branch: this.isBranch });
    }
  };

  render() {
    // Detect branch and depth at render time so it's always accurate without extra state.
    const isBranch = !!this.host.querySelector('empty-tortilla-tree-item');

    let level = 1;
    let p = this.host.parentElement;
    while (p) {
      if (p.tagName.toLowerCase() === 'empty-tortilla-tree-item') level++;
      p = p.parentElement;
    }

    const state = this.disabled ? 'disabled' : this.selected ? 'selected' : 'default';

    return (
      <div
        data-empty-tortilla-component-name="tree-item"
        data-state={state}
        class={this.outerClass}
      >
        <div
          data-part="item"
          role="treeitem"
          aria-selected={this.selected ? 'true' : 'false'}
          aria-checked={
            this.checkable
              ? this.indeterminate
                ? 'mixed'
                : this.checked
                  ? 'true'
                  : 'false'
              : undefined
          }
          aria-expanded={isBranch ? (this.expanded ? 'true' : 'false') : undefined}
          aria-level={level}
          aria-disabled={this.disabled ? 'true' : undefined}
          // The parent tree owns the single Tab stop (roving tabindex over the visible rows) and
          // writes `tabindex="0"` onto exactly one row; every row starts out of the Tab order.
          tabIndex={-1}
          data-state={state}
          class={this.itemClass}
          onClick={this.handleLabelClick}
          onKeyDown={this.handleKeyDown}
        >
          {isBranch && (
            <span
              data-part="indicator"
              data-state={this.expanded ? 'open' : 'closed'}
              class={this.indicatorClass}
              aria-hidden="true"
              onClick={this.handleIndicatorClick}
            >
              <slot name="indicator" />
            </span>
          )}
          {this.checkable && (
            <span
              data-part="checkbox"
              data-state={
                this.indeterminate ? 'indeterminate' : this.checked ? 'checked' : 'unchecked'
              }
              class={this.checkboxClass}
              aria-hidden="true"
              onClick={this.handleCheckboxClick}
            >
              <slot name="checkbox" />
            </span>
          )}
          <span data-part="label" class={this.labelClass}>
            <slot name="icon" />
            <slot name="label">{this.label}</slot>
          </span>
        </div>

        {isBranch && (
          <div data-part="children" class={this.childrenClass} role="group" hidden={!this.expanded}>
            <slot />
          </div>
        )}
      </div>
    );
  }
}
