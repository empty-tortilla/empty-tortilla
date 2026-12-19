import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

// In no particular order (as a server might send them), so each step of the sort cycle shows a
// different order: ascending, descending, and back to this one.
const ROWS = [
  { id: 1, name: 'Bob Smith', role: 'Editor', age: 28 },
  { id: 2, name: 'Carol White', role: 'Viewer', age: 45 },
  { id: 3, name: 'Alice Johnson', role: 'Admin', age: 34 },
];

// The declarative column on its own panel: the first of three column children is bound to
// args, the other two are fixed context. The table itself is the data table's own stories.
const meta: Meta = {
  title: 'Display/DataTableColumn',
  component: 'empty-tortilla-data-table-column',
  tags: ['autodocs'],
  args: {
    colKey: 'name',
    header: 'Name',
    sortable: true,
    colHidden: false,
  },
  argTypes: {
    colKey: { control: 'text' },
    header: { control: 'text' },
    type: { control: 'select', options: ['text', 'number', 'boolean', 'date'] },
    sortable: { control: 'boolean' },
    width: { control: 'number' },
    minWidth: { control: 'number' },
    maxWidth: { control: 'number' },
    colHidden: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj;

/** The column under test, every prop bound through args — shared by every story. */
const column = (args: Record<string, any>) => html`
  <empty-tortilla-data-table-column
    .colKey=${args.colKey}
    .header=${args.header}
    .type=${args.type}
    .sortable=${args.sortable}
    .width=${args.width}
    .minWidth=${args.minWidth}
    .maxWidth=${args.maxWidth}
    .colHidden=${args.colHidden}
  ></empty-tortilla-data-table-column>
`;

export const Default: Story = {
  render: (args) => html`
    <empty-tortilla-data-table label="Users" row-id="id" sortable .data=${ROWS}>
      ${column(args)}
      <empty-tortilla-data-table-column
        col-key="role"
        header="Role"
      ></empty-tortilla-data-table-column>
      <empty-tortilla-data-table-column
        col-key="age"
        header="Age"
        type="number"
      ></empty-tortilla-data-table-column>
    </empty-tortilla-data-table>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('columnheader', { name: new RegExp(args.header) })).toBeInTheDocument();
    expect(canvas.getByText('Alice Johnson')).toBeInTheDocument();
  }),
};

/**
 * A sortable column's header steps through three states each time it is activated (a click,
 * or Enter/Space on its button): ascending (↑), descending (↓), then unsorted (↕), where the
 * rows go back to their original order. The `<th>`'s `aria-sort` and its button's
 * `data-state` say which: `ascending`, `descending` or `none`. The table's Sort event says it
 * too, as `{ key, dir }` with `dir` `'asc'`, `'desc'` or `null` for the unsorted step (shown
 * below the table). Set the table's `sortCycle` to `asc-desc` for two states only: once sorted,
 * the column stays sorted and flips between ascending and descending.
 */
export const SortCycle: Story = {
  name: 'Sort cycle — ascending, descending, unsorted',
  args: { sortCycle: 'asc-desc-none' },
  argTypes: {
    // The table's prop, not the column's: how many steps the cycle has.
    sortCycle: { control: 'inline-radio', options: ['asc-desc-none', 'asc-desc'] },
  },
  render: (args) => html`
    <empty-tortilla-data-table
      label="Users"
      row-id="id"
      sortable
      sort-cycle=${args.sortCycle ?? 'asc-desc-none'}
      .data=${ROWS}
      @emptyTortillaDataTableSort=${(e: CustomEvent) => {
        const out = (e.currentTarget as HTMLElement).parentElement!.querySelector('output')!;
        out.textContent = JSON.stringify(e.detail);
      }}
    >
      ${column(args)}
      <empty-tortilla-data-table-column
        col-key="role"
        header="Role"
      ></empty-tortilla-data-table-column>
      <empty-tortilla-data-table-column
        col-key="age"
        header="Age"
        type="number"
      ></empty-tortilla-data-table-column>
    </empty-tortilla-data-table>
    <p>Last sort event: <output>none yet</output></p>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const th = canvasElement.querySelector<HTMLElement>(`th[data-column="${args.colKey}"]`)!;
    const button = th.querySelector<HTMLElement>('[data-part="sort-button"]')!;
    const output = canvasElement.querySelector('output')!;
    const order = () =>
      Array.from(
        canvasElement.querySelectorAll('tbody [data-part="body-cell"][data-column="name"]'),
      ).map((c) => c.textContent);
    expect(th).toHaveAttribute('aria-sort', 'none');
    expect(button).toHaveAttribute('data-state', 'none');
    expect(order()).toEqual(['Bob Smith', 'Carol White', 'Alice Johnson']);

    await userEvent.click(button);
    await waitFor(() => expect(th).toHaveAttribute('aria-sort', 'ascending'));
    expect(button).toHaveAttribute('data-state', 'ascending');
    expect(order()).toEqual(['Alice Johnson', 'Bob Smith', 'Carol White']);

    await userEvent.click(button);
    await waitFor(() => expect(th).toHaveAttribute('aria-sort', 'descending'));
    expect(order()).toEqual(['Carol White', 'Bob Smith', 'Alice Johnson']);

    // The third step, from the keyboard this time.
    button.focus();
    await userEvent.keyboard('{Enter}');
    if (args.sortCycle === 'asc-desc') {
      await waitFor(() => expect(th).toHaveAttribute('aria-sort', 'ascending'));
    } else {
      await waitFor(() => expect(th).toHaveAttribute('aria-sort', 'none'));
      expect(button).toHaveAttribute('data-state', 'none');
      expect(order()).toEqual(['Bob Smith', 'Carol White', 'Alice Johnson']);
      expect(output).toHaveTextContent(`{"key":"${args.colKey}","dir":null}`);
    }
  }),
};

/**
 * `minWidth` and `maxWidth` only matter once the table is `resizable`: they are how far a
 * person can drag (or arrow-key) the column's grip. Here the Name column starts at 200 px and
 * resizes between 120 and 320 px. Without `resizable` they change nothing on screen.
 */
export const ResizeLimits: Story = {
  name: 'Resize limits (minWidth / maxWidth)',
  args: { width: 200, minWidth: 120, maxWidth: 320 },
  render: (args) => html`
    <empty-tortilla-data-table label="Users" row-id="id" sortable resizable .data=${ROWS}>
      ${column(args)}
      <empty-tortilla-data-table-column
        col-key="role"
        header="Role"
      ></empty-tortilla-data-table-column>
      <empty-tortilla-data-table-column
        col-key="age"
        header="Age"
        type="number"
      ></empty-tortilla-data-table-column>
    </empty-tortilla-data-table>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const grips = await canvas.findAllByRole('separator');
    expect(grips[0]).toHaveAttribute('aria-valuemin', String(args.minWidth));
    expect(grips[0]).toHaveAttribute('aria-valuemax', String(args.maxWidth));
  }),
};

// ── Styled: typed columns (Tailwind / CSS pair) ──────────────────────────────
// What the column children decide, dressed in the data table's own styled pair: a header
// label, a width, and a value type the table formats — a number (grouped digits, aligned to
// the end so the places line up), a date (the locale's short form) and a boolean (the table's
// `trueLabel` / `falseLabel`). The first column is the one the Controls drive; the others are
// fixed context. Cells carry `data-column`, which is how a stylesheet aligns one column.
// The sorted column's label and arrow take the accent; on the third activation the sort is
// cleared, the header goes back to the muted ↕ and the rows to the order below.

const MEMBERS = [
  { id: 3, name: 'Carol White', role: 'Viewer', projects: 1250, joined: '2019-11-27', sso: true },
  { id: 1, name: 'Alice Johnson', role: 'Admin', projects: 12, joined: '2021-03-14', sso: true },
  { id: 4, name: 'David Brown', role: 'Editor', projects: 38, joined: '2023-01-09', sso: true },
  { id: 2, name: 'Bob Smith', role: 'Editor', projects: 7, joined: '2022-08-02', sso: false },
];

/** The fixed context columns, with the attributes a consumer would write. */
const contextColumns = html`
  <empty-tortilla-data-table-column
    col-key="role"
    header="Role"
    width="120"
  ></empty-tortilla-data-table-column>
  <empty-tortilla-data-table-column
    col-key="projects"
    header="Projects"
    type="number"
  ></empty-tortilla-data-table-column>
  <empty-tortilla-data-table-column
    col-key="joined"
    header="Joined"
    type="date"
  ></empty-tortilla-data-table-column>
  <empty-tortilla-data-table-column
    col-key="sso"
    header="SSO"
    type="boolean"
  ></empty-tortilla-data-table-column>
`;

/** The data table's `Tailwind — Styled with sort + filter` classes, plus end-aligned numbers. */
const TW = {
  wrapper:
    'rounded-lg border border-line bg-surface shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  table: 'w-full border-collapse text-sm',
  headerRow: 'border-b border-line bg-subtle',
  headerCell:
    'px-4 py-2.5 text-start text-[11px] font-bold uppercase tracking-wider whitespace-nowrap text-fg-muted select-none first:ps-6 last:pe-6 [&[aria-sort]:not([aria-sort=none])]:text-fg [&_[data-part=sort-indicator]]:ms-1 [&_[data-part=sort-indicator]]:text-[10px] [&_[data-part=sort-indicator]]:text-fg-subtle [&[aria-sort]:not([aria-sort=none])_[data-part=sort-indicator]]:text-accent-fg [&[data-column=projects]]:text-end',
  bodyRow: 'border-b border-line last:border-0 hover:bg-muted motion-safe:transition-colors',
  bodyCell:
    'px-4 py-3 first:ps-6 first:font-medium last:pe-6 [&[data-column=projects]]:text-end [&[data-column=projects]]:tabular-nums [&[data-column=joined]]:text-fg-muted [&[data-column=joined]]:whitespace-nowrap',
  // A sortable header's label is a real button: the cell's type, alignment and width.
  sortButton:
    'inline-block min-h-6 w-full cursor-pointer rounded-sm [text-align:inherit] [text-transform:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
};

export const TailwindStyled: Story = {
  name: 'Tailwind — Typed columns',
  parameters: { tailwind: true },
  args: { colKey: 'name', header: 'Member', type: 'text', width: 200 },
  render: (args) => html`
    <empty-tortilla-data-table
      label="Workspace members"
      row-id="id"
      locale="en-US"
      sortable
      .data=${MEMBERS}
      .wrapperClass=${TW.wrapper}
      .tableClass=${TW.table}
      .headerRowClass=${TW.headerRow}
      .headerCellClass=${TW.headerCell}
      .sortButtonClass=${TW.sortButton}
      .bodyRowClass=${TW.bodyRow}
      .bodyCellClass=${TW.bodyCell}
    >
      ${column(args)} ${contextColumns}
    </empty-tortilla-data-table>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('columnheader', { name: new RegExp(args.header) })).toBeInTheDocument();
    // The number column is formatted by the table and aligned by the stylesheet.
    const projects = await canvas.findByText('1,250');
    expect(getComputedStyle(projects).textAlign).toBe('end');
  }),
};

export const CSSStyled: Story = {
  name: 'CSS — Typed columns',
  parameters: { tailwind: false },
  args: { colKey: 'name', header: 'Member', type: 'text', width: 200 },
  render: (args) => html`
    <style>
      /* The data table's CSS styled pair, cut down to the parts this table renders. */
      .dtc-demo {
        font-size: 14px;
        line-height: calc(20 / 14);
      }
      .dtc-demo *,
      .dtc-demo *::before,
      .dtc-demo *::after {
        box-sizing: border-box;
      }
      .dtc-demo [data-part='wrapper'] {
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      /* While it scrolls (a wide table on a phone) the wrapper is a Tab stop. */
      .dtc-demo [data-part='wrapper']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .dtc-demo [data-part='table'] {
        width: 100%;
        border-collapse: collapse;
        border-spacing: 0;
      }
      .dtc-demo [data-part='header-row'] {
        background: var(--demo-subtle);
        border-bottom: 1px solid var(--demo-line);
      }
      .dtc-demo [data-part='header-cell'] {
        padding: 10px 16px;
        text-align: start;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        color: var(--demo-fg-muted);
        white-space: nowrap;
        user-select: none;
      }
      /* Every sortable header has aria-sort; the sorted one's is not none. */
      .dtc-demo [data-part='header-cell'][aria-sort]:not([aria-sort='none']) {
        color: var(--demo-fg);
      }
      .dtc-demo [data-part='sort-indicator'] {
        margin-inline-start: 4px;
        font-size: 10px;
        color: var(--demo-fg-subtle);
      }
      .dtc-demo [aria-sort]:not([aria-sort='none']) [data-part='sort-indicator'] {
        color: var(--demo-accent-fg);
      }
      /* A sortable header's label is a real button: the cell's type, alignment and width. */
      .dtc-demo [data-part='sort-button'] {
        display: inline-block;
        width: 100%;
        min-height: 24px;
        margin: 0;
        padding: 0;
        border: 0;
        border-radius: var(--demo-radius-sm);
        background: none;
        color: inherit;
        font: inherit;
        letter-spacing: inherit;
        text-align: inherit;
        text-transform: inherit;
        cursor: pointer;
      }
      .dtc-demo [data-part='sort-button']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .dtc-demo [data-part='body-row'] {
        border-bottom: 1px solid var(--demo-line);
      }
      .dtc-demo [data-part='body-row']:last-child {
        border-bottom: 0;
      }
      .dtc-demo [data-part='body-row']:hover {
        background: var(--demo-muted);
      }
      .dtc-demo [data-part='body-cell'] {
        padding: 12px 16px;
      }
      .dtc-demo :is([data-part='header-cell'], [data-part='body-cell']):first-child {
        padding-inline-start: 24px;
      }
      .dtc-demo :is([data-part='header-cell'], [data-part='body-cell']):last-child {
        padding-inline-end: 24px;
      }
      .dtc-demo [data-part='body-cell']:first-child {
        font-weight: 500;
      }
      /* One column, by its key: numbers line up at the end, dates step back. */
      .dtc-demo [data-column='projects'] {
        text-align: end;
        font-variant-numeric: tabular-nums;
      }
      .dtc-demo [data-part='body-cell'][data-column='joined'] {
        color: var(--demo-fg-muted);
        white-space: nowrap;
      }
      @media (prefers-reduced-motion: no-preference) {
        .dtc-demo [data-part='body-row'] {
          transition: background-color 0.1s;
        }
      }
    </style>
    <div class="dtc-demo">
      <empty-tortilla-data-table
        label="Workspace members"
        row-id="id"
        locale="en-US"
        sortable
        .data=${MEMBERS}
      >
        ${column(args)} ${contextColumns}
      </empty-tortilla-data-table>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('columnheader', { name: new RegExp(args.header) })).toBeInTheDocument();
    const projects = await canvas.findByText('1,250');
    expect(getComputedStyle(projects).textAlign).toBe('end');
  }),
};
