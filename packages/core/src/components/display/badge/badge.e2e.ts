import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

test.describe('empty-tortilla-badge', () => {
  test('renders visible badge', async ({ page }) => {
    await setContent(page, '<empty-tortilla-badge label="New"></empty-tortilla-badge>');
    await expect(page.locator('[data-empty-tortilla-component-name="badge"]')).toBeVisible();
  });

  test('shows label text', async ({ page }) => {
    await setContent(page, '<empty-tortilla-badge label="New"></empty-tortilla-badge>');
    await expect(page.locator('[data-empty-tortilla-component-name="badge"]')).toContainText('New');
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(page, '<empty-tortilla-badge label="New"></empty-tortilla-badge>');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('ariaLabel prop sets aria-label attribute on host', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-badge label="3" aria-label="3 notifications"></empty-tortilla-badge>',
    );
    await expect(page.locator('empty-tortilla-badge')).toHaveAttribute(
      'aria-label',
      '3 notifications',
    );
  });

  test('ariaLabel auto-assigns role="img" to host', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-badge label="3" aria-label="3 notifications"></empty-tortilla-badge>',
    );
    await expect(page.locator('empty-tortilla-badge')).toHaveAttribute('role', 'img');
  });

  test('role="status" can be set explicitly for live-region badges', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-badge label="Saved" role="status"></empty-tortilla-badge>',
    );
    await expect(page.locator('empty-tortilla-badge')).toHaveAttribute('role', 'status');
  });

  test('an ariaLabel set as a property names the img host (wrapper path)', async ({ page }) => {
    await setContent(page, '<empty-tortilla-badge id="b" label="3"></empty-tortilla-badge>');
    await page.evaluate(() => ((document.getElementById('b') as any).ariaLabel = '3 unread'));
    const host = page.locator('#b');
    await expect(host).toHaveAttribute('role', 'img');
    await expect(host).toHaveAttribute('aria-label', '3 unread');
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('axe audit passes — with ariaLabel', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-badge label="3" aria-label="3 notifications"></empty-tortilla-badge>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: badge-default', async ({ page }) => {
    await setContent(page, '<empty-tortilla-badge label="New"></empty-tortilla-badge>');
    await expect(page).toHaveScreenshot('badge-default.png');
  });

  test('visual: badge-count', async ({ page }) => {
    await setContent(page, '<empty-tortilla-badge label="42"></empty-tortilla-badge>');
    await expect(page).toHaveScreenshot('badge-count.png');
  });

  test('visual: badge-custom-class', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-badge label="New" outer-class="px-2 py-0.5 rounded-full bg-green-100 text-green-800 text-xs font-medium"></empty-tortilla-badge>',
    );
    await expect(page).toHaveScreenshot('badge-custom-class.png');
  });
});
