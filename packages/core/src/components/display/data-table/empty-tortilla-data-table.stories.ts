import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const USERS = [
  {
    id: 'u1',
    name: 'Alice Johnson',
    email: 'alice@example.com',
    role: 'Admin',
    status: 'Active',
    joined: '2023-01-15',
    score: 98,
  },
  {
    id: 'u2',
    name: 'Bob Smith',
    email: 'bob@example.com',
    role: 'Editor',
    status: 'Active',
    joined: '2023-03-22',
    score: 74,
  },
  {
    id: 'u3',
    name: 'Carol White',
    email: 'carol@example.com',
    role: 'Viewer',
    status: 'Inactive',
    joined: '2022-11-08',
    score: 61,
  },
  {
    id: 'u4',
    name: 'David Brown',
    email: 'david@example.com',
    role: 'Editor',
    status: 'Active',
    joined: '2024-02-01',
    score: 87,
  },
  {
    id: 'u5',
    name: 'Eve Martinez',
    email: 'eve@example.com',
    role: 'Admin',
    status: 'Active',
    joined: '2023-07-19',
    score: 92,
  },
  {
    id: 'u6',
    name: 'Frank Lee',
    email: 'frank@example.com',
    role: 'Viewer',
    status: 'Inactive',
    joined: '2022-09-30',
    score: 45,
  },
  {
    id: 'u7',
    name: 'Grace Kim',
    email: 'grace@example.com',
    role: 'Editor',
    status: 'Active',
    joined: '2024-04-12',
    score: 79,
  },
  {
    id: 'u8',
    name: 'Henry Patel',
    email: 'henry@example.com',
    role: 'Viewer',
    status: 'Active',
    joined: '2023-11-05',
    score: 66,
  },
];

const USER_COLUMNS = [
  { key: 'name', header: 'Name' },
  { key: 'email', header: 'Email' },
  { key: 'role', header: 'Role' },
  { key: 'status', header: 'Status' },
  { key: 'joined', header: 'Joined', type: 'date' as const },
];

const PRODUCTS = [
  {
    sku: 'P001',
    name: 'Widget Pro',
    category: 'Hardware',
    price: 12999,
    stock: 142,
    inStock: true,
    added: '2026-03-15',
  },
  {
    sku: 'P002',
    name: 'Gadget Lite',
    category: 'Electronics',
    price: 4999,
    stock: 0,
    inStock: false,
    added: '2025-11-02',
  },
  {
    sku: 'P003',
    name: 'Thingamajig',
    category: 'Accessories',
    price: 2499,
    stock: 38,
    inStock: true,
    added: '2026-01-20',
  },
  {
    sku: 'P004',
    name: 'Doohickey Max',
    category: 'Hardware',
    price: 8900,
    stock: 7,
    inStock: true,
    added: '2024-07-09',
  },
  {
    sku: 'P005',
    name: 'Gizmo Plus',
    category: 'Electronics',
    price: 34999,
    stock: 0,
    inStock: false,
    added: '2025-05-30',
  },
];

// ── Large dataset generators ──────────────────────────────────────────────────

const FIRST_NAMES = [
  'Alice',
  'Bob',
  'Carol',
  'David',
  'Eve',
  'Frank',
  'Grace',
  'Henry',
  'Iris',
  'Jack',
  'Kate',
  'Liam',
  'Mia',
  'Noah',
  'Olivia',
  'Paul',
  'Quinn',
  'Rachel',
  'Sam',
  'Tara',
];
const LAST_NAMES = [
  'Johnson',
  'Smith',
  'Williams',
  'Brown',
  'Jones',
  'Garcia',
  'Miller',
  'Davis',
  'Wilson',
  'Taylor',
  'Anderson',
  'Thomas',
  'Jackson',
  'White',
  'Harris',
  'Martin',
  'Lee',
  'Thompson',
  'Moore',
  'Clark',
];
const DEPARTMENTS = [
  'Engineering',
  'Marketing',
  'Sales',
  'Support',
  'Finance',
  'HR',
  'Legal',
  'Design',
];
const SENIORITY = ['Intern', 'Junior', 'Mid-level', 'Senior', 'Lead', 'Principal', 'Director'];
const LOCATIONS = [
  'New York',
  'San Francisco',
  'London',
  'Berlin',
  'Tokyo',
  'Sydney',
  'Toronto',
  'Paris',
];
const EMP_STATUSES = ['Active', 'Active', 'Active', 'Active', 'Inactive', 'Pending'];

function makeEmployee(i: number) {
  return {
    id: i + 1,
    name: `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(i * 3) % LAST_NAMES.length]}`,
    email: `user${i + 1}@corp.io`,
    department: DEPARTMENTS[i % DEPARTMENTS.length],
    seniority: SENIORITY[(i * 2) % SENIORITY.length],
    location: LOCATIONS[(i * 5) % LOCATIONS.length],
    status: EMP_STATUSES[i % EMP_STATUSES.length],
    score: ((i * 37 + 13) % 100) + 1,
    salary: 40000 + (i % 8) * 10000 + ((i * 13) % 15000),
    joined: `${2018 + Math.floor(i / 60)}-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
    projects: (i % 9) + 1,
  };
}

const EMPLOYEES_50 = Array.from({ length: 50 }, (_, i) => makeEmployee(i));
const EMPLOYEES_100 = Array.from({ length: 100 }, (_, i) => makeEmployee(i));
const EMPLOYEES_1000 = Array.from({ length: 1000 }, (_, i) => makeEmployee(i));

// The group-order stories need departments of clearly different sizes: in EMPLOYEES_100 every
// department has 12 or 13 people, already in first-seen order, so count-desc would change
// nothing. Here the sizes run from 30 down to 4 (no ties), and the departments are dealt out
// in a scrambled order (37 is coprime with 100) so first-seen order is not size order.
const DEPARTMENT_SIZES: Record<string, number> = {
  Engineering: 7,
  Marketing: 14,
  Sales: 8,
  Support: 22,
  Finance: 5,
  HR: 10,
  Legal: 4,
  Design: 30,
};
const DEPARTMENT_POOL = DEPARTMENTS.flatMap((d) =>
  Array.from({ length: DEPARTMENT_SIZES[d]! }, () => d),
);
const EMPLOYEES_UNEVEN = EMPLOYEES_100.map((e, i) => ({
  ...e,
  department: DEPARTMENT_POOL[(i * 37) % DEPARTMENT_POOL.length],
}));

/**
 * The table design every story that is not a `Tailwind — …` one shares, written once.
 *
 * `styledTable` nests all of it under `.demo-data-table`, the class on the story's wrapper,
 * so nothing leaks on a docs page where every story shares one document. Colours, radii and
 * shadows are the demo theme's (`--demo-*`), which is what gives every story its light and
 * its dark rendering. The rules also set what Tailwind's preflight would otherwise supply
 * (box-sizing, font inheritance, cell padding, text alignment), so a story reads the same
 * with Tailwind switched off.
 */
const BASE_CSS = `
  font-size: 14px;
  line-height: calc(20 / 14);

  & *, & *::before, & *::after { box-sizing: border-box; }

  /* ── The card: the scroll wrapper carries the border, the table scrolls inside it ── */
  [data-part="wrapper"] {
    border: 1px solid var(--demo-line);
    border-radius: var(--demo-radius-lg);
    background: var(--demo-surface);
    box-shadow: var(--demo-shadow-sm);
  }
  /* While it scrolls (a wide table on a phone) the wrapper is a Tab stop. */
  [data-part="wrapper"]:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: 2px;
  }
  [data-part="table"] {
    width: 100%;
    border-collapse: collapse;
    border-spacing: 0;
  }

  /* ── Header ── */
  [data-part="header-row"] {
    background: var(--demo-subtle);
    border-bottom: 1px solid var(--demo-line);
  }
  [data-part="header-cell"] {
    padding: 10px 16px;
    text-align: start;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: .05em;
    text-transform: uppercase;
    color: var(--demo-fg-muted);
    white-space: nowrap;
  }
  [data-part="header-cell"]:first-child { padding-inline-start: 24px; }
  [data-part="header-cell"]:last-child { padding-inline-end: 24px; }
  /* The sorted column: darker label, accent arrow (and the arrow itself changes shape). Every
     sortable header has aria-sort; "none" is the unsorted one. */
  [data-part="header-cell"][aria-sort]:not([aria-sort="none"]) { color: var(--demo-fg); }
  [data-part="sort-indicator"] {
    margin-inline-start: 4px;
    font-size: 10px;
    color: var(--demo-fg-subtle);
  }
  [aria-sort]:not([aria-sort="none"]) [data-part="sort-indicator"] { color: var(--demo-accent-fg); }
  /* A sortable header's label is a real button: it takes the cell's type and alignment, and
     fills the cell's width so the whole label is the target (beside a reorder handle it only
     takes its own width, so the two stay on one line). */
  [data-part="sort-button"] {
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
  [data-part="reorder"] + [data-part="sort-button"] { width: auto; }
  [data-part="sort-button"]:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: 2px;
  }

  /* ── Body ── */
  [data-part="body-row"] { border-bottom: 1px solid var(--demo-line); }
  [data-part="body-row"]:last-child { border-bottom: 0; }
  [data-part="body-row"]:hover { background: var(--demo-muted); }
  [data-part="body-cell"] { padding: 12px 16px; }
  [data-part="body-cell"]:first-child { padding-inline-start: 24px; font-weight: 500; }
  [data-part="body-cell"]:last-child { padding-inline-end: 24px; }
  [data-part="empty"] {
    padding: 48px 24px;
    text-align: center;
    color: var(--demo-fg-subtle);
    font-style: italic;
  }

  /* ── Toolbar: the search field sits above the card ── */
  [data-part="toolbar"] { padding-block-end: 12px; }
  [data-part="filter-input"] {
    appearance: none;
    width: 100%;
    max-width: 288px;
    height: 36px;
    padding: 0 12px;
    border: 1px solid var(--demo-line-strong);
    border-radius: var(--demo-radius);
    background: var(--demo-surface);
    color: var(--demo-fg);
    font: inherit;
  }
  [data-part="filter-input"]::placeholder { color: var(--demo-fg-subtle); opacity: 1; }
  [data-part="filter-input"]:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: 2px;
  }

  /* ── Column groups ── */
  [data-part="column-group-row"] {
    background: var(--demo-subtle);
    border-bottom: 1px solid var(--demo-line);
  }
  [data-part="column-group-header"] {
    padding: 6px 16px;
    text-align: center;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: .05em;
    text-transform: uppercase;
    color: var(--demo-fg-muted);
    border-inline-end: 1px solid var(--demo-line);
  }
  [data-part="column-group-header"]:last-child { border-inline-end: 0; }

  /* ── Row groups ── */
  [data-part="group-row"] {
    background: var(--demo-subtle);
    cursor: pointer;
    user-select: none;
  }
  [data-part="group-row"]:hover { background: var(--demo-muted); }
  /* A group row takes focus like a body row, ringed inside so the scrolling wrapper cannot
     clip it. */
  [data-part="group-row"]:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: -2px;
  }
  /* One 16px line for the arrow, the value and the count, so all three share a centre. */
  [data-part="group-cell"] {
    padding: 4px 16px;
    font-size: 11px;
    line-height: 16px;
    font-weight: 700;
    letter-spacing: .05em;
    text-transform: uppercase;
    color: var(--demo-fg-muted);
    border-block: 1px solid var(--demo-line);
  }
  /* Sub-groups are indented by the component; a lighter weight sets them back further. */
  [data-part="group-row"][data-depth="1"] [data-part="group-cell"] { font-weight: 600; }
  [data-part="group-button"] {
    display: inline-flex;
    align-items: center;
    min-height: 24px;
    padding: 0;
    border: 0;
    border-radius: var(--demo-radius-sm);
    background: none;
    font: inherit;
    letter-spacing: inherit;
    text-transform: inherit;
    color: inherit;
    cursor: pointer;
  }
  [data-part="group-button"]:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: 2px;
  }
  [data-part="group-toggle"] {
    display: inline-block;
    width: 14px;
    margin-inline-end: 6px;
    font-size: 9px;
  }
  [data-part="group-count"] {
    margin-inline-start: 8px;
    padding: 0 7px;
    border-radius: 9999px;
    background: var(--demo-emphasis);
    color: var(--demo-fg);
    font-size: 10px;
    font-weight: 600;
  }

  /* ── Pagination ── */
  [data-part="pagination"] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 16px;
    width: 100%;
    padding: 10px 24px;
    background: var(--demo-subtle);
    border-top: 1px solid var(--demo-line);
    font-size: 13px;
    color: var(--demo-fg-muted);
  }
  [data-part="pagination-left"],
  [data-part="pagination-right"],
  [data-part="page-size-label"] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  [data-part="page-size-select"],
  [data-part="pagination-previous-button"],
  [data-part="pagination-next-button"] {
    border: 1px solid var(--demo-line-strong);
    border-radius: var(--demo-radius);
    background: var(--demo-surface);
    color: var(--demo-fg);
    font: inherit;
    cursor: pointer;
  }
  /* Compact 32 px controls, the footer's size. */
  [data-part="page-size-select"] { height: 32px; padding: 0 8px; }
  [data-part="pagination-previous-button"],
  [data-part="pagination-next-button"] { height: 32px; padding: 0 12px; font-weight: 500; }
  /* At an end the button is aria-disabled, not disabled: it keeps focus for a keyboard user. */
  [data-part="pagination-previous-button"]:hover:not([aria-disabled="true"]),
  [data-part="pagination-next-button"]:hover:not([aria-disabled="true"]) { background: var(--demo-muted); }
  [data-part="pagination-previous-button"][aria-disabled="true"],
  [data-part="pagination-next-button"][aria-disabled="true"] { opacity: .5; cursor: not-allowed; }
  [data-part="page-size-select"]:focus-visible,
  [data-part="pagination-previous-button"]:focus-visible,
  [data-part="pagination-next-button"]:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: 2px;
  }

  /* ── Column resize handle: a grip that is there at rest, so touch can find it ── */
  [data-part="resize-handle"] {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0;
    width: 10px;
    border-radius: var(--demo-radius-sm);
    cursor: col-resize;
    user-select: none;
    touch-action: none;
    z-index: 1;
  }
  /* The grip is a focusable separator (the arrow keys resize): ringed inside its own box. */
  [data-part="resize-handle"]:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: -2px;
  }
  [data-part="resize-handle"]::after {
    content: '';
    position: absolute;
    inset-block: 20%;
    inset-inline-end: 1px;
    width: 2px;
    border-radius: 1px;
    background: var(--demo-line-strong);
  }
  [data-part="resize-handle"]:hover::after,
  [data-part="resize-handle"]:active::after,
  [data-part="resize-handle"]:focus-visible::after { background: var(--demo-accent); }

  /* ── Column drag handle: a 12px dotted grip inside a 24px button ── */
  [data-part="drag-handle"] {
    width: 24px;
    height: 24px;
    margin-inline-end: 4px;
    padding: 6px;
    border: 0;
    border-radius: var(--demo-radius-sm);
    background-color: transparent;
    background-image: radial-gradient(circle, currentColor 1px, transparent 1.5px);
    background-size: 4px 4px;
    background-origin: content-box;
    background-clip: content-box;
    color: var(--demo-fg-subtle);
    cursor: grab;
    vertical-align: middle;
  }
  [data-part="drag-handle"]:hover,
  [data-part="drag-handle"][aria-expanded="true"] { color: var(--demo-fg); }
  [data-part="drag-handle"]:active { cursor: grabbing; }
  [data-part="drag-handle"]:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: 2px;
  }
  /* ── Column reorder menu (it opens inside a header cell, so it resets the header's type) ── */
  [data-part="reorder"] [data-part="panel"] {
    min-width: 160px;
    padding: 4px;
    border: 1px solid var(--demo-line);
    border-radius: var(--demo-radius-lg);
    background: var(--demo-surface);
    box-shadow: var(--demo-shadow);
    color: var(--demo-fg);
    font-size: 14px;
    font-weight: 400;
    letter-spacing: normal;
    text-transform: none;
  }
  [data-part="reorder"] [role="menuitem"] {
    display: block;
    padding: 8px 12px;
    border-radius: var(--demo-radius);
    cursor: pointer;
  }
  [data-part="reorder"] [role="menuitem"]:hover,
  [data-part="reorder"] [role="menuitem"]:focus-visible { background: var(--demo-muted); }
  [data-part="reorder"] [role="menuitem"]:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: -2px;
  }
  [data-part="reorder"] [role="menuitem"][aria-disabled="true"] {
    background: none;
    color: var(--demo-fg-disabled);
    cursor: not-allowed;
  }
  /* ── Drag-and-drop: the column under the pointer is ringed, the dragged one fades ── */
  [data-part="header-cell"][data-drag-over="true"] {
    background: var(--demo-accent-soft);
    box-shadow: inset 0 0 0 2px var(--demo-accent);
  }
  [data-part="header-cell"][data-drag-source="true"] { opacity: .4; }

  /* ── Row selection: a checkbox column, a tint on the selected rows, a ring on the focused one ── */
  [data-part="select-header"],
  [data-part="select-cell"] {
    width: 40px;
    padding-block: 0;
    padding-inline: 12px 4px;
    text-align: start;
    vertical-align: middle;
  }
  /* A 16px box drawn inside a 24px hit area. */
  [data-part="select-all"],
  [data-part="select-checkbox"] {
    appearance: none;
    display: inline-grid;
    place-content: center;
    width: 24px;
    height: 24px;
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: var(--demo-radius-sm);
    background: none;
    color: var(--demo-on-accent);
    cursor: pointer;
    vertical-align: middle;
  }
  [data-part="select-all"]::before,
  [data-part="select-checkbox"]::before {
    content: '';
    display: grid;
    place-content: center;
    width: 16px;
    height: 16px;
    border: 1px solid var(--demo-line-strong);
    border-radius: var(--demo-radius-sm);
    background: var(--demo-surface);
    font-size: 12px;
    font-weight: 700;
    line-height: 1;
  }
  [data-part="select-all"]:checked::before,
  [data-part="select-checkbox"]:checked::before {
    content: '✓';
    border-color: var(--demo-accent);
    background: var(--demo-accent);
  }
  [data-part="select-all"]:indeterminate::before {
    content: '–';
    border-color: var(--demo-accent);
    background: var(--demo-accent);
  }
  [data-part="select-all"]:disabled { opacity: .5; cursor: not-allowed; }
  [data-part="select-all"]:focus-visible,
  [data-part="select-checkbox"]:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: 0;
  }
  [data-part="body-row"][data-state="selected"] { background: var(--demo-accent-soft); }
  [data-part="body-row"]:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: -2px;
  }

  @media (prefers-reduced-motion: no-preference) {
    [data-part="body-row"],
    [data-part="pagination-previous-button"],
    [data-part="pagination-next-button"] { transition: background-color .1s; }
    [data-part="resize-handle"]::after { transition: background-color .15s; }
    [data-part="drag-handle"] { transition: color .15s; }
  }
`;

/**
 * Wraps a table in the shared design. A story's own `css` is nested under a class only that
 * wrapper has, so on a docs page it cannot restyle the other stories' tables.
 */
let styledTableCount = 0;
function styledTable(opts: { el: HTMLElement; css?: string }) {
  const wrapper = document.createElement('div');
  const own = `demo-data-table-${++styledTableCount}`;
  wrapper.className = `demo-data-table ${own}`;
  const style = document.createElement('style');
  style.textContent =
    `.demo-data-table {${BASE_CSS}}` + (opts.css ? `\n.demo-data-table.${own} {${opts.css}}` : '');
  wrapper.appendChild(style);
  wrapper.appendChild(opts.el);
  return wrapper;
}

/**
 * The same table as `BASE_CSS`, as class props: what the three `Tailwind — …` stories seed
 * their args with, so they stay one design. Every colour is a demo-theme utility
 * (`bg-surface`, `text-fg-muted`, `border-line` …), which flips with the theme on its own.
 */
const TW = {
  toolbar: 'pb-3',
  filterInput:
    'h-9 w-full max-w-72 appearance-none rounded-md border border-line-strong bg-surface px-3 text-sm text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  // The wrapper scrolls a wide table and is a Tab stop while it does: it needs the ring too.
  wrapper:
    'rounded-lg border border-line bg-surface shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  table: 'w-full border-collapse text-sm',
  headerRow: 'border-b border-line bg-subtle',
  // The sort arrow has no class prop of its own, so the header cell styles it from outside.
  // Every sortable header has `aria-sort`; the sorted one's is not `none`.
  headerCell:
    'px-4 py-2.5 text-start text-[11px] font-bold uppercase tracking-wider whitespace-nowrap text-fg-muted select-none first:ps-6 last:pe-6 [&[aria-sort]:not([aria-sort=none])]:text-fg [&_[data-part=sort-indicator]]:ms-1 [&_[data-part=sort-indicator]]:text-[10px] [&_[data-part=sort-indicator]]:text-fg-subtle [&[aria-sort]:not([aria-sort=none])_[data-part=sort-indicator]]:text-accent-fg',
  // Selected and focused states only show once `selectionMode` is on.
  bodyRow:
    'border-b border-line last:border-0 hover:bg-muted data-[state=selected]:bg-accent-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring motion-safe:transition-colors',
  bodyCell: 'px-4 py-3 first:ps-6 first:font-medium last:pe-6',
  // A sortable header's label is a real button: the cell's type and alignment, the cell's
  // width (only its own beside a reorder handle, so the two stay on one line), a focus ring.
  sortButton:
    'inline-block min-h-6 w-full cursor-pointer rounded-sm [text-align:inherit] [text-transform:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [[data-part=reorder]+&]:w-auto',
};

function makeTable(attrs: Record<string, string>, props: Record<string, unknown>) {
  const el = document.createElement('empty-tortilla-data-table') as unknown as HTMLElement &
    Record<string, unknown>;
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  Object.entries(props).forEach(([k, v]) => (el[k] = v));
  return el;
}

/**
 * Builds the string-attribute set for `makeTable`, letting `args` override
 * every non-function/non-content prop on top of a story's own baseline —
 * `columns`/`data` stay each story's fixed content and the `render*`
 * functions are genuinely uncontrollable (function props), but every
 * boolean/text/number toggle is real Controls-panel-editable.
 */
function tableAttrs(
  args: Record<string, any>,
  base: {
    label?: string;
    rowId?: string;
    sortable?: boolean;
    filterable?: boolean;
    filterPlaceholder?: string;
    groupBy?: string;
    paginate?: boolean;
    pageSize?: number;
    defaultPage?: number;
    groupOrder?: string;
    resizable?: boolean;
    reorderable?: boolean;
    childrenKey?: string;
    virtualize?: boolean;
    rowHeight?: number;
    overscan?: number;
    selectionMode?: string;
  },
): Record<string, string> {
  const attrs: Record<string, string> = {};
  const label = args.label ?? base.label;
  if (label) attrs.label = label;
  const rowId = args.rowId ?? base.rowId;
  if (rowId) attrs['row-id'] = rowId;
  if (args.sortable ?? base.sortable) attrs.sortable = '';
  attrs['sort-cycle'] = args.sortCycle ?? 'asc-desc-none';
  if (args.filterable ?? base.filterable) attrs.filterable = '';
  const filterPlaceholder = args.filterPlaceholder ?? base.filterPlaceholder;
  if (filterPlaceholder) attrs['filter-placeholder'] = filterPlaceholder;
  const groupBy = args.groupBy ?? base.groupBy;
  if (groupBy) attrs['group-by'] = groupBy;
  if (args.paginate ?? base.paginate) attrs.paginate = '';
  const pageSize = args.pageSize ?? base.pageSize;
  if (pageSize) attrs['page-size'] = String(pageSize);
  const defaultPage = args.defaultPage ?? base.defaultPage;
  if (defaultPage) attrs['default-page'] = String(defaultPage);
  const groupOrder = args.groupOrder ?? base.groupOrder;
  if (groupOrder) attrs['group-order'] = groupOrder;
  if (args.resizable ?? base.resizable) attrs.resizable = '';
  if (args.reorderable ?? base.reorderable) attrs.reorderable = '';
  const childrenKey = args.childrenKey ?? base.childrenKey;
  if (childrenKey) attrs['children-key'] = childrenKey;
  if (args.virtualize ?? base.virtualize) attrs.virtualize = '';
  const rowHeight = args.rowHeight ?? base.rowHeight;
  if (rowHeight !== undefined) attrs['row-height'] = String(rowHeight);
  const overscan = args.overscan ?? base.overscan;
  if (overscan !== undefined) attrs.overscan = String(overscan);
  const selectionMode = args.selectionMode ?? base.selectionMode;
  if (selectionMode && selectionMode !== 'none') attrs['selection-mode'] = selectionMode;
  // The translatable strings and the locale: set only when a control has a value, so an
  // untouched control leaves the component's own default in place.
  const strings: Record<string, string> = {
    'filter-label': args.filterLabel,
    'rows-per-page-label': args.rowsPerPageLabel,
    'reorder-handle-label': args.reorderHandleLabel,
    'move-column-start-label': args.moveColumnStartLabel,
    'move-column-end-label': args.moveColumnEndLabel,
    'column-moved-label': args.columnMovedLabel,
    'previous-page-label': args.previousPageLabel,
    'next-page-label': args.nextPageLabel,
    'true-label': args.trueLabel,
    'false-label': args.falseLabel,
    'expand-row-label': args.expandRowLabel,
    'collapse-row-label': args.collapseRowLabel,
    'select-row-label': args.selectRowLabel,
    'select-all-label': args.selectAllLabel,
    'resize-handle-label': args.resizeHandleLabel,
    'resize-handle-value-text': args.resizeHandleValueText,
    'empty-text': args.emptyText,
    'no-group-label': args.noGroupLabel,
    locale: args.locale,
  };
  for (const [k, v] of Object.entries(strings)) if (v !== undefined && v !== '') attrs[k] = v;
  // How urgently each live region speaks: 'polite', 'assertive' or 'off' (utils/live.ts).
  attrs['results-live'] = args.resultsLive ?? 'polite';
  attrs['selection-live'] = args.selectionLive ?? 'polite';
  attrs['reorder-live'] = args.reorderLive ?? 'polite';
  return attrs;
}

/** Every class prop, always sourced from args (all default to unset). */
function tableClassProps(args: Record<string, any>) {
  return {
    outerClass: args.outerClass,
    wrapperClass: args.wrapperClass,
    tableClass: args.tableClass,
    headerRowClass: args.headerRowClass,
    headerCellClass: args.headerCellClass,
    bodyRowClass: args.bodyRowClass,
    bodyCellClass: args.bodyCellClass,
    emptyClass: args.emptyClass,
    toolbarClass: args.toolbarClass,
    filterInputClass: args.filterInputClass,
    paginationClass: args.paginationClass,
    dragHandleClass: args.dragHandleClass,
    columnMenuClass: args.columnMenuClass,
    columnMenuItemClass: args.columnMenuItemClass,
    expandToggleClass: args.expandToggleClass,
    selectCellClass: args.selectCellClass,
    selectCheckboxClass: args.selectCheckboxClass,
    sortButtonClass: args.sortButtonClass,
    resizeHandleClass: args.resizeHandleClass,
    columnGroupRowClass: args.columnGroupRowClass,
    columnGroupHeaderClass: args.columnGroupHeaderClass,
    groupRowClass: args.groupRowClass,
    groupCellClass: args.groupCellClass,
    groupButtonClass: args.groupButtonClass,
    groupToggleClass: args.groupToggleClass,
    groupCountClass: args.groupCountClass,
    pageSizeSelectClass: args.pageSizeSelectClass,
    paginationButtonClass: args.paginationButtonClass,
    columnMenuPanelClass: args.columnMenuPanelClass,
    // Not classes, but list and count props: set as properties alongside them (one text or
    // one per plural form; in HTML they would be JSON attributes).
    defaultExpanded: args.defaultExpanded,
    ...(args.pageInfoLabel !== undefined ? { pageInfoLabel: args.pageInfoLabel } : {}),
    ...(args.selectedCountLabel !== undefined
      ? { selectedCountLabel: args.selectedCountLabel }
      : {}),
    ...(args.filterResultsLabel !== undefined
      ? { filterResultsLabel: args.filterResultsLabel }
      : {}),
    ...(args.selectedKeys !== undefined ? { selectedKeys: args.selectedKeys } : {}),
  };
}

const meta: Meta = {
  title: 'Display/DataTable',
  component: 'empty-tortilla-data-table',
  tags: ['autodocs'],
  args: {
    resultsLive: 'polite',
    selectionLive: 'polite',
    reorderLive: 'polite',
    columnMovedLabel: '{column} moved to column {position} of {total}',
    columns: USER_COLUMNS,
    data: USERS,
    sortCycle: 'asc-desc-none',
    falseLabel: 'No',
    expandRowLabel: 'Expand row {row}',
    collapseRowLabel: 'Collapse row {row}',
    filterLabel: 'Search table',
    moveColumnEndLabel: 'Move later',
    moveColumnStartLabel: 'Move earlier',
    nextPageLabel: 'Next ›',
    pageInfoLabel: {
      one: 'Page {page} of {pages} ({rows} row)',
      other: 'Page {page} of {pages} ({rows} rows)',
    },
    previousPageLabel: '‹ Previous',
    reorderHandleLabel: 'Reorder {column}',
    rowsPerPageLabel: 'Rows per page',
    trueLabel: 'Yes',
    virtualize: false,
    rowHeight: 40,
    overscan: 6,
    selectionMode: 'none',
    selectedKeys: [],
    selectRowLabel: 'Select {row}',
    selectAllLabel: 'Select all rows',
    selectedCountLabel: '{count} selected',
    resizeHandleLabel: 'Resize {column}',
    resizeHandleValueText: '{width} pixels',
    filterResultsLabel: { one: '{rows} row', other: '{rows} rows' },
    noGroupLabel: '(none)',
  },
  argTypes: {
    // `control: false`, as for a render function, which no control can edit: every story below
    // demonstrates one specific feature against its own hand-built columns/data, and an
    // arbitrary Controls-panel override would just break that specific demonstration
    // rather than meaningfully restyle it. `Default` is the one story that still takes
    // both from args (it *is* the "bring your own data" story), so the props are still
    // genuinely wired — just not exposed as a generic control on every other story.
    resultsLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    selectionLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    reorderLive: { control: 'select', options: ['polite', 'assertive', 'off'] },
    data: { control: false, description: "Each story's own fixed rows, not driven by Controls." },
    columns: {
      control: false,
      description:
        "Each story's own column set; one column's props are on the DataTableColumn stories.",
    },
    label: { control: 'text' },
    rowId: { control: 'text' },
    sortable: { control: 'boolean' },
    sortCycle: { control: 'inline-radio', options: ['asc-desc-none', 'asc-desc'] },
    filterable: { control: 'boolean' },
    filterPlaceholder: { control: 'text' },
    outerClass: { control: 'text' },
    wrapperClass: { control: 'text' },
    tableClass: { control: 'text' },
    headerRowClass: { control: 'text' },
    headerCellClass: { control: 'text' },
    bodyRowClass: { control: 'text' },
    bodyCellClass: { control: 'text' },
    emptyClass: { control: 'text' },
    toolbarClass: { control: 'text' },
    filterInputClass: { control: 'text' },
    groupBy: { control: 'text' },
    paginate: { control: 'boolean' },
    pageSize: { control: 'number' },
    pageSizeOptions: { control: 'object' },
    defaultPage: { control: 'number' },
    paginationClass: { control: 'text' },
    groupOrder: {
      control: 'select',
      options: [undefined, 'name-asc', 'name-desc', 'count-asc', 'count-desc'],
    },
    columnGroups: { control: 'object' },
    resizable: { control: 'boolean' },
    reorderable: { control: 'boolean' },
    // Render-prop functions can't be edited via a Storybook control — listed for
    // documentation only. Wire a real function in code, e.g. via a custom story.
    renderCell: { control: false },
    renderHeaderCell: { control: false },
    renderGroupCell: { control: false },
    renderColumnGroupHeader: { control: false },
    dragHandleClass: { control: 'text' },
    columnMenuClass: { control: 'text' },
    columnMenuItemClass: { control: 'text' },
    filterLabel: { control: 'text' },
    rowsPerPageLabel: { control: 'text' },
    reorderHandleLabel: { control: 'text' },
    moveColumnStartLabel: { control: 'text' },
    moveColumnEndLabel: { control: 'text' },
    columnMovedLabel: { control: 'text' },
    previousPageLabel: { control: 'text' },
    nextPageLabel: { control: 'text' },
    pageInfoLabel: { control: 'object' },
    trueLabel: { control: 'text' },
    falseLabel: { control: 'text' },
    locale: { control: 'text' },
    childrenKey: { control: 'text' },
    defaultExpanded: { control: 'object' },
    expandRowLabel: { control: 'text' },
    collapseRowLabel: { control: 'text' },
    expandToggleClass: { control: 'text' },
    virtualize: { control: 'boolean' },
    rowHeight: { control: { type: 'number', min: 1 } },
    overscan: { control: { type: 'number', min: 0 } },
    selectionMode: { control: 'inline-radio', options: ['none', 'single', 'multiple'] },
    selectedKeys: { control: 'object' },
    selectRowLabel: { control: 'text' },
    selectAllLabel: { control: 'text' },
    selectedCountLabel: { control: 'object' },
    selectCellClass: { control: 'text' },
    selectCheckboxClass: { control: 'text' },
    sortButtonClass: { control: 'text' },
    resizeHandleClass: { control: 'text' },
    columnGroupRowClass: { control: 'text' },
    columnGroupHeaderClass: { control: 'text' },
    groupRowClass: { control: 'text' },
    groupCellClass: { control: 'text' },
    groupButtonClass: { control: 'text' },
    groupToggleClass: { control: 'text' },
    groupCountClass: { control: 'text' },
    pageSizeSelectClass: { control: 'text' },
    paginationButtonClass: { control: 'text' },
    columnMenuPanelClass: { control: 'text' },
    resizeHandleLabel: { control: 'text' },
    resizeHandleValueText: { control: 'text' },
    filterResultsLabel: { control: 'object' },
    emptyText: { control: 'text' },
    noGroupLabel: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// ── Default ───────────────────────────────────────────────────────────────────

/**
 * The table with no styles at all: the browser's own `<table>`, which is all the component
 * gives you. The styled look is the `Tailwind — …` and `CSS — …` stories' stylesheet.
 */
export const Default: Story = {
  name: 'Default — columns prop',
  args: {
    sortable: false,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Users',
    rowId: 'id',
    columns: USER_COLUMNS,
    data: USERS,
  },
  // Bare: no wrapper stylesheet, and every class prop is unset (Controls can still set one).
  render: (args) =>
    makeTable(tableAttrs(args, { label: 'Users', rowId: 'id' }), {
      columns: args.columns ?? USER_COLUMNS,
      data: args.data ?? USERS,
      pageSizeOptions: args.pageSizeOptions,
      columnGroups: args.columnGroups,
      ...tableClassProps(args),
    }),
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('table')).toBeInTheDocument();
    expect(canvas.getByText('Alice Johnson')).toBeInTheDocument();
    expect(canvas.getByText('Bob Smith')).toBeInTheDocument();
    // Unstyled: no stylesheet of the story's, and no class on any part.
    expect(canvasElement.querySelector('style')).toBeNull();
    expect(canvasElement.querySelector('[data-part][class]:not([class=""])')).toBeNull();
  }),
};

// Every story below this point still binds every non-function prop through
// args via the `tableAttrs`/`tableClassProps` helpers above — each story's
// hardcoded values become the args *default*, but Controls can override any
// of them. Only `columns`/`data` content and the `render*`-family functions
// stay fixed (function props can't be UI-edited).

// ── Declarative Columns ───────────────────────────────────────────────────────

export const WithDeclarativeColumns: Story = {
  name: 'Declarative — column children',
  args: {
    sortable: false,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Users',
    rowId: 'id',
  },
  render: (args) => {
    const el = document.createElement('empty-tortilla-data-table') as unknown as HTMLElement &
      Record<string, unknown>;
    const attrs = tableAttrs(args, { label: 'Users', rowId: 'id' });
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    Object.assign(el, tableClassProps(args));
    el.pageSizeOptions = args.pageSizeOptions;
    el.columnGroups = args.columnGroups;
    el.data = USERS;

    [
      { key: 'name', header: 'Name' },
      { key: 'email', header: 'Email' },
      { key: 'role', header: 'Role' },
      { key: 'status', header: 'Status' },
    ].forEach(({ key, header }) => {
      const col = document.createElement('empty-tortilla-data-table-column');
      col.setAttribute('col-key', key);
      col.setAttribute('header', header);
      el.appendChild(col);
    });

    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('table')).toBeInTheDocument();
    expect(canvas.getByText('Alice Johnson')).toBeInTheDocument();
  }),
};

// ── Sorting ───────────────────────────────────────────────────────────────────

/** The users in no particular order, so the unsorted step is plainly not the ascending one. */
const UNSORTED_USERS = [3, 0, 6, 1, 7, 2, 5, 4].map((i) => USERS[i]!);

/**
 * Activate a header (click, or Enter/Space on its button) to sort by it: ascending (↑), then
 * descending (↓), then unsorted (↕), with the rows back in their original order (here, as a
 * server might send them). The header says which in `aria-sort` and its button in
 * `data-state` (`ascending`, `descending`, `none`); the Sort event's `dir` is `'asc'`,
 * `'desc'` or `null`. Set `sortCycle` to `asc-desc` to keep the two-step cycle, where a
 * sorted table stays sorted.
 */
export const WithSorting: Story = {
  name: 'Sorting — click header to sort',
  args: {
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Users',
    rowId: 'id',
    sortable: true,
  },
  render: (args) => {
    const el = makeTable(tableAttrs(args, { label: 'Users', rowId: 'id', sortable: true }), {
      columns: [
        { key: 'name', header: 'Name', sortable: true },
        { key: 'role', header: 'Role', sortable: true },
        { key: 'status', header: 'Status', sortable: true },
        { key: 'score', header: 'Score', sortable: true, type: 'number' },
        { key: 'joined', header: 'Joined', sortable: true, type: 'date' },
      ],
      data: UNSORTED_USERS,
      pageSizeOptions: args.pageSizeOptions,
      columnGroups: args.columnGroups,
      ...tableClassProps(args),
    });
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('table')).toBeInTheDocument();
    const th = canvasElement.querySelector<HTMLElement>('th[data-column="name"]')!;
    const button = th.querySelector<HTMLElement>('[data-part="sort-button"]')!;
    const first = () =>
      canvasElement.querySelector('tbody [data-part="body-cell"][data-column="name"]')!.textContent;
    expect(th).toHaveAttribute('aria-sort', 'none');
    expect(first()).toBe(UNSORTED_USERS[0]!.name);
    await userEvent.click(button);
    await waitFor(() => expect(th).toHaveAttribute('aria-sort', 'ascending'));
    expect(first()).toBe('Alice Johnson');
    await userEvent.click(button);
    await waitFor(() => expect(th).toHaveAttribute('aria-sort', 'descending'));
    expect(first()).toBe('Henry Patel');
    await userEvent.click(button);
    // The third step: unsorted again (or back to ascending under `asc-desc`).
    if (args.sortCycle === 'asc-desc') {
      await waitFor(() => expect(th).toHaveAttribute('aria-sort', 'ascending'));
    } else {
      await waitFor(() => expect(th).toHaveAttribute('aria-sort', 'none'));
      expect(button).toHaveAttribute('data-state', 'none');
      expect(first()).toBe(UNSORTED_USERS[0]!.name);
    }
  }),
};

// ── Filtering ─────────────────────────────────────────────────────────────────

export const WithFiltering: Story = {
  name: 'Filtering — global search',
  args: {
    sortable: false,
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Users',
    rowId: 'id',
    filterable: true,
    filterPlaceholder: 'Search users…',
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, {
        label: 'Users',
        rowId: 'id',
        filterable: true,
        filterPlaceholder: 'Search users…',
      }),
      {
        columns: USER_COLUMNS,
        data: USERS,
        pageSizeOptions: args.pageSizeOptions,
        columnGroups: args.columnGroups,
        ...tableClassProps(args),
      },
    );
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('table')).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="filter-input"]')).toBeInTheDocument();
  }),
};

// ── Sort + Filter ─────────────────────────────────────────────────────────────

export const WithSortAndFilter: Story = {
  name: 'Sort + Filter — combined',
  args: {
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Users',
    rowId: 'id',
    sortable: true,
    filterable: true,
    filterPlaceholder: 'Search by any field…',
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, {
        label: 'Users',
        rowId: 'id',
        sortable: true,
        filterable: true,
        filterPlaceholder: 'Search by any field…',
      }),
      {
        columns: [
          { key: 'name', header: 'Name' },
          { key: 'email', header: 'Email' },
          { key: 'role', header: 'Role' },
          { key: 'status', header: 'Status' },
          { key: 'score', header: 'Score', type: 'number' },
          { key: 'joined', header: 'Joined', type: 'date' },
        ],
        data: USERS,
        pageSizeOptions: args.pageSizeOptions,
        columnGroups: args.columnGroups,
        ...tableClassProps(args),
      },
    );
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="filter-input"]')).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="sort-indicator"]')).toBeInTheDocument();
  }),
};

// ── Empty State ───────────────────────────────────────────────────────────────

export const EmptyState: Story = {
  name: 'Empty state',
  args: {
    sortable: false,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Users',
  },
  render: (args) => {
    const el = makeTable(tableAttrs(args, { label: 'Users' }), {
      columns: USER_COLUMNS,
      data: [],
      pageSizeOptions: args.pageSizeOptions,
      columnGroups: args.columnGroups,
      ...tableClassProps(args),
    });
    return styledTable({
      el,
      css: `[data-part="empty"] { padding: 56px 24px; }`,
    });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const emptyEl = canvasElement.querySelector('[data-part="empty"]')!;
    expect(emptyEl).toBeInTheDocument();
    expect(emptyEl.textContent).toContain('No data');
  }),
};

// ── Empty State — with empty-tortilla-empty-state ────────────────────────────
// The recommended pattern for a richer empty state than plain "No data" text:
// compose empty-tortilla-empty-state in the `empty` slot (forwarded straight
// through to the underlying data-table-primitive's own `empty` slot).

export const EmptyStateWithComponent: Story = {
  name: 'Empty state — with empty-tortilla-empty-state',
  args: {
    sortable: false,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Users',
  },
  render: (args) => {
    const el = makeTable(tableAttrs(args, { label: 'Users' }), {
      columns: USER_COLUMNS,
      data: [],
      pageSizeOptions: args.pageSizeOptions,
      columnGroups: args.columnGroups,
      ...tableClassProps(args),
    });
    const emptyState = document.createElement('empty-tortilla-empty-state');
    emptyState.setAttribute('slot', 'empty');
    emptyState.setAttribute('heading', 'No users yet');
    emptyState.setAttribute('description', 'Invite your team to get started.');
    const icon = document.createElement('span');
    icon.setAttribute('slot', 'icon');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '👥';
    emptyState.appendChild(icon);
    el.appendChild(emptyState);
    return styledTable({
      el,
      css: `
        [data-part="empty"] { padding: 40px 24px; font-style: normal; }
        [data-part="icon"] { font-size: 28px; line-height: 1; }
        [data-part="title"] { margin-top: 12px; font-size: 15px; font-weight: 600; color: var(--demo-fg); }
        [data-part="description"] { margin-top: 4px; color: var(--demo-fg-muted); }
      `,
    });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const title = canvasElement.querySelector('empty-tortilla-empty-state [data-part="title"]')!;
    expect(title).toHaveTextContent('No users yet');
  }),
};

// ── Column types ──────────────────────────────────────────────────────────────

export const WithColumnTypes: Story = {
  name: 'Column types — number, boolean, date',
  args: {
    sortable: false,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Products',
    rowId: 'sku',
  },
  render: (args) => {
    const el = makeTable(tableAttrs(args, { label: 'Products', rowId: 'sku' }), {
      columns: [
        { key: 'sku', header: 'SKU' },
        { key: 'name', header: 'Product' },
        { key: 'category', header: 'Category' },
        { key: 'price', header: 'Price (¢)', type: 'number' },
        { key: 'stock', header: 'Stock', type: 'number' },
        { key: 'inStock', header: 'Available', type: 'boolean' },
        // Date-only strings: each is that day wherever the reader is, never the day before.
        { key: 'added', header: 'Added', type: 'date' },
      ],
      data: PRODUCTS,
      pageSizeOptions: args.pageSizeOptions,
      columnGroups: args.columnGroups,
      ...tableClassProps(args),
    });
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('table')).toBeInTheDocument();
    expect(canvas.getAllByText('Yes').length).toBeGreaterThan(0);
    expect(canvas.getAllByText('No').length).toBeGreaterThan(0);
    // '2026-03-15' is the 15th in the reader's own zone, written for the table's locale.
    const table = canvasElement.querySelector('empty-tortilla-data-table')!;
    const lang =
      table.getAttribute('locale') ||
      table.closest('[lang]')?.getAttribute('lang') ||
      document.documentElement.lang ||
      undefined;
    const day = new Intl.DateTimeFormat(lang).format(new Date(2026, 2, 15));
    expect(canvas.getByText(day)).toBeInTheDocument();
  }),
};

// ── Tailwind styled ───────────────────────────────────────────────────────────

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled with sort + filter',
  parameters: { tailwind: true },
  args: {
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Team members',
    rowId: 'id',
    sortable: true,
    filterable: true,
    filterPlaceholder: 'Search team…',
    toolbarClass: TW.toolbar,
    filterInputClass: TW.filterInput,
    wrapperClass: TW.wrapper,
    tableClass: TW.table,
    headerRowClass: TW.headerRow,
    headerCellClass: TW.headerCell,
    sortButtonClass: TW.sortButton,
    bodyRowClass: TW.bodyRow,
    bodyCellClass: TW.bodyCell,
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, {
        label: 'Team members',
        rowId: 'id',
        sortable: true,
        filterable: true,
        filterPlaceholder: 'Search team…',
      }),
      {
        columns: [
          { key: 'name', header: 'Name' },
          { key: 'email', header: 'Email' },
          { key: 'role', header: 'Role' },
          { key: 'status', header: 'Status' },
          { key: 'score', header: 'Score', type: 'number' },
          { key: 'joined', header: 'Joined', type: 'date' },
        ],
        data: USERS,
        ...tableClassProps(args),
        toolbarClass: args.toolbarClass ?? TW.toolbar,
        filterInputClass: args.filterInputClass ?? TW.filterInput,
        wrapperClass: args.wrapperClass ?? TW.wrapper,
        tableClass: args.tableClass ?? TW.table,
        headerRowClass: args.headerRowClass ?? TW.headerRow,
        headerCellClass: args.headerCellClass ?? TW.headerCell,
        bodyRowClass: args.bodyRowClass ?? TW.bodyRow,
        bodyCellClass: args.bodyCellClass ?? TW.bodyCell,
        pageSizeOptions: args.pageSizeOptions,
        columnGroups: args.columnGroups,
      },
    );

    // No stylesheet at all: the class props above are the whole design.
    return el;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('table')).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="filter-input"]')).toBeInTheDocument();
  }),
};

// ── CSS styled ────────────────────────────────────────────────────────────────

export const CSSStyled: Story = {
  name: 'CSS — Styled with sort + filter',
  // No Tailwind at all: the rules in BASE_CSS are the whole design, resets included.
  parameters: { tailwind: false },
  args: {
    filterPlaceholder: 'Search team…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Team members',
    rowId: 'id',
    sortable: true,
    filterable: true,
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, {
        label: 'Team members',
        rowId: 'id',
        sortable: true,
        filterable: true,
        filterPlaceholder: 'Search team…',
      }),
      {
        // The same columns as its Tailwind twin.
        columns: [
          { key: 'name', header: 'Name' },
          { key: 'email', header: 'Email' },
          { key: 'role', header: 'Role' },
          { key: 'status', header: 'Status' },
          { key: 'score', header: 'Score', type: 'number' },
          { key: 'joined', header: 'Joined', type: 'date' },
        ],
        data: USERS,
        pageSizeOptions: args.pageSizeOptions,
        columnGroups: args.columnGroups,
        ...tableClassProps(args),
      },
    );
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="table"]')).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="filter-input"]')).toBeInTheDocument();
  }),
};

// ── Scrollable columns ────────────────────────────────────────────────────────

// Two more real fields so the wide table's extra columns each sort on their own key.
const SUPPLIERS = ['Acme Supply', 'Northwind', 'Globex', 'Initech', 'Umbrella Parts'];
const WAREHOUSES = ['Rotterdam', 'Leeds', 'Lyon', 'Gdańsk'];
const PRODUCTS_WIDE = PRODUCTS.map((p, i) => ({
  ...p,
  supplier: SUPPLIERS[(i * 3) % SUPPLIERS.length],
  warehouse: WAREHOUSES[(i * 7) % WAREHOUSES.length],
}));

/** More columns than fit in 480 px, so the table scrolls sideways inside its wrapper. */
export const HorizontalScroll: Story = {
  name: 'Horizontal scroll — many columns',
  args: {
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Products',
    rowId: 'sku',
    sortable: true,
  },
  render: (args) => {
    const el = makeTable(tableAttrs(args, { label: 'Products', rowId: 'sku', sortable: true }), {
      columns: [
        { key: 'sku', header: 'SKU', width: 80 },
        { key: 'name', header: 'Product', width: 180 },
        { key: 'category', header: 'Category', width: 130 },
        { key: 'price', header: 'Price (¢)', type: 'number', width: 110 },
        { key: 'stock', header: 'Stock', type: 'number', width: 90 },
        { key: 'inStock', header: 'Available', type: 'boolean', width: 100 },
        { key: 'supplier', header: 'Supplier', width: 160 },
        { key: 'warehouse', header: 'Warehouse', width: 150 },
      ],
      data: PRODUCTS_WIDE,
      pageSizeOptions: args.pageSizeOptions,
      columnGroups: args.columnGroups,
      ...tableClassProps(args),
    });
    // Constrain width to force horizontal scroll
    const container = document.createElement('div');
    container.style.maxWidth = '480px';
    container.appendChild(el);
    return styledTable({ el: container });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="table"]')).toBeInTheDocument();
  }),
};

// ── Single-level grouping ─────────────────────────────────────────────────────

export const WithGrouping: Story = {
  name: 'Grouping — collapsible, single level',
  args: {
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Employees by department',
    rowId: 'id',
    groupBy: 'department',
    sortable: true,
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, {
        label: 'Employees by department',
        rowId: 'id',
        groupBy: 'department',
        sortable: true,
      }),
      {
        columns: [
          { key: 'name', header: 'Name' },
          { key: 'email', header: 'Email' },
          { key: 'seniority', header: 'Seniority' },
          { key: 'location', header: 'Location' },
          { key: 'status', header: 'Status' },
          { key: 'score', header: 'Score', type: 'number' },
        ],
        data: EMPLOYEES_50.slice(0, 24),
        pageSizeOptions: args.pageSizeOptions,
        columnGroups: args.columnGroups,
        ...tableClassProps(args),
      },
    );
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Grouped rows make a treegrid: each row has a level, each group an expanded state.
    expect(canvas.getByRole('treegrid')).toBeInTheDocument();
    expect(canvasElement.querySelectorAll('[data-part="group-row"]').length).toBeGreaterThan(0);
    expect(canvasElement.querySelector('[data-part="group-row"]')).toHaveAttribute(
      'aria-level',
      '1',
    );
    // Groups should have toggle indicators
    expect(canvasElement.querySelectorAll('[data-part="group-toggle"]').length).toBeGreaterThan(0);
  }),
};

// ── Multi-level grouping ──────────────────────────────────────────────────────

export const MultiLevelGrouping: Story = {
  name: 'Grouping — two levels (department → seniority)',
  args: {
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Employees by department and seniority',
    rowId: 'id',
    groupBy: 'department,seniority',
    sortable: true,
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, {
        label: 'Employees by department and seniority',
        rowId: 'id',
        groupBy: 'department,seniority',
        sortable: true,
      }),
      {
        columns: [
          { key: 'name', header: 'Name' },
          { key: 'email', header: 'Email' },
          { key: 'location', header: 'Location' },
          { key: 'status', header: 'Status' },
          { key: 'score', header: 'Score', type: 'number' },
          { key: 'salary', header: 'Salary ($)', type: 'number' },
        ],
        data: EMPLOYEES_50,
        pageSizeOptions: args.pageSizeOptions,
        columnGroups: args.columnGroups,
        ...tableClassProps(args),
      },
    );
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelectorAll('[data-part="group-row"]').length).toBeGreaterThan(0);
    // depth-1 groups should exist (seniority level)
    expect(
      canvasElement.querySelectorAll('[data-part="group-row"][data-depth="1"]').length,
    ).toBeGreaterThan(0);
  }),
};

// ── Pagination ────────────────────────────────────────────────────────────────

export const WithPagination: Story = {
  name: 'Pagination — page size selector + default page',
  args: {
    filterable: false,
    filterPlaceholder: 'Search…',
    resizable: false,
    reorderable: false,
    label: 'Employees',
    rowId: 'id',
    sortable: true,
    paginate: true,
    pageSize: 10,
    defaultPage: 2,
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, {
        label: 'Employees',
        rowId: 'id',
        sortable: true,
        paginate: true,
        pageSize: 10,
        defaultPage: 2,
      }),
      {
        columns: [
          { key: 'id', header: '#', type: 'number', width: 50 },
          { key: 'name', header: 'Name' },
          { key: 'department', header: 'Department' },
          { key: 'seniority', header: 'Seniority' },
          { key: 'location', header: 'Location' },
          { key: 'status', header: 'Status' },
          { key: 'score', header: 'Score', type: 'number' },
        ],
        data: EMPLOYEES_50,
        pageSizeOptions: args.pageSizeOptions ?? [5, 10, 25, 50],
        columnGroups: args.columnGroups,
        ...tableClassProps(args),
      },
    );
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('table')).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="pagination"]')).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="page-size-select"]')).toBeInTheDocument();
    // Should open on page 2
    expect(canvasElement.querySelector('[data-part="pagination-info"]')!.textContent).toContain(
      'Page 2',
    );
  }),
};

// ── Pagination + Filtering ─────────────────────────────────────────────────────

export const PaginationWithFilter: Story = {
  name: 'Pagination + Filter — size selector, starts page 3',
  args: {
    resizable: false,
    reorderable: false,
    label: 'Employees',
    rowId: 'id',
    sortable: true,
    filterable: true,
    filterPlaceholder: 'Search employees…',
    paginate: true,
    pageSize: 5,
    defaultPage: 3,
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, {
        label: 'Employees',
        rowId: 'id',
        sortable: true,
        filterable: true,
        filterPlaceholder: 'Search employees…',
        paginate: true,
        pageSize: 5,
        defaultPage: 3,
      }),
      {
        columns: [
          { key: 'name', header: 'Name' },
          { key: 'email', header: 'Email' },
          { key: 'department', header: 'Department' },
          { key: 'seniority', header: 'Seniority' },
          { key: 'location', header: 'Location' },
          { key: 'status', header: 'Status' },
          { key: 'score', header: 'Score', type: 'number' },
          { key: 'joined', header: 'Joined', type: 'date' },
        ],
        data: EMPLOYEES_50,
        pageSizeOptions: args.pageSizeOptions ?? [5, 10, 25],
        columnGroups: args.columnGroups,
        ...tableClassProps(args),
      },
    );
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="filter-input"]')).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="page-size-select"]')).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="pagination-info"]')!.textContent).toContain(
      'Page 3',
    );
  }),
};

// ── Kitchen sink ───────────────────────────────────────────────────────────────

export const KitchenSink: Story = {
  name: 'Kitchen sink — sort + filter + 2-level group + paginate',
  args: {
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'All employees',
    rowId: 'id',
    sortable: true,
    filterable: true,
    filterPlaceholder: 'Search by name, email, location…',
    groupBy: 'department,seniority',
    paginate: true,
    pageSize: 10,
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, {
        label: 'All employees',
        rowId: 'id',
        sortable: true,
        filterable: true,
        filterPlaceholder: 'Search by name, email, location…',
        groupBy: 'department,seniority',
        paginate: true,
        pageSize: 10,
      }),
      {
        columns: [
          { key: 'name', header: 'Name' },
          { key: 'email', header: 'Email' },
          { key: 'seniority', header: 'Seniority' },
          { key: 'location', header: 'Location' },
          { key: 'status', header: 'Status' },
          { key: 'score', header: 'Score', type: 'number' },
          { key: 'salary', header: 'Salary ($)', type: 'number' },
          { key: 'projects', header: 'Projects', type: 'number' },
          { key: 'joined', header: 'Joined', type: 'date' },
        ],
        data: EMPLOYEES_100,
        pageSizeOptions: args.pageSizeOptions ?? [10, 25, 50],
        columnGroups: args.columnGroups,
        ...tableClassProps(args),
      },
    );
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="filter-input"]')).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="pagination"]')).toBeInTheDocument();
    expect(canvasElement.querySelectorAll('[data-part="group-row"]').length).toBeGreaterThan(0);
    expect(canvasElement.querySelectorAll('[data-part="sort-indicator"]').length).toBeGreaterThan(
      0,
    );
  }),
};

// ── Big table ─────────────────────────────────────────────────────────────────

export const BigTable: Story = {
  name: 'Big table — 1 000 rows, sort + filter + paginate',
  args: {
    resizable: false,
    reorderable: false,
    label: 'All employees (1 000)',
    rowId: 'id',
    sortable: true,
    filterable: true,
    filterPlaceholder: 'Search 1 000 rows…',
    paginate: true,
    pageSize: 25,
    defaultPage: 5,
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, {
        label: 'All employees (1 000)',
        rowId: 'id',
        sortable: true,
        filterable: true,
        filterPlaceholder: 'Search 1 000 rows…',
        paginate: true,
        pageSize: 25,
        defaultPage: 5,
      }),
      {
        columns: [
          { key: 'id', header: '#', type: 'number', width: 60 },
          { key: 'name', header: 'Name', width: 180 },
          { key: 'email', header: 'Email', width: 200 },
          { key: 'department', header: 'Department', width: 130 },
          { key: 'seniority', header: 'Seniority', width: 120 },
          { key: 'location', header: 'Location', width: 140 },
          { key: 'status', header: 'Status', width: 100 },
          { key: 'score', header: 'Score', type: 'number', width: 80 },
          { key: 'salary', header: 'Salary ($)', type: 'number', width: 110 },
          { key: 'projects', header: 'Projects', type: 'number', width: 90 },
          { key: 'joined', header: 'Joined', type: 'date', width: 110 },
        ],
        data: EMPLOYEES_1000,
        pageSizeOptions: args.pageSizeOptions ?? [10, 25, 50, 100],
        columnGroups: args.columnGroups,
        ...tableClassProps(args),
      },
    );
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    // The row count is locale-formatted ("1,000" in en-US): compare against Intl, not raw digits.
    expect(canvasElement.querySelector('[data-part="pagination-info"]')!.textContent).toContain(
      (1000).toLocaleString('en-US'),
    );
    expect(canvasElement.querySelectorAll('[data-part="body-row"]').length).toBe(25);
  }),
};

// ── Virtualised rows ──────────────────────────────────────────────────────────

const VIRTUAL_COLUMNS = [
  { key: 'id', header: '#', type: 'number', width: 60 },
  { key: 'name', header: 'Name', width: 180 },
  { key: 'email', header: 'Email', width: 200 },
  { key: 'department', header: 'Department', width: 130 },
  { key: 'location', header: 'Location', width: 140 },
  { key: 'score', header: 'Score', type: 'number', width: 80 },
];

/** The scroll box is the consumer's: a fixed-height wrapper with `overflow: auto`. */
const VIRTUAL_CSS = `
  [data-part="wrapper"] { max-height: 420px; overflow: auto; }
  /* A sticky cell leaves its row behind: it needs its own fill, and its own bottom line. */
  [data-part="header-row"] th {
    position: sticky;
    top: 0;
    z-index: 1;
    background: var(--demo-subtle);
    box-shadow: inset 0 -1px 0 var(--demo-line);
  }
  /* A fixed row height keeps the estimate exact, so the scrollbar never jumps. The cells stay
     on one line, which a fixed height can hold: a narrow screen scrolls the table sideways. */
  [data-part="body-row"] td { height: 40px; padding-block: 0; white-space: nowrap; }
`;

const virtualizedPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const table = canvasElement.querySelector('[data-part="table"]')!;
  // A window of the 1 000 rows is in the DOM; the table still declares them all.
  await waitFor(() =>
    expect(canvasElement.querySelectorAll('[data-part="body-row"]').length).toBeLessThan(60),
  );
  expect(table).toHaveAttribute('aria-rowcount', '1001');
  expect(canvasElement.querySelector('[data-part="body-row"]')).toHaveAttribute(
    'aria-rowindex',
    '2',
  );
  expect(canvasElement.querySelector('[data-part="spacer"]')).not.toBeNull();
  await (canvasElement.querySelector('empty-tortilla-data-table') as any).scrollToRow(900);
  await waitFor(() =>
    expect(
      canvasElement.querySelector('[data-part="body-row"][aria-rowindex="902"]'),
    ).not.toBeNull(),
  );
};

/**
 * `virtualize` renders only the rows that fit the wrapper (plus `overscan` either side) and pads
 * the rest with spacer rows, so 1 000 rows cost the DOM of 20. `rowHeight` is the estimate until
 * each row is measured. The wrapper is the scroll box: give it a height and `overflow: auto` via
 * `wrapperClass` (or CSS). The table announces `aria-rowcount`, every row its `aria-rowindex`,
 * a focused row stays rendered, and `scrollToRow(index)` brings any row into view. Sorting,
 * filtering, grouping, pagination and expandable rows all keep working on the windowed list.
 */
export const VirtualizedRows: Story = {
  name: 'Virtualised rows',
  args: {
    label: 'All employees (1 000), virtualised',
    rowId: 'id',
    sortable: true,
    filterable: true,
    filterPlaceholder: 'Search 1 000 rows…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    virtualize: true,
    rowHeight: 40,
    overscan: 6,
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, {
        label: 'All employees (1 000), virtualised',
        rowId: 'id',
        sortable: true,
        filterable: true,
        filterPlaceholder: 'Search 1 000 rows…',
        virtualize: true,
        rowHeight: 40,
        overscan: 6,
      }),
      {
        columns: VIRTUAL_COLUMNS,
        data: EMPLOYEES_1000,
        pageSizeOptions: args.pageSizeOptions,
        columnGroups: args.columnGroups,
        ...tableClassProps(args),
      },
    );
    return styledTable({ el, css: VIRTUAL_CSS });
  },
  play: inTestRunner(virtualizedPlay),
};

export const TailwindVirtualizedRows: Story = {
  name: 'Tailwind — Virtualised rows',
  parameters: { tailwind: true },
  args: {
    label: 'All employees (1 000), virtualised',
    rowId: 'id',
    sortable: true,
    filterable: true,
    filterPlaceholder: 'Search 1 000 rows…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    virtualize: true,
    rowHeight: 40,
    overscan: 6,
    toolbarClass: TW.toolbar,
    filterInputClass: TW.filterInput,
    // The wrapper is the scroll box: a fixed height and overflow-auto make the window.
    wrapperClass: `${TW.wrapper} max-h-[420px] overflow-auto`,
    tableClass: TW.table,
    // A sticky cell leaves its row behind: it needs its own fill, and its own bottom line.
    headerRowClass: `${TW.headerRow} [&>th]:sticky [&>th]:top-0 [&>th]:z-10 [&>th]:bg-subtle [&>th]:shadow-[inset_0_-1px_0_var(--demo-line)]`,
    headerCellClass: TW.headerCell,
    sortButtonClass: TW.sortButton,
    // Fixed row height keeps the estimate exact, so the scrollbar never jumps. The cells stay
    // on one line, which a fixed height can hold: a narrow screen scrolls the table sideways.
    bodyRowClass: `${TW.bodyRow} h-10`,
    bodyCellClass:
      'box-border h-10 px-4 py-0 whitespace-nowrap first:ps-6 first:font-medium last:pe-6',
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, {
        label: 'All employees (1 000), virtualised',
        rowId: 'id',
        sortable: true,
        filterable: true,
        filterPlaceholder: 'Search 1 000 rows…',
        virtualize: true,
        rowHeight: 40,
        overscan: 6,
      }),
      {
        columns: VIRTUAL_COLUMNS,
        data: EMPLOYEES_1000,
        pageSizeOptions: args.pageSizeOptions,
        columnGroups: args.columnGroups,
        ...tableClassProps(args),
      },
    );
    return el;
  },
  play: inTestRunner(virtualizedPlay),
};

export const CSSVirtualizedRows: Story = {
  name: 'CSS — Virtualised rows',
  parameters: { tailwind: false },
  args: {
    label: 'All employees (1 000), virtualised',
    rowId: 'id',
    sortable: true,
    filterable: true,
    filterPlaceholder: 'Search 1 000 rows…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    virtualize: true,
    rowHeight: 40,
    overscan: 6,
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, {
        label: 'All employees (1 000), virtualised',
        rowId: 'id',
        sortable: true,
        filterable: true,
        filterPlaceholder: 'Search 1 000 rows…',
        virtualize: true,
        rowHeight: 40,
        overscan: 6,
      }),
      {
        columns: VIRTUAL_COLUMNS,
        data: EMPLOYEES_1000,
        pageSizeOptions: args.pageSizeOptions,
        columnGroups: args.columnGroups,
        ...tableClassProps(args),
      },
    );
    // The scroll box and the sticky header are the only rules this adds to the shared table.
    return styledTable({ el, css: VIRTUAL_CSS });
  },
  play: inTestRunner(virtualizedPlay),
};

// ── Big grouped table ─────────────────────────────────────────────────────────

export const BigGroupedTable: Story = {
  name: 'Big grouped — 1 000 rows, 2-level group + all features',
  args: {
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Employees by department → seniority (1 000)',
    rowId: 'id',
    sortable: true,
    filterable: true,
    filterPlaceholder: 'Search…',
    groupBy: 'department,seniority',
    paginate: true,
    pageSize: 20,
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, {
        label: 'Employees by department → seniority (1 000)',
        rowId: 'id',
        sortable: true,
        filterable: true,
        filterPlaceholder: 'Search…',
        groupBy: 'department,seniority',
        paginate: true,
        pageSize: 20,
      }),
      {
        columns: [
          { key: 'name', header: 'Name' },
          { key: 'seniority', header: 'Seniority' },
          { key: 'location', header: 'Location' },
          { key: 'status', header: 'Status' },
          { key: 'score', header: 'Score', type: 'number' },
          { key: 'salary', header: 'Salary ($)', type: 'number' },
          { key: 'projects', header: 'Projects', type: 'number' },
        ],
        data: EMPLOYEES_1000,
        pageSizeOptions: args.pageSizeOptions ?? [10, 20, 50, 100],
        columnGroups: args.columnGroups,
        ...tableClassProps(args),
      },
    );
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="pagination"]')).toBeInTheDocument();
    expect(canvasElement.querySelectorAll('[data-part="group-row"]').length).toBeGreaterThan(0);
  }),
};

// ── Group sort order ──────────────────────────────────────────────────────────

/**
 * Departments of very different sizes (30 people down to 4), with `groupOrder="count-desc"`:
 * the largest group comes first, whatever order the rows arrive in. Switch the `groupOrder`
 * control to `name-asc` or unset it to compare.
 */
export const GroupSortByCount: Story = {
  name: 'Group order — largest groups first (count-desc)',
  args: {
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Employees by department — largest first',
    rowId: 'id',
    sortable: true,
    filterable: true,
    filterPlaceholder: 'Search…',
    groupBy: 'department',
    groupOrder: 'count-desc',
    paginate: true,
    pageSize: 15,
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, {
        label: 'Employees by department — largest first',
        rowId: 'id',
        sortable: true,
        filterable: true,
        filterPlaceholder: 'Search…',
        groupBy: 'department',
        groupOrder: 'count-desc',
        paginate: true,
        pageSize: 15,
      }),
      {
        columns: [
          { key: 'name', header: 'Name' },
          { key: 'seniority', header: 'Seniority' },
          { key: 'location', header: 'Location' },
          { key: 'status', header: 'Status' },
          { key: 'score', header: 'Score', type: 'number' },
        ],
        data: EMPLOYEES_UNEVEN,
        pageSizeOptions: args.pageSizeOptions ?? [10, 15, 25, 50],
        columnGroups: args.columnGroups,
        ...tableClassProps(args),
      },
    );
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelectorAll('[data-part="group-row"]').length).toBeGreaterThan(0);
  }),
};

/**
 * Grouped by department, then seniority, with `groupOrder="count-desc"`: at each level the
 * largest group comes first.
 */
export const GroupSortMultiLevel: Story = {
  name: 'Group order — 2-level, count-desc at each level',
  args: {
    filterable: false,
    filterPlaceholder: 'Search…',
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Employees by dept → seniority, largest first',
    rowId: 'id',
    sortable: true,
    groupBy: 'department,seniority',
    groupOrder: 'count-desc',
    paginate: true,
    pageSize: 20,
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, {
        label: 'Employees by dept → seniority, largest first',
        rowId: 'id',
        sortable: true,
        groupBy: 'department,seniority',
        groupOrder: 'count-desc',
        paginate: true,
        pageSize: 20,
      }),
      {
        columns: [
          { key: 'name', header: 'Name' },
          { key: 'email', header: 'Email' },
          { key: 'location', header: 'Location' },
          { key: 'score', header: 'Score', type: 'number' },
          { key: 'salary', header: 'Salary ($)', type: 'number' },
        ],
        data: EMPLOYEES_UNEVEN,
        pageSizeOptions: args.pageSizeOptions ?? [10, 20, 50],
        columnGroups: args.columnGroups,
        ...tableClassProps(args),
      },
    );
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(
      canvasElement.querySelectorAll('[data-part="group-row"][data-depth="0"]').length,
    ).toBeGreaterThan(0);
    expect(
      canvasElement.querySelectorAll('[data-part="group-row"][data-depth="1"]').length,
    ).toBeGreaterThan(0);
  }),
};

// ── Column groups ─────────────────────────────────────────────────────────────

export const WithColumnGroups: Story = {
  name: 'Column groups — multi-row header',
  args: {
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Employee details',
    rowId: 'id',
    sortable: true,
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, { label: 'Employee details', rowId: 'id', sortable: true }),
      {
        columns: [
          { key: 'id', header: '#', type: 'number', width: 50 },
          { key: 'name', header: 'Name' },
          { key: 'email', header: 'Email' },
          { key: 'location', header: 'Location' },
          { key: 'department', header: 'Department' },
          { key: 'seniority', header: 'Seniority' },
          { key: 'status', header: 'Status' },
          { key: 'score', header: 'Score', type: 'number' },
          { key: 'salary', header: 'Salary ($)', type: 'number' },
          { key: 'projects', header: 'Projects', type: 'number' },
        ],
        data: EMPLOYEES_50.slice(0, 15),
        columnGroups: args.columnGroups ?? [
          { header: 'Identity', keys: ['name', 'email', 'location'] },
          { header: 'Role', keys: ['department', 'seniority', 'status'] },
          { header: 'Performance', keys: ['score', 'salary', 'projects'] },
        ],
        pageSizeOptions: args.pageSizeOptions,
        ...tableClassProps(args),
      },
    );
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="column-group-header"]')).toBeInTheDocument();
    expect(canvasElement.querySelectorAll('[data-part="column-group-header"]').length).toBe(3);
  }),
};

export const ColumnGroupsWithPagination: Story = {
  name: 'Column groups + groupBy + pagination',
  args: {
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Employees',
    rowId: 'id',
    sortable: true,
    filterable: true,
    filterPlaceholder: 'Search…',
    groupBy: 'department',
    groupOrder: 'count-desc',
    paginate: true,
    pageSize: 15,
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, {
        label: 'Employees',
        rowId: 'id',
        sortable: true,
        filterable: true,
        filterPlaceholder: 'Search…',
        groupBy: 'department',
        groupOrder: 'count-desc',
        paginate: true,
        pageSize: 15,
      }),
      {
        columns: [
          { key: 'name', header: 'Name' },
          { key: 'email', header: 'Email' },
          { key: 'location', header: 'Location' },
          { key: 'seniority', header: 'Seniority' },
          { key: 'status', header: 'Status' },
          { key: 'score', header: 'Score', type: 'number' },
          { key: 'salary', header: 'Salary ($)', type: 'number' },
          { key: 'joined', header: 'Joined', type: 'date' },
        ],
        data: EMPLOYEES_UNEVEN,
        pageSizeOptions: args.pageSizeOptions ?? [10, 15, 25, 50],
        columnGroups: args.columnGroups ?? [
          { header: 'Contact', keys: ['name', 'email', 'location'] },
          { header: 'Position', keys: ['seniority', 'status'] },
          { header: 'Performance', keys: ['score', 'salary', 'joined'] },
        ],
        ...tableClassProps(args),
      },
    );
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="column-group-header"]')).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="pagination"]')).toBeInTheDocument();
    expect(canvasElement.querySelectorAll('[data-part="group-row"]').length).toBeGreaterThan(0);
  }),
};

// ── Resizable Columns ─────────────────────────────────────────────────────────

export const WithResizableColumns: Story = {
  name: 'Resizable Columns — drag right edge to resize',
  args: {
    sortable: false,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    reorderable: false,
    label: 'Employees',
    resizable: true,
  },
  render: (args) => {
    const el = makeTable(tableAttrs(args, { label: 'Employees', resizable: true }), {
      columns: [
        { key: 'name', header: 'Name', width: 180 },
        { key: 'department', header: 'Department', width: 140 },
        { key: 'seniority', header: 'Seniority', width: 120 },
        { key: 'location', header: 'Location', width: 150 },
        { key: 'salary', header: 'Salary', width: 110, type: 'number' as const },
        { key: 'status', header: 'Status', width: 100 },
      ],
      data: EMPLOYEES_50.slice(0, 12),
      pageSizeOptions: args.pageSizeOptions,
      columnGroups: args.columnGroups,
      ...tableClassProps(args),
    });
    el.addEventListener('emptyTortillaDataTableColumnResize', (e: Event) => {
      const { key, width } = (e as CustomEvent).detail;
      console.log(`Resized "${key}" to ${width}px`);
    });
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelectorAll('[data-part="resize-handle"]').length).toBeGreaterThan(0);
  }),
};

// ── Reorderable Columns ───────────────────────────────────────────────────────

/**
 * Reordering is reachable three ways, all going through the same code path: drag the grip,
 * focus it and press the inline arrow keys (`Home`/`End` jump to either end), or open its menu.
 * The keyboard paths matter — a drag-only affordance fails WCAG 2.1 SC 2.1.1, and no automated
 * check catches that.
 */
export const WithReorderableColumns: Story = {
  name: 'Reorderable Columns — drag, arrow keys, or the grip menu',
  args: {
    sortable: false,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    label: 'Employees',
    reorderable: true,
  },
  render: (args) => {
    const el = makeTable(tableAttrs(args, { label: 'Employees', reorderable: true }), {
      columns: [
        { key: 'name', header: 'Name' },
        { key: 'department', header: 'Department' },
        { key: 'seniority', header: 'Seniority' },
        { key: 'location', header: 'Location' },
        { key: 'status', header: 'Status' },
        { key: 'score', header: 'Score', type: 'number' as const },
      ],
      data: EMPLOYEES_50.slice(0, 12),
      pageSizeOptions: args.pageSizeOptions,
      columnGroups: args.columnGroups,
      ...tableClassProps(args),
    });
    el.addEventListener('emptyTortillaDataTableColumnReorder', (e: Event) => {
      const { order } = (e as CustomEvent).detail;
      console.log('New column order:', order.join(', '));
    });
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const handles = canvasElement.querySelectorAll<HTMLElement>('[data-part="drag-handle"]');
    expect(handles.length).toBeGreaterThan(0);

    // A real button in the tab order, with a name — not the aria-hidden span this used to be.
    const first = handles[0]!;
    expect(first.tagName).toBe('BUTTON');
    expect(first).toHaveAccessibleName('Reorder Name');

    const names = () =>
      Array.from(canvasElement.querySelectorAll('[data-part="header-cell"]')).map((el) =>
        el.getAttribute('aria-label'),
      );
    expect(names()[0]).toBe('Name');

    // Keyboard path.
    first.focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(names()[0]).toBe('Department'));
    // …and it is announced, since focus stays on the handle and nothing else signals the move.
    expect(canvasElement.querySelector('[data-part="reorder-status"]')).toHaveTextContent(
      /moved to column 2 of 6/,
    );

    // Menu path, into the same reorder function.
    const handleNow = canvasElement.querySelectorAll<HTMLElement>('[data-part="drag-handle"]')[0]!;
    await userEvent.click(handleNow);
    // The menu is a real dropdown-menu now: the handle reports it open, and the menu
    // itself is in the document with its items.
    await waitFor(() =>
      expect(
        canvasElement.querySelector('[data-part="drag-handle"][aria-expanded="true"]'),
      ).not.toBeNull(),
    );
    expect(canvasElement.querySelector('[role="menu"] [role="menuitem"]')).not.toBeNull();
  }),
};

// ── Resizable + Reorderable ───────────────────────────────────────────────────

export const ResizableAndReorderable: Story = {
  name: 'Resize + Reorder — both features combined with sort & filter',
  args: {
    filterPlaceholder: 'Search…',
    defaultPage: 1,
    label: 'Employee Directory',
    sortable: true,
    filterable: true,
    resizable: true,
    reorderable: true,
    paginate: true,
    pageSize: 15,
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, {
        label: 'Employee Directory',
        sortable: true,
        filterable: true,
        resizable: true,
        reorderable: true,
        paginate: true,
        pageSize: 15,
      }),
      {
        columns: [
          { key: 'name', header: 'Name', width: 180 },
          { key: 'email', header: 'Email', width: 200 },
          { key: 'department', header: 'Department', width: 140 },
          { key: 'seniority', header: 'Seniority', width: 120 },
          { key: 'location', header: 'Location', width: 150 },
          { key: 'salary', header: 'Salary', width: 110, type: 'number' as const },
          { key: 'status', header: 'Status', width: 100 },
          { key: 'score', header: 'Score', width: 90, type: 'number' as const },
        ],
        data: EMPLOYEES_100,
        pageSizeOptions: args.pageSizeOptions ?? [10, 15, 25, 50],
        columnGroups: args.columnGroups,
        ...tableClassProps(args),
      },
    );
    el.addEventListener('emptyTortillaDataTableColumnResize', (e: Event) => {
      const { key, width } = (e as CustomEvent).detail;
      console.log(`Resized "${key}" to ${width}px`);
    });
    el.addEventListener('emptyTortillaDataTableColumnReorder', (e: Event) => {
      const { order } = (e as CustomEvent).detail;
      console.log('New column order:', order.join(', '));
    });
    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelectorAll('[data-part="resize-handle"]').length).toBeGreaterThan(0);
    expect(canvasElement.querySelectorAll('[data-part="drag-handle"]').length).toBeGreaterThan(0);
    expect(canvasElement.querySelector('[data-part="filter-input"]')).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="pagination"]')).toBeInTheDocument();
  }),
};

// ── Colours the render-prop stories paint with ────────────────────────────────
// A render prop returns markup with inline styles, so these are CSS values, not classes.

/** A badge: a tint, the text that goes on it, and an optional mark (a bar, an arrow) in its hue. */
type Tint = { soft: string; fg: string; mark?: string };

const NEUTRAL_TINT: Tint = { soft: 'var(--demo-emphasis)', fg: 'var(--demo-fg-muted)' };

/** One of the theme's eight categorical hues as a tint of the surface, with the text on it. */
const catTint = (n: number): Tint => ({
  soft: `color-mix(in srgb, var(--demo-cat-${n}) 18%, var(--demo-surface))`,
  fg: 'var(--demo-fg)',
  mark: `var(--demo-cat-${n})`,
});

/**
 * The departments are a category, like a chart series, so each keeps its own hue: one of the
 * theme's categorical colours, as a tint with the theme's text on it.
 */
const DEPT_TINT: Record<string, Tint> = {
  Engineering: catTint(1),
  Marketing: catTint(4),
  Sales: catTint(5),
  Support: catTint(7),
  Finance: catTint(3),
  HR: catTint(6),
  Legal: catTint(2),
  Design: catTint(8),
};

/** A status reads as one: the theme's success, danger and warning tints. */
const STATUS_TINT: Record<string, Tint> = {
  Active: { soft: 'var(--demo-success-soft)', fg: 'var(--demo-success-fg)' },
  Inactive: { soft: 'var(--demo-danger-soft)', fg: 'var(--demo-danger-fg)' },
  Pending: { soft: 'var(--demo-warning-soft)', fg: 'var(--demo-warning-fg)' },
};

/** The column groups, colour-coded with three of the theme's tints. */
const COLUMN_GROUP_TINT: Record<string, Tint> = {
  Identity: { soft: 'var(--demo-accent-soft)', fg: 'var(--demo-accent-fg)' },
  Work: { soft: 'var(--demo-info-soft)', fg: 'var(--demo-info-fg)' },
  Performance: { soft: 'var(--demo-success-soft)', fg: 'var(--demo-success-fg)' },
};

/** A score's band: the fill of its bar and the colour of its number. */
const scoreBand = (n: number) => {
  const status = n >= 80 ? 'success' : n >= 60 ? 'warning' : 'danger';
  return { fill: `var(--demo-${status})`, fg: `var(--demo-${status}-fg)` };
};

/** A salary's band, as a text colour. */
const salaryColor = (n: number) =>
  n >= 90000
    ? 'var(--demo-accent-fg)'
    : n >= 70000
      ? 'var(--demo-info-fg)'
      : 'var(--demo-fg-muted)';

/**
 * A track that stays visible on a hovered row: the row's hover fill is the theme's usual
 * track colour, so tracks inside a row take the next step up.
 */
const ROW_TRACK = 'var(--demo-emphasis)';

/**
 * An avatar keeps the categorical hue its name hashes to, in both themes, as a tint of the
 * surface with the theme's text for the initials.
 */
const avatarTint = (hash: number) => {
  const tint = catTint((hash % 8) + 1);
  return { bg: tint.soft, fg: tint.fg };
};

// ── Custom renderCell ─────────────────────────────────────────────────────────

export const CustomRenderCell: Story = {
  name: 'renderCell — avatars, department chips, level meter, progress bar',
  args: {
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Team Directory',
    sortable: true,
  },
  render: (args) => {
    const LEVELS = ['Intern', 'Junior', 'Mid-level', 'Senior', 'Lead', 'Principal', 'Director'];

    const el = makeTable(tableAttrs(args, { label: 'Team Directory', sortable: true }), {
      columns: [
        { key: 'name', header: 'Employee' },
        { key: 'department', header: 'Department' },
        { key: 'seniority', header: 'Level' },
        { key: 'score', header: 'Score', type: 'number' as const },
        { key: 'salary', header: 'Salary', type: 'number' as const },
        { key: 'status', header: 'Status' },
      ],
      data: EMPLOYEES_50.slice(0, 16),
      pageSizeOptions: args.pageSizeOptions,
      columnGroups: args.columnGroups,
      ...tableClassProps(args),
    });

    (el as any).renderCell = (
      value: unknown,
      col: { key: string },
      row: Record<string, unknown>,
    ) => {
      const v = String(value ?? '');

      if (col.key === 'name') {
        const hash = (v.charCodeAt(0) ?? 0) * 53 + (v.charCodeAt(1) ?? 0) * 17;
        const wrap = document.createElement('div');
        wrap.style.cssText = 'display:flex;align-items:center;gap:10px;';
        const avatar = document.createElement('div');
        avatar.style.cssText = `width:32px;height:32px;border-radius:50%;background:${avatarTint(hash).bg};color:${avatarTint(hash).fg};display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;flex-shrink:0;`;
        avatar.textContent = v
          .split(' ')
          .map((p: string) => p[0])
          .join('')
          .slice(0, 2);
        const info = document.createElement('div');
        const name = document.createElement('div');
        name.style.cssText = 'font-weight:600;font-size:13px;line-height:1.25;';
        name.textContent = v;
        const email = document.createElement('div');
        email.style.cssText = 'font-size:11px;color:var(--demo-fg-subtle);margin-top:1px;';
        email.textContent = String(row['email'] ?? '');
        info.appendChild(name);
        info.appendChild(email);
        wrap.appendChild(avatar);
        wrap.appendChild(info);
        return wrap;
      }

      if (col.key === 'department') {
        const tint = DEPT_TINT[v] ?? NEUTRAL_TINT;
        const span = document.createElement('span');
        span.style.cssText = `display:inline-block;padding:3px 10px;border-radius:var(--demo-radius);font-size:12px;font-weight:600;background:${tint.soft};color:${tint.fg};`;
        span.textContent = v;
        return span;
      }

      if (col.key === 'seniority') {
        const idx = LEVELS.indexOf(v);
        const wrap = document.createElement('div');
        wrap.style.cssText = 'display:flex;align-items:center;gap:3px;';
        for (let i = 0; i < LEVELS.length; i++) {
          const dot = document.createElement('div');
          dot.style.cssText = `width:7px;height:7px;border-radius:2px;background:${i <= idx ? 'var(--demo-accent)' : ROW_TRACK};`;
          wrap.appendChild(dot);
        }
        const lbl = document.createElement('span');
        lbl.style.cssText =
          'font-size:11px;color:var(--demo-fg-subtle);margin-inline-start:6px;white-space:nowrap;';
        lbl.textContent = v;
        wrap.appendChild(lbl);
        return wrap;
      }

      if (col.key === 'score') {
        const n = Number(value);
        const band = scoreBand(n);
        const wrap = document.createElement('div');
        wrap.style.cssText = 'display:flex;align-items:center;gap:7px;';
        const track = document.createElement('div');
        track.style.cssText = `flex:1;min-width:48px;height:5px;border-radius:3px;background:${ROW_TRACK};`;
        const fill = document.createElement('div');
        fill.style.cssText = `height:100%;width:${n}%;border-radius:3px;background:${band.fill};`;
        track.appendChild(fill);
        const num = document.createElement('span');
        num.style.cssText = `font-size:12px;font-weight:700;color:${band.fg};min-width:24px;text-align:end;`;
        num.textContent = v;
        wrap.appendChild(track);
        wrap.appendChild(num);
        return wrap;
      }

      if (col.key === 'salary') {
        const n = Number(value);
        const span = document.createElement('span');
        span.style.cssText = `font-variant-numeric:tabular-nums;font-weight:600;color:${salaryColor(n)};font-size:13px;`;
        span.textContent = `$${n.toLocaleString()}`;
        return span;
      }

      if (col.key === 'status') {
        const tint = STATUS_TINT[v] ?? NEUTRAL_TINT;
        const span = document.createElement('span');
        span.style.cssText = `display:inline-block;padding:2px 10px;border-radius:9999px;font-size:11px;font-weight:700;background:${tint.soft};color:${tint.fg};`;
        span.textContent = v;
        return span;
      }

      return v;
    };

    return styledTable({
      el,
      css: `[data-part="body-row"] { height: 54px; }`,
    });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="table"]')).toBeInTheDocument();
  }),
};

// ── Custom renderHeaderCell ───────────────────────────────────────────────────

export const CustomRenderHeaderCell: Story = {
  name: 'renderHeaderCell — column labels with sub-descriptions',
  args: {
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Employees',
    sortable: true,
  },
  render: (args) => {
    const HEADER_META: Record<string, { label: string; hint: string }> = {
      name: { label: 'Employee', hint: 'Full name + email' },
      department: { label: 'Department', hint: 'Team' },
      seniority: { label: 'Level', hint: 'Career stage' },
      location: { label: 'Office', hint: 'City' },
      score: { label: 'Score', hint: '0 – 100' },
      salary: { label: 'Salary', hint: 'Annual USD' },
    };

    const el = makeTable(tableAttrs(args, { label: 'Employees', sortable: true }), {
      columns: [
        { key: 'name', header: 'Employee' },
        { key: 'department', header: 'Department' },
        { key: 'seniority', header: 'Level' },
        { key: 'location', header: 'Office' },
        { key: 'score', header: 'Score', type: 'number' as const },
        { key: 'salary', header: 'Salary', type: 'number' as const },
      ],
      data: EMPLOYEES_50.slice(0, 12),
      pageSizeOptions: args.pageSizeOptions,
      columnGroups: args.columnGroups,
      ...tableClassProps(args),
    });

    (el as any).renderHeaderCell = (col: { key: string; header?: string }) => {
      const meta = HEADER_META[col.key] ?? { label: col.header ?? col.key, hint: '' };
      const wrap = document.createElement('div');
      wrap.style.cssText = 'display:flex;flex-direction:column;gap:2px;line-height:1;';
      const label = document.createElement('span');
      label.textContent = meta.label.toUpperCase();
      wrap.appendChild(label);
      if (meta.hint) {
        const hint = document.createElement('span');
        hint.style.cssText =
          'font-size:10px;font-weight:400;color:var(--demo-fg-subtle);text-transform:none;letter-spacing:0;';
        hint.textContent = meta.hint;
        wrap.appendChild(hint);
      }
      return wrap;
    };

    return styledTable({
      el,
      css: `[data-part="header-cell"] { padding: 12px 16px; vertical-align: top; }`,
    });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="table"]')).toBeInTheDocument();
  }),
};

// ── Custom renderGroupCell ────────────────────────────────────────────────────

export const CustomRenderGroupCell: Story = {
  name: 'renderGroupCell — group rows with colour accent and member count',
  args: {
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'By Department',
    groupBy: 'department',
    sortable: true,
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, { label: 'By Department', groupBy: 'department', sortable: true }),
      {
        columns: [
          { key: 'name', header: 'Name' },
          { key: 'seniority', header: 'Level' },
          { key: 'location', header: 'Location' },
          { key: 'salary', header: 'Salary', type: 'number' as const },
          { key: 'score', header: 'Score', type: 'number' as const },
          { key: 'status', header: 'Status' },
        ],
        data: EMPLOYEES_50,
        pageSizeOptions: args.pageSizeOptions,
        columnGroups: args.columnGroups,
        ...tableClassProps(args),
      },
    );

    (el as any).renderGroupCell = (info: {
      groupValue: string;
      count: number;
      collapsed: boolean;
      toggle: () => void;
    }) => {
      // The department's tint colours the arrow, the bar and the pill.
      const tint = DEPT_TINT[info.groupValue] ?? NEUTRAL_TINT;
      // Content only: the component's own group button wraps it, carries the expanded state
      // and does the toggling, so this returns phrasing content (no second button), built
      // from text nodes since the group value is row data.
      const wrap = document.createElement('span');
      wrap.style.cssText = 'display:inline-flex;align-items:center;gap:10px;';

      const arrow = document.createElement('span');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.style.cssText = `font-size:9px;color:${tint.mark ?? tint.fg};`;
      const rtl = getComputedStyle(el).direction === 'rtl';
      arrow.textContent = info.collapsed ? (rtl ? '◀' : '▶') : '▼';

      const bar = document.createElement('span');
      bar.style.cssText = `width:3px;height:16px;border-radius:2px;background:${tint.mark ?? tint.fg};flex-shrink:0;`;

      const label = document.createElement('span');
      label.style.cssText = 'font-size:12px;color:var(--demo-fg);';
      label.textContent = info.groupValue;

      const pill = document.createElement('span');
      pill.style.cssText = `font-size:10px;padding:2px 9px;border-radius:9999px;background:${tint.soft};color:${tint.fg};`;
      const lang = el.getAttribute('locale') || document.documentElement.lang || undefined;
      const count = new Intl.NumberFormat(lang).format(info.count);
      pill.textContent = `${count} ${new Intl.PluralRules(lang).select(info.count) === 'one' ? 'member' : 'members'}`;

      wrap.appendChild(arrow);
      wrap.appendChild(bar);
      wrap.appendChild(label);
      wrap.appendChild(pill);
      return wrap;
    };

    return styledTable({ el });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelectorAll('[data-part="group-row"]').length).toBeGreaterThan(0);
  }),
};

// ── Custom renderColumnGroupHeader ────────────────────────────────────────────

export const CustomRenderColumnGroupHeader: Story = {
  name: 'renderColumnGroupHeader — pill-shaped colour-coded group labels',
  args: {
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Employee Overview',
    sortable: true,
  },
  render: (args) => {
    const el = makeTable(tableAttrs(args, { label: 'Employee Overview', sortable: true }), {
      columns: [
        { key: 'name', header: 'Name' },
        { key: 'email', header: 'Email' },
        { key: 'department', header: 'Department' },
        { key: 'seniority', header: 'Level' },
        { key: 'location', header: 'Location' },
        { key: 'score', header: 'Score', type: 'number' as const },
        { key: 'salary', header: 'Salary', type: 'number' as const },
        { key: 'status', header: 'Status' },
      ],
      data: EMPLOYEES_50.slice(0, 10),
      columnGroups: args.columnGroups ?? [
        { header: 'Identity', keys: ['name', 'email'] },
        { header: 'Work', keys: ['department', 'seniority', 'location'] },
        { header: 'Performance', keys: ['score', 'salary', 'status'] },
      ],
      pageSizeOptions: args.pageSizeOptions,
      ...tableClassProps(args),
    });

    (el as any).renderColumnGroupHeader = (group: { header: string }) => {
      const tint = COLUMN_GROUP_TINT[group.header] ?? NEUTRAL_TINT;
      const span = document.createElement('span');
      span.style.cssText = `display:inline-block;padding:3px 14px;border-radius:9999px;font-size:10px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;background:${tint.soft};color:${tint.fg};`;
      span.textContent = group.header;
      return span;
    };

    return styledTable({
      el,
      css: `[data-part="column-group-header"] { padding: 10px 16px; text-align: center; }`,
    });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelectorAll('[data-part="column-group-header"]').length).toBe(3);
  }),
};

// ── All four render props combined ────────────────────────────────────────────

export const AllRenderProps: Story = {
  name: 'All render props — employee directory with pagination',
  args: {
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Employee Directory',
    sortable: true,
    filterable: true,
    filterPlaceholder: 'Search employees…',
    paginate: true,
    pageSize: 12,
  },
  render: (args) => {
    // page-size passed as HTML attribute so componentWillLoad reads it correctly
    const el = makeTable(
      tableAttrs(args, {
        label: 'Employee Directory',
        sortable: true,
        filterable: true,
        filterPlaceholder: 'Search employees…',
        paginate: true,
        pageSize: 12,
      }),
      {
        columns: [
          { key: 'name', header: 'Employee', width: 220 },
          { key: 'department', header: 'Department', width: 130 },
          { key: 'location', header: 'Location', width: 130 },
          { key: 'score', header: 'Score', width: 130, type: 'number' as const },
          { key: 'salary', header: 'Salary', width: 120, type: 'number' as const },
          { key: 'status', header: 'Status', width: 90 },
        ],
        data: EMPLOYEES_100,
        pageSizeOptions: args.pageSizeOptions ?? [12, 25, 50],
        columnGroups: args.columnGroups ?? [
          { header: 'Identity', keys: ['name', 'department', 'location'] },
          { header: 'Performance', keys: ['score', 'salary', 'status'] },
        ],
        ...tableClassProps(args),
      },
    );

    // renderColumnGroupHeader — pill labels
    (el as any).renderColumnGroupHeader = (group: { header: string }) => {
      const tint = COLUMN_GROUP_TINT[group.header] ?? NEUTRAL_TINT;
      const span = document.createElement('span');
      span.style.cssText = `display:inline-block;padding:3px 14px;border-radius:9999px;font-size:10px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;background:${tint.soft};color:${tint.fg};`;
      span.textContent = group.header;
      return span;
    };

    // renderHeaderCell — label with optional type hint below
    (el as any).renderHeaderCell = (col: { key: string; header?: string }) => {
      const hints: Record<string, string> = { score: '0 – 100', salary: 'USD / yr' };
      const wrap = document.createElement('div');
      wrap.style.cssText = 'display:flex;flex-direction:column;gap:2px;';
      const title = document.createElement('span');
      title.textContent = (col.header ?? col.key).toUpperCase();
      wrap.appendChild(title);
      if (hints[col.key]) {
        const hint = document.createElement('span');
        hint.style.cssText =
          'font-size:10px;font-weight:400;color:var(--demo-fg-subtle);text-transform:none;letter-spacing:0;';
        hint.textContent = hints[col.key];
        wrap.appendChild(hint);
      }
      return wrap;
    };

    // renderCell — rich content per column
    (el as any).renderCell = (
      value: unknown,
      col: { key: string },
      row: Record<string, unknown>,
    ) => {
      const v = String(value ?? '');

      if (col.key === 'name') {
        const hash = (v.charCodeAt(0) ?? 0) * 53 + (v.charCodeAt(1) ?? 0) * 17;
        const wrap = document.createElement('div');
        wrap.style.cssText = 'display:flex;align-items:center;gap:9px;';
        const avatar = document.createElement('div');
        avatar.style.cssText = `width:30px;height:30px;border-radius:50%;background:${avatarTint(hash).bg};color:${avatarTint(hash).fg};display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;flex-shrink:0;`;
        avatar.textContent = v
          .split(' ')
          .map((p: string) => p[0])
          .join('')
          .slice(0, 2);
        const info = document.createElement('div');
        const name = document.createElement('div');
        name.style.cssText = 'font-weight:600;font-size:13px;';
        name.textContent = v;
        const sub = document.createElement('div');
        sub.style.cssText = 'font-size:11px;color:var(--demo-fg-subtle);';
        sub.textContent = String(row['email'] ?? '');
        info.appendChild(name);
        info.appendChild(sub);
        wrap.appendChild(avatar);
        wrap.appendChild(info);
        return wrap;
      }

      if (col.key === 'department') {
        const tint = DEPT_TINT[v] ?? NEUTRAL_TINT;
        const span = document.createElement('span');
        span.style.cssText = `display:inline-block;padding:3px 9px;border-radius:var(--demo-radius);font-size:12px;font-weight:600;background:${tint.soft};color:${tint.fg};`;
        span.textContent = v;
        return span;
      }

      if (col.key === 'score') {
        const n = Number(value);
        const band = scoreBand(n);
        const wrap = document.createElement('div');
        wrap.style.cssText = 'display:flex;align-items:center;gap:6px;';
        const track = document.createElement('div');
        track.style.cssText = `flex:1;min-width:40px;height:5px;border-radius:3px;background:${ROW_TRACK};`;
        const fill = document.createElement('div');
        fill.style.cssText = `height:100%;width:${n}%;border-radius:3px;background:${band.fill};`;
        track.appendChild(fill);
        const num = document.createElement('span');
        num.style.cssText = `font-size:12px;font-weight:700;color:${band.fg};min-width:22px;text-align:end;`;
        num.textContent = v;
        wrap.appendChild(track);
        wrap.appendChild(num);
        return wrap;
      }

      if (col.key === 'salary') {
        const n = Number(value);
        const span = document.createElement('span');
        span.style.cssText = `font-variant-numeric:tabular-nums;font-weight:600;color:${salaryColor(n)};`;
        span.textContent = `$${n.toLocaleString()}`;
        return span;
      }

      if (col.key === 'status') {
        const tint = STATUS_TINT[v] ?? NEUTRAL_TINT;
        const span = document.createElement('span');
        span.style.cssText = `display:inline-block;padding:2px 9px;border-radius:9999px;font-size:11px;font-weight:700;background:${tint.soft};color:${tint.fg};`;
        span.textContent = v;
        return span;
      }

      return v;
    };

    return styledTable({
      el,
      css: `
        [data-part="body-row"] { height: 54px; }
        [data-part="column-group-header"] { padding: 8px 16px; text-align: center; }
        [data-part="header-cell"] { vertical-align: top; }
      `,
    });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="column-group-header"]')).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="pagination"]')).toBeInTheDocument();
    expect(canvasElement.querySelectorAll('[data-part="body-row"]').length).toBe(12);
  }),
};

// ── Events ────────────────────────────────────────────────────────────────────

/**
 * All 11 events in one place. Interact with the table — sort a column, type in
 * the search box, navigate pages, collapse a group, resize or reorder a column,
 * click or double-click a row or cell — and watch each event appear in the
 * Storybook **Actions** panel (bottom of screen).
 *
 * ## Events
 *
 * | Event | When | Key detail fields |
 * |---|---|---|
 * | `emptyTortillaDataTableSort` | Header clicked to sort | `key`, `dir` |
 * | `emptyTortillaDataTableFilter` | Search input changed | `filter` |
 * | `emptyTortillaDataTablePageChange` | Page or page-size changed | `page` (0-based), `pageSize` |
 * | `emptyTortillaDataTableColumnResize` | Column drag-resized | `key`, `width` |
 * | `emptyTortillaDataTableColumnReorder` | Column drag-reordered | `order` (full key array) |
 * | `emptyTortillaDataTableGroupToggle` | Group row collapsed/expanded | `groupKey`, `groupValue`, `collapsed` |
 * | `emptyTortillaDataTableRowClick` | Body row clicked | `row`, `rowId` |
 * | `emptyTortillaDataTableRowDblClick` | Body row double-clicked | `row`, `rowId` |
 * | `emptyTortillaDataTableCellClick` | Body cell clicked | `row`, `rowId`, `key`, `value` |
 * | `emptyTortillaDataTableCellDblClick` | Body cell double-clicked | `row`, `rowId`, `key`, `value` |
 * | `emptyTortillaDataTableChange` | Any of the above | Full state snapshot |
 *
 * The four click events are a pointer's: no key fires them, and a screen reader is not told
 * that a row or a cell takes a click (the cells would all read as "clickable"). Whatever a
 * click does for the page needs a control in the row as well, a link or a button
 * (`renderCell`), which the keyboard and a reader reach.
 *
 * `emptyTortillaDataTableChange` is the umbrella event: it fires after every
 * mutation and provides the complete table state in one object, making it the
 * natural place to persist or sync state:
 * ```js
 * table.addEventListener('emptyTortillaDataTableChange', e => {
 *   localStorage.setItem('tableState', JSON.stringify(e.detail));
 * });
 * ```
 */
export const Events: Story = {
  name: 'Events — Storybook Actions',
  args: {
    defaultPage: 1,
    label: 'Events demo',
    sortable: true,
    filterable: true,
    filterPlaceholder: 'Try filtering…',
    groupBy: 'department',
    paginate: true,
    pageSize: 8,
    resizable: true,
    reorderable: true,
  },
  render: (args) =>
    styledTable({
      el: makeTable(
        tableAttrs(args, {
          label: 'Events demo',
          sortable: true,
          filterable: true,
          filterPlaceholder: 'Try filtering…',
          groupBy: 'department',
          paginate: true,
          pageSize: 8,
          resizable: true,
          reorderable: true,
        }),
        {
          columns: [
            { key: 'name', header: 'Name', width: 180 },
            { key: 'department', header: 'Department', width: 130 },
            { key: 'seniority', header: 'Level', width: 120 },
            { key: 'location', header: 'Location', width: 130 },
            { key: 'score', header: 'Score', width: 90, type: 'number' as const },
            { key: 'status', header: 'Status', width: 90 },
          ],
          data: EMPLOYEES_50,
          pageSizeOptions: args.pageSizeOptions ?? [8, 16, 25],
          columnGroups: args.columnGroups,
          ...tableClassProps(args),
        },
      ),
    }),
  parameters: {
    actions: {
      handles: [
        'emptyTortillaDataTableSort',
        'emptyTortillaDataTableFilter',
        'emptyTortillaDataTablePageChange',
        'emptyTortillaDataTableColumnResize',
        'emptyTortillaDataTableColumnReorder',
        'emptyTortillaDataTableGroupToggle',
        'emptyTortillaDataTableRowClick',
        'emptyTortillaDataTableRowDblClick',
        'emptyTortillaDataTableCellClick',
        'emptyTortillaDataTableCellDblClick',
        'emptyTortillaDataTableChange',
      ],
    },
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="table"]')).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="resize-handle"]')).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="drag-handle"]')).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="filter-input"]')).toBeInTheDocument();
  }),
};

// ── Expandable rows ──────────────────────────────────────────────────────────
// `childrenKey` names the array of child rows a row may carry. A parent gets a toggle in its
// first cell; its children render beneath it, indented by `data-level`, when expanded.

const ORG_ROWS = [
  {
    id: 'eng',
    name: 'Engineering',
    role: 'Department',
    email: '—',
    reports: [
      { id: 'alice', name: 'Alice Johnson', role: 'Admin', email: 'alice@example.com' },
      {
        id: 'bob',
        name: 'Bob Smith',
        role: 'Developer',
        email: 'bob@example.com',
        reports: [{ id: 'frank', name: 'Frank Lee', role: 'Intern', email: 'frank@example.com' }],
      },
    ],
  },
  {
    id: 'design',
    name: 'Design',
    role: 'Department',
    email: '—',
    reports: [{ id: 'carol', name: 'Carol White', role: 'Designer', email: 'carol@example.com' }],
  },
  { id: 'eve', name: 'Eve Martinez', role: 'Contractor', email: 'eve@example.com' },
];

export const ExpandableRows: Story = {
  name: 'Expandable rows — childrenKey',
  args: {
    sortable: false,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    label: 'Org chart',
    rowId: 'id',
    childrenKey: 'reports',
    defaultExpanded: ['eng'],
    columns: USER_COLUMNS.slice(0, 3),
    data: ORG_ROWS,
    expandToggleClass: 'expand-toggle',
  },
  render: (args) => {
    const el = makeTable(
      tableAttrs(args, { label: 'Org chart', rowId: 'id', childrenKey: 'reports' }),
      {
        columns: args.columns ?? USER_COLUMNS.slice(0, 3),
        data: args.data ?? ORG_ROWS,
        pageSizeOptions: args.pageSizeOptions,
        columnGroups: args.columnGroups,
        ...tableClassProps(args),
        defaultExpanded: args.defaultExpanded ?? ['eng'],
      },
    );
    return styledTable({
      el,
      css: `
        /* A 24px button around the arrow, so it is a fair target for a finger. */
        .expand-toggle {
          display: inline-grid;
          place-items: center;
          width: 24px;
          height: 24px;
          margin-inline-end: 6px;
          padding: 0;
          border: 0;
          border-radius: var(--demo-radius-sm);
          background: none;
          color: var(--demo-accent-fg);
          font: inherit;
          cursor: pointer;
          vertical-align: middle;
        }
        .expand-toggle:hover { background: var(--demo-emphasis); }
        .expand-toggle:focus-visible { outline: 2px solid var(--demo-ring); outline-offset: 2px; }
        /* Each level steps in; a row with no toggle steps in by the toggle's width as well,
           so the names of siblings line up whether or not they have children. */
        [data-part="body-row"] { --indent: 0px; }
        [data-part="body-row"][data-level="1"] { --indent: 24px; }
        [data-part="body-row"][data-level="2"] { --indent: 48px; }
        [data-part="body-row"] [data-part="body-cell"]:first-child {
          padding-inline-start: calc(24px + var(--indent) + 30px);
        }
        [data-part="body-row"][data-expanded] [data-part="body-cell"]:first-child {
          padding-inline-start: calc(24px + var(--indent));
        }
      `,
    });
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Engineering starts expanded: its two reports are rows; Bob's own report is not yet.
    expect(canvas.getByText('Alice Johnson')).toBeInTheDocument();
    expect(canvas.queryByText('Frank Lee')).toBeNull();
    await userEvent.click(canvas.getByRole('button', { name: 'Expand row Bob Smith' }));
    await waitFor(() => expect(canvas.getByText('Frank Lee')).toBeInTheDocument());
    expect(canvasElement.querySelector('[data-row-id="frank"]')).toHaveAttribute('data-level', '2');
    await userEvent.click(canvas.getByRole('button', { name: 'Collapse row Engineering' }));
    await waitFor(() => expect(canvas.queryByText('Alice Johnson')).toBeNull());
  }),
};

// ── Row selection (selectionMode) + action-bar ───────────────────────────────
// A checkbox column, select-all with its mixed state, and an action-bar that shows the count
// while anything is selected and clears the selection when dismissed. Click a box, Shift+click
// another for a range, or Tab into the rows: arrows move, Space toggles, Shift+Space ranges,
// Ctrl/⌘+A selects all.

/** Table + action-bar, wired both ways: selection → bar count, bar dismiss → no selection. */
function selectionDemo(
  args: Record<string, any>,
  table: HTMLElement & Record<string, unknown>,
  barClasses: Record<string, string | undefined>,
) {
  const wrap = document.createElement('div');
  const bar = document.createElement('empty-tortilla-action-bar') as unknown as HTMLElement &
    Record<string, unknown>;
  // The table says the count itself (`selectionLive`): with the bar's own announcement on as
  // well, a screen reader would hear "3 selected" twice.
  Object.assign(bar, { count: 0, locale: args.locale, live: 'off', ...barClasses });
  bar.innerHTML = `
    <button slot="actions" type="button" data-action>Export</button>
    <button slot="actions" type="button" data-action>Deactivate</button>
  `;
  const sync = () => {
    const keys = (table.selectedKeys as string[] | undefined) ?? [];
    bar.count = keys.length;
  };
  table.addEventListener('emptyTortillaDataTableSelectionChange', sync);
  bar.addEventListener('emptyTortillaActionBarDismiss', () => {
    table.selectedKeys = [];
    sync();
  });
  sync();
  wrap.append(table, bar);
  return wrap;
}

const selectionBase = { label: 'Team members', rowId: 'id', selectionMode: 'multiple' };

const selectionPlay = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const canvas = within(canvasElement);
  const boxes = await canvas.findAllByRole('checkbox', { name: /^Select / });
  await userEvent.click(boxes[1]);
  // Said once, by the table's own live region: the bar's announcement is off in this demo.
  await waitFor(() =>
    expect(canvasElement.querySelector('[data-part="selection-status"]')).toHaveTextContent(
      '1 selected',
    ),
  );
  await userEvent.click(canvas.getByRole('checkbox', { name: 'Select all rows' }));
  await waitFor(() =>
    expect(canvas.getAllByRole('row', { selected: true }).length).toBe(USERS.length),
  );
};

export const TailwindRowSelection: Story = {
  name: 'Tailwind — Row selection',
  parameters: { tailwind: true },
  args: {
    label: 'Team members',
    rowId: 'id',
    selectionMode: 'multiple',
    sortable: true,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    wrapperClass: TW.wrapper,
    tableClass: TW.table,
    headerRowClass: TW.headerRow,
    headerCellClass: TW.headerCell,
    sortButtonClass: TW.sortButton,
    // The selected tint and the focused row's ring are in the shared row class.
    bodyRowClass: TW.bodyRow,
    bodyCellClass: TW.bodyCell,
    selectCellClass: 'w-10 py-0 ps-3 pe-1 text-start align-middle',
    // A 16px box drawn (::before) inside a 24px hit area; the mark is text, so it survives
    // forced colours.
    selectCheckboxClass:
      "inline-grid size-6 cursor-pointer appearance-none place-content-center rounded-sm align-middle text-on-accent before:grid before:size-4 before:place-content-center before:rounded-sm before:border before:border-line-strong before:bg-surface before:text-xs before:leading-none before:font-bold checked:before:border-accent checked:before:bg-accent checked:before:content-['✓'] indeterminate:before:border-accent indeterminate:before:bg-accent indeterminate:before:content-['–'] focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50",
  },
  render: (args) => {
    const table = makeTable(tableAttrs(args, selectionBase), {
      columns: USER_COLUMNS,
      data: USERS,
      pageSizeOptions: args.pageSizeOptions,
      columnGroups: args.columnGroups,
      ...tableClassProps(args),
    });
    // The action bar is the theme's inverse surface (text colour as fill, page colour as
    // text), so its hover fill and focus ring are picked to show on that, not on the page.
    const demo = selectionDemo(args, table, {
      // A strip across the bottom that centres the pill and lets clicks through beside it.
      outerClass: 'pointer-events-none fixed inset-x-4 bottom-6 z-10 flex justify-center',
      labelClass: 'text-sm font-medium',
      actionsClass:
        'flex gap-1 border-s border-line-strong ps-3 [&>button]:h-8 [&>button]:cursor-pointer [&>button]:rounded-full [&>button]:px-3 [&>button]:text-sm [&>button]:font-medium [&>button:hover]:bg-fg-hover [&>button:focus-visible]:outline-2 [&>button:focus-visible]:outline-offset-2 [&>button:focus-visible]:outline-canvas',
      // The component ships the dismiss control as an empty button with a name: the visible
      // mark is the stylesheet's job.
      dismissButtonClass:
        "grid size-8 cursor-pointer place-items-center rounded-full text-xs leading-none before:content-['✕'] hover:bg-fg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-canvas",
    });
    // There is no class prop for the bar itself, so the demo wrapper reaches it from outside.
    demo.className =
      '[&_[data-part=bar]]:pointer-events-auto [&_[data-part=bar]]:flex [&_[data-part=bar]]:max-w-full [&_[data-part=bar]]:flex-wrap [&_[data-part=bar]]:items-center [&_[data-part=bar]]:gap-3 [&_[data-part=bar]]:rounded-full [&_[data-part=bar]]:bg-fg [&_[data-part=bar]]:py-2 [&_[data-part=bar]]:ps-5 [&_[data-part=bar]]:pe-2 [&_[data-part=bar]]:text-canvas [&_[data-part=bar]]:shadow-lg';
    return demo;
  },
  play: inTestRunner(selectionPlay),
};

export const CSSRowSelection: Story = {
  name: 'CSS — Row selection',
  parameters: { tailwind: false },
  args: {
    label: 'Team members',
    rowId: 'id',
    selectionMode: 'multiple',
    sortable: true,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
  },
  render: (args) => {
    const table = makeTable(tableAttrs(args, selectionBase), {
      columns: USER_COLUMNS,
      data: USERS,
      pageSizeOptions: args.pageSizeOptions,
      columnGroups: args.columnGroups,
      ...tableClassProps(args),
    });
    const demo = selectionDemo(args, table, { outerClass: 'sel-bar' });
    // The checkbox column, the selected tint and the focused row's ring are in BASE_CSS (they
    // show on any story once selectionMode is on); this adds the action bar. It is the theme's
    // inverse surface (text colour as fill, page colour as text), so its hover fill and focus
    // ring are picked to show on that, not on the page.
    return styledTable({
      el: demo,
      css: `
        /* A strip across the bottom that centres the pill and lets clicks through beside it. */
        .sel-bar {
          position: fixed;
          inset-inline: 16px;
          bottom: 24px;
          z-index: 10;
          display: flex;
          justify-content: center;
          pointer-events: none;
        }
        .sel-bar [data-part="bar"] {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 12px;
          max-width: 100%;
          padding-block: 8px;
          padding-inline: 20px 8px;
          border-radius: 9999px;
          background: var(--demo-fg);
          color: var(--demo-bg);
          box-shadow: var(--demo-shadow-lg);
          pointer-events: auto;
        }
        /* The bar is hidden with the hidden attribute, which any display rule would undo. */
        .sel-bar [data-part="bar"][hidden] { display: none; }
        .sel-bar [data-part="label"] { font-weight: 500; }
        .sel-bar [data-part="actions"] {
          display: flex;
          gap: 4px;
          padding-inline-start: 12px;
          border-inline-start: 1px solid var(--demo-line-strong);
        }
        .sel-bar button {
          border: 0;
          border-radius: 9999px;
          background: transparent;
          color: inherit;
          font: inherit;
          font-weight: 500;
          cursor: pointer;
        }
        /* Compact 32 px buttons, the dismiss one square. */
        .sel-bar [data-part="actions"] button { height: 32px; padding: 0 12px; }
        /* The component ships the dismiss control as an empty button with a name: the visible
           mark is the stylesheet's job. */
        .sel-bar [data-part="dismiss-button"] {
          display: grid;
          place-items: center;
          width: 32px;
          height: 32px;
          padding: 0;
          font-size: 12px;
          line-height: 1;
        }
        .sel-bar [data-part="dismiss-button"]::before { content: '✕'; }
        .sel-bar button:hover { background: var(--demo-fg-hover); }
        .sel-bar button:focus-visible { outline: 2px solid var(--demo-bg); outline-offset: 2px; }
      `,
    });
  },
  play: inTestRunner(selectionPlay),
};

// ── Styled pairs for the big variations ──────────────────────────────────────
// Every mode that changes the table's structure or its interaction model — single selection,
// grouped rows, pagination, a two-row header, nested rows, draggable columns — has a Tailwind
// story and a CSS story of the same design as the pairs above (TW / BASE_CSS). The twins share
// one variant (baseline props + content), so they differ only in how the design is applied.
// The group rows, the pagination controls, the resize grip and the column-group row and headers
// have class props of their own, so the Tailwind twins style those parts where they are. The few
// parts without one (sort-indicator, group-value, pagination-left/right, page-size-label,
// pagination-info, reorder) are still reached from a neighbour's class.

type Variant = {
  base: Parameters<typeof tableAttrs>[1];
  columns: Record<string, unknown>[];
  data: Record<string, unknown>[];
  pageSizeOptions?: number[];
  columnGroups?: { header: string; keys: string[] }[];
};

/** A variant's table: every prop bound through args, on top of the variant's own baseline. */
function variantTable(args: Record<string, any>, v: Variant) {
  return makeTable(tableAttrs(args, v.base), {
    columns: v.columns,
    data: v.data,
    pageSizeOptions: args.pageSizeOptions ?? v.pageSizeOptions,
    columnGroups: args.columnGroups ?? v.columnGroups,
    ...tableClassProps(args),
  });
}

// ── Single row selection ──

const SINGLE_VARIANT: Variant = {
  base: { label: 'Assignee', rowId: 'id', selectionMode: 'single', sortable: true },
  columns: USER_COLUMNS,
  data: USERS,
};

/**
 * `single` has no checkbox column: the row is the control (click it, or Space on the focused
 * row). The tint alone would be colour-only, so a selected row also gets an accent bar on its
 * start edge.
 */
const SINGLE_CSS = `
  [data-part="body-row"][data-select-key] { cursor: pointer; }
  [data-part="body-cell"]:first-child { position: relative; }
  [data-part="body-row"][data-state="selected"] > [data-part="body-cell"]:first-child::before {
    content: '';
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    width: 3px;
    background: var(--demo-accent);
  }
`;

export const TailwindSingleSelection: Story = {
  name: 'Tailwind — Single row selection',
  parameters: { tailwind: true },
  args: {
    label: 'Assignee',
    rowId: 'id',
    selectionMode: 'single',
    selectedKeys: ['u2'],
    sortable: true,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    wrapperClass: TW.wrapper,
    tableClass: TW.table,
    headerRowClass: TW.headerRow,
    headerCellClass: TW.headerCell,
    sortButtonClass: TW.sortButton,
    bodyRowClass: `${TW.bodyRow} cursor-pointer [&>td:first-child]:relative [&[data-state=selected]>td:first-child]:before:absolute [&[data-state=selected]>td:first-child]:before:inset-y-0 [&[data-state=selected]>td:first-child]:before:start-0 [&[data-state=selected]>td:first-child]:before:w-[3px] [&[data-state=selected]>td:first-child]:before:bg-accent`,
    bodyCellClass: TW.bodyCell,
  },
  render: (args) => variantTable(args, SINGLE_VARIANT),
};

export const CSSSingleSelection: Story = {
  name: 'CSS — Single row selection',
  parameters: { tailwind: false },
  args: {
    label: 'Assignee',
    rowId: 'id',
    selectionMode: 'single',
    selectedKeys: ['u2'],
    sortable: true,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
  },
  render: (args) => styledTable({ el: variantTable(args, SINGLE_VARIANT), css: SINGLE_CSS }),
};

// ── Grouped rows ──

const GROUPING_VARIANT: Variant = {
  base: { label: 'Employees by status', rowId: 'id', groupBy: 'status', sortable: true },
  columns: [
    { key: 'name', header: 'Name' },
    { key: 'department', header: 'Department' },
    { key: 'seniority', header: 'Seniority' },
    { key: 'location', header: 'Location' },
    { key: 'score', header: 'Score', type: 'number' },
  ],
  // Twelve people: eight active, two inactive, two pending — three groups in one view.
  data: EMPLOYEES_50.slice(0, 12),
};

/**
 * The group rows, each part through its own class prop. The nesting indent is the
 * component's (custom properties it reads); a sub-group's lighter weight comes from its row.
 */
const TW_GROUP = {
  // A group row takes focus like a body row, ringed inside so the scrolling wrapper cannot clip it.
  row: 'cursor-pointer bg-subtle select-none hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
  // One 16px line for the arrow, the value and the count, so all three share a centre.
  cell: 'border-y border-line py-1 pe-4 text-[11px] leading-4 font-bold tracking-wider text-fg-muted uppercase [[data-depth=1]>&]:font-semibold',
  button:
    'inline-flex min-h-6 cursor-pointer items-center rounded-sm tracking-wider uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  toggle: 'me-1.5 inline-block w-3.5 text-[9px]',
  count: 'ms-2 rounded-full bg-emphasis px-[7px] text-[10px] leading-4 font-semibold text-fg',
};

export const TailwindGrouping: Story = {
  name: 'Tailwind — Grouped rows',
  parameters: { tailwind: true },
  args: {
    label: 'Employees by status',
    rowId: 'id',
    groupBy: 'status',
    sortable: true,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    wrapperClass: TW.wrapper,
    tableClass: TW.table,
    headerRowClass: TW.headerRow,
    headerCellClass: TW.headerCell,
    sortButtonClass: TW.sortButton,
    bodyRowClass: TW.bodyRow,
    bodyCellClass: TW.bodyCell,
    groupRowClass: TW_GROUP.row,
    groupCellClass: TW_GROUP.cell,
    groupButtonClass: TW_GROUP.button,
    groupToggleClass: TW_GROUP.toggle,
    groupCountClass: TW_GROUP.count,
  },
  render: (args) => variantTable(args, GROUPING_VARIANT),
};

export const CSSGrouping: Story = {
  name: 'CSS — Grouped rows',
  // The group rows are in BASE_CSS, like every other part: nothing to add.
  parameters: { tailwind: false },
  args: {
    label: 'Employees by status',
    rowId: 'id',
    groupBy: 'status',
    sortable: true,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
  },
  render: (args) => styledTable({ el: variantTable(args, GROUPING_VARIANT) }),
};

// ── Pagination ──

const PAGINATION_VARIANT: Variant = {
  base: { label: 'Employees', rowId: 'id', sortable: true, paginate: true, pageSize: 5 },
  columns: [
    { key: 'name', header: 'Name' },
    { key: 'department', header: 'Department' },
    { key: 'location', header: 'Location' },
    { key: 'status', header: 'Status' },
    { key: 'score', header: 'Score', type: 'number' },
  ],
  data: EMPLOYEES_50,
  pageSizeOptions: [5, 10, 25],
};

/** The footer bar; its layout groups have no class prop, so it lays them out. */
const TW_PAGINATION =
  'flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line bg-subtle px-6 py-2.5 text-[13px] text-fg-muted [&_[data-part=pagination-left]]:flex [&_[data-part=pagination-left]]:flex-wrap [&_[data-part=pagination-left]]:items-center [&_[data-part=pagination-left]]:gap-2 [&_[data-part=page-size-label]]:flex [&_[data-part=page-size-label]]:flex-wrap [&_[data-part=page-size-label]]:items-center [&_[data-part=page-size-label]]:gap-2 [&_[data-part=pagination-right]]:flex [&_[data-part=pagination-right]]:flex-wrap [&_[data-part=pagination-right]]:items-center [&_[data-part=pagination-right]]:gap-2';

/** The rows-per-page select: the text-control recipe, at the footer's compact 32 px. */
const TW_PAGE_SIZE_SELECT =
  'h-8 cursor-pointer rounded-md border border-line-strong bg-surface px-2 text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/**
 * Previous / Next: the secondary button. At an end the button is aria-disabled (it keeps focus),
 * not disabled, so the faded state and the hover go by that attribute.
 */
const TW_PAGE_BUTTON =
  'h-8 cursor-pointer rounded-md border border-line-strong bg-surface px-3 font-medium text-fg [&:hover:not([aria-disabled=true])]:bg-muted aria-disabled:cursor-not-allowed aria-disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:transition-colors';

export const TailwindPagination: Story = {
  name: 'Tailwind — Pagination',
  parameters: { tailwind: true },
  args: {
    label: 'Employees',
    rowId: 'id',
    sortable: true,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: true,
    pageSize: 5,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    wrapperClass: TW.wrapper,
    tableClass: TW.table,
    headerRowClass: TW.headerRow,
    headerCellClass: TW.headerCell,
    sortButtonClass: TW.sortButton,
    bodyRowClass: TW.bodyRow,
    bodyCellClass: TW.bodyCell,
    paginationClass: TW_PAGINATION,
    pageSizeSelectClass: TW_PAGE_SIZE_SELECT,
    paginationButtonClass: TW_PAGE_BUTTON,
  },
  render: (args) => variantTable(args, PAGINATION_VARIANT),
};

export const CSSPagination: Story = {
  name: 'CSS — Pagination',
  // The footer bar is in BASE_CSS: nothing to add.
  parameters: { tailwind: false },
  args: {
    label: 'Employees',
    rowId: 'id',
    sortable: true,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: true,
    pageSize: 5,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
  },
  render: (args) => styledTable({ el: variantTable(args, PAGINATION_VARIANT) }),
};

// ── Column groups (a two-row header) ──

const COLUMN_GROUPS_VARIANT: Variant = {
  base: { label: 'Employee details', rowId: 'id', sortable: true },
  columns: [
    { key: 'id', header: '#', type: 'number', width: 56 },
    { key: 'name', header: 'Name' },
    { key: 'location', header: 'Location' },
    { key: 'department', header: 'Department' },
    { key: 'score', header: 'Score', type: 'number' },
    { key: 'projects', header: 'Projects', type: 'number' },
  ],
  data: EMPLOYEES_50.slice(0, 8),
  // `#` is in no group, so its header cell spans both header rows.
  columnGroups: [
    { header: 'Identity', keys: ['name', 'location'] },
    { header: 'Role', keys: ['department'] },
    { header: 'Performance', keys: ['score', 'projects'] },
  ],
};

/**
 * The second header row starts at the second column here (`#` spans both rows), so its first
 * cell takes the inner padding, not the table edge's. The group labels take the edge padding
 * of the columns they sit over, so they centre on them.
 */
const COLUMN_GROUPS_CSS = `
  [data-part="header-row"] > [data-part="header-cell"]:first-child { padding-inline-start: 16px; }
  [data-part="column-group-header"] { padding-block: 6px; }
  [data-part="column-group-header"]:last-child { padding-inline-end: 24px; }
`;

export const TailwindColumnGroups: Story = {
  name: 'Tailwind — Column groups',
  parameters: { tailwind: true },
  args: {
    label: 'Employee details',
    rowId: 'id',
    sortable: true,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    wrapperClass: TW.wrapper,
    tableClass: TW.table,
    headerRowClass: `${TW.headerRow} [&>th:first-child]:ps-4`,
    headerCellClass: TW.headerCell,
    sortButtonClass: TW.sortButton,
    bodyRowClass: TW.bodyRow,
    bodyCellClass: TW.bodyCell,
    columnGroupRowClass: 'border-b border-line bg-subtle',
    // The group labels: the header cell's type, centred over their columns, split by a line.
    columnGroupHeaderClass:
      'border-e border-line px-4 py-1.5 text-center text-[11px] font-bold tracking-wider whitespace-nowrap text-fg-muted uppercase select-none last:border-e-0 last:pe-6',
  },
  render: (args) => variantTable(args, COLUMN_GROUPS_VARIANT),
};

export const CSSColumnGroups: Story = {
  name: 'CSS — Column groups',
  parameters: { tailwind: false },
  args: {
    label: 'Employee details',
    rowId: 'id',
    sortable: true,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
  },
  render: (args) =>
    styledTable({ el: variantTable(args, COLUMN_GROUPS_VARIANT), css: COLUMN_GROUPS_CSS }),
};

// ── Expandable (nested) rows ──

const EXPANDABLE_VARIANT: Variant = {
  base: { label: 'Org chart', rowId: 'id', childrenKey: 'reports' },
  columns: [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role' },
  ],
  data: ORG_ROWS,
};

/**
 * A 24px toggle around the arrow; each level steps in 24px, and a row with no toggle steps in
 * by the toggle's width (24 + 6) as well, so siblings' names line up with or without children.
 */
const EXPANDABLE_CSS = `
  [data-part="expand-toggle"] {
    display: inline-grid;
    place-items: center;
    width: 24px;
    height: 24px;
    margin-inline-end: 6px;
    padding: 0;
    border: 0;
    border-radius: var(--demo-radius-sm);
    background: none;
    color: var(--demo-accent-fg);
    font: inherit;
    cursor: pointer;
    vertical-align: middle;
  }
  [data-part="expand-toggle"]:hover { background: var(--demo-emphasis); }
  [data-part="expand-toggle"]:focus-visible {
    outline: 2px solid var(--demo-ring);
    outline-offset: 2px;
  }
  [data-part="body-row"] > [data-part="body-cell"]:first-child { padding-inline-start: 54px; }
  [data-part="body-row"][data-expanded] > [data-part="body-cell"]:first-child { padding-inline-start: 24px; }
  [data-part="body-row"][data-level="1"] > [data-part="body-cell"]:first-child { padding-inline-start: 78px; }
  [data-part="body-row"][data-level="1"][data-expanded] > [data-part="body-cell"]:first-child { padding-inline-start: 48px; }
  [data-part="body-row"][data-level="2"] > [data-part="body-cell"]:first-child { padding-inline-start: 102px; }
  [data-part="body-row"][data-level="2"][data-expanded] > [data-part="body-cell"]:first-child { padding-inline-start: 72px; }
`;

export const TailwindExpandableRows: Story = {
  name: 'Tailwind — Expandable rows',
  parameters: { tailwind: true },
  args: {
    label: 'Org chart',
    rowId: 'id',
    childrenKey: 'reports',
    defaultExpanded: ['eng'],
    sortable: false,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
    wrapperClass: TW.wrapper,
    tableClass: TW.table,
    headerRowClass: TW.headerRow,
    headerCellClass: TW.headerCell,
    sortButtonClass: TW.sortButton,
    // The indent per level (data-level) and for rows without a toggle (no data-expanded).
    bodyRowClass: `${TW.bodyRow} [&>td:first-child]:ps-[54px] [&[data-expanded]>td:first-child]:ps-6 [&[data-level="1"]>td:first-child]:ps-[78px] [&[data-level="1"][data-expanded]>td:first-child]:ps-12 [&[data-level="2"]>td:first-child]:ps-[102px] [&[data-level="2"][data-expanded]>td:first-child]:ps-[72px]`,
    bodyCellClass: TW.bodyCell,
    expandToggleClass:
      'me-1.5 inline-grid size-6 cursor-pointer place-items-center rounded-sm align-middle text-accent-fg hover:bg-emphasis focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  },
  render: (args) => variantTable(args, EXPANDABLE_VARIANT),
};

export const CSSExpandableRows: Story = {
  name: 'CSS — Expandable rows',
  parameters: { tailwind: false },
  args: {
    label: 'Org chart',
    rowId: 'id',
    childrenKey: 'reports',
    defaultExpanded: ['eng'],
    sortable: false,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    resizable: false,
    reorderable: false,
  },
  render: (args) =>
    styledTable({ el: variantTable(args, EXPANDABLE_VARIANT), css: EXPANDABLE_CSS }),
};

// ── Resizable + reorderable columns ──

const COLUMN_DRAG_VARIANT: Variant = {
  base: { label: 'Employees', rowId: 'id', resizable: true, reorderable: true },
  columns: [
    { key: 'name', header: 'Name', width: 180 },
    { key: 'department', header: 'Department', width: 150 },
    { key: 'location', header: 'Location', width: 150 },
    { key: 'status', header: 'Status', width: 120 },
    { key: 'score', header: 'Score', type: 'number', width: 110 },
  ],
  data: EMPLOYEES_50.slice(0, 8),
};

export const TailwindColumnResizeReorder: Story = {
  name: 'Tailwind — Resizable + reorderable columns',
  parameters: { tailwind: true },
  args: {
    label: 'Employees',
    rowId: 'id',
    resizable: true,
    reorderable: true,
    sortable: false,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
    wrapperClass: TW.wrapper,
    tableClass: TW.table,
    headerRowClass: TW.headerRow,
    // The drop target is ringed, the dragged column fades.
    headerCellClass: `${TW.headerCell} data-[drag-over=true]:bg-accent-soft data-[drag-over=true]:shadow-[inset_0_0_0_2px_var(--demo-accent)] data-[drag-source=true]:opacity-40`,
    // The resize grip is a line that is there at rest, so touch can find it; it is a focusable
    // separator (the arrow keys resize), ringed inside its own box.
    resizeHandleClass:
      'absolute inset-y-0 end-0 z-1 w-2.5 cursor-col-resize rounded-sm select-none after:absolute after:inset-y-[20%] after:end-px after:w-0.5 after:rounded-[1px] after:bg-line-strong hover:after:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:after:bg-accent active:after:bg-accent motion-safe:after:transition-colors',
    sortButtonClass: TW.sortButton,
    bodyRowClass: TW.bodyRow,
    bodyCellClass: TW.bodyCell,
    // A 12px dotted grip inside a 24px button: the drag handle and the menu trigger in one.
    dragHandleClass:
      'me-1 inline-block size-6 cursor-grab rounded-sm bg-transparent bg-[image:radial-gradient(circle,currentColor_1px,transparent_1.5px)] bg-[length:4px_4px] bg-clip-content bg-origin-content p-1.5 align-middle text-fg-subtle hover:text-fg active:cursor-grabbing aria-expanded:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:transition-colors',
    // The menu opens inside a header cell, so it resets the header's type.
    columnMenuClass:
      'min-w-40 rounded-lg border border-line bg-surface p-1 text-sm font-normal tracking-normal whitespace-normal text-fg normal-case shadow-md',
    columnMenuItemClass:
      'block cursor-pointer rounded-md px-3 py-2 hover:bg-muted focus-visible:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-not-allowed aria-disabled:bg-transparent aria-disabled:text-fg-disabled',
  },
  render: (args) => variantTable(args, COLUMN_DRAG_VARIANT),
};

export const CSSColumnResizeReorder: Story = {
  name: 'CSS — Resizable + reorderable columns',
  // The grip, the handle, its menu and the drag states are in BASE_CSS: nothing to add.
  parameters: { tailwind: false },
  args: {
    label: 'Employees',
    rowId: 'id',
    resizable: true,
    reorderable: true,
    sortable: false,
    filterable: false,
    filterPlaceholder: 'Search…',
    paginate: false,
    pageSize: 10,
    defaultPage: 1,
  },
  render: (args) => styledTable({ el: variantTable(args, COLUMN_DRAG_VARIANT) }),
};
