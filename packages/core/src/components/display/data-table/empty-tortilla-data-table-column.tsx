import { Component, Element, Event, EventEmitter, Prop, Watch } from '@stencil/core';

export interface ColumnDef {
  key: string;
  header?: string;
  sortable?: boolean;
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  hidden?: boolean;
  type?: 'text' | 'number' | 'boolean' | 'date';
}

/**
 * `empty-tortilla-data-table-column` — declarative column definition for
 * `empty-tortilla-data-table`.
 *
 * Place as a direct child of `<empty-tortilla-data-table>` to define columns
 * without using the `columns` JSON prop:
 *
 * ```html
 * <empty-tortilla-data-table label="Users">
 *   <empty-tortilla-data-table-column col-key="name" header="Name" sortable></empty-tortilla-data-table-column>
 *   <empty-tortilla-data-table-column col-key="role" header="Role" max-width="240"></empty-tortilla-data-table-column>
 * </empty-tortilla-data-table>
 * ```
 *
 * A `sortable` column's header cycles ascending → descending → unsorted when activated (see
 * that prop).
 *
 * Renders nothing — only fires the registration event consumed by the parent, on load and
 * again whenever one of its props changes (a translated `header`, a new `width`), so the table
 * follows it; removing or adding the element is picked up by the table itself. Deliberately
 * excluded from this library's `data-empty-tortilla-component-name` convention: `render()`
 * returns `null`, so there is no DOM node of any kind to attach the attribute to.
 */
@Component({
  tag: 'empty-tortilla-data-table-column',
  shadow: false,
})
export class EmptyTortillaDataTableColumn {
  @Element() host!: HTMLElement;

  /** Column accessor key — maps to the property name in each data row object. */
  @Prop() colKey!: string;

  /** Display label for the column header. Defaults to `colKey` if omitted. */
  @Prop() header?: string;

  /**
   * Whether the user can sort rows by this column. Unset follows the table's `sortable`;
   * `false` opts this column out of a sortable table, `true` makes it sortable on its own.
   * Activating a sortable header steps through three states: ascending (↑), descending (↓),
   * then unsorted (↕), with the rows back in their `data` order. The header's `aria-sort` and
   * its button's `data-state` say which (`ascending`, `descending`, `none`). The table's
   * `sortCycle="asc-desc"` drops the unsorted step.
   */
  @Prop() sortable?: boolean;

  /** Initial column width in pixels. */
  @Prop() width?: number;

  /**
   * Narrowest width in pixels a person can resize the column to (default 50). Only takes
   * effect when the table is `resizable`; it does not limit `width` or the initial layout.
   */
  @Prop() minWidth?: number;

  /**
   * Widest width in pixels a person can resize the column to. Only takes effect when the table
   * is `resizable`; it does not limit `width` or the initial layout.
   */
  @Prop() maxWidth?: number;

  /** Hide this column from the table initially. */
  @Prop() colHidden?: boolean;

  /**
   * Value type: how a cell is shown, sorted and searched. `number` and `date` go through the
   * table's locale; a `date` is a `Date`, a timestamp or an ISO string, and a date-only string
   * (`2026-03-15`) is that day in the reader's time zone.
   */
  @Prop() type?: 'text' | 'number' | 'boolean' | 'date';

  /**
   * Fired on `componentDidLoad`, and after any prop change, so the parent data-table can
   * register (or replace) this column.
   * @internal
   */
  @Event({ bubbles: true, composed: true })
  emptyTortillaDataTableColumnRegister!: EventEmitter<ColumnDef>;

  private loaded = false;

  componentDidLoad() {
    this.loaded = true;
    this.register();
  }

  @Watch('header')
  @Watch('sortable')
  @Watch('width')
  @Watch('minWidth')
  @Watch('maxWidth')
  @Watch('colHidden')
  @Watch('type')
  onDefinitionChange() {
    if (this.loaded) this.register();
  }

  private register() {
    this.emptyTortillaDataTableColumnRegister.emit({
      key: this.colKey,
      header: this.header,
      sortable: this.sortable,
      width: this.width,
      minWidth: this.minWidth,
      maxWidth: this.maxWidth,
      hidden: this.colHidden,
      type: this.type,
    });
  }

  render() {
    return null;
  }
}
