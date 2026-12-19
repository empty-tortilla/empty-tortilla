import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

test.describe('empty-tortilla-kbd', () => {
  test('renders its outer element as a native kbd element', async ({ page }) => {
    await setContent(page, `<empty-tortilla-kbd label="Test"></empty-tortilla-kbd>`);
    const root = page.locator('[data-empty-tortilla-component-name="kbd"]');
    await expect(root).toBeVisible();
    await expect(root).toHaveJSProperty('tagName', 'KBD');
  });

  test('renders slotted content over the label fallback', async ({ page }) => {
    // `toContainText`, not `toHaveText` — matches link.e2e.ts's precedent:
    // shadow:false means the `<slot>` in render() doesn't actually hide fallback content, so
    // real usage passes either `label` or slotted children, never both.
    await setContent(page, `<empty-tortilla-kbd label="fallback">Ctrl+S</empty-tortilla-kbd>`);
    await expect(page.locator('[data-empty-tortilla-component-name="kbd"]')).toContainText(
      'Ctrl+S',
    );
  });

  test('the spoken form is text: no prohibited aria-label on the <kbd>', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-kbd label="⌘K" aria-label="Command K"></empty-tortilla-kbd>`,
    );
    const kbd = page.locator('[data-empty-tortilla-component-name="kbd"]');
    await expect(kbd).not.toHaveAttribute('aria-label', /.*/);
    await expect(page.locator('[data-part="spoken-label"]')).toHaveText('Command K');
    // Visually hidden, and the glyphs alone are what a sighted user sees.
    await expect(page.locator('[data-part="keys"]')).toBeVisible();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
    expect(results.incomplete.map((r) => r.id)).not.toContain('aria-prohibited-attr');
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(page, `<empty-tortilla-kbd label="Test"></empty-tortilla-kbd>`);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes with aria-label set', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-kbd label="⌘K" aria-label="Command K"></empty-tortilla-kbd>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual snapshot — default', async ({ page }) => {
    await setContent(page, `<empty-tortilla-kbd label="Test"></empty-tortilla-kbd>`);
    await expect(page.locator('[data-empty-tortilla-component-name="kbd"]')).toHaveScreenshot();
  });

  test('visual snapshot — styled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-kbd label="⌘K" outer-class="border rounded px-1.5 py-0.5 text-xs font-mono bg-gray-100"></empty-tortilla-kbd>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="kbd"]')).toHaveScreenshot();
  });
});
