import { Component, Element, Prop, Watch, h } from '@stencil/core';

/**
 * `empty-tortilla-combobox-option` — option data-carrier for `empty-tortilla-combobox`.
 *
 * These elements are hidden from view; the parent combobox reads their props and
 * renders the visible listbox items itself.
 *
 * @slot (default) — Fallback for the option label when `label` prop is omitted
 */
@Component({
  tag: 'empty-tortilla-combobox-option',
  shadow: false,
})
export class EmptyTortillaComboboxOption {
  @Element() host!: HTMLElement;

  /** The value submitted when this option is selected. */
  @Prop() value!: string;

  /** Display label for this option. Falls back to text content. */
  @Prop() label?: string;

  /** When `true`, this option cannot be selected. */
  @Prop() disabled?: boolean;

  /**
   * The group this option belongs to; options sharing a `group` are listed together under a
   * heading with that text, in a `role="group"` labelled by it.
   */
  @Prop() group?: string;

  /**
   * The combobox reads its options again when one is added or removed or one of these
   * *attributes* changes. A framework sets them as *properties*, which no MutationObserver
   * sees; so a changed prop tells the combobox directly (`emptyTortillaComboboxOptionChange`,
   * as `listbox-option` tells its listbox with `emptyTortillaListboxOptionChange`). Internal,
   * and stopped at the combobox.
   */
  @Watch('value')
  @Watch('label')
  @Watch('disabled')
  @Watch('group')
  onRegistryPropChange() {
    this.host.dispatchEvent(
      new CustomEvent('emptyTortillaComboboxOptionChange', { bubbles: true }),
    );
  }

  render() {
    // Hidden from view — the parent combobox renders the visible listbox.
    return (
      <span
        data-empty-tortilla-component-name="combobox-option"
        aria-hidden="true"
        style={{ display: 'none' }}
      >
        <slot />
      </span>
    );
  }
}
