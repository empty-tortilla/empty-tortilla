import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

test.describe('empty-tortilla-pagination', () => {
  test('renders pagination nav', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="5" total-pages="10"></empty-tortilla-pagination>',
    );
    await expect(
      page.locator('nav[data-empty-tortilla-component-name="pagination"]'),
    ).toBeVisible();
  });

  test('renders prev and next buttons', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="5" total-pages="10"></empty-tortilla-pagination>',
    );
    await expect(page.locator('[data-part="previous-button"]')).toBeVisible();
    await expect(page.locator('[data-part="next-button"]')).toBeVisible();
  });

  test('renders page buttons with correct numbers', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="3" total-pages="5"></empty-tortilla-pagination>',
    );
    const pageButtons = page.locator('[data-part="page-button"]');
    await expect(pageButtons).toHaveCount(5);
    await expect(pageButtons.nth(0)).toContainText('1');
    await expect(pageButtons.nth(4)).toContainText('5');
  });

  test('current page has aria-current="page"', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="3" total-pages="5"></empty-tortilla-pagination>',
    );
    const activeBtn = page.locator('[data-part="page-button"][aria-current="page"]');
    await expect(activeBtn).toHaveCount(1);
    await expect(activeBtn).toContainText('3');
  });

  test('emits emptyTortillaPaginationChange on page button click', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="3" total-pages="5"></empty-tortilla-pagination>',
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaPaginationChange');
    await page.locator('[data-part="page-button"]').nth(0).click(); // Click page 1
    const events = await getEvents();
    expect(events).toEqual([1]);
  });

  test('emits emptyTortillaPaginationChange on prev button click', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="3" total-pages="5"></empty-tortilla-pagination>',
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaPaginationChange');
    await page.locator('[data-part="previous-button"]').click();
    const events = await getEvents();
    expect(events).toEqual([2]);
  });

  test('emits emptyTortillaPaginationChange on next button click', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="3" total-pages="5"></empty-tortilla-pagination>',
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaPaginationChange');
    await page.locator('[data-part="next-button"]').click();
    const events = await getEvents();
    expect(events).toEqual([4]);
  });

  test('does not emit when clicking current page', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="3" total-pages="5"></empty-tortilla-pagination>',
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaPaginationChange');
    const activeBtn = page.locator('[data-part="page-button"][aria-current="page"]');
    await activeBtn.click();
    const events = await getEvents();
    expect(events).toEqual([]);
  });

  test('prev button is disabled on first page', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="1" total-pages="10"></empty-tortilla-pagination>',
    );
    await expect(page.locator('[data-part="previous-button"]')).toBeDisabled();
  });

  test('next button is disabled on last page', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="10" total-pages="10"></empty-tortilla-pagination>',
    );
    await expect(page.locator('[data-part="next-button"]')).toBeDisabled();
  });

  test('shows ellipsis for many pages', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="5" total-pages="10"></empty-tortilla-pagination>',
    );
    await expect(page.locator('[data-part="ellipsis"]')).toHaveCount(2);
  });

  test('ellipsis has aria-hidden', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="5" total-pages="10"></empty-tortilla-pagination>',
    );
    const ellipses = page.locator('[data-part="ellipsis"]');
    const count = await ellipses.count();
    for (let i = 0; i < count; i++) {
      await expect(ellipses.nth(i)).toHaveAttribute('aria-hidden', 'true');
    }
  });

  test('no ellipsis for few pages', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="3" total-pages="5"></empty-tortilla-pagination>',
    );
    await expect(page.locator('[data-part="ellipsis"]')).toHaveCount(0);
  });

  test('keyboard: Tab focuses buttons', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="3" total-pages="5"></empty-tortilla-pagination>',
    );
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="previous-button"]')).toBeFocused();
  });

  test('axe audit passes — middle page', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="5" total-pages="10"></empty-tortilla-pagination>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — first page', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="1" total-pages="10"></empty-tortilla-pagination>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — last page', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="10" total-pages="10"></empty-tortilla-pagination>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: pagination-middle', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="5" total-pages="10"></empty-tortilla-pagination>',
    );
    await expect(page).toHaveScreenshot('pagination-middle.png');
  });

  test('visual: pagination-first', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="1" total-pages="10"></empty-tortilla-pagination>',
    );
    await expect(page).toHaveScreenshot('pagination-first.png');
  });

  test('visual: pagination-last', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="10" total-pages="10"></empty-tortilla-pagination>',
    );
    await expect(page).toHaveScreenshot('pagination-last.png');
  });

  test('visual: pagination-many-pages', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="10" total-pages="20"></empty-tortilla-pagination>',
    );
    await expect(page).toHaveScreenshot('pagination-many-pages.png');
  });

  test('visual: pagination-few-pages', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-pagination page="3" total-pages="5"></empty-tortilla-pagination>',
    );
    await expect(page).toHaveScreenshot('pagination-few-pages.png');
  });

  test('stepping through every page never moves Previous or Next (fixed-width cells)', async ({
    page,
  }) => {
    // Right-aligned, as in a table footer: a change of width would move both buttons.
    await setContent(
      page,
      `<style>
        .end { display: flex; justify-content: flex-end; width: 600px; }
        ul { display: flex; gap: 4px; margin: 0; padding: 0; list-style: none; }
        button, [data-part="ellipsis"] { display: inline-block; box-sizing: border-box; width: 32px; padding: 0; }
      </style>
      <div class="end">
        <empty-tortilla-pagination page="1" total-pages="24" sibling-count="0"></empty-tortilla-pagination>
      </div>`,
    );
    const edges = () =>
      page.evaluate(() =>
        ['previous-button', 'next-button'].map(
          (part) => document.querySelector(`[data-part="${part}"]`)!.getBoundingClientRect().left,
        ),
      );
    const start = await edges();
    for (let n = 2; n <= 24; n++) {
      await page.getByRole('button', { name: 'Next page' }).click();
      await expect(page.locator('[aria-current="page"]')).toHaveAttribute(
        'aria-label',
        `Page ${n}`,
      );
      expect(await edges()).toEqual(start);
    }
  });

  test.describe('focus stays in the pagination when the page changes', () => {
    const controlled = async (page: import('@playwright/test').Page, start: number) => {
      await setContent(
        page,
        `<empty-tortilla-pagination page="${start}" total-pages="20"></empty-tortilla-pagination>`,
      );
      await page.evaluate(() => {
        const el = document.querySelector('empty-tortilla-pagination') as any;
        el.addEventListener(
          'emptyTortillaPaginationChange',
          (e: CustomEvent) => (el.page = e.detail),
        );
      });
    };
    const focusedLabel = (page: import('@playwright/test').Page) =>
      page.evaluate(
        () => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName,
      );

    test('Enter on a later page number keeps focus on that page', async ({ page }) => {
      await controlled(page, 5);
      await page.getByRole('button', { name: 'Page 6', exact: true }).focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('[aria-current="page"]')).toHaveAttribute('aria-label', 'Page 6');
      await expect.poll(() => focusedLabel(page)).toBe('Page 6');
    });

    test('Enter on an earlier page number keeps focus on that page', async ({ page }) => {
      await controlled(page, 5);
      await page.getByRole('button', { name: 'Page 4', exact: true }).focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('[aria-current="page"]')).toHaveAttribute('aria-label', 'Page 4');
      await expect.poll(() => focusedLabel(page)).toBe('Page 4');
    });

    test('Next onto the last page moves focus to the current page, not body', async ({ page }) => {
      await controlled(page, 19);
      await page.getByRole('button', { name: 'Next page' }).focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('[aria-current="page"]')).toHaveAttribute('aria-label', 'Page 20');
      await expect.poll(() => focusedLabel(page)).toBe('Page 20');
    });
  });
});
