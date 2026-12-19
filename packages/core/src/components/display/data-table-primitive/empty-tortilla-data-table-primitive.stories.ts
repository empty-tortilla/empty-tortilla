import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { expect, waitFor, within } from 'storybook/test';
import { inTestRunner } from '../../../story-utils';

const USERS = [
  { name: 'Alice Johnson', email: 'alice@example.com', role: 'Admin', status: 'Active' },
  { name: 'Bob Smith', email: 'bob@example.com', role: 'Editor', status: 'Active' },
  { name: 'Carol White', email: 'carol@example.com', role: 'Viewer', status: 'Inactive' },
  { name: 'David Brown', email: 'david@example.com', role: 'Editor', status: 'Active' },
  { name: 'Eve Martinez', email: 'eve@example.com', role: 'Admin', status: 'Active' },
];

/**
 * The slotted table sections, as markup strings. Written straight into a lit template they
 * would sit inside the custom element's tag, where the HTML parser drops `<thead>`, `<tr>`,
 * `<th>` and `<td>` (they are only allowed inside a table) and keeps their bare text. Parsed
 * on their own — which is what `unsafeHTML` does, in a `<template>` — they survive, and the
 * primitive slots real rows into its table.
 */
const headerRow = (cols: string[]) =>
  `<thead slot="header"><tr>${cols.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead>`;
const bodyRows = (rows: string[][]) =>
  `<tbody>${rows.map((r) => `<tr>${r.map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody>`;

const meta: Meta = {
  title: 'Display/DataTablePrimitive',
  component: 'empty-tortilla-data-table-primitive',
  tags: ['autodocs'],
  args: {
    empty: false,
    emptyText: 'No data',
    label: 'Users',
    loading: false,
  },
  argTypes: {
    label: { control: 'text' },
    caption: { control: 'text' },
    loading: { control: 'boolean' },
    empty: { control: 'boolean' },
    outerClass: { control: 'text' },
    wrapperClass: { control: 'text' },
    tableClass: { control: 'text' },
    captionClass: { control: 'text' },
    emptyClass: { control: 'text' },
    loadingClass: { control: 'text' },
    emptyText: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj;

// ── Default ───────────────────────────────────────────────────────────────────

/**
 * Bare by design: the table's own markup with no styles, laid out as the browser's default
 * table.
 */
export const Default: Story = {
  name: 'Default — bare shell',
  args: { label: 'Users' },
  render: (args) => html`
    <empty-tortilla-data-table-primitive
      .label=${args.label ?? 'Users'}
      .caption=${args.caption}
      ?loading=${Boolean(args.loading)}
      ?empty=${Boolean(args.empty)}
      .outerClass=${args.outerClass}
      .wrapperClass=${args.wrapperClass}
      .tableClass=${args.tableClass}
      .captionClass=${args.captionClass}
      .emptyClass=${args.emptyClass}
      .loadingClass=${args.loadingClass}
      .emptyText=${args.emptyText ?? 'No data'}
    >
      ${unsafeHTML(
        headerRow(['Name', 'Email', 'Role', 'Status']) +
          bodyRows(USERS.slice(0, 3).map((u) => [u.name, u.email, u.role, u.status])),
      )}
    </empty-tortilla-data-table-primitive>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('table')).toBeInTheDocument();
    await waitFor(() => expect(canvasElement.textContent).toContain('Alice Johnson'));
  }),
};

// ── Loading State ─────────────────────────────────────────────────────────────

export const Loading: Story = {
  args: { label: 'Users', loading: true },
  render: (args) => html`
    <style>
      .loading-demo [data-part='wrapper'] {
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        font-size: 14px;
      }
      /* The wrapper is a tab stop while the table is wider than it. */
      .loading-demo [data-part='wrapper']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .loading-demo [data-part='table'] {
        width: 100%;
        border-collapse: collapse;
      }
      .loading-demo [data-part='table'] th {
        background: var(--demo-subtle);
        padding: 10px 14px;
        text-align: start;
        font-weight: 600;
        color: var(--demo-fg-muted);
        border-bottom: 1px solid var(--demo-line);
      }
      .loading-demo .dtp-loading {
        padding: 32px;
        text-align: center;
        color: var(--demo-fg-muted);
      }
      .loading-demo .dtp-spin {
        display: inline-block;
        width: 20px;
        height: 20px;
        margin-inline-end: 8px;
        border: 2px solid var(--demo-muted);
        border-top-color: var(--demo-accent);
        border-radius: 50%;
        vertical-align: middle;
      }
      @keyframes dtp-spin {
        to {
          transform: rotate(360deg);
        }
      }
      @media (prefers-reduced-motion: no-preference) {
        .loading-demo .dtp-spin {
          animation: dtp-spin 0.7s linear infinite;
        }
      }
    </style>
    <div class="loading-demo">
      <empty-tortilla-data-table-primitive
        .label=${args.label ?? 'Users'}
        .caption=${args.caption}
        ?loading=${Boolean(args.loading)}
        ?empty=${Boolean(args.empty)}
        .outerClass=${args.outerClass}
        .wrapperClass=${args.wrapperClass}
        .tableClass=${args.tableClass}
        .captionClass=${args.captionClass}
        .emptyClass=${args.emptyClass}
        .loadingClass=${args.loadingClass}
        .emptyText=${args.emptyText ?? 'No data'}
      >
        ${unsafeHTML(headerRow(['Name', 'Email', 'Role']))}
        <div slot="loading" class="dtp-loading">
          <span class="dtp-spin"></span>
          Loading data…
        </div>
      </empty-tortilla-data-table-primitive>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const table = canvasElement.querySelector('empty-tortilla-data-table-primitive')!;
    expect(table).toHaveAttribute('loading');
    expect(canvasElement.querySelector('[data-part="table"]')).toHaveAttribute('aria-busy', 'true');
  }),
};

// ── Empty State ───────────────────────────────────────────────────────────────

export const Empty: Story = {
  args: { label: 'Users', empty: true },
  render: (args) => html`
    <style>
      .empty-demo [data-part='wrapper'] {
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        font-size: 14px;
      }
      /* The wrapper is a tab stop while the table is wider than it. */
      .empty-demo [data-part='wrapper']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .empty-demo [data-part='table'] {
        width: 100%;
        border-collapse: collapse;
      }
      .empty-demo [data-part='table'] th {
        background: var(--demo-subtle);
        padding: 10px 14px;
        text-align: start;
        font-weight: 600;
        color: var(--demo-fg-muted);
        border-bottom: 1px solid var(--demo-line);
      }
      .empty-demo [data-part='empty'] {
        padding: 48px 24px;
        text-align: center;
        color: var(--demo-fg-muted);
        font-size: 14px;
      }
      .empty-demo .dtp-empty {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
      }
      /* The icon is quieter than the sentence; it paints with currentColor. */
      .empty-demo .dtp-empty svg {
        color: var(--demo-fg-subtle);
      }
    </style>
    <div class="empty-demo">
      <empty-tortilla-data-table-primitive
        .label=${args.label ?? 'Users'}
        .caption=${args.caption}
        ?loading=${Boolean(args.loading)}
        ?empty=${Boolean(args.empty)}
        .outerClass=${args.outerClass}
        .wrapperClass=${args.wrapperClass}
        .tableClass=${args.tableClass}
        .captionClass=${args.captionClass}
        .emptyClass=${args.emptyClass}
        .loadingClass=${args.loadingClass}
        .emptyText=${args.emptyText ?? 'No data'}
      >
        ${unsafeHTML(headerRow(['Name', 'Email', 'Role']))}
        <div slot="empty" class="dtp-empty">
          <svg
            width="40"
            height="40"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            aria-hidden="true"
          >
            <path d="M3 7h18M3 12h18M3 17h18" />
          </svg>
          No users found
        </div>
      </empty-tortilla-data-table-primitive>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const emptyEl = canvasElement.querySelector('[data-part="empty"]')!;
    expect(emptyEl).toBeInTheDocument();
    expect(emptyEl.textContent).toContain('No users found');
  }),
};

// ── Tailwind styled ───────────────────────────────────────────────────────────
// Imperatively builds a multi-row table from a fixed dataset via the DOM API
// (mirrors real consumer usage with slotted rows) — the row data/columns are
// each story's fixed content, but every component prop is still bound
// through args (set as JS properties, since this story builds the element
// imperatively rather than via a lit template).

export const TailwindStyled: Story = {
  name: 'Tailwind — Styled',
  parameters: { tailwind: true },
  // The wrapper is a tab stop while the table is wider than it — hence its focus outline.
  args: {
    label: 'Users',
    wrapperClass:
      'rounded-lg border border-line bg-surface shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
    tableClass: 'w-full border-collapse text-start text-sm',
  },
  render: (args) => {
    const el = document.createElement(
      'empty-tortilla-data-table-primitive',
    ) as unknown as HTMLElement & Record<string, unknown>;
    el.label = args.label ?? 'Users';
    el.caption = args.caption;
    el.loading = Boolean(args.loading);
    el.empty = Boolean(args.empty);
    el.emptyText = args.emptyText ?? 'No data';
    el.outerClass = args.outerClass;
    el.wrapperClass =
      args.wrapperClass ??
      'rounded-lg border border-line bg-surface shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
    el.tableClass = args.tableClass ?? 'w-full border-collapse text-start text-sm';
    el.captionClass = args.captionClass;
    el.emptyClass = args.emptyClass;
    el.loadingClass = args.loadingClass;

    // thead
    const thead = document.createElement('thead');
    thead.setAttribute('slot', 'header');
    const hRow = document.createElement('tr');
    hRow.className = 'border-b border-line bg-subtle';
    const headClass = 'py-3 text-start text-xs font-semibold uppercase tracking-wide text-fg-muted';
    [
      { key: 'Name', cls: `ps-6 pe-4 ${headClass}` },
      { key: 'Email', cls: `px-4 ${headClass}` },
      { key: 'Role', cls: `px-4 ${headClass}` },
      { key: 'Status', cls: `ps-4 pe-6 ${headClass}` },
    ].forEach(({ key, cls }) => {
      const th = document.createElement('th');
      th.setAttribute('scope', 'col');
      th.className = cls;
      th.textContent = key;
      hRow.appendChild(th);
    });
    thead.appendChild(hRow);
    el.appendChild(thead);

    // tbody
    const tbody = document.createElement('tbody');
    USERS.forEach((user) => {
      const tr = document.createElement('tr');
      tr.className = 'border-b border-line hover:bg-muted motion-safe:transition-colors';
      const values = [user.name, user.email, user.role, user.status];
      const cellClasses = [
        'ps-6 pe-4 py-3 font-medium',
        'px-4 py-3 text-fg-muted',
        'px-4 py-3',
        'ps-4 pe-6 py-3',
      ];
      values.forEach((val, ci) => {
        const td = document.createElement('td');
        td.className = cellClasses[ci];
        if (ci === 3) {
          const badge = document.createElement('span');
          badge.textContent = val;
          badge.className =
            val === 'Active'
              ? 'inline-flex items-center rounded-full bg-success-soft px-2 py-0.5 text-xs font-medium text-success-fg'
              : 'inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-fg';
          td.appendChild(badge);
        } else {
          td.textContent = val;
        }
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    el.appendChild(tbody);

    // tfoot
    const tfoot = document.createElement('tfoot');
    tfoot.setAttribute('slot', 'footer');
    const fRow = document.createElement('tr');
    const ftd = document.createElement('td');
    ftd.setAttribute('colspan', '4');
    ftd.className = 'bg-subtle px-6 py-2.5 text-xs text-fg-subtle';
    ftd.textContent = `${USERS.length} users`;
    fRow.appendChild(ftd);
    tfoot.appendChild(fRow);
    el.appendChild(tfoot);

    return el;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('table')).toBeInTheDocument();
    expect(canvas.getByText('Alice Johnson')).toBeInTheDocument();
  }),
};

// ── CSS styled ────────────────────────────────────────────────────────────────
// Imperatively-built multi-row table from a fixed dataset — same
// args-bound-via-JS-property pattern as TailwindStyled above.

export const CSSStyled: Story = {
  name: 'CSS — Styled',
  // No Tailwind, so no preflight either: the rules below are the whole design.
  parameters: { tailwind: false },
  args: { label: 'Team members' },
  render: (args) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'css-prim-demo';

    const style = document.createElement('style');
    style.textContent = `
      .css-prim-demo {
        font-size: 14px;
      }
      .css-prim-demo [data-part="wrapper"] {
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      /* The wrapper is a tab stop while the table is wider than it. */
      .css-prim-demo [data-part="wrapper"]:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .css-prim-demo [data-part="table"] {
        width: 100%;
        border-collapse: collapse;
        text-align: start;
      }
      .css-prim-demo [data-part="table"] thead tr {
        background: var(--demo-subtle);
        border-bottom: 1px solid var(--demo-line);
      }
      .css-prim-demo [data-part="table"] th {
        padding: 12px 16px;
        text-align: start;
        font-size: 12px;
        font-weight: 600;
        line-height: 16px;
        letter-spacing: 0.025em;
        text-transform: uppercase;
        color: var(--demo-fg-muted);
      }
      .css-prim-demo [data-part="table"] tbody tr {
        border-bottom: 1px solid var(--demo-line);
      }
      .css-prim-demo [data-part="table"] tbody tr:hover {
        background: var(--demo-muted);
      }
      @media (prefers-reduced-motion: no-preference) {
        .css-prim-demo [data-part="table"] tbody tr {
          transition: background-color 0.15s;
        }
      }
      .css-prim-demo [data-part="table"] td {
        padding: 12px 16px;
        line-height: 20px;
      }
      .css-prim-demo [data-part="table"] :is(th, td):first-child {
        padding-inline-start: 24px;
      }
      .css-prim-demo [data-part="table"] :is(th, td):last-child {
        padding-inline-end: 24px;
      }
      .css-prim-demo [data-part="table"] tbody td:first-child {
        font-weight: 500;
      }
      .css-prim-demo [data-part="table"] tbody td:nth-child(2) {
        color: var(--demo-fg-muted);
      }
      .css-prim-demo [data-part="table"] tfoot td {
        padding: 10px 24px;
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-subtle);
        background: var(--demo-subtle);
      }
      .css-prim-demo .badge {
        display: inline-flex;
        align-items: center;
        padding: 2px 8px;
        border-radius: 9999px;
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
      }
      .css-prim-demo .badge-active {
        background: var(--demo-success-soft);
        color: var(--demo-success-fg);
      }
      .css-prim-demo .badge-inactive {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
    `;
    wrapper.appendChild(style);

    const prim = document.createElement(
      'empty-tortilla-data-table-primitive',
    ) as unknown as HTMLElement & Record<string, unknown>;
    prim.label = args.label ?? 'Team members';
    prim.caption = args.caption;
    prim.loading = Boolean(args.loading);
    prim.empty = Boolean(args.empty);
    prim.emptyText = args.emptyText ?? 'No data';
    prim.outerClass = args.outerClass;
    prim.wrapperClass = args.wrapperClass;
    prim.tableClass = args.tableClass;
    prim.captionClass = args.captionClass;
    prim.emptyClass = args.emptyClass;
    prim.loadingClass = args.loadingClass;

    const thead = document.createElement('thead');
    thead.setAttribute('slot', 'header');
    const hRow = document.createElement('tr');
    ['Name', 'Email', 'Role', 'Status'].forEach((col) => {
      const th = document.createElement('th');
      th.setAttribute('scope', 'col');
      th.textContent = col;
      hRow.appendChild(th);
    });
    thead.appendChild(hRow);
    prim.appendChild(thead);

    const tbody = document.createElement('tbody');
    USERS.forEach((user) => {
      const tr = document.createElement('tr');
      [user.name, user.email, user.role].forEach((val) => {
        const td = document.createElement('td');
        td.textContent = val;
        tr.appendChild(td);
      });
      const statusTd = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = `badge ${user.status === 'Active' ? 'badge-active' : 'badge-inactive'}`;
      badge.textContent = user.status;
      statusTd.appendChild(badge);
      tr.appendChild(statusTd);
      tbody.appendChild(tr);
    });
    prim.appendChild(tbody);

    const tfoot = document.createElement('tfoot');
    tfoot.setAttribute('slot', 'footer');
    const fRow = document.createElement('tr');
    const ftd = document.createElement('td');
    ftd.setAttribute('colspan', '4');
    ftd.textContent = `${USERS.length} users`;
    fRow.appendChild(ftd);
    tfoot.appendChild(fRow);
    prim.appendChild(tfoot);

    wrapper.appendChild(prim);
    return wrapper;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('table')).toBeInTheDocument();
    expect(canvas.getByText('Alice Johnson')).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="wrapper"]')).toBeInTheDocument();
  }),
};

// ── Integration Pattern ───────────────────────────────────────────────────────
// Illustrates a fixed TanStack Table integration snippet — code sample stays
// fixed (that's the point), but the primitive's own props are still bound.

export const IntegrationPattern: Story = {
  name: 'Integration — TanStack Table pattern',
  args: { label: 'Users (simulated TanStack output)' },
  render: (args) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'integration-demo';

    const style = document.createElement('style');
    style.textContent = `
      .integration-demo {
        font-size: 14px;
      }
      .integration-demo [data-empty-tortilla-component-name="code-block"] {
        margin-bottom: 20px;
        overflow: hidden;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-subtle);
      }
      .integration-demo [data-part="pre"] {
        padding: 16px 20px;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono',
          'Courier New', monospace;
        font-size: 12px;
        line-height: 1.7;
      }
      .integration-demo [data-part="code"] {
        font: inherit;
      }
      /* Inside the block: its box clips, so an outset ring would be cut off. */
      .integration-demo [data-part="pre"]:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: -2px;
      }
      .integration-demo [data-part="wrapper"] {
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
      }
      /* The wrapper is a tab stop while the table is wider than it. */
      .integration-demo [data-part="wrapper"]:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .integration-demo [data-part="table"] {
        width: 100%;
        border-collapse: collapse;
      }
      .integration-demo [data-part="table"] th {
        background: var(--demo-subtle);
        padding: 10px 14px;
        text-align: start;
        font-weight: 600;
        font-size: 12px;
        color: var(--demo-fg-muted);
        border-bottom: 1px solid var(--demo-line);
      }
      .integration-demo [data-part="table"] td {
        padding: 10px 14px;
        border-bottom: 1px solid var(--demo-line);
      }
      .integration-demo [data-part="table"] tbody tr:last-child td { border-bottom: none; }
    `;
    wrapper.appendChild(style);

    // The sample is the library's own code block rather than a bare <code>: it scrolls on a
    // narrow screen, and the component is what keeps that scroll reachable from the keyboard.
    const code = document.createElement('empty-tortilla-code-block') as unknown as HTMLElement &
      Record<string, unknown>;
    code.language = 'tsx';
    code.label = 'TanStack Table integration';
    code.code =
      `// React + TanStack Table integration\n` +
      `const table = useReactTable({ data, columns, getCoreRowModel: getCoreRowModel() });\n\n` +
      `<EmptyTortillaDataTablePrimitive label="Users">\n` +
      `  <thead slot="header">\n` +
      `    {table.getHeaderGroups().map(hg => (\n` +
      `      <tr key={hg.id}>\n` +
      `        {hg.headers.map(h => <th key={h.id} scope="col">{...}</th>)}\n` +
      `      </tr>\n` +
      `    ))}\n` +
      `  </thead>\n` +
      `  <tbody>\n` +
      `    {table.getRowModel().rows.map(row => (\n` +
      `      <tr key={row.id}>\n` +
      `        {row.getVisibleCells().map(cell => <td key={cell.id}>{...}</td>)}\n` +
      `      </tr>\n` +
      `    ))}\n` +
      `  </tbody>\n` +
      `</EmptyTortillaDataTablePrimitive>`;
    wrapper.appendChild(code);

    const prim = document.createElement(
      'empty-tortilla-data-table-primitive',
    ) as unknown as HTMLElement & Record<string, unknown>;
    prim.label = args.label ?? 'Users (simulated TanStack output)';
    prim.caption = args.caption;
    prim.loading = Boolean(args.loading);
    prim.empty = Boolean(args.empty);
    prim.emptyText = args.emptyText ?? 'No data';
    prim.outerClass = args.outerClass;
    prim.wrapperClass = args.wrapperClass;
    prim.tableClass = args.tableClass;
    prim.captionClass = args.captionClass;
    prim.emptyClass = args.emptyClass;
    prim.loadingClass = args.loadingClass;

    const thead = document.createElement('thead');
    thead.setAttribute('slot', 'header');
    const hRow = document.createElement('tr');
    ['name', 'email', 'role'].forEach((col) => {
      const th = document.createElement('th');
      th.setAttribute('scope', 'col');
      th.textContent = col;
      hRow.appendChild(th);
    });
    thead.appendChild(hRow);
    prim.appendChild(thead);

    const tbody = document.createElement('tbody');
    USERS.slice(0, 3).forEach((user) => {
      const tr = document.createElement('tr');
      [user.name, user.email, user.role].forEach((val) => {
        const td = document.createElement('td');
        td.textContent = val;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    prim.appendChild(tbody);

    wrapper.appendChild(prim);
    return wrapper;
  },
  play: inTestRunner(async ({ canvasElement }) => {
    expect(canvasElement.querySelector('[data-part="table"]')).toBeInTheDocument();
    expect(canvasElement.querySelector('[data-part="wrapper"]')).toBeInTheDocument();
  }),
};

// ── Styled pairs: states and scrolling ───────────────────────────────────────
// The primitive's two other layouts. The `loading` and `empty` states render parts of their
// own (an overlay inside the scroll wrapper, a block under the header), and a table taller
// than its wrapper turns the wrapper into a focusable, named region with a caption above a
// sticky header. Each pair dresses one of them in the same design as the styled pair above.

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

const INVOICE_COLUMNS = ['Invoice', 'Customer', 'Amount', 'Status'];
const INVOICES = [
  { id: 'INV-1041', customer: 'Northwind Traders', amount: 1280, status: 'Paid' },
  { id: 'INV-1042', customer: 'Globex Corporation', amount: 342.5, status: 'Due' },
  { id: 'INV-1043', customer: 'Initech', amount: 7600, status: 'Overdue' },
  { id: 'INV-1044', customer: 'Umbrella Health', amount: 915, status: 'Paid' },
  { id: 'INV-1045', customer: 'Stark Logistics', amount: 2140.75, status: 'Due' },
  { id: 'INV-1046', customer: 'Wayne Foods', amount: 480, status: 'Paid' },
  { id: 'INV-1047', customer: 'Acme Studio', amount: 1999, status: 'Paid' },
  { id: 'INV-1048', customer: 'Hooli', amount: 6250, status: 'Overdue' },
  { id: 'INV-1049', customer: 'Vandelay Imports', amount: 730.2, status: 'Due' },
  { id: 'INV-1050', customer: 'Soylent Labs', amount: 1120, status: 'Paid' },
  { id: 'INV-1051', customer: 'Cyberdyne', amount: 4300, status: 'Paid' },
  { id: 'INV-1052', customer: 'Tyrell Design', amount: 860, status: 'Due' },
];
const INVOICE_TOTAL = INVOICES.reduce((sum, inv) => sum + inv.amount, 0);

/** The amount column reads right to left in digits: it aligns to the end, header included. */
const AMOUNT = 2;

/**
 * Header and body markup as strings, for `unsafeHTML` (see `headerRow` above). `tw` carries the
 * Tailwind story's classes; the CSS stories pass none and style the same elements by selector.
 */
type InvoiceClasses = {
  headRow: string;
  head: (i: number) => string;
  row: string;
  cell: (i: number) => string;
  badge: (status: string) => string;
};
const cls = (c?: string) => (c ? ` class="${c}"` : '');
const invoiceHead = (tw?: InvoiceClasses) =>
  `<thead slot="header"><tr${cls(tw?.headRow)}>${INVOICE_COLUMNS.map(
    (c, i) => `<th scope="col"${cls(tw?.head(i) ?? (i === AMOUNT ? 'num' : ''))}>${c}</th>`,
  ).join('')}</tr></thead>`;
const invoiceBody = (tw?: InvoiceClasses) =>
  `<tbody>${INVOICES.map(
    (inv) =>
      `<tr${cls(tw?.row)}>` +
      [inv.id, inv.customer, money.format(inv.amount)]
        .map((v, i) => `<td${cls(tw?.cell(i) ?? (i === AMOUNT ? 'num' : ''))}>${v}</td>`)
        .join('') +
      `<td${cls(tw?.cell(3))}><span class="${
        tw?.badge(inv.status) ?? `badge badge-${inv.status.toLowerCase()}`
      }">${inv.status}</span></td></tr>`,
  ).join('')}</tbody>`;
/** Placeholder rows under the loading overlay: bars, hidden from assistive tech. */
const SKELETON_WIDTHS = ['w-16', 'w-32', 'w-14', 'w-12'];
const skeletonBody = (tw: boolean) =>
  `<tbody>${[0, 1, 2]
    .map(
      () =>
        `<tr${cls(tw ? 'border-b border-line last:border-0' : '')}>${SKELETON_WIDTHS.map(
          (w, i) =>
            `<td${cls(tw ? `px-4 py-3.5 first:ps-6 last:pe-6${i === AMOUNT ? ' text-end' : ''}` : i === AMOUNT ? 'num' : '')}><span aria-hidden="true" class="${
              tw
                ? `inline-block h-3 ${w} rounded-sm bg-muted align-middle motion-safe:animate-pulse`
                : `skeleton skeleton-${i}`
            }"></span></td>`,
        ).join('')}</tr>`,
    )
    .join('')}</tbody>`;

/** One primitive, every prop bound through args — the shared render of the pairs below. */
const invoiceTable = (args: Record<string, any>, content: string, slotted: unknown = '') => html`
  <empty-tortilla-data-table-primitive
    .label=${args.label ?? 'Invoices'}
    .caption=${args.caption}
    ?loading=${Boolean(args.loading)}
    ?empty=${Boolean(args.empty)}
    .outerClass=${args.outerClass}
    .wrapperClass=${args.wrapperClass}
    .tableClass=${args.tableClass}
    .captionClass=${args.captionClass}
    .emptyClass=${args.emptyClass}
    .loadingClass=${args.loadingClass}
    .emptyText=${args.emptyText ?? 'No invoices'}
    >${unsafeHTML(content)}${slotted}</empty-tortilla-data-table-primitive
  >
`;

const TW_INVOICE: InvoiceClasses = {
  headRow: 'border-b border-line bg-subtle',
  head: (i) =>
    `px-4 py-3 text-xs font-semibold uppercase tracking-wide text-fg-muted first:ps-6 last:pe-6 ${i === AMOUNT ? 'text-end' : 'text-start'}`,
  row: 'border-b border-line last:border-0 hover:bg-muted motion-safe:transition-colors',
  cell: (i) =>
    [
      'px-4 py-3 first:ps-6 last:pe-6',
      i === 0 && 'font-medium',
      i === 1 && 'text-fg-muted',
      i === AMOUNT && 'text-end tabular-nums',
    ]
      .filter(Boolean)
      .join(' '),
  badge: (status) =>
    `inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
      status === 'Paid'
        ? 'bg-success-soft text-success-fg'
        : status === 'Overdue'
          ? 'bg-danger-soft text-danger-fg'
          : 'bg-muted text-fg'
    }`,
};

const TW_STATES = {
  wrapper:
    'rounded-lg border border-line bg-surface shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  table: 'w-full border-collapse text-sm',
  // Over the placeholder rows, not instead of them: the table keeps its shape while it loads.
  loading: 'absolute inset-0 grid place-items-center',
  empty: 'px-6 py-12 text-center',
};

export const TailwindStates: Story = {
  name: 'Tailwind — Loading and empty',
  parameters: { tailwind: true },
  // `loading` drives the first table and `empty` the second: one control per state shown.
  args: {
    label: 'Invoices',
    loading: true,
    empty: true,
    emptyText: 'No invoices',
    wrapperClass: TW_STATES.wrapper,
    tableClass: TW_STATES.table,
    loadingClass: TW_STATES.loading,
    emptyClass: TW_STATES.empty,
  },
  render: (args) => html`
    <div class="grid max-w-3xl gap-6">
      <section class="min-w-0">
        <p class="mb-2 text-xs font-medium uppercase tracking-wide text-fg-subtle">While loading</p>
        ${invoiceTable(
          { ...args, empty: false },
          invoiceHead(TW_INVOICE) + skeletonBody(true),
          html`<div
            slot="loading"
            role="status"
            class="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-fg-muted shadow-sm"
          >
            <span
              aria-hidden="true"
              class="size-4 rounded-full border-2 border-muted border-t-accent motion-safe:animate-spin"
            ></span>
            Loading invoices…
          </div>`,
        )}
      </section>
      <section class="min-w-0">
        <p class="mb-2 text-xs font-medium uppercase tracking-wide text-fg-subtle">With no rows</p>
        ${invoiceTable(
          { ...args, loading: false },
          invoiceHead(TW_INVOICE),
          html`<div slot="empty" class="flex flex-col items-center gap-1">
            <svg
              class="mb-1 size-8 text-fg-subtle"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              aria-hidden="true"
            >
              <path d="M6 3h9l3 3v15H6z M9 9h6 M9 13h6 M9 17h3" />
            </svg>
            <p class="m-0 text-sm font-medium text-fg">No archived invoices</p>
            <p class="m-0 text-sm text-fg-muted">Invoices you archive show up here.</p>
          </div>`,
        )}
      </section>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const [loading, empty] = canvasElement.querySelectorAll('[data-part="table"]');
    expect(loading).toHaveAttribute('aria-busy', 'true');
    expect(empty).not.toHaveAttribute('aria-busy');
    expect(within(canvasElement).getByRole('status')).toHaveTextContent('Loading invoices');
    expect(canvasElement.querySelector('[data-part="empty"]')).toHaveTextContent(
      'No archived invoices',
    );
  }),
};

export const CSSStates: Story = {
  name: 'CSS — Loading and empty',
  parameters: { tailwind: false },
  args: { label: 'Invoices', loading: true, empty: true, emptyText: 'No invoices' },
  render: (args) => html`
    <style>
      .dtp-states {
        display: grid;
        gap: 24px;
        max-width: 48rem;
        font-size: 14px;
        line-height: 20px;
      }
      .dtp-states p {
        margin: 0;
      }
      /* A grid item is as wide as its content by default; at 0 the wide table scrolls
         inside its wrapper instead of pushing the page sideways. */
      .dtp-states section {
        min-width: 0;
      }
      .dtp-states .state-label {
        margin-block-end: 8px;
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
        letter-spacing: 0.025em;
        text-transform: uppercase;
        color: var(--demo-fg-subtle);
      }
      .dtp-states [data-part='wrapper'] {
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      /* The wrapper is a tab stop while the table is wider than it. */
      .dtp-states [data-part='wrapper']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .dtp-states [data-part='table'] {
        width: 100%;
        border-collapse: collapse;
      }
      .dtp-states thead tr {
        background: var(--demo-subtle);
        border-bottom: 1px solid var(--demo-line);
      }
      .dtp-states th {
        padding: 12px 16px;
        text-align: start;
        font-size: 12px;
        font-weight: 600;
        line-height: 16px;
        letter-spacing: 0.025em;
        text-transform: uppercase;
        color: var(--demo-fg-muted);
      }
      .dtp-states td {
        padding: 14px 16px;
      }
      .dtp-states tbody tr {
        border-bottom: 1px solid var(--demo-line);
      }
      .dtp-states tbody tr:last-child {
        border-bottom: 0;
      }
      .dtp-states :is(th, td):first-child {
        padding-inline-start: 24px;
      }
      .dtp-states :is(th, td):last-child {
        padding-inline-end: 24px;
      }
      .dtp-states .num {
        text-align: end;
      }
      .dtp-states .skeleton {
        display: inline-block;
        height: 12px;
        border-radius: var(--demo-radius-sm);
        background: var(--demo-muted);
        vertical-align: middle;
      }
      .dtp-states .skeleton-0 {
        width: 64px;
      }
      .dtp-states .skeleton-1 {
        width: 128px;
      }
      .dtp-states .skeleton-2 {
        width: 56px;
      }
      .dtp-states .skeleton-3 {
        width: 48px;
      }
      /* Over the placeholder rows, not instead of them: the table keeps its shape. */
      .dtp-states [data-part='loading'] {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
      }
      .dtp-states .loading-pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 12px;
        border: 1px solid var(--demo-line);
        border-radius: 9999px;
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
        color: var(--demo-fg-muted);
      }
      .dtp-states .spinner {
        box-sizing: border-box;
        width: 16px;
        height: 16px;
        border: 2px solid var(--demo-muted);
        border-top-color: var(--demo-accent);
        border-radius: 9999px;
      }
      @keyframes dtp-states-spin {
        to {
          transform: rotate(360deg);
        }
      }
      @keyframes dtp-states-pulse {
        50% {
          opacity: 0.5;
        }
      }
      @media (prefers-reduced-motion: no-preference) {
        .dtp-states .spinner {
          animation: dtp-states-spin 1s linear infinite;
        }
        .dtp-states .skeleton {
          animation: dtp-states-pulse 2s ease-in-out infinite;
        }
      }
      .dtp-states [data-part='empty'] {
        padding: 48px 24px;
        text-align: center;
      }
      .dtp-states .empty-body {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
      }
      .dtp-states .empty-body svg {
        width: 32px;
        height: 32px;
        margin-block-end: 4px;
        color: var(--demo-fg-subtle);
      }
      .dtp-states .empty-title {
        font-weight: 500;
      }
      .dtp-states .empty-hint {
        color: var(--demo-fg-muted);
      }
    </style>
    <div class="dtp-states">
      <section>
        <p class="state-label">While loading</p>
        ${invoiceTable(
          { ...args, empty: false },
          invoiceHead() + skeletonBody(false),
          html`<div slot="loading" role="status" class="loading-pill">
            <span aria-hidden="true" class="spinner"></span>
            Loading invoices…
          </div>`,
        )}
      </section>
      <section>
        <p class="state-label">With no rows</p>
        ${invoiceTable(
          { ...args, loading: false },
          invoiceHead(),
          html`<div slot="empty" class="empty-body">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              aria-hidden="true"
            >
              <path d="M6 3h9l3 3v15H6z M9 9h6 M9 13h6 M9 17h3" />
            </svg>
            <p class="empty-title">No archived invoices</p>
            <p class="empty-hint">Invoices you archive show up here.</p>
          </div>`,
        )}
      </section>
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const overlay = canvasElement.querySelector<HTMLElement>('[data-part="loading"]')!;
    expect(getComputedStyle(overlay).position).toBe('absolute');
    expect(canvasElement.querySelector('[data-part="empty"]')).toHaveTextContent(
      'No archived invoices',
    );
  }),
};

// The caption scrolls away with the rows; the header sticks. Borders do not travel with a
// sticky cell under border-collapse, so the header's rule is an inset shadow instead.
const TW_SCROLL = {
  wrapper:
    'max-h-72 max-w-3xl rounded-lg border border-line bg-surface shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  table: 'w-full border-collapse text-sm',
  caption: 'px-6 pb-3 pt-4 text-start text-sm font-semibold text-fg',
};
const TW_SCROLL_INVOICE: InvoiceClasses = {
  ...TW_INVOICE,
  headRow: '',
  head: (i) =>
    `${TW_INVOICE.head(i)} sticky top-0 z-10 bg-subtle shadow-[inset_0_-1px_0_var(--demo-line)]`,
};

export const TailwindScrolling: Story = {
  name: 'Tailwind — Scrolling with caption',
  parameters: { tailwind: true },
  args: {
    label: 'Invoices',
    caption: 'Q3 invoices',
    wrapperClass: TW_SCROLL.wrapper,
    tableClass: TW_SCROLL.table,
    captionClass: TW_SCROLL.caption,
  },
  render: (args) =>
    invoiceTable(
      args,
      invoiceHead(TW_SCROLL_INVOICE) +
        invoiceBody(TW_SCROLL_INVOICE) +
        `<tfoot slot="footer"><tr><td colspan="4" class="sticky bottom-0 bg-subtle px-6 py-2.5 text-xs text-fg-muted shadow-[inset_0_1px_0_var(--demo-line)]">${INVOICES.length.toLocaleString('en-US')} invoices · ${money.format(INVOICE_TOTAL)} total</td></tr></tfoot>`,
    ),
  play: inTestRunner(async ({ canvasElement }) => {
    const wrapper = canvasElement.querySelector<HTMLElement>('[data-part="wrapper"]')!;
    // Taller than its box: a named, focusable region a keyboard can scroll.
    await waitFor(() => expect(wrapper).toHaveAttribute('tabindex', '0'));
    expect(wrapper).toHaveAttribute('role', 'region');
    expect(canvasElement.querySelector('[data-part="caption"]')).toHaveTextContent('Q3 invoices');
  }),
};

export const CSSScrolling: Story = {
  name: 'CSS — Scrolling with caption',
  parameters: { tailwind: false },
  args: { label: 'Invoices', caption: 'Q3 invoices' },
  render: (args) => html`
    <style>
      .dtp-scroll {
        font-size: 14px;
        line-height: 20px;
      }
      .dtp-scroll [data-part='wrapper'] {
        box-sizing: border-box;
        max-width: 48rem;
        max-height: 288px;
        border: 1px solid var(--demo-line);
        border-radius: var(--demo-radius-lg);
        background: var(--demo-surface);
        box-shadow: var(--demo-shadow-sm);
      }
      /* Taller than its box, the wrapper is a named region and a tab stop. */
      .dtp-scroll [data-part='wrapper']:focus-visible {
        outline: 2px solid var(--demo-ring);
        outline-offset: 2px;
      }
      .dtp-scroll [data-part='table'] {
        width: 100%;
        border-collapse: collapse;
      }
      .dtp-scroll [data-part='caption'] {
        padding: 16px 24px 12px;
        text-align: start;
        font-weight: 600;
      }
      /* Borders do not travel with a sticky cell under border-collapse: an inset shadow does. */
      .dtp-scroll th {
        position: sticky;
        top: 0;
        z-index: 10;
        padding: 12px 16px;
        background: var(--demo-subtle);
        box-shadow: inset 0 -1px 0 var(--demo-line);
        text-align: start;
        font-size: 12px;
        font-weight: 600;
        line-height: 16px;
        letter-spacing: 0.025em;
        text-transform: uppercase;
        color: var(--demo-fg-muted);
      }
      .dtp-scroll tbody tr {
        border-bottom: 1px solid var(--demo-line);
      }
      .dtp-scroll tbody tr:last-child {
        border-bottom: 0;
      }
      .dtp-scroll tbody tr:hover {
        background: var(--demo-muted);
      }
      @media (prefers-reduced-motion: no-preference) {
        .dtp-scroll tbody tr {
          transition: background-color 0.15s;
        }
      }
      .dtp-scroll td {
        padding: 12px 16px;
      }
      .dtp-scroll :is(th, td):first-child {
        padding-inline-start: 24px;
      }
      .dtp-scroll :is(th, td):last-child {
        padding-inline-end: 24px;
      }
      .dtp-scroll tbody td:first-child {
        font-weight: 500;
      }
      .dtp-scroll tbody td:nth-child(2) {
        color: var(--demo-fg-muted);
      }
      .dtp-scroll .num {
        text-align: end;
        font-variant-numeric: tabular-nums;
      }
      .dtp-scroll tfoot td {
        position: sticky;
        bottom: 0;
        padding: 10px 24px;
        background: var(--demo-subtle);
        box-shadow: inset 0 1px 0 var(--demo-line);
        font-size: 12px;
        line-height: 16px;
        color: var(--demo-fg-muted);
      }
      .dtp-scroll .badge {
        display: inline-flex;
        align-items: center;
        padding: 2px 8px;
        border-radius: 9999px;
        font-size: 12px;
        font-weight: 500;
        line-height: 16px;
      }
      .dtp-scroll .badge-paid {
        background: var(--demo-success-soft);
        color: var(--demo-success-fg);
      }
      .dtp-scroll .badge-due {
        background: var(--demo-muted);
        color: var(--demo-fg);
      }
      .dtp-scroll .badge-overdue {
        background: var(--demo-danger-soft);
        color: var(--demo-danger-fg);
      }
    </style>
    <div class="dtp-scroll">
      ${invoiceTable(
        args,
        invoiceHead() +
          invoiceBody() +
          `<tfoot slot="footer"><tr><td colspan="4">${INVOICES.length.toLocaleString('en-US')} invoices · ${money.format(INVOICE_TOTAL)} total</td></tr></tfoot>`,
      )}
    </div>
  `,
  play: inTestRunner(async ({ canvasElement }) => {
    const wrapper = canvasElement.querySelector<HTMLElement>('[data-part="wrapper"]')!;
    await waitFor(() => expect(wrapper).toHaveAttribute('tabindex', '0'));
    expect(getComputedStyle(canvasElement.querySelector('th')!).position).toBe('sticky');
  }),
};
