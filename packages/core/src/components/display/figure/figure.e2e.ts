import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

/** A stand-in for whatever a real renderer would emit — the component never inspects it. */
const SVG = `
  <svg viewBox="0 0 320 160" width="100%" height="100%" aria-hidden="true">
    <rect x="10" y="80" width="40" height="70" fill="#14b8a6"></rect>
    <rect x="70" y="50" width="40" height="100" fill="#14b8a6"></rect>
    <rect x="130" y="20" width="40" height="130" fill="#14b8a6"></rect>
  </svg>`;

/** Sets `data` as a property — an array cannot cross as an attribute. */
async function setData(page: import('@playwright/test').Page) {
  await page.evaluate(() => {
    const el = document.querySelector('empty-tortilla-figure') as HTMLElement & {
      tableData?: unknown;
      tableColumns?: unknown;
    };
    el.tableData = [
      { month: 'January', revenue: 42 },
      { month: 'February', revenue: 51 },
      { month: 'March', revenue: 63 },
    ];
    el.tableColumns = [
      { key: 'month', label: 'Month' },
      { key: 'revenue', label: 'Revenue ($k)' },
    ];
  });
}

test.describe('empty-tortilla-figure', () => {
  test('renders a figure with the graphic named as a single image', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-figure heading="Revenue by month" description="In thousands of dollars">${SVG}</empty-tortilla-figure>`,
    );

    const root = page.locator('[data-empty-tortilla-component-name="figure"]');
    await expect(root).toHaveAttribute('data-state', 'loaded');
    const plot = page.locator('[data-part="content"]');
    await expect(plot).toHaveAttribute('role', 'img');
    // Named by the visible title (aria-labelledby), so the two never disagree.
    await expect(page.getByRole('img', { name: 'Revenue by month' })).toHaveCount(1);
    await expect(plot.locator('svg')).toBeVisible();
  });

  test('the description and data table are both reachable from the graphic', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-figure heading="Revenue" description="In thousands">${SVG}</empty-tortilla-figure>`,
    );
    await setData(page);
    // Wait for the re-render that setting `data` triggers before reading a raw attribute:
    // page.getAttribute takes one snapshot and does not retry the way a locator assertion
    // does, so without this it races Stencil's own render and intermittently reads the
    // pre-data value. (Caught as a flake, not a failure — it passed on retry.)
    await expect(page.locator('[data-part="table"]')).toBeAttached();

    const describedby = await page.getAttribute('[data-part="content"]', 'aria-describedby');
    const ids = (describedby ?? '').split(' ');
    expect(ids).toHaveLength(2);
    // Both references must actually resolve — a dangling id is silently useless.
    for (const id of ids) {
      await expect(page.locator(`#${id}`)).toBeAttached();
    }
  });

  test('the generated table is visually hidden but still in the accessibility tree', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-figure heading="Revenue">${SVG}</empty-tortilla-figure>`,
    );
    await setData(page);

    const table = page.locator('[data-part="table"] table');
    await expect(table).toBeAttached();
    // Not visible on screen: collapsed to a single pixel and clipped to nothing.
    // Deliberately NOT asserted with not.toBeInViewport() — a 1x1 element parked at the top
    // left is geometrically inside the viewport, so that assertion is simply false (Firefox
    // reports it honestly; Chromium happened to agree with the wrong expectation). The box
    // size and the clip are what actually do the hiding.
    const box = await page.locator('[data-part="table"]').boundingBox();
    expect(box!.width).toBeLessThanOrEqual(1);
    expect(box!.height).toBeLessThanOrEqual(1);
    const hiding = await page.locator('[data-part="table"]').evaluate((el) => {
      const cs = getComputedStyle(el);
      return { display: cs.display, visibility: cs.visibility, clip: cs.clip };
    });
    expect(hiding.clip).not.toBe('auto');
    // ...but still exposed. This is the assertion that matters: display:none or
    // visibility:hidden would hide it just as well while also removing it from the
    // accessibility tree, which would defeat the whole point of generating the table.
    expect(hiding.display).not.toBe('none');
    expect(hiding.visibility).not.toBe('hidden');
    await expect(page.locator('[data-part="table"] tbody tr').first()).toContainText('January');
  });

  test('tableVisible shows the same table on screen', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-figure heading="Revenue" table-visible>${SVG}</empty-tortilla-figure>`,
    );
    await setData(page);

    await expect(page.locator('[data-part="table"] table')).toBeVisible();
    await expect(page.locator('[data-part="table"] caption')).toHaveText('Revenue');
    await expect(page.locator('[data-part="table"] tbody tr')).toHaveCount(3);
    const box = await page.locator('[data-part="table"]').boundingBox();
    expect(box!.height).toBeGreaterThan(1);
  });

  test('the generated table carries real row and column headers', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-figure heading="Revenue" table-visible>${SVG}</empty-tortilla-figure>`,
    );
    await setData(page);

    await expect(page.locator('thead th')).toHaveCount(2);
    await expect(page.locator('thead th').first()).toHaveAttribute('scope', 'col');
    const firstRowHeader = page.locator('tbody tr').first().locator('th');
    await expect(firstRowHeader).toHaveAttribute('scope', 'row');
    await expect(firstRowHeader).toHaveText('January');
  });

  test('ratio gives the plot a real aspect-ratio box', async ({ page }) => {
    await setContent(
      page,
      // svg { display: block } matters: an inline SVG sits on the text baseline and adds a
      // few pixels of descender space below itself, which pushes the aspect-ratio box past
      // its own ratio (aspect-ratio yields to content that needs more room). That gap is a
      // property of inline replaced elements, not of the component.
      `<style>
         empty-tortilla-figure { display: block; width: 320px; }
         empty-tortilla-figure svg { display: block; }
       </style>
       <empty-tortilla-figure heading="Revenue" ratio="16 / 9">${SVG}</empty-tortilla-figure>`,
    );

    const box = await page
      .locator('empty-tortilla-aspect-ratio [data-empty-tortilla-component-name="aspect-ratio"]')
      .boundingBox();
    // 320 / (16/9) = 180. Allow a pixel of rounding.
    expect(box!.width).toBeCloseTo(320, 0);
    expect(Math.abs(box!.height - 180)).toBeLessThanOrEqual(1);
  });

  test('loading swaps the graphic for a spinner, without marking the plot busy', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-figure heading="Revenue" loading>${SVG}</empty-tortilla-figure>`,
    );

    await expect(page.locator('[data-empty-tortilla-component-name="figure"]')).toHaveAttribute(
      'data-state',
      'loading',
    );
    // aria-busy would hold back the spinner's own announcement.
    await expect(page.locator('[data-part="content"]')).not.toHaveAttribute('aria-busy', /.*/);
    // toBeAttached, not toBeVisible: the composed spinner is headless and carries no
    // intrinsic size, so it has an empty bounding box until a consumer styles it — which is
    // correct for this library and would make a visibility assertion test the demo CSS
    // rather than the component. Its announced label is the meaningful check.
    const spinner = page.locator('empty-tortilla-spinner');
    await expect(spinner).toBeAttached();
    // Said once, by its text (no aria-label repeating it).
    await expect(spinner.locator('[role="status"]')).toHaveText('Loading');
    await expect(page.locator('[data-part="content"] svg')).toHaveCount(0);
  });

  test('empty swaps the graphic for an empty state', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-figure heading="Revenue" empty empty-heading="No data yet" empty-description="Pick a date range.">${SVG}</empty-tortilla-figure>`,
    );

    await expect(page.locator('[data-empty-tortilla-component-name="figure"]')).toHaveAttribute(
      'data-state',
      'empty',
    );
    const emptyState = page.locator('empty-tortilla-empty-state');
    await expect(emptyState).toBeAttached();
    await expect(emptyState).toContainText('No data yet');
    await expect(emptyState).toContainText('Pick a date range.');
  });

  test('a legend slot renders after the graphic', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-figure heading="Revenue">${SVG}<div slot="legend">Revenue</div></empty-tortilla-figure>`,
    );

    const legend = page.locator('[data-part="legend"]');
    await expect(legend).toBeVisible();
    const plotBox = await page.locator('[data-part="content"]').boundingBox();
    const legendBox = await legend.boundingBox();
    expect(legendBox!.y).toBeGreaterThanOrEqual(plotBox!.y + plotBox!.height - 1);
  });

  test('axe audit passes — with a hidden data table', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-figure heading="Revenue" description="In thousands" caption="Source: finance">${SVG}</empty-tortilla-figure>`,
    );
    await setData(page);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('axe audit passes — data table visible', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-figure heading="Revenue" table-visible>${SVG}</empty-tortilla-figure>`,
    );
    await setData(page);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('axe audit passes — loading', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-figure heading="Revenue" loading>${SVG}</empty-tortilla-figure>`,
    );
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('axe audit passes — empty', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-figure heading="Revenue" empty>${SVG}</empty-tortilla-figure>`,
    );
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('axe audit passes — empty with an action in the empty slot', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-figure heading="Orders" empty>
        <div slot="empty"><p>No orders yet</p><button>Import orders</button></div>
        ${SVG}
      </empty-tortilla-figure>`,
    );
    const plot = page.locator('[data-part="content"]');
    await expect(plot).not.toHaveAttribute('role', /.*/);
    await expect(plot).not.toHaveAttribute('aria-label', /.*/);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('a title given only through the title slot names the graphic', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-figure><h2 slot="title">Signups by week</h2>${SVG}</empty-tortilla-figure>`,
    );
    await expect(page.getByRole('img', { name: 'Signups by week' })).toHaveCount(1);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('the graphic is hidden while loading or empty, and comes back into the box', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-figure heading="Revenue" loading><svg id="g" viewBox="0 0 100 40" width="100" height="40"><rect width="10" height="20"></rect></svg></empty-tortilla-figure>`,
    );
    const graphic = page.locator('#g');
    await expect(graphic).toBeHidden();
    await page.evaluate(() => {
      const el = document.querySelector('empty-tortilla-figure') as any;
      el.loading = false;
      el.empty = true;
    });
    await expect(page.locator('[data-empty-tortilla-component-name="figure"]')).toHaveAttribute(
      'data-state',
      'empty',
    );
    await expect(graphic).toBeHidden();
    await page.evaluate(
      () => ((document.querySelector('empty-tortilla-figure') as any).empty = false),
    );
    await expect(page.locator('[data-part="content"] #g')).toBeVisible();
  });

  // ── Visual ────────────────────────────────────────────────────────────────

  const DEMO_STYLE = `<style>
  #demo { font-family: system-ui, sans-serif; display: block; width: 380px; }
  /* Matched by component-name, NOT by a bare [data-empty-tortilla-component-name="figure"]: chart composes
     empty-tortilla-aspect-ratio, whose own root is also [data-empty-tortilla-component-name="figure"] and a descendant
     of this one — so the bare selector gave the inner plot box its own 16px padding and
     border too, pushing it 34px wider than the card that contains it. The library's own
     disambiguation convention exists for exactly this. */
  #demo [data-empty-tortilla-component-name="figure"] {
    padding: 16px; border: 1px solid #e2e8f0; border-radius: 12px; background: #fff;
    box-shadow: 0 1px 2px rgba(15,23,42,0.04);
  }
  /* Inline SVGs sit on the text baseline and add a few pixels of descender space below
     themselves, which pushes the aspect-ratio box past its own ratio. */
  #demo svg { display: block; }
  #demo [data-part="header"] { margin-bottom: 12px; }
  #demo [data-part="title"] { font-size: 15px; font-weight: 600; color: #0f172a; }
  #demo [data-part="description"] { font-size: 13px; color: #64748b; margin-top: 2px; }
  #demo [data-part="content"] { background: #f8fafc; border-radius: 8px; }
  #demo [data-part="caption"] { margin-top: 10px; font-size: 12px; color: #94a3b8; }
  #demo [data-part="legend"] { margin-top: 10px; font-size: 12px; color: #475569; }
</style>`;

  test('visual: figure-ready', async ({ page }) => {
    await setContent(
      page,
      `${DEMO_STYLE}
      <empty-tortilla-figure id="demo" heading="Revenue by month" description="In thousands of dollars" caption="Source: finance" ratio="16 / 9">${SVG}</empty-tortilla-figure>`,
    );
    await expect(page.locator('[data-part="content"] svg')).toBeVisible();
    await expect(page).toHaveScreenshot('figure-ready.png');
  });

  test('visual: figure-empty', async ({ page }) => {
    await setContent(
      page,
      `${DEMO_STYLE}
      <empty-tortilla-figure id="demo" heading="Revenue by month" empty empty-heading="No data yet" empty-description="Pick a date range to see revenue." ratio="16 / 9">${SVG}</empty-tortilla-figure>`,
    );
    await expect(page.locator('empty-tortilla-empty-state')).toBeAttached();
    await expect(page).toHaveScreenshot('figure-empty.png');
  });
});
