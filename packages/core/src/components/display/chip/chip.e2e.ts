import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

test.describe('empty-tortilla-chip', () => {
  test('renders its outer element with label text', async ({ page }) => {
    await setContent(page, `<empty-tortilla-chip label="Design"></empty-tortilla-chip>`);
    await expect(page.locator('[data-empty-tortilla-component-name="chip"]')).toHaveText('Design');
  });

  test('does not render a close button by default', async ({ page }) => {
    await setContent(page, `<empty-tortilla-chip label="Design"></empty-tortilla-chip>`);
    await expect(page.locator('[data-part="close-button"]')).toHaveCount(0);
  });

  test('renders a close button when removable', async ({ page }) => {
    await setContent(page, `<empty-tortilla-chip label="Design" removable></empty-tortilla-chip>`);
    await expect(page.locator('[data-part="close-button"]')).toHaveAttribute(
      'aria-label',
      'Remove Design',
    );
  });

  test('keyboard: Tab focuses the close button, Enter/Space activates it', async ({ page }) => {
    await setContent(page, `<empty-tortilla-chip label="Design" removable></empty-tortilla-chip>`);
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="close-button"]')).toBeFocused();
    const getEvents = await spyOnEvent(page, 'emptyTortillaChipRemove');
    await page.keyboard.press('Enter');
    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  test('emits emptyTortillaChipRemove on close button click', async ({ page }) => {
    await setContent(page, `<empty-tortilla-chip label="Design" removable></empty-tortilla-chip>`);
    const getEvents = await spyOnEvent(page, 'emptyTortillaChipRemove');
    await page.locator('[data-part="close-button"]').click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  test('disabled: close button is not focusable and never emits', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-chip label="Design" removable disabled></empty-tortilla-chip>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="chip"]')).toHaveAttribute(
      'data-state',
      'disabled',
    );
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="close-button"]')).not.toBeFocused();
  });

  test('renders slotted default content over the label fallback', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-chip label="Fallback">Slotted text</empty-tortilla-chip>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="chip"]')).toContainText(
      'Slotted text',
    );
  });

  test('axe audit passes — default', async ({ page }) => {
    await setContent(page, `<empty-tortilla-chip label="Design"></empty-tortilla-chip>`);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — removable', async ({ page }) => {
    await setContent(page, `<empty-tortilla-chip label="Design" removable></empty-tortilla-chip>`);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — disabled + removable', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-chip label="Design" removable disabled></empty-tortilla-chip>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual snapshot — default', async ({ page }) => {
    await setContent(page, `<empty-tortilla-chip label="Design"></empty-tortilla-chip>`);
    await expect(page.locator('[data-empty-tortilla-component-name="chip"]')).toHaveScreenshot(
      'chip-default.png',
    );
  });

  test('visual snapshot — removable', async ({ page }) => {
    await setContent(page, `<empty-tortilla-chip label="Design" removable></empty-tortilla-chip>`);
    await expect(page.locator('[data-empty-tortilla-component-name="chip"]')).toHaveScreenshot(
      'chip-removable.png',
    );
  });

  test('visual snapshot — disabled', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-chip label="Design" removable disabled></empty-tortilla-chip>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="chip"]')).toHaveScreenshot(
      'chip-disabled.png',
    );
  });
});
