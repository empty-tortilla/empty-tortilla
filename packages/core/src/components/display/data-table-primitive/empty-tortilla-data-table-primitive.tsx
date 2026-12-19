import { Component, Element, Prop, State, forceUpdate, h } from '@stencil/core';
import { ScrollRegion } from '../../../utils/scroll-region';

/**
 * `empty-tortilla-data-table-primitive` — table shell with named slots.
 *
 * Owns the scroll wrapper, `<table>` element, ARIA semantics, and loading/empty
 * overlay containers. Delegates all data logic to the consumer or to
 * `empty-tortilla-data-table`.
 *
 * ## Slots
 * - `header`   — inside `<table>`; consumer provides `<thead>`
 * - (default)  — inside `<table>` after header; consumer provides `<tbody>` / `<tr>` rows
 * - `footer`   — inside `<table>` after body; consumer provides `<tfoot>`
 * - `caption`  — rich caption content; renders the `<caption>` on its own, the `caption` prop
 *   being its plain-text fallback
 * - `empty`    — shown when `empty=true`; default text "No data"
 * - `loading`  — shown when `loading=true`; consumer provides spinner/skeleton
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `wrapperClass`, `tableClass`, etc.
 * - **CSS**: target `[data-empty-tortilla-component-name="data-table-primitive"]`, `[data-part="wrapper"]`, `[data-part="table"]`,
 *   `[data-part="caption"]`, `[data-part="empty"]`, `[data-part="loading"]`
 *
 * The outer element (outermost container `<div>`) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="data-table-primitive"]` or the `empty-tortilla-data-table-primitive` tag.
 * @part wrapper - Overflow-auto scroll container `<div>`; while it overflows it is a focusable
 *   `role="region"` named by `label`, so keyboard users can scroll it
 * @part table   - The `<table>` element
 * @part caption - The `<caption>` element (rendered when the `caption` prop is set or the
 *   `caption` slot is filled)
 * @part empty   - Empty-state container `<div>` (shown when `empty=true`)
 * @part loading - Loading overlay container `<div>` (shown when `loading=true`)
 */
@Component({
  tag: 'empty-tortilla-data-table-primitive',
  scoped: true,
})
export class EmptyTortillaDataTablePrimitive {
  @Element() host!: HTMLElement;

  // --- Content ---

  /** Accessible label for the `<table>` element (`aria-label`). */
  @Prop() label?: string;

  /** Text shown when there are no rows; falls back to the `empty` slot. */
  @Prop() emptyText: string = 'No data';

  /**
   * Text content for the `<caption>` element. When falsy and the `caption` slot is empty, no
   * `<caption>` is rendered.
   */
  @Prop() caption?: string;

  // --- State ---

  /**
   * When `true`, sets `aria-busy="true"` on the table and renders the `loading` slot.
   * Reflects as an attribute so CSS can target `empty-tortilla-data-table-primitive[loading]`.
   */
  @Prop({ reflect: true }) loading: boolean = false;

  /**
   * When `true`, renders the `empty` slot (default text: "No data").
   * Reflects as an attribute so CSS can target `empty-tortilla-data-table-primitive[empty]`.
   */
  @Prop({ reflect: true }) empty: boolean = false;

  // --- Class props ---

  /** CSS class(es) on the outer `<div>`. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the scroll-wrapper `<div>`. */
  @Prop() wrapperClass?: string;

  /** CSS class(es) on the `<table>` element. */
  @Prop() tableClass?: string;

  /** CSS class(es) on the `<caption>` element. */
  @Prop() captionClass?: string;

  /** CSS class(es) on the empty-state container `<div>`. */
  @Prop() emptyClass?: string;

  /** CSS class(es) on the loading overlay container `<div>`. */
  @Prop() loadingClass?: string;

  /** While the wrapper overflows it is a named, focusable region (see `ScrollRegion`). */
  private scrollRegion = new ScrollRegion(() => this.label);

  /**
   * Whether the consumer slotted a caption. Direct children only — not `hasSlotContent`'s
   * descendant query: `data-table` composes this shell, and an element with `slot="caption"`
   * inside one of its cells (another component's caption) is not this table's caption.
   */
  @State() private hasCaptionSlot = false;

  componentWillLoad() {
    this.hasCaptionSlot = Array.from(this.host.children).some(
      (c) => c.getAttribute('slot') === 'caption',
    );
  }

  private loaded = false;

  componentDidLoad() {
    this.loaded = true;
  }

  componentDidRender() {
    this.scrollRegion.sync(this.host.querySelector<HTMLElement>('[data-part="wrapper"]'));
  }

  /** Moved in the DOM: the region's observers went with the disconnect; a render restores them. */
  connectedCallback() {
    if (this.loaded) forceUpdate(this);
  }

  disconnectedCallback() {
    this.scrollRegion.disconnect();
  }

  render() {
    return (
      <div
        data-empty-tortilla-component-name="data-table-primitive"
        class={this.outerClass || undefined}
      >
        <div
          data-part="wrapper"
          class={this.wrapperClass || undefined}
          style={{ overflow: 'auto', position: 'relative' }}
        >
          <table
            data-part="table"
            class={this.tableClass || undefined}
            aria-label={this.label || undefined}
            aria-busy={this.loading ? 'true' : undefined}
          >
            {(this.caption || this.hasCaptionSlot) && (
              <caption data-part="caption" class={this.captionClass || undefined}>
                <slot name="caption">{this.caption}</slot>
              </caption>
            )}
            <slot name="header" />
            <slot />
            <slot name="footer" />
          </table>

          {this.empty && (
            <div data-part="empty" class={this.emptyClass || undefined}>
              <slot name="empty">{this.emptyText ?? 'No data'}</slot>
            </div>
          )}

          {this.loading && (
            <div data-part="loading" class={this.loadingClass || undefined}>
              <slot name="loading" />
            </div>
          )}
        </div>
      </div>
    );
  }
}
