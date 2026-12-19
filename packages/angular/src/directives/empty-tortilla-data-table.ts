/* tslint:disable */
/* auto-generated angular directive proxies */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, NgZone, EventEmitter, Output } from '@angular/core';

import { ProxyCmp } from './angular-component-lib/utils';

import type { Components } from '@empty-tortilla/core/components';

import { defineCustomElement as defineEmptyTortillaDataTable } from '@empty-tortilla/core/components/empty-tortilla-data-table.js';

@ProxyCmp({
  defineCustomElementFn: defineEmptyTortillaDataTable,
  inputs: ['bodyCellClass', 'bodyRowClass', 'childrenKey', 'collapseRowLabel', 'columnGroupHeaderClass', 'columnGroupRowClass', 'columnGroups', 'columnMenuClass', 'columnMenuItemClass', 'columnMenuPanelClass', 'columnMovedLabel', 'columns', 'data', 'defaultExpanded', 'defaultPage', 'dragHandleClass', 'emptyClass', 'emptyText', 'expandRowLabel', 'expandToggleClass', 'falseLabel', 'filterInputClass', 'filterLabel', 'filterPlaceholder', 'filterResultsLabel', 'filterable', 'groupButtonClass', 'groupBy', 'groupCellClass', 'groupCountClass', 'groupOrder', 'groupRowClass', 'groupToggleClass', 'headerCellClass', 'headerRowClass', 'label', 'locale', 'moveColumnEndLabel', 'moveColumnStartLabel', 'nextPageLabel', 'noGroupLabel', 'outerClass', 'overscan', 'pageInfoLabel', 'pageSize', 'pageSizeOptions', 'pageSizeSelectClass', 'paginate', 'paginationButtonClass', 'paginationClass', 'previousPageLabel', 'renderCell', 'renderColumnGroupHeader', 'renderGroupCell', 'renderHeaderCell', 'reorderHandleLabel', 'reorderLive', 'reorderable', 'resizable', 'resizeHandleClass', 'resizeHandleLabel', 'resizeHandleValueText', 'resultsLive', 'rowHeight', 'rowId', 'rowsPerPageLabel', 'selectAllLabel', 'selectCellClass', 'selectCheckboxClass', 'selectRowLabel', 'selectedCountLabel', 'selectedKeys', 'selectionLive', 'selectionMode', 'sortButtonClass', 'sortCycle', 'sortable', 'tableClass', 'toolbarClass', 'trueLabel', 'virtualize', 'wrapperClass'],
  methods: ['scrollToRow']
})
@Component({
  selector: 'empty-tortilla-data-table',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content></ng-content>',
  // eslint-disable-next-line @angular-eslint/no-inputs-metadata-property
  inputs: ['bodyCellClass', 'bodyRowClass', 'childrenKey', 'collapseRowLabel', 'columnGroupHeaderClass', 'columnGroupRowClass', 'columnGroups', 'columnMenuClass', 'columnMenuItemClass', 'columnMenuPanelClass', 'columnMovedLabel', 'columns', 'data', 'defaultExpanded', 'defaultPage', 'dragHandleClass', 'emptyClass', 'emptyText', 'expandRowLabel', 'expandToggleClass', 'falseLabel', 'filterInputClass', 'filterLabel', 'filterPlaceholder', 'filterResultsLabel', 'filterable', 'groupButtonClass', 'groupBy', 'groupCellClass', 'groupCountClass', 'groupOrder', 'groupRowClass', 'groupToggleClass', 'headerCellClass', 'headerRowClass', 'label', 'locale', 'moveColumnEndLabel', 'moveColumnStartLabel', 'nextPageLabel', 'noGroupLabel', 'outerClass', 'overscan', 'pageInfoLabel', 'pageSize', 'pageSizeOptions', 'pageSizeSelectClass', 'paginate', 'paginationButtonClass', 'paginationClass', 'previousPageLabel', 'renderCell', 'renderColumnGroupHeader', 'renderGroupCell', 'renderHeaderCell', 'reorderHandleLabel', 'reorderLive', 'reorderable', 'resizable', 'resizeHandleClass', 'resizeHandleLabel', 'resizeHandleValueText', 'resultsLive', 'rowHeight', 'rowId', 'rowsPerPageLabel', 'selectAllLabel', 'selectCellClass', 'selectCheckboxClass', 'selectRowLabel', 'selectedCountLabel', 'selectedKeys', 'selectionLive', 'selectionMode', 'sortButtonClass', 'sortCycle', 'sortable', 'tableClass', 'toolbarClass', 'trueLabel', 'virtualize', 'wrapperClass'],
  outputs: ['emptyTortillaDataTableSort', 'emptyTortillaDataTableFilter', 'emptyTortillaDataTablePageChange', 'emptyTortillaDataTableColumnResize', 'emptyTortillaDataTableColumnReorder', 'emptyTortillaDataTableRowClick', 'emptyTortillaDataTableRowDblClick', 'emptyTortillaDataTableCellClick', 'emptyTortillaDataTableCellDblClick', 'emptyTortillaDataTableGroupToggle', 'emptyTortillaDataTableRowToggle', 'emptyTortillaDataTableChange', 'emptyTortillaDataTableSelectionChange'],
})
export class EmptyTortillaDataTable {
  protected el: HTMLEmptyTortillaDataTableElement;
  @Output() emptyTortillaDataTableSort = new EventEmitter<EmptyTortillaDataTableCustomEvent<{ key: string; dir: 'asc' | 'desc' | null; }>>();
  @Output() emptyTortillaDataTableFilter = new EventEmitter<EmptyTortillaDataTableCustomEvent<{ filter: string }>>();
  @Output() emptyTortillaDataTablePageChange = new EventEmitter<EmptyTortillaDataTableCustomEvent<{ page: number; pageSize: number }>>();
  @Output() emptyTortillaDataTableColumnResize = new EventEmitter<EmptyTortillaDataTableCustomEvent<{ key: string; width: number }>>();
  @Output() emptyTortillaDataTableColumnReorder = new EventEmitter<EmptyTortillaDataTableCustomEvent<{ order: string[] }>>();
  @Output() emptyTortillaDataTableRowClick = new EventEmitter<EmptyTortillaDataTableCustomEvent<{ row: Record<string, unknown>; rowId: string; }>>();
  @Output() emptyTortillaDataTableRowDblClick = new EventEmitter<EmptyTortillaDataTableCustomEvent<{ row: Record<string, unknown>; rowId: string; }>>();
  @Output() emptyTortillaDataTableCellClick = new EventEmitter<EmptyTortillaDataTableCustomEvent<{ row: Record<string, unknown>; rowId: string; key: string; value: unknown; }>>();
  @Output() emptyTortillaDataTableCellDblClick = new EventEmitter<EmptyTortillaDataTableCustomEvent<{ row: Record<string, unknown>; rowId: string; key: string; value: unknown; }>>();
  @Output() emptyTortillaDataTableGroupToggle = new EventEmitter<EmptyTortillaDataTableCustomEvent<{ path: string[]; groupKey: string; groupValue: string; collapsed: boolean; }>>();
  @Output() emptyTortillaDataTableRowToggle = new EventEmitter<EmptyTortillaDataTableCustomEvent<{ rowId: string; row: Record<string, unknown>; expanded: boolean; }>>();
  @Output() emptyTortillaDataTableChange = new EventEmitter<EmptyTortillaDataTableCustomEvent<{ sort: { key: string; dir: 'asc' | 'desc' } | null; filter: string; page: number; pageSize: number; collapsedGroups: string[]; columnWidths: Record<string, number>; columnOrder: string[]; }>>();
  @Output() emptyTortillaDataTableSelectionChange = new EventEmitter<EmptyTortillaDataTableCustomEvent<{ selectedKeys: string[]; rows: Record<string, unknown>[]; }>>();
  constructor(c: ChangeDetectorRef, r: ElementRef, protected z: NgZone) {
    c.detach();
    this.el = r.nativeElement;
  }
}


import type { EmptyTortillaDataTableCustomEvent } from '@empty-tortilla/core/components';

export declare interface EmptyTortillaDataTable extends Components.EmptyTortillaDataTable {
  /**
   * Fired when the user changes the sort. `detail.key` is the column whose header was
activated; `detail.dir` is `'asc'`, `'desc'`, or `null` when that column's sort was cleared
and the rows are back in their `data` order.
   */
  emptyTortillaDataTableSort: EventEmitter<EmptyTortillaDataTableCustomEvent<{ key: string; dir: 'asc' | 'desc' | null; }>>;
  /**
   * Fired when the global filter value changes.
`detail.filter` is the current search string.
   */
  emptyTortillaDataTableFilter: EventEmitter<EmptyTortillaDataTableCustomEvent<{ filter: string }>>;
  /**
   * Fired when the active page changes.
`detail.page` is 0-based; `detail.pageSize` is the current page size.
   */
  emptyTortillaDataTablePageChange: EventEmitter<EmptyTortillaDataTableCustomEvent<{ page: number; pageSize: number }>>;
  /**
   * Fired after a column is resized. `detail.key` is the column key; `detail.width` is the new pixel width.
   */
  emptyTortillaDataTableColumnResize: EventEmitter<EmptyTortillaDataTableCustomEvent<{ key: string; width: number }>>;
  /**
   * Fired after columns are reordered. `detail.order` is the new array of column keys in display order.
   */
  emptyTortillaDataTableColumnReorder: EventEmitter<EmptyTortillaDataTableCustomEvent<{ order: string[] }>>;
  /**
   * Fired when a body row is clicked.
`detail.row` is the full row data object; `detail.rowId` is the resolved row ID.
A click is a pointer's: no key fires this, and a screen reader is not told that the row
takes a click. Whatever the page does on it needs a control in the row too (a link, a
button).
   */
  emptyTortillaDataTableRowClick: EventEmitter<EmptyTortillaDataTableCustomEvent<{ row: Record<string, unknown>; rowId: string; }>>;
  /**
   * Fired when a body row is double-clicked.
Same detail shape as `emptyTortillaDataTableRowClick`.
   */
  emptyTortillaDataTableRowDblClick: EventEmitter<EmptyTortillaDataTableCustomEvent<{ row: Record<string, unknown>; rowId: string; }>>;
  /**
   * Fired when a body cell is clicked.
`detail.key` is the column key; `detail.value` is the raw cell value.
The parent row click also fires — use `event.stopPropagation()` in the handler if needed.
   */
  emptyTortillaDataTableCellClick: EventEmitter<EmptyTortillaDataTableCustomEvent<{ row: Record<string, unknown>; rowId: string; key: string; value: unknown; }>>;
  /**
   * Fired when a body cell is double-clicked.
Same detail shape as `emptyTortillaDataTableCellClick`.
   */
  emptyTortillaDataTableCellDblClick: EventEmitter<EmptyTortillaDataTableCustomEvent<{ row: Record<string, unknown>; rowId: string; key: string; value: unknown; }>>;
  /**
   * Fired when a group row is collapsed or expanded.
`detail.collapsed` is `true` when the group is now collapsed (hidden), `false` when expanded.
   */
  emptyTortillaDataTableGroupToggle: EventEmitter<EmptyTortillaDataTableCustomEvent<{ path: string[]; groupKey: string; groupValue: string; collapsed: boolean; }>>;
  /**
   * A parent row was expanded or collapsed (`childrenKey`).
   */
  emptyTortillaDataTableRowToggle: EventEmitter<EmptyTortillaDataTableCustomEvent<{ rowId: string; row: Record<string, unknown>; expanded: boolean; }>>;
  /**
   * Fired after any state change (sort, filter, page, group toggle, column resize/reorder).
Provides a full snapshot of the current table state — useful for state persistence and
controlled-mode integrations.

```js
table.addEventListener('emptyTortillaDataTableChange', e => {
  localStorage.setItem('tableState', JSON.stringify(e.detail));
});
```
   */
  emptyTortillaDataTableChange: EventEmitter<EmptyTortillaDataTableCustomEvent<{ sort: { key: string; dir: 'asc' | 'desc' } | null; filter: string; page: number; pageSize: number; collapsedGroups: string[]; columnWidths: Record<string, number>; columnOrder: string[]; }>>;
  /**
   * Fired when the user changes the row selection (`selectionMode`). `detail.selectedKeys` is
the new `selectedKeys`; `detail.rows` the matching row objects.
   */
  emptyTortillaDataTableSelectionChange: EventEmitter<EmptyTortillaDataTableCustomEvent<{ selectedKeys: string[]; rows: Record<string, unknown>[]; }>>;
}


