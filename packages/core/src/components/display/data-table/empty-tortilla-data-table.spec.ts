import { newSpecPage, type SpecPage } from '@stencil/core/testing';
import { axe } from '../../../test-utils/axe';
import { EmptyTortillaDataTable } from './empty-tortilla-data-table';
import { EmptyTortillaDataTableColumn } from './empty-tortilla-data-table-column';
import { EmptyTortillaDataTablePrimitive } from '../data-table-primitive/empty-tortilla-data-table-primitive';

import { EmptyTortillaDropdownMenu } from '../../overlay/dropdown-menu/dropdown-menu';
import { EmptyTortillaPopover } from '../../overlay/popover/popover';
import { EmptyTortillaMenu } from '../../navigation/menu/menu';
import { EmptyTortillaMenuItem } from '../../navigation/menu/menu-item';

const COMPONENTS = [
  EmptyTortillaDataTable,
  EmptyTortillaDataTableColumn,
  EmptyTortillaDataTablePrimitive,
  EmptyTortillaDropdownMenu,
  EmptyTortillaPopover,
  EmptyTortillaMenu,
  EmptyTortillaMenuItem,
];

describe('empty-tortilla-data-table', () => {
  describe('rendering', () => {
    it('renders the underlying data-table-primitive', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="Users"></empty-tortilla-data-table>`,
      });
      expect(page.root!.querySelector('empty-tortilla-data-table-primitive')).not.toBeNull();
    });

    it('renders a table element inside the primitive', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="Users"></empty-tortilla-data-table>`,
      });
      expect(page.root!.querySelector('[data-part="table"]')).not.toBeNull();
    });
  });

  describe('columns prop', () => {
    it('renders correct number of header cells from columns prop', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="Users"></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [
        { key: 'name', header: 'Name' },
        { key: 'role', header: 'Role' },
        { key: 'email', header: 'Email' },
      ];
      await page.waitForChanges();
      const headers = page.root!.querySelectorAll('[data-part="header-cell"]');
      expect(headers.length).toBe(3);
    });

    it('renders column header text from header prop', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="Users"></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [{ key: 'name', header: 'Full Name' }];
      await page.waitForChanges();
      const th = page.root!.querySelector('[data-part="header-cell"]')!;
      expect(th.textContent).toContain('Full Name');
    });

    it('falls back to key as header when header prop is absent', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="Users"></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [{ key: 'email' }];
      await page.waitForChanges();
      const th = page.root!.querySelector('[data-part="header-cell"]')!;
      expect(th.textContent).toContain('email');
    });

    it('skips hidden columns', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="Users"></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [
        { key: 'name', header: 'Name' },
        { key: 'secret', header: 'Secret', hidden: true },
      ];
      await page.waitForChanges();
      const headers = page.root!.querySelectorAll('[data-part="header-cell"]');
      expect(headers.length).toBe(1);
    });
  });

  describe('data rendering', () => {
    it('renders correct number of body rows', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="Users"></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [{ key: 'name', header: 'Name' }];
      (page.root as any).data = [{ name: 'Alice' }, { name: 'Bob' }, { name: 'Carol' }];
      await page.waitForChanges();
      const rows = page.root!.querySelectorAll('[data-part="body-row"]');
      expect(rows.length).toBe(3);
    });

    it('renders cell values from data rows', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="Users"></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [
        { key: 'name', header: 'Name' },
        { key: 'role', header: 'Role' },
      ];
      (page.root as any).data = [{ name: 'Alice', role: 'Admin' }];
      await page.waitForChanges();
      const cells = page.root!.querySelectorAll('[data-part="body-cell"]');
      expect(cells[0].textContent).toContain('Alice');
      expect(cells[1].textContent).toContain('Admin');
    });

    it('uses rowId prop for data-row-id attribute', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="Users" row-id="id"></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [{ key: 'name', header: 'Name' }];
      (page.root as any).data = [{ id: 'u1', name: 'Alice' }];
      await page.waitForChanges();
      const row = page.root!.querySelector('[data-part="body-row"]')!;
      expect(row.getAttribute('data-row-id')).toBe('u1');
    });

    it('falls back to row index as data-row-id when rowId is not set', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="Users"></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [{ key: 'name', header: 'Name' }];
      (page.root as any).data = [{ name: 'Alice' }];
      await page.waitForChanges();
      const row = page.root!.querySelector('[data-part="body-row"]')!;
      expect(row.getAttribute('data-row-id')).toBe('0');
    });

    it('shows empty state when data is empty', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="Users"></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [{ key: 'name', header: 'Name' }];
      (page.root as any).data = [];
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="empty"]')).not.toBeNull();
    });

    it('forwards an empty slot through to the inner data-table-primitive', async () => {
      // Nested slot forwarding across two Stencil components — same proven pattern
      // as alert-dialog wrapping dialog: a bare <slot name="empty" />
      // marker (no slot="..." on itself) in data-table's own render relocates
      // data-table's consumer content into that position, retaining its own
      // slot="empty" attribute, which the primitive's independent relocation pass
      // then picks up and places inside its own [data-part="empty"].
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="Users"><span slot="empty">Nothing here</span></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [{ key: 'name', header: 'Name' }];
      (page.root as any).data = [];
      await page.waitForChanges();
      const emptyPart = page.root!.querySelector(
        'empty-tortilla-data-table-primitive [data-part="empty"]',
      )!;
      expect(emptyPart.textContent).toContain('Nothing here');
    });

    it('formats boolean cells with Yes/No', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="T"></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [{ key: 'active', header: 'Active', type: 'boolean' }];
      (page.root as any).data = [{ active: true }, { active: false }];
      await page.waitForChanges();
      const cells = page.root!.querySelectorAll('[data-part="body-cell"]');
      expect(cells[0].textContent).toContain('Yes');
      expect(cells[1].textContent).toContain('No');
    });
  });

  describe('class props', () => {
    it('applies headerCellClass to header cells', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="T" header-cell-class="bold"></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [{ key: 'name', header: 'Name' }];
      (page.root as any).data = [{ name: 'Alice' }];
      await page.waitForChanges();
      const th = page.root!.querySelector('[data-part="header-cell"]')!;
      expect(th.classList.contains('bold')).toBe(true);
    });

    it('applies bodyRowClass to body rows', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="T" body-row-class="stripe"></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [{ key: 'name', header: 'Name' }];
      (page.root as any).data = [{ name: 'Alice' }];
      await page.waitForChanges();
      const tr = page.root!.querySelector('[data-part="body-row"]')!;
      expect(tr.classList.contains('stripe')).toBe(true);
    });
  });

  describe('accessibility', () => {
    it('passes axe audit — with data', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="Users"></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [
        { key: 'name', header: 'Name' },
        { key: 'role', header: 'Role' },
      ];
      (page.root as any).data = [{ name: 'Alice', role: 'Admin' }];
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });

    it('passes axe audit — empty state', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="Users"></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [{ key: 'name', header: 'Name' }];
      (page.root as any).data = [];
      await page.waitForChanges();
      const results = await axe(`<main>${page.root!.outerHTML}</main>`);
      expect(results).toHaveNoViolations();
    });
  });

  describe('column reorder — keyboard', () => {
    const makeReorderable = async (attrs = '') => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="Users" reorderable ${attrs}></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [
        { key: 'name', header: 'Name' },
        { key: 'role', header: 'Role' },
        { key: 'email', header: 'Email' },
      ];
      await page.waitForChanges();
      return page;
    };

    // The header cell's raw textContent now also contains its (hidden) reorder menu, so read
    // the explicit label instead — which is the same string a screen reader announces.
    const order = (page: any) =>
      Array.from(page.root!.querySelectorAll('[data-part="header-cell"]')).map((el: any) =>
        el.getAttribute('aria-label'),
      );

    const handles = (page: SpecPage) =>
      Array.from(page.root!.querySelectorAll<HTMLElement>('[data-part="drag-handle"]'));

    const key = (page: any, el: HTMLElement, k: string) => {
      let prevented = false;
      (page.rootInstance as any)._handleHandleKeyDown(
        { key: k, preventDefault: () => (prevented = true) } as unknown as KeyboardEvent,
        el.getAttribute('data-col'),
      );
      return prevented;
    };

    it('renders the handle as a real focusable button, not an aria-hidden span', async () => {
      const page = await makeReorderable();
      const handle = handles(page)[0]!;
      // It used to be <span aria-hidden draggable>, which is unreachable by keyboard and
      // invisible to assistive tech — a WCAG 2.1.1 failure that every axe gate passed.
      expect(handle.tagName.toLowerCase()).toBe('button');
      expect(handle.getAttribute('type')).toBe('button');
      expect(handle.hasAttribute('aria-hidden')).toBe(false);
      expect(handle.getAttribute('aria-label')).toBe('Reorder Name');
    });

    it("keeps the named handle out of the column header's accessible name", async () => {
      const page = await makeReorderable();
      const th = page.root!.querySelector('[data-part="header-cell"]')!;
      // Without the explicit label the column would announce as "Reorder Name Name" — the old
      // aria-hidden span kept itself out of that computation, a focusable control cannot.
      expect(th.getAttribute('aria-label')).toBe('Name');
    });

    it('moves a column with the inline arrow keys', async () => {
      const page = await makeReorderable();
      expect(order(page)).toEqual(['Name', 'Role', 'Email']);
      expect(key(page, handles(page)[0]!, 'ArrowRight')).toBe(true);
      await page.waitForChanges();
      expect(order(page)).toEqual(['Role', 'Name', 'Email']);
      key(page, handles(page)[1]!, 'ArrowLeft');
      await page.waitForChanges();
      expect(order(page)).toEqual(['Name', 'Role', 'Email']);
    });

    it('Alt/Ctrl/Meta + arrows on a handle neither move the column nor prevent the default', async () => {
      const page = await makeReorderable();
      const press = (init: Partial<KeyboardEvent>) => {
        let prevented = false;
        (page.rootInstance as any)._handleHandleKeyDown(
          { ...init, preventDefault: () => (prevented = true) } as KeyboardEvent,
          'name',
        );
        return prevented;
      };
      expect(press({ key: 'ArrowRight', altKey: true })).toBe(false);
      expect(press({ key: 'ArrowRight', ctrlKey: true })).toBe(false);
      expect(press({ key: 'ArrowLeft', metaKey: true })).toBe(false);
      expect(press({ key: 'End', altKey: true })).toBe(false);
      await page.waitForChanges();
      expect(order(page)).toEqual(['Name', 'Role', 'Email']);
    });

    it('jumps to either end with Home and End', async () => {
      const page = await makeReorderable();
      key(page, handles(page)[0]!, 'End');
      await page.waitForChanges();
      expect(order(page)).toEqual(['Role', 'Email', 'Name']);
      key(page, handles(page)[2]!, 'Home');
      await page.waitForChanges();
      expect(order(page)).toEqual(['Name', 'Role', 'Email']);
    });

    it('does nothing at the ends rather than wrapping', async () => {
      const page = await makeReorderable();
      key(page, handles(page)[0]!, 'ArrowLeft');
      await page.waitForChanges();
      // Wrapping a column from first to last on one key press would be a surprise, not a
      // convenience — the move is clamped instead.
      expect(order(page)).toEqual(['Name', 'Role', 'Email']);
    });

    it('reverses the arrow keys under RTL, because the columns mirror too', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        // dir on the component itself: resolveDirection() uses closest('[dir]'), which matches
        // the element as well as an ancestor, and this keeps page.rootInstance usable.
        html: `<empty-tortilla-data-table label="Users" reorderable dir="rtl"></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [
        { key: 'name', header: 'Name' },
        { key: 'role', header: 'Role' },
      ];
      await page.waitForChanges();
      key(page, handles(page)[0]!, 'ArrowLeft');
      await page.waitForChanges();
      // ArrowLeft is "next" along the inline axis in RTL, so the first column moves later.
      expect(order(page)).toEqual(['Role', 'Name']);
    });

    it('announces where the column landed', async () => {
      const page = await makeReorderable();
      const status = () => page.root!.querySelector('[data-part="reorder-status"]')!;
      expect(status().textContent).toBe('');
      key(page, handles(page)[0]!, 'ArrowRight');
      await page.waitForChanges();
      // Nothing else tells a screen-reader user the key press did anything: the column moves
      // but focus stays on the handle.
      expect(status().textContent).toBe('Name moved to column 2 of 3');
      expect(status().getAttribute('role')).toBe('status');
      expect(status().getAttribute('aria-live')).toBe('polite');
    });

    it('renders no live region at all when reordering is off', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="Users"></empty-tortilla-data-table>`,
      });
      expect(page.root!.querySelector('[data-part="reorder-status"]')).toBeNull();
    });

    it('emits the new order once per move, whichever path moved it', async () => {
      const page = await makeReorderable();
      const seen: string[][] = [];
      page.root!.addEventListener('emptyTortillaDataTableColumnReorder', (e: Event) =>
        seen.push((e as CustomEvent<{ order: string[] }>).detail.order),
      );
      key(page, handles(page)[0]!, 'ArrowRight');
      await page.waitForChanges();
      expect(seen).toEqual([['role', 'name', 'email']]);
    });
  });

  describe('column reorder — menu', () => {
    const makeReorderable = async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="Users" reorderable></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [
        { key: 'name', header: 'Name' },
        { key: 'role', header: 'Role' },
        { key: 'email', header: 'Email' },
      ];
      await page.waitForChanges();
      return page;
    };

    // The column menu is a composed dropdown-menu: its floating panel is the thing that
    // hides and shows, and its items are menu-items.
    const menuFor = (page: SpecPage, col: string) =>
      page.root!.querySelector<HTMLElement>(
        `empty-tortilla-dropdown-menu[data-col="${col}"] [data-part="panel"]`,
      )!;
    const itemsFor = (page: SpecPage, col: string) =>
      page.root!.querySelectorAll<HTMLElement>(
        `empty-tortilla-dropdown-menu[data-col="${col}"] empty-tortilla-menu-item`,
      );

    it('wires the handle to its menu', async () => {
      const page = await makeReorderable();
      const handle = page.root!.querySelector<HTMLElement>('[data-part="drag-handle"]')!;
      expect(handle.getAttribute('aria-haspopup')).toBe('menu');
      expect(handle.getAttribute('aria-expanded')).toBe('false');
      expect(handle.getAttribute('aria-controls')).toBe(menuFor(page, 'name').id);
      expect(menuFor(page, 'name').querySelector('[role="menu"]')).not.toBeNull();
      expect(menuFor(page, 'name').hasAttribute('hidden')).toBe(true);
    });

    it('opens and closes on the handle', async () => {
      const page = await makeReorderable();
      page.rootInstance._toggleColumnMenu('name');
      await page.waitForChanges();
      expect(menuFor(page, 'name').hasAttribute('hidden')).toBe(false);
      expect(
        page.root!.querySelector('[data-part="drag-handle"]')!.getAttribute('aria-expanded'),
      ).toBe('true');
      page.rootInstance._toggleColumnMenu('name');
      await page.waitForChanges();
      expect(menuFor(page, 'name').hasAttribute('hidden')).toBe(true);
    });

    it('moves the column from a menu item, through the same path as the keys', async () => {
      const page = await makeReorderable();
      page.rootInstance._toggleColumnMenu('name');
      await page.waitForChanges();
      const items = itemsFor(page, 'name');
      items[1]!.querySelector<HTMLElement>('[role="menuitem"]')!.click();
      await page.waitForChanges();
      const headers = Array.from(page.root!.querySelectorAll('[data-part="header-cell"]')).map(
        (el) => el.getAttribute('aria-label'),
      );
      expect(headers).toEqual(['Role', 'Name', 'Email']);
      // …and it announces, exactly as the arrow-key path does.
      expect(page.root!.querySelector('[data-part="reorder-status"]')!.textContent).toBe(
        'Name moved to column 2 of 3',
      );
    });

    it('disables the move that cannot happen at each end', async () => {
      const page = await makeReorderable();
      page.rootInstance._toggleColumnMenu('name');
      await page.waitForChanges();
      const first = itemsFor(page, 'name');
      // "Move earlier" is meaningless for the first column, and a live control that does
      // nothing is worse than a disabled one.
      expect(first[0]!.hasAttribute('disabled')).toBe(true);
      expect(first[1]!.hasAttribute('disabled')).toBe(false);

      page.rootInstance._toggleColumnMenu('email');
      await page.waitForChanges();
      const last = itemsFor(page, 'email');
      expect(last[0]!.hasAttribute('disabled')).toBe(false);
      expect(last[1]!.hasAttribute('disabled')).toBe(true);
    });

    it('closes on Escape', async () => {
      const page = await makeReorderable();
      page.rootInstance._toggleColumnMenu('name');
      await page.waitForChanges();
      expect(menuFor(page, 'name').hasAttribute('hidden')).toBe(false);
      // Escape is the composed popover's, listened for on the window.
      page.win.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await page.waitForChanges();
      expect(menuFor(page, 'name').hasAttribute('hidden')).toBe(true);
    });

    it('closes on a click outside', async () => {
      const page = await makeReorderable();
      page.rootInstance._toggleColumnMenu('name');
      await page.waitForChanges();
      // An outside click is the composed popover's: a click that bubbles to the window from
      // anywhere outside the menu closes it.
      page.doc.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await page.waitForChanges();
      expect(menuFor(page, 'name').hasAttribute('hidden')).toBe(true);
    });

    it('passes axe with a reorderable header and an open menu', async () => {
      const page = await makeReorderable();
      page.rootInstance._toggleColumnMenu('name');
      await page.waitForChanges();
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });

  describe('expandable rows (childrenKey)', () => {
    const ROWS = [
      {
        id: 'eng',
        name: 'Engineering',
        reports: [
          { id: 'alice', name: 'Alice' },
          { id: 'bob', name: 'Bob', reports: [{ id: 'frank', name: 'Frank' }] },
        ],
      },
      { id: 'eve', name: 'Eve' },
    ];
    const mount = async (attrs = '') => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table row-id="id" children-key="reports" ${attrs}></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [{ key: 'name', header: 'Name' }];
      (page.root as any).data = ROWS;
      await page.waitForChanges();
      return page;
    };
    const rowIds = (page: any) =>
      Array.from(page.root!.querySelectorAll('[data-part="body-row"]')).map((r: any) =>
        r.getAttribute('data-row-id'),
      );
    const toggle = (page: any, rowId: string) =>
      page.root!.querySelector(
        `[data-row-id="${rowId}"] [data-part="expand-toggle"]`,
      ) as HTMLElement;

    it('renders only the top level collapsed, with a toggle on rows that have children', async () => {
      const page = await mount();
      expect(rowIds(page)).toEqual(['eng', 'eve']);
      expect(toggle(page, 'eng')).not.toBeNull();
      expect(toggle(page, 'eng').getAttribute('aria-expanded')).toBe('false');
      expect(toggle(page, 'eng').getAttribute('aria-label')).toBe('Expand row Engineering');
      expect(toggle(page, 'eve')).toBeNull();
      expect(page.root!.querySelector('[data-row-id="eng"]')!.getAttribute('data-level')).toBe('0');
      expect(page.root!.querySelector('[data-row-id="eng"]')!.getAttribute('data-expanded')).toBe(
        'false',
      );
    });

    it('expands and collapses on the toggle, nesting levels and reporting each change', async () => {
      const page = await mount();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDataTableRowToggle', spy);
      toggle(page, 'eng').click();
      await page.waitForChanges();
      expect(rowIds(page)).toEqual(['eng', 'alice', 'bob', 'eve']);
      expect(toggle(page, 'eng').getAttribute('aria-expanded')).toBe('true');
      expect(toggle(page, 'eng').getAttribute('aria-label')).toBe('Collapse row Engineering');
      expect(page.root!.querySelector('[data-row-id="alice"]')!.getAttribute('data-level')).toBe(
        '1',
      );
      expect(
        page.root!.querySelector('[data-row-id="alice"]')!.getAttribute('data-parent-id'),
      ).toBe('eng');
      toggle(page, 'bob').click();
      await page.waitForChanges();
      expect(rowIds(page)).toEqual(['eng', 'alice', 'bob', 'frank', 'eve']);
      expect(page.root!.querySelector('[data-row-id="frank"]')!.getAttribute('data-level')).toBe(
        '2',
      );
      toggle(page, 'eng').click();
      await page.waitForChanges();
      expect(rowIds(page)).toEqual(['eng', 'eve']);
      expect(spy).toHaveBeenCalledTimes(3);
      expect(spy.mock.calls[0][0].detail).toEqual({ rowId: 'eng', row: ROWS[0], expanded: true });
      expect(spy.mock.calls[2][0].detail.expanded).toBe(false);
    });

    it('defaultExpanded opens rows on first render; the labels are templates', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table row-id="id" children-key="reports" expand-row-label="Open {row}" collapse-row-label="Close {row}"></empty-tortilla-data-table>`,
      });
      (page.root as any).defaultExpanded = ['eng', 'bob'];
      (page.root as any).columns = [{ key: 'name', header: 'Name' }];
      (page.root as any).data = ROWS;
      await page.waitForChanges();
      expect(rowIds(page)).toEqual(['eng', 'alice', 'bob', 'frank', 'eve']);
      expect(toggle(page, 'eng').getAttribute('aria-label')).toBe('Close Engineering');
      expect(toggle(page, 'eve')).toBeNull();
    });

    it('passes axe with a row expanded', async () => {
      const page = await mount();
      toggle(page, 'eng').click();
      await page.waitForChanges();
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });

  const norm = (t: string | null | undefined) => (t ?? '').replace(/\s/g, ' ');
  describe('number formatting', () => {
    it('formats the page info numbers for the table locale', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table paginate page-size="10" locale="de-DE"></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [{ key: 'name', header: 'Name' }];
      (page.root as any).data = Array.from({ length: 1200 }, (_, i) => ({ name: `Row ${i}` }));
      await page.waitForChanges();
      expect(norm(page.root!.querySelector('[data-part="pagination-info"]')!.textContent)).toBe(
        'Page 1 of 120 (1.200 rows)',
      );
    });

    it("writes group counts and page sizes in the locale's digits", async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table paginate page-size="10" group-by="team" locale="ar-EG"></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [
        { key: 'name', header: 'Name' },
        { key: 'team', header: 'Team' },
      ];
      (page.root as any).pageSizeOptions = [10, 25];
      (page.root as any).data = [
        { name: 'A', team: 'X' },
        { name: 'B', team: 'X' },
      ];
      await page.waitForChanges();
      const ar = (n: number) => n.toLocaleString('ar-EG');
      expect(page.root!.querySelector('[data-part="group-count"]')!.textContent).toBe(`(${ar(2)})`);
      const sizes = Array.from(
        page.root!.querySelectorAll('[data-part="page-size-select"] option'),
        (o) => o.textContent,
      );
      expect(sizes).toEqual([ar(10), ar(25)]);
    });
  });

  describe('grouping', () => {
    async function grouped() {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="People" group-by="team"></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [
        { key: 'name', header: 'Name' },
        { key: 'team', header: 'Team' },
      ];
      (page.root as any).data = [
        { name: 'A', team: 'X' },
        { name: 'B', team: 'Y' },
      ];
      await page.waitForChanges();
      return page;
    }

    it('puts the expanded state on a real button, not on a role-less span', async () => {
      const page = await grouped();
      const btn = page.root!.querySelector<HTMLButtonElement>('[data-part="group-button"]')!;
      expect(btn.tagName).toBe('BUTTON');
      expect(btn.getAttribute('type')).toBe('button');
      expect(btn.getAttribute('aria-expanded')).toBe('true');
      expect(btn.textContent).toContain('X');
      expect(
        page.root!.querySelector('[data-part="group-toggle"]')!.getAttribute('aria-expanded'),
      ).toBeNull();
      expect(
        page.root!.querySelector('[data-part="group-toggle"]')!.getAttribute('aria-hidden'),
      ).toBe('true');
    });

    it('collapses and expands the group from the button', async () => {
      const page = await grouped();
      const bodyRows = () => page.root!.querySelectorAll('tr[data-part="body-row"]').length;
      expect(bodyRows()).toBe(2);
      page.root!.querySelector<HTMLButtonElement>('[data-part="group-button"]')!.click();
      await page.waitForChanges();
      const btn = page.root!.querySelector('[data-part="group-button"]')!;
      expect(btn.getAttribute('aria-expanded')).toBe('false');
      expect(bodyRows()).toBe(1);
    });

    it('has no axe violations when grouped', async () => {
      const page = await grouped();
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });

  describe('virtualisation (virtualize)', () => {
    const rows = Array.from({ length: 1000 }, (_, i) => ({ id: i + 1, name: `Row ${i + 1}` }));
    const make = async (attrs = '') => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="Big" row-id="id" ${attrs}></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [
        { key: 'id', header: '#' },
        { key: 'name', header: 'Name' },
      ];
      (page.root as any).data = rows;
      await page.waitForChanges();
      await page.waitForChanges();
      return page;
    };
    const bodyRows = (page: any) => page.root!.querySelectorAll('[data-part="body-row"]');

    it('renders every row without the prop, and only the first page with it', async () => {
      const plain = await make();
      expect(bodyRows(plain).length).toBe(1000);
      expect(plain.root!.querySelector('[data-part="spacer"]')).toBeNull();
      expect(plain.root!.querySelector('table')!.hasAttribute('aria-rowcount')).toBe(false);
      const page = await make('virtualize row-height="40" overscan="6"');
      // No layout in mock-doc: a 600 px fallback viewport at 40 px a row, plus the overscan.
      expect(bodyRows(page).length).toBe(21);
      expect(page.root!.querySelector('table')!.getAttribute('aria-rowcount')).toBe('1001');
      expect(bodyRows(page)[0].getAttribute('aria-rowindex')).toBe('2');
      expect(bodyRows(page)[20].getAttribute('aria-rowindex')).toBe('22');
      const spacers = page.root!.querySelectorAll('[data-part="spacer"]');
      expect(spacers.length).toBe(1);
      expect((spacers[0] as HTMLElement).style.height).toBe(`${(1000 - 21) * 40}px`);
      expect(spacers[0].getAttribute('aria-hidden')).toBe('true');
    });

    it('a smaller row estimate renders more rows; turning the prop off restores the full list', async () => {
      const page = await make('virtualize row-height="20" overscan="0"');
      expect(bodyRows(page).length).toBe(30);
      (page.root as any).virtualize = false;
      await page.waitForChanges();
      expect(bodyRows(page).length).toBe(1000);
      expect(page.root!.querySelector('table')!.hasAttribute('aria-rowcount')).toBe(false);
    });

    it('windows paginated and expandable rows alike', async () => {
      const page = await make('virtualize row-height="40" overscan="2" paginate page-size="10"');
      expect(bodyRows(page).length).toBe(10);
      expect(page.root!.querySelector('[data-part="spacer"]')).toBeNull();
      expect(page.root!.querySelector('table')!.getAttribute('aria-rowcount')).toBe('11');
    });
  });

  describe('row selection (selectionMode)', () => {
    const PEOPLE = [
      { id: 'a', name: 'Alice', role: 'Admin' },
      { id: 'b', name: 'Bob', role: 'Editor' },
      { id: 'c', name: 'Cleo', role: 'Viewer' },
    ];
    const make = async (attrs = '', data: Record<string, unknown>[] = PEOPLE) => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="People" row-id="id" ${attrs}></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [
        { key: 'name', header: 'Name' },
        { key: 'role', header: 'Role' },
      ];
      (page.root as any).data = data;
      await page.waitForChanges();
      return page;
    };
    const rows = (page: any) =>
      Array.from(page.root!.querySelectorAll('tbody > tr[data-part="body-row"]')) as HTMLElement[];
    const box = (page: any, i: number) =>
      rows(page)[i].querySelector('[data-part="select-checkbox"]') as HTMLInputElement;
    const all = (page: any) =>
      page.root!.querySelector('[data-part="select-all"]') as HTMLInputElement;
    const key = (el: HTMLElement, k: string, init: KeyboardEventInit = {}) =>
      el.dispatchEvent(
        new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }),
      );
    const selected = (page: any) => rows(page).map((r) => r.getAttribute('aria-selected'));

    it('is off by default: no selection column, no aria-selected, no row tabindex', async () => {
      const page = await make();
      expect(page.root!.querySelector('[data-part="select-cell"]')).toBeNull();
      expect(page.root!.querySelector('[data-part="select-header"]')).toBeNull();
      expect(rows(page)[0].hasAttribute('aria-selected')).toBe(false);
      expect(rows(page)[0].hasAttribute('tabindex')).toBe(false);
    });

    it('multiple: a named checkbox per row, a select-all header, rows are one Tab stop', async () => {
      const page = await make('selection-mode="multiple"');
      expect(page.root!.querySelectorAll('[data-part="select-cell"]').length).toBe(3);
      expect(box(page, 0).getAttribute('aria-label')).toBe('Select Alice');
      expect(box(page, 0).getAttribute('tabindex')).toBe('-1');
      expect(all(page).getAttribute('aria-label')).toBe('Select all rows');
      expect(selected(page)).toEqual(['false', 'false', 'false']);
      expect(rows(page).map((r) => r.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
    });

    it('a checkbox click toggles its row and emits the keys and rows', async () => {
      const page = await make('selection-mode="multiple"');
      const events: any[] = [];
      page.root!.addEventListener('emptyTortillaDataTableSelectionChange', (e: any) =>
        events.push(e.detail),
      );
      box(page, 1).click();
      await page.waitForChanges();
      expect(selected(page)).toEqual(['false', 'true', 'false']);
      expect(rows(page)[1].getAttribute('data-state')).toBe('selected');
      expect((page.root as any).selectedKeys).toEqual(['b']);
      expect(events.at(-1)).toEqual({ selectedKeys: ['b'], rows: [PEOPLE[1]] });
      box(page, 1).click();
      await page.waitForChanges();
      expect((page.root as any).selectedKeys).toEqual([]);
    });

    it('Alt+Home and Meta/Alt+ArrowDown on a row are left to the browser', async () => {
      const page = await make('selection-mode="multiple"');
      const press = (i: number, k: string, init: KeyboardEventInit = {}) => {
        const ev = new KeyboardEvent('keydown', {
          key: k,
          bubbles: true,
          cancelable: true,
          ...init,
        });
        rows(page)[i].dispatchEvent(ev);
        return ev.defaultPrevented;
      };
      expect(press(1, 'Home', { altKey: true })).toBe(false);
      expect(press(0, 'ArrowDown', { metaKey: true })).toBe(false);
      expect(press(0, 'ArrowDown', { altKey: true })).toBe(false);
      await page.waitForChanges();
      expect(rows(page).map((r) => r.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
      // The plain key still moves.
      expect(press(0, 'ArrowDown')).toBe(true);
    });

    it('Space toggles the row; Shift+Space selects the range from the last toggled row', async () => {
      const page = await make('selection-mode="multiple"');
      key(rows(page)[0], ' ');
      await page.waitForChanges();
      expect(selected(page)).toEqual(['true', 'false', 'false']);
      key(rows(page)[2], ' ', { shiftKey: true });
      await page.waitForChanges();
      expect(selected(page)).toEqual(['true', 'true', 'true']);
    });

    it('Ctrl+A selects every row', async () => {
      const page = await make('selection-mode="multiple"');
      key(rows(page)[0], 'a', { ctrlKey: true });
      await page.waitForChanges();
      expect(selected(page)).toEqual(['true', 'true', 'true']);
    });

    it('select-all covers the filtered rows on every page, reads indeterminate in between, and clears', async () => {
      const page = await make('selection-mode="multiple" paginate page-size="2"');
      expect(rows(page).length).toBe(2);
      box(page, 0).click();
      await page.waitForChanges();
      expect(all(page).getAttribute('data-state')).toBe('indeterminate');
      all(page).click();
      await page.waitForChanges();
      expect([...(page.root as any).selectedKeys].sort()).toEqual(['a', 'b', 'c']);
      expect(all(page).getAttribute('data-state')).toBe('checked');
      all(page).click();
      await page.waitForChanges();
      expect((page.root as any).selectedKeys).toEqual([]);
    });

    it('announces the selected count through the label prop, in the locale', async () => {
      const page = await make(
        'selection-mode="multiple" locale="ar-EG" selected-count-label="{count} chosen"',
      );
      all(page).click();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="selection-status"]')!.textContent).toContain(
        `${(3).toLocaleString('ar-EG')} chosen`,
      );
    });

    it('single: a row click selects it alone, a second row moves it, no checkbox column', async () => {
      const page = await make('selection-mode="single"');
      expect(page.root!.querySelector('[data-part="select-cell"]')).toBeNull();
      rows(page)[0].querySelector('td')!.click();
      await page.waitForChanges();
      expect(selected(page)).toEqual(['true', 'false', 'false']);
      rows(page)[2].querySelector('td')!.click();
      await page.waitForChanges();
      expect(selected(page)).toEqual(['false', 'false', 'true']);
      expect((page.root as any).selectedKeys).toEqual(['c']);
    });

    it('selectedKeys seeds the selection; without rowId a key is the index in data, stable under sorting', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table selection-mode="multiple" sortable></empty-tortilla-data-table>`,
      });
      (page.root as any).columns = [{ key: 'name', header: 'Name' }];
      (page.root as any).data = [{ name: 'Zed' }, { name: 'Amy' }];
      (page.root as any).selectedKeys = ['0'];
      await page.waitForChanges();
      expect(selected(page)).toEqual(['true', 'false']);
      (
        page.root!.querySelector('th[data-column="name"] [data-part="sort-button"]') as HTMLElement
      ).click();
      await page.waitForChanges();
      // Sorted ascending, Zed (data index 0) is now the second row — and still selected.
      expect(rows(page).map((r) => r.textContent)).toEqual(['Amy', 'Zed']);
      expect(selected(page)).toEqual(['false', 'true']);
    });

    it('with column groups the select-all header spans both header rows', async () => {
      const page = await make('selection-mode="multiple"');
      (page.root as any).columnGroups = [{ header: 'Person', keys: ['name', 'role'] }];
      await page.waitForChanges();
      const th = page.root!.querySelector(
        '[data-part="column-group-row"] [data-part="select-header"]',
      )!;
      expect(th.getAttribute('rowspan')).toBe('2');
      expect(page.root!.querySelectorAll('[data-part="select-header"]').length).toBe(1);
    });

    it('passes axe with rows selected', async () => {
      const page = await make('selection-mode="multiple"');
      box(page, 0).click();
      await page.waitForChanges();
      expect(await axe(`<main>${page.root!.outerHTML}</main>`)).toHaveNoViolations();
    });
  });
});

// ─── Audit fixes (2026-11 sweep, batch B01) ─────────────────────────────────────────────────

describe('empty-tortilla-data-table — audit fixes', () => {
  const PEOPLE = [
    { name: 'Bob', age: 30, team: 'X' },
    { name: 'Alice', age: 25, team: 'Y' },
    { name: 'Cara', age: 41, team: 'X' },
  ];
  const mount = async (
    attrs = '',
    columns: Record<string, unknown>[] = [
      { key: 'name', header: 'Name' },
      { key: 'age', header: 'Age', type: 'number' },
    ],
    data: Record<string, unknown>[] = PEOPLE,
    extra: Record<string, unknown> = {},
  ) => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-data-table label="People" ${attrs}></empty-tortilla-data-table>`,
    });
    const el = page.root as any;
    Object.assign(el, extra);
    el.columns = columns;
    el.data = data;
    await page.waitForChanges();
    return page;
  };
  const th = (page: any, key: string) =>
    page.root!.querySelector(`[data-part="header-cell"][data-column="${key}"]`) as HTMLElement;
  const names = (page: any) =>
    Array.from(
      page.root!.querySelectorAll('tbody [data-part="body-cell"][data-column="name"]'),
    ).map((c: any) => c.textContent);
  /** Past the filter announcement's debounce, then a render. */
  const settle = async (page: any) => {
    await new Promise((r) => setTimeout(r, 550));
    await page.waitForChanges();
  };
  const events = (page: any, name: string) => {
    const seen: any[] = [];
    page.root!.addEventListener(name, (e: Event) => seen.push((e as CustomEvent).detail));
    return seen;
  };
  const keydown = (el: Element, key: string, init: KeyboardEventInit = {}) =>
    el.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
    );

  describe('sorting from a real button (#0, #19)', () => {
    it('each sortable header holds a type=button sort button; it toggles aria-sort on the th', async () => {
      const page = await mount('sortable');
      const sorts = events(page, 'emptyTortillaDataTableSort');
      const btn = th(page, 'name').querySelector('button[data-part="sort-button"]') as HTMLElement;
      expect(btn).not.toBeNull();
      expect(btn.getAttribute('type')).toBe('button');
      // The indicator is inside the button and hidden from its name.
      expect(btn.querySelector('[data-part="sort-indicator"]')!.getAttribute('aria-hidden')).toBe(
        'true',
      );
      expect(th(page, 'name').getAttribute('aria-sort')).toBe('none');
      btn.click();
      await page.waitForChanges();
      expect(th(page, 'name').getAttribute('aria-sort')).toBe('ascending');
      expect(names(page)).toEqual(['Alice', 'Bob', 'Cara']);
      (th(page, 'name').querySelector('[data-part="sort-button"]') as HTMLElement).click();
      await page.waitForChanges();
      expect(th(page, 'name').getAttribute('aria-sort')).toBe('descending');
      expect(sorts).toEqual([
        { key: 'name', dir: 'asc' },
        { key: 'name', dir: 'desc' },
      ]);
    });

    it('the header cell itself is no longer a pointer-only sort trigger', async () => {
      const page = await mount('sortable');
      const sorts = events(page, 'emptyTortillaDataTableSort');
      th(page, 'name').click();
      await page.waitForChanges();
      expect(sorts).toEqual([]);
      expect(th(page, 'name').style.cursor).toBe('');
    });

    it('a column sortable:false opts out on a sortable table; sortable:true opts in without the table flag', async () => {
      const cols = [
        { key: 'name', header: 'Name', sortable: false },
        { key: 'age', header: 'Age', type: 'number' },
      ];
      const page = await mount('sortable', cols);
      expect(th(page, 'name').querySelector('[data-part="sort-button"]')).toBeNull();
      expect(th(page, 'age').querySelector('[data-part="sort-button"]')).not.toBeNull();

      const solo = await mount('', [
        { key: 'name', header: 'Name', sortable: true },
        { key: 'age', header: 'Age' },
      ]);
      expect(th(solo, 'age').querySelector('[data-part="sort-button"]')).toBeNull();
      (th(solo, 'name').querySelector('[data-part="sort-button"]') as HTMLElement).click();
      await solo.waitForChanges();
      expect(th(solo, 'name').getAttribute('aria-sort')).toBe('ascending');
      expect(names(solo)).toEqual(['Alice', 'Bob', 'Cara']);
    });

    it('sortButtonClass lands on the button', async () => {
      const page = await mount('sortable sort-button-class="sb"');
      expect(th(page, 'name').querySelector('[data-part="sort-button"]')!.className).toBe('sb');
    });
  });

  describe('the sort cycle: ascending, descending, unsorted', () => {
    const button = (page: any, key: string) =>
      th(page, key).querySelector('[data-part="sort-button"]') as HTMLElement;
    const state = (page: any, key: string) => ({
      ariaSort: th(page, key).getAttribute('aria-sort'),
      dataState: button(page, key).getAttribute('data-state'),
      glyph: button(page, key).querySelector('[data-part="sort-indicator"]')!.textContent,
    });
    const activate = async (page: any, key: string) => {
      button(page, key).click();
      await page.waitForChanges();
    };

    it('the third activation clears the sort: the rows go back to their data order', async () => {
      const page = await mount('sortable');
      const sorts = events(page, 'emptyTortillaDataTableSort');
      const changes = events(page, 'emptyTortillaDataTableChange');
      expect(state(page, 'name')).toEqual({ ariaSort: 'none', dataState: 'none', glyph: ' ↕' });

      await activate(page, 'name');
      expect(state(page, 'name')).toEqual({
        ariaSort: 'ascending',
        dataState: 'ascending',
        glyph: ' ↑',
      });
      expect(names(page)).toEqual(['Alice', 'Bob', 'Cara']);

      await activate(page, 'name');
      expect(state(page, 'name')).toEqual({
        ariaSort: 'descending',
        dataState: 'descending',
        glyph: ' ↓',
      });
      expect(names(page)).toEqual(['Cara', 'Bob', 'Alice']);

      await activate(page, 'name');
      expect(state(page, 'name')).toEqual({ ariaSort: 'none', dataState: 'none', glyph: ' ↕' });
      expect(names(page)).toEqual(['Bob', 'Alice', 'Cara']);

      // A fourth starts the cycle again.
      await activate(page, 'name');
      expect(state(page, 'name').ariaSort).toBe('ascending');

      // The reset keeps the column's key and says `dir: null`; the snapshot's sort is null.
      expect(sorts).toEqual([
        { key: 'name', dir: 'asc' },
        { key: 'name', dir: 'desc' },
        { key: 'name', dir: null },
        { key: 'name', dir: 'asc' },
      ]);
      expect(changes.map((c) => c.sort)).toEqual([
        { key: 'name', dir: 'asc' },
        { key: 'name', dir: 'desc' },
        null,
        { key: 'name', dir: 'asc' },
      ]);
    });

    it('sortCycle="asc-desc" keeps the two-state cycle', async () => {
      const page = await mount('sortable sort-cycle="asc-desc"');
      const sorts = events(page, 'emptyTortillaDataTableSort');
      for (let i = 0; i < 3; i++) await activate(page, 'name');
      expect(state(page, 'name').ariaSort).toBe('ascending');
      expect(names(page)).toEqual(['Alice', 'Bob', 'Cara']);
      expect(sorts.map((s) => s.dir)).toEqual(['asc', 'desc', 'asc']);
    });

    it('another column starts ascending, and the one it replaces says none', async () => {
      const page = await mount('sortable');
      await activate(page, 'name');
      await activate(page, 'name');
      await activate(page, 'age');
      expect(state(page, 'age').ariaSort).toBe('ascending');
      expect(state(page, 'name')).toEqual({ ariaSort: 'none', dataState: 'none', glyph: ' ↕' });
      expect(names(page)).toEqual(['Alice', 'Bob', 'Cara']);
    });

    it('a column that cannot sort has no aria-sort at all', async () => {
      const page = await mount('sortable', [
        { key: 'name', header: 'Name', sortable: false },
        { key: 'age', header: 'Age', type: 'number' },
      ]);
      expect(th(page, 'name').hasAttribute('aria-sort')).toBe(false);
      expect(th(page, 'age').getAttribute('aria-sort')).toBe('none');
    });

    it('clearing the sort goes back to the first page', async () => {
      const page = await mount('sortable paginate page-size="1"');
      await activate(page, 'name');
      await activate(page, 'name');
      (page.root as any).querySelector('[data-part="pagination-next-button"]').click();
      await page.waitForChanges();
      expect(names(page)).toEqual(['Bob']);
      await activate(page, 'name');
      expect(names(page)).toEqual(['Bob']);
      expect(
        (page.root as any)
          .querySelector('[data-part="pagination-previous-button"]')
          .getAttribute('aria-disabled'),
      ).toBe('true');
    });
  });

  describe('selection exposes a grid (#1)', () => {
    const table = (page: any) => page.root!.querySelector('[data-part="table"]') as HTMLElement;
    it('multiple: role=grid with aria-multiselectable; single: grid without it; off: neither', async () => {
      const multi = await mount('selection-mode="multiple"');
      expect(table(multi).getAttribute('role')).toBe('grid');
      expect(table(multi).getAttribute('aria-multiselectable')).toBe('true');
      const single = await mount('selection-mode="single"');
      expect(table(single).getAttribute('role')).toBe('grid');
      expect(table(single).hasAttribute('aria-multiselectable')).toBe(false);
      const none = await mount();
      expect(table(none).hasAttribute('role')).toBe(false);
      (multi.root as any).selectionMode = 'none';
      await multi.waitForChanges();
      expect(table(multi).hasAttribute('role')).toBe(false);
      expect(table(multi).hasAttribute('aria-multiselectable')).toBe(false);
    });

    it('a grid takes focus for its first Tab stop (tabindex="-1"); a plain table takes none', async () => {
      const multi = await mount('selection-mode="multiple"');
      expect(table(multi).getAttribute('tabindex')).toBe('-1');
      const stop = vi.spyOn(
        multi.root!.querySelector<HTMLElement>('[data-part="select-all"]')!,
        'focus',
      );
      table(multi).dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      expect(stop).toHaveBeenCalledTimes(1);
      // Focus that lands on a row is the row's.
      multi
        .root!.querySelector('[data-part="body-row"]')!
        .dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      expect(stop).toHaveBeenCalledTimes(1);
      const none = await mount();
      expect(table(none).hasAttribute('tabindex')).toBe(false);
      (multi.root as any).selectionMode = 'none';
      await multi.waitForChanges();
      expect(table(multi).hasAttribute('tabindex')).toBe(false);
      table(multi).dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      expect(stop).toHaveBeenCalledTimes(1);
    });

    it('a grid whose wrapper is a Tab stop (it scrolls) takes no focus itself', async () => {
      const page = await mount('selection-mode="single"');
      const wrapper = page.root!.querySelector('[data-part="wrapper"]')!;
      expect(table(page).getAttribute('tabindex')).toBe('-1');
      // What the primitive's scroll region writes while the wrapper overflows.
      wrapper.setAttribute('tabindex', '0');
      (page.root as any).selectionMode = 'multiple';
      await page.waitForChanges();
      expect(table(page).getAttribute('role')).toBe('grid');
      expect(table(page).hasAttribute('tabindex')).toBe(false);
      wrapper.removeAttribute('tabindex');
      (page.root as any).selectionMode = 'single';
      await page.waitForChanges();
      expect(table(page).getAttribute('tabindex')).toBe('-1');
      // Out of the document and back: the grid still follows its wrapper.
      const parent = page.root!.parentElement!;
      page.root!.remove();
      parent.appendChild(page.root!);
      await page.waitForChanges();
      expect(table(page).getAttribute('tabindex')).toBe('-1');
    });
  });

  describe('column resize from the keyboard (#3, #19)', () => {
    const cols = [
      { key: 'name', header: 'Name', width: 100, maxWidth: 200 },
      { key: 'age', header: 'Age', width: 80, minWidth: 60 },
    ];
    const handle = (page: any, key: string) =>
      th(page, key).querySelector('[data-part="resize-handle"]') as HTMLElement;

    it('the handle is a named, focusable vertical separator with its range', async () => {
      const page = await mount('resizable', cols);
      const h = handle(page, 'name');
      expect(h.getAttribute('role')).toBe('separator');
      expect(h.getAttribute('aria-orientation')).toBe('vertical');
      expect(h.getAttribute('tabindex')).toBe('0');
      expect(h.getAttribute('aria-label')).toBe('Resize Name');
      expect(h.getAttribute('aria-valuenow')).toBe('100');
      expect(h.getAttribute('aria-valuemin')).toBe('50');
      expect(h.getAttribute('aria-valuemax')).toBe('200');
      expect(handle(page, 'age').getAttribute('aria-valuemin')).toBe('60');
      // No maxWidth: still a real range (ARIA's default max is 100), never below the value.
      expect(handle(page, 'age').getAttribute('aria-valuemax')).toBe('80');
      expect(h.getAttribute('aria-valuetext')).toBe('100 pixels');
      // A named control inside the <th> would otherwise join the column's own name.
      expect(th(page, 'name').getAttribute('aria-label')).toBe('Name');
      // In an application region named like it, with no box: a reader with a browse mode
      // hands the grip the arrow keys (it does not for a bare focusable separator).
      const region = h.parentElement!;
      expect(region.getAttribute('role')).toBe('application');
      expect(region.getAttribute('aria-label')).toBe('Resize Name');
      expect(region.style.display).toBe('contents');
      expect(region.parentElement).toBe(th(page, 'name'));
    });

    it('the label is a template prop', async () => {
      const page = await mount('resizable resize-handle-label="Largeur de {column}"', cols);
      expect(handle(page, 'name').getAttribute('aria-label')).toBe('Largeur de Name');
    });

    it('the spoken value is a template prop with the width formatted for the locale', async () => {
      const wide = [{ key: 'name', header: 'Name', width: 1200 }];
      const page = await mount(
        'resizable locale="de-DE" resize-handle-value-text="{width} Pixel"',
        wide,
      );
      expect(handle(page, 'name').getAttribute('aria-valuetext')).toBe('1.200 Pixel');
      expect(handle(page, 'name').getAttribute('aria-valuenow')).toBe('1200');
      expect(handle(page, 'name').getAttribute('aria-valuemax')).toBe('1200');
    });

    it('inline arrows resize by a step (Shift: a larger one), Home/End go to min/max, clamped', async () => {
      const page = await mount('resizable', cols);
      const resized = events(page, 'emptyTortillaDataTableColumnResize');
      const changes = events(page, 'emptyTortillaDataTableChange');
      keydown(handle(page, 'name'), 'ArrowRight');
      await page.waitForChanges();
      keydown(handle(page, 'name'), 'ArrowRight', { shiftKey: true });
      await page.waitForChanges();
      keydown(handle(page, 'name'), 'ArrowLeft');
      await page.waitForChanges();
      keydown(handle(page, 'name'), 'End');
      await page.waitForChanges();
      keydown(handle(page, 'name'), 'ArrowRight');
      await page.waitForChanges();
      keydown(handle(page, 'name'), 'Home');
      await page.waitForChanges();
      keydown(handle(page, 'name'), 'ArrowLeft');
      await page.waitForChanges();
      expect(resized.map((d) => d.width)).toEqual([110, 160, 150, 200, 50]);
      expect(changes.length).toBe(5);
      expect(handle(page, 'name').getAttribute('aria-valuenow')).toBe('50');
      expect(th(page, 'name').style.width).toBe('50px');
    });

    it('modified arrows are left alone', async () => {
      const page = await mount('resizable', cols);
      const resized = events(page, 'emptyTortillaDataTableColumnResize');
      keydown(handle(page, 'name'), 'ArrowRight', { altKey: true });
      keydown(handle(page, 'name'), 'ArrowRight', { ctrlKey: true });
      await page.waitForChanges();
      expect(resized).toEqual([]);
    });

    it('mirrors the arrows under RTL', async () => {
      const page = await mount('resizable dir="rtl"', cols);
      const resized = events(page, 'emptyTortillaDataTableColumnResize');
      keydown(handle(page, 'name'), 'ArrowLeft');
      await page.waitForChanges();
      expect(resized).toEqual([{ key: 'name', width: 110 }]);
    });
  });

  describe('virtualize builds only the window (#4)', () => {
    it('data present on the first render: renderCell runs for the window, not for every row', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: `` });
      let calls = 0;
      const el = page.doc.createElement('empty-tortilla-data-table') as any;
      el.setAttribute('virtualize', '');
      el.setAttribute('row-id', 'id');
      el.columns = [
        { key: 'id', header: '#' },
        { key: 'name', header: 'Name' },
      ];
      el.data = Array.from({ length: 1000 }, (_, i) => ({ id: i + 1, name: `Row ${i + 1}` }));
      el.renderCell = (v: unknown) => {
        calls += 1;
        return String(v);
      };
      page.body.appendChild(el);
      await page.waitForChanges();
      await page.waitForChanges();
      expect(el.querySelectorAll('[data-part="body-row"]').length).toBeLessThan(40);
      expect(calls).toBeLessThan(200);
    });
  });

  describe('virtualize + grouping row indices (#8)', () => {
    it('every rendered row carries a consecutive aria-rowindex from 2', async () => {
      const page = await mount('virtualize group-by="team"', undefined, PEOPLE);
      const idx = Array.from(page.root!.querySelectorAll('tbody tr[aria-rowindex]')).map(
        (r: any) => [r.getAttribute('data-part'), r.getAttribute('aria-rowindex')],
      );
      expect(idx).toEqual([
        ['group-row', '2'],
        ['body-row', '3'],
        ['body-row', '4'],
        ['group-row', '5'],
        ['body-row', '6'],
      ]);
      expect(page.root!.querySelector('table')!.getAttribute('aria-rowcount')).toBe('6');
    });

    it('with column groups the header is two rows: the first body row is 3, the count rows + 2', async () => {
      const page = await mount('virtualize', undefined, PEOPLE, {
        columnGroups: [{ header: 'Person', keys: ['name', 'age'] }],
      });
      const first = page.root!.querySelector('tbody tr[data-part="body-row"]')!;
      expect(first.getAttribute('aria-rowindex')).toBe('3');
      expect(page.root!.querySelector('table')!.getAttribute('aria-rowcount')).toBe('5');
    });
  });

  describe('pagination (#10, #15, #25)', () => {
    const many = Array.from({ length: 5 }, (_, i) => ({ name: `P${i + 1}`, age: i }));
    const prev = (page: any) =>
      page.root!.querySelector('[data-part="pagination-previous-button"]') as HTMLButtonElement;
    const next = (page: any) =>
      page.root!.querySelector('[data-part="pagination-next-button"]') as HTMLButtonElement;
    const info = (page: any) =>
      page.root!.querySelector('[data-part="pagination-info"]')!.textContent;

    it('pagination buttons are type=button, so paging never submits a form', async () => {
      const page = await mount('paginate page-size="2"', undefined, many);
      expect(prev(page).getAttribute('type')).toBe('button');
      expect(next(page).getAttribute('type')).toBe('button');
    });

    it('an edge button is aria-disabled (still focusable), and a click on it does nothing', async () => {
      const page = await mount('paginate page-size="2"', undefined, many);
      const pages = events(page, 'emptyTortillaDataTablePageChange');
      expect(prev(page).hasAttribute('disabled')).toBe(false);
      expect(prev(page).getAttribute('aria-disabled')).toBe('true');
      expect(prev(page).getAttribute('data-state')).toBe('disabled');
      expect(next(page).hasAttribute('aria-disabled')).toBe(false);
      prev(page).click();
      await page.waitForChanges();
      expect(pages).toEqual([]);
      next(page).click();
      await page.waitForChanges();
      next(page).click();
      await page.waitForChanges();
      expect(next(page).getAttribute('aria-disabled')).toBe('true');
      next(page).click();
      await page.waitForChanges();
      expect(pages.map((p) => p.page)).toEqual([1, 2]);
    });

    it('shrinking data while on a later page lands on the last page that exists', async () => {
      const page = await mount('paginate page-size="2"', undefined, many);
      next(page).click();
      await page.waitForChanges();
      next(page).click();
      await page.waitForChanges();
      expect(info(page)).toContain('Page 3 of 3');
      const pages = events(page, 'emptyTortillaDataTablePageChange');
      (page.root as any).data = many.slice(0, 2);
      await page.waitForChanges();
      expect(info(page)).toContain('Page 1 of 1');
      expect(page.root!.querySelectorAll('tbody [data-part="body-row"]').length).toBe(2);
      // New data comes from script: the page moves, but no event says so (the script knows).
      expect(pages).toEqual([]);
    });
  });

  describe('group rows (#13, #18, #22, #23)', () => {
    const TEAM = [
      { name: 'Alice', team: 'A', sub: 's1' },
      { name: 'Dan', team: 'A', sub: 's2' },
      { name: 'Bob', team: 'B', sub: 's1' },
      { name: 'Eve', team: null, sub: 's1' },
    ];
    const cols = [
      { key: 'name', header: 'Name' },
      { key: 'team', header: 'Team' },
    ];

    it('with renderGroupCell the group row still holds the button, wrapping the custom content', async () => {
      const page = await mount('group-by="team"', cols, TEAM, {
        renderGroupCell: ({ groupValue, count }: { groupValue: string; count: number }) => {
          const el = document.createElement('strong');
          el.textContent = `${groupValue}: ${count}`;
          return el;
        },
      });
      const btn = page.root!.querySelector('[data-part="group-button"]') as HTMLElement;
      expect(btn).not.toBeNull();
      expect(btn.getAttribute('aria-expanded')).toBe('true');
      expect(btn.querySelector('strong')!.textContent).toBe('A: 2');
      btn.click();
      await page.waitForChanges();
      expect(
        page.root!.querySelector('[data-part="group-button"]')!.getAttribute('aria-expanded'),
      ).toBe('false');
    });

    it('noGroupLabel names the group of rows with no value', async () => {
      const page = await mount('group-by="team" no-group-label="(aucun)"', cols, TEAM);
      const values = Array.from(page.root!.querySelectorAll('[data-part="group-value"]')).map(
        (v: any) => v.textContent,
      );
      expect(values).toEqual(['A', 'B', '(aucun)']);
    });

    it('grouped rows without rowId get unique data-row-id values (their index in data)', async () => {
      const page = await mount('group-by="team"', cols, TEAM);
      const ids = Array.from(page.root!.querySelectorAll('tbody [data-part="body-row"]')).map(
        (r: any) => r.getAttribute('data-row-id'),
      );
      expect(ids).toEqual(['0', '1', '2', '3']);
    });

    it('clicks on the first rows of two groups within 250 ms are two clicks, not a double-click', async () => {
      const page = await mount('group-by="team"', cols, TEAM);
      const clicks = events(page, 'emptyTortillaDataTableRowClick');
      const dbl = events(page, 'emptyTortillaDataTableRowDblClick');
      const cell = (id: string) =>
        page.root!.querySelector(
          `[data-row-id="${id}"] [data-part="body-cell"][data-column="name"]`,
        ) as HTMLElement;
      cell('0').click();
      cell('2').click();
      await new Promise((r) => setTimeout(r, 300));
      expect(dbl).toEqual([]);
      expect(clicks.map((c) => c.row.name)).toEqual(['Alice', 'Bob']);
    });

    it('the group indent is a logical inline-start padding that grows with depth; rows carry none', async () => {
      const page = await mount('group-by="team,sub"', cols, TEAM);
      const cells = Array.from(
        page.root!.querySelectorAll('[data-part="group-cell"]'),
      ) as HTMLElement[];
      expect(cells[0].style.paddingLeft).toBe('');
      // The values (16px + 20px a level, through custom properties) are the round C test's.
      expect(cells[0].style.getPropertyValue('padding-inline-start')).toMatch(/\* 0\)$/);
      expect(cells[1].style.getPropertyValue('padding-inline-start')).toMatch(/\* 1\)$/);
      const rows = Array.from(
        page.root!.querySelectorAll('tbody [data-part="body-row"]'),
      ) as HTMLElement[];
      expect(rows.every((r) => !r.getAttribute('style'))).toBe(true);
    });
  });

  describe('column groups follow the column order (#14)', () => {
    const cols = [
      { key: 'name', header: 'Name' },
      { key: 'email', header: 'Email' },
      { key: 'dept', header: 'Dept' },
      { key: 'role', header: 'Role' },
    ];
    const groupRow = (page: any) =>
      Array.from(
        page.root!.querySelectorAll(
          '[data-part="column-group-row"] > th[data-part="column-group-header"]',
        ),
      ).map((c: any) => [c.textContent, c.getAttribute('colspan')]);

    it('a grouped column moved out of its run splits the group header per contiguous run', async () => {
      const page = await mount('reorderable', cols, [], {
        columnGroups: [
          { header: 'Personal', keys: ['name', 'email'] },
          { header: 'Work', keys: ['dept', 'role'] },
        ],
      });
      expect(groupRow(page)).toEqual([
        ['Personal', '2'],
        ['Work', '2'],
      ]);
      const handle = page.root!.querySelector('[data-part="drag-handle"][data-col="email"]')!;
      keydown(handle, 'ArrowRight');
      await page.waitForChanges();
      expect(groupRow(page)).toEqual([
        ['Personal', '1'],
        ['Work', '1'],
        ['Personal', '1'],
        ['Work', '1'],
      ]);
    });

    it('two groups with the same header text both render', async () => {
      const page = await mount('', cols, [], {
        columnGroups: [
          { header: 'Info', keys: ['name', 'email'] },
          { header: 'Info', keys: ['dept', 'role'] },
        ],
      });
      expect(groupRow(page)).toEqual([
        ['Info', '2'],
        ['Info', '2'],
      ]);
    });
  });

  describe('announcements and copy (#17, #18)', () => {
    const status = (page: any) => page.root!.querySelector('[data-part="results-status"]');

    it('filtering announces the row count through filterResultsLabel, in the locale', async () => {
      const page = await mount('filterable locale="ar-EG" filter-results-label="{rows} résultats"');
      expect(status(page)!.getAttribute('role')).toBe('status');
      const input = page.root!.querySelector('[data-part="filter-input"]') as HTMLInputElement;
      input.value = 'a';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await page.waitForChanges();
      // Nothing yet: the count waits for typing to pause.
      expect(status(page)!.textContent).toBe('');
      await settle(page);
      const two = new Intl.NumberFormat('ar-EG').format(2);
      expect(status(page)!.textContent).toBe(`${two} résultats`);
    });

    it('typing announces once, after the last keystroke, with the plural form', async () => {
      const page = await mount('filterable');
      (page.root as any).filterResultsLabel = { one: '{rows} match', other: '{rows} matches' };
      await page.waitForChanges();
      const input = page.root!.querySelector('[data-part="filter-input"]') as HTMLInputElement;
      for (const text of ['b', 'bo', 'bob']) {
        input.value = text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await page.waitForChanges();
        expect(status(page)!.textContent).toBe('');
      }
      await settle(page);
      expect(status(page)!.textContent).toBe('1 match');
    });

    it('filtering to nothing announces the empty text', async () => {
      const page = await mount('filterable empty-text="Aucune donnée"');
      const input = page.root!.querySelector('[data-part="filter-input"]') as HTMLInputElement;
      input.value = 'zzz';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await settle(page);
      expect(status(page)!.textContent).toBe('Aucune donnée');
    });

    it('paging announces the page info', async () => {
      const page = await mount('paginate page-size="2"');
      (page.root!.querySelector('[data-part="pagination-next-button"]') as HTMLElement).click();
      await page.waitForChanges();
      expect(status(page)!.textContent).toBe('Page 2 of 2 (3 rows)');
    });

    it('emptyText reaches the empty state', async () => {
      const page = await mount('empty-text="Aucune donnée"', undefined, []);
      expect(page.root!.querySelector('[data-part="empty"]')!.textContent).toBe('Aucune donnée');
    });

    it('no live region at all for a plain table', async () => {
      const page = await mount();
      expect(page.root!.querySelector('[role="status"]')).toBeNull();
    });
  });

  describe('declarative columns (#16)', () => {
    it('a column re-registering with the same key replaces its definition', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="People">
          <empty-tortilla-data-table-column col-key="name" header="Name"></empty-tortilla-data-table-column>
          <empty-tortilla-data-table-column col-key="role" header="Role"></empty-tortilla-data-table-column>
        </empty-tortilla-data-table>`,
      });
      const col = page.root!.querySelector('empty-tortilla-data-table-column') as any;
      col.header = 'Nom';
      await page.waitForChanges();
      const headers = Array.from(page.root!.querySelectorAll('[data-part="header-cell"]')).map(
        (h: any) => h.textContent,
      );
      expect(headers).toEqual(['Nom', 'Role']);
    });
  });

  describe("render props keep the consumer's node (#32)", () => {
    it('a Node returned by renderCell is rendered itself, so its listeners and properties survive', async () => {
      const made: HTMLButtonElement[] = [];
      let clicks = 0;
      const page = await mount('', undefined, PEOPLE, {
        renderCell: (v: unknown, col: { key: string }) => {
          if (col.key !== 'name') return String(v);
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = `Edit ${v}`;
          (b as any).payload = v;
          b.addEventListener('click', () => (clicks += 1));
          made.push(b);
          return b;
        },
      });
      const rendered = page.root!.querySelector('tbody [data-column="name"] button') as any;
      expect(made).toContain(rendered);
      expect(rendered.payload).toBe('Bob');
      rendered.click();
      expect(clicks).toBe(1);
    });
  });

  describe('defaultExpanded (#24)', () => {
    it('re-assigning an equal defaultExpanded array keeps the rows the user opened', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table row-id="id" children-key="kids"></empty-tortilla-data-table>`,
      });
      const el = page.root as any;
      el.columns = [{ key: 'name', header: 'Name' }];
      el.data = [
        { id: 'a', name: 'Alice', kids: [{ id: 'a1', name: 'A1' }] },
        { id: 'b', name: 'Bob', kids: [{ id: 'b1', name: 'B1' }] },
      ];
      el.defaultExpanded = ['a'];
      await page.waitForChanges();
      (
        page.root!.querySelector('[data-row-id="b"] [data-part="expand-toggle"]') as HTMLElement
      ).click();
      await page.waitForChanges();
      el.defaultExpanded = ['a'];
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-row-id="b"]')!.getAttribute('data-expanded')).toBe(
        'true',
      );
      el.defaultExpanded = ['b'];
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-row-id="a"]')!.getAttribute('data-expanded')).toBe(
        'false',
      );
    });
  });

  describe('one header cell and one row renderer (#20, #26)', () => {
    it('a rowSpan=2 solo header cell has the same parts as a grouped one', async () => {
      const page = await mount('sortable resizable reorderable', undefined, PEOPLE, {
        columnGroups: [{ header: 'Person', keys: ['age'] }],
      });
      const parts = (el: Element) =>
        Array.from(el.querySelectorAll('[data-part]'))
          .map((p) => p.getAttribute('data-part'))
          .filter((p) => ['sort-button', 'drag-handle', 'resize-handle'].includes(p!));
      const solo = th(page, 'name');
      expect(solo.getAttribute('rowspan')).toBe('2');
      expect(parts(solo)).toEqual(parts(th(page, 'age')));
      expect(parts(solo)).toEqual(['drag-handle', 'sort-button', 'resize-handle']);
    });

    it('a grouped data row carries the same attributes as a flat one', async () => {
      const flat = await mount('selection-mode="multiple" virtualize', undefined, PEOPLE);
      const grouped = await mount(
        'selection-mode="multiple" virtualize group-by="team"',
        undefined,
        PEOPLE,
      );
      // The treegrid's own attributes aside (grouped rows have a level and a position).
      const TREE = ['aria-level', 'aria-posinset', 'aria-setsize'];
      const attrs = (page: any) => {
        const tr = page.root!.querySelector('tbody [data-part="body-row"]')!;
        return Array.from(tr.attributes as NamedNodeMap)
          .map((a) => a.name)
          .filter((n) => !TREE.includes(n))
          .sort();
      };
      expect(attrs(grouped)).toEqual(attrs(flat));
      const row = grouped.root!.querySelector('tbody [data-part="body-row"]')!;
      expect(row.getAttribute('aria-level')).toBe('2');
    });

    it('a cell holding an element with slot="caption" does not create the table\'s caption', async () => {
      const page = await mount('', undefined, PEOPLE, {
        renderCell: (v: unknown) => {
          const span = document.createElement('span');
          span.setAttribute('slot', 'caption');
          span.textContent = String(v);
          return span;
        },
      });
      expect(page.root!.querySelector('caption')).toBeNull();
    });
  });

  describe('column props a declarative column decides (round C)', () => {
    const declarative = async (tableAttrs: string, columns: string) =>
      newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table label="People" ${tableAttrs}>${columns}</empty-tortilla-data-table>`,
      });

    it("a column child's sortable and maxWidth reach the table: it sorts alone, and a resize stops at the max", async () => {
      const page = await declarative(
        'resizable',
        `<empty-tortilla-data-table-column col-key="name" header="Name" sortable width="100" max-width="140"></empty-tortilla-data-table-column>
         <empty-tortilla-data-table-column col-key="age" header="Age" type="number"></empty-tortilla-data-table-column>`,
      );
      (page.root as any).data = PEOPLE;
      await page.waitForChanges();
      expect(th(page, 'age').querySelector('[data-part="sort-button"]')).toBeNull();
      (th(page, 'name').querySelector('[data-part="sort-button"]') as HTMLElement).click();
      await page.waitForChanges();
      expect(th(page, 'name').getAttribute('aria-sort')).toBe('ascending');
      expect(names(page)).toEqual(['Alice', 'Bob', 'Cara']);

      const grip = th(page, 'name').querySelector('[data-part="resize-handle"]') as HTMLElement;
      expect(grip.getAttribute('aria-valuemax')).toBe('140');
      keydown(grip, 'ArrowRight', { shiftKey: true });
      await page.waitForChanges();
      expect(th(page, 'name').style.width).toBe('140px');
    });

    it('a column registers only what the table implements (no pinned, filterable, groupable)', async () => {
      const seen: Record<string, unknown>[] = [];
      const page = await newSpecPage({ components: COMPONENTS, html: '<div></div>' });
      page.body.addEventListener('emptyTortillaDataTableColumnRegister', (e: Event) =>
        seen.push((e as CustomEvent).detail),
      );
      page.body.innerHTML =
        '<empty-tortilla-data-table-column col-key="name" header="Name" sortable pinned="left" filterable groupable></empty-tortilla-data-table-column>';
      await page.waitForChanges();
      expect(seen.length).toBe(1);
      expect(Object.keys(seen[0]).sort()).toEqual(
        ['header', 'hidden', 'key', 'maxWidth', 'minWidth', 'sortable', 'type', 'width'].sort(),
      );
    });
  });

  describe('the parts named in the round C finding have class props', () => {
    const many = Array.from({ length: 5 }, (_, i) => ({ name: `P${i + 1}`, age: i, team: 'X' }));

    it('group row, cell, button, toggle and count', async () => {
      const page = await mount('group-by="team"', undefined, PEOPLE, {
        groupRowClass: 'gr',
        groupCellClass: 'gc',
        groupButtonClass: 'gb',
        groupToggleClass: 'gt',
        groupCountClass: 'gn',
      });
      const q = (part: string) => page.root!.querySelector(`[data-part="${part}"]`)!;
      expect(q('group-row').className).toBe('gr');
      expect(q('group-cell').className).toBe('gc');
      expect(q('group-button').className).toBe('gb');
      expect(q('group-toggle').className).toBe('gt');
      expect(q('group-count').className).toBe('gn');
    });

    it('page-size select and both pagination buttons', async () => {
      const page = await mount('paginate page-size="2"', undefined, many, {
        pageSizeOptions: [2, 5],
        pageSizeSelectClass: 'ps',
        paginationButtonClass: 'pb',
      });
      const q = (part: string) => page.root!.querySelector(`[data-part="${part}"]`)!;
      expect(q('page-size-select').className).toBe('ps');
      expect(q('pagination-previous-button').className).toBe('pb');
      expect(q('pagination-next-button').className).toBe('pb');
    });

    it('resize handle', async () => {
      const page = await mount('resizable', undefined, PEOPLE, { resizeHandleClass: 'rh' });
      const grips = Array.from(page.root!.querySelectorAll('[data-part="resize-handle"]'));
      expect(grips.length).toBe(2);
      expect(grips.every((g) => g.className === 'rh')).toBe(true);
    });

    it('column-group row and header (the header falls back to headerCellClass)', async () => {
      const groups = { columnGroups: [{ header: 'Person', keys: ['name', 'age'] }] };
      const page = await mount('header-cell-class="hc"', undefined, PEOPLE, {
        ...groups,
        columnGroupRowClass: 'cgr',
        columnGroupHeaderClass: 'cgh',
      });
      const q = (p: any, part: string) => p.root!.querySelector(`[data-part="${part}"]`)!;
      expect(q(page, 'column-group-row').className).toBe('cgr');
      expect(q(page, 'column-group-header').className).toBe('cgh');
      expect(th(page, 'name').className).toBe('hc');
      const fallback = await mount('header-cell-class="hc"', undefined, PEOPLE, groups);
      expect(q(fallback, 'column-group-header').className).toBe('hc');
    });

    it("the column menu's floating panel", async () => {
      const page = await mount('reorderable', undefined, PEOPLE, { columnMenuPanelClass: 'mp' });
      const menu = page.root!.querySelector('empty-tortilla-dropdown-menu') as any;
      expect(menu.panelClass).toBe('mp');
    });
  });

  describe('group indent can be restyled (round C)', () => {
    it('the indent is built from custom properties a stylesheet can set, with the old defaults', async () => {
      const page = await mount('group-by="team,age"', undefined, PEOPLE);
      const cells = Array.from(
        page.root!.querySelectorAll('[data-part="group-cell"]'),
      ) as HTMLElement[];
      const indent = (el: HTMLElement) => el.style.getPropertyValue('padding-inline-start');
      expect(indent(cells[0])).toBe(
        'calc(var(--empty-tortilla-data-table-group-indent, 16px) + var(--empty-tortilla-data-table-group-indent-step, 20px) * 0)',
      );
      expect(indent(cells[1])).toBe(
        'calc(var(--empty-tortilla-data-table-group-indent, 16px) + var(--empty-tortilla-data-table-group-indent-step, 20px) * 1)',
      );
    });
  });
});

describe('empty-tortilla-data-table — locale, treegrid, HTML props and events', () => {
  const mount = async (
    attrs: string,
    columns: Record<string, unknown>[],
    data: Record<string, unknown>[],
    extra: Record<string, unknown> = {},
  ) => {
    const page = await newSpecPage({
      components: COMPONENTS,
      html: `<empty-tortilla-data-table label="T" ${attrs}></empty-tortilla-data-table>`,
    });
    const el = page.root as any;
    Object.assign(el, extra);
    el.columns = columns;
    el.data = data;
    await page.waitForChanges();
    return page;
  };
  const cells = (page: any, key: string) =>
    Array.from(
      page.root!.querySelectorAll(`tbody [data-part="body-cell"][data-column="${key}"]`),
    ).map((c: any) => c.textContent);
  const sortBy = async (page: any, key: string) => {
    (
      page.root!.querySelector(
        `[data-part="header-cell"][data-column="${key}"] [data-part="sort-button"]`,
      ) as HTMLElement
    ).click();
    await page.waitForChanges();
  };
  const filter = async (page: any, text: string) => {
    const input = page.root!.querySelector('[data-part="filter-input"]') as HTMLInputElement;
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await page.waitForChanges();
  };
  const keydown = (el: Element, key: string) =>
    el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

  describe('date cells', () => {
    const DATE_COLS = [
      { key: 'name', header: 'Name' },
      { key: 'joined', header: 'Joined', type: 'date', sortable: true },
    ];

    it('a date-only string is that local day, west of UTC too', async () => {
      const tz = process.env.TZ;
      process.env.TZ = 'America/New_York';
      try {
        const page = await mount('locale="en-US"', DATE_COLS, [
          { name: 'A', joined: '2026-03-15' },
        ]);
        expect(cells(page, 'joined')).toEqual(['3/15/2026']);
      } finally {
        process.env.TZ = tz;
      }
    });

    it('a value that is not a date is shown as written, never "Invalid Date"', async () => {
      const page = await mount('locale="de-DE"', DATE_COLS, [
        { name: 'A', joined: 'soon' },
        { name: 'B', joined: new Date(2021, 2, 14) },
        { name: 'C', joined: '2026-02-30' },
      ]);
      expect(cells(page, 'joined')).toEqual(['soon', '14.3.2021', '2026-02-30']);
    });

    it('sorts by the date, not by its text', async () => {
      const page = await mount('sortable', DATE_COLS, [
        { name: 'A', joined: new Date(2021, 0, 5) },
        { name: 'B', joined: '2020-12-01' },
        { name: 'C', joined: new Date(2019, 6, 1) },
        { name: 'D', joined: '2021-03-14' },
      ]);
      await sortBy(page, 'joined');
      expect(cells(page, 'name')).toEqual(['C', 'B', 'A', 'D']);
      await sortBy(page, 'joined');
      expect(cells(page, 'name')).toEqual(['D', 'A', 'B', 'C']);
    });
  });

  describe('sorting and filtering in the locale', () => {
    it('a number column sorts numeric strings by value', async () => {
      const page = await mount(
        'sortable',
        [{ key: 'n', header: 'N', type: 'number' }],
        [{ n: '10' }, { n: '9' }, { n: 100 }],
      );
      await sortBy(page, 'n');
      expect(cells(page, 'n')).toEqual(['9', '10', '100']);
    });

    it('text sorts with the locale collation', async () => {
      const rows = [{ w: 'Öl' }, { w: 'Zebra' }, { w: 'Apfel' }];
      const sv = await mount('sortable locale="sv"', [{ key: 'w', header: 'W' }], rows);
      await sortBy(sv, 'w');
      expect(cells(sv, 'w')).toEqual(['Apfel', 'Zebra', 'Öl']);
      const de = await mount('sortable locale="de"', [{ key: 'w', header: 'W' }], rows);
      await sortBy(de, 'w');
      expect(cells(de, 'w')).toEqual(['Apfel', 'Öl', 'Zebra']);
    });

    it('an unset locale follows the closest lang', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<div lang="de-DE"><empty-tortilla-data-table></empty-tortilla-data-table></div>`,
      });
      const el = page.body.querySelector('empty-tortilla-data-table') as any;
      el.columns = [{ key: 'n', header: 'N', type: 'number' }];
      el.data = [{ n: 1250.5 }];
      await page.waitForChanges();
      expect(el.querySelector('[data-part="body-cell"]').textContent).toBe('1.250,5');
    });

    it('the filter matches the shown text: labels, local dates and numbers', async () => {
      const cols = [
        { key: 'name', header: 'Name' },
        { key: 'active', header: 'Active', type: 'boolean' },
        { key: 'joined', header: 'Joined', type: 'date' },
        { key: 'amount', header: 'Amount', type: 'number' },
      ];
      const rows = [
        { name: 'A', active: true, joined: '2021-03-14', amount: 1250 },
        { name: 'B', active: false, joined: '2022-01-02', amount: 7 },
      ];
      const page = await mount('filterable locale="de-DE" true-label="Ja"', cols, rows);
      await filter(page, 'ja');
      expect(cells(page, 'name')).toEqual(['A']);
      await filter(page, '14.3.2021');
      expect(cells(page, 'name')).toEqual(['A']);
      await filter(page, '1.250');
      expect(cells(page, 'name')).toEqual(['A']);
      await filter(page, 'true');
      expect(cells(page, 'name')).toEqual([]);
    });
  });

  describe('counts with plural forms', () => {
    it('the page info picks the singular for one row', async () => {
      const page = await mount('paginate page-size="5"', [{ key: 'n', header: 'N' }], [{ n: 'x' }]);
      expect(page.root!.querySelector('[data-part="pagination-info"]')!.textContent).toBe(
        'Page 1 of 1 (1 row)',
      );
    });

    it('the selected count takes plural forms', async () => {
      const page = await mount(
        'selection-mode="multiple"',
        [{ key: 'n', header: 'N' }],
        [{ n: 'a' }, { n: 'b' }],
        { selectedCountLabel: { one: '{count} row chosen', other: '{count} rows chosen' } },
      );
      (page.root!.querySelector('[data-part="select-checkbox"]') as HTMLElement).click();
      await page.waitForChanges();
      expect(page.root!.querySelector('[data-part="selection-status"]')!.textContent).toBe(
        '1 row chosen',
      );
    });
  });

  describe('the previous-page button', () => {
    it('is named previous, as a part and as its label prop', async () => {
      const page = await mount(
        'paginate page-size="1" previous-page-label="Back"',
        [{ key: 'n', header: 'N' }],
        [{ n: 'a' }, { n: 'b' }],
      );
      const btn = page.root!.querySelector('[data-part="pagination-previous-button"]')!;
      expect(btn.textContent).toBe('Back');
      expect(page.root!.querySelector('[data-part="pagination-next-button"]')).not.toBeNull();
    });
  });

  describe('treegrid for nested and grouped rows', () => {
    const ROWS = [
      {
        id: 'eng',
        name: 'Engineering',
        kids: [
          { id: 'alice', name: 'Alice' },
          { id: 'bob', name: 'Bob' },
        ],
      },
      { id: 'eve', name: 'Eve' },
    ];
    const tree = () => mount('row-id="id" children-key="kids"', [{ key: 'name' }], ROWS);
    const row = (page: any, id: string) =>
      page.root!.querySelector(`[data-row-id="${id}"]`) as HTMLElement;

    it('childrenKey makes a treegrid: level, position and expanded state on the rows', async () => {
      const page = await tree();
      expect(page.root!.querySelector('[data-part="table"]')!.getAttribute('role')).toBe(
        'treegrid',
      );
      const eng = row(page, 'eng');
      expect(eng.getAttribute('aria-level')).toBe('1');
      expect(eng.getAttribute('aria-posinset')).toBe('1');
      expect(eng.getAttribute('aria-setsize')).toBe('2');
      expect(eng.getAttribute('aria-expanded')).toBe('false');
      expect(row(page, 'eve').hasAttribute('aria-expanded')).toBe(false);
      // The rows are the one Tab stop; the toggle button leaves the Tab order to them.
      expect(eng.getAttribute('tabindex')).toBe('0');
      expect(row(page, 'eve').getAttribute('tabindex')).toBe('-1');
      expect(eng.querySelector('[data-part="expand-toggle"]')!.getAttribute('tabindex')).toBe('-1');
    });

    it('the inline arrows expand, enter, leave and collapse; Enter toggles', async () => {
      const page = await tree();
      const spy = vi.fn();
      page.root!.addEventListener('emptyTortillaDataTableRowToggle', spy);
      keydown(row(page, 'eng'), 'ArrowRight');
      await page.waitForChanges();
      expect(row(page, 'eng').getAttribute('aria-expanded')).toBe('true');
      const alice = row(page, 'alice');
      expect(alice.getAttribute('aria-level')).toBe('2');
      expect(alice.getAttribute('aria-posinset')).toBe('1');
      expect(row(page, 'bob').getAttribute('aria-setsize')).toBe('2');
      keydown(row(page, 'eng'), 'ArrowRight');
      await page.waitForChanges();
      expect(row(page, 'alice').getAttribute('tabindex')).toBe('0');
      keydown(row(page, 'alice'), 'ArrowLeft');
      await page.waitForChanges();
      expect(row(page, 'eng').getAttribute('tabindex')).toBe('0');
      keydown(row(page, 'eng'), 'ArrowLeft');
      await page.waitForChanges();
      expect(row(page, 'eng').getAttribute('aria-expanded')).toBe('false');
      keydown(row(page, 'eng'), 'Enter');
      await page.waitForChanges();
      expect(row(page, 'eng').getAttribute('aria-expanded')).toBe('true');
      expect(spy).toHaveBeenCalledTimes(3);
    });

    it('under RTL the arrows mirror', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<div dir="rtl"><empty-tortilla-data-table row-id="id" children-key="kids"></empty-tortilla-data-table></div>`,
      });
      const el = page.body.querySelector('empty-tortilla-data-table') as any;
      el.columns = [{ key: 'name' }];
      el.data = ROWS;
      await page.waitForChanges();
      const eng = el.querySelector('[data-row-id="eng"]');
      expect(eng.querySelector('[data-part="expand-toggle"] span').textContent).toBe('◂');
      keydown(eng, 'ArrowRight');
      await page.waitForChanges();
      expect(eng.getAttribute('aria-expanded')).toBe('false');
      keydown(eng, 'ArrowLeft');
      await page.waitForChanges();
      expect(eng.getAttribute('aria-expanded')).toBe('true');
    });

    it('groupBy is a treegrid too: groups and their rows carry levels', async () => {
      const page = await mount(
        'group-by="team"',
        [{ key: 'name' }, { key: 'team' }],
        [
          { name: 'A', team: 'X' },
          { name: 'B', team: 'X' },
          { name: 'C', team: 'Y' },
        ],
      );
      expect(page.root!.querySelector('[data-part="table"]')!.getAttribute('role')).toBe(
        'treegrid',
      );
      const groups = Array.from(
        page.root!.querySelectorAll('[data-part="group-row"]'),
      ) as HTMLElement[];
      expect(groups.map((g) => g.getAttribute('aria-level'))).toEqual(['1', '1']);
      expect(groups.map((g) => g.getAttribute('aria-posinset'))).toEqual(['1', '2']);
      expect(groups[0].getAttribute('aria-expanded')).toBe('true');
      const members = Array.from(page.root!.querySelectorAll('[data-part="body-row"]'));
      expect(members.map((r: any) => r.getAttribute('aria-level'))).toEqual(['2', '2', '2']);
      expect(members.map((r: any) => r.getAttribute('aria-setsize'))).toEqual(['2', '2', '1']);
      keydown(groups[0], ' ');
      await page.waitForChanges();
      expect(page.root!.querySelectorAll('[data-part="body-row"]').length).toBe(1);
      // ArrowLeft from a member row goes to its group.
      const c = page.root!.querySelector('[data-part="body-row"]') as HTMLElement;
      keydown(c, 'ArrowLeft');
      await page.waitForChanges();
      const second = page.root!.querySelectorAll('[data-part="group-row"]')[1];
      expect(second.getAttribute('tabindex')).toBe('0');
    });

    it('a plain table stays a table', async () => {
      const page = await mount('', [{ key: 'name' }], ROWS);
      expect(page.root!.querySelector('[data-part="table"]')!.hasAttribute('role')).toBe(false);
      expect(row(page, 'eng') ?? page.root!.querySelector('[data-part="body-row"]')).not.toBeNull();
      expect(page.root!.querySelector('[data-part="body-row"]')!.hasAttribute('aria-level')).toBe(
        false,
      );
    });

    it('group toggles mirror their arrow under RTL', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<div dir="rtl"><empty-tortilla-data-table group-by="team"></empty-tortilla-data-table></div>`,
      });
      const el = page.body.querySelector('empty-tortilla-data-table') as any;
      el.columns = [{ key: 'name' }, { key: 'team' }];
      el.data = [{ name: 'A', team: 'X' }];
      await page.waitForChanges();
      (el.querySelector('[data-part="group-button"]') as HTMLElement).click();
      await page.waitForChanges();
      expect(el.querySelector('[data-part="group-toggle"]').textContent).toBe('◀');
    });
  });

  describe('list and object props from HTML', () => {
    it('data, columns, column groups, page sizes and selected keys read from attributes', async () => {
      const page = await newSpecPage({
        components: COMPONENTS,
        html: `<empty-tortilla-data-table paginate page-size="2" selection-mode="multiple"
          columns='[{"key":"name","header":"Name"},{"key":"age","header":"Age","type":"number"}]'
          data='[{"name":"Ada","age":36},{"name":"Bo","age":4},{"name":"Cy","age":12}]'
          column-groups='[{"header":"Person","keys":["name","age"]}]'
          page-size-options="2,5" selected-keys="0,2"></empty-tortilla-data-table>`,
      });
      const root = page.root!;
      expect(cells(page, 'name')).toEqual(['Ada', 'Bo']);
      expect(root.querySelector('[data-part="column-group-header"]')!.textContent).toBe('Person');
      expect(
        Array.from(
          root.querySelectorAll('[data-part="page-size-select"] option'),
          (o) => o.textContent,
        ),
      ).toEqual(['2', '5']);
      expect(root.querySelector('[data-row-id="0"]')!.getAttribute('aria-selected')).toBe('true');
      expect(root.querySelector('[data-row-id="1"]')!.getAttribute('aria-selected')).toBe('false');
    });
  });

  describe('events and moves', () => {
    it('no event at load or for data written from script', async () => {
      const page = await newSpecPage({ components: COMPONENTS, html: `<div></div>` });
      const seen: string[] = [];
      for (const name of [
        'emptyTortillaDataTableChange',
        'emptyTortillaDataTablePageChange',
        'emptyTortillaDataTableSort',
        'emptyTortillaDataTableSelectionChange',
      ])
        page.doc.addEventListener(name, () => seen.push(name));
      const el = page.doc.createElement('empty-tortilla-data-table') as any;
      el.setAttribute('paginate', '');
      el.setAttribute('page-size', '1');
      el.setAttribute('default-page', '3');
      el.columns = [{ key: 'n' }];
      el.data = [{ n: 1 }, { n: 2 }, { n: 3 }];
      el.selectedKeys = ['0'];
      page.body.appendChild(el);
      await page.waitForChanges();
      el.data = [{ n: 1 }];
      await page.waitForChanges();
      expect(seen).toEqual([]);
    });

    it('a moved table keeps its sort and still renders', async () => {
      const page = await mount('sortable', [{ key: 'n', header: 'N' }], [{ n: 'b' }, { n: 'a' }]);
      await sortBy(page, 'n');
      const host = page.root!;
      const other = page.doc.createElement('section');
      page.body.appendChild(other);
      other.appendChild(host);
      await page.waitForChanges();
      expect(cells(page, 'n')).toEqual(['a', 'b']);
    });
  });
});
