import { Component, Element, Event, EventEmitter, Prop, h } from '@stencil/core';
import { adoptHostAria } from '../../../utils/form-control';

/**
 * `empty-tortilla-toggle-group-item` — a single toggle button within `empty-tortilla-toggle-group`.
 *
 * Composes `empty-tortilla-toggle` in `manual` mode: the button, its `aria-pressed` (or
 * `role="radio"` + `aria-checked` in a `single` group) and `data-state` are the toggle's; the
 * parent group decides what is selected and hands the state back through `pressed` and
 * `pressedRole`, and keeps the roving `tabindex` on the toggle's button.
 *
 * ## Slots
 * - (default) — button content; falls back to the `label` prop
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `buttonClass` props
 * - **CSS**: target `[data-empty-tortilla-component-name="toggle-group-item"]`, then the composed
 *   `[data-empty-tortilla-component-name="toggle"]` button
 * - **State CSS**: `[data-empty-tortilla-component-name="toggle"][data-state="on"]`, `[data-state="off"]`
 *
 * The outer element (the outer `<div>` wrapper) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="toggle-group-item"]` or the `empty-tortilla-toggle-group-item` tag.
 */
@Component({
  tag: 'empty-tortilla-toggle-group-item',
  shadow: false,
})
export class EmptyTortillaToggleGroupItem {
  @Element() host!: HTMLElement;

  // --- Identity ---

  /** Unique value identifying this item within the parent toggle group. */
  @Prop() value!: string;

  // --- State ---

  /** Disables this item independently of the group-level `disabled` prop. */
  @Prop({ reflect: true }) disabled?: boolean;

  /** Whether this item is selected. Set by the parent group. */
  @Prop({ mutable: true, reflect: true }) pressed: boolean = false;

  /** `radio` in a `single` group, `button` in a `multiple` or `deselectable` one. Set by the parent group. */
  @Prop({ mutable: true }) pressedRole: 'button' | 'radio' = 'button';

  /** Disabled by the group as a whole (kept apart from `disabled`, which is this item's own). Set by the parent group. */
  @Prop({ mutable: true }) groupDisabled: boolean = false;

  /**
   * The group's `focusableWhenDisabled`: a disabled item's button keeps its focus (the group
   * marks it `aria-disabled`) and its activation is dropped here. Set by the parent group.
   */
  @Prop({ mutable: true }) groupFocusableWhenDisabled: boolean = false;

  // --- Content ---

  /** Fallback text label when no default slot content is provided. */
  @Prop() label?: string;

  /**
   * Accessible name, when the visible content is not one (an icon, a colour). A host
   * `aria-label` moves here, onto the button.
   */
  @Prop({ mutable: true }) ariaLabel: string | null = null;

  /** Id(s) of the element(s) that name the button. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the inner `<button>`. */
  @Prop() buttonClass?: string;

  // --- Events ---

  /**
   * @internal Consumed by the parent `empty-tortilla-toggle-group`, which decides the selection.
   */
  @Event() emptyTortillaToggleGroupItemSelect!: EventEmitter<{ value: string }>;

  componentWillLoad() {
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  componentDidRender() {
    // The composed toggle renders no `aria-labelledby` of its own: it is set on its button here.
    const button = this.host.querySelector('button');
    if (!button) return;
    if (this.ariaLabelledby) button.setAttribute('aria-labelledby', this.ariaLabelledby);
    else button.removeAttribute('aria-labelledby');
  }

  /** The composed toggle's own request, stopped here and relayed to the group. */
  private handleToggleChange = (e: CustomEvent<boolean>) => {
    e.stopPropagation();
    if (this.disabled || this.groupDisabled) return;
    this.emptyTortillaToggleGroupItemSelect.emit({ value: this.value });
  };

  render() {
    return (
      <div data-empty-tortilla-component-name="toggle-group-item" class={this.outerClass}>
        <empty-tortilla-toggle
          manual
          pressed={!!this.pressed}
          pressedRole={this.pressedRole || 'button'}
          value={this.value}
          label={this.label}
          ariaLabel={this.ariaLabel ?? undefined}
          disabled={(!!this.disabled || !!this.groupDisabled) && !this.groupFocusableWhenDisabled}
          outerClass={this.buttonClass}
          onEmptyTortillaToggleChange={this.handleToggleChange}
        >
          <slot />
        </empty-tortilla-toggle>
      </div>
    );
  }
}
