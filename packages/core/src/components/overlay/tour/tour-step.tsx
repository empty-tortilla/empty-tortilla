import { Component, Element, Prop, h } from '@stencil/core';
import { hasSlotContent } from '../../../utils/slots';
import type { TourPlacement } from './tour';

/**
 * `empty-tortilla-tour-step` — one step of an `empty-tortilla-tour`.
 *
 * Steps stay where they are authored, inside the tour's panel, and the tour marks exactly one
 * of them `active` — every other step renders `hidden`. Nothing is captured and re-rendered
 * elsewhere (the approach `empty-tortilla-cascader-option` takes), because a step's body is
 * arbitrary authored markup: leaving it in place is what lets a step hold a screenshot, a
 * form, or a nested component and have it simply work.
 *
 * ```html
 * <empty-tortilla-tour>
 *   <empty-tortilla-tour-step
 *     target="#search"
 *     heading="Search everything"
 *     description="Press / from anywhere to jump straight here."
 *   ></empty-tortilla-tour-step>
 * </empty-tortilla-tour>
 * ```
 *
 * ## Slots
 * - `title` — the step heading; falls back to the `heading` prop
 * - `description` — the step body; falls back to the `description` prop
 * - _(default)_ — anything else: media, a form, a nested component
 *
 * The outer element (the step `<div>`; `hidden` unless this is the active step) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="tour-step"]` or the `empty-tortilla-tour-step` tag.
 * @part title - Title `<div>`, only rendered when it has content
 * @part description - Description `<div>`, only rendered when it has content
 */
@Component({
  tag: 'empty-tortilla-tour-step',
  shadow: false,
})
export class EmptyTortillaTourStep {
  @Element() host!: HTMLElement;

  /**
   * CSS selector for the element this step points at, resolved fresh each time the step is
   * shown so a target that only mounts later (a panel the previous step opened) still
   * resolves. Omit it for a step that belongs to no particular element — a welcome or sign-off
   * card — which the tour centres in the viewport instead.
   */
  @Prop() target?: string;

  /** Step title text fallback when no `title` slot content is provided. */
  @Prop() heading?: string;

  /** Step body text fallback when no `description` slot content is provided. */
  @Prop() description?: string;

  /** Where this step's panel sits relative to its target. Defaults to the tour's `placement`. */
  @Prop() placement?: TourPlacement;

  /** Identifies the step in `emptyTortillaTourChange`. Defaults to the step's index. */
  @Prop() value?: string;

  /**
   * Set by the parent tour, not by consumers. Mutable because the tour writes it directly onto
   * the element, the same way `empty-tortilla-tree` pushes `selected`/`expanded` onto its items.
   */
  @Prop({ mutable: true, reflect: true }) active: boolean = false;

  /** CSS class(es) on the step `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the title `<div>`. */
  @Prop() titleClass?: string;

  /** CSS class(es) on the description `<div>`. */
  @Prop() descriptionClass?: string;

  render() {
    const hasTitle = !!this.heading || hasSlotContent(this.host, 'title');
    const hasDescription = !!this.description || hasSlotContent(this.host, 'description');

    return (
      <div
        data-empty-tortilla-component-name="tour-step"
        data-state={this.active ? 'active' : 'inactive'}
        class={this.outerClass}
        hidden={!this.active}
      >
        {hasTitle && (
          <div data-part="title" class={this.titleClass}>
            <slot name="title">{this.heading}</slot>
          </div>
        )}
        {hasDescription && (
          <div data-part="description" class={this.descriptionClass}>
            <slot name="description">{this.description}</slot>
          </div>
        )}
        <slot />
      </div>
    );
  }
}
