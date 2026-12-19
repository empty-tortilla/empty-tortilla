import { Component, Element, Prop, Watch, State, h } from '@stencil/core';
import { hasDefaultSlotContent } from '../../../utils/slots';

/**
 * `empty-tortilla-listbox-option` — a single option within `empty-tortilla-listbox`.
 *
 * Unlike `empty-tortilla-combobox-option` (a hidden data-carrier the parent
 * combobox re-renders itself, needed there for filtering), this component
 * renders its own real, visible `<li role="option">` — the parent listbox
 * only *coordinates* it externally (id, `aria-selected`, `data-state`),
 * writing those directly onto this element's own rendered `<li>` the same
 * way `empty-tortilla-toggle-group` coordinates its real button children.
 *
 * ## Slots
 * - (default) — option content; falls back to the `label` prop
 *
 * ## Styling
 * - **Tailwind**: use `itemClass` prop, or the parent listbox's `optionClass`
 *   to style every option uniformly
 * - **CSS**: target `[data-empty-tortilla-component-name="listbox-option"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="listbox-option"][data-state~="selected"]`, `[data-state~="active"]`,
 *   `[data-state="disabled"]`, `[data-state="default"]` — the parent listbox can write both
 *   `selected` and `active` at once (space-separated) when the keyboard-active option is also
 *   selected, so match a single token with `~=` (e.g. `[data-state~="active"]`), not `=`.
 * - **Current**: `[aria-current="true"]` on an option set `current` — the one a composing
 *   control is browsing, which is not a selection (a cascader's open branch).
 *
 * The `<li>` carries an inline `list-style: none`: no `::marker`, which browsers expose as text
 * of the option (see "Option names" in `empty-tortilla-listbox`). It is focusable but never a
 * Tab stop (`tabindex="-1"`): a touch screen reader then reaches it, and the listbox takes the
 * focus an activation puts on it (see "Options are focusable, never Tab stops" there).
 *
 * The outer element (the `<li>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="listbox-option"]` or the `empty-tortilla-listbox-option` tag.
 */
@Component({
  tag: 'empty-tortilla-listbox-option',
  shadow: false,
})
export class EmptyTortillaListboxOption {
  @Element() host!: HTMLElement;

  /** The value submitted when this option is selected. */
  @Prop() value!: string;

  /** Display label for this option. Falls back to text content. */
  @Prop() label?: string;

  /** When `true`, this option cannot be selected and is skipped by keyboard navigation. */
  @Prop() disabled?: boolean;

  /**
   * The listbox keeps a registry of its options — value, label, disabled — rebuilt when children
   * are added or removed or one of those *attributes* changes. A framework (and this
   * library's own `transfer`) sets them as *properties*, which no MutationObserver sees; so a
   * changed prop tells the listbox directly. Internal, and stopped at the listbox.
   */
  @Watch('value')
  @Watch('label')
  @Watch('disabled')
  onRegistryPropChange() {
    this.host.dispatchEvent(new CustomEvent('emptyTortillaListboxOptionChange', { bubbles: true }));
  }

  /** CSS class(es) on the `<li>`. Overridden by the parent listbox's own `optionClass` when set. */
  @Prop() itemClass?: string;

  /**
   * Id(s) of the element(s) inside the option that name it, in place of its whole content: an
   * option whose content is more than its label (a description, an indicator, the list marker
   * of a bare `<ul>`) is otherwise named by all of it, run together.
   */
  @Prop() ariaLabelledby?: string;

  /** Id(s) of the element(s) that describe the option, read after its name. */
  @Prop() ariaDescribedby?: string;

  /**
   * Marks the option as the one being browsed, not selected (`aria-current="true"`): a
   * cascader column's open branch. Selection stays the listbox's `value`.
   */
  @Prop() current?: boolean;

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
    return (
      <li
        data-empty-tortilla-component-name="listbox-option"
        role="option"
        tabindex={-1}
        style={{ listStyle: 'none' }}
        class={this.itemClass}
        aria-current={this.current ? 'true' : undefined}
        aria-labelledby={this.ariaLabelledby || undefined}
        aria-describedby={this.ariaDescribedby || undefined}
      >
        {this.hasSlottedContent ? <slot /> : this.label}
      </li>
    );
  }
}
