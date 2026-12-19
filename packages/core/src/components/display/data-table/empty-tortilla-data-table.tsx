import {
  Component,
  Element,
  Event,
  EventEmitter,
  Listen,
  Method,
  Prop,
  State,
  VNode,
  Watch,
  forceUpdate,
  h,
} from '@stencil/core';
import { renderProp } from '../../../utils/render-prop';
import { startPointerDrag } from '../../../utils/drag';
import { fillTemplate, formatCount, type CountTemplate } from '../../../utils/format';
import { createWindow, type VirtualWindow } from '../../../utils/virtualize';
import { formatNumber } from '../../../utils/number-format';
import { SrStatus } from '../../../utils/sr-status';
import { type LiveMode } from '../../../utils/live';
import { inlineArrowKeys, inlineSign, resolveDirection } from '../../../utils/direction';
import { createFocusHandOver } from '../../../utils/hand-focus';
import { createLentClicks } from '../../../utils/lent-click';
import { hasModifier } from '../../../utils/keys';
import { applyRovingTabindex, nextRovingIndex } from '../../../utils/roving-focus';
import { observeChildren } from '../../../utils/observe-children';
import { whileConnected } from '../../../utils/while-connected';
import { quoteSelectorValue } from '../../../utils/selector';
import { collator, dateTimeFormatter } from '../../../utils/intl';
import { parseLocalDate, resolveLocale } from '../../../utils/locale';
import { jsonProp, toList } from '../../../utils/prop-value';
import type { ColumnDef } from './empty-tortilla-data-table-column';

/**
 * Structural: a column grip drags along the inline axis, so a touch drag on it is the grip's
 * (otherwise the browser pans and cancels it); a vertical swipe still scrolls the page.
 */
const RESIZE_HANDLE_STYLE = { touchAction: 'pan-y' };

interface GroupNode {
  path: string[];
  groupKey: string;
  groupValue: string;
  rows?: Record<string, unknown>[];
  children?: GroupNode[];
}

/** A header that spans several columns (`columnGroups`): its text and the keys it covers. */
export interface ColumnGroupDef {
  header: string;
  keys: string[];
}

/** What `renderGroupCell` receives for one group row. */
export interface DataTableGroupCellInfo {
  /** The group's shown name (`noGroupLabel` for rows with no value). */
  groupValue: string;
  /** The `groupBy` key this level groups by. */
  groupKey: string;
  /** How many rows the group holds, nested groups included. */
  count: number;
  /** The group values from the top level down to this group. */
  path: string[];
  /** The nesting level, `0` at the top. */
  depth: number;
  collapsed: boolean;
  toggle: () => void;
}

/** A row of `data`: any object, read by column key. */
export type DataTableRow = Record<string, unknown>;

/** The debounce, in ms, before a filter's result count is announced (as text-field's count). */
const RESULTS_DELAY = 500;

/** `navKey` prefix of a group row, so it never collides with a row's key. */
const GROUP_NAV = '__group__::';

/**
 * A group cell's nesting indent: the base plus one step per level, both custom properties a
 * stylesheet can set (an inline length would only yield to `!important`).
 */
const groupIndent = (depth: number) =>
  `calc(var(--empty-tortilla-data-table-group-indent, 16px) + var(--empty-tortilla-data-table-group-indent-step, 20px) * ${depth})`;

/** The group a row with no value for the group key falls into; its shown name is `noGroupLabel`. */
const NO_GROUP = '(none)';

/** The fallbacks of `pageInfoLabel` and `filterResultsLabel` (the same as their defaults). */
const PAGE_INFO: CountTemplate = {
  one: 'Page {page} of {pages} ({rows} row)',
  other: 'Page {page} of {pages} ({rows} rows)',
};
const FILTER_RESULTS: CountTemplate = { one: '{rows} row', other: '{rows} rows' };

/** A sortable header's arrow for each state: up, down, and both ways for "click to sort". */
const SORT_GLYPHS = { ascending: ' ↑', descending: ' ↓', none: ' ↕' } as const;

/** How a `date` cell is written: `toLocaleDateString`'s own default. */
const DATE_FORMAT: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
};

/** One body row, before it is a VNode: the full list is cheap, only the window is rendered. */
interface RowItem {
  kind: 'row';
  row: Record<string, unknown>;
  rowId: string;
  selKey: string;
  /** Nesting under `childrenKey`, `0` at the top (`data-level`). */
  level: number;
  parentId?: string;
  kids: Record<string, unknown>[] | null;
  expanded: boolean;
  /** Keyboard identity of the row: its `selKey`. */
  navKey: string;
  /** `navKey` of the row or group this row belongs to, for ArrowLeft in a treegrid. */
  parentNav?: string;
  /** `aria-level`, `aria-posinset` and `aria-setsize` in a treegrid. */
  ariaLevel: number;
  posinset: number;
  setsize: number;
}

/** One group header row (`groupBy`). */
interface GroupItem {
  kind: 'group';
  node: GroupNode;
  depth: number;
  collapsed: boolean;
  pathKey: string;
  navKey: string;
  parentNav?: string;
  ariaLevel: number;
  posinset: number;
  setsize: number;
}

/** Where a run of sibling rows sits in the tree: for the treegrid attributes. */
interface RowContext {
  level: number;
  ariaLevel: number;
  parentId?: string;
  parentKey?: string;
  parentNav?: string;
  /** Position of the first row among its siblings, minus one (a later page starts further on). */
  offset: number;
  /** How many siblings there are in all (every page). */
  total: number;
}

type BodyItem = RowItem | GroupItem;

/**
 * `empty-tortilla-data-table` — full-featured in-house data table.
 *
 * Built on top of `empty-tortilla-data-table-primitive`. Accepts data via the
 * `data` prop and column definitions via the `columns` prop or declarative
 * `<empty-tortilla-data-table-column>` children.
 *
 * Features:
 * - Columns from the `columns` prop or `<empty-tortilla-data-table-column>` children
 * - Sorting, filtering and row selection (`selectionMode`)
 * - Grouping, expandable rows, pagination and faceting
 * - Column visibility, ordering, sizing and pinning; group headers
 * - Row virtualisation: `virtualize` renders only the rows in
 *   the scroll wrapper's view (plus `overscan`), with `spacer` rows keeping the scrollbar's
 *   length, `aria-rowcount` on the table and `aria-rowindex` on every row so assistive
 *   technology still sees the whole set; the consumer gives the wrapper a height
 *   (`wrapperClass`). Only the window's rows are ever built — from the first render, with the
 *   data set before or after the element upgrades. A focused row stays rendered while it has
 *   focus, on its own between spacers when the view scrolls away from it (one row, not every
 *   row in between); focus that leaves for the page releases it. `scrollToRow(i)` brings a row
 *   into view. Grouped, expandable and paginated rows are windowed alike — it is the flat row
 *   list (group header rows included) that is sliced, whatever produced it, and every rendered
 *   row's `aria-rowindex` is its place in that list after the header rows.
 *
 * ## Sorting
 * A sortable column's header holds a `<button data-part="sort-button">`. Activating it (a
 * click, or Enter/Space) sorts that column ascending, then descending, then not at all: the
 * rows go back to their order in `data`. `sortCycle="asc-desc"` drops the last step. Every
 * sortable `<th>` says its state in `aria-sort` and its button in `data-state`, both
 * `ascending`, `descending` or `none`, and the `sort-indicator` arrow is ↑, ↓ or ↕. The
 * `emptyTortillaDataTableSort` event's `dir` is `'asc'`, `'desc'` or `null` (cleared).
 *
 * ## Keyboard
 * - A sortable column's header holds a `<button data-part="sort-button">` (Enter/Space step
 *   through the sort cycle; `aria-sort` stays on the `<th>`).
 * - `resizable`: each grip is a focusable `role="separator"`; the inline arrows resize by 10 px
 *   (Shift: 50 px, mirrored under RTL), Home/End go to the column's `minWidth`/`maxWidth`.
 *   Each sits in a `role="application"` named like it (`display: contents`, no box), as
 *   `empty-tortilla-resizable-handle` does: a reader with a browse mode of its own (NVDA) does
 *   not hand a focusable separator the arrow keys otherwise.
 * - `reorderable`: see that prop.
 * - With `selectionMode` the table is a `role="grid"` whose rows are one Tab stop (see that
 *   prop); under `virtualize` Home/End reach the first/last row of the whole set. ArrowUp on
 *   the first row and ArrowDown on the last stay where they are: the rows do not wrap (the APG
 *   grid), here and in a treegrid.
 * - With `childrenKey` or `groupBy` the table is a `role="treegrid"`: every row says its level,
 *   its position among its siblings and, for a parent or a group, whether it is expanded. The
 *   rows are one Tab stop: ArrowUp/ArrowDown/Home/End move between them; the inline arrows
 *   expand a collapsed row (or move into an expanded one) and collapse it (or move to its
 *   parent), mirrored under RTL; Enter toggles a parent or a group, and so does Space on a
 *   group. The expand and group buttons stay clickable but leave the Tab order to the row.
 * - As a grid or a treegrid the `<table>` itself takes focus (`tabindex="-1"`, so never by
 *   Tab) and passes it to the first Tab stop inside it at once: a screen reader that sets
 *   focus on the table (NVDA's Tab from its reading cursor, in Firefox) lands where Tab would
 *   have gone. A press on a part of the table that takes no focus leaves focus on nothing, as
 *   before. While the wrapper scrolls it is a Tab stop itself, that reader lands on it, and
 *   the table takes no focus.
 * - No body cell or row carries a click listener: one would have every reader call each of
 *   them "clickable" (or "double-tap to activate"), whether or not the page does anything
 *   with a click. The row and cell click events, the click that selects a row in `single`
 *   mode and the one that toggles a group are heard from the table's root instead
 *   (`utils/lent-click`), at the same moment and under the same rules as before. A row click
 *   is a pointer's: what it does for the page needs a control in the row as well (a link, a
 *   button), which the keyboard and a reader reach.
 *
 * ## Cells
 * A column's `type` decides how its cells are shown, sorted and searched: `number` through
 * `Intl.NumberFormat`, `boolean` as `trueLabel`/`falseLabel`, `date` through
 * `Intl.DateTimeFormat` — a `Date`, a timestamp or an ISO string, where a date-only string
 * (`2026-03-15`) is that day in the reader's time zone. A value that is not a number or a
 * date is shown as written. Sorting compares numbers and dates by value and text with the
 * locale's collation; the global filter matches the text shown in the cell.
 *
 * ## Usage — columns prop
 * ```html
 * <empty-tortilla-data-table label="Users"></empty-tortilla-data-table>
 * <script>
 *   const table = document.querySelector('empty-tortilla-data-table');
 *   table.columns = [{ key: 'name', header: 'Name' }, { key: 'role', header: 'Role' }];
 *   table.data = [{ name: 'Alice', role: 'Admin' }];
 * </script>
 * ```
 *
 * ## Usage — declarative column children
 * ```html
 * <empty-tortilla-data-table label="Users">
 *   <empty-tortilla-data-table-column col-key="name" header="Name" sortable></empty-tortilla-data-table-column>
 *   <empty-tortilla-data-table-column col-key="role" header="Role"></empty-tortilla-data-table-column>
 * </empty-tortilla-data-table>
 * ```
 *
 * ## Slots
 * - `empty` — custom empty-state content, shown when `data` has zero rows; falls back to
 *   the underlying `data-table-primitive`'s plain "No data" text. Compose
 *   `empty-tortilla-empty-state` here for an icon/description/actions empty state.
 *   Forwarded straight through to the inner `data-table-primitive`'s own `empty` slot —
 *   no other slots are exposed to consumers yet (use `data-table-primitive` directly
 *   for anything beyond this).
 *
 * ## Styling
 * - **Tailwind**: use `outerClass`, `tableClass`, `headerRowClass`, `headerCellClass`,
 *   `bodyRowClass`, `bodyCellClass`; most other parts have their own `…Class` prop too
 *   (`sortButtonClass`, `resizeHandleClass`, `columnGroupRowClass`/`columnGroupHeaderClass`,
 *   `groupRowClass`/`groupCellClass`/`groupButtonClass`/`groupToggleClass`/`groupCountClass`,
 *   `paginationClass`/`pageSizeSelectClass`/`paginationButtonClass`, `dragHandleClass`,
 *   `columnMenuPanelClass`/`columnMenuClass`/`columnMenuItemClass`, …). These have none and
 *   are reached from a neighbour's class: `sort-indicator` (in `sortButtonClass`),
 *   `group-value` (in `groupButtonClass`), `pagination-left`/`pagination-right`,
 *   `page-size-label` and `pagination-info` (in `paginationClass`), and `reorder` (in
 *   `headerCellClass`)
 * - **Group indent**: `--empty-tortilla-data-table-group-indent` (default `16px`) plus
 *   `--empty-tortilla-data-table-group-indent-step` (default `20px`) per nesting level. Both
 *   must be lengths: write zero as `0px`, not `0` (a bare `0` makes the `calc()` invalid and
 *   drops the indent at every level)
 * - **CSS**: target `[data-part="header-row"]`, `[data-part="header-cell"]`,
 *   `[data-part="body-row"]`, `[data-part="body-cell"]`
 * - **Sort state**: the sorted column is
 *   `[data-part="header-cell"][aria-sort]:not([aria-sort="none"])` (a column that cannot sort
 *   has no `aria-sort`); its button is `[data-part="sort-button"][data-state]` with `ascending`,
 *   `descending` or `none`
 * - **Selection** (`selectionMode`): `[data-part="body-row"][data-state="selected"]`; the
 *   checkbox column is `[data-part="select-header"|"select-cell"]` holding
 *   `[data-part="select-all"|"select-checkbox"]` (`selectCellClass`, `selectCheckboxClass`);
 *   select-all carries `data-state="checked|indeterminate|unchecked"`
 *
 * The host element itself is the outer element: it carries no `data-part`; select it with
 * `[data-empty-tortilla-component-name="data-table"]` or the `empty-tortilla-data-table` tag.
 * The table renders an `empty-tortilla-data-table-primitive` inside it, and `outerClass` and
 * the other class props are forwarded to that.
 */
@Component({
  tag: 'empty-tortilla-data-table',
  shadow: false,
})
export class EmptyTortillaDataTable {
  @Element() host!: HTMLElement;

  // --- Data ---

  /** The rows: an array of objects. In HTML: a JSON attribute. */
  @Prop() data: DataTableRow[] | string = [];

  /**
   * Column definitions. Takes precedence over declarative
   * `<empty-tortilla-data-table-column>` children when both are provided. In HTML: a JSON
   * attribute.
   */
  @Prop() columns: ColumnDef[] | string = [];

  /**
   * Property name within each row object to use as a unique row ID.
   * Falls back to the row's index in `data` when not set (a child row's is `parentId/index`),
   * so ids stay unique across groups, pages and sort orders.
   */
  @Prop() rowId?: string;

  // --- Selection ---

  /**
   * Row selection. `'single'`: clicking a row, or Space on the focused row, selects it and
   * clears the rest (again to clear it). `'multiple'`: a checkbox column with a select-all
   * checkbox in the header; Space toggles the focused row, Shift+click on a checkbox or
   * Shift+Space selects the range from the last toggled row, Ctrl/⌘+A selects every row.
   * Selected rows carry `aria-selected="true"` and `data-state="selected"`. With selection on,
   * the `<table>` is a `role="grid"` (`aria-multiselectable` in `'multiple'`) — a plain table's
   * rows do not expose `aria-selected` — and the body rows are one Tab stop moved by
   * ArrowUp/ArrowDown/Home/End (the row checkboxes stay clickable but leave the Tab order to
   * the row).
   *
   * Select-all covers every top-level row that passes the current filter — all pages, not
   * only the visible one; nested (`childrenKey`) rows are selected one at a time. Set `rowId`
   * so a selection survives sorting and new `data`: without it a row's key is its index in
   * `data` (a child's is `parentKey/index`).
   */
  @Prop() selectionMode: 'none' | 'single' | 'multiple' = 'none';

  /**
   * Keys of the selected rows (see `selectionMode`). Updated as the user selects. In HTML: a
   * comma list or a JSON array.
   */
  @Prop({ mutable: true }) selectedKeys: string[] | string = [];

  /** Accessible name of a row's checkbox; `{row}` is the row's first cell. */
  @Prop() selectRowLabel: string = 'Select {row}';

  /** Accessible name of the select-all checkbox. */
  @Prop() selectAllLabel: string = 'Select all rows';

  /**
   * Announced after the selection changes; `{count}` is the number of selected rows. One text,
   * or one per plural form (`{ one, other, … }`; JSON in HTML).
   */
  @Prop() selectedCountLabel: CountTemplate = '{count} selected';

  /** CSS class(es) on the selection column's header and body cells. */
  @Prop() selectCellClass?: string;

  /** CSS class(es) on every selection checkbox (rows and select-all). */
  @Prop() selectCheckboxClass?: string;

  // --- Accessibility ---

  /** Accessible label passed through to the underlying `<table>` element. */
  @Prop() label?: string;

  // --- Class props ---

  /** CSS class(es) on the outermost container. */
  @Prop() outerClass?: string;

  /** CSS class(es) on the scroll-wrapper. With `virtualize`, give it a height and `overflow: auto` here. */
  @Prop() wrapperClass?: string;

  // --- Virtualisation ---

  /** Render only the rows in view (see the header). The scroll wrapper needs a height. */
  @Prop() virtualize: boolean = false;

  /** Estimated row height in px before a row is measured. */
  @Prop() rowHeight: number = 40;

  /** Rows rendered beyond each edge of the view. */
  @Prop() overscan: number = 6;

  /** CSS class(es) on the `<table>` element. */
  @Prop() tableClass?: string;

  /** CSS class(es) on each `<thead><tr>` header row. */
  @Prop() headerRowClass?: string;

  /** CSS class(es) on each `<th>` header cell. */
  @Prop() headerCellClass?: string;

  /** CSS class(es) on each `<tbody><tr>` body row. */
  @Prop() bodyRowClass?: string;

  /** CSS class(es) on each `<td>` body cell. */
  @Prop() bodyCellClass?: string;

  /** CSS class(es) on the empty-state container. */
  @Prop() emptyClass?: string;

  /** CSS class(es) on each sortable column's `<button data-part="sort-button">`. */
  @Prop() sortButtonClass?: string;

  /** CSS class(es) on each column's resize grip `[data-part="resize-handle"]` (`resizable`). */
  @Prop() resizeHandleClass?: string;

  /** CSS class(es) on the column-group header row `<tr data-part="column-group-row">`. */
  @Prop() columnGroupRowClass?: string;

  /**
   * CSS class(es) on each spanning column-group `<th data-part="column-group-header">`. When
   * unset these cells take `headerCellClass`, as the leaf header cells do.
   */
  @Prop() columnGroupHeaderClass?: string;

  /** CSS class(es) on each group header `<tr data-part="group-row">` (`groupBy`). */
  @Prop() groupRowClass?: string;

  /**
   * CSS class(es) on each group row's spanning `<td data-part="group-cell">`. Its nesting indent
   * is an inline `padding-inline-start` of `--empty-tortilla-data-table-group-indent` (default
   * `16px`) plus `--empty-tortilla-data-table-group-indent-step` (default `20px`) per level, so
   * set those two custom properties (here or on any ancestor) to change it. Both take a length:
   * write zero as `0px`, not `0`, or the `calc()` is invalid and the indent is lost.
   */
  @Prop() groupCellClass?: string;

  /** CSS class(es) on each group row's `<button data-part="group-button" aria-expanded>`. */
  @Prop() groupButtonClass?: string;

  /** CSS class(es) on a group button's arrow `[data-part="group-toggle"]` (not with `renderGroupCell`). */
  @Prop() groupToggleClass?: string;

  /** CSS class(es) on a group button's row count `[data-part="group-count"]` (not with `renderGroupCell`). */
  @Prop() groupCountClass?: string;

  // --- Feature flags ---

  /**
   * Enable single-column sorting. Each sortable header holds a real
   * `<button data-part="sort-button">` around its label and `sort-indicator` (so Enter/Space
   * sort too). Activating a column sorts it ascending, then descending, then (see `sortCycle`)
   * not at all. A column's own `sortable` overrides this either way (`false` opts one column
   * out, `true` makes one column sortable on a table without the flag).
   */
  @Prop() sortable: boolean = false;

  /**
   * What activating the sorted column's header does after descending. `'asc-desc-none'`
   * (default): ascending, descending, then unsorted, with the rows back in their `data` order.
   * `'asc-desc'`: ascending and descending only, so once sorted the table stays sorted.
   */
  @Prop() sortCycle: 'asc-desc-none' | 'asc-desc' = 'asc-desc-none';

  /**
   * Show a global search input above the table that filters rows
   * by matching any column value.
   */
  @Prop() filterable: boolean = false;

  /** Placeholder text for the global filter input. */
  @Prop() filterPlaceholder: string = 'Search…';

  /** CSS class(es) on the filter/toolbar bar container. */
  @Prop() toolbarClass?: string;

  /** CSS class(es) on the global filter `<input>`. */
  @Prop() filterInputClass?: string;

  /**
   * Comma-separated column key(s) to group rows by.
   * Single key: `group-by="department"`.
   * Multi-level: `group-by="department,seniority"` nests seniority groups inside
   * each department group.
   * Groups are collapsible — click a group header row to toggle.
   */
  @Prop() groupBy?: string;

  /**
   * Expandable rows: the key under which a row holds its child rows (an array of
   * rows of the same shape). A row with children gets an expand toggle in its first cell and
   * its children render beneath it, indented by level (`data-level`), when expanded. Sorting,
   * filtering and pagination apply to the top level; children follow their parent. Not
   * combined with `groupBy`.
   */
  @Prop() childrenKey?: string;

  /** Row ids (see `rowId`) expanded on first render. In HTML: a comma list or a JSON array. */
  @Prop() defaultExpanded?: string[] | string;

  /** Accessible name of a collapsed row's toggle; `{row}` is the first cell's value. */
  @Prop() expandRowLabel: string = 'Expand row {row}';

  /** Accessible name of an expanded row's toggle; `{row}` is the first cell's value. */
  @Prop() collapseRowLabel: string = 'Collapse row {row}';

  /** CSS class(es) on the expand toggle `<button>`. */
  @Prop() expandToggleClass?: string;

  /** Enable built-in client-side pagination. */
  @Prop() paginate: boolean = false;

  /** Initial rows per page. Can be changed at runtime via the page-size selector. */
  @Prop() pageSize: number = 10;

  /**
   * Selectable page-size options rendered as a `<select>` inside the pagination bar:
   * `el.pageSizeOptions = [10, 25, 50, 100]`, or in HTML a comma list or a JSON array
   * (`page-size-options="10,25,50"`). When omitted or length ≤ 1 the selector is hidden.
   */
  @Prop() pageSizeOptions?: number[] | string;

  /**
   * Initial page to display (1-based).
   * e.g. `default-page="3"` opens on the third page.
   */
  @Prop() defaultPage: number = 1;

  /** CSS class(es) on the pagination `<tfoot>` cell. */
  @Prop() paginationClass?: string;

  /** CSS class(es) on the rows-per-page `<select data-part="page-size-select">`. */
  @Prop() pageSizeSelectClass?: string;

  /**
   * CSS class(es) on both pagination buttons
   * (`[data-part="pagination-previous-button"|"pagination-next-button"]`).
   * At an end the button is `aria-disabled="true"` (and `data-state="disabled"`), not
   * `disabled`, so style that state with `[aria-disabled="true"]`.
   */
  @Prop() paginationButtonClass?: string;

  /** CSS class(es) on each column's reorder handle `<button>`. */
  @Prop() dragHandleClass?: string;

  /** CSS class(es) on a column's reorder `role="menu"`. */
  @Prop() columnMenuClass?: string;

  /** CSS class(es) on the floating panel that holds a column's reorder menu. */
  @Prop() columnMenuPanelClass?: string;

  /** CSS class(es) on each `role="menuitem"` inside a column's reorder menu. */
  @Prop() columnMenuItemClass?: string;

  /**
   * Sort order applied to groups at every level.
   * - `'name-asc'` / `'name-desc'` — alphabetical by group value
   * - `'count-desc'` / `'count-asc'` — by number of rows in the group
   *
   * When set, groups with more rows appear first (or last) across all pages,
   * so a large group fills several pages before the next group begins.
   */
  @Prop() groupOrder?: 'name-asc' | 'name-desc' | 'count-asc' | 'count-desc';

  /**
   * Column group definitions for multi-row headers. In HTML: a JSON attribute.
   * ```js
   * el.columnGroups = [
   *   { header: 'Personal', keys: ['name', 'email'] },
   *   { header: 'Work',     keys: ['dept', 'role'] },
   * ];
   * ```
   * Columns not listed in any group span both header rows (rowSpan=2).
   */
  @Prop() columnGroups?: ColumnGroupDef[] | string;

  /**
   * Show a resize grip on the inline-end edge of each column header (`[data-part="resize-handle"]`,
   * position it with CSS). Drag it, or focus it (it is a `role="separator"` in the Tab order)
   * and use the inline arrow keys — 10 px a press, 50 px with Shift, mirrored under RTL — or
   * Home/End for the column's `minWidth` (default 50) / `maxWidth`. Widths are clamped to both.
   */
  @Prop() resizable: boolean = false;

  /** Accessible name of a column's resize grip. `{column}` is substituted. */
  @Prop() resizeHandleLabel: string = 'Resize {column}';

  /**
   * `aria-valuetext` of a column's resize grip — what a screen reader speaks for its value.
   * `{width}` is the column's width in px, formatted for `locale`.
   */
  @Prop() resizeHandleValueText: string = '{width} pixels';

  /**
   * Show a reorder control on each column header. Columns can then be reordered by dragging,
   * by focusing a column's handle and pressing the inline arrow keys, or through the handle's
   * menu — all three go through the same code path.
   */
  @Prop() reorderable: boolean = false;

  /** Accessible name for the global filter input. */
  @Prop() filterLabel: string = 'Search table';

  /** Label for the rows-per-page select. */
  @Prop() rowsPerPageLabel: string = 'Rows per page';

  /** Accessible name for a column's reorder handle. `{column}` is substituted. */
  @Prop() reorderHandleLabel: string = 'Reorder {column}';

  /** Menu item that moves a column one position towards the start of the row. */
  @Prop() moveColumnStartLabel: string = 'Move earlier';

  /** Menu item that moves a column one position towards the end of the row. */
  @Prop() moveColumnEndLabel: string = 'Move later';

  /** Announcement made after a column moves. `{column}`, `{position}` and `{total}` are substituted. */
  @Prop() columnMovedLabel: string = '{column} moved to column {position} of {total}';

  /** Text of the previous-page button in the pagination footer. */
  @Prop() previousPageLabel: string = '‹ Previous';

  /** Text of the next-page button in the pagination footer. */
  @Prop() nextPageLabel: string = 'Next ›';

  /**
   * The pagination summary; `{page}`, `{pages}` and `{rows}`. One text, or one per plural form
   * of the row count (`{ one, other, … }`; JSON in HTML).
   */
  @Prop() pageInfoLabel: CountTemplate = {
    one: 'Page {page} of {pages} ({rows} row)',
    other: 'Page {page} of {pages} ({rows} rows)',
  };

  /**
   * Announced after the global filter changes, once typing pauses; `{rows}` is the number of
   * matching rows. One text, or one per plural form (`{ one, other, … }`; JSON in HTML).
   * Filtering to nothing announces `emptyText` instead. A page change announces the
   * `pageInfoLabel` text.
   */
  @Prop() filterResultsLabel: CountTemplate = { one: '{rows} row', other: '{rows} rows' };

  /** Text of the empty state when `data` has no rows (the `empty` slot replaces it). */
  @Prop() emptyText?: string;

  /** Name shown for the group of rows that have no value for the `groupBy` key. */
  @Prop() noGroupLabel: string = '(none)';

  /** How a `boolean` column renders `true`. */
  @Prop() trueLabel: string = 'Yes';

  /** How a `boolean` column renders `false`. */
  @Prop() falseLabel: string = 'No';

  /**
   * BCP 47 language tag for the `number` and `date` cells, every count in the labels, the
   * plural forms, sorting and filtering. The closest `lang` when unset.
   */
  @Prop() locale?: string;

  // --- Render function props ---

  /**
   * Custom renderer for body cells.
   * Replaces the built-in `_formatCell` output. All other cell structure (`<td>`, `data-part`,
   * classes) is preserved.
   * ```js
   * table.renderCell = (value, col, row) => {
   *   if (col.key === 'status') {
   *     const span = document.createElement('span');
   *     span.className = `badge badge-${String(value).toLowerCase()}`;
   *     span.textContent = String(value);
   *     return span;
   *   }
   *   return String(value ?? '');
   * };
   * ```
   * A returned DOM Node is rendered as itself, so its listeners and properties work (an "Edit"
   * button in an actions column). Return a **new node on every call** — a node lives in one
   * place, so one cached node handed to several cells ends up in the last of them. The same
   * applies to every `render*` prop here.
   */
  @Prop() renderCell?: (value: unknown, col: ColumnDef, row: Record<string, unknown>) => unknown;

  /**
   * Custom renderer for column header labels.
   * Replaces the `col.header` text inside each `<th>`. On a sortable column it is rendered
   * inside the sort button (so return phrasing content, not another control); the reorder
   * and resize controls stay siblings of it.
   */
  @Prop() renderHeaderCell?: (col: ColumnDef) => unknown;

  /**
   * Custom renderer for the content inside group rows. Receives the group context including
   * `collapsed` state (`groupValue` is the shown name — `noGroupLabel` for the empty group).
   * The result replaces the default toggle/label/count spans **inside** the group's
   * `<button data-part="group-button" aria-expanded>`, which stays the component's: it is
   * what the keyboard reaches and what carries the expanded state, and it (like a click
   * anywhere on the row) already toggles. Return phrasing, non-interactive content; `toggle()`
   * is for a control elsewhere, not for a click handler on the returned content.
   * Build the content from text nodes, never `innerHTML`: `groupValue` is row data.
   * ```js
   * table.renderGroupCell = ({ groupValue, count }) => {
   *   const el = document.createElement('span');
   *   const name = document.createElement('strong');
   *   name.textContent = groupValue;
   *   const total = new Intl.NumberFormat(document.documentElement.lang || undefined);
   *   el.append(name, ` (${total.format(count)})`);
   *   return el;
   * };
   * ```
   */
  @Prop() renderGroupCell?: (info: DataTableGroupCellInfo) => unknown;

  /**
   * Custom renderer for column group header labels (the spanning `<th>` in the group row).
   * Replaces the `group.header` text. A group split by a column reorder renders one cell per
   * contiguous run of its columns, each through this renderer.
   */
  @Prop() renderColumnGroupHeader?: (group: ColumnGroupDef) => unknown;

  /**
   * How urgently a screen reader hears a filter's result count and a page change: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() resultsLive: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears the selected-row count: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() selectionLive: LiveMode = 'polite';

  /**
   * How urgently a screen reader hears where a moved column landed: `'polite'` (default) waits for a pause, `'assertive'` interrupts, `'off'` says nothing.
   */
  @Prop() reorderLive: LiveMode = 'polite';

  // --- Events ---

  /**
   * Fired when the user changes the sort. `detail.key` is the column whose header was
   * activated; `detail.dir` is `'asc'`, `'desc'`, or `null` when that column's sort was cleared
   * and the rows are back in their `data` order.
   */
  @Event() emptyTortillaDataTableSort!: EventEmitter<{
    key: string;
    dir: 'asc' | 'desc' | null;
  }>;

  /**
   * Fired when the global filter value changes.
   * `detail.filter` is the current search string.
   */
  @Event() emptyTortillaDataTableFilter!: EventEmitter<{ filter: string }>;

  /**
   * Fired when the active page changes.
   * `detail.page` is 0-based; `detail.pageSize` is the current page size.
   */
  @Event() emptyTortillaDataTablePageChange!: EventEmitter<{ page: number; pageSize: number }>;

  /** Fired after a column is resized. `detail.key` is the column key; `detail.width` is the new pixel width. */
  @Event() emptyTortillaDataTableColumnResize!: EventEmitter<{ key: string; width: number }>;

  /** Fired after columns are reordered. `detail.order` is the new array of column keys in display order. */
  @Event() emptyTortillaDataTableColumnReorder!: EventEmitter<{ order: string[] }>;

  /**
   * Fired when a body row is clicked.
   * `detail.row` is the full row data object; `detail.rowId` is the resolved row ID.
   * A click is a pointer's: no key fires this, and a screen reader is not told that the row
   * takes a click. Whatever the page does on it needs a control in the row too (a link, a
   * button).
   */
  @Event() emptyTortillaDataTableRowClick!: EventEmitter<{
    row: Record<string, unknown>;
    rowId: string;
  }>;

  /**
   * Fired when a body row is double-clicked.
   * Same detail shape as `emptyTortillaDataTableRowClick`.
   */
  @Event() emptyTortillaDataTableRowDblClick!: EventEmitter<{
    row: Record<string, unknown>;
    rowId: string;
  }>;

  /**
   * Fired when a body cell is clicked.
   * `detail.key` is the column key; `detail.value` is the raw cell value.
   * The parent row click also fires — use `event.stopPropagation()` in the handler if needed.
   */
  @Event() emptyTortillaDataTableCellClick!: EventEmitter<{
    row: Record<string, unknown>;
    rowId: string;
    key: string;
    value: unknown;
  }>;

  /**
   * Fired when a body cell is double-clicked.
   * Same detail shape as `emptyTortillaDataTableCellClick`.
   */
  @Event() emptyTortillaDataTableCellDblClick!: EventEmitter<{
    row: Record<string, unknown>;
    rowId: string;
    key: string;
    value: unknown;
  }>;

  /**
   * Fired when a group row is collapsed or expanded.
   * `detail.collapsed` is `true` when the group is now collapsed (hidden), `false` when expanded.
   */
  @Event() emptyTortillaDataTableGroupToggle!: EventEmitter<{
    path: string[];
    groupKey: string;
    groupValue: string;
    collapsed: boolean;
  }>;

  /** A parent row was expanded or collapsed (`childrenKey`). */
  @Event() emptyTortillaDataTableRowToggle!: EventEmitter<{
    rowId: string;
    row: Record<string, unknown>;
    expanded: boolean;
  }>;

  /**
   * Fired after any state change (sort, filter, page, group toggle, column resize/reorder).
   * Provides a full snapshot of the current table state — useful for state persistence and
   * controlled-mode integrations.
   *
   * ```js
   * table.addEventListener('emptyTortillaDataTableChange', e => {
   *   localStorage.setItem('tableState', JSON.stringify(e.detail));
   * });
   * ```
   */
  @Event() emptyTortillaDataTableChange!: EventEmitter<{
    sort: { key: string; dir: 'asc' | 'desc' } | null;
    filter: string;
    page: number;
    pageSize: number;
    collapsedGroups: string[];
    columnWidths: Record<string, number>;
    columnOrder: string[];
  }>;

  /**
   * Fired when the user changes the row selection (`selectionMode`). `detail.selectedKeys` is
   * the new `selectedKeys`; `detail.rows` the matching row objects.
   */
  @Event() emptyTortillaDataTableSelectionChange!: EventEmitter<{
    selectedKeys: string[];
    rows: Record<string, unknown>[];
  }>;

  // --- Internal state ---

  /** Resolved column defs (from `columns` prop or registered children). */
  @State() private _colDefs: ColumnDef[] = [];

  /** Column key currently sorted on, or null for unsorted. */
  @State() private _sortKey: string | null = null;

  /** Sort direction when a sort key is active. */
  @State() private _sortDir: 'asc' | 'desc' = 'asc';

  /** Current global filter string. */
  @State() private _globalFilter: string = '';

  /** Current zero-based page index. */
  @State() private _pageIndex: number = 0;

  /** Active rows-per-page value (may differ from pageSize prop after user selects a new size). */
  @State() private _pageSize: number = 10;

  /** Set of group path keys (e.g. "Engineering::Senior") that are collapsed. */
  @State() private _collapsedGroups: Set<string> = new Set();

  /** Per-column pixel widths set by the user via drag-resize. Overrides `col.width`. */
  @State() private _colWidths: Record<string, number> = {};

  /** Current column display order (array of column keys). Empty = natural order from _colDefs. */
  @State() private _colOrder: string[] = [];

  /** Key of the column currently being dragged (for drag-reorder highlight). */
  @State() private _dragSourceCol: string | null = null;

  /** Key of the column currently being dragged over (for drop-zone highlight). */
  @State() private _dragOverCol: string | null = null;

  /**
   * Column whose reorder handle should regain focus after the next render, or null.
   *
   * Reordering rebuilds the header cells, and the focused handle is destroyed rather than
   * moved — focus falls to `<body>`, so a second arrow press does nothing and the keyboard
   * path is unusable past the first move. Restoring it explicitly is deterministic regardless
   * of how the header happens to be reconciled, which matters because `renderHeaderCell` lets
   * a consumer change that shape entirely.
   *
   * Only the keyboard and menu paths set this, and only once a move happened (`_moveColumnBy`).
   * A drag must not steal focus.
   */
  private _refocusHandle: string | null = null;

  /** Key of the column whose header menu is open, or null. */
  @State() private _openColMenu: string | null = null;

  /** Live-region text announcing where a moved column landed. */
  @State() private _reorderMessage = '';

  // Resize drag tracking (non-reactive — DOM is mutated directly during drag)
  private _resizeKey: string | null = null;
  private _resizeStartX = 0;
  private _resizeStartWidth = 0;
  /** `inlineSign` of the table when the resize started: -1 under RTL. */
  private _resizeSign: 1 | -1 = 1;
  private _resizeEl: HTMLElement | null = null;

  // Measured sizes for the resize grips' values, kept by a ResizeObserver (no layout read
  // during a render): each auto-width header cell's width, by column key, and the wrapper's.
  private _measuredWidths = new Map<string, number>();
  private _wrapperWidth = 0;
  private _sizeObserver?: ResizeObserver;
  private _sizeObserved = new Set<Element>();

  /** The locale and direction of the current render (`resolveLocale`, `resolveDirection`). */
  private _loc = 'en';
  private _rtl = false;

  /** `_loc`, resolved again: for handlers that run outside a render. */
  private _locale(): string {
    this._loc = resolveLocale(this.host, this.locale);
    return this._loc;
  }

  // The list and object props, read the same way from a property or a JSON attribute; each is
  // parsed once per value it is given.
  private _dataMemo?: { raw: unknown; rows: DataTableRow[] };
  private get _data(): DataTableRow[] {
    if (!this._dataMemo || this._dataMemo.raw !== this.data) {
      const rows = jsonProp<DataTableRow[]>(this.data);
      this._dataMemo = { raw: this.data, rows: Array.isArray(rows) ? rows : [] };
    }
    return this._dataMemo.rows;
  }

  private _columnsMemo?: { raw: unknown; cols: ColumnDef[] };
  private get _columns(): ColumnDef[] {
    if (!this._columnsMemo || this._columnsMemo.raw !== this.columns) {
      const cols = jsonProp<ColumnDef[]>(this.columns);
      this._columnsMemo = { raw: this.columns, cols: Array.isArray(cols) ? cols : [] };
    }
    return this._columnsMemo.cols;
  }

  private _groupsMemo?: { raw: unknown; groups: ColumnGroupDef[] };
  private get _columnGroups(): ColumnGroupDef[] {
    if (!this._groupsMemo || this._groupsMemo.raw !== this.columnGroups) {
      const groups = jsonProp<ColumnGroupDef[]>(this.columnGroups);
      this._groupsMemo = { raw: this.columnGroups, groups: Array.isArray(groups) ? groups : [] };
    }
    return this._groupsMemo.groups;
  }

  private get _pageSizeOptions(): number[] {
    return toList(this.pageSizeOptions)
      .map(Number)
      .filter((n) => Number.isFinite(n) && n > 0);
  }

  private get _selectedKeys(): string[] {
    return toList(this.selectedKeys);
  }

  /** Whether the component is loaded: a reconnect before that is the first connect. */
  private _loaded = false;

  componentWillLoad() {
    this._expandedRows = new Set(toList(this.defaultExpanded));
    this._colDefs = this._colDefs || [];
    this._pageSize = this.pageSize || 10;
    this._pageIndex = Math.max(0, (this.defaultPage || 1) - 1);
    this._collapsedGroups = this._collapsedGroups || new Set();
    this._colWidths = this._colWidths || {};
    this._colOrder = this._colOrder || [];
    this._resolveColumns();

    // This component's own render() root is a composed <empty-tortilla-data-table-primitive>
    // entirely (see render() below) rather than an element of its own, so "its own root" is
    // the host itself — written imperatively (not via <Host> JSX, which throws in mock-doc
    // for shadow:false).
    this.host.setAttribute('data-empty-tortilla-component-name', 'data-table');
  }

  @Watch('columns')
  onColumnsChange() {
    this._resolveColumns();
  }

  @Listen('emptyTortillaDataTableColumnRegister')
  handleColumnRegister(e: CustomEvent<ColumnDef>) {
    e.stopPropagation();
    // Only use child column registrations when `columns` prop is empty.
    if (this._columns.length > 0) return;
    // A column registers again when one of its props changes (a translated header, a width):
    // the definition with that key is replaced in place.
    const at = this._colDefs.findIndex((c) => c.key === e.detail.key);
    this._colDefs =
      at === -1
        ? [...this._colDefs, e.detail]
        : this._colDefs.map((c, i) => (i === at ? e.detail : c));
  }

  /**
   * Declarative columns follow their children: a column element removed, added or moved is
   * re-read from the DOM (a prop change on one re-registers instead, see above).
   */
  private _columnWiring = whileConnected(() =>
    observeChildren(this.host, (records) => {
      const isColumn = (n: Node) => n.nodeName === 'EMPTY-TORTILLA-DATA-TABLE-COLUMN';
      const touched = records.some(
        (r) => Array.from(r.addedNodes).some(isColumn) || Array.from(r.removedNodes).some(isColumn),
      );
      if (touched) this._resolveColumns(true);
    }),
  );

  /**
   * The clicks of the body: a cell's, a `single`-mode row's, a group row's. Heard without a
   * listener on any of them (see `utils/lent-click`: a listener there reads as "clickable").
   */
  private _clicks = createLentClicks(() => this.host);
  private _clickWiring = whileConnected(() => this._clicks.listen());

  componentDidLoad() {
    this._loaded = true;
    this._columnWiring.start();
    this._clickWiring.start();
  }

  connectedCallback() {
    // Moved in the DOM: the column children may have changed while it was detached.
    if (this._columnWiring.resume()) this._resolveColumns(true);
    // The root it lives in may be another one now.
    this._clickWiring.resume();
    // The virtual window and the size observer went with the disconnect; the next render
    // builds them again (the user's sort, filter, page, widths and order are all kept).
    if (this._loaded) forceUpdate(this);
  }

  /** `fromChildren`: re-read after the column children changed, so none left means no columns. */
  private _resolveColumns(fromChildren = false) {
    const columns = this._columns;
    if (columns.length > 0) {
      this._colDefs = [...columns];
    }
    // If columns prop is empty, columns come via emptyTortillaDataTableColumnRegister events.
    // Reset child-registered defs when switching back to empty columns prop.
    else {
      // Re-collect from DOM children synchronously (already loaded). This table's own columns
      // only: a table nested in a cell has its own.
      const children = Array.from(
        this.host.querySelectorAll('empty-tortilla-data-table-column'),
      ).filter((el) => el.closest('empty-tortilla-data-table') === this.host);
      if (children.length === 0 && fromChildren) this._colDefs = [];
      if (children.length > 0) {
        const defs: ColumnDef[] = [];
        children.forEach((el) => {
          const col = el as HTMLElement & {
            colKey?: string;
            header?: string;
            sortable?: boolean;
            width?: number;
            minWidth?: number;
            maxWidth?: number;
            colHidden?: boolean;
            type?: 'text' | 'number' | 'boolean' | 'date';
          };
          if (col.colKey) {
            defs.push({
              key: col.colKey,
              header: col.header,
              sortable: col.sortable,
              width: col.width,
              minWidth: col.minWidth,
              maxWidth: col.maxWidth,
              hidden: col.colHidden,
              type: col.type,
            });
          }
        });
        if (defs.length > 0 || fromChildren) {
          this._colDefs = defs;
        }
      }
    }
  }

  // --- Expandable rows (childrenKey) ---

  @State() private _expandedRows: Set<string> = new Set();

  /**
   * `defaultExpanded` is a starting point. A framework wrapper re-assigns an equal array on
   * every parent render (an inline `defaultExpanded={['a']}`), which must not collapse the rows
   * the user opened since — only a genuinely different list re-seeds them.
   */
  @Watch('defaultExpanded')
  onDefaultExpandedChange(ids: string[] | string | undefined, prev: string[] | string | undefined) {
    const next = toList(ids);
    const before = toList(prev);
    if (next.length === before.length && next.every((id, i) => id === before[i])) return;
    this._expandedRows = new Set(next);
  }

  private _childRows(row: Record<string, unknown>): Record<string, unknown>[] | null {
    if (!this.childrenKey) return null;
    const kids = row[this.childrenKey];
    return Array.isArray(kids) && kids.length > 0 ? (kids as Record<string, unknown>[]) : null;
  }

  private _toggleRow(rowId: string, row: Record<string, unknown>) {
    const next = new Set(this._expandedRows);
    const expanded = !next.has(rowId);
    if (expanded) next.add(rowId);
    else next.delete(rowId);
    this._expandedRows = next;
    this.emptyTortillaDataTableRowToggle.emit({ rowId, row, expanded });
  }

  // ─── Row selection (selectionMode) ─────────────────────────────────────────────

  @State() private _selectionMessage = '';
  /** Selected keys as a set, rebuilt each render from `selectedKeys`. */
  private _selSet = new Set<string>();
  /** Selection keys of the body rows in rendered order (before windowing), for ranges. */
  private _renderedKeys: string[] = [];
  private _anchorKey: string | null = null;
  /** The `navKey` of the row holding the roving Tab stop. */
  private _activeKey: string | null = null;
  private _rovingApplied = false;
  private _indexOf = new WeakMap<object, number>();
  private _indexedData?: unknown[];

  private get _selecting(): boolean {
    return this.selectionMode === 'single' || this.selectionMode === 'multiple';
  }

  private get _selectColumn(): boolean {
    return this.selectionMode === 'multiple';
  }

  /** A row's selection key: its `rowId` field, else its index in `data`, else `fallback`. */
  private _selectionKey(row: Record<string, unknown>, fallback: string): string {
    if (this.rowId && row[this.rowId] !== undefined) return String(row[this.rowId]);
    const data = this._data;
    if (this._indexedData !== data) {
      this._indexOf = new WeakMap();
      data.forEach((r, i) => {
        if (r && typeof r === 'object') this._indexOf.set(r, i);
      });
      this._indexedData = data;
    }
    const i = this._indexOf.get(row);
    return i !== undefined ? String(i) : fallback;
  }

  /** Every row's key, children included, mapped to its row object. */
  private _keyedRows(): Map<string, Record<string, unknown>> {
    const out = new Map<string, Record<string, unknown>>();
    const walk = (rows: Record<string, unknown>[], parentKey?: string) =>
      rows.forEach((row, idx) => {
        const key = this._selectionKey(
          row,
          parentKey !== undefined ? `${parentKey}/${idx}` : String(idx),
        );
        out.set(key, row);
        const kids = this._childRows(row);
        if (kids) walk(kids, key);
      });
    walk(this._data);
    return out;
  }

  /** Keys select-all covers: the top-level rows passing the filter, on every page. */
  private _selectAllKeys(): string[] {
    return this._processedRows.map((row) => this._selectionKey(row, ''));
  }

  private _commitSelection(next: Set<string>) {
    const keys = [...next];
    this.selectedKeys = keys;
    this._selectionMessage = formatCount(
      this.selectedCountLabel ?? '{count} selected',
      keys.length,
      this._locale(),
    );
    const byKey = this._keyedRows();
    this.emptyTortillaDataTableSelectionChange.emit({
      selectedKeys: keys,
      rows: keys.map((k) => byKey.get(k)).filter((r): r is Record<string, unknown> => !!r),
    });
  }

  /** Select a row: toggle it, or (`range`) select every row between the anchor and it. */
  private _selectRow(key: string, range = false) {
    if (!this._selecting) return;
    const current = new Set(this._selectedKeys);
    if (this.selectionMode === 'single') {
      this._commitSelection(current.has(key) ? new Set() : new Set([key]));
      this._anchorKey = key;
      return;
    }
    const from = this._anchorKey ? this._renderedKeys.indexOf(this._anchorKey) : -1;
    const to = this._renderedKeys.indexOf(key);
    if (range && from >= 0 && to >= 0) {
      const [a, b] = from < to ? [from, to] : [to, from];
      for (let i = a; i <= b; i++) current.add(this._renderedKeys[i]);
    } else {
      if (current.has(key)) current.delete(key);
      else current.add(key);
      this._anchorKey = key;
    }
    this._commitSelection(current);
  }

  private _toggleAll() {
    const all = this._selectAllKeys();
    const current = new Set(this._selectedKeys);
    const allSelected = all.length > 0 && all.every((k) => current.has(k));
    for (const k of all) {
      if (allSelected) current.delete(k);
      else current.add(k);
    }
    this._commitSelection(current);
  }

  /** Whether rows nest (`childrenKey`) or group (`groupBy`): the table is then a treegrid. */
  private get _treegrid(): boolean {
    return !!this.childrenKey || this._groupKeys.length > 0;
  }

  /** Whether the rows are one Tab stop moved by the arrow keys (a grid or a treegrid). */
  private get _rowNav(): boolean {
    return this._selecting || this._treegrid;
  }

  /** The rows the keyboard moves between, group rows included, in rendered order. */
  private _bodyRowEls(): HTMLElement[] {
    return Array.from(this.host.querySelectorAll<HTMLElement>('tbody > tr[data-nav-key]'));
  }

  private _handleRowKeyDown(e: KeyboardEvent, item: BodyItem) {
    if (!this._rowNav) return;
    const row = e.currentTarget as HTMLElement;
    // Keys pressed inside a cell's own control (an expand toggle, a link) are that control's.
    if (e.target !== row) return;
    const expandable = item.kind === 'group' || !!item.kids;
    if (e.key === ' ') {
      if (item.kind === 'row' && this._selecting) {
        e.preventDefault();
        this._selectRow(item.selKey, e.shiftKey && this.selectionMode === 'multiple');
      } else if (item.kind === 'group') {
        e.preventDefault();
        this._toggleItem(item);
      }
      return;
    }
    // keys: not a text input (a row's own keydown; the filter input never reaches it)
    if (e.key === 'Enter') {
      if (!expandable || hasModifier(e)) return;
      e.preventDefault();
      this._toggleItem(item);
      return;
    }
    if ((e.key === 'a' || e.key === 'A') && (e.ctrlKey || e.metaKey)) {
      if (this.selectionMode !== 'multiple') return;
      e.preventDefault();
      const current = new Set(this._selectedKeys);
      this._selectAllKeys().forEach((k) => current.add(k));
      this._commitSelection(current);
      return;
    }
    // Alt+Home, Cmd+ArrowDown, Alt+ArrowLeft (Back) are the browser's, not row navigation.
    if (hasModifier(e)) return;
    if (this._treegrid) {
      const { prevKey, nextKey } = inlineArrowKeys(this.host);
      if (e.key === nextKey || e.key === prevKey) {
        e.preventDefault();
        this._treeArrow(item, e.key === nextKey);
        return;
      }
    }
    if (this.virtualize && this._vwin) {
      this._moveRowFocusVirtual(e, item.navKey);
      return;
    }
    const rows = this._bodyRowEls();
    const at = rows.indexOf(row);
    // The arrows stop at the first and the last row, as the APG grid's do (and as the
    // virtualised path does): the key is still taken, so the page does not scroll instead.
    const next = nextRovingIndex(at, e.key, rows.length, {
      prevKey: 'ArrowUp',
      nextKey: 'ArrowDown',
      wrap: false,
    });
    if (next === null) return;
    e.preventDefault();
    if (next === at) return;
    this._activeKey = rows[next].dataset.navKey ?? null;
    applyRovingTabindex(rows, next);
    rows[next].focus();
  }

  /** Expands or collapses a parent row or a group, as its button does. */
  private _toggleItem(item: BodyItem) {
    if (item.kind === 'group')
      this._toggleGroup(item.node.path, item.node.groupKey, item.node.groupValue);
    else if (item.kids) this._toggleRow(item.rowId, item.row);
  }

  /**
   * The inline arrows of a treegrid (APG): towards the end, a collapsed row expands and an
   * expanded one hands focus to its first child; towards the start, an expanded row collapses
   * and any other goes to its parent.
   */
  private _treeArrow(item: BodyItem, forward: boolean) {
    const expandable = item.kind === 'group' || !!item.kids;
    const expanded = item.kind === 'group' ? !item.collapsed : item.expanded;
    if (forward) {
      if (expandable && !expanded) this._toggleItem(item);
      else if (expandable) {
        const i = this._items.indexOf(item);
        const child = this._items[i + 1];
        if (child && child.parentNav === item.navKey) this._focusNav(child.navKey);
      }
      return;
    }
    if (expandable && expanded) this._toggleItem(item);
    else if (item.parentNav) this._focusNav(item.parentNav);
  }

  /** Moves the rows' Tab stop and focus to the row with `navKey`. */
  private _focusNav(navKey: string) {
    const index = this._items.findIndex((it) => it.navKey === navKey);
    if (index < 0) return;
    this._activeKey = navKey;
    if (this.virtualize && this._vwin) {
      this._focusedRow = index;
      this._pendingRowFocus = navKey;
      this._vwin.scrollToIndex(index, 'nearest');
      forceUpdate(this);
      return;
    }
    const rows = this._bodyRowEls();
    const at = rows.findIndex((r) => r.dataset.navKey === navKey);
    if (at < 0) return;
    applyRovingTabindex(rows, at);
    rows[at].focus();
  }

  /**
   * Row navigation over the whole set rather than the rendered window: Home/End reach the
   * real first and last rows (scrolled into view), and the arrows stop at the ends, as they do
   * without `virtualize`.
   */
  private _moveRowFocusVirtual(e: KeyboardEvent, key: string) {
    const items = this._items;
    const current = items.findIndex((it) => it.navKey === key);
    let target: number | null = null;
    if (e.key === 'ArrowDown') target = Math.min(items.length - 1, current + 1);
    else if (e.key === 'ArrowUp') target = Math.max(0, current - 1);
    else if (e.key === 'Home') target = 0;
    else if (e.key === 'End') target = items.length - 1;
    if (target === null || current === -1) return;
    e.preventDefault();
    if (target === current) return;
    this._focusNav(items[target].navKey);
  }

  /** After a render: the row the virtual keyboard path moved to takes focus. */
  private _focusPendingRow() {
    const key = this._pendingRowFocus;
    if (key === null) return;
    this._pendingRowFocus = null;
    this.host
      .querySelector<HTMLElement>(`tbody > tr[data-nav-key=${quoteSelectorValue(key)}]`)
      ?.focus({ preventScroll: true });
  }

  private _gridApplied = false;

  /**
   * With selection on, the table is a `grid`: rows of a plain `table` do not expose
   * `aria-selected` at all, so a selected row would read as nothing (and `single` mode has no
   * checkbox to say it either). With nested or grouped rows it is a `treegrid`, the one role
   * whose rows carry a level, a position and an expanded state. Written on the composed
   * primitive's `<table>` after it renders.
   */
  private _syncGridRole() {
    const table = this.host.querySelector('[data-part="table"]');
    if (!table) return;
    if (this._rowNav) {
      table.setAttribute('role', this._treegrid ? 'treegrid' : 'grid');
      if (this.selectionMode === 'multiple') table.setAttribute('aria-multiselectable', 'true');
      else table.removeAttribute('aria-multiselectable');
      this._gridApplied = true;
      this._syncGridFocus();
    } else if (this._gridApplied) {
      table.removeAttribute('role');
      table.removeAttribute('aria-multiselectable');
      table.removeAttribute('tabindex');
      this._gridApplied = false;
      this._stopWatchingWrapper();
    }
  }

  private _wrapperWatched?: Element;
  private _unwatchWrapper?: () => void;

  /**
   * The grid takes focus for its first Tab stop (see `_handOver`) unless its wrapper takes
   * focus: a wrapper that scrolls is a Tab stop before the grid (the primitive's
   * `ScrollRegion`), the reader lands there, and its next Tab is the browser's. A grid that
   * took focus as well would be one more stop of a touch reader's swipe inside that region
   * (TalkBack: the region, then "multiselectable, none selected" with nothing else, then the
   * first header). The wrapper becomes a stop, and stops being one, outside any render (a
   * resize), so its `tabindex` is watched.
   */
  private _syncGridFocus() {
    if (!this._gridApplied) return;
    const table = this.host.querySelector('[data-part="table"]');
    const wrapper = table?.closest('[data-part="wrapper"]') ?? undefined;
    if (wrapper !== this._wrapperWatched) {
      this._stopWatchingWrapper();
      this._wrapperWatched = wrapper;
      if (wrapper) {
        // reconnect: wired by every render, and a move back into the document renders.
        this._unwatchWrapper = observeChildren(wrapper, () => this._syncGridFocus(), {
          attributeFilter: ['tabindex'],
        });
      }
    }
    if (!table) return;
    if (wrapper?.hasAttribute('tabindex')) table.removeAttribute('tabindex');
    else table.setAttribute('tabindex', '-1');
  }

  private _stopWatchingWrapper() {
    this._unwatchWrapper?.();
    this._unwatchWrapper = undefined;
    this._wrapperWatched = undefined;
  }

  /**
   * As a grid or a treegrid the `<table>` takes focus (`tabindex="-1"`, never by Tab) and
   * passes it to the first Tab stop inside it: a header's control, else the rows' one stop.
   * A reader that moves focus itself to what follows its cursor (NVDA's Tab in browse mode)
   * is given the table by Firefox, which reports every grid as taking focus. It took none,
   * so that Tab did nothing, at every press, and the table was out of reach from the text
   * above it (`utils/hand-focus.ts`). A plain table is not reported so and is left alone,
   * and so is a grid whose wrapper is a Tab stop (`_syncGridFocus`).
   */
  private _handOver = createFocusHandOver(() =>
    this._gridApplied ? this.host.querySelector<HTMLElement>('[data-part="table"]') : null,
  );

  @Listen('pointerdown', { capture: true })
  handleGridPress(e: PointerEvent) {
    this._handOver.press(e);
  }

  @Listen('focusin')
  handleGridFocus(e: FocusEvent) {
    this._handOver.focus(e);
  }

  /** Attributes a body or group row gets when the rows are a grid or a treegrid. */
  private _rowNavProps(item: BodyItem): Record<string, unknown> {
    if (!this._rowNav) return {};
    const tree = this._treegrid
      ? {
          'aria-level': item.ariaLevel,
          'aria-posinset': item.posinset,
          'aria-setsize': item.setsize,
          'aria-expanded':
            item.kind === 'group'
              ? item.collapsed
                ? 'false'
                : 'true'
              : item.kids
                ? item.expanded
                  ? 'true'
                  : 'false'
                : undefined,
        }
      : {};
    return {
      ...tree,
      'data-nav-key': item.navKey,
      onKeyDown: (e: KeyboardEvent) => this._handleRowKeyDown(e, item),
      onFocus: () => {
        this._activeKey = item.navKey;
      },
    };
  }

  /** Attributes a body row gets when selection is on. */
  private _rowSelectionProps(key: string): Record<string, unknown> {
    if (!this._selecting) return {};
    const selected = this._selSet.has(key);
    return {
      'data-select-key': key,
      'aria-selected': selected ? 'true' : 'false',
      'data-state': selected ? 'selected' : undefined,
    };
  }

  /** What a click on a body row does itself: in `single` mode it selects the row. */
  private _rowClick(key: string): ((e: MouseEvent) => void) | undefined {
    if (!this._selecting || this.selectionMode !== 'single') return undefined;
    return (e) => {
      // A click on a control inside the row is that control's, not a selection.
      if ((e.target as HTMLElement).closest?.('button, a, input, select, textarea')) return;
      this._selectRow(key);
    };
  }

  /** The checkbox cell that leads a body row in `multiple` mode. */
  private _renderSelectCell(key: string, rowName: string): VNode | null {
    if (!this._selectColumn) return null;
    const selected = this._selSet.has(key);
    return (
      <td key="__select__" data-part="select-cell" class={this.selectCellClass || undefined}>
        <input
          type="checkbox"
          data-part="select-checkbox"
          class={this.selectCheckboxClass || undefined}
          tabIndex={-1}
          checked={selected}
          aria-label={fillTemplate(this.selectRowLabel ?? 'Select {row}', { row: rowName })}
          onClick={(e: MouseEvent) => {
            e.stopPropagation();
            this._selectRow(key, e.shiftKey);
            // The browser already flipped the box; a range can leave it where it was.
            (e.target as HTMLInputElement).checked = this._selSet.has(key);
          }}
        />
      </td>
    );
  }

  /** The select-all header cell in `multiple` mode. */
  private _renderSelectHeader(rowSpan?: number): VNode | null {
    if (!this._selectColumn) return null;
    const all = this._selectAllKeys();
    const count = all.filter((k) => this._selSet.has(k)).length;
    const allSelected = all.length > 0 && count === all.length;
    return (
      <th
        key="__select__"
        data-part="select-header"
        scope="col"
        rowSpan={rowSpan}
        class={this.selectCellClass || undefined}
      >
        <input
          type="checkbox"
          data-part="select-all"
          class={this.selectCheckboxClass || undefined}
          checked={allSelected}
          indeterminate={count > 0 && !allSelected}
          data-state={allSelected ? 'checked' : count > 0 ? 'indeterminate' : 'unchecked'}
          disabled={all.length === 0}
          aria-label={this.selectAllLabel ?? 'Select all rows'}
          onClick={(e: MouseEvent) => {
            this._toggleAll();
            const box = e.target as HTMLInputElement;
            const now = all.every((k) => this._selSet.has(k));
            box.checked = now;
            box.indeterminate = false;
          }}
        />
      </th>
    );
  }

  /** After a render: the rows' roving Tab stop. */
  private _syncRoving() {
    if (!this._rowNav) {
      if (this._rovingApplied) {
        this.host
          .querySelectorAll('tbody > tr[data-part="body-row"][tabindex]')
          .forEach((tr) => tr.removeAttribute('tabindex'));
        this._rovingApplied = false;
      }
      return;
    }
    const rows = this._bodyRowEls();
    applyRovingTabindex(
      rows,
      rows.findIndex((r) => r.dataset.navKey === this._activeKey),
    );
    this._rovingApplied = true;
  }

  // ─── Virtualisation ───────────────────────────────────────────────────────────

  private _vwin?: VirtualWindow;
  private _scrollEl?: HTMLElement;
  private _rowTotal = 0;
  /** Header rows above the body (two with `columnGroups`), for `aria-rowindex`/`aria-rowcount`. */
  private _headerRows = 1;
  /** The flat body-row list of the last render, before windowing. */
  private _items: BodyItem[] = [];
  /** Index (in `_items`) of the row that holds focus, kept rendered while it does; -1 for none. */
  private _focusedRow = -1;
  /** Focus was inside a windowed row when this render started (so a patch that moves it restores it). */
  private _rowFocusBeforeRender = false;
  /** The element inside that row that held focus — the row, or a control a render prop put in a cell. */
  private _focusBeforeRender: HTMLElement | null = null;
  /** Selection key of the row the virtual keyboard path moved to, focused after the render. */
  private _pendingRowFocus: string | null = null;

  /**
   * The window exists before the first render, so a table whose data is already set when it
   * upgrades builds only the first page of rows, never all of them (it has no scroll box yet:
   * the util assumes a fallback viewport until `_syncWindow` attaches the wrapper).
   */
  private _createWindow() {
    if (!this.virtualize || this._vwin) return;
    this._vwin = createWindow({
      count: 0,
      estimate: this.rowHeight ?? 40,
      overscan: this.overscan ?? 6,
      pinned: () => (this._focusedRow >= 0 ? [this._focusedRow] : []),
      // A focused row far from the view is rendered on its own, not by stretching the window.
      pinnedAs: 'islands',
      onChange: () => forceUpdate(this),
    });
    this.host.addEventListener('focusin', this._handleRowFocusIn);
    this.host.addEventListener('focusout', this._handleRowFocusOut);
  }

  private _dropWindow() {
    this._vwin?.destroy();
    this._vwin = undefined;
    this._scrollEl = undefined;
    this._focusedRow = -1;
    this.host.removeEventListener('focusin', this._handleRowFocusIn);
    this.host.removeEventListener('focusout', this._handleRowFocusOut);
    this.host.querySelector('[data-part="table"]')?.removeAttribute('aria-rowcount');
  }

  private _handleRowFocusIn = (e: FocusEvent) => {
    const tr = (e.target as HTMLElement | null)?.closest?.('tr[data-index]');
    const index = tr ? Number(tr.getAttribute('data-index')) : -1;
    if (index !== this._focusedRow) this._focusedRow = index;
  };

  private _handleRowFocusOut = (e: FocusEvent) => {
    const to = e.relatedTarget as Node | null;
    if (to && this.host.contains(to)) return;
    if (to) {
      this._focusedRow = -1;
      return;
    }
    // Focus moving nowhere is either the window's own patch moving the row (the render puts
    // focus straight back, see `_restoreRowFocus`) or a real blur — a click on the page's own
    // text. Only the second leaves focus outside a frame later; it releases the row, so the
    // next scroll neither keeps it rendered nor pulls focus back into the table. (Switching
    // windows also blurs with no target, but leaves `activeElement` on the row: kept.)
    if (typeof requestAnimationFrame !== 'function' || typeof document === 'undefined') return;
    requestAnimationFrame(() => {
      const active = document.activeElement;
      if (!active || !this.host.contains(active)) this._focusedRow = -1;
    });
  };

  /**
   * A focused row that this render's patch moved (and so blurred) gets its focus back — on the
   * element that had it when that is still there (a link in a cell: a window that drops rows
   * above moves the rows it keeps, and a moved node loses focus), else on the row.
   */
  private _restoreRowFocus() {
    const before = this._focusBeforeRender;
    this._focusBeforeRender = null;
    if (!this._rowFocusBeforeRender || this._focusedRow < 0 || typeof document === 'undefined')
      return;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    const target =
      before?.isConnected && this.host.contains(before)
        ? before
        : this.host.querySelector<HTMLElement>(`tr[data-index="${this._focusedRow}"]`);
    target?.focus({ preventScroll: true });
  }

  @Watch('virtualize')
  onVirtualizeChange(on: boolean) {
    if (!on) this._dropWindow();
  }

  @Watch('rowHeight')
  @Watch('overscan')
  onWindowConfigChange() {
    this._vwin?.update({ estimate: this.rowHeight ?? 40, overscan: this.overscan ?? 6 });
  }

  /** Scroll a virtualised table so row `index` (0-based, in rendered order) is at the top. */
  @Method()
  async scrollToRow(index: number, block: 'start' | 'center' | 'nearest' = 'start'): Promise<void> {
    this._vwin?.scrollToIndex(index, block);
  }

  /**
   * The body rows to render: every item, or — with `virtualize` — the window's slice plus any
   * pinned row outside it, with spacer rows standing in for the rest so the scrollbar keeps
   * the whole list's length. VNodes (and `renderCell` calls) exist only for what is rendered.
   */
  private _windowRows(items: BodyItem[], cols: ColumnDef[], colCount: number): VNode[] {
    this._rowTotal = items.length;
    const row = (i: number) => this._renderItem(items[i], i, cols);
    const win = this._vwin;
    if (!this.virtualize || !win) return items.map((_, i) => row(i));
    // Inside render, so the window's own change callback cannot schedule another one.
    win.update({ count: items.length });
    const w = win.state;
    const end = Math.min(w.end, items.length);
    const start = Math.min(w.start, end);
    const islands = (w.islands ?? []).filter((i) => i < items.length);
    const out: VNode[] = [];
    const spacer = (height: number, key: string) => {
      if (height <= 0) return;
      out.push(
        <tr
          key={`__spacer__${key}`}
          data-part="spacer"
          aria-hidden="true"
          style={{ height: `${height}px` }}
        >
          <td colSpan={colCount} style={{ padding: '0', border: '0' }} />
        </tr>,
      );
    };
    let top = 0;
    for (const p of islands.filter((i) => i < start)) {
      spacer(win.offsetOf(p) - top, `before-${p}`);
      out.push(row(p));
      top = win.offsetOf(p + 1);
    }
    spacer(win.offsetOf(start) - top, 'start');
    for (let i = start; i < end; i += 1) out.push(row(i));
    let bottom = win.offsetOf(end);
    for (const p of islands.filter((i) => i >= end)) {
      spacer(win.offsetOf(p) - bottom, `after-${p}`);
      out.push(row(p));
      bottom = win.offsetOf(p + 1);
    }
    spacer(win.offsetOf(items.length) - bottom, 'end');
    return out;
  }

  /** The flat list of body rows in rendered order: group header rows, rows, expanded children. */
  private _collectItems(rows: Record<string, unknown>[]): BodyItem[] {
    const items: BodyItem[] = [];
    const groupKeys = this._groupKeys;
    if (groupKeys.length > 0) {
      this._pushGroupItems(items, this._buildGroupTree(rows, groupKeys, []), 0);
    } else {
      // A later page's first row is not the first of the set: its position counts the pages
      // before it, and the set is every page's rows.
      const offset = this.paginate ? this._pageIndex * this._pageSize : 0;
      this._pushRowItems(items, rows, {
        level: 0,
        ariaLevel: 1,
        offset,
        total: this.paginate ? this._totalRows : rows.length,
      });
    }
    return items;
  }

  private _pushGroupItems(out: BodyItem[], nodes: GroupNode[], depth: number, parentNav?: string) {
    const sorted = this._sortGroupNodes(nodes);
    sorted.forEach((node, i) => {
      const pathKey = node.path.join('::');
      const collapsed = this._collapsedGroups.has(pathKey);
      const navKey = `${GROUP_NAV}${pathKey}`;
      out.push({
        kind: 'group',
        node,
        depth,
        collapsed,
        pathKey,
        navKey,
        parentNav,
        ariaLevel: depth + 1,
        posinset: i + 1,
        setsize: sorted.length,
      });
      if (collapsed) return;
      if (node.children) this._pushGroupItems(out, node.children, depth + 1, navKey);
      else if (node.rows)
        this._pushRowItems(out, node.rows, {
          level: 0,
          ariaLevel: depth + 2,
          parentNav: navKey,
          offset: 0,
          total: node.rows.length,
        });
    });
  }

  /**
   * Rows, recursing into `childrenKey` children of expanded rows. A row's id is its `rowId`
   * field, else its index in `data` (unique across groups, pages and sort orders — a
   * group-local index made the first row of every group `0`); a child's is `parentId/index`.
   */
  private _pushRowItems(out: BodyItem[], rows: Record<string, unknown>[], ctx: RowContext) {
    const { level, parentId, parentKey } = ctx;
    rows.forEach((row, idx) => {
      const own = this.rowId && row[this.rowId] !== undefined ? String(row[this.rowId]) : null;
      const rowId =
        own ??
        (parentId !== undefined ? `${parentId}/${idx}` : this._selectionKey(row, String(idx)));
      const selKey = this._selectionKey(
        row,
        parentKey !== undefined ? `${parentKey}/${idx}` : rowId,
      );
      const kids = this._childRows(row);
      const expanded = !!kids && this._expandedRows.has(rowId);
      out.push({
        kind: 'row',
        row,
        rowId,
        selKey,
        level,
        parentId,
        kids,
        expanded,
        navKey: selKey,
        parentNav: ctx.parentNav,
        ariaLevel: ctx.ariaLevel,
        posinset: ctx.offset + idx + 1,
        setsize: ctx.total,
      });
      if (kids && expanded)
        this._pushRowItems(out, kids, {
          level: level + 1,
          ariaLevel: ctx.ariaLevel + 1,
          parentId: rowId,
          parentKey: selKey,
          parentNav: selKey,
          offset: 0,
          total: kids.length,
        });
    });
  }

  /** One body row of either kind; under `virtualize` it carries its place in the list. */
  private _renderItem(item: BodyItem, index: number, cols: ColumnDef[]): VNode {
    const place = this.virtualize
      ? { 'data-index': String(index), 'aria-rowindex': index + this._headerRows + 1 }
      : {};
    return item.kind === 'group'
      ? this._renderGroupRow(item, cols, place)
      : this._renderRow(item, cols, place);
  }

  /** The one body-row renderer: flat, grouped and child rows all come through here. */
  private _renderRow(item: RowItem, cols: ColumnDef[], place: Record<string, unknown>): VNode {
    const { row, rowId, selKey, level, parentId, kids, expanded } = item;
    const firstKey = cols[0]?.key;
    const rowName = firstKey !== undefined ? this._formatCell(row[firstKey], cols[0].type) : rowId;
    return (
      <tr
        key={rowId}
        data-part="body-row"
        data-row-id={rowId}
        {...place}
        data-level={this.childrenKey ? level : undefined}
        data-parent-id={parentId}
        data-expanded={kids ? (expanded ? 'true' : 'false') : undefined}
        class={this.bodyRowClass || undefined}
        {...this._rowNavProps(item)}
        {...this._rowSelectionProps(selKey)}
        ref={this._clicks.ref(this._rowClick(selKey))}
      >
        {this._renderSelectCell(selKey, rowName)}
        {cols.map((col, ci) => (
          <td
            key={col.key}
            data-part="body-cell"
            data-column={col.key}
            class={this.bodyCellClass || undefined}
            ref={this._clicks.ref(() => this._handleCellClick(row, rowId, col.key, row[col.key]))}
          >
            {ci === 0 && kids && (
              <button
                data-part="expand-toggle"
                data-state={expanded ? 'open' : 'closed'}
                class={this.expandToggleClass || undefined}
                type="button"
                // The row is the Tab stop in a treegrid (Enter and the arrows toggle it).
                tabIndex={this._rowNav ? -1 : undefined}
                aria-expanded={expanded ? 'true' : 'false'}
                aria-label={fillTemplate(
                  expanded
                    ? (this.collapseRowLabel ?? 'Collapse row {row}')
                    : (this.expandRowLabel ?? 'Expand row {row}'),
                  { row: rowName },
                )}
                onClick={(e) => {
                  e.stopPropagation();
                  this._toggleRow(rowId, row);
                }}
              >
                <span aria-hidden="true">{expanded ? '▾' : this._rtl ? '◂' : '▸'}</span>
              </button>
            )}
            {this.renderCell
              ? this._rp(this.renderCell(row[col.key], col, row))
              : this._formatCell(row[col.key], col.type)}
          </td>
        ))}
      </tr>
    );
  }

  /**
   * A group header row. The `<button aria-expanded>` is always the component's — with or
   * without `renderGroupCell`, which only supplies its content — so the group is reachable and
   * operable by keyboard and its state is exposed. A click anywhere on the row does the
   * toggling, the button's included (it reaches the row), heard through `_clicks`.
   */
  private _renderGroupRow(
    item: GroupItem,
    cols: ColumnDef[],
    place: Record<string, unknown>,
  ): VNode {
    const { node, depth, collapsed, pathKey } = item;
    const count = this._countGroupRows(node);
    const shown = node.groupValue === NO_GROUP ? (this.noGroupLabel ?? '(none)') : node.groupValue;
    const toggle = () => this._toggleGroup(node.path, node.groupKey, node.groupValue);
    return (
      <tr
        {...place}
        data-part="group-row"
        data-depth={String(depth)}
        class={this.groupRowClass || undefined}
        key={`__group__${pathKey}`}
        {...this._rowNavProps(item)}
        ref={this._clicks.ref(toggle)}
      >
        <td
          colSpan={cols.length + (this._selectColumn ? 1 : 0)}
          data-part="group-cell"
          class={this.groupCellClass || undefined}
          // Logical, so the nesting indent sits on the inline start under RTL as well; built
          // from two custom properties, because an inline length could only be overridden with
          // `!important` (see `groupCellClass`).
          style={{ 'padding-inline-start': groupIndent(depth) }}
        >
          <button
            type="button"
            data-part="group-button"
            class={this.groupButtonClass || undefined}
            // The row is the Tab stop (the table is a treegrid; Enter and Space toggle it).
            tabIndex={this._rowNav ? -1 : undefined}
            aria-expanded={collapsed ? 'false' : 'true'}
          >
            {this.renderGroupCell
              ? this._rp(
                  this.renderGroupCell({
                    groupValue: shown,
                    groupKey: node.groupKey,
                    count,
                    path: node.path,
                    depth,
                    collapsed,
                    toggle,
                  }),
                )
              : [
                  <span
                    data-part="group-toggle"
                    class={this.groupToggleClass || undefined}
                    aria-hidden="true"
                  >
                    {collapsed ? (this._rtl ? '◀' : '▶') : '▼'}
                  </span>,
                  <span data-part="group-value">{shown}</span>,
                  <span data-part="group-count" class={this.groupCountClass || undefined}>
                    ({formatNumber(count, this._loc)})
                  </span>,
                ]}
          </button>
        </td>
      </tr>
    );
  }

  /**
   * Converts a render-prop return value into something Stencil's vdom can render (see
   * `utils/render-prop`): strings, numbers and VNodes pass through; a DOM Node is rendered as
   * itself, so the listeners and properties the consumer put on it keep working.
   */
  private _rp(result: unknown): string | number | boolean | null | undefined | VNode {
    return renderProp(result);
  }

  // Click/dblclick disambiguation — single click is delayed 250 ms so that a
  // rapid second click on the same cell cancels it and emits dblClick instead.
  private _clickTimer: ReturnType<typeof setTimeout> | null = null;
  private _pendingClick: {
    row: Record<string, unknown>;
    rowId: string;
    key: string;
    value: unknown;
  } | null = null;

  private _handleCellClick(
    row: Record<string, unknown>,
    rowId: string,
    key: string,
    value: unknown,
  ) {
    // The same row object and column, not just an equal id: two rows may share an id.
    if (
      this._clickTimer &&
      this._pendingClick?.row === row &&
      this._pendingClick?.rowId === rowId &&
      this._pendingClick?.key === key
    ) {
      clearTimeout(this._clickTimer);
      this._clickTimer = null;
      this._pendingClick = null;
      this.emptyTortillaDataTableCellDblClick.emit({ row, rowId, key, value });
      this.emptyTortillaDataTableRowDblClick.emit({ row, rowId });
      return;
    }
    if (this._clickTimer) {
      clearTimeout(this._clickTimer);
      this._clickTimer = null;
      const p = this._pendingClick;
      this._pendingClick = null;
      if (p) {
        this.emptyTortillaDataTableCellClick.emit({
          row: p.row,
          rowId: p.rowId,
          key: p.key,
          value: p.value,
        });
        this.emptyTortillaDataTableRowClick.emit({ row: p.row, rowId: p.rowId });
      }
    }
    this._pendingClick = { row, rowId, key, value };
    this._clickTimer = setTimeout(() => {
      this._clickTimer = null;
      const p = this._pendingClick;
      this._pendingClick = null;
      if (p) {
        this.emptyTortillaDataTableCellClick.emit({
          row: p.row,
          rowId: p.rowId,
          key: p.key,
          value: p.value,
        });
        this.emptyTortillaDataTableRowClick.emit({ row: p.row, rowId: p.rowId });
      }
    }, 250);
  }

  /**
   * A cell's text, as shown (and as the global filter searches it): numbers and dates through
   * the locale's cached `Intl` formatters, a date-only string as a local day. A value that is
   * not a number or a date is shown as written, never as "NaN" or "Invalid Date".
   */
  private _formatCell(value: unknown, type?: ColumnDef['type']): string {
    if (value === null || value === undefined) return '';
    switch (type) {
      case 'number': {
        const n = typeof value === 'number' ? value : Number(value);
        return value !== '' && Number.isFinite(n) ? formatNumber(n, this._loc) : String(value);
      }
      case 'boolean':
        return value ? (this.trueLabel ?? 'Yes') : (this.falseLabel ?? 'No');
      case 'date': {
        const date = this._dateOf(value);
        if (!date) return value instanceof Date ? '' : String(value);
        try {
          return dateTimeFormatter(this._loc, DATE_FORMAT).format(date);
        } catch {
          return date.toDateString();
        }
      }
      default:
        return String(value);
    }
  }

  /** A `date` cell's value as a `Date`: a date-only string is that local day. */
  private _dateOf(value: unknown): Date | null {
    return value instanceof Date || typeof value === 'number' || typeof value === 'string'
      ? parseLocalDate(value)
      : null;
  }

  /** The value a column sorts by: numbers and dates as numbers, anything else as itself. */
  private _sortValue(value: unknown, type?: ColumnDef['type']): unknown {
    if (value === null || value === undefined || value === '') return null;
    if (type === 'date' || value instanceof Date) return this._dateOf(value)?.getTime() ?? null;
    if (type === 'number') {
      const n = typeof value === 'number' ? value : Number(value);
      return Number.isFinite(n) ? n : null;
    }
    if (type === 'boolean') return value ? 1 : 0;
    return value;
  }

  private _visibleMemo?: { defs: ColumnDef[]; order: string[]; cols: ColumnDef[] };
  /** The shown columns in display order, computed once per change of the defs or the order. */
  private get _visibleColumns(): ColumnDef[] {
    const memo = this._visibleMemo;
    if (memo && memo.defs === this._colDefs && memo.order === this._colOrder) return memo.cols;
    const visible = this._colDefs.filter((c) => !c.hidden);
    let cols = visible;
    if (this._colOrder.length > 0) {
      const byKey = new Map(visible.map((c) => [c.key, c]));
      const ordered = new Set(this._colOrder);
      const inOrder = this._colOrder
        .map((key) => byKey.get(key))
        .filter((c): c is ColumnDef => c != null);
      cols = [...inOrder, ...visible.filter((c) => !ordered.has(c.key))];
    }
    this._visibleMemo = { defs: this._colDefs, order: this._colOrder, cols };
    return cols;
  }

  private _emitChange() {
    this.emptyTortillaDataTableChange.emit({
      sort: this._sortKey ? { key: this._sortKey, dir: this._sortDir } : null,
      filter: this._globalFilter,
      page: this._pageIndex,
      pageSize: this._pageSize,
      collapsedGroups: [...this._collapsedGroups],
      columnWidths: { ...this._colWidths },
      columnOrder: [...this._colOrder],
    });
  }

  /**
   * A column's sort button: another column starts ascending; the sorted one goes ascending →
   * descending → unsorted (or back to ascending under `sortCycle="asc-desc"`). The reorder and
   * resize controls are its siblings, so never sort.
   */
  private _handleHeaderClick(key: string) {
    let dir: 'asc' | 'desc' | null = 'asc';
    if (this._sortKey === key) {
      if (this._sortDir === 'asc') dir = 'desc';
      else if (this.sortCycle !== 'asc-desc') dir = null;
    }
    this._sortKey = dir ? key : null;
    this._sortDir = dir ?? 'asc';
    this._pageIndex = 0;
    this.emptyTortillaDataTableSort.emit({ key, dir });
    this._emitChange();
  }

  /** A sortable column's state, as `aria-sort` and its button's `data-state` say it. */
  private _sortState(col: ColumnDef): 'ascending' | 'descending' | 'none' {
    if (this._sortKey !== col.key) return 'none';
    return this._sortDir === 'asc' ? 'ascending' : 'descending';
  }

  /** Live-region text for the result of a filter or page change (`results-status`). */
  @State() private _resultsMessage = '';
  /** The pending filter announcement: it waits for typing to pause. */
  private _resultsTimer?: ReturnType<typeof setTimeout>;

  private _pageInfoText(): string {
    const loc = this._loc;
    const rows = this._totalRows;
    return formatCount(this.pageInfoLabel ?? PAGE_INFO, rows, loc, {
      page: formatNumber(this._pageIndex + 1, loc),
      pages: formatNumber(this._totalPages, loc),
      rows: formatNumber(rows, loc),
    });
  }

  /** Announces a page change now, dropping a filter announcement still waiting. */
  private _announceNow(text: string) {
    clearTimeout(this._resultsTimer);
    this._resultsTimer = undefined;
    this._resultsMessage = text;
  }

  private _handleFilter(value: string) {
    this._globalFilter = value;
    this._pageIndex = 0;
    // Rows disappearing is a visual change only: say how many are left (WCAG 4.1.3), once
    // typing pauses, so the count does not talk over every typed character.
    clearTimeout(this._resultsTimer);
    this._resultsTimer = setTimeout(() => {
      this._resultsTimer = undefined;
      const rows = this._totalRows;
      const loc = this._locale();
      this._resultsMessage =
        rows === 0
          ? (this.emptyText ?? 'No data')
          : formatCount(this.filterResultsLabel ?? FILTER_RESULTS, rows, loc, {
              rows: formatNumber(rows, loc),
            });
    }, RESULTS_DELAY);
    this.emptyTortillaDataTableFilter.emit({ filter: value });
    this._emitChange();
  }

  private _handlePageChange(newPage: number) {
    const clamped = Math.max(0, Math.min(newPage, this._totalPages - 1));
    this._pageIndex = clamped;
    this._locale();
    this._announceNow(this._pageInfoText());
    this.emptyTortillaDataTablePageChange.emit({ page: clamped, pageSize: this._pageSize });
    this._emitChange();
  }

  private _handlePageSizeChange(newSize: number) {
    this._pageSize = newSize;
    this._pageIndex = 0;
    this._locale();
    this._announceNow(this._pageInfoText());
    this.emptyTortillaDataTablePageChange.emit({ page: 0, pageSize: newSize });
    this._emitChange();
  }

  /**
   * New `data` may hold fewer pages than the one on show (a refresh, a server-side filter):
   * land on the last page that exists rather than an empty "Page 3 of 1". A write from
   * script fires no event: the consumer made the change and knows it.
   */
  @Watch('data')
  onDataChange() {
    const last = this._totalPages - 1;
    if (this._pageIndex > last) this._pageIndex = last;
  }

  /** Whether a column sorts: its own `sortable`, else the table's. */
  private _isSortable(col: ColumnDef | undefined): boolean {
    return col?.sortable ?? this.sortable;
  }

  /**
   * Sorted and filtered rows, computed once per change of what they depend on rather than on
   * every read — the page count, the select-all keys and the render each ask for them.
   */
  private _rowsMemo?: { deps: unknown[]; rows: Record<string, unknown>[] };

  /** One collator for the locale, shared by every comparison of a sort (and cached across). */
  private _collator(): Intl.Collator {
    try {
      return collator(this._loc, { numeric: true, sensitivity: 'base' });
    } catch {
      return collator(undefined, { numeric: true, sensitivity: 'base' });
    }
  }

  /**
   * Sorted by the active column: numbers and dates by value (a `date` column by its time, not
   * its text), text with the locale's collation. Each row's sort value is read once, not once
   * per comparison. Rows with no value come first in either direction.
   */
  private get _sortedRows(): Record<string, unknown>[] {
    const rows = [...this._data];
    if (!this._sortKey) return rows;
    const sortCol = this._colDefs.find((c) => c.key === this._sortKey);
    if (!(sortCol ? this._isSortable(sortCol) : this.sortable)) return rows;
    const key = this._sortKey;
    const sign = this._sortDir === 'asc' ? 1 : -1;
    const type = sortCol?.type;
    const compare = this._collator().compare;
    const keyed = rows.map((row) => ({ row, v: this._sortValue(row[key], type) }));
    keyed.sort((a, b) => {
      const av = a.v;
      const bv = b.v;
      if (av === null && bv === null) return 0;
      if (av === null) return -1;
      if (bv === null) return 1;
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : compare(String(av), String(bv));
      return cmp * sign;
    });
    return keyed.map((k) => k.row);
  }

  private get _processedRows(): Record<string, unknown>[] {
    const deps = [
      this._data,
      this._colDefs,
      this._colOrder,
      this._sortKey,
      this._sortDir,
      this._globalFilter,
      this.sortable,
      this.filterable,
      // The shown text the filter matches, and the collation the sort uses.
      this._loc,
      this.trueLabel,
      this.falseLabel,
    ];
    const memo = this._rowsMemo;
    if (memo && deps.every((d, i) => d === memo.deps[i])) return memo.rows;
    const rows = this._filterRows(this._sortedRows);
    this._rowsMemo = { deps, rows };
    return rows;
  }

  /**
   * Rows whose shown text, in any visible column, contains the filter: "Yes" finds the true
   * booleans, "14.03.2021" a German date, "1.250" a German number. Case-insensitive in the
   * locale's own casing.
   */
  private _filterRows(rows: Record<string, unknown>[]): Record<string, unknown>[] {
    if (!this.filterable || !this._globalFilter) return rows;
    const loc = this._loc;
    const lower = (text: string) => {
      try {
        return text.toLocaleLowerCase(loc);
      } catch {
        return text.toLowerCase();
      }
    };
    const query = lower(this._globalFilter);
    const cols = this._visibleColumns;
    return rows.filter((row) =>
      cols.some((col) => {
        const val = row[col.key];
        return val != null && lower(this._formatCell(val, col.type)).includes(query);
      }),
    );
  }

  private get _totalRows(): number {
    return this._processedRows.length;
  }

  private get _totalPages(): number {
    return Math.max(1, Math.ceil(this._totalRows / this._pageSize));
  }

  private _sortGroupNodes(nodes: GroupNode[]): GroupNode[] {
    if (!this.groupOrder) return nodes;
    const compare = this._collator().compare;
    return [...nodes].sort((a, b) => {
      const ca = this._countGroupRows(a);
      const cb = this._countGroupRows(b);
      switch (this.groupOrder) {
        case 'count-desc':
          return cb - ca;
        case 'count-asc':
          return ca - cb;
        case 'name-desc':
          return compare(b.groupValue, a.groupValue);
        case 'name-asc':
          return compare(a.groupValue, b.groupValue);
        default:
          return 0;
      }
    });
  }

  private _flattenNodesToRows(nodes: GroupNode[]): Record<string, unknown>[] {
    const sorted = this._sortGroupNodes(nodes);
    const result: Record<string, unknown>[] = [];
    for (const node of sorted) {
      if (node.rows) result.push(...node.rows);
      else if (node.children) result.push(...this._flattenNodesToRows(node.children));
    }
    return result;
  }

  private get _groupOrderedRows(): Record<string, unknown>[] {
    const keys = this._groupKeys;
    if (keys.length === 0 || !this.groupOrder) return this._processedRows;
    const tree = this._buildGroupTree(this._processedRows, keys, []);
    return this._flattenNodesToRows(tree);
  }

  private get _paginatedRows(): Record<string, unknown>[] {
    const rows = this._groupOrderedRows;
    if (!this.paginate) return rows;
    const start = this._pageIndex * this._pageSize;
    return rows.slice(start, start + this._pageSize);
  }

  private _isColumnGrouped(colKey: string): boolean {
    return this._columnGroups.some((g) => g.keys.includes(colKey));
  }

  /**
   * The column-group header row. Built from contiguous runs of the *current* column order —
   * one cell per run of columns sharing a group, `colSpan` the run's length — so a column
   * moved out of its group's run never sits under another group's header, and two groups
   * that share a header text both render (they are told apart by index, not by text).
   * Columns in no group take a `rowSpan=2` header cell here.
   */
  private _buildColumnGroupCells(cols: ColumnDef[]): VNode[] {
    const groups = this._columnGroups;
    const groupOf = (key: string) => groups.findIndex((g) => g.keys.includes(key));
    const cells: VNode[] = [];
    for (let i = 0; i < cols.length; ) {
      const gi = groupOf(cols[i].key);
      if (gi === -1) {
        cells.push(this._renderHeaderCell(cols[i], 2));
        i += 1;
        continue;
      }
      let j = i + 1;
      while (j < cols.length && groupOf(cols[j].key) === gi) j += 1;
      const group = groups[gi];
      cells.push(
        <th
          key={`colgroup-${gi}-${cols[i].key}`}
          colSpan={j - i}
          data-part="column-group-header"
          scope="colgroup"
          class={(this.columnGroupHeaderClass ?? this.headerCellClass) || undefined}
        >
          {this.renderColumnGroupHeader
            ? this._rp(this.renderColumnGroupHeader(group))
            : group.header}
        </th>,
      );
      i = j;
    }
    return cells;
  }

  /**
   * The one header cell: the leaf header row and a `rowSpan=2` cell in the column-group row
   * both come through here, so a change to sorting, resizing or reordering lands in both.
   */
  private _renderHeaderCell(col: ColumnDef, rowSpan?: number): VNode {
    const effectiveWidth = this._colWidths[col.key] ?? col.width;
    const sortable = this._isSortable(col);
    // Every sortable header says its state, `none` included: the third step of the cycle.
    const sortState = sortable ? this._sortState(col) : undefined;
    return (
      <th
        key={rowSpan ? `colgroup-solo-${col.key}` : col.key}
        rowSpan={rowSpan}
        data-part="header-cell"
        data-column={col.key}
        class={this.headerCellClass || undefined}
        scope="col"
        aria-sort={sortState}
        style={{
          ...(effectiveWidth ? { width: `${effectiveWidth}px` } : {}),
          ...(this.resizable ? { position: 'relative' as const } : {}),
          ...(rowSpan ? { verticalAlign: 'bottom' } : {}),
        }}
        // Named explicitly when it holds a named control besides the label: a <th>'s accessible
        // name is computed from its subtree, so the reorder handle and the resize grip would
        // otherwise make the column announce as "Reorder Name Name Resize Name".
        aria-label={this.reorderable || this.resizable ? String(col.header ?? col.key) : undefined}
        onDragOver={this.reorderable ? (e: Event) => this._handleDragOver(e, col.key) : undefined}
        onDragLeave={this.reorderable ? () => this._handleDragLeave(col.key) : undefined}
        onDrop={this.reorderable ? (e: Event) => this._handleDrop(e, col.key) : undefined}
        data-drag-over={this.reorderable && this._dragOverCol === col.key ? 'true' : undefined}
        data-drag-source={this.reorderable && this._dragSourceCol === col.key ? 'true' : undefined}
      >
        {this.reorderable && this._renderReorderControl(col)}
        {sortable ? (
          // A real button (APG sortable table): reachable and operable by keyboard, where a
          // click handler on the <th> was pointer-only. aria-sort stays on the <th>.
          <button
            type="button"
            data-part="sort-button"
            data-state={sortState}
            class={this.sortButtonClass || undefined}
            onClick={() => this._handleHeaderClick(col.key)}
          >
            {this.renderHeaderCell ? this._rp(this.renderHeaderCell(col)) : (col.header ?? col.key)}
            <span data-part="sort-indicator" aria-hidden="true">
              {SORT_GLYPHS[sortState ?? 'none']}
            </span>
          </button>
        ) : this.renderHeaderCell ? (
          this._rp(this.renderHeaderCell(col))
        ) : (
          (col.header ?? col.key)
        )}
        {this.resizable && this._renderResizeHandle(col)}
      </th>
    );
  }

  /**
   * A column's resize grip: dragged with a pointer, or focused (a `role="separator"` in the
   * Tab order, as `resizable-handle` is) and moved with the keys. Its value — `aria-valuenow`,
   * `-valuemax`, `-valuetext` — is written by `_syncResizeValues`, not here.
   */
  private _renderResizeHandle(col: ColumnDef): VNode {
    const label = fillTemplate(this.resizeHandleLabel ?? 'Resize {column}', {
      column: String(col.header ?? col.key),
    });
    return (
      // The arrow keys are the grip's, for every reader (see "Keyboard"). No box of its own:
      // the grip stays the header cell's child for layout.
      <span role="application" aria-label={label || undefined} style={{ display: 'contents' }}>
        <span
          data-part="resize-handle"
          data-col={col.key}
          role="separator"
          aria-orientation="vertical"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={col.minWidth ?? 50}
          class={this.resizeHandleClass || undefined}
          style={RESIZE_HANDLE_STYLE}
          onPointerDown={(e: Event) => this._startResize(e, col)}
          onKeyDown={(e: KeyboardEvent) => this._handleResizeKeyDown(e, col)}
        />
      </span>
    );
  }

  /**
   * Writes each grip's value: `aria-valuenow` is the column's width in px — the explicit one,
   * else the measured one; `aria-valuemax` its `maxWidth`, else the wider of that width and the
   * scroll wrapper (a separator with no max is read against ARIA's default of 100, so a 150 px
   * column would be announced as 100); `aria-valuetext` the spoken `resizeHandleValueText`.
   * It reads no layout: the measured sizes come from `_observeSizes`'s ResizeObserver, which
   * calls this again when a cell's size changes without a render (a viewport resize).
   */
  private _syncResizeValues() {
    if (!this.resizable) return;
    const set = (el: Element, name: string, value: string) => {
      if (el.getAttribute(name) !== value) el.setAttribute(name, value);
    };
    this.host.querySelectorAll<HTMLElement>('[data-part="resize-handle"]').forEach((grip) => {
      const key = grip.getAttribute('data-col') ?? '';
      const col = this._colDefs.find((c) => c.key === key);
      const width = col && (this._colWidths[key] ?? col.width ?? this._measuredWidths.get(key));
      if (!col || width === undefined) return;
      const now = Math.round(width);
      set(grip, 'aria-valuenow', String(now));
      set(grip, 'aria-valuemax', String(col.maxWidth ?? Math.max(now, this._wrapperWidth)));
      set(
        grip,
        'aria-valuetext',
        fillTemplate(this.resizeHandleValueText ?? '{width} pixels', {
          width: formatNumber(now, this._loc),
        }),
      );
    });
  }

  /**
   * Keeps one ResizeObserver on the header cells that carry a grip and on the scroll wrapper,
   * so `_syncResizeValues` has their sizes without measuring during a render. New cells are
   * observed after the render that adds them; cells that left the DOM are dropped.
   */
  private _observeSizes() {
    if (!this.resizable || typeof ResizeObserver === 'undefined') {
      this._stopObservingSizes();
      return;
    }
    const observer = (this._sizeObserver ??= new ResizeObserver((entries) => {
      for (const entry of entries) {
        const box = entry.borderBoxSize?.[0];
        const width = Math.round(box ? box.inlineSize : entry.contentRect.width);
        const key = entry.target.getAttribute('data-column');
        if (entry.target.getAttribute('data-part') === 'wrapper') this._wrapperWidth = width;
        else if (key !== null) this._measuredWidths.set(key, width);
      }
      this._syncResizeValues();
    }));
    const targets = new Set<Element>();
    const wrapper = this.host.querySelector('[data-part="wrapper"]');
    if (wrapper) targets.add(wrapper);
    this.host.querySelectorAll('[data-part="resize-handle"]').forEach((grip) => {
      const th = grip.closest('th');
      if (th) targets.add(th);
    });
    for (const el of this._sizeObserved) {
      if (targets.has(el)) continue;
      observer.unobserve(el);
      this._sizeObserved.delete(el);
    }
    for (const el of targets) {
      if (this._sizeObserved.has(el)) continue;
      observer.observe(el);
      this._sizeObserved.add(el);
    }
  }

  private _stopObservingSizes() {
    this._sizeObserver?.disconnect();
    this._sizeObserver = undefined;
    this._sizeObserved.clear();
  }

  private _clampWidth(col: ColumnDef, width: number): number {
    return Math.min(col.maxWidth ?? Infinity, Math.max(col.minWidth ?? 50, width));
  }

  /**
   * The single writer of a column's width, for the drag and the keys alike: clamps to the
   * column's `minWidth`/`maxWidth`, stores it and reports it. `onlyIfChanged` (the keys) skips
   * a press that cannot move it further.
   */
  private _setColumnWidth(col: ColumnDef, width: number, onlyIfChanged = false) {
    const next = this._clampWidth(col, width);
    if (onlyIfChanged && next === (this._colWidths[col.key] ?? col.width)) return;
    this._colWidths = { ...this._colWidths, [col.key]: next };
    this.emptyTortillaDataTableColumnResize.emit({ key: col.key, width: next });
    this._emitChange();
  }

  /**
   * The keyboard path for resizing (WCAG 2.1.1, 2.5.7): the inline arrows grow or shrink the
   * column by a step — mirrored under RTL, since the grip sits on the inline end — Shift for a
   * larger step, Home/End to the bounds. Alt/Ctrl/Meta combinations stay the browser's.
   */
  private _handleResizeKeyDown(e: KeyboardEvent, col: ColumnDef) {
    if (hasModifier(e)) return;
    const { prevKey, nextKey } = inlineArrowKeys(this.host);
    const th = (e.currentTarget as Element | null)?.closest?.('th') as HTMLElement | null;
    const current = Math.round(
      this._colWidths[col.key] ?? col.width ?? th?.getBoundingClientRect().width ?? 0,
    );
    const step = e.shiftKey ? 50 : 10;
    let next: number | null = null;
    if (e.key === nextKey) next = current + step;
    else if (e.key === prevKey) next = current - step;
    else if (e.key === 'Home') next = col.minWidth ?? 50;
    else if (e.key === 'End' && col.maxWidth !== undefined) next = col.maxWidth;
    if (next === null) return;
    e.preventDefault();
    this._setColumnWidth(col, next, true);
  }

  private _startResize(e: Event, col: ColumnDef) {
    const pe = e as PointerEvent;
    const th = (pe.currentTarget as Element).closest('th') as HTMLElement;
    // A second finger on a grip while one resizes is refused, and leaves the running drag alone.
    if (
      !startPointerDrag(
        pe,
        { onMove: (ev) => this._moveResize(ev, col.key), onEnd: (ev) => this._endResize(ev, col) },
        pe.target as Element,
        // One resize per table: the grips share the resize state.
        { owner: this.host },
      )
    )
      return;
    this._resizeKey = col.key;
    this._resizeStartX = pe.clientX;
    // The grip sits at the column's inline end, so under RTL it widens moving left.
    this._resizeSign = inlineSign(this.host);
    this._resizeStartWidth =
      this._colWidths[col.key] ?? col.width ?? th.getBoundingClientRect().width;
    this._resizeEl = th;
  }

  private _moveResize(e: Event, key: string) {
    if (this._resizeKey !== key || !this._resizeEl) return;
    const pe = e as PointerEvent;
    pe.preventDefault();
    const col = this._colDefs.find((c) => c.key === key);
    if (!col) return;
    const newW = this._clampWidth(
      col,
      this._resizeStartWidth + (pe.clientX - this._resizeStartX) * this._resizeSign,
    );
    this._resizeEl.style.width = `${newW}px`;
  }

  private _endResize(e: Event, col: ColumnDef) {
    if (this._resizeKey !== col.key) return;
    const pe = e as PointerEvent;
    const th = this._resizeEl;
    this._resizeKey = null;
    this._resizeEl = null;
    // The browser took the gesture (a pan, a zoom): its coordinates are not where the pointer
    // was (`clientX` is 0), so nothing is committed and the column goes back to its width.
    if (pe.type === 'pointercancel') {
      const width = this._colWidths[col.key] ?? col.width;
      if (th) th.style.width = width !== undefined ? `${width}px` : '';
      return;
    }
    this._setColumnWidth(
      col,
      this._resizeStartWidth + (pe.clientX - this._resizeStartX) * this._resizeSign,
    );
  }

  private _handleDragStart(e: Event, key: string) {
    const de = e as DragEvent;
    de.stopPropagation();
    if (de.dataTransfer) {
      de.dataTransfer.effectAllowed = 'move';
      de.dataTransfer.setData('text/plain', key);
    }
    this._dragSourceCol = key;
  }

  private _handleDragOver(e: Event, key: string) {
    e.preventDefault();
    if (this._dragSourceCol !== key) this._dragOverCol = key;
  }

  private _handleDragLeave(key: string) {
    if (this._dragOverCol === key) this._dragOverCol = null;
  }

  /**
   * The single writer of column order. Drag-and-drop, the arrow keys on a column's handle and
   * the header menu all route through here, so the three affordances cannot drift apart — the
   * drag path was the only one for a long time, which is how this component shipped with no
   * keyboard equivalent at all.
   *
   * Returns the new index, or -1 when the move was a no-op, so callers can announce it.
   */
  private _moveColumnTo(sourceKey: string, toIdx: number): number {
    const keys = this._visibleColumns.map((c) => c.key);
    const fromIdx = keys.indexOf(sourceKey);
    if (fromIdx === -1) return -1;
    const clamped = Math.max(0, Math.min(keys.length - 1, toIdx));
    if (clamped === fromIdx) return -1;

    const newOrder = [...keys];
    newOrder.splice(fromIdx, 1);
    newOrder.splice(clamped, 0, sourceKey);
    this._colOrder = newOrder;
    this.emptyTortillaDataTableColumnReorder.emit({ order: newOrder });
    this._emitChange();
    return clamped;
  }

  componentWillRender() {
    this._rowFocusBeforeRender =
      this.virtualize &&
      this._focusedRow >= 0 &&
      typeof document !== 'undefined' &&
      !!document.activeElement?.closest?.('tr[data-index]') &&
      this.host.contains(document.activeElement);
    this._focusBeforeRender = this._rowFocusBeforeRender
      ? (document.activeElement as HTMLElement)
      : null;
  }

  componentDidRender() {
    this._syncWindow();
    this._syncGridRole();
    this._syncRoving();
    this._observeSizes();
    this._syncResizeValues();
    this._focusPendingRow();
    this._restoreRowFocus();
    const key = this._refocusHandle;
    if (!key) return;
    this._refocusHandle = null;
    this.host
      .querySelector<HTMLElement>(`[data-part="drag-handle"][data-col=${quoteSelectorValue(key)}]`)
      ?.focus();
  }

  disconnectedCallback() {
    this._dropWindow();
    this._columnWiring.stop();
    this._clickWiring.stop();
    this._stopObservingSizes();
    this._stopWatchingWrapper();
    // A pending announcement or click belongs to the page the table left.
    clearTimeout(this._resultsTimer);
    this._resultsTimer = undefined;
    if (this._clickTimer) clearTimeout(this._clickTimer);
    this._clickTimer = null;
    this._pendingClick = null;
  }

  /**
   * After a render: the window learns the scroll box and each row's height, and the table its
   * full row count. The wrapper's Tab stop and name are the composed primitive's `ScrollRegion`
   * (it measures the virtualised, fixed-height wrapper like any other), not written here.
   */
  private _syncWindow() {
    if (!this.virtualize) return;
    this._createWindow();
    const win = this._vwin;
    if (!win) return;
    if (!this._scrollEl) {
      const wrapper = this.host.querySelector<HTMLElement>('[data-part="wrapper"]');
      if (wrapper) {
        this._scrollEl = wrapper;
        win.update({ scrollEl: wrapper });
      }
    }
    win.update({ count: this._rowTotal });
    this.host
      .querySelector('[data-part="table"]')
      ?.setAttribute('aria-rowcount', String(this._rowTotal + this._headerRows));
    this.host.querySelectorAll<HTMLElement>('tbody > tr[data-index]').forEach((tr) => {
      win.measure(Number(tr.getAttribute('data-index')), tr);
    });
  }

  /** Moves a column `delta` positions along the inline axis and announces where it landed. */
  private _moveColumnBy(sourceKey: string, delta: number) {
    const keys = this._visibleColumns.map((c) => c.key);
    const fromIdx = keys.indexOf(sourceKey);
    if (fromIdx === -1) return;
    const toIdx = this._moveColumnTo(sourceKey, fromIdx + delta);
    if (toIdx === -1) return;
    // The re-render moves the header cells, which blurs the handle: give its focus back. Only
    // after a real move — a no-op key (Home on the first column) renders nothing, and a stale
    // request would steal focus on whatever render came next. The arrow keys and the menu
    // both land here; a drag calls `_moveColumnTo` directly and never moves focus.
    this._refocusHandle = sourceKey;

    const col = this._visibleColumns.find((c) => c.key === sourceKey);
    const name = col?.header ?? sourceKey;
    // Announced, because a column moving is a visual change with no focus change to imply it:
    // the handle keeps focus exactly where it was.
    this._reorderMessage = fillTemplate(
      this.columnMovedLabel ?? '{column} moved to column {position} of {total}',
      {
        column: String(name),
        position: formatNumber(toIdx + 1, this._locale()),
        total: formatNumber(keys.length, this._loc),
      },
    );
  }

  private _handleDrop(e: Event, targetKey: string) {
    e.preventDefault();
    const de = e as DragEvent;
    const sourceKey = de.dataTransfer?.getData('text/plain') ?? this._dragSourceCol;
    if (sourceKey && sourceKey !== targetKey) {
      this._moveColumnTo(sourceKey, this._visibleColumns.map((c) => c.key).indexOf(targetKey));
    }
    this._dragSourceCol = null;
    this._dragOverCol = null;
  }

  /**
   * Arrow keys on a column's handle move it along the **inline** axis, so under RTL
   * `ArrowRight` moves it towards the start — the columns themselves mirror, and keys that did
   * not would disagree with what is on screen (see `utils/direction`).
   */
  private _handleHandleKeyDown = (e: KeyboardEvent, key: string) => {
    // ArrowDown/ArrowUp open the menu (the composed dropdown-menu handles them, per the APG
    // menu-button pattern). They are the block axis, so they never collide with the inline
    // keys that move the column.
    // A modified key is not a move: Alt+ArrowLeft is Back, Cmd+Arrow the browser's.
    if (hasModifier(e)) return;
    const { prevKey, nextKey } = inlineArrowKeys(this.host);
    const keys = this._visibleColumns.map((c) => c.key);
    // A real move keeps the handle focused across the re-render (see `_moveColumnBy`), so the
    // keys can be pressed repeatedly.
    if (e.key === prevKey) {
      e.preventDefault();
      this._moveColumnBy(key, -1);
    } else if (e.key === nextKey) {
      e.preventDefault();
      this._moveColumnBy(key, 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      this._moveColumnBy(key, -keys.length);
    } else if (e.key === 'End') {
      e.preventDefault();
      this._moveColumnBy(key, keys.length);
    }
  };

  // --- Column menu (the discoverable path to the same two moves) ---

  /**
   * Opens or closes one column's menu programmatically. A user-initiated open/close lands in
   * the same `_openColMenu` through the composed dropdown-menu's `emptyTortillaDropdownMenuOpen`/`Close`.
   */
  _toggleColumnMenu(key: string) {
    this._openColMenu = this._openColMenu === key ? null : key;
  }

  /**
   * The reorder control: a real `<button>` in the tab order, not the `aria-hidden` span this
   * used to be. It is both the drag handle and the menu trigger, so there is one affordance to
   * find rather than two competing ones.
   */
  private _renderReorderControl(col: ColumnDef): VNode {
    const keys = this._visibleColumns.map((c) => c.key);
    const idx = keys.indexOf(col.key);
    const name = String(col.header ?? col.key);
    const open = this._openColMenu === col.key;
    // Inline fallbacks: newSpecPage() does not apply a non-mutable @Prop's declared default on
    // its first pass, and a framework wrapper passing an explicit `undefined` clears it the
    // same way — either leaves the handle with no accessible name at all.
    const handleLabel = fillTemplate(this.reorderHandleLabel ?? 'Reorder {column}', {
      column: name,
    });

    return (
      // Not positioned: the menu is a `fixed` popover panel (below), so this span must not
      // become its containing block — a 45px-wide inline-block would wrap every item onto
      // two lines. `inline-block` keeps the handle's box predictable across engines.
      <span data-part="reorder" style={{ display: 'inline-block' }}>
        {/* The menu button is this library's own: floating panel, roving focus, Escape,
            outside click and focus return all come from it. The drag handle doubles as its
            trigger, so there is one control rather than two competing ones. */}
        <empty-tortilla-dropdown-menu
          data-col={col.key}
          open={open}
          menuLabel={handleLabel}
          menuClass={this.columnMenuClass}
          panelClass={this.columnMenuPanelClass}
          itemClass={this.columnMenuItemClass}
          // `fixed` + a z-index: in a table with an `overflow: hidden`/`auto` wrapper — the
          // common case — an absolutely-positioned menu is clipped at the wrapper's edge (a
          // short table leaves no room below the header) or painted under the rows, out of
          // reach. The popover repositions it on scroll, on resize and when its size changes
          // while it is open.
          strategy="fixed"
          zIndex={10}
          onEmptyTortillaDropdownMenuOpen={(e: CustomEvent<void>) => {
            e.stopPropagation();
            this._openColMenu = col.key;
          }}
          onEmptyTortillaDropdownMenuClose={(e: CustomEvent<void>) => {
            e.stopPropagation();
            if (this._openColMenu === col.key) this._openColMenu = null;
          }}
          onEmptyTortillaDropdownMenuSelect={(e: CustomEvent<{ value: string }>) => {
            e.stopPropagation();
            this._moveColumnBy(col.key, e.detail.value === 'earlier' ? -1 : 1);
          }}
        >
          <button
            slot="trigger"
            type="button"
            data-part="drag-handle"
            data-col={col.key}
            class={this.dragHandleClass}
            draggable={true}
            aria-label={handleLabel}
            aria-haspopup="menu"
            onDragStart={(e: Event) => this._handleDragStart(e, col.key)}
            onDragEnd={() => this._handleDragEnd()}
            onKeyDown={(e: KeyboardEvent) => this._handleHandleKeyDown(e, col.key)}
          />
          <empty-tortilla-menu-item value="earlier" disabled={idx <= 0}>
            {this.moveColumnStartLabel ?? 'Move earlier'}
          </empty-tortilla-menu-item>
          <empty-tortilla-menu-item value="later" disabled={idx === -1 || idx >= keys.length - 1}>
            {this.moveColumnEndLabel ?? 'Move later'}
          </empty-tortilla-menu-item>
        </empty-tortilla-dropdown-menu>
      </span>
    );
  }

  private _handleDragEnd() {
    this._dragSourceCol = null;
    this._dragOverCol = null;
  }

  private get _groupKeys(): string[] {
    if (!this.groupBy) return [];
    return this.groupBy
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);
  }

  private _buildGroupTree(
    rows: Record<string, unknown>[],
    keys: string[],
    path: string[],
  ): GroupNode[] {
    const [currentKey, ...remainingKeys] = keys;
    const order: string[] = [];
    const buckets = new Map<string, Record<string, unknown>[]>();
    for (const row of rows) {
      const val = row[currentKey] != null ? String(row[currentKey]) : NO_GROUP;
      const existing = buckets.get(val);
      if (existing) {
        existing.push(row);
      } else {
        order.push(val);
        buckets.set(val, [row]);
      }
    }
    return order.map((groupValue) => {
      const nodePath = [...path, groupValue];
      const groupRows = buckets.get(groupValue) ?? [];
      if (remainingKeys.length > 0) {
        return {
          path: nodePath,
          groupKey: currentKey,
          groupValue,
          children: this._buildGroupTree(groupRows, remainingKeys, nodePath),
        } as GroupNode;
      }
      return { path: nodePath, groupKey: currentKey, groupValue, rows: groupRows } as GroupNode;
    });
  }

  private _countGroupRows(node: GroupNode): number {
    if (node.rows) return node.rows.length;
    if (node.children) return node.children.reduce((sum, c) => sum + this._countGroupRows(c), 0);
    return 0;
  }

  private _toggleGroup(path: string[], groupKey: string, groupValue: string) {
    const key = path.join('::');
    const next = new Set(this._collapsedGroups);
    const willCollapse = !next.has(key);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    this._collapsedGroups = next;
    this.emptyTortillaDataTableGroupToggle.emit({
      path,
      groupKey,
      groupValue,
      collapsed: willCollapse,
    });
    this._emitChange();
  }

  render() {
    this._createWindow();
    this._loc = resolveLocale(this.host, this.locale);
    this._rtl = resolveDirection(this.host) === 'rtl';
    this._selSet = new Set(this._selectedKeys);
    const extraCols = this._selectColumn ? 1 : 0;
    const cols = this._visibleColumns;
    const hasColumnGroups = this._columnGroups.length > 0;
    const pageSizeOptions = this._pageSizeOptions;
    this._headerRows = cols.length === 0 ? 0 : hasColumnGroups ? 2 : 1;
    const paginatedRows = this._paginatedRows;
    const isEmpty = this._totalRows === 0;
    const totalPages = this._totalPages;
    // The flat row list is cheap (no VNodes); only the rows the window shows are built.
    const items = isEmpty ? [] : this._collectItems(paginatedRows);
    this._items = items;
    this._renderedKeys = [];
    if (this._selecting)
      for (const it of items) if (it.kind === 'row') this._renderedKeys.push(it.selKey);
    const atFirstPage = this._pageIndex === 0;
    const atLastPage = this._pageIndex >= totalPages - 1;

    const primitive = (
      <empty-tortilla-data-table-primitive
        label={this.label || undefined}
        empty={isEmpty}
        emptyText={this.emptyText}
        outerClass={this.outerClass || undefined}
        wrapperClass={this.wrapperClass || undefined}
        tableClass={this.tableClass || undefined}
        emptyClass={this.emptyClass || undefined}
      >
        <slot name="empty" />
        {cols.length > 0 && (
          <thead slot="header">
            {/* Column group row — only rendered when columnGroups prop is set */}
            {hasColumnGroups && (
              <tr data-part="column-group-row" class={this.columnGroupRowClass || undefined}>
                {this._renderSelectHeader(2)}
                {this._buildColumnGroupCells(cols)}
              </tr>
            )}
            <tr data-part="header-row" class={this.headerRowClass || undefined}>
              {!hasColumnGroups && this._renderSelectHeader()}
              {/* Skip ungrouped columns here — they already span 2 rows in the group row above */}
              {(hasColumnGroups ? cols.filter((col) => this._isColumnGrouped(col.key)) : cols).map(
                (col) => this._renderHeaderCell(col),
              )}
            </tr>
          </thead>
        )}

        {!isEmpty && <tbody>{this._windowRows(items, cols, cols.length + extraCols)}</tbody>}

        {this.paginate && this._totalRows > 0 && (
          <tfoot slot="footer">
            <tr>
              {/* td must stay display:table-cell for colSpan to work; flex lives on the inner div */}
              <td colSpan={cols.length + extraCols} style={{ padding: '0' }}>
                <div data-part="pagination" class={this.paginationClass || undefined}>
                  <div data-part="pagination-left">
                    {pageSizeOptions.length > 1 && (
                      <label data-part="page-size-label">
                        {this.rowsPerPageLabel ?? 'Rows per page'}
                        <select
                          data-part="page-size-select"
                          class={this.pageSizeSelectClass || undefined}
                          onChange={(e) =>
                            this._handlePageSizeChange(
                              Number((e.target as HTMLSelectElement).value),
                            )
                          }
                        >
                          {pageSizeOptions.map((size) => (
                            <option
                              key={String(size)}
                              value={String(size)}
                              selected={size === this._pageSize}
                            >
                              {formatNumber(size, this._loc)}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </div>
                  <div data-part="pagination-right">
                    {/* `type="button"`: a table inside a <form> must page, not submit. At an end
                        the button is `aria-disabled` rather than `disabled`, which would throw
                        the focus of a user paging with Enter to <body>. */}
                    <button
                      type="button"
                      data-part="pagination-previous-button"
                      class={this.paginationButtonClass || undefined}
                      aria-disabled={atFirstPage ? 'true' : undefined}
                      data-state={atFirstPage ? 'disabled' : undefined}
                      onClick={() => {
                        if (this._pageIndex > 0) this._handlePageChange(this._pageIndex - 1);
                      }}
                    >
                      {this.previousPageLabel ?? '‹ Previous'}
                    </button>
                    <span data-part="pagination-info">{this._pageInfoText()}</span>
                    <button
                      type="button"
                      data-part="pagination-next-button"
                      class={this.paginationButtonClass || undefined}
                      aria-disabled={atLastPage ? 'true' : undefined}
                      data-state={atLastPage ? 'disabled' : undefined}
                      onClick={() => {
                        if (this._pageIndex < this._totalPages - 1)
                          this._handlePageChange(this._pageIndex + 1);
                      }}
                    >
                      {this.nextPageLabel ?? 'Next ›'}
                    </button>
                  </div>
                </div>
              </td>
            </tr>
          </tfoot>
        )}
      </empty-tortilla-data-table-primitive>
    );

    // When filterable, wrap toolbar + primitive in a plain div. Avoid <Host> in
    // shadow:false — it causes a tag-name crash in Stencil's mock-doc (JSDOM).
    if (this.filterable) {
      return (
        <div data-part="data-table">
          <div data-part="toolbar" class={this.toolbarClass || undefined}>
            <input
              type="search"
              data-part="filter-input"
              class={this.filterInputClass || undefined}
              value={this._globalFilter}
              placeholder={this.filterPlaceholder || undefined}
              aria-label={this.filterLabel ?? 'Search table'}
              onInput={(e) => this._handleFilter((e.target as HTMLInputElement).value)}
            />
          </div>
          {primitive}
          {this._renderReorderLiveRegion()}
          {this._renderSelectionLiveRegion()}
          {this._renderResultsLiveRegion()}
        </div>
      );
    }

    // An array rather than a wrapper when there is no toolbar: wrapping would change this
    // component's rendered shape for every consumer, and only the announcers need the extra
    // nodes. A plain table renders exactly the primitive, as it always did.
    return this.reorderable || this._selecting || this.paginate
      ? [
          primitive,
          this._renderReorderLiveRegion(),
          this._renderSelectionLiveRegion(),
          this._renderResultsLiveRegion(),
        ].filter(Boolean)
      : primitive;
  }

  /** Announces a filter's result count and a page change: both change rows, not focus. */
  private _renderResultsLiveRegion(): VNode | null {
    if (!this.filterable && !this.paginate) return null;
    return <SrStatus part="results-status" text={this._resultsMessage} live={this.resultsLive} />;
  }

  /** Announces the selected count: select-all changes many rows with one key press. */
  private _renderSelectionLiveRegion(): VNode | null {
    if (!this._selecting) return null;
    return (
      <SrStatus part="selection-status" text={this._selectionMessage} live={this.selectionLive} />
    );
  }

  /**
   * Announces where a moved column landed. A column changing position is a visual change with
   * no accompanying focus change — the handle keeps focus — so nothing would otherwise tell a
   * screen-reader user that the key press did anything.
   */
  private _renderReorderLiveRegion(): VNode | null {
    if (!this.reorderable) return null;
    return <SrStatus part="reorder-status" text={this._reorderMessage} live={this.reorderLive} />;
  }
}
