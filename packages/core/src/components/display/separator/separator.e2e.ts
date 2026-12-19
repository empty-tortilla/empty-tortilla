import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

test.describe('empty-tortilla-separator', () => {
  test('defaults to decorative (role="none")', async ({ page }) => {
    await setContent(page, '<empty-tortilla-separator></empty-tortilla-separator>');
    await expect(page.locator('[data-empty-tortilla-component-name="separator"]')).toHaveAttribute(
      'role',
      'none',
    );
  });

  test('semantic variant reports role="separator"', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-separator decorative="false"></empty-tortilla-separator>',
    );
    await expect(page.locator('[data-empty-tortilla-component-name="separator"]')).toHaveAttribute(
      'role',
      'separator',
    );
  });

  test('vertical orientation reflects on data-orientation', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-separator orientation="vertical"></empty-tortilla-separator>',
    );
    await expect(page.locator('[data-empty-tortilla-component-name="separator"]')).toHaveAttribute(
      'data-orientation',
      'vertical',
    );
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-separator decorative="false"></empty-tortilla-separator>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: separator-horizontal', async ({ page }) => {
    await setContent(
      page,
      '<div style="width:200px"><empty-tortilla-separator outer-class="sep"></empty-tortilla-separator></div><style>.sep{display:block;height:1px;background:#e5e7eb;}</style>',
    );
    await expect(page.locator('[data-empty-tortilla-component-name="separator"]')).toHaveScreenshot(
      'separator-horizontal.png',
    );
  });

  test('visual: separator-vertical', async ({ page }) => {
    await setContent(
      page,
      '<div style="height:80px;display:flex;align-items:stretch"><empty-tortilla-separator orientation="vertical" outer-class="sep-v"></empty-tortilla-separator></div><style>empty-tortilla-separator{display:block;height:100%}.sep-v{display:block;width:1px;height:100%;background:#e5e7eb;}</style>',
    );
    await expect(page.locator('[data-empty-tortilla-component-name="separator"]')).toHaveScreenshot(
      'separator-vertical.png',
    );
  });
});
