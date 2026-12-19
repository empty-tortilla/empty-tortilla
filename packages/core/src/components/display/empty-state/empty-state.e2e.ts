import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

test.describe('empty-tortilla-empty-state', () => {
  test('renders its outer element and title parts, with the heading fallback', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-empty-state heading="No results"></empty-tortilla-empty-state>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="empty-state"]')).toBeVisible();
    await expect(page.locator('[data-part="title"]')).toHaveText('No results');
  });

  test('icon/description/actions parts absent when nothing is provided', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-empty-state heading="No results"></empty-tortilla-empty-state>`,
    );
    await expect(page.locator('[data-part="icon"]')).toHaveCount(0);
    await expect(page.locator('[data-part="description"]')).toHaveCount(0);
    await expect(page.locator('[data-part="actions"]')).toHaveCount(0);
  });

  test('icon part present with icon slot content', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-empty-state heading="No results"><span slot="icon">📭</span></empty-tortilla-empty-state>`,
    );
    await expect(page.locator('[data-part="icon"]')).toBeVisible();
  });

  test('description part present from the description prop', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-empty-state heading="No results" description="Try a different search."></empty-tortilla-empty-state>`,
    );
    await expect(page.locator('[data-part="description"]')).toHaveText('Try a different search.');
  });

  test('actions part present with actions slot content', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-empty-state heading="No results"><button slot="actions">Retry</button></empty-tortilla-empty-state>`,
    );
    await expect(page.locator('[data-part="actions"]')).toBeVisible();
    await expect(page.locator('[data-part="actions"]')).toContainText('Retry');
  });

  test('sets role="status" and aria-live="polite" when live is polite', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-empty-state heading="No results" live="polite"></empty-tortilla-empty-state>`,
    );
    const root = page.locator('[data-empty-tortilla-component-name="empty-state"]');
    await expect(root).toHaveAttribute('role', 'status');
    await expect(root).toHaveAttribute('aria-live', 'polite');
  });

  test('axe audit passes — title only', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-empty-state heading="No results"></empty-tortilla-empty-state>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — full (icon, description, actions)', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-empty-state heading="No results" description="Try a different search."><span slot="icon" aria-hidden="true">📭</span><button slot="actions">Retry</button></empty-tortilla-empty-state>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: empty-state-title-only', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-empty-state heading="No results"></empty-tortilla-empty-state>`,
    );
    await expect(page).toHaveScreenshot('empty-state-title-only.png');
  });

  test('visual: empty-state-full', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-empty-state heading="No results" description="Try a different search."><span slot="icon" aria-hidden="true">📭</span><button slot="actions">Retry</button></empty-tortilla-empty-state>`,
    );
    await expect(page).toHaveScreenshot('empty-state-full.png');
  });
});
