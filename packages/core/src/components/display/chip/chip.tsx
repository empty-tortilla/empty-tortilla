import { Component, Element, Event, EventEmitter, Prop, State, h } from '@stencil/core';
import { hasDefaultSlotContent } from '../../../utils/slots';
import { CloseIcon } from '../../../utils/icons';

/**
 * `empty-tortilla-chip` — headless tag/chip display.
 *
 * A standalone, reusable version of the same visual unit
 * `empty-tortilla-tag-input` renders internally for each of its values —
 * useful anywhere a chip needs to exist outside a multi-value input (a
 * filter row, a "selected items" summary, a category tag list). Distinct
 * from `tag-input`'s chips, which are owned/managed by that component's own
 * value array.
 *
 * ## Slots
 * - (default) — chip content; falls back to the `label` prop
 *
 * ## Removable
 * Set `removable` to render a close button (`[data-part="close-button"]`,
 * the part name `empty-tortilla-dialog`, `sheet`, `alert` and `toast` use
 * for theirs). Its accessible name defaults to
 * `Remove ${label}` when `label` is a string, or plain `Remove` otherwise —
 * override with `removeAriaLabel` when the default slot content isn't a
 * simple string the chip itself can read.
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `closeButtonClass` props
 * - **CSS**: target `[data-empty-tortilla-component-name="chip"]`, `[data-part="close-button"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="chip"][data-state="default|disabled"]`
 *
 * The outer element (the `<span>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="chip"]` or the `empty-tortilla-chip` tag.
 * @part close-button - The remove `<button>` (only rendered when `removable`)
 */
@Component({
  tag: 'empty-tortilla-chip',
  shadow: false,
})
export class EmptyTortillaChip {
  @Element() host!: HTMLElement;

  // --- Content ---

  /** Chip text fallback when no slot content is provided. */
  @Prop() label?: string;

  // --- Behavior ---

  /** Renders a close/remove button. */
  @Prop() removable: boolean = false;

  /**
   * Keep the close button out of the Tab order. For a composer that removes chips by keyboard
   * some other way — Delete/Backspace on a focused chip, as `tag-input` does for its tags — so
   * the composer stays one Tab stop. The button still works by pointer and in a screen
   * reader's browse mode.
   */
  @Prop() removeUntabbable: boolean = false;

  /** Disables the chip: dims it and disables the close button. */
  @Prop({ reflect: true }) disabled?: boolean;

  /**
   * Accessible label for the close button. Defaults to `Remove ${label}`
   * when `label` is set, otherwise plain `Remove` — override when the
   * chip's content comes from the default slot rather than `label`.
   */
  @Prop() removeAriaLabel?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<span>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the close `<button>`. */
  @Prop() closeButtonClass?: string;

  // --- Events ---

  /** Fires when the close button is clicked. Never fires when `disabled` (native `disabled` blocks the click). */
  @Event() emptyTortillaChipRemove!: EventEmitter<void>;

  private handleRemove = (e: MouseEvent) => {
    e.stopPropagation();
    this.emptyTortillaChipRemove.emit();
  };

  /**
   * Whether the consumer put real content in the default slot. Resolved here rather than
   * left to a `<slot>` with JSX fallback children: Stencil's light-DOM polyfill counts *any* child node
   * as assigned content — a whitespace text node or an HTML comment included — and hides the
   * `<slot-fb>` fallback when it finds one, so pretty-printed markup with the closing tag on
   * its own line would silently render nothing. `hasDefaultSlotContent` ignores blank text
   * and comments. (Browser-only: mock-doc does not reproduce it.)
   */
  @State() private hasSlottedContent = false;

  componentWillLoad() {
    this.hasSlottedContent = hasDefaultSlotContent(this.host);
  }

  render() {
    const state = this.disabled ? 'disabled' : 'default';
    const removeLabel = this.removeAriaLabel ?? (this.label ? `Remove ${this.label}` : 'Remove');

    return (
      <span
        data-empty-tortilla-component-name="chip"
        data-state={state}
        class={this.outerClass}
        aria-disabled={this.disabled ? 'true' : undefined}
      >
        {this.hasSlottedContent ? <slot /> : this.label}
        {this.removable && (
          <button
            data-part="close-button"
            class={this.closeButtonClass}
            type="button"
            aria-label={removeLabel}
            tabindex={this.removeUntabbable ? -1 : undefined}
            disabled={this.disabled}
            onClick={this.handleRemove}
          >
            <CloseIcon />
          </button>
        )}
      </span>
    );
  }
}
