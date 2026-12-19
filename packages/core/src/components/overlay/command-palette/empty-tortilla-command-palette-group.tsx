import { Component, Prop, h } from '@stencil/core';

/**
 * `empty-tortilla-command-palette-group` — optional syntactic sugar for grouping items.
 *
 * Items inside a group inherit the group's `label` as their `group` attribute, and its
 * `groupClass` lands on the heading row the palette's list renders for that group
 * (`[data-part="group"]`). The element itself renders nothing visible: the palette reads it
 * and draws the heading in its own list. `label` and `groupClass` reflect, so a property update
 * reaches the palette as well as an attribute one.
 *
 * @slot (default) — `<empty-tortilla-command-palette-item>` elements
 */
@Component({
  tag: 'empty-tortilla-command-palette-group',
  shadow: false,
})
export class EmptyTortillaCommandPaletteGroup {
  /** Group heading label. */
  @Prop({ reflect: true }) label!: string;

  /** Optional identifier for external filtering. */
  @Prop() value?: string;

  /** CSS class(es) on the group's heading row in the palette's list. */
  @Prop({ reflect: true }) groupClass?: string;

  render() {
    return (
      <span
        data-empty-tortilla-component-name="command-palette-group"
        aria-hidden="true"
        style={{ display: 'none' }}
      >
        <slot />
      </span>
    );
  }
}
