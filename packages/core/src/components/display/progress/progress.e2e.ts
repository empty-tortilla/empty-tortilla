import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

test.describe('empty-tortilla-progress', () => {
  test('renders element with role="progressbar"', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-progress label="Loading" value="50"></empty-tortilla-progress>',
    );
    await expect(page.locator('[role="progressbar"]')).toBeAttached();
  });

  test('axe audit passes — determinate', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-progress label="Loading" value="50"></empty-tortilla-progress>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — indeterminate', async ({ page }) => {
    await setContent(page, '<empty-tortilla-progress label="Loading"></empty-tortilla-progress>');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('determinate: aria-valuenow reflects the value', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-progress label="Loading" value="42"></empty-tortilla-progress>',
    );
    await expect(page.locator('[role="progressbar"]')).toHaveAttribute('aria-valuenow', '42');
  });

  test('indeterminate: aria-valuenow is absent', async ({ page }) => {
    await setContent(page, '<empty-tortilla-progress label="Loading"></empty-tortilla-progress>');
    const attr = await page.locator('[role="progressbar"]').getAttribute('aria-valuenow');
    expect(attr).toBeNull();
  });

  test('aria-valuemin and aria-valuemax are set', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-progress label="Loading" value="50" min="0" max="200"></empty-tortilla-progress>',
    );
    await expect(page.locator('[role="progressbar"]')).toHaveAttribute('aria-valuemin', '0');
    await expect(page.locator('[role="progressbar"]')).toHaveAttribute('aria-valuemax', '200');
  });

  test('determinate state sets data-state="determinate"', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-progress label="Loading" value="50"></empty-tortilla-progress>',
    );
    await expect(page.locator('[data-empty-tortilla-component-name="progress"]')).toHaveAttribute(
      'data-state',
      'determinate',
    );
  });

  test('indeterminate state sets data-state="indeterminate"', async ({ page }) => {
    await setContent(page, '<empty-tortilla-progress label="Loading"></empty-tortilla-progress>');
    await expect(page.locator('[data-empty-tortilla-component-name="progress"]')).toHaveAttribute(
      'data-state',
      'indeterminate',
    );
  });

  test('visual: progress-0', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-progress label="Loading" value="0"></empty-tortilla-progress>',
    );
    await expect(page).toHaveScreenshot('progress-0.png');
  });

  test('visual: progress-50', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-progress label="Loading" value="50"></empty-tortilla-progress>',
    );
    await expect(page).toHaveScreenshot('progress-50.png');
  });

  test('visual: progress-100', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-progress label="Loading" value="100"></empty-tortilla-progress>',
    );
    await expect(page).toHaveScreenshot('progress-100.png');
  });

  test('visual: progress-indeterminate', async ({ page }) => {
    await setContent(page, '<empty-tortilla-progress label="Loading"></empty-tortilla-progress>');
    await expect(page).toHaveScreenshot('progress-indeterminate.png');
  });
});

test("the visible label is the bar's name, read once", async ({ page }) => {
  await setContent(
    page,
    `<empty-tortilla-progress label="Uploading" value="60"></empty-tortilla-progress>`,
  );
  const bar = page.getByRole('progressbar', { name: 'Uploading' });
  await expect(bar).toHaveCount(1);
  await expect(page.locator('[data-part="label"]')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('[data-part="label"]')).toBeVisible();
  expect((await runAxe(page)).violations).toEqual([]);
});
