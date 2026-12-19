import { Component, Element, Prop, State, h } from '@stencil/core';
import { hasDefaultSlotContent } from '../../../utils/slots';
import { GripIcon } from '../../../utils/icons';
import { uniqueId } from '../../../utils/id';

export type ReorderItemDragState = 'dragging' | 'drag-over';

/** Which way a move button sends its item. */
export type ReorderMoveAction = 'previous' | 'next' | 'first' | 'last';

/** One move button, as the parent list computes it for this item. */
export interface ReorderMoveButton {
  action: ReorderMoveAction;
  /** Accessible name, already filled in for this item. */
  label: string;
  /** Decorative arrow shown in the button (`aria-hidden`), chosen for the list's axis and direction. */
  glyph: string;
  /** The item is already at that end of the list. */
  disabled: boolean;
}

/**
 * `empty-tortilla-reorder-item` — one entry of an `empty-tortilla-reorder` list.
 *
 * Renders the drag handle and the content; the parent owns every behaviour (keys, pointer
 * drag, announcements) and pushes the computed state in through props. See
 * `empty-tortilla-reorder`.
 *
 * ```html
 * <empty-tortilla-reorder-item value="a" label="Apples"></empty-tortilla-reorder-item>
 * ```
 *
 * ## Slots
 * - (default) — the item's content; falls back to `label`
 * - `handle` — custom handle content, replacing the built-in grip glyph. The `<button>` stays:
 *   it is what carries the keyboard and pointer interaction.
 *
 * ## Move buttons
 * With the parent's `moveButtons`, the item also renders four `<button data-part="move-button">`s
 * after its content — `data-action="previous" | "next" | "first" | "last"` — each showing an
 * `aria-hidden` arrow glyph; style or replace that glyph through the part and the action.
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `handleClass`, `contentClass`, `moveBtnClass`
 * - **State CSS**: `[data-empty-tortilla-component-name="reorder-item"][data-state="dragging"]`
 *   on the item being moved, `[data-state="drag-over"]` on the item it would land on
 *
 * The outer element carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="reorder-item"]` or the `empty-tortilla-reorder-item` tag.
 * @part handle - The `<button>` that moves the item — arrow keys, or drag it
 * @part handle-hint - The hidden `handleHint` text the handle is described by (`aria-describedby`)
 * @part content - Wrapper around the item's content
 * @part move-button - Each move button (with the parent's `moveButtons`); `data-action` says which
 */
@Component({
  tag: 'empty-tortilla-reorder-item',
  shadow: false,
})
export class EmptyTortillaReorderItem {
  @Element() host!: HTMLElement;

  /** Identifies the item in the parent's `order`. Required. */
  @Prop() value!: string;

  /**
   * Text content, and the name the handle and announcements refer to the item by. Reflected, so
   * the parent list notices a rename made through the property and re-names the handle.
   */
  @Prop({ reflect: true }) label?: string;

  /** Excludes this item from reordering: its handle is disabled and it is never a drop target. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Set by the parent when the whole list is disabled. */
  @Prop() groupDisabled?: boolean;

  /** Set by the parent: the handle's accessible name, already filled in for this item. */
  @Prop() handleLabel?: string;

  /** Set by the parent: the handle's description (its `handleHint`); empty, none. */
  @Prop() handleHint?: string;

  /** Set by the parent while a pointer drag is in progress. */
  @Prop() dragState?: ReorderItemDragState;

  /** Set by the parent when its `moveButtons` is on: the move buttons to render, in order. */
  @Prop() moveButtons?: ReorderMoveButton[];

  /** CSS class(es) on the outer element. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the handle `<button>`. */
  @Prop() handleClass?: string;

  /** CSS class(es) on the content wrapper. */
  @Prop() contentClass?: string;

  /** CSS class(es) on each move button (rendered with the parent's `moveButtons`). */
  @Prop() moveBtnClass?: string;

  /**
   * Whether the consumer put real content in the default slot. Resolved here rather than left
   * to a `<slot>` with JSX fallback children: Stencil's light-DOM polyfill counts *any* child
   * node as assigned content — a whitespace text node included — and hides the `<slot-fb>`
   * fallback when it finds one (browser-only: mock-doc does not reproduce it).
   */
  @State() private hasSlottedContent = false;

  private hintId = uniqueId('reorder-hint');

  componentWillLoad() {
    this.hasSlottedContent = hasDefaultSlotContent(this.host);
  }

  render() {
    const disabled = !!this.disabled || !!this.groupDisabled;
    const hint = this.handleHint;
    return (
      <div
        data-empty-tortilla-component-name="reorder-item"
        role="listitem"
        data-state={this.dragState ?? (disabled ? 'disabled' : 'default')}
        class={this.outerClass}
      >
        <button
          type="button"
          data-part="handle"
          class={this.handleClass}
          disabled={disabled}
          aria-label={this.handleLabel}
          aria-describedby={hint ? this.hintId : undefined}
          // Structural, not decorative: without it a touch drag scrolls the page instead of
          // moving the item, and a mouse drag selects text on the way.
          style={{ touchAction: 'none', userSelect: 'none' }}
        >
          <slot name="handle">
            <GripIcon />
          </slot>
        </button>
        {/* Hidden: read only as the handle's description, never as text of the list. */}
        {hint && (
          <span id={this.hintId} data-part="handle-hint" hidden>
            {hint}
          </span>
        )}
        <span data-part="content" class={this.contentClass}>
          {this.hasSlottedContent ? <slot /> : this.label}
        </span>
        {(this.moveButtons ?? []).map((btn) => (
          <button
            type="button"
            data-part="move-button"
            data-action={btn.action}
            class={this.moveBtnClass}
            disabled={disabled || btn.disabled}
            aria-label={btn.label}
          >
            <span aria-hidden="true">{btn.glyph}</span>
          </button>
        ))}
      </div>
    );
  }
}
