import { Component, Prop, h } from '@stencil/core';

/**
 * `empty-tortilla-command-palette-item` — data-carrier for `empty-tortilla-command-palette`.
 *
 * These elements are hidden from view; the parent reads their props via MutationObserver
 * and renders the visible list itself. The data props reflect to attributes, so a property a
 * framework wrapper sets (`item.label = …`, `item.disabled = true`) reaches the list too.
 *
 * @slot (default) — Fallback label content when `label` prop is omitted
 * @slot shortcut — Keyboard shortcut display (e.g. `<kbd>⌘K</kbd>`)
 */
@Component({
  tag: 'empty-tortilla-command-palette-item',
  shadow: false,
})
export class EmptyTortillaCommandPaletteItem {
  /** The value emitted when this item is selected. */
  @Prop({ reflect: true }) value!: string;

  /** Display label. Falls back to text content. */
  @Prop({ reflect: true }) label?: string;

  /** Optional secondary description line. */
  @Prop({ reflect: true }) description?: string;

  /** Comma-separated filter aliases (extend search beyond `label`). */
  @Prop({ reflect: true }) keywords?: string;

  /** Associates this item with a named group section. */
  @Prop({ reflect: true }) group?: string;

  /** When `true`, the item is visible but cannot be selected. */
  @Prop({ reflect: true }) disabled?: boolean;

  render() {
    return (
      <span
        data-empty-tortilla-component-name="command-palette-item"
        aria-hidden="true"
        style={{ display: 'none' }}
      >
        <slot />
        {/* Declared so the shortcut content is slotted, not marked `hidden` as an unassigned
            light-DOM node would be: the palette copies it into the row as it is. */}
        <slot name="shortcut" />
      </span>
    );
  }
}
