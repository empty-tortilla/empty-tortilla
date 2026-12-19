import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

test.describe('empty-tortilla-label', () => {
  test('renders its outer element', async ({ page }) => {
    await setContent(page, `<empty-tortilla-label label="Test"></empty-tortilla-label>`);
    await expect(page.locator('[data-empty-tortilla-component-name="label"]')).toBeVisible();
  });

  test('as="label" (default): clicking the label text focuses the associated input', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-label label="Email" for="email-input"></empty-tortilla-label>
       <input id="email-input" type="text" />`,
    );
    await page.locator('[data-empty-tortilla-component-name="label"]').click();
    await expect(page.locator('#email-input')).toBeFocused();
  });

  test('as="label" with a checkbox: clicking the label text toggles it', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-label label="Accept terms" for="terms"></empty-tortilla-label>
       <input id="terms" type="checkbox" />`,
    );
    const checkbox = page.locator('#terms');
    await expect(checkbox).not.toBeChecked();
    await page.locator('[data-empty-tortilla-component-name="label"]').click();
    await expect(checkbox).toBeChecked();
  });

  test('as="legend": renders a <legend>, no for attribute even when for is set', async ({
    page,
  }) => {
    await setContent(
      page,
      `<fieldset>
         <empty-tortilla-label as="legend" label="Shipping address" for="ignored"></empty-tortilla-label>
       </fieldset>`,
    );
    const root = page.locator('[data-empty-tortilla-component-name="label"]');
    await expect(root).toHaveJSProperty('tagName', 'LEGEND');
    await expect(root).not.toHaveAttribute('for');
  });

  test('as="span": renders inertly — clicking it does not focus/toggle a companion control', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-label as="span" label="Notifications" label-id="sw-label"></empty-tortilla-label>
       <button id="sw" role="switch" aria-checked="false" aria-labelledby="sw-label">Off</button>`,
    );
    const root = page.locator('[data-empty-tortilla-component-name="label"]');
    await expect(root).toHaveJSProperty('tagName', 'SPAN');
    await root.click();
    await expect(page.locator('#sw')).not.toBeFocused();
    await expect(page.locator('#sw')).toHaveAttribute('aria-checked', 'false');
  });

  test('start/end slots render composed content', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-label label="Email">
         <span slot="start" data-testid="start-content">@</span>
         <span slot="end" data-testid="end-content">*</span>
       </empty-tortilla-label>`,
    );
    await expect(page.locator('[data-part="start"] [data-testid="start-content"]')).toBeVisible();
    await expect(page.locator('[data-part="end"] [data-testid="end-content"]')).toBeVisible();
  });

  test('required shows the default indicator; required-indicator slot overrides it', async ({
    page,
  }) => {
    await setContent(page, `<empty-tortilla-label label="Email" required></empty-tortilla-label>`);
    await expect(page.locator('[data-part="required-indicator"]')).toHaveText('*');

    await setContent(
      page,
      `<empty-tortilla-label label="Email" required>
         <span slot="required-indicator">(required)</span>
       </empty-tortilla-label>`,
    );
    await expect(page.locator('[data-part="required-indicator"]')).toContainText('(required)');
  });

  test('axe audit passes — standalone with a real associated control', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-label label="Email" for="email-input" required></empty-tortilla-label>
       <input id="email-input" type="text" required />`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — as="legend" inside a fieldset', async ({ page }) => {
    await setContent(
      page,
      `<fieldset>
         <empty-tortilla-label as="legend" label="Shipping address"></empty-tortilla-label>
         <label for="street">Street</label>
         <input id="street" type="text" />
       </fieldset>`,
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual snapshot — default', async ({ page }) => {
    await setContent(page, `<empty-tortilla-label label="Test"></empty-tortilla-label>`);
    await expect(page.locator('[data-empty-tortilla-component-name="label"]')).toHaveScreenshot();
  });

  test('visual snapshot — required with start/end content', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-label label="Email" required>
         <span slot="start">@</span>
         <span slot="end">#</span>
       </empty-tortilla-label>`,
    );
    await expect(page.locator('[data-empty-tortilla-component-name="label"]')).toHaveScreenshot();
  });
});

test.describe('empty-tortilla-label — pointing at a library control', () => {
  test('for="host-id" names the control inside and a click focuses it', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-label label="Street" for="tf"></empty-tortilla-label>
       <empty-tortilla-text-field id="tf"></empty-tortilla-text-field>`,
    );
    await expect(page.locator('#tf input')).toHaveAccessibleName('Street');
    await page.locator('[data-empty-tortilla-component-name="label"]').click();
    await expect(page.locator('#tf input')).toBeFocused();
  });

  test('requiredText is read with the label but not shown', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-label label="Email" for="e" required required-text="required"></empty-tortilla-label>
       <input id="e" type="text" />`,
    );
    await expect(page.locator('#e')).toHaveAccessibleName('Email required');
    await expect(page.locator('[data-part="required-text"]')).toHaveCSS('position', 'absolute');
  });
});
