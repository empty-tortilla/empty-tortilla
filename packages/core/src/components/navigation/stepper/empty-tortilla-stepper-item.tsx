import { Component, Element, Event, EventEmitter, Prop, h } from '@stencil/core';

/**
 * `empty-tortilla-stepper-item` — a single step within `empty-tortilla-stepper`.
 *
 * The parent stepper writes `aria-current`, `aria-describedby`, `data-state` and, in linear
 * mode, `disabled` on the inner `<button>`, and `data-state` on the separator, after each
 * render.
 *
 * ## Slots
 * - (default) — content rendered inside the step button (below label/description)
 * - `indicator` — icon or number shown in the indicator circle; falls back to empty
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `itemClass` props
 * - **CSS**: target `[data-empty-tortilla-component-name="stepper-item"]`, `[data-part="item"]`, `[data-part="indicator"]`,
 *   `[data-part="label"]`, `[data-part="description"]`, `[data-part="separator"]`
 * - **State CSS**: `[data-part="item"][data-state="active|completed|upcoming|disabled"]`, and
 *   `[data-part="separator"][data-state="completed|upcoming"]` for the line to the next step
 *   (`completed` once this step is behind the current one)
 *
 * The outer element (the `<div role="listitem">` wrapper) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="stepper-item"]` or the `empty-tortilla-stepper-item` tag.
 * @part item      - The `<button>` element
 * @part indicator - The indicator circle `<span>`
 * @part content   - The text content `<span>` (wraps label + description)
 * @part label     - The step label `<span>`
 * @part description - The step description `<span>` (only rendered when `description` is set)
 * @part separator - The connector `<div>` after each step, the line to the next one (hide it on the last step with CSS); `data-state` is `completed` once this step is behind the current one, else `upcoming`
 */
@Component({
  tag: 'empty-tortilla-stepper-item',
  shadow: false,
})
export class EmptyTortillaStepperItem {
  @Element() host!: HTMLElement;

  // --- Identity ---

  /** Optional string identifier emitted in the stepper's `emptyTortillaStepperChange` events. */
  @Prop() value?: string;

  // --- Content ---

  /** Step label text. */
  @Prop() label!: string;

  /** Optional sub-text shown below the label. */
  @Prop() description?: string;

  // --- State ---

  /** Disables this step independently of `linear` mode. */
  @Prop({ reflect: true }) disabled?: boolean;

  // --- Class props ---

  /** CSS class(es) on the `<div role="listitem">` root. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the inner `<button>` (the `item` part). */
  @Prop() itemClass?: string;

  // --- Events ---

  /**
   * Fired on click (when not disabled). Intercepted by the parent stepper to
   * update step state and emit `emptyTortillaStepperChange`.
   */
  @Event() emptyTortillaStepperItemClick!: EventEmitter<{ value: string }>;

  private handleClick = () => {
    if (this.disabled) return;
    this.emptyTortillaStepperItemClick.emit({ value: this.value ?? '' });
  };

  render() {
    const label = this.label;
    const description = this.description;

    return (
      <div
        data-empty-tortilla-component-name="stepper-item"
        role="listitem"
        class={this.outerClass}
      >
        <button
          data-part="item"
          type="button"
          class={this.itemClass}
          disabled={this.disabled}
          onClick={this.handleClick}
        >
          <span data-part="indicator">
            <slot name="indicator" />
          </span>
          <span data-part="content">
            <span data-part="label">{label}</span>
            {description && <span data-part="description">{description}</span>}
          </span>
        </button>
        <div data-part="separator" aria-hidden="true" />
      </div>
    );
  }
}
