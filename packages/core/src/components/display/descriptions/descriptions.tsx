import { Component, Prop, h } from '@stencil/core';
import { jsonProp } from '../../../utils/prop-value';

/** One term/description pair. */
export interface DescriptionItem {
  /** The term — rendered as the `<dt>`'s text, unless `termSlot` names a slot. */
  term: string;
  /** The description — rendered as the `<dd>`'s text, unless `slot` names a slot. */
  description?: string;
  /**
   * Name of a light-DOM slot to project into this pair's `<dd>`, for descriptions richer than
   * a string. The slotted element is physically moved into the `<dd>`.
   */
  slot?: string;
  /** Name of a light-DOM slot to project into this pair's `<dt>`. */
  termSlot?: string;
}

/**
 * `empty-tortilla-descriptions` — headless key/value list.
 *
 * Renders a real `<dl>` of `<dt>`/`<dd>` pairs. That is the entire point of the component: a
 * grid of `<div>`s that *looks* like a description list conveys nothing to a screen reader,
 * while a `<dl>` is announced as a list of terms each paired with its own definition.
 *
 * ```html
 * <empty-tortilla-descriptions .items=${[
 *   { term: 'Plan', description: 'Pro' },
 *   { term: 'Status', slot: 'status' },
 * ]}>
 *   <empty-tortilla-status slot="status" status="online" label="Online"></empty-tortilla-status>
 * </empty-tortilla-descriptions>
 * ```
 *
 * ## Why there is no `empty-tortilla-descriptions-item`
 * Every other list-shaped component in this library has a child component, so its absence here
 * is deliberate. `<dl>` accepts only `<dt>`, `<dd>`, `<div>`, `<script>` and `<template>` as
 * children, and this is a light-DOM library — a child component's own tag would really sit
 * inside the `<dl>` and really break it. `display: contents` does not rescue it: it removes
 * the element's box, not the element, and both the HTML content model and the accessibility
 * mapping read the DOM. That was measured, not assumed — axe reports `definition-list` and
 * `dlitem` violations for that markup in Chromium, not only under mock-doc.
 *
 * Rich content is projected instead. An item naming `slot: 'x'` renders `<dd><slot name="x"/>
 * </dd>`, and the light-DOM child carrying `slot="x"` is *moved into* that `<dd>` — so the
 * component ends up inside the `<dd>`, where flow content is perfectly valid, rather than
 * between the `<dl>` and its pair.
 *
 * ## Layout
 * `layout` is `"none"` by default: the component then sets **no** inline styles at all and the
 * `<dl>` is yours to lay out. `layout="grid"` opts into an inline grid of `columns` tracks —
 * a shortcut for the common case, not a styling system. Either way `data-orientation` is
 * published for your own CSS.
 *
 * ## Slots
 * - _(named, per item)_ — whatever names the `items` entries declare in `slot`/`termSlot`
 *
 * ## Styling
 * - **Tailwind**: `outerClass`, `itemClass`, `termClass`, `descriptionClass`
 * - **CSS**: target `[data-empty-tortilla-component-name="descriptions"]`, `[data-part="item"]`,
 *   `[data-part="term"]`, `[data-part="description"]`
 * - **State CSS**: `[data-empty-tortilla-component-name="descriptions"][data-orientation="horizontal"]`
 *
 * `data-orientation` lives on the `<dl>` alone, never repeated on each pair. A pair cannot
 * disagree with its list, so descending from the `<dl>` in CSS is both shorter and always
 * current.
 *
 * The outer element (the `<dl>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="descriptions"]` or the
 * `empty-tortilla-descriptions` tag.
 * @part item - The `<div>` grouping one `<dt>`/`<dd>` pair
 * @part term - The `<dt>`
 * @part description - The `<dd>`
 */
@Component({
  tag: 'empty-tortilla-descriptions',
  shadow: false,
})
export class EmptyTortillaDescriptions {
  /** `items` as a list, whether it came as a property or a JSON attribute. */
  private get itemList(): DescriptionItem[] {
    const items = jsonProp<DescriptionItem[]>(this.items);
    return Array.isArray(items) ? items : [];
  }

  /**
   * Term/description pairs. In HTML, a JSON attribute:
   * `items='[{"term":"Status","description":"Active"}]'`.
   */
  @Prop() items?: DescriptionItem[] | string;

  /**
   * Arrangement of each term relative to its description. Published as `data-orientation`
   * for your CSS; only affects inline styles when `layout="grid"`.
   */
  @Prop() orientation: 'horizontal' | 'vertical' = 'vertical';

  /**
   * `"none"` (default) sets no inline styles whatsoever — the `<dl>` is yours.
   * `"grid"` applies an inline grid of `columns` tracks.
   */
  @Prop() layout: 'none' | 'grid' = 'none';

  /** Number of grid tracks when `layout="grid"`. */
  @Prop() columns: number = 1;

  /** Gap between grid tracks and rows when `layout="grid"`, as a CSS length. */
  @Prop() gap: string = '0.75rem';

  /** CSS class(es) on the `<dl>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on each pair `<div>`. */
  @Prop() itemClass?: string;

  /** CSS class(es) on each `<dt>`. */
  @Prop() termClass?: string;

  /** CSS class(es) on each `<dd>`. */
  @Prop() descriptionClass?: string;

  /**
   * `layout`, `columns` and `gap` are non-mutable @Props with declared defaults, which
   * newSpecPage() does not apply on its first pass — hence the inline fallbacks
   * rather than a bare read.
   */
  private gridStyle() {
    if ((this.layout ?? 'none') !== 'grid') return undefined;
    const tracks = Math.max(1, this.columns ?? 1);
    return {
      display: 'grid',
      gridTemplateColumns: `repeat(${tracks}, minmax(0, 1fr))`,
      gap: this.gap ?? '0.75rem',
    };
  }

  render() {
    const orientation = this.orientation ?? 'vertical';
    return (
      <dl
        data-empty-tortilla-component-name="descriptions"
        data-orientation={orientation}
        class={this.outerClass}
        style={this.gridStyle()}
      >
        {this.itemList.map((item) => (
          // Keyed so a reordered `items` array moves its pair rather than being patched
          // positionally into a different one. Terms are the only stable identity an item has.
          <div key={item.term} data-part="item" class={this.itemClass}>
            <dt data-part="term" class={this.termClass}>
              {item.termSlot ? <slot name={item.termSlot} /> : item.term}
            </dt>
            <dd data-part="description" class={this.descriptionClass}>
              {item.slot ? <slot name={item.slot} /> : item.description}
            </dd>
          </div>
        ))}
      </dl>
    );
  }
}
