import { Component, Element, Prop, Watch, h } from '@stencil/core';

/**
 * `empty-tortilla-cascader-option` — hierarchical option data-carrier for `empty-tortilla-cascader`.
 *
 * Hidden from view, same pattern as `empty-tortilla-combobox-option`: the parent cascader
 * reads these props (and, uniquely to cascader, each option's own nested
 * `empty-tortilla-cascader-option` children) on load and renders the visible cascading
 * columns itself. Changing `value`, `label` or `disabled` later updates the cascader too.
 * Nest options declaratively to build the tree:
 *
 * ```html
 * <empty-tortilla-cascader>
 *   <empty-tortilla-cascader-option value="ny" label="New York">
 *     <empty-tortilla-cascader-option value="nyc" label="New York City">
 *       <empty-tortilla-cascader-option value="manhattan" label="Manhattan"></empty-tortilla-cascader-option>
 *       <empty-tortilla-cascader-option value="brooklyn" label="Brooklyn"></empty-tortilla-cascader-option>
 *     </empty-tortilla-cascader-option>
 *   </empty-tortilla-cascader-option>
 *   <empty-tortilla-cascader-option value="ca" label="California"></empty-tortilla-cascader-option>
 * </empty-tortilla-cascader>
 * ```
 *
 * An option with no nested children is a leaf — selecting it always commits a value (see
 * `empty-tortilla-cascader`'s `changeOnSelect` for whether a branch option commits too).
 *
 * @slot (default) - Fallback for the option label when `label` prop is omitted, AND/OR nested
 *   `empty-tortilla-cascader-option` children for the next level.
 */
@Component({
  tag: 'empty-tortilla-cascader-option',
  shadow: false,
})
export class EmptyTortillaCascaderOption {
  @Element() host!: HTMLElement;

  /** The value submitted when this option (or a descendant) is selected. */
  @Prop() value!: string;

  /** Display label for this option. Falls back to text content. */
  @Prop() label?: string;

  /** When `true`, this option (and its descendants) cannot be selected. */
  @Prop() disabled?: boolean;

  /**
   * The cascader captures the option tree on load and takes it out of the page, so no
   * observer sees later changes; a changed prop tells it directly
   * (`emptyTortillaCascaderOptionChange`, as `combobox-option` tells its combobox). Internal,
   * and stopped at the cascader.
   */
  @Watch('value')
  @Watch('label')
  @Watch('disabled')
  onRegistryPropChange() {
    this.host.dispatchEvent(
      new CustomEvent('emptyTortillaCascaderOptionChange', { bubbles: true }),
    );
  }

  render() {
    // Hidden from view — the parent cascader renders the visible columns. Nested
    // empty-tortilla-cascader-option children stay right here in the light DOM (read via
    // this.children by the parent, not relocated) until the whole subtree is captured and
    // removed on the parent's componentWillLoad, matching empty-tortilla-transfer's approach.
    return (
      <span
        data-empty-tortilla-component-name="cascader-option"
        aria-hidden="true"
        style={{ display: 'none' }}
      >
        <slot />
      </span>
    );
  }
}
