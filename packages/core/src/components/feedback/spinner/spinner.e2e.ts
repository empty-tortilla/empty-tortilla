import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

test.describe('empty-tortilla-spinner', () => {
  test('renders its outer element with correct ARIA', async ({ page }) => {
    await setContent(page, '<empty-tortilla-spinner></empty-tortilla-spinner>');
    const root = page.locator('[data-empty-tortilla-component-name="spinner"]');
    await expect(root).toHaveAttribute('role', 'status');
    // Never busy: a busy region holds back its own announcement.
    await expect(root).not.toHaveAttribute('aria-busy', /.*/);
    await expect(root).toHaveAttribute('aria-live', 'polite');
    // Said once, by its text: an aria-label as well was read twice in browse mode.
    await expect(root).not.toHaveAttribute('aria-label', /.*/);
    // The text arrives a moment after the region, so the region announces it.
    await expect(root).toHaveText('Loading');
  });

  test('uses custom loadingLabel', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-spinner loading-label="Loading results"></empty-tortilla-spinner>',
    );
    await expect(page.locator('[data-empty-tortilla-component-name="spinner"]')).toHaveText(
      'Loading results',
    );
  });

  test('applies size as inline width/height', async ({ page }) => {
    await setContent(page, '<empty-tortilla-spinner size="2rem"></empty-tortilla-spinner>');
    const root = page.locator('[data-empty-tortilla-component-name="spinner"]');
    await expect(root).toHaveCSS('width', '32px');
    await expect(root).toHaveCSS('height', '32px');
  });

  test('disableAnimations adds data-no-animation', async ({ page }) => {
    await setContent(page, '<empty-tortilla-spinner disable-animations></empty-tortilla-spinner>');
    await expect(page.locator('[data-empty-tortilla-component-name="spinner"]')).toHaveAttribute(
      'data-no-animation',
      '',
    );
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(page, '<empty-tortilla-spinner></empty-tortilla-spinner>');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: spinner-default', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-spinner outer-class="spin" disable-animations></empty-tortilla-spinner><style>.spin{display:inline-block;width:24px;height:24px;border:3px solid #6366f1;border-top-color:transparent;border-radius:9999px;}</style>',
    );
    await expect(page.locator('[data-empty-tortilla-component-name="spinner"]')).toHaveScreenshot(
      'spinner-default.png',
    );
  });

  test('visual: spinner-large', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-spinner outer-class="spin-lg" size="48px" disable-animations></empty-tortilla-spinner><style>.spin-lg{display:inline-block;border:4px solid #6366f1;border-top-color:transparent;border-radius:9999px;}</style>',
    );
    await expect(page.locator('[data-empty-tortilla-component-name="spinner"]')).toHaveScreenshot(
      'spinner-large.png',
    );
  });
});
