import { test, expect } from '../../../e2e-fixtures';
import {
  setContent,
  runAxe,
  spyOnEvent,
  touchDrag,
  recordPointerEvents,
  TOUCH_CONTEXT,
  hasTouchInput,
  NO_TOUCH_INPUT,
} from '../../../e2e-utils';

async function setDataTable(
  page: import('@playwright/test').Page,
  options: {
    label?: string;
    columns?: object[];
    data?: object[];
    rowId?: string;
    declarativeColumns?: boolean;
  } = {},
) {
  const label = options.label ?? 'Users';
  const rowIdAttr = options.rowId ? ` row-id="${options.rowId}"` : '';

  if (options.declarativeColumns) {
    await setContent(
      page,
      `<empty-tortilla-data-table label="${label}"${rowIdAttr}>
        <empty-tortilla-data-table-column col-key="name" header="Name"></empty-tortilla-data-table-column>
        <empty-tortilla-data-table-column col-key="role" header="Role"></empty-tortilla-data-table-column>
      </empty-tortilla-data-table>`,
    );
  } else {
    await setContent(
      page,
      `<empty-tortilla-data-table label="${label}"${rowIdAttr}></empty-tortilla-data-table>`,
    );
  }

  if (options.columns && !options.declarativeColumns) {
    await page.evaluate((cols) => {
      const el = document.querySelector('empty-tortilla-data-table') as any;
      el.columns = cols;
    }, options.columns);
  }
  if (options.data) {
    await page.evaluate((rows) => {
      const el = document.querySelector('empty-tortilla-data-table') as any;
      el.data = rows;
    }, options.data);
  }
}

test.describe('empty-tortilla-data-table', () => {
  // ── Rendering ────────────────────────────────────────────────────────────────

  test('renders table element', async ({ page }) => {
    await setDataTable(page, {
      columns: [{ key: 'name', header: 'Name' }],
      data: [{ name: 'Alice' }],
    });
    await expect(page.locator('[data-part="table"]')).toBeVisible();
  });

  test('passes aria-label through to table', async ({ page }) => {
    await setDataTable(page, { label: 'User directory' });
    await expect(page.locator('[data-part="table"]')).toHaveAttribute(
      'aria-label',
      'User directory',
    );
  });

  // ── Columns prop ─────────────────────────────────────────────────────────────

  test('renders correct header cells from columns prop', async ({ page }) => {
    await setDataTable(page, {
      columns: [
        { key: 'name', header: 'Name' },
        { key: 'role', header: 'Role' },
      ],
    });
    await expect(page.locator('[data-part="header-cell"]')).toHaveCount(2);
    await expect(page.locator('[data-part="header-cell"]').nth(0)).toContainText('Name');
    await expect(page.locator('[data-part="header-cell"]').nth(1)).toContainText('Role');
  });

  test('header cells have scope="col"', async ({ page }) => {
    await setDataTable(page, { columns: [{ key: 'name', header: 'Name' }] });
    await expect(page.locator('[data-part="header-cell"]')).toHaveAttribute('scope', 'col');
  });

  // ── Data rendering ───────────────────────────────────────────────────────────

  test('renders correct number of body rows', async ({ page }) => {
    await setDataTable(page, {
      columns: [{ key: 'name', header: 'Name' }],
      data: [{ name: 'Alice' }, { name: 'Bob' }, { name: 'Carol' }],
    });
    await expect(page.locator('[data-part="body-row"]')).toHaveCount(3);
  });

  test('renders cell values from data rows', async ({ page }) => {
    await setDataTable(page, {
      columns: [
        { key: 'name', header: 'Name' },
        { key: 'role', header: 'Role' },
      ],
      data: [{ name: 'Alice', role: 'Admin' }],
    });
    const cells = page.locator('[data-part="body-cell"]');
    await expect(cells.nth(0)).toContainText('Alice');
    await expect(cells.nth(1)).toContainText('Admin');
  });

  test('shows empty state when data is empty', async ({ page }) => {
    await setDataTable(page, {
      columns: [{ key: 'name', header: 'Name' }],
      data: [],
    });
    await expect(page.locator('[data-part="empty"]')).toBeVisible();
  });

  test('empty slot composes empty-tortilla-empty-state instead of plain "No data"', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-data-table label="Users" id="dt">
        <empty-tortilla-empty-state slot="empty" heading="No users yet" description="Invite your team to get started.">
        </empty-tortilla-empty-state>
      </empty-tortilla-data-table>`,
    );
    await page.evaluate(() => {
      const table = document.getElementById('dt') as HTMLElement & {
        columns: unknown;
        data: unknown;
      };
      table.columns = [{ key: 'name', header: 'Name' }];
      table.data = [];
    });
    const empty = page.locator('[data-part="empty"]');
    await expect(empty).toBeVisible();
    await expect(empty.locator('empty-tortilla-empty-state [data-part="title"]')).toHaveText(
      'No users yet',
    );
  });

  test('does not render body rows when data is empty', async ({ page }) => {
    await setDataTable(page, {
      columns: [{ key: 'name', header: 'Name' }],
      data: [],
    });
    await expect(page.locator('[data-part="body-row"]')).toHaveCount(0);
  });

  test('uses rowId prop for data-row-id attribute', async ({ page }) => {
    await setDataTable(page, { rowId: 'id' });
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-data-table') as any;
      el.columns = [{ key: 'name', header: 'Name' }];
      el.data = [{ id: 'u1', name: 'Alice' }];
    });
    await expect(page.locator('[data-part="body-row"]')).toHaveAttribute('data-row-id', 'u1');
  });

  // ── Declarative column children ───────────────────────────────────────────────

  test('renders header cells from declarative column children', async ({ page }) => {
    await setDataTable(page, { declarativeColumns: true });
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-data-table') as any;
      el.data = [{ name: 'Alice', role: 'Admin' }];
    });
    await expect(page.locator('[data-part="header-cell"]')).toHaveCount(2);
    await expect(page.locator('[data-part="header-cell"]').nth(0)).toContainText('Name');
    await expect(page.locator('[data-part="header-cell"]').nth(1)).toContainText('Role');
  });

  test('renders body rows from declarative column children + data', async ({ page }) => {
    await setDataTable(page, { declarativeColumns: true });
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-data-table') as any;
      el.data = [{ name: 'Alice', role: 'Admin' }];
    });
    await expect(page.locator('[data-part="body-row"]')).toHaveCount(1);
    await expect(page.locator('[data-part="body-cell"]').nth(0)).toContainText('Alice');
  });

  // ── Accessibility ────────────────────────────────────────────────────────────

  test('axe audit passes — with data', async ({ page }) => {
    await setDataTable(page, {
      columns: [
        { key: 'name', header: 'Name' },
        { key: 'role', header: 'Role' },
      ],
      data: [{ name: 'Alice', role: 'Admin' }],
    });
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — empty state', async ({ page }) => {
    await setDataTable(page, {
      columns: [{ key: 'name', header: 'Name' }],
      data: [],
    });
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  // ── Visual snapshots ─────────────────────────────────────────────────────────

  test('visual: data-table with data', async ({ page }) => {
    await setDataTable(page, {
      columns: [
        { key: 'name', header: 'Name' },
        { key: 'role', header: 'Role' },
        { key: 'status', header: 'Status' },
      ],
      data: [
        { name: 'Alice Johnson', role: 'Admin', status: 'Active' },
        { name: 'Bob Smith', role: 'Editor', status: 'Active' },
        { name: 'Carol White', role: 'Viewer', status: 'Inactive' },
      ],
    });
    await expect(page).toHaveScreenshot('data-table-with-data.png');
  });

  test('visual: data-table empty state', async ({ page }) => {
    await setDataTable(page, {
      columns: [
        { key: 'name', header: 'Name' },
        { key: 'role', header: 'Role' },
      ],
      data: [],
    });
    await expect(page).toHaveScreenshot('data-table-empty.png');
  });
});

test.describe('empty-tortilla-data-table — keyboard column reorder', () => {
  const REORDERABLE = `
    <empty-tortilla-data-table id="dt" label="Users" reorderable></empty-tortilla-data-table>
    <!-- Out of the column menu's way: the menu is a fixed panel opening below its handle, and a
         button directly under a one-row table sits exactly where that panel lands. -->
    <button id="after" style="position: absolute; top: 8px; right: 8px">after</button>
    <script>
      const dt = document.getElementById('dt');
      dt.columns = [
        { key: 'name', header: 'Name' },
        { key: 'role', header: 'Role' },
        { key: 'email', header: 'Email' },
      ];
      dt.data = [{ name: 'Ada', role: 'Eng', email: 'a@x.com' }];
    </script>`;

  const order = (page: import('@playwright/test').Page) =>
    page
      .locator('[data-part="header-cell"]')
      .evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')));

  test('the reorder handle is reachable by keyboard at all', async ({ page }) => {
    await setContent(page, REORDERABLE);
    const handle = page.locator('[data-part="drag-handle"]').first();
    // The whole point of the fix: this used to be an aria-hidden <span>, so column reordering
    // was mouse-only — a WCAG 2.1 SC 2.1.1 failure that every axe gate passed.
    await handle.focus();
    await expect(handle).toBeFocused();
    await expect(handle).toHaveAttribute('aria-label', 'Reorder Name');
  });

  test('arrow keys move the column and the move is announced', async ({ page }) => {
    await setContent(page, REORDERABLE);
    expect(await order(page)).toEqual(['Name', 'Role', 'Email']);

    const handle = page.locator('[data-part="drag-handle"]').first();
    await handle.focus();
    await expect(handle).toBeFocused();
    await page.keyboard.press('ArrowRight');

    await expect.poll(() => order(page)).toEqual(['Role', 'Name', 'Email']);
    await expect(page.locator('[data-part="reorder-status"]')).toHaveText(
      'Name moved to column 2 of 3',
    );
  });

  test('focus stays on the handle across a move, so the keys can be repeated', async ({ page }) => {
    await setContent(page, REORDERABLE);
    const handle = page.locator('[data-part="drag-handle"][data-col="name"]');
    await handle.focus();
    await expect(handle).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await expect.poll(() => order(page)).toEqual(['Role', 'Name', 'Email']);
    // Reordering re-renders the header row. If focus is lost the column cannot be moved twice
    // without re-finding the handle, which makes the keyboard path unusable in practice.
    await expect(page.locator('[data-part="drag-handle"][data-col="name"]')).toBeFocused();

    // …and a second press must actually move it again.
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => order(page)).toEqual(['Role', 'Email', 'Name']);
  });

  test('the menu is positioned, so it neither reflows the header nor gets clipped', async ({
    page,
  }) => {
    // The common real-world shape: a table inside a rounded, overflow-hidden wrapper. A menu
    // rendered in the header's normal flow is pushed out of reach there.
    await setContent(
      page,
      `<div id="wrap" style="overflow:hidden;border-radius:12px;border:1px solid #ccc;width:520px">
         <empty-tortilla-data-table id="dt" label="Users" reorderable></empty-tortilla-data-table>
       </div>
       <script>
         const dt = document.getElementById('dt');
         dt.columns = [
           { key: 'name', header: 'Name' },
           { key: 'role', header: 'Role' },
           { key: 'email', header: 'Email' },
         ];
         dt.data = [{ name: 'Ada', role: 'Eng', email: 'a@x.com' }];
       </script>`,
    );
    const headerBefore = (await page.locator('[data-part="header-row"]').boundingBox())!;
    await page.locator('[data-part="drag-handle"][data-col="name"]').click();
    const menu = page.locator('empty-tortilla-dropdown-menu[data-col="name"] [data-part="panel"]');
    await expect(menu).toBeVisible();

    // Opening it must not change the header's height.
    const headerAfter = (await page.locator('[data-part="header-row"]').boundingBox())!;
    expect(Math.round(headerAfter.height)).toBe(Math.round(headerBefore.height));
    // `fixed`, so the wrapper's overflow clip cannot cut it off — this table is shorter than
    // its own menu, which an absolutely-positioned panel would not survive.
    expect(await menu.evaluate((el) => getComputedStyle(el).position)).toBe('fixed');

    // And the item is genuinely clickable where it is drawn.
    const item = menu.locator('[data-empty-tortilla-component-name="menu-item"]').nth(1);
    const box = (await item.boundingBox())!;
    expect(box.width).toBeGreaterThan(0);
    const hits = await item.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    });
    expect(hits).toBe(true);

    await item.click();
    await expect.poll(() => order(page)).toEqual(['Role', 'Name', 'Email']);
  });

  test('the menu opens with ArrowDown and focus lands on the first item', async ({ page }) => {
    await setContent(page, REORDERABLE);
    const handle = page.locator('[data-part="drag-handle"][data-col="role"]');
    await handle.focus();
    await expect(handle).toBeFocused();
    await page.keyboard.press('ArrowDown');

    const menu = page.locator('empty-tortilla-dropdown-menu[data-col="role"] [data-part="panel"]');
    await expect(menu).toBeVisible();
    // Focus has to enter the menu, or the arrow keys would keep moving the column instead of
    // walking the items — and the items would be unreachable without a pointer.
    await expect(
      menu.locator('[data-empty-tortilla-component-name="menu-item"]').first(),
    ).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(
      menu.locator('[data-empty-tortilla-component-name="menu-item"]').nth(1),
    ).toBeFocused();

    await page.keyboard.press('Enter');
    await expect.poll(() => order(page)).toEqual(['Name', 'Email', 'Role']);
  });

  test('the menu moves the column through the same path', async ({ page }) => {
    await setContent(page, REORDERABLE);
    const handle = page.locator('[data-part="drag-handle"]').first();
    await handle.click();
    const menu = page.locator('empty-tortilla-dropdown-menu[data-col="name"] [data-part="panel"]');
    await expect(menu).toBeVisible();
    await expect(handle).toHaveAttribute('aria-expanded', 'true');

    // Arrow keys navigate inside the menu, Escape returns focus to the trigger.
    await menu.locator('[data-empty-tortilla-component-name="menu-item"]').nth(1).click();
    await expect.poll(() => order(page)).toEqual(['Role', 'Name', 'Email']);
    await expect(menu).toBeHidden();
  });

  test('Escape closes the menu and puts focus back on the handle', async ({ page }) => {
    await setContent(page, REORDERABLE);
    const handle = page.locator('[data-part="drag-handle"]').first();
    await handle.click();
    await expect(
      page.locator('empty-tortilla-dropdown-menu[data-col="name"] [data-part="panel"]'),
    ).toBeVisible();
    await page
      .locator(
        'empty-tortilla-dropdown-menu[data-col="name"] [data-empty-tortilla-component-name="menu-item"]',
      )
      .nth(1)
      .focus();
    await page.keyboard.press('Escape');
    await expect(
      page.locator('empty-tortilla-dropdown-menu[data-col="name"] [data-part="panel"]'),
    ).toBeHidden();
    // Focus would otherwise fall to <body> when the menu is hidden.
    await expect(page.locator('[data-part="drag-handle"]').first()).toBeFocused();
  });

  test('a click outside closes the menu', async ({ page }) => {
    await setContent(page, REORDERABLE);
    await page.locator('[data-part="drag-handle"]').first().click();
    await expect(
      page.locator('empty-tortilla-dropdown-menu[data-col="name"] [data-part="panel"]'),
    ).toBeVisible();
    await page.locator('#after').click();
    await expect(
      page.locator('empty-tortilla-dropdown-menu[data-col="name"] [data-part="panel"]'),
    ).toBeHidden();
  });

  test('the column header still announces as just its own name', async ({ page }) => {
    await setContent(page, REORDERABLE);
    // A <th>'s accessible name comes from its subtree, which now holds a *named* button.
    expect(await order(page)).toEqual(['Name', 'Role', 'Email']);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('axe passes with a reorder menu open', async ({ page }) => {
    await setContent(page, REORDERABLE);
    await page.locator('[data-part="drag-handle"]').first().click();
    await expect(
      page.locator('empty-tortilla-dropdown-menu[data-col="name"] [data-part="panel"]'),
    ).toBeVisible();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test.describe('grouping', () => {
    test('a group toggles from the keyboard through its button', async ({ page }) => {
      await setContent(
        page,
        `<empty-tortilla-data-table label="People" group-by="team"></empty-tortilla-data-table>`,
      );
      await page.evaluate(() => {
        const el = document.querySelector('empty-tortilla-data-table') as any;
        el.columns = [
          { key: 'name', header: 'Name' },
          { key: 'team', header: 'Team' },
        ];
        el.data = [
          { name: 'A', team: 'X' },
          { name: 'B', team: 'X' },
        ];
      });
      const btn = page.locator('[data-part="group-button"]').first();
      await expect(btn).toHaveAttribute('aria-expanded', 'true');
      await btn.focus();
      await page.keyboard.press('Enter');
      await expect(btn).toHaveAttribute('aria-expanded', 'false');
      await expect(page.locator('tr[data-part="body-row"]')).toHaveCount(0);
      await page.keyboard.press('Space');
      await expect(btn).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator('tr[data-part="body-row"]')).toHaveCount(2);
      expect((await runAxe(page)).violations).toEqual([]);
    });
  });

  test.describe('scrolling wrapper', () => {
    test('becomes a named, focusable region only while it overflows', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 600 });
      await setContent(
        page,
        `<style>[data-part='wrapper'] { overflow-x: auto; }</style>
        <empty-tortilla-data-table label="Wide"></empty-tortilla-data-table>`,
      );
      await page.evaluate(() => {
        const el = document.querySelector('empty-tortilla-data-table') as any;
        el.columns = Array.from({ length: 12 }, (_, i) => ({
          key: `c${i}`,
          header: `Column ${i}`,
        }));
        el.data = [Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`c${i}`, 'value']))];
      });
      const wrapper = page.locator('[data-part="wrapper"]');
      await expect(wrapper).toHaveAttribute('tabindex', '0');
      await expect(wrapper).toHaveAttribute('role', 'region');
      await expect(wrapper).toHaveAttribute('aria-label', 'Wide');
      await page.setViewportSize({ width: 2400, height: 600 });
      await expect(wrapper).not.toHaveAttribute('tabindex', /.*/);
      await expect(wrapper).not.toHaveAttribute('role', /.*/);
    });
  });

  test.describe('expandable rows (childrenKey)', () => {
    const TABLE = `
      <empty-tortilla-data-table id="t" row-id="id" children-key="reports"></empty-tortilla-data-table>
      <script>
        const t = document.getElementById('t');
        t.columns = [{ key: 'name', header: 'Name' }, { key: 'role', header: 'Role' }];
        t.data = [
          { id: 'eng', name: 'Engineering', role: 'Department', reports: [
            { id: 'alice', name: 'Alice', role: 'Admin' },
            { id: 'bob', name: 'Bob', role: 'Dev', reports: [{ id: 'frank', name: 'Frank', role: 'Intern' }] },
          ] },
          { id: 'eve', name: 'Eve', role: 'Contractor' },
        ];
      </script>`;

    test('toggles children by click and keyboard, nesting levels', async ({ page }) => {
      await setContent(page, TABLE);
      const rows = page.locator('[data-part="body-row"]');
      await expect(rows).toHaveCount(2);
      const eng = page.getByRole('button', { name: 'Expand row Engineering' });
      await eng.click();
      await expect(rows).toHaveCount(4);
      await expect(page.getByRole('button', { name: 'Collapse row Engineering' })).toBeVisible();
      await expect(page.locator('[data-row-id="alice"]')).toHaveAttribute('data-level', '1');
      const bob = page.getByRole('button', { name: 'Expand row Bob' });
      await bob.focus();
      await page.keyboard.press('Enter');
      await expect(rows).toHaveCount(5);
      await expect(page.locator('[data-row-id="frank"]')).toHaveAttribute('data-level', '2');
      await page.getByRole('button', { name: 'Collapse row Engineering' }).click();
      await expect(rows).toHaveCount(2);
    });

    test('is a treegrid: the rows are one Tab stop and the inline arrows open and close', async ({
      page,
    }) => {
      await setContent(page, `<button id="before">before</button>${TABLE}`);
      await expect(page.locator('[data-part="table"]')).toHaveAttribute('role', 'treegrid');
      const eng = page.locator('[data-row-id="eng"]');
      await page.locator('#before').focus();
      await page.keyboard.press('Tab');
      await expect(eng).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(eng).toHaveAttribute('aria-expanded', 'true');
      await page.keyboard.press('ArrowRight');
      await expect(page.locator('[data-row-id="alice"]')).toBeFocused();
      await expect(page.locator('[data-row-id="alice"]')).toHaveAttribute('aria-level', '2');
      await page.keyboard.press('ArrowLeft');
      await expect(eng).toBeFocused();
      await page.keyboard.press('ArrowLeft');
      await expect(eng).toHaveAttribute('aria-expanded', 'false');
      await expect(page.locator('[data-part="body-row"]')).toHaveCount(2);
    });

    test('axe audit passes with a row expanded', async ({ page }) => {
      await setContent(page, TABLE);
      await page.getByRole('button', { name: 'Expand row Engineering' }).click();
      await expect(page.locator('[data-part="body-row"]')).toHaveCount(4);
      expect((await runAxe(page)).violations).toEqual([]);
    });
  });

  test.describe('virtualisation (virtualize)', () => {
    const ROWS = Array.from({ length: 1000 }, (_, i) => ({ id: i + 1, name: `Row ${i + 1}` }));
    const mount = async (page: import('@playwright/test').Page, extra = '') => {
      await setContent(
        page,
        `<style>
          [data-part="wrapper"] { height: 400px; overflow: auto; }
          [data-part="body-row"] td { height: 40px; box-sizing: border-box; padding: 0 8px; }
        </style>
        <empty-tortilla-data-table label="Big" row-id="id" virtualize row-height="40" overscan="6" ${extra}></empty-tortilla-data-table>`,
      );
      await page.evaluate((rows) => {
        const el = document.querySelector('empty-tortilla-data-table') as any;
        el.columns = [
          { key: 'id', header: '#' },
          { key: 'name', header: 'Name' },
        ];
        el.data = rows;
      }, ROWS);
    };

    test('renders a window of the 1 000 rows, no more than the viewport plus overscan', async ({
      page,
    }) => {
      await mount(page);
      const rows = page.locator('[data-part="body-row"]');
      // 400 px / 40 px = 10 visible rows, plus 6 of overscan either side at most.
      await expect.poll(async () => rows.count()).toBeLessThanOrEqual(10 + 2 * 6);
      await expect(rows.first()).toHaveAttribute('aria-rowindex', '2');
      await expect(page.locator('[data-part="table"]')).toHaveAttribute('aria-rowcount', '1001');
      await expect(page.locator('[data-part="spacer"]')).toHaveCount(1);
      const scrollHeight = await page
        .locator('[data-part="wrapper"]')
        .evaluate((el) => el.scrollHeight);
      expect(scrollHeight).toBeGreaterThanOrEqual(1000 * 40);
    });

    test('scrolling reveals later rows and drops the first ones', async ({ page }) => {
      await mount(page);
      await page.locator('[data-part="wrapper"]').evaluate((el) => {
        el.scrollTop = 500 * 40;
      });
      await expect(page.locator('[data-part="body-row"][aria-rowindex="502"]')).toBeVisible();
      await expect(page.locator('[data-part="body-row"][aria-rowindex="2"]')).toHaveCount(0);
      await expect(page.locator('[data-part="spacer"]')).toHaveCount(2);
      await expect(page.locator('[data-part="body-row"]').first()).toContainText('Row 4');
    });

    test('scrollToRow(900) lands on that row', async ({ page }) => {
      await mount(page);
      await page.locator('empty-tortilla-data-table').evaluate((el: any) => el.scrollToRow(900));
      const row = page.locator('[data-part="body-row"][aria-rowindex="902"]');
      await expect(row).toBeVisible();
      await expect(row).toContainText('Row 901');
      await expect(row).toBeInViewport();
    });

    test('a focused row stays rendered when the window scrolls away from it', async ({ page }) => {
      await mount(page, 'sortable');
      await page.locator('empty-tortilla-data-table').evaluate((el: any) => el.scrollToRow(300));
      const row = page.locator('[data-part="body-row"][aria-rowindex="302"]');
      await row.evaluate((el) => {
        (el as HTMLElement).tabIndex = 0;
        (el as HTMLElement).focus();
      });
      await page.locator('[data-part="wrapper"]').evaluate((el) => {
        el.scrollTop = 0;
      });
      await expect(page.locator('[data-part="body-row"][aria-rowindex="2"]')).toBeVisible();
      await expect(row).toHaveCount(1);
      await expect(row).toBeFocused();
    });

    test('axe audit passes with virtualised rows', async ({ page }) => {
      await mount(page);
      expect((await runAxe(page)).violations).toEqual([]);
    });
  });
});

test.describe('empty-tortilla-data-table row selection', () => {
  const mount = async (page: import('@playwright/test').Page, mode = 'multiple') => {
    await setContent(
      page,
      `<empty-tortilla-data-table label="People" row-id="id" selection-mode="${mode}"></empty-tortilla-data-table>`,
    );
    await page.locator('empty-tortilla-data-table').evaluate((el: any) => {
      el.columns = [
        { key: 'name', header: 'Name' },
        { key: 'role', header: 'Role' },
      ];
      el.data = [
        { id: 'a', name: 'Alice', role: 'Admin' },
        { id: 'b', name: 'Bob', role: 'Editor' },
        { id: 'c', name: 'Cleo', role: 'Viewer' },
        { id: 'd', name: 'Dan', role: 'Viewer' },
      ];
    });
    await expect(page.locator('[data-part="body-row"]')).toHaveCount(4);
  };
  const row = (page: import('@playwright/test').Page, i: number) =>
    page.locator('[data-part="body-row"]').nth(i);

  test('the rows are one Tab stop; arrows move, Space toggles, Shift+Space ranges, Ctrl+A selects all', async ({
    page,
  }) => {
    await mount(page);
    await page.locator('[data-part="select-all"]').focus();
    await page.keyboard.press('Tab');
    await expect(row(page, 0)).toBeFocused();
    await page.keyboard.press('Space');
    await expect(row(page, 0)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(row(page, 2)).toBeFocused();
    await page.keyboard.press('Shift+Space');
    for (const i of [0, 1, 2]) await expect(row(page, i)).toHaveAttribute('aria-selected', 'true');
    await expect(row(page, 3)).toHaveAttribute('aria-selected', 'false');
    await page.keyboard.press('End');
    await expect(row(page, 3)).toBeFocused();
    await page.keyboard.press('Control+a');
    await expect(row(page, 3)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('[data-part="select-all"]')).toBeChecked();
    // Tab leaves the rows in one press, wherever the stop is.
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('[data-part="select-all"]')).toBeFocused();
  });

  test('the arrows stop at the first and the last row instead of wrapping', async ({ page }) => {
    await mount(page);
    // A page tall enough to scroll: a key the rows did not take would move it.
    await page.evaluate(() => {
      document.body.style.minHeight = '3000px';
    });
    await row(page, 0).focus();
    await page.keyboard.press('ArrowUp');
    await expect(row(page, 0)).toBeFocused();
    await expect(row(page, 0)).toHaveAttribute('tabindex', '0');
    await page.keyboard.press('End');
    await expect(row(page, 3)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(row(page, 3)).toBeFocused();
    await expect(row(page, 3)).toHaveAttribute('tabindex', '0');
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    // Still one step each way from the ends.
    await page.keyboard.press('ArrowUp');
    await expect(row(page, 2)).toBeFocused();
  });

  test('Shift+click on a checkbox selects the range from the last toggled row', async ({
    page,
  }) => {
    await mount(page);
    await row(page, 1).locator('[data-part="select-checkbox"]').click();
    await row(page, 3)
      .locator('[data-part="select-checkbox"]')
      .click({ modifiers: ['Shift'] });
    for (const i of [1, 2, 3]) await expect(row(page, i)).toHaveAttribute('aria-selected', 'true');
    await expect(row(page, 0)).toHaveAttribute('aria-selected', 'false');
    await expect(page.locator('[data-part="select-all"]')).toHaveAttribute(
      'data-state',
      'indeterminate',
    );
    expect(
      await page.locator('[data-part="select-all"]').evaluate((el: any) => el.indeterminate),
    ).toBe(true);
  });

  test('single: Space on the focused row selects it alone', async ({ page }) => {
    await mount(page, 'single');
    await row(page, 0).focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Space');
    await expect(row(page, 1)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Space');
    await expect(row(page, 1)).toHaveAttribute('aria-selected', 'false');
    await expect(row(page, 2)).toHaveAttribute('aria-selected', 'true');
  });

  test('axe audit passes with selection on', async ({ page }) => {
    await mount(page);
    await row(page, 0).locator('[data-part="select-checkbox"]').click();
    expect((await runAxe(page)).violations).toEqual([]);
  });
});

/** A resizable table whose grips sit at each header cell's inline end, as a stylesheet puts them. */
async function setResizable(page: import('@playwright/test').Page, wrap = (t: string) => t) {
  await setContent(
    page,
    `<style>
      body { margin: 0; }
      table { table-layout: fixed; border-collapse: collapse; }
      th { position: relative; text-align: start; }
      [data-part="resize-handle"] { position: absolute; inset-block: 0; inset-inline-end: 0; width: 12px; }
    </style>
    ${wrap('<empty-tortilla-data-table label="Users" resizable></empty-tortilla-data-table>')}
    <div style="height: 3000px"></div>`,
  );
  await page.evaluate(() => {
    const el = document.querySelector('empty-tortilla-data-table') as any;
    el.columns = [
      { key: 'name', header: 'Name', width: 150 },
      { key: 'role', header: 'Role', width: 150 },
    ];
    el.data = [{ name: 'Ada', role: 'Admin' }];
  });
  await expect(page.locator('[data-part="resize-handle"]').first()).toBeAttached();
}

const gripCentre = async (page: import('@playwright/test').Page) => {
  const box = (await page.locator('[data-part="resize-handle"]').first().boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test.describe('empty-tortilla-data-table column resize in RTL', () => {
  test('dragging the grip away from the column (leftwards in RTL) widens it', async ({ page }) => {
    await setResizable(page, (t) => `<div dir="rtl">${t}</div>`);
    const resized = await spyOnEvent(page, 'emptyTortillaDataTableColumnResize');
    const at = await gripCentre(page);
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    await page.mouse.move(at.x - 60, at.y, { steps: 4 });
    await page.mouse.up();
    expect(await resized()).toEqual([{ key: 'name', width: 210 }]);
  });
});

// Real touch, through the engine's protocol: the browser's own pan decision runs, which synthetic events skip.
test.describe('empty-tortilla-data-table column resize touch', { tag: '@mobile' }, () => {
  test.skip(({ browserName }) => !hasTouchInput(browserName), NO_TOUCH_INPUT);
  test.use(TOUCH_CONTEXT);

  test('a touch drag on the grip resizes the column by the distance dragged', async ({ page }) => {
    await setResizable(page);
    const resized = await spyOnEvent(page, 'emptyTortillaDataTableColumnResize');
    const events = await recordPointerEvents(page, '[data-part="resize-handle"]');
    const at = await gripCentre(page);
    // The grip sits on the column's edge, so it travels with the finger.
    await touchDrag(page, at, { x: at.x + 80, y: at.y }, { follows: true });
    expect((await events()).pointercancel).toBeUndefined();
    expect(await resized()).toEqual([{ key: 'name', width: 230 }]);
    expect(
      await page
        .locator('[data-part="resize-handle"]')
        .first()
        .evaluate((el) => getComputedStyle(el).touchAction),
    ).toBe('pan-y');
  });
});

// ─── Audit fixes (2026-11 sweep, batch B01) ─────────────────────────────────────────────────

type Page = import('@playwright/test').Page;

/** A table whose props are set from a script, after the first render (the framework timing). */
async function mountTable(page: Page, attrs: string, props: Record<string, unknown>, before = '') {
  await setContent(
    page,
    `${before}<button id="before">before</button>
    <empty-tortilla-data-table id="dt" label="People" ${attrs}></empty-tortilla-data-table>
    <button id="after">after</button>`,
  );
  await page.evaluate(async (p) => {
    Object.assign(document.getElementById('dt')!, p);
    // The header's composed children (the reorder menus) hydrate lazily after this render and
    // relocate their trigger; let them settle before a test puts focus anywhere.
    await new Promise<void>((r) => requestAnimationFrame(() => r()));
    const els = Array.from(document.querySelectorAll('*')).filter(
      (el: any) => typeof el.componentOnReady === 'function',
    ) as any[];
    await Promise.all(els.map((el) => el.componentOnReady()));
    await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
  }, props);
}

const PEOPLE_COLS = [
  { key: 'name', header: 'Name' },
  { key: 'age', header: 'Age', type: 'number' },
];
const PEOPLE_ROWS = [
  { name: 'Bob', age: 30, team: 'X' },
  { name: 'Alice', age: 25, team: 'Y' },
  { name: 'Cara', age: 41, team: 'X' },
];

test.describe('empty-tortilla-data-table — sorting from the keyboard', () => {
  test('Tab reaches the sort button; Enter and Space sort; focus stays on the button', async ({
    page,
  }) => {
    await mountTable(page, 'sortable', { columns: PEOPLE_COLS, data: PEOPLE_ROWS });
    const th = page.locator('[data-part="header-cell"][data-column="name"]');
    const btn = th.locator('[data-part="sort-button"]');
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(btn).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(th).toHaveAttribute('aria-sort', 'ascending');
    await expect(btn).toBeFocused();
    await page.keyboard.press('Space');
    await expect(th).toHaveAttribute('aria-sort', 'descending');
    await expect(btn).toBeFocused();
    await expect(page.locator('tbody [data-column="name"]').first()).toHaveText('Cara');
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('dragging a resize grip on a sortable table resizes and never sorts', async ({ page }) => {
    await setResizable(page, (t) => t.replace(' resizable', ' resizable sortable'));
    const sorts = await spyOnEvent(page, 'emptyTortillaDataTableSort');
    const resized = await spyOnEvent(page, 'emptyTortillaDataTableColumnResize');
    const at = await gripCentre(page);
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    await page.mouse.move(at.x + 60, at.y, { steps: 4 });
    await page.mouse.up();
    expect(await resized()).toEqual([{ key: 'name', width: 210 }]);
    expect(await sorts()).toEqual([]);
    await expect(page.locator('[data-part="header-cell"]').first()).toHaveAttribute(
      'aria-sort',
      'none',
    );
  });

  test('the keyboard follows the three-step cycle: the third press clears the sort', async ({
    page,
  }) => {
    await mountTable(page, 'sortable', { columns: PEOPLE_COLS, data: PEOPLE_ROWS });
    const sorts = await spyOnEvent(page, 'emptyTortillaDataTableSort');
    const th = page.locator('[data-part="header-cell"][data-column="name"]');
    const btn = th.locator('[data-part="sort-button"]');
    const names = page.locator('tbody [data-column="name"]');
    await expect(th).toHaveAttribute('aria-sort', 'none');
    await expect(btn).toHaveAttribute('data-state', 'none');
    await btn.focus();
    await page.keyboard.press('Enter');
    await expect(names).toHaveText(['Alice', 'Bob', 'Cara']);
    await page.keyboard.press('Space');
    await expect(names).toHaveText(['Cara', 'Bob', 'Alice']);
    await page.keyboard.press('Enter');
    await expect(th).toHaveAttribute('aria-sort', 'none');
    await expect(btn).toHaveAttribute('data-state', 'none');
    await expect(btn.locator('[data-part="sort-indicator"]')).toHaveText('↕');
    await expect(names).toHaveText(['Bob', 'Alice', 'Cara']);
    await expect(btn).toBeFocused();
    expect(await sorts()).toEqual([
      { key: 'name', dir: 'asc' },
      { key: 'name', dir: 'desc' },
      { key: 'name', dir: null },
    ]);
    // Every sortable header saying `none` is valid ARIA.
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('sort-cycle="asc-desc": a sorted table stays sorted', async ({ page }) => {
    await mountTable(page, 'sortable sort-cycle="asc-desc"', {
      columns: PEOPLE_COLS,
      data: PEOPLE_ROWS,
    });
    const th = page.locator('[data-part="header-cell"][data-column="name"]');
    const btn = th.locator('[data-part="sort-button"]');
    await btn.click();
    await btn.click();
    await btn.click();
    await expect(th).toHaveAttribute('aria-sort', 'ascending');
    await expect(page.locator('tbody [data-column="name"]')).toHaveText(['Alice', 'Bob', 'Cara']);
  });
});

test.describe('empty-tortilla-data-table — column resize from the keyboard', () => {
  test('the grip is a named separator in the Tab order; arrows resize by a step', async ({
    page,
  }) => {
    await setResizable(page, (t) => `<button id="before">before</button>${t}`);
    const resized = await spyOnEvent(page, 'emptyTortillaDataTableColumnResize');
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    const grip = page.getByRole('separator', { name: 'Resize Name' });
    await expect(grip).toBeFocused();
    await expect(grip).toHaveAttribute('aria-valuenow', '150');
    await page.keyboard.press('ArrowRight');
    await expect(grip).toHaveAttribute('aria-valuenow', '160');
    await expect(grip).toBeFocused();
    await page.keyboard.press('Home');
    expect(await resized()).toEqual([
      { key: 'name', width: 160 },
      { key: 'name', width: 50 },
    ]);
    // Polled: the width follows the key press by a render (WebKit read 162 here once).
    await expect
      .poll(() =>
        page
          .locator('[data-part="header-cell"]')
          .first()
          .evaluate((el) => (el as HTMLElement).offsetWidth),
      )
      .toBeLessThan(80);
    // The header still announces as just its name.
    await expect(page.getByRole('columnheader', { name: 'Name', exact: true })).toHaveCount(1);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('a grip on a column with no explicit width reports its measured width', async ({ page }) => {
    await mountTable(page, 'resizable', { columns: PEOPLE_COLS, data: PEOPLE_ROWS });
    const grip = page.getByRole('separator', { name: 'Resize Name' });
    const width = await page
      .locator('[data-part="header-cell"]')
      .first()
      .evaluate((el) => Math.round(el.getBoundingClientRect().width));
    await expect(grip).toHaveAttribute('aria-valuenow', String(width));
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('assistive tech gets the width, not ARIA’s default 0–100 range', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'reads the accessibility tree through CDP');
    await setResizable(page);
    const grip = page.getByRole('separator', { name: 'Resize Name' });
    await expect(grip).toHaveAttribute('aria-valuetext', '150 pixels');
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = (await cdp.send('Accessibility.getFullAXTree')) as any;
    const sep = nodes.find(
      (n: any) => n.role?.value === 'separator' && n.name?.value === 'Resize Name',
    );
    const prop = (name: string) => sep.properties.find((p: any) => p.name === name)?.value.value;
    expect(sep.value?.value).toBe(150);
    expect(prop('valuemax')).toBeGreaterThanOrEqual(150);
    // The spoken text is checked on the attribute above, not here: Chromium 161 reports an empty
    // `valuetext` through CDP for any element that has one, a plain slider included.

    // An auto-width column reports its measured width once laid out, and follows a resize of
    // the table without a render.
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-data-table') as any;
      el.columns = [{ key: 'name', header: 'Name' }];
    });
    const th = page.locator('[data-part="header-cell"]').first();
    await page.locator('table').evaluate((t) => (t.style.width = '400px'));
    // Both read on every poll: the one-column render and the table's new width land a frame
    // apart, so a header width read once up front could still be the old layout's.
    await expect
      .poll(async () => [
        Number(await grip.getAttribute('aria-valuenow')),
        await th.evaluate((el) => Math.round(el.getBoundingClientRect().width)),
      ])
      .toEqual([400, 400]);
    await page.locator('table').evaluate((t) => (t.style.width = '300px'));
    await expect.poll(async () => Number(await grip.getAttribute('aria-valuenow'))).toBe(300);
  });

  test('under RTL the arrows mirror: ArrowLeft widens', async ({ page }) => {
    await setResizable(page, (t) => `<div dir="rtl">${t}</div>`);
    const resized = await spyOnEvent(page, 'emptyTortillaDataTableColumnResize');
    await page.getByRole('separator', { name: 'Resize Name' }).focus();
    await page.keyboard.press('ArrowLeft');
    expect(await resized()).toEqual([{ key: 'name', width: 160 }]);
  });

  test('a cancelled pointer drag commits nothing and restores the width', async ({ page }) => {
    await setResizable(page);
    const resized = await spyOnEvent(page, 'emptyTortillaDataTableColumnResize');
    const at = await gripCentre(page);
    const width = await page.evaluate(({ x, y }) => {
      const grip = document.querySelector('[data-part="resize-handle"]')!;
      const fire = (type: string, clientX: number) =>
        grip.dispatchEvent(
          new PointerEvent(type, {
            pointerId: 7,
            isPrimary: true,
            pointerType: 'touch',
            clientX,
            clientY: y,
            bubbles: true,
            cancelable: true,
          }),
        );
      fire('pointerdown', x);
      fire('pointermove', x + 60);
      fire('pointercancel', 0);
      return (grip.closest('th') as HTMLElement).style.width;
    }, at);
    expect(width).toBe('150px');
    expect(await resized()).toEqual([]);
  });
});

test.describe('empty-tortilla-data-table — reorder focus', () => {
  const COLS = [
    { key: 'name', header: 'Name' },
    { key: 'role', header: 'Role' },
    { key: 'email', header: 'Email' },
  ];
  const ROWS = [
    { name: 'Ada', role: 'Eng', email: 'a@x.com' },
    { name: 'Bea', role: 'Ops', email: 'b@x.com' },
  ];

  test('a no-op key on an edge handle does not pull focus back later', async ({ page }) => {
    await mountTable(page, 'reorderable filterable', { columns: COLS, data: ROWS });
    const first = page.locator('[data-part="drag-handle"][data-col="name"]');
    await first.focus();
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowLeft');
    const input = page.locator('[data-part="filter-input"]');
    await input.focus();
    await page.keyboard.type('abc');
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('abc');
  });

  test("the menu's Move later and Move earlier keep focus on the moved column's handle", async ({
    page,
  }) => {
    await mountTable(page, 'reorderable', { columns: COLS, data: ROWS });
    const handle = page.locator('[data-part="drag-handle"][data-col="name"]');
    const items = page.locator(
      'empty-tortilla-dropdown-menu[data-col="name"] [data-empty-tortilla-component-name="menu-item"]',
    );
    // Keyboard.
    await handle.focus();
    await page.keyboard.press('ArrowDown');
    // 'Move earlier' is disabled on the first column, so focus lands on 'Move later'.
    await expect(items.nth(1)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect
      .poll(() =>
        page
          .locator('[data-part="header-cell"]')
          .evaluateAll((els) => els.map((el) => el.getAttribute('data-column'))),
      )
      .toEqual(['role', 'name', 'email']);
    await expect(handle).toBeFocused();
    // Pointer.
    await handle.click();
    await items.nth(1).click();
    await expect
      .poll(() =>
        page
          .locator('[data-part="header-cell"]')
          .evaluateAll((els) => els.map((el) => el.getAttribute('data-column'))),
      )
      .toEqual(['role', 'email', 'name']);
    await expect(handle).toBeFocused();
    await handle.click();
    await items.nth(0).click();
    await expect
      .poll(() =>
        page
          .locator('[data-part="header-cell"]')
          .evaluateAll((els) => els.map((el) => el.getAttribute('data-column'))),
      )
      .toEqual(['role', 'name', 'email']);
    await expect(handle).toBeFocused();
  });
});

test.describe('empty-tortilla-data-table — selection semantics', () => {
  test('with selection on the table is a grid and a selected row is exposed as selected', async ({
    page,
    browserName,
  }) => {
    await mountTable(page, 'row-id="name" selection-mode="multiple"', {
      columns: PEOPLE_COLS,
      data: PEOPLE_ROWS,
    });
    await expect(page.getByRole('grid', { name: 'People' })).toHaveAttribute(
      'aria-multiselectable',
      'true',
    );
    await page.locator('[data-part="select-checkbox"]').nth(1).click();
    expect((await runAxe(page)).violations).toEqual([]);
    if (browserName !== 'chromium') return;
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = (await cdp.send('Accessibility.getFullAXTree')) as any;
    const selected = nodes.filter(
      (n: any) =>
        n.role?.value === 'row' &&
        n.properties?.some((p: any) => p.name === 'selected' && p.value.value === true),
    );
    expect(selected.length).toBe(1);
  });
});

test.describe('empty-tortilla-data-table — focus on the grid itself', () => {
  const table = (page: Page) => page.locator('#dt [data-part="table"]');
  const active = (page: Page) =>
    page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      return el?.getAttribute('data-part') || el?.id || el?.tagName || '';
    });
  /** Where Tab goes from the button above the table (which fits its wrapper: no stop around it). */
  const tabInto = async (page: Page) => {
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    return active(page);
  };

  test('a grid takes focus for its first Tab stop, and is no Tab stop', async ({ page }) => {
    await mountTable(page, 'row-id="name" selection-mode="multiple"', {
      columns: PEOPLE_COLS,
      data: PEOPLE_ROWS,
    });
    await expect(table(page)).toHaveAttribute('role', 'grid');
    await expect(table(page)).toHaveAttribute('tabindex', '-1');
    const byTab = await tabInto(page);
    expect(byTab).toBe('select-all');
    // What NVDA's Tab does in browse mode: focus, by script, on the first thing after its
    // cursor that takes it. Firefox reports the grid as that thing, and it took no focus: the
    // Tab did nothing, at every press (2026-12-13).
    await page.locator('#before').focus();
    await table(page).evaluate((el: HTMLElement) => el.focus());
    expect(await active(page)).toBe(byTab);
    // The table is in no Tab sequence: back from its first stop is what precedes the table.
    await page.keyboard.press('Shift+Tab');
    expect(await active(page)).toBe('before');
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('while its wrapper scrolls, the wrapper is the stop and the grid takes no focus', async ({
    page,
  }) => {
    await mountTable(
      page,
      'row-id="name" selection-mode="multiple"',
      { columns: PEOPLE_COLS, data: PEOPLE_ROWS },
      `<style>
        #dt [data-part="table"] { width: 600px; }
        #dt[data-narrow] [data-part="wrapper"] { width: 160px; }
      </style>`,
    );
    const wrapper = page.locator('#dt [data-part="wrapper"]');
    await expect(wrapper).not.toHaveAttribute('tabindex');
    await expect(table(page)).toHaveAttribute('tabindex', '-1');
    // It scrolls: a Tab stop before the grid, which a reader's own Tab lands on. A grid that
    // took focus too would be one more stop of a touch reader's swipe (TalkBack, 2026-12-13).
    await page.locator('#dt').evaluate((el) => el.setAttribute('data-narrow', ''));
    await expect(wrapper).toHaveAttribute('tabindex', '0');
    await expect(table(page)).not.toHaveAttribute('tabindex');
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(wrapper).toBeFocused();
    await page.keyboard.press('Tab');
    expect(await active(page)).toBe('select-all');
    expect((await runAxe(page)).violations).toEqual([]);
    // It fits again: no stop around the grid, and the grid takes focus for its first one.
    await page.locator('#dt').evaluate((el) => el.removeAttribute('data-narrow'));
    await expect(wrapper).not.toHaveAttribute('tabindex');
    await expect(table(page)).toHaveAttribute('tabindex', '-1');
    await page.locator('#before').focus();
    await table(page).evaluate((el: HTMLElement) => el.focus());
    expect(await active(page)).toBe('select-all');
  });

  test('with no control in the header the grid hands focus to the rows’ stop', async ({ page }) => {
    await mountTable(page, 'row-id="name" selection-mode="single"', {
      columns: PEOPLE_COLS,
      data: PEOPLE_ROWS,
    });
    await expect(table(page)).toHaveAttribute('tabindex', '-1');
    await page.locator('#before').focus();
    await table(page).evaluate((el: HTMLElement) => el.focus());
    await expect(page.locator('[data-part="body-row"]').first()).toBeFocused();
    expect(await tabInto(page)).toBe('body-row');
  });

  test('a treegrid does the same; a plain table takes no focus', async ({ page }) => {
    await mountTable(page, 'row-id="name" children-key="reports"', {
      columns: PEOPLE_COLS,
      data: [{ name: 'Ada', age: 36, reports: [{ name: 'Bob', age: 28 }] }],
    });
    await expect(table(page)).toHaveAttribute('role', 'treegrid');
    await expect(table(page)).toHaveAttribute('tabindex', '-1');
    await page.locator('#before').focus();
    await table(page).evaluate((el: HTMLElement) => el.focus());
    await expect(page.locator('[data-part="body-row"]').first()).toBeFocused();
    // No rows to move between: a table, which no reader is told takes focus.
    await page.locator('#dt').evaluate((el: any) => (el.childrenKey = undefined));
    await expect(table(page)).not.toHaveAttribute('role');
    await expect(table(page)).not.toHaveAttribute('tabindex');
    await page.locator('#before').focus();
    await table(page).evaluate((el: HTMLElement) => el.focus());
    await expect(page.locator('#before')).toBeFocused();
  });

  test('a press on a part of the grid that takes no focus leaves focus on nothing, as before', async ({
    page,
  }) => {
    await mountTable(page, 'row-id="name" selection-mode="multiple"', {
      columns: PEOPLE_COLS,
      data: PEOPLE_ROWS,
    });
    await page.locator('#before').focus();
    // A header's text: not a control (the column does not sort).
    await page.locator('#dt thead [data-column="name"]').click();
    expect(await active(page)).toBe('BODY');
    // A press in a row is the row's.
    await page.locator('#dt tbody [data-column="name"]').nth(1).click();
    await expect(page.locator('[data-part="body-row"]').nth(1)).toBeFocused();
  });
});

test.describe('empty-tortilla-data-table — clicks on the body', () => {
  /**
   * Counts the `click`, `mousedown` and `mouseup` listeners each element carries: what a
   * browser reads as "takes a click" and a screen reader says as "clickable".
   */
  const countClickListeners = (page: Page) =>
    page.addInitScript(() => {
      const counts = new WeakMap<EventTarget, number>();
      const heard = ['click', 'mousedown', 'mouseup'];
      const add = EventTarget.prototype.addEventListener;
      const remove = EventTarget.prototype.removeEventListener;
      EventTarget.prototype.addEventListener = function (this: EventTarget, type: string) {
        if (heard.includes(type)) counts.set(this, (counts.get(this) ?? 0) + 1);
        // eslint-disable-next-line prefer-rest-params
        return add.apply(this, arguments as never);
      } as typeof add;
      EventTarget.prototype.removeEventListener = function (this: EventTarget, type: string) {
        if (heard.includes(type)) counts.set(this, Math.max(0, (counts.get(this) ?? 0) - 1));
        // eslint-disable-next-line prefer-rest-params
        return remove.apply(this, arguments as never);
      } as typeof remove;
      (window as any).__clickListeners = (el: Element) => counts.get(el) ?? 0;
    });
  /** The body rows and cells (and the table around them) that carry such a listener. */
  const clickable = (page: Page) =>
    page.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          '#dt, #dt [data-part="table"], #dt tbody, #dt tbody tr, #dt tbody td',
        ),
      )
        .filter((el) => (window as any).__clickListeners(el) > 0)
        .map((el) => el.getAttribute('data-part') ?? el.tagName.toLowerCase()),
    );
  const nextTask = (page: Page) =>
    page.evaluate(() => new Promise<void>((r) => setTimeout(() => r(), 0)));
  const cell = (page: Page, row: string, column: string) =>
    page.locator(`#dt [data-row-id="${row}"] [data-part="body-cell"][data-column="${column}"]`);

  for (const [name, attrs] of [
    ['a plain table', 'row-id="name"'],
    ['a table with single selection', 'row-id="name" selection-mode="single"'],
    ['a table with multiple selection', 'row-id="name" selection-mode="multiple"'],
    ['a grouped table', 'row-id="name" group-by="team"'],
  ] as const) {
    test(`${name}: no body row or cell carries a click listener, before or after a click`, async ({
      page,
    }) => {
      await countClickListeners(page);
      await mountTable(page, attrs, { columns: PEOPLE_COLS, data: PEOPLE_ROWS });
      expect(await clickable(page)).toEqual([]);
      await cell(page, 'Alice', 'name').click();
      await nextTask(page);
      expect(await clickable(page)).toEqual([]);
    });
  }

  test('a click on a cell is the cell’s and the row’s; two quick ones are a double-click', async ({
    page,
  }) => {
    await mountTable(page, 'row-id="name"', { columns: PEOPLE_COLS, data: PEOPLE_ROWS });
    const cellClicks = await spyOnEvent<{ key: string; value: unknown; rowId: string }>(
      page,
      'emptyTortillaDataTableCellClick',
    );
    const rowClicks = await spyOnEvent<{ rowId: string }>(page, 'emptyTortillaDataTableRowClick');
    const cellDbl = await spyOnEvent<{ key: string; rowId: string }>(
      page,
      'emptyTortillaDataTableCellDblClick',
    );
    const rowDbl = await spyOnEvent<{ rowId: string }>(page, 'emptyTortillaDataTableRowDblClick');

    await cell(page, 'Alice', 'age').click();
    await expect.poll(rowClicks).toHaveLength(1);
    expect((await cellClicks()).map((c) => [c.rowId, c.key, c.value])).toEqual([
      ['Alice', 'age', 25],
    ]);
    expect((await rowClicks()).map((c) => c.rowId)).toEqual(['Alice']);

    await cell(page, 'Cara', 'name').dblclick();
    await expect.poll(rowDbl).toHaveLength(1);
    expect((await cellDbl()).map((c) => [c.rowId, c.key])).toEqual([['Cara', 'name']]);
    // The two clicks of a double-click are no clicks of their own.
    await page.waitForTimeout(350);
    expect(await rowClicks()).toHaveLength(1);
    expect(await cellClicks()).toHaveLength(1);
  });

  test('new rows are heard with their own data after the table renders again', async ({ page }) => {
    await mountTable(page, 'row-id="name"', { columns: PEOPLE_COLS, data: PEOPLE_ROWS });
    const rowClicks = await spyOnEvent<{ rowId: string; row: { age: number } }>(
      page,
      'emptyTortillaDataTableRowClick',
    );
    await page.evaluate(() => {
      (document.getElementById('dt') as any).data = [
        { name: 'Alice', age: 26, team: 'Y' },
        { name: 'Dan', age: 52, team: 'Z' },
      ];
    });
    await expect(cell(page, 'Dan', 'name')).toBeVisible();
    await cell(page, 'Alice', 'name').click();
    await cell(page, 'Dan', 'age').click();
    await expect.poll(rowClicks).toHaveLength(2);
    expect((await rowClicks()).map((c) => [c.rowId, c.row.age])).toEqual([
      ['Alice', 26],
      ['Dan', 52],
    ]);
  });

  test('a click stopped inside the cell is not the row’s; one stopped above the table still is', async ({
    page,
  }) => {
    await mountTable(page, 'row-id="name"', { columns: PEOPLE_COLS, data: PEOPLE_ROWS });
    const rowClicks = await spyOnEvent<{ rowId: string }>(page, 'emptyTortillaDataTableRowClick');
    await page.evaluate(async () => {
      // A consumer's own control in a cell, which keeps its click to itself.
      const dt = document.getElementById('dt') as any;
      dt.renderCell = (value: unknown, col: { key: string }) => {
        if (col.key !== 'name') return String(value);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'open';
        button.textContent = `Open ${String(value)}`;
        button.addEventListener('click', (e) => {
          e.stopPropagation();
          (window as any).__opened = String(value);
        });
        return button;
      };
      // And a page that stops every click somewhere above the table (a dialog's panel does).
      document.querySelector('main')!.addEventListener('click', (e) => e.stopPropagation());
      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    });

    await page.locator('#dt [data-row-id="Bob"] button.open').click();
    expect(await page.evaluate(() => (window as any).__opened)).toBe('Bob');
    await cell(page, 'Cara', 'age').click();
    await expect.poll(rowClicks).toHaveLength(1);
    // The button's click never became a row click, also once the 250 ms of a click are over.
    await page.waitForTimeout(350);
    expect((await rowClicks()).map((c) => c.rowId)).toEqual(['Cara']);
  });

  test('a single-selection row is selected by a click, not by one on a control inside it', async ({
    page,
  }) => {
    await mountTable(page, 'row-id="name" selection-mode="single"', {
      columns: PEOPLE_COLS,
      data: PEOPLE_ROWS,
    });
    const row = (id: string) => page.locator(`#dt [data-row-id="${id}"]`);
    await cell(page, 'Alice', 'name').click();
    await expect(row('Alice')).toHaveAttribute('aria-selected', 'true');
    await page.evaluate(async () => {
      const dt = document.getElementById('dt') as any;
      dt.renderCell = (value: unknown, col: { key: string }) => {
        if (col.key !== 'name') return String(value);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'open';
        button.textContent = `Open ${String(value)}`;
        return button;
      };
      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    });
    await page.locator('#dt [data-row-id="Cara"] button.open').click();
    await expect(row('Cara')).toHaveAttribute('aria-selected', 'false');
    await expect(row('Alice')).toHaveAttribute('aria-selected', 'true');
    await cell(page, 'Cara', 'age').click();
    await expect(row('Cara')).toHaveAttribute('aria-selected', 'true');
  });

  test('a group row is toggled by a click anywhere on it and by its button', async ({ page }) => {
    await mountTable(page, 'row-id="name" group-by="team"', {
      columns: PEOPLE_COLS,
      data: PEOPLE_ROWS,
    });
    const button = page.locator('#dt [data-part="group-button"]').first();
    const groupCell = page.locator('#dt [data-part="group-cell"]').first();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    // The cell around the button, at its far end: the row's own click.
    const box = (await groupCell.boundingBox())!;
    await page.mouse.click(box.x + box.width - 6, box.y + box.height / 2);
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  test('moved into a shadow root, the table hears clicks from that root', async ({ page }) => {
    await mountTable(page, 'row-id="name"', { columns: PEOPLE_COLS, data: PEOPLE_ROWS });
    const rowClicks = await spyOnEvent<{ rowId: string }>(page, 'emptyTortillaDataTableRowClick');
    await page.evaluate(async () => {
      const box = document.createElement('div');
      document.querySelector('main')!.append(box);
      box.attachShadow({ mode: 'open' }).append(document.getElementById('dt')!);
      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    });
    await page.locator('[data-row-id="Bob"] [data-part="body-cell"][data-column="name"]').click();
    await expect.poll(rowClicks).toHaveLength(1);
    expect((await rowClicks()).map((c) => c.rowId)).toEqual(['Bob']);
  });
});

test.describe('empty-tortilla-data-table — pagination', () => {
  const ROWS = [{ name: 'A' }, { name: 'B' }, { name: 'C' }];

  test('paging inside a form does not submit it', async ({ page }) => {
    await setContent(
      page,
      `<form id="f" onsubmit="event.preventDefault(); window.__submits = (window.__submits || 0) + 1">
        <empty-tortilla-data-table id="dt" label="People" paginate page-size="1"></empty-tortilla-data-table>
      </form>`,
    );
    await page.evaluate((rows) => {
      Object.assign(document.getElementById('dt')!, { columns: [{ key: 'name' }], data: rows });
    }, ROWS);
    await page.locator('[data-part="pagination-next-button"]').click();
    await expect(page.locator('[data-part="pagination-info"]')).toContainText('Page 2');
    expect(await page.evaluate(() => (window as any).__submits ?? 0)).toBe(0);
  });

  test('Enter on Next up to the last page keeps focus on it (aria-disabled, not disabled)', async ({
    page,
  }) => {
    await mountTable(page, 'paginate page-size="1"', { columns: [{ key: 'name' }], data: ROWS });
    const next = page.locator('[data-part="pagination-next-button"]');
    const prev = page.locator('[data-part="pagination-previous-button"]');
    await next.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="pagination-info"]')).toContainText('Page 3 of 3');
    await expect(next).toHaveAttribute('aria-disabled', 'true');
    await expect(next).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="pagination-info"]')).toContainText('Page 3 of 3');
    await prev.focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await expect(prev).toHaveAttribute('aria-disabled', 'true');
    await expect(prev).toBeFocused();
    expect((await runAxe(page)).violations).toEqual([]);
  });
});

test.describe('empty-tortilla-data-table — group rows', () => {
  const TEAM = [
    { name: 'Alice', team: 'A', sub: 's1' },
    { name: 'Dan', team: 'A', sub: 's2' },
    { name: 'Bob', team: 'B', sub: 's1' },
  ];
  const COLS = [
    { key: 'name', header: 'Name' },
    { key: 'team', header: 'Team' },
  ];

  test('with renderGroupCell the group row still toggles from the keyboard and keeps focus', async ({
    page,
  }) => {
    await mountTable(page, 'group-by="team"', { columns: COLS, data: TEAM });
    await page.evaluate(() => {
      (document.getElementById('dt') as any).renderGroupCell = ({ groupValue, count }: any) => {
        const el = document.createElement('span');
        const name = document.createElement('strong');
        name.textContent = groupValue;
        el.append(name, ` (${count})`);
        return el;
      };
    });
    const btn = page.locator('[data-part="group-button"]').first();
    const row = page.locator('[data-part="group-row"]').first();
    await expect(btn.locator('strong')).toHaveText('A');
    // A treegrid: the group row is the Tab stop, its button leaves the Tab order to it.
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(row).toBeFocused();
    await expect(row).toHaveAttribute('aria-level', '1');
    await page.keyboard.press('Enter');
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    await expect(row).toHaveAttribute('aria-expanded', 'false');
    await expect(row).toBeFocused();
    await page.keyboard.press('Space');
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    await expect(row).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-part="body-row"]').first()).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(row).toBeFocused();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('nested group indent sits on the inline start, so it mirrors under RTL', async ({
    page,
  }) => {
    await mountTable(page, 'group-by="team,sub" dir="rtl"', { columns: COLS, data: TEAM });
    const depth1 = page.locator('[data-part="group-row"][data-depth="1"] [data-part="group-cell"]');
    await expect(depth1.first()).toBeAttached();
    expect(await depth1.first().evaluate((el) => getComputedStyle(el).paddingRight)).toBe('36px');
  });

  test('a stylesheet changes the indent through its custom properties, no !important', async ({
    page,
  }) => {
    await mountTable(
      page,
      'group-by="team,sub" group-cell-class="tight"',
      { columns: COLS, data: TEAM },
      `<style>.tight { --empty-tortilla-data-table-group-indent: 4px; --empty-tortilla-data-table-group-indent-step: 8px; }</style>`,
    );
    const cell = (depth: number) =>
      page
        .locator(`[data-part="group-row"][data-depth="${depth}"] [data-part="group-cell"]`)
        .first();
    await expect(cell(1)).toHaveClass('tight');
    expect(await cell(0).evaluate((el) => getComputedStyle(el).paddingLeft)).toBe('4px');
    expect(await cell(1).evaluate((el) => getComputedStyle(el).paddingLeft)).toBe('12px');
  });

  test('a zero base indent written as 0px keeps the per-level step', async ({ page }) => {
    await mountTable(
      page,
      'group-by="team,sub" group-cell-class="flush"',
      { columns: COLS, data: TEAM },
      `<style>.flush { --empty-tortilla-data-table-group-indent: 0px; --empty-tortilla-data-table-group-indent-step: 8px; }</style>`,
    );
    const cell = (depth: number) =>
      page
        .locator(`[data-part="group-row"][data-depth="${depth}"] [data-part="group-cell"]`)
        .first();
    await expect(cell(1)).toHaveClass('flush');
    expect(await cell(0).evaluate((el) => getComputedStyle(el).paddingLeft)).toBe('0px');
    expect(await cell(1).evaluate((el) => getComputedStyle(el).paddingLeft)).toBe('8px');
  });
});

test.describe('empty-tortilla-data-table — declarative columns follow their children', () => {
  test("a column child's header change, removal and insertion are reflected", async ({ page }) => {
    await setDataTable(page, {
      declarativeColumns: true,
      data: [{ name: 'Ada', role: 'Eng', age: 3 }],
    });
    const headers = page.locator('[data-part="header-cell"]');
    await expect(headers).toHaveText(['Name', 'Role']);
    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-data-table-column') as any).header = 'Nom';
    });
    await expect(headers).toHaveText(['Nom', 'Role']);
    await page.evaluate(() => {
      document.querySelectorAll('empty-tortilla-data-table-column')[1].remove();
    });
    await expect(headers).toHaveText(['Nom']);
    await page.evaluate(() => {
      const c = document.createElement('empty-tortilla-data-table-column') as any;
      c.colKey = 'age';
      c.header = 'Age';
      document.querySelector('empty-tortilla-data-table')!.appendChild(c);
    });
    await expect(headers).toHaveText(['Nom', 'Age']);
  });
});

test.describe('empty-tortilla-data-table — render props keep listeners', () => {
  test('a button returned by renderCell answers click and Enter', async ({ page }) => {
    await mountTable(page, '', { columns: PEOPLE_COLS, data: PEOPLE_ROWS });
    await page.evaluate(() => {
      (window as any).__edits = [];
      (document.getElementById('dt') as any).renderCell = (v: unknown, col: any) => {
        if (col.key !== 'name') return String(v);
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = `Edit ${v}`;
        b.addEventListener('click', () => (window as any).__edits.push(v));
        return b;
      };
    });
    const edit = page.getByRole('button', { name: 'Edit Alice' });
    await edit.click();
    await edit.focus();
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => (window as any).__edits)).toEqual(['Alice', 'Alice']);
  });

  const freshButtons = () => {
    (document.getElementById('dt') as any).renderCell = (v: unknown, col: any) => {
      if (col.key !== 'name') return String(v);
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `Edit ${v}`;
      return b;
    };
  };

  test('a focused control a render prop returned stays focused across an unrelated re-render', async ({
    page,
  }) => {
    await mountTable(page, '', { columns: PEOPLE_COLS, data: PEOPLE_ROWS });
    await page.evaluate(freshButtons);
    const edit = page.getByRole('button', { name: 'Edit Alice' });
    await edit.focus();
    const before = await edit.elementHandle();
    await page.evaluate(() => ((document.getElementById('dt') as any).label = 'Personnes'));
    await expect(page.locator('[data-part="table"]')).toHaveAttribute('aria-label', 'Personnes');
    await expect(edit).toBeFocused();
    // Equal markup: the node in place is kept, not swapped for the fresh one.
    expect(await before!.evaluate((el) => el.isConnected)).toBe(true);
  });

  test('when the focused content changes, focus moves to its replacement', async ({ page }) => {
    await mountTable(page, '', { columns: PEOPLE_COLS, data: PEOPLE_ROWS });
    await page.evaluate(freshButtons);
    await page.getByRole('button', { name: 'Edit Alice' }).focus();
    await page.evaluate(() => {
      const dt = document.getElementById('dt') as any;
      dt.data = dt.data.map((r: any) => (r.name === 'Alice' ? { ...r, name: 'Alicia' } : r));
    });
    await expect(page.getByRole('button', { name: 'Edit Alicia' })).toBeFocused();
  });

  test('Tab through links a render prop returned keeps focus as the virtual window shifts', async ({
    page,
  }) => {
    await mountTable(
      page,
      'virtualize row-height="40" row-id="id"',
      {
        columns: [
          { key: 'id', header: '#' },
          { key: 'name', header: 'Name' },
        ],
        data: Array.from({ length: 300 }, (_, i) => ({ id: i + 1, name: `R${i + 1}` })),
      },
      `<style>[data-part="wrapper"] { height: 200px; overflow: auto; } td { height: 40px; box-sizing: border-box; }</style>`,
    );
    await page.evaluate(() => {
      (document.getElementById('dt') as any).renderCell = (v: unknown, col: any) => {
        if (col.key !== 'name') return String(v);
        const a = document.createElement('a');
        a.href = `#u${v}`;
        a.textContent = `Open ${v}`;
        return a;
      };
    });
    await expect(page.getByRole('link', { name: 'Open R1', exact: true })).toBeAttached();
    await page.getByRole('link', { name: 'Open R1', exact: true }).focus();
    for (let i = 2; i <= 12; i++) {
      await page.keyboard.press('Tab');
      await expect(page.getByRole('link', { name: `Open R${i}`, exact: true })).toBeFocused();
      // At a person's pace: the window re-renders for the scroll the focus move caused.
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
      );
    }
  });
});

test.describe('empty-tortilla-data-table — virtualisation, audit fixes', () => {
  const STYLE = `<style>
    [data-part="wrapper"] { height: 400px; overflow: auto; }
    [data-part="body-row"] td, [data-part="group-row"] td { height: 40px; box-sizing: border-box; padding: 0 8px; }
  </style>`;
  const rows = (n: number) =>
    Array.from({ length: n }, (_, i) => ({
      id: i + 1,
      name: `Row ${i + 1}`,
      team: `T${Math.floor(i / 10)}`,
    }));
  const COLS = [
    { key: 'id', header: '#' },
    { key: 'name', header: 'Name' },
  ];
  const bodyRows = (page: Page) => page.locator('tbody > tr[data-part="body-row"]');

  test('30 000 rows assigned before hydration never put more than a window in the DOM', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as any).__peak = 0;
      new MutationObserver(() => {
        const n = document.querySelectorAll('tbody > tr[data-part="body-row"]').length;
        if (n > (window as any).__peak) (window as any).__peak = n;
      }).observe(document, { childList: true, subtree: true });
    });
    await setContent(
      page,
      `${STYLE}<empty-tortilla-data-table id="dt" label="Big" row-id="id" virtualize></empty-tortilla-data-table>
      <script>
        const dt = document.getElementById('dt');
        dt.columns = [{ key: 'id', header: '#' }, { key: 'name', header: 'Name' }];
        dt.data = Array.from({ length: 30000 }, (_, i) => ({ id: i + 1, name: 'Row ' + (i + 1) }));
      </script>`,
    );
    await expect(bodyRows(page).first()).toBeAttached();
    expect(await page.evaluate(() => (window as any).__peak)).toBeLessThan(100);
  });

  test('a focused row 4000 rows away keeps the rendered rows to a window', async ({ page }) => {
    await mountTable(
      page,
      'row-id="id" virtualize row-height="40" selection-mode="multiple"',
      { columns: COLS, data: rows(5000) },
      STYLE,
    );
    await page.locator('[data-row-id="3"] [data-part="select-checkbox"]').click();
    await page.locator('[data-part="wrapper"]').evaluate((el) => {
      el.scrollTop = 4000 * 40;
    });
    await expect(page.locator('[data-row-id="4002"]')).toBeAttached();
    expect(await bodyRows(page).count()).toBeLessThan(60);
    // The focused row is kept, on its own between spacers, and focus stays on the checkbox
    // that had it, although the patch moved the row.
    await expect(page.locator('[data-row-id="3"]')).toHaveCount(1);
    await expect(page.locator('[data-row-id="3"] [data-part="select-checkbox"]')).toBeFocused();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('after focus leaves to the page, scrolling the table does not pull it back', async ({
    page,
  }) => {
    await mountTable(
      page,
      'row-id="id" virtualize row-height="40" selection-mode="multiple"',
      { columns: COLS, data: rows(1000) },
      `${STYLE}<p id="blank">Some page text.</p>`,
    );
    await page.locator('[data-row-id="2"] [data-column="name"]').click();
    await expect(page.locator('[data-row-id="2"]')).toBeFocused();
    await page.locator('#blank').click();
    await expect(page.locator('[data-row-id="2"]')).not.toBeFocused();
    await page.locator('[data-part="wrapper"]').evaluate((el) => {
      el.scrollTop = 500 * 40;
    });
    await expect(page.locator('[data-row-id="502"]')).toBeAttached();
    // negative check: scrolling the focused row out of the window moves focus nowhere
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BODY');
  });

  test('virtualize + groupBy: a focused data row stays rendered and focused when the wrapper scrolls away', async ({
    page,
  }) => {
    await mountTable(
      page,
      'row-id="id" virtualize row-height="40" group-by="team" selection-mode="multiple"',
      { columns: COLS, data: rows(200) },
      STYLE,
    );
    const row = page.locator('[data-row-id="2"]');
    await row.locator('[data-column="name"]').click();
    await expect(row).toBeFocused();
    await expect(row).toHaveAttribute('aria-rowindex', '4');
    await page.locator('[data-part="wrapper"]').evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    await expect(page.locator('[data-row-id="200"]')).toBeAttached();
    await expect(row).toHaveCount(1);
    await expect(row).toBeFocused();
  });

  test('End and Home reach the ends of the whole set; the edges stay put', async ({ page }) => {
    await mountTable(
      page,
      'row-id="id" virtualize row-height="40" selection-mode="multiple"',
      { columns: COLS, data: rows(1000) },
      STYLE,
    );
    const focusedIndex = () =>
      page.evaluate(() => document.activeElement?.getAttribute('aria-rowindex'));
    await page.locator('[data-row-id="1"] [data-column="name"]').click();
    await page.keyboard.press('ArrowUp');
    await expect.poll(focusedIndex).toBe('2');
    await page.keyboard.press('End');
    await expect.poll(focusedIndex).toBe('1001');
    await page.keyboard.press('ArrowDown');
    await expect.poll(focusedIndex).toBe('1001');
    await page.keyboard.press('ArrowUp');
    await expect.poll(focusedIndex).toBe('1000');
    await page.keyboard.press('Home');
    await expect.poll(focusedIndex).toBe('2');
  });

  test('a virtualised wrapper whose data arrives after the first render is a named region', async ({
    page,
  }) => {
    await mountTable(page, 'row-id="id" virtualize', { columns: COLS, data: rows(1000) }, STYLE);
    const wrapper = page.locator('[data-part="wrapper"]');
    await expect(wrapper).toHaveAttribute('role', 'region');
    await expect(wrapper).toHaveAttribute('aria-label', 'People');
    await expect(wrapper).toHaveAttribute('tabindex', '0');
  });

  test('an empty virtualised table has no Tab stop on its wrapper', async ({ page }) => {
    await mountTable(page, 'row-id="id" virtualize', { columns: COLS, data: [] }, STYLE);
    await expect(page.locator('[data-part="empty"]')).toBeAttached();
    // negative check: the empty table gains no Tab stop once it settles
    await page.waitForTimeout(50);
    await expect(page.locator('[data-part="wrapper"]')).not.toHaveAttribute('tabindex', /.*/);
  });

  test("the wrapper region's name follows a changed label", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 600 });
    await mountTable(
      page,
      'row-id="id"',
      {
        columns: Array.from({ length: 12 }, (_, i) => ({ key: `c${i}`, header: `Column ${i}` })),
        data: [Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`c${i}`, 'value']))],
      },
      `<style>[data-part='wrapper'] { overflow-x: auto; }</style>`,
    );
    const wrapper = page.locator('[data-part="wrapper"]');
    await expect(wrapper).toHaveAttribute('aria-label', 'People');
    await page.evaluate(() => ((document.getElementById('dt') as any).label = 'Personnes'));
    await expect(wrapper).toHaveAttribute('aria-label', 'Personnes');
  });
});

test.describe("empty-tortilla-data-table — dates in the reader's time zone", () => {
  test.use({ timezoneId: 'America/New_York', locale: 'en-US' });

  test('a date-only string shows that day west of UTC, and dates sort by value', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-data-table id="dt" label="Joined" sortable locale="en-US"></empty-tortilla-data-table>`,
    );
    await page.evaluate(() => {
      Object.assign(document.getElementById('dt')!, {
        columns: [
          { key: 'name', header: 'Name' },
          { key: 'joined', header: 'Joined', type: 'date' },
        ],
        data: [
          { name: 'A', joined: '2021-03-14' },
          { name: 'B', joined: '2020-12-01' },
          { name: 'C', joined: '2021-01-05' },
        ],
      });
    });
    const joined = page.locator('tbody [data-column="joined"]');
    await expect(joined).toHaveText(['3/14/2021', '12/1/2020', '1/5/2021']);
    await page.locator('[data-column="joined"] [data-part="sort-button"]').click();
    await expect(page.locator('tbody [data-column="name"]')).toHaveText(['B', 'C', 'A']);
  });
});
