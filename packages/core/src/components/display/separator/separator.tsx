import { Component, Prop, h } from '@stencil/core';

/**
 * `empty-tortilla-separator` — headless visual divider.
 *
 * Renders a horizontal or vertical separator. When `decorative` is `true` (the default),
 * the element is hidden from assistive tech via `role="none"`; set `decorative="false"`
 * to promote it to a real ARIA separator.
 *
 * ## Styling
 * - **Tailwind**: use `outerClass` prop
 * - **CSS**: target `[data-empty-tortilla-component-name="separator"]`
 * - **Orientation CSS**: `[data-orientation="horizontal"]`, `[data-orientation="vertical"]`
 *
 * The outer element (the `<div>` separator element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="separator"]` or the `empty-tortilla-separator` tag.
 */
@Component({
  tag: 'empty-tortilla-separator',
  shadow: false,
})
export class EmptyTortillaSeparator {
  // --- Orientation / semantics ---

  /** Layout orientation. Affects `aria-orientation` and `data-orientation`. */
  @Prop() orientation: 'horizontal' | 'vertical' = 'horizontal';

  /**
   * Whether the separator is purely decorative.
   * - `true` (default): `role="none"` — hidden from AT.
   * - `false`: `role="separator"` + `aria-orientation`.
   */
  @Prop() decorative: boolean = true;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  render() {
    const orientation = this.orientation || 'horizontal';
    const semantic = this.decorative === false;
    const role = semantic ? 'separator' : 'none';
    // Horizontal is ARIA default, so only set aria-orientation for vertical to keep
    // markup minimal.
    const ariaOrientation = semantic && orientation === 'vertical' ? 'vertical' : undefined;

    return (
      <div
        data-empty-tortilla-component-name="separator"
        data-orientation={orientation}
        class={this.outerClass}
        role={role}
        aria-orientation={ariaOrientation}
      />
    );
  }
}
