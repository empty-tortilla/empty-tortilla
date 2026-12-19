import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

test.describe('empty-tortilla-text', () => {
  test('renders its outer element', async ({ page }) => {
    await setContent(page, `<empty-tortilla-text label="Test"></empty-tortilla-text>`);
    await expect(page.locator('[data-empty-tortilla-component-name="text"]')).toBeVisible();
  });

  test('defaults to variant="body" rendered as a <p>', async ({ page }) => {
    await setContent(page, `<empty-tortilla-text label="Test"></empty-tortilla-text>`);
    const tag = await page
      .locator('[data-empty-tortilla-component-name="text"]')
      .evaluate((el) => el.tagName);
    expect(tag).toBe('P');
  });

  test('shows label text', async ({ page }) => {
    await setContent(page, `<empty-tortilla-text label="Test content"></empty-tortilla-text>`);
    await expect(page.locator('[data-empty-tortilla-component-name="text"]')).toContainText(
      'Test content',
    );
  });

  test('shows slotted content over label fallback', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-text label="Fallback">Slotted content</empty-tortilla-text>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="text"]')).toContainText(
      'Slotted content',
    );
  });

  for (const [variant, expectedTag] of [
    ['h1', 'H1'],
    ['h2', 'H2'],
    ['h3', 'H3'],
    ['h4', 'H4'],
    ['h5', 'H5'],
    ['h6', 'H6'],
    ['body', 'P'],
    ['caption', 'SPAN'],
    ['blockquote', 'BLOCKQUOTE'],
  ] as const) {
    test(`variant="${variant}" renders as <${expectedTag}> with matching data-variant`, async ({
      page,
    }) => {
      await setContent(
        page,
        `<empty-tortilla-text variant="${variant}" label="Test"></empty-tortilla-text>`,
      );
      const root = page.locator('[data-empty-tortilla-component-name="text"]');
      const tag = await root.evaluate((el) => el.tagName);
      expect(tag).toBe(expectedTag);
      await expect(root).toHaveAttribute('data-variant', variant);
    });
  }

  test('as overrides the rendered tag while keeping data-variant', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-text variant="h2" as="div" label="Test"></empty-tortilla-text>`,
    );
    const root = page.locator('[data-empty-tortilla-component-name="text"]');
    const tag = await root.evaluate((el) => el.tagName);
    expect(tag).toBe('DIV');
    await expect(root).toHaveAttribute('data-variant', 'h2');
    await expect(root).toHaveAttribute('role', 'heading');
    await expect(root).toHaveAttribute('aria-level', '2');
  });

  test('axe audit passes — default body variant', async ({ page }) => {
    await setContent(page, `<empty-tortilla-text label="Test"></empty-tortilla-text>`);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — heading variant overridden to div', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-text variant="h2" as="div" label="Test"></empty-tortilla-text>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: text-heading', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-text variant="h1" label="Page title"></empty-tortilla-text>`,
    );
    await expect(page).toHaveScreenshot('text-heading.png');
  });

  test('visual: text-body', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-text label="A body paragraph of text."></empty-tortilla-text>`,
    );
    await expect(page).toHaveScreenshot('text-body.png');
  });

  test('visual: text-blockquote', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-text variant="blockquote" label="A quoted passage."></empty-tortilla-text>`,
    );
    await expect(page).toHaveScreenshot('text-blockquote.png');
  });

  test('visual: text-custom-class', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-text variant="caption" label="Muted caption" outer-class="text-xs text-gray-500"></empty-tortilla-text>`,
    );
    await expect(page).toHaveScreenshot('text-custom-class.png');
  });
});
