import { Component, Element, Event, EventEmitter, Prop, h } from '@stencil/core';
import { fillTemplate } from '../../../utils/format';
import { formatNumber } from '../../../utils/number-format';
import { resolveLocale } from '../../../utils/locale';
import { jsonProp } from '../../../utils/prop-value';
import { containsDeep, getActiveElement } from '../../../utils/focusable';
import { adoptHostAria, commitChange } from '../../../utils/form-control';

/**
 * `empty-tortilla-pagination` — headless pagination.
 *
 * `page` is the current page. Choosing a page writes it and fires
 * `emptyTortillaPaginationChange` with the new page number; cancel that event and the previous
 * page stays current (load the data first, then let it through). `defaultPage` is the start page
 * when `page` is unset. Writing `page` from script fires nothing.
 *
 * Every page shows the same number of slots (page buttons and ellipses): `2 × siblingCount + 3`,
 * plus the first and last page with `showFirstLast`, or every page when there are fewer. Near
 * either end the window of pages slides inwards instead of shrinking, so the control keeps its
 * width as the page changes — give the slots one fixed width (an ellipsis too) and tabular digits
 * and nothing beside it moves.
 *
 * When a page change re-renders the buttons out from under keyboard focus (the window of page
 * numbers slides, or Previous/Next becomes disabled at either end), focus moves to the current
 * page's button rather than dropping to `<body>`.
 *
 * ```html
 * <empty-tortilla-pagination default-page="5" total-pages="20"></empty-tortilla-pagination>
 * ```
 *
 * The outer element (the `<nav>` element) carries no `data-part`;
 * select it with `[data-empty-tortilla-component-name="pagination"]` or the `empty-tortilla-pagination` tag.
 * @part list - The `<ul>` element
 * @part item - Each `<li>` element
 * @part previous-button - The previous page `<button>`
 * @part next-button - The next page `<button>`
 * @part page-button - Each page number `<button>`
 * @part ellipsis - The ellipsis `<span>`
 */
@Component({
  tag: 'empty-tortilla-pagination',
  shadow: false,
})
export class EmptyTortillaPagination {
  @Element() host!: HTMLElement;

  /** Focus was inside the pagination when this render started. */
  private focusWasInside = false;

  // --- Props ---

  /** The current page (1-based). Choosing a page writes it. */
  @Prop({ mutable: true }) page?: number;

  /** The start page when `page` is unset. */
  @Prop() defaultPage?: number;

  /** Total number of pages. Required. */
  @Prop() totalPages!: number;

  /**
   * Number of pages shown on each side of the current page; near either end, the same number of
   * pages shows on the inner side instead.
   */
  @Prop({ mutable: true }) siblingCount: number = 1;

  /** Whether to always show the first and last page numbers. */
  @Prop({ mutable: true }) showFirstLast: boolean = true;

  /** Accessible label for the previous page button. */
  @Prop({ mutable: true }) previousLabel: string = 'Previous page';

  /** Accessible label for the next page button. */
  @Prop({ mutable: true }) nextLabel: string = 'Next page';

  /** Accessible name of each page button; `{page}` is the page number. */
  @Prop() pageLabel: string = 'Page {page}';

  /**
   * BCP 47 locale for the page numbers. Unset, the closest `[lang]`, then `<html lang>`, then the
   * browser.
   */
  @Prop() locale?: string;

  /** `Intl.NumberFormat` options for the page numbers. In HTML: a JSON object. */
  @Prop() numberFormat?: Intl.NumberFormatOptions | string;

  // --- Class props ---

  /** CSS class(es) on the outer `<nav>`. */
  @Prop() outerClass?: string;

  /** Accessible name for the pagination `<nav>` landmark. A host `aria-label` moves here. */
  @Prop({ mutable: true }) ariaLabel: string | null = 'Pagination';

  /** Id(s) of the element(s) that name the landmark. A host `aria-labelledby` moves here. */
  @Prop({ mutable: true }) ariaLabelledby?: string;

  /** CSS class(es) on the `<ul>`. */
  @Prop() listClass?: string;

  /** CSS class(es) on each `<li>`. */
  @Prop() itemClass?: string;

  /** CSS class(es) on the previous button. */
  @Prop() previousButtonClass?: string;

  /** CSS class(es) on the next button. */
  @Prop() nextButtonClass?: string;

  /** CSS class(es) on each page button. */
  @Prop() pageButtonClass?: string;

  /** CSS class(es) on each ellipsis span. */
  @Prop() ellipsisClass?: string;

  // --- Events ---

  /**
   * Fires when the user chooses a page, with the new page number. Cancelable: the previous page
   * then stays current.
   */
  @Event({ cancelable: true }) emptyTortillaPaginationChange!: EventEmitter<number>;

  /** The current page, `1` when unset. */
  private get current(): number {
    return this.page ?? 1;
  }

  // --- Private ---

  /**
   * The page slots (see the class description): near either end the window of siblings slides
   * inwards rather than shrinking, and a gap of one page shows that page rather than an
   * ellipsis, so stepping through the pages never changes the number of slots.
   */
  private generatePageRange(): (number | 'ellipsis')[] {
    const slots: (number | 'ellipsis')[] = [];
    const total = Math.floor(this.totalPages ?? 0);
    if (!(total > 0)) return slots;
    const page = Math.min(Math.max(this.current, 1), total);
    const siblings = Math.max(0, Math.floor(this.siblingCount ?? 1));
    // One page kept at each end with `showFirstLast`.
    const edge = this.showFirstLast === false ? 0 : 1;
    // The window around the current page, slid inwards so it keeps its size at either end.
    const start = Math.max(Math.min(page - siblings, total - edge - siblings * 2 - 1), edge + 2);
    const end = Math.min(Math.max(page + siblings, edge + siblings * 2 + 2), total - edge - 1);

    if (edge) slots.push(1);
    // Between an end and the window: an ellipsis, or the one page it would hide.
    if (start > edge + 2) slots.push('ellipsis');
    else if (edge + 1 < total - edge) slots.push(edge + 1);
    for (let n = start; n <= end; n++) slots.push(n);
    if (end < total - edge - 1) slots.push('ellipsis');
    else if (total - edge > edge) slots.push(total - edge);
    if (edge && total > 1) slots.push(total);
    return slots;
  }

  componentWillLoad() {
    if (this.siblingCount === undefined) this.siblingCount = 1;
    if (this.showFirstLast === undefined) this.showFirstLast = true;
    if (this.previousLabel === undefined) this.previousLabel = 'Previous page';
    if (this.nextLabel === undefined) this.nextLabel = 'Next page';
    if (this.page === undefined || this.page === null) this.page = this.defaultPage ?? 1;
    Object.assign(
      this,
      adoptHostAria(this.host, {
        ariaLabel: this.ariaLabel ?? undefined,
        ariaLabelledby: this.ariaLabelledby,
      }),
    );
  }

  componentWillRender() {
    this.focusWasInside = containsDeep(this.host, getActiveElement());
  }

  componentDidRender() {
    if (!this.focusWasInside) return;
    this.focusWasInside = false;
    // A moved keyed <li> or a newly disabled Prev/Next blurs the focused button (Firefox keeps
    // focus on the disabled button instead, where no key does anything).
    const active = getActiveElement();
    if (containsDeep(this.host, active) && !active?.hasAttribute('disabled')) return;
    const target =
      this.host.querySelector<HTMLElement>('[data-part="page-button"][aria-current="page"]') ??
      this.host.querySelector<HTMLElement>('button:not([disabled])');
    target?.focus();
  }

  private handlePageClick(newPage: number) {
    const previous = this.current;
    if (newPage < 1 || newPage > this.totalPages || newPage === previous) return;
    commitChange(this.emptyTortillaPaginationChange, newPage, previous, (v) => (this.page = v));
  }

  render() {
    const pages = this.generatePageRange();
    const page = this.current;
    const isFirstPage = page <= 1;
    const isLastPage = page >= this.totalPages;
    const locale = resolveLocale(this.host, this.locale);
    const numberFormat = jsonProp<Intl.NumberFormatOptions>(this.numberFormat);

    return (
      <nav
        data-empty-tortilla-component-name="pagination"
        class={this.outerClass}
        aria-label={this.ariaLabelledby ? undefined : (this.ariaLabel ?? 'Pagination')}
        aria-labelledby={this.ariaLabelledby}
      >
        <ul data-part="list" class={this.listClass}>
          {/* Previous button */}
          <li data-part="item" class={this.itemClass}>
            <button
              data-part="previous-button"
              data-state={isFirstPage ? 'disabled' : 'default'}
              class={this.previousButtonClass}
              type="button"
              aria-label={this.previousLabel}
              disabled={isFirstPage}
              onClick={() => this.handlePageClick(page - 1)}
            >
              <slot name="previous">&laquo;</slot>
            </button>
          </li>

          {/* Page buttons + ellipses */}
          {pages.map((item, index) => {
            if (item === 'ellipsis') {
              return (
                <li data-part="item" class={this.itemClass} key={`ellipsis-${index}`}>
                  <span data-part="ellipsis" class={this.ellipsisClass} aria-hidden="true">
                    &hellip;
                  </span>
                </li>
              );
            }

            const isCurrent = item === page;
            return (
              <li data-part="item" class={this.itemClass} key={`page-${item}`}>
                <button
                  data-part="page-button"
                  data-state={isCurrent ? 'active' : 'default'}
                  class={this.pageButtonClass}
                  type="button"
                  aria-label={fillTemplate(this.pageLabel ?? 'Page {page}', {
                    page: formatNumber(item, locale, numberFormat),
                  })}
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={() => this.handlePageClick(item)}
                >
                  {formatNumber(item, locale, numberFormat)}
                </button>
              </li>
            );
          })}

          {/* Next button */}
          <li data-part="item" class={this.itemClass}>
            <button
              data-part="next-button"
              data-state={isLastPage ? 'disabled' : 'default'}
              class={this.nextButtonClass}
              type="button"
              aria-label={this.nextLabel}
              disabled={isLastPage}
              onClick={() => this.handlePageClick(page + 1)}
            >
              <slot name="next">&raquo;</slot>
            </button>
          </li>
        </ul>
      </nav>
    );
  }
}
