import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

test.describe('empty-tortilla-aspect-ratio', () => {
  test('enforces 16 / 9 aspect ratio layout', async ({ page }) => {
    await setContent(
      page,
      '<div style="width:320px"><empty-tortilla-aspect-ratio ratio="16 / 9"><div style="width:100%;height:100%;background:#94a3b8"></div></empty-tortilla-aspect-ratio></div>',
    );
    const box = await page
      .locator('[data-empty-tortilla-component-name="aspect-ratio"]')
      .boundingBox();
    expect(box).not.toBeNull();
    const ratio = box!.width / box!.height;
    // Allow small tolerance for rounding
    expect(ratio).toBeGreaterThan(16 / 9 - 0.05);
    expect(ratio).toBeLessThan(16 / 9 + 0.05);
  });

  test('defaults to 1 / 1', async ({ page }) => {
    await setContent(
      page,
      '<div style="width:200px"><empty-tortilla-aspect-ratio><div style="width:100%;height:100%;background:#94a3b8"></div></empty-tortilla-aspect-ratio></div>',
    );
    const box = await page
      .locator('[data-empty-tortilla-component-name="aspect-ratio"]')
      .boundingBox();
    expect(box).not.toBeNull();
    expect(Math.round(box!.width)).toBe(Math.round(box!.height));
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(
      page,
      '<div style="width:320px"><empty-tortilla-aspect-ratio ratio="16 / 9"><img alt="placeholder" src="data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%221%22 height=%221%22/%3E" style="width:100%;height:100%;object-fit:cover"/></empty-tortilla-aspect-ratio></div>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: aspect-ratio-16-9', async ({ page }) => {
    await setContent(
      page,
      '<div style="width:320px"><empty-tortilla-aspect-ratio ratio="16 / 9" outer-class="ar"><div class="ar-inner"></div></empty-tortilla-aspect-ratio></div><style>.ar{background:#e5e7eb;border-radius:8px;overflow:hidden}.ar-inner{position:absolute;inset:0;background:linear-gradient(135deg,#94a3b8,#cbd5e1)}</style>',
    );
    await expect(
      page.locator('[data-empty-tortilla-component-name="aspect-ratio"]'),
    ).toHaveScreenshot('aspect-ratio-16-9.png');
  });
});
