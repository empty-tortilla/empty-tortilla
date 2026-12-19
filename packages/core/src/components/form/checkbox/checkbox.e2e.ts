import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

test.describe('empty-tortilla-checkbox', () => {
  test('renders a visible checkbox input and label', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-checkbox label="Accept terms"></empty-tortilla-checkbox>',
    );
    await expect(page.locator('input[type="checkbox"]')).toBeVisible();
    await expect(page.locator('label')).toBeVisible();
    await expect(page.locator('label')).toContainText('Accept terms');
  });

  test('label htmlFor matches input id', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-checkbox label="Accept terms"></empty-tortilla-checkbox>',
    );
    const inputId = await page.locator('input[type="checkbox"]').getAttribute('id');
    const labelFor = await page.locator('label').getAttribute('for');
    expect(inputId).toBeTruthy();
    expect(labelFor).toBe(inputId);
  });

  test('aria-label on the tag names the checkbox (no visible label) and passes axe', async ({
    page,
  }) => {
    await setContent(
      page,
      '<empty-tortilla-checkbox aria-label="Select row"></empty-tortilla-checkbox>',
    );
    await expect(page.getByRole('checkbox', { name: 'Select row' })).toHaveCount(1);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('aria-labelledby on the tag names the checkbox', async ({ page }) => {
    await setContent(
      page,
      '<span id="hdr">Select all</span><empty-tortilla-checkbox aria-labelledby="hdr"></empty-tortilla-checkbox>',
    );
    await expect(page.getByRole('checkbox', { name: 'Select all' })).toHaveCount(1);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('clicking the checkbox emits emptyTortillaCheckboxChange with true', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-checkbox label="Accept terms"></empty-tortilla-checkbox>',
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaCheckboxChange');
    await page.locator('input[type="checkbox"]').click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBe(true);
  });

  test('unchecking emits emptyTortillaCheckboxChange with false', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-checkbox label="Accept terms" checked></empty-tortilla-checkbox>',
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaCheckboxChange');
    await page.locator('input[type="checkbox"]').click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBe(false);
  });

  test('disabled checkbox cannot be clicked', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-checkbox label="Accept terms" disabled></empty-tortilla-checkbox>',
    );
    await expect(page.locator('input[type="checkbox"]')).toBeDisabled();
  });

  test('disabled state sets data-state="disabled" on root', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-checkbox label="Accept terms" disabled></empty-tortilla-checkbox>',
    );
    await expect(
      page.locator('empty-tortilla-checkbox > [data-empty-tortilla-component-name="checkbox"]'),
    ).toHaveAttribute('data-state', 'disabled');
  });

  test('invalid state renders error text with role="alert"', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-checkbox label="Accept terms" invalid error-text="Required"></empty-tortilla-checkbox>',
    );
    const error = page.locator('[data-part="error"]');
    await expect(error).toBeVisible();
    await expect(error).toHaveAttribute('role', 'alert');
    await expect(error).toContainText('Required');
  });

  test('invalid state sets aria-invalid on input', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-checkbox label="Accept terms" invalid error-text="Required"></empty-tortilla-checkbox>',
    );
    await expect(page.locator('input[type="checkbox"]')).toHaveAttribute('aria-invalid', 'true');
  });

  test('helper text is rendered', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-checkbox label="Accept terms" helper-text="Read the terms first"></empty-tortilla-checkbox>',
    );
    await expect(page.locator('[data-part="helper"]')).toContainText('Read the terms first');
  });

  test('axe audit passes — default', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-checkbox label="Accept terms"></empty-tortilla-checkbox>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — invalid', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-checkbox label="Accept terms" invalid error-text="Required"></empty-tortilla-checkbox>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — disabled', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-checkbox label="Accept terms" disabled></empty-tortilla-checkbox>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });
});
