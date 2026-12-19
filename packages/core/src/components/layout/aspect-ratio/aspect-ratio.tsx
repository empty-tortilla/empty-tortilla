import { Component, Prop, h } from '@stencil/core';

/**
 * `empty-tortilla-aspect-ratio` — CSS-only wrapper that preserves a given aspect ratio.
 *
 * Purely presentational. Renders a full-width block (`position: relative`) with the
 * `aspect-ratio` applied. It does not size the slotted child: give it `width: 100%;
 * height: 100%` (and `object-fit` for media) to fill the box. No JS state, no events.
 *
 * ## Slots
 * - (default) — content (typically an `<img>`, `<video>`, `<iframe>`)
 *
 * ## Styling
 * - **Tailwind**: use `outerClass` prop (or Tailwind's `aspect-*` utilities directly)
 * - **CSS**: target `[data-empty-tortilla-component-name="aspect-ratio"]`
 *
 * The outer element (the outer wrapper) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="aspect-ratio"]` or the `empty-tortilla-aspect-ratio` tag.
 */
@Component({
  tag: 'empty-tortilla-aspect-ratio',
  shadow: false,
})
export class EmptyTortillaAspectRatio {
  /**
   * Aspect ratio as a CSS `aspect-ratio` value.
   * Accepts `"16 / 9"`, `"4 / 3"`, `"1"`, or a decimal like `1.777`.
   * When a number is provided, it is used as-is.
   */
  @Prop() ratio: string | number = '1 / 1';

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  render() {
    const raw = this.ratio ?? '1 / 1';
    const value = typeof raw === 'number' ? String(raw) : raw;

    return (
      <div
        data-empty-tortilla-component-name="aspect-ratio"
        class={this.outerClass}
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: value,
        }}
      >
        <slot />
      </div>
    );
  }
}
