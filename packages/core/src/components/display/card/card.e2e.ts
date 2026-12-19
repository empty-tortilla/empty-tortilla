import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

test.describe('empty-tortilla-card', () => {
  test('renders its outer element and body parts', async ({ page }) => {
    await setContent(page, `<empty-tortilla-card>Body content</empty-tortilla-card>`);
    await expect(page.locator('[data-empty-tortilla-component-name="card"]')).toBeVisible();
    await expect(page.locator('[data-part="body"]')).toContainText('Body content');
  });

  test('header part absent without header slot content', async ({ page }) => {
    await setContent(page, `<empty-tortilla-card>Body content</empty-tortilla-card>`);
    await expect(page.locator('[data-part="header"]')).toHaveCount(0);
  });

  test('header part present with header slot content', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-card><h2 slot="header">Title</h2>Body content</empty-tortilla-card>`,
    );
    await expect(page.locator('[data-part="header"]')).toBeVisible();
    await expect(page.locator('[data-part="header"]')).toContainText('Title');
  });

  test('footer part present with footer slot content', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-card>Body content<span slot="footer">Actions</span></empty-tortilla-card>`,
    );
    await expect(page.locator('[data-part="footer"]')).toBeVisible();
    await expect(page.locator('[data-part="footer"]')).toContainText('Actions');
  });

  test('axe audit passes — body only', async ({ page }) => {
    await setContent(page, `<empty-tortilla-card>Body content</empty-tortilla-card>`);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — with header and footer', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-card><h2 slot="header">Title</h2>Body content<span slot="footer">Actions</span></empty-tortilla-card>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: card-body-only', async ({ page }) => {
    await setContent(page, `<empty-tortilla-card>Just body content.</empty-tortilla-card>`);
    await expect(page).toHaveScreenshot('card-body-only.png');
  });

  test('visual: card-with-header-and-footer', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-card><h2 slot="header">Card title</h2>Body content goes here.<span slot="footer">Footer actions</span></empty-tortilla-card>`,
    );
    await expect(page).toHaveScreenshot('card-with-header-and-footer.png');
  });
});
