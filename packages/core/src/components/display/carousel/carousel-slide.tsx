import { Component, Element, Prop, Watch, h } from '@stencil/core';
import { fillTemplate } from '../../../utils/format';
import { formatNumber } from '../../../utils/number-format';

/**
 * `empty-tortilla-carousel-slide` — individual slide within `empty-tortilla-carousel`.
 *
 * ## Slots
 * - (default) — slide content
 *
 * ## Styling
 * - **CSS**: target `[data-empty-tortilla-component-name="carousel-slide"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="carousel-slide"][data-state="active"]`, `[data-state="inactive"]`
 *
 * The outer element (the slide `<div>` with `role="group"` and `aria-roledescription="slide"`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="carousel-slide"]` or the `empty-tortilla-carousel-slide` tag.
 */
@Component({
  tag: 'empty-tortilla-carousel-slide',
  shadow: false,
})
export class EmptyTortillaCarouselSlide {
  @Element() host!: HTMLElement;

  /**
   * Whether this slide is the one showing. Managed by the parent carousel; reflected, so
   * `empty-tortilla-carousel-slide[active]` selects it.
   */
  @Prop({ mutable: true, reflect: true }) active: boolean = false;

  /** 0-based index of this slide within the carousel. Managed by the parent. */
  @Prop({ mutable: true }) slideIndex: number = 0;

  /** Total number of slides in the carousel. Managed by the parent. */
  @Prop({ mutable: true }) slideTotal: number = 0;

  /**
   * The slide's accessible name; `{index}` (1-based) and `{total}`. Managed by the parent —
   * set `slidePositionLabel` on the carousel to translate it.
   */
  @Prop({ mutable: true }) positionLabel: string = '{index} of {total}';

  /**
   * The slide's spoken role (`aria-roledescription`). Managed by the parent — set
   * `slideRoleDescription` on the carousel to translate it.
   */
  @Prop({ mutable: true }) roleDescription: string = 'slide';

  /** CSS class(es) on `[data-empty-tortilla-component-name="carousel-slide"]`. */
  @Prop() outerClass?: string;

  /** BCP 47 locale for the numbers in labels and announcements; the page's own when unset. */
  @Prop({ mutable: true }) locale?: string;

  componentWillLoad() {
    this.syncHidden(this.active);
  }

  @Watch('active')
  onActiveChange(isActive: boolean) {
    this.syncHidden(isActive);
  }

  /**
   * An inactive slide is out of the accessibility tree (`aria-hidden`) AND out of the Tab order
   * (`inert`). `aria-hidden` alone left a link or button on an off-screen slide focusable — a
   * keyboard user tabbed into content they could not see, and a screen reader announced a focus
   * inside a hidden subtree (BBC GEL Carousels, "Inert items"). The active slide is never inert.
   */
  private syncHidden(isActive: boolean) {
    this.host.setAttribute('aria-hidden', isActive ? 'false' : 'true');
    if (isActive) this.host.removeAttribute('inert');
    else this.host.setAttribute('inert', '');
  }

  render() {
    const total = this.slideTotal || 0;
    const index = this.slideIndex || 0;
    const slideLabel =
      total > 0
        ? fillTemplate(this.positionLabel ?? '{index} of {total}', {
            index: formatNumber(index + 1, this.locale),
            total: formatNumber(total, this.locale),
          })
        : undefined;

    return (
      <div
        data-empty-tortilla-component-name="carousel-slide"
        data-state={this.active ? 'active' : 'inactive'}
        class={this.outerClass}
        role="group"
        aria-roledescription={this.roleDescription ?? 'slide'}
        aria-label={slideLabel}
      >
        <slot />
      </div>
    );
  }
}
