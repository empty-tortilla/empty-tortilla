import { Component, Element, Prop, Watch, h } from '@stencil/core';

/**
 * `empty-tortilla-resizable-handle` — the drag separator between two panels.
 *
 * Must be placed between two `empty-tortilla-resizable-panel` siblings inside
 * an `empty-tortilla-resizable-group`. Keyboard: Arrow keys ±1 %, Shift+Arrow
 * ±10 %, Home/End to the limits, Enter collapses or restores a `collapsible` neighbour.
 * Double-click resets the group's panels to their initial sizes.
 *
 * ## Slots
 * - (default) — custom visual content for the handle (e.g. grip icon)
 *
 * ## Styling
 * - `[data-empty-tortilla-component-name="resizable-handle"]` — the focusable separator element
 * - `[data-orientation="horizontal|vertical"]`
 * - `[data-state="dragging"]` while a pointer drags it, `"disabled"` when disabled, else
 *   `"default"` (on the focusable separator element)
 * - `empty-tortilla-resizable-handle[disabled]` — `disabled` is reflected
 * - Focus styles go on `outerClass` (`focus-visible:…`) or
 *   `[data-empty-tortilla-component-name="resizable-handle"]:focus-visible`: that inner element
 *   is the focusable separator, so `:focus-visible` never matches the host (use
 *   `:has(:focus-visible)` there). The hit area is the host's size, which is yours to set.
 *
 * ## Screen readers
 * The host is a `role="application"` around the separator, named like it (`resizeLabel`). A
 * reader with a browse mode of its own (NVDA, JAWS) keeps the arrow keys for its cursor unless
 * focus is on a role it hands them to, and for NVDA a focusable separator is not one (its
 * issue 17038): the arrows read letters and the handle stood still until the user switched
 * modes by hand. `application` is the role that says "these keys are the widget's" to every
 * reader, as around the calendar's grid; the separator inside keeps its name and its value,
 * and a touch reader finds it as before. The name is what such a reader says for the region
 * while browsing ("Resize, application"), where a region with none is only "application". A
 * `role` you put on the host yourself is kept, and so is an `aria-label` or `aria-labelledby`.
 *
 * ## Touch
 * The handle sets `touch-action` (`pan-y` in a horizontal group, `pan-x` in a vertical one), so
 * a finger drags it along the group's axis and still scrolls the page across it.
 *
 * The outer element (focusable `<div>` with `role="separator"`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="resizable-handle"]` or the `empty-tortilla-resizable-handle` tag.
 */
@Component({
  tag: 'empty-tortilla-resizable-handle',
  shadow: false,
})
export class EmptyTortillaResizableHandle {
  @Element() private host!: HTMLElement;

  /** Current left/top panel size percentage — set by the parent group. */
  @Prop({ mutable: true }) value: number = 50;

  /**
   * The lowest value the handle can reach (the primary panel at its minimum, or collapsed) —
   * set by the parent group, rendered as `aria-valuemin`.
   */
  @Prop({ mutable: true }) valueMin: number = 0;

  /**
   * The highest value the handle can reach (the primary panel at its maximum) — set by the
   * parent group, rendered as `aria-valuemax`.
   */
  @Prop({ mutable: true }) valueMax: number = 100;

  /**
   * The id of the panel this handle resizes (the one before it) — set by the parent group,
   * rendered as `aria-controls`. The group gives that panel an id when it has none.
   */
  @Prop({ mutable: true }) controls?: string;

  /** Which axis the parent group uses — set by the parent group. */
  @Prop({ mutable: true }) orientation: 'horizontal' | 'vertical' = 'horizontal';

  /** Prevents dragging and keyboard resize. Reflected as the `disabled` attribute. */
  @Prop({ reflect: true }) disabled: boolean = false;

  /** Whether a pointer is dragging the handle — set by the parent group. */
  @Prop({ mutable: true }) dragging: boolean = false;

  /** Accessible name for the resize separator. */
  @Prop() resizeLabel: string = 'Resize';

  /** CSS class(es) on `[data-empty-tortilla-component-name="resizable-handle"]`. */
  @Prop() outerClass?: string;

  componentWillLoad() {
    this.host.setAttribute('data-orientation', this.orientation ?? 'horizontal');
    this.host.style.touchAction = this.touchAction();
    // See "Screen readers": the arrow keys are the handle's, in every reader.
    if (!this.host.hasAttribute('role')) {
      this.host.setAttribute('role', 'application');
      this.namesRegion =
        !this.host.hasAttribute('aria-label') && !this.host.hasAttribute('aria-labelledby');
      this.nameRegion();
    }
  }

  /** The host is the region this component made, and the page gave it no name of its own. */
  private namesRegion = false;

  private nameRegion() {
    if (this.namesRegion) this.host.setAttribute('aria-label', this.resizeLabel ?? 'Resize');
  }

  @Watch('resizeLabel')
  onResizeLabelChange() {
    this.nameRegion();
  }

  @Watch('orientation')
  onOrientationChange(next: string) {
    this.host.setAttribute('data-orientation', next ?? 'horizontal');
    this.host.style.touchAction = this.touchAction();
  }

  /**
   * Structural: a touch drag along the group's axis is the handle's, or the browser pans and
   * cancels it after a few pixels; the other axis still pans, so a swipe across the handle
   * scrolls the page. On the host too, since a touch can land on its slotted grip or padding.
   */
  private touchAction(): string {
    return (this.orientation ?? 'horizontal') === 'horizontal' ? 'pan-y' : 'pan-x';
  }

  render() {
    const value = this.value ?? 50;
    const orientation = this.orientation ?? 'horizontal';
    const disabled = this.disabled || false;

    return (
      <div
        data-empty-tortilla-component-name="resizable-handle"
        class={this.outerClass}
        role="separator"
        tabIndex={disabled ? -1 : 0}
        aria-orientation={orientation === 'horizontal' ? 'vertical' : 'horizontal'}
        aria-valuenow={Math.round(value)}
        aria-valuemin={Math.round(this.valueMin ?? 0)}
        aria-valuemax={Math.round(this.valueMax ?? 100)}
        aria-controls={this.controls || undefined}
        aria-disabled={disabled ? 'true' : undefined}
        aria-label={this.resizeLabel ?? 'Resize'}
        data-orientation={orientation}
        data-state={disabled ? 'disabled' : this.dragging ? 'dragging' : 'default'}
        style={{ width: '100%', height: '100%', flexShrink: '0', touchAction: this.touchAction() }}
      >
        <slot />
      </div>
    );
  }
}
