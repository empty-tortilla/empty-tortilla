import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

const BARE = `<empty-tortilla-data-table-primitive label="Users"></empty-tortilla-data-table-primitive>`;

// The HTML parser silently drops <thead>, <tbody>, <tfoot>, <tr>, <th>, <td>
// when they appear outside a <table> context (WHATWG "in body" insertion mode
// treats them as parse errors and ignores the token). So the natural markup
// `<empty-tortilla-data-table-primitive><thead slot="header">…` would never
// produce those nodes in the DOM. Sidestep the parser by building the sections
// inside a <template><table>…</table></template>, then reparent them into the
// primitive. The inline <script> runs during body parsing — before the deferred
// module script that loads Stencil — so the children are in place when the
// component hydrates and its slot polyfill projects them into the shell table.
const buildSections = (id: string, body: string) => `
  <script>
    (function () {
      var p = document.getElementById('${id}');
      var t = document.createElement('template');
      t.innerHTML = '<table>${body}</table>';
      var src = t.content.querySelector('table');
      while (src.firstElementChild) p.appendChild(src.firstElementChild);
    })();
  </script>
`;

const WITH_DATA = `
  <empty-tortilla-data-table-primitive id="dtp-with-data" label="Users"></empty-tortilla-data-table-primitive>
  ${buildSections(
    'dtp-with-data',
    '<thead slot="header"><tr><th scope="col">Name</th><th scope="col">Role</th></tr></thead>' +
      '<tbody><tr><td>Alice</td><td>Admin</td></tr><tr><td>Bob</td><td>Editor</td></tr></tbody>',
  )}
`;

const WITH_FOOTER = `
  <empty-tortilla-data-table-primitive id="dtp-with-footer" label="Users"></empty-tortilla-data-table-primitive>
  ${buildSections(
    'dtp-with-footer',
    '<thead slot="header"><tr><th scope="col">Name</th></tr></thead>' +
      '<tbody><tr><td>Alice</td></tr></tbody>' +
      '<tfoot slot="footer"><tr><td>1 user</td></tr></tfoot>',
  )}
`;

test.describe('empty-tortilla-data-table-primitive', () => {
  // ── Rendering ────────────────────────────────────────────────────────────────

  test('renders root, wrapper, and table data-parts', async ({ page }) => {
    await setContent(page, BARE);
    // An empty table has zero height, so toBeVisible() would incorrectly report
    // hidden. Check existence instead.
    await expect(
      page.locator('[data-empty-tortilla-component-name="data-table-primitive"]'),
    ).toHaveCount(1);
    await expect(page.locator('[data-part="wrapper"]')).toHaveCount(1);
    await expect(page.locator('[data-part="table"]')).toHaveCount(1);
  });

  test('sets aria-label on the table from label prop', async ({ page }) => {
    await setContent(page, BARE);
    await expect(page.locator('[data-part="table"]')).toHaveAttribute('aria-label', 'Users');
  });

  test('header slot renders inside table', async ({ page }) => {
    await setContent(page, WITH_DATA);
    const th = page.locator('[data-part="table"] thead th');
    await expect(th).toHaveCount(2);
    await expect(th.nth(0)).toContainText('Name');
    await expect(th.nth(1)).toContainText('Role');
  });

  test('default slot renders body rows inside table', async ({ page }) => {
    await setContent(page, WITH_DATA);
    const rows = page.locator('[data-part="table"] tbody tr');
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText('Alice');
    await expect(rows.nth(1)).toContainText('Bob');
  });

  test('footer slot renders tfoot inside table', async ({ page }) => {
    await setContent(page, WITH_FOOTER);
    await expect(page.locator('[data-part="table"] tfoot')).toHaveCount(1);
    await expect(page.locator('[data-part="table"] tfoot td')).toContainText('1 user');
  });

  test('renders caption element when caption prop is set', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-data-table-primitive caption="User list"></empty-tortilla-data-table-primitive>`,
    );
    await expect(page.locator('[data-part="caption"]')).toBeVisible();
    await expect(page.locator('[data-part="caption"]')).toContainText('User list');
  });

  test('does not render caption element when caption prop is absent', async ({ page }) => {
    await setContent(page, BARE);
    await expect(page.locator('[data-part="caption"]')).toHaveCount(0);
  });

  // ── Loading state ────────────────────────────────────────────────────────────

  test('loading=true sets aria-busy on table', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-data-table-primitive label="Users" loading="true"></empty-tortilla-data-table-primitive>`,
    );
    await expect(page.locator('[data-part="table"]')).toHaveAttribute('aria-busy', 'true');
  });

  test('loading=true renders loading container', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-data-table-primitive label="Users" loading="true"></empty-tortilla-data-table-primitive>`,
    );
    // The loading slot has no default content so the container has zero height;
    // check existence rather than visibility.
    await expect(page.locator('[data-part="loading"]')).toHaveCount(1);
  });

  test('loading=false does not render loading container', async ({ page }) => {
    await setContent(page, BARE);
    await expect(page.locator('[data-part="loading"]')).toHaveCount(0);
  });

  test('loading attribute is reflected on host element', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-data-table-primitive label="Users" loading="true"></empty-tortilla-data-table-primitive>`,
    );
    await expect(page.locator('empty-tortilla-data-table-primitive')).toHaveAttribute('loading');
  });

  // ── Empty state ──────────────────────────────────────────────────────────────

  test('empty=true renders empty container with default text', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-data-table-primitive label="Users" empty="true"></empty-tortilla-data-table-primitive>`,
    );
    await expect(page.locator('[data-part="empty"]')).toBeVisible();
    await expect(page.locator('[data-part="empty"]')).toContainText('No data');
  });

  test('empty=false does not render empty container', async ({ page }) => {
    await setContent(page, BARE);
    await expect(page.locator('[data-part="empty"]')).toHaveCount(0);
  });

  test('empty attribute is reflected on host element', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-data-table-primitive label="Users" empty="true"></empty-tortilla-data-table-primitive>`,
    );
    await expect(page.locator('empty-tortilla-data-table-primitive')).toHaveAttribute('empty');
  });

  test('custom empty slot content overrides default text', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-data-table-primitive label="Users" empty="true">
        <p slot="empty">No records found</p>
      </empty-tortilla-data-table-primitive>`,
    );
    await expect(page.locator('[data-part="empty"]')).toContainText('No records found');
  });

  // ── Accessibility ────────────────────────────────────────────────────────────

  test('axe audit passes — default', async ({ page }) => {
    await setContent(page, BARE);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — with data', async ({ page }) => {
    await setContent(page, WITH_DATA);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — loading state', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-data-table-primitive label="Users" loading="true"></empty-tortilla-data-table-primitive>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — empty state', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-data-table-primitive label="Users" empty="true"></empty-tortilla-data-table-primitive>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  // ── Visual snapshots ─────────────────────────────────────────────────────────

  test('visual: default — bare shell', async ({ page }) => {
    await setContent(page, BARE);
    await expect(page).toHaveScreenshot('data-table-primitive-default.png');
  });

  test('a wrapper that overflows becomes a named, focusable region only while it does', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 600 });
    const cells = Array.from({ length: 12 }, (_, i) => `<th>Column ${i}</th>`).join('');
    await setContent(
      page,
      `<empty-tortilla-data-table-primitive id="dtp-wide" label="Wide"></empty-tortilla-data-table-primitive>
      ${buildSections('dtp-wide', `<thead slot="header"><tr>${cells}</tr></thead>`)}`,
    );
    const wrapper = page.locator('[data-part="wrapper"]');
    await expect(wrapper).toHaveAttribute('tabindex', '0');
    await expect(wrapper).toHaveAttribute('role', 'region');
    await expect(wrapper).toHaveAttribute('aria-label', 'Wide');
    expect((await runAxe(page)).violations).toEqual([]);
    await page.setViewportSize({ width: 2400, height: 600 });
    await expect(wrapper).not.toHaveAttribute('tabindex', /.*/);
    await expect(wrapper).not.toHaveAttribute('role', /.*/);
  });

  test('visual: with data', async ({ page }) => {
    await setContent(page, WITH_DATA);
    await expect(page).toHaveScreenshot('data-table-primitive-with-data.png');
  });

  test('visual: loading state', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-data-table-primitive label="Users" loading="true">
        <div slot="loading" style="padding:16px;text-align:center">Loading…</div>
      </empty-tortilla-data-table-primitive>`,
    );
    await expect(page).toHaveScreenshot('data-table-primitive-loading.png');
  });

  test('visual: empty state', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-data-table-primitive label="Users" empty="true"></empty-tortilla-data-table-primitive>`,
    );
    await expect(page).toHaveScreenshot('data-table-primitive-empty.png');
  });
});

test.describe('empty-tortilla-data-table-primitive — audit fixes', () => {
  test('a caption slot alone renders the <caption> with the slotted content visible', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-data-table-primitive label="Users"><span slot="caption" id="cap">Team <b>roster</b></span></empty-tortilla-data-table-primitive>`,
    );
    const caption = page.locator('caption[data-part="caption"]');
    await expect(caption).toHaveCount(1);
    await expect(caption.locator('#cap')).toBeVisible();
    await expect(caption).toHaveText('Team roster');
  });

  test("the scroll region's name follows a changed label", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 600 });
    await setContent(
      page,
      `<style>[data-part='wrapper'] { overflow-x: auto; }</style>
      <empty-tortilla-data-table-primitive id="w" label="Users"></empty-tortilla-data-table-primitive>
      ${buildSections(
        'w',
        `<tbody><tr>${Array.from({ length: 12 }, () => '<td>wide cell value</td>').join('')}</tr></tbody>`,
      )}`,
    );
    const wrapper = page.locator('[data-part="wrapper"]');
    await expect(wrapper).toHaveAttribute('aria-label', 'Users');
    await page.evaluate(() => ((document.getElementById('w') as any).label = 'Utilisateurs'));
    await expect(page.locator('[data-part="table"]')).toHaveAttribute('aria-label', 'Utilisateurs');
    await expect(wrapper).toHaveAttribute('aria-label', 'Utilisateurs');
  });
});
