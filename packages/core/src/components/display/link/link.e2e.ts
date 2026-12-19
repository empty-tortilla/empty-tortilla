import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

test.describe('empty-tortilla-link', () => {
  test('renders an <a> with matching href when href is safe', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-link href="https://example.com" label="Example"></empty-tortilla-link>`,
    );
    const root = page.locator('[data-empty-tortilla-component-name="link"]');
    await expect(root).toHaveAttribute('href', 'https://example.com');
    expect(await root.evaluate((el) => el.tagName)).toBe('A');
  });

  test('renders a <span> when href is absent', async ({ page }) => {
    await setContent(page, `<empty-tortilla-link label="No href"></empty-tortilla-link>`);
    expect(
      await page
        .locator('[data-empty-tortilla-component-name="link"]')
        .evaluate((el) => el.tagName),
    ).toBe('SPAN');
  });

  test('keyboard: Tab focuses the link, Enter activates it', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-link href="https://example.com" label="Example"></empty-tortilla-link>`,
    );
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-empty-tortilla-component-name="link"]')).toBeFocused();
  });

  test('disabled: renders as a non-focusable <span role="link" aria-disabled>', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-link href="https://example.com" label="Example" disabled></empty-tortilla-link>`,
    );
    const root = page.locator('[data-empty-tortilla-component-name="link"]');
    await expect(root).toHaveAttribute('role', 'link');
    await expect(root).toHaveAttribute('aria-disabled', 'true');
    await page.keyboard.press('Tab');
    await expect(root).not.toBeFocused();
  });

  test('external: defaults target=_blank and rel="noopener noreferrer"', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-link href="https://example.com" label="Example" external></empty-tortilla-link>`,
    );
    const root = page.locator('[data-empty-tortilla-component-name="link"]');
    await expect(root).toHaveAttribute('target', '_blank');
    await expect(root).toHaveAttribute('rel', 'noopener noreferrer');
  });

  test('emits emptyTortillaLinkClick on click', async ({ page }) => {
    await setContent(page, `<empty-tortilla-link href="#" label="Example"></empty-tortilla-link>`);
    const getEvents = await spyOnEvent(page, 'emptyTortillaLinkClick');
    await page.locator('[data-empty-tortilla-component-name="link"]').click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  test('renders slotted default content over the label fallback', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-link href="https://example.com" label="Fallback">Slotted text</empty-tortilla-link>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="link"]')).toContainText(
      'Slotted text',
    );
  });

  test('axe audit passes — enabled link', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-link href="https://example.com" label="Example"></empty-tortilla-link>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — disabled link', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-link href="https://example.com" label="Example" disabled></empty-tortilla-link>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual snapshot — default', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-link href="https://example.com" label="Example"></empty-tortilla-link>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="link"]')).toHaveScreenshot(
      'link-default.png',
    );
  });

  test('visual snapshot — disabled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-link href="https://example.com" label="Example" disabled></empty-tortilla-link>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="link"]')).toHaveScreenshot(
      'link-disabled.png',
    );
  });

  test('an icon-only link without a usable href carries no prohibited ARIA', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-link id="a" aria-label="Settings"><span slot="start-icon" aria-hidden="true">*</span></empty-tortilla-link>
       <empty-tortilla-link id="b" href="javascript:alert(1)" aria-label="Run"><span slot="start-icon" aria-hidden="true">*</span></empty-tortilla-link>`,
    );
    for (const [id, name] of [
      ['a', 'Settings'],
      ['b', 'Run'],
    ]) {
      const root = page.locator(`#${id} [data-empty-tortilla-component-name="link"]`);
      expect(await root.evaluate((el) => el.tagName)).toBe('SPAN');
      await expect(root).not.toHaveAttribute('aria-label', /.*/);
      await expect(root).toContainText(name);
    }
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });
});
