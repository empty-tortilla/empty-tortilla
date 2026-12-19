import { test, expect } from '../../../e2e-fixtures';
import { setContent, spyOnEvent } from '../../../e2e-utils';

const valueOf = (page: import('@playwright/test').Page) =>
  page.locator('empty-tortilla-date-time-picker').evaluate((el: any) => el.value);

test.describe('empty-tortilla-date-time-picker — entry and focus', () => {
  test('focus then blur without typing stays valid (pt-BR, fi, ar-EG)', async ({ page }) => {
    for (const locale of ['pt-BR', 'fi', 'ar-EG']) {
      await setContent(
        page,
        `<empty-tortilla-date-time-picker label="When" locale="${locale}" value="2026-11-10T10:30"></empty-tortilla-date-time-picker>
         <input id="next" aria-label="next">`,
      );
      await page.locator('[data-part="trigger"]').focus();
      await page.locator('#next').focus();
      await expect(page.locator('[data-part="trigger"]')).not.toHaveAttribute('aria-invalid', /.*/);
      // negative check: past the settle, nothing was said
      await page.waitForTimeout(600);
      await expect(page.locator('[data-part="announcer"] [data-lane] > div')).toHaveCount(0);
    }
  });

  test('emptying the text clears the value', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-time-picker label="When" value="2026-01-02T10:30"></empty-tortilla-date-time-picker>
       <input id="next" aria-label="next">`,
    );
    const changes = await spyOnEvent(page, 'emptyTortillaDateTimePickerChange');
    await page.locator('[data-part="trigger"]').fill('');
    await page.locator('#next').focus();
    expect(await valueOf(page)).toBeNull();
    expect(await changes()).toEqual([null]);
    await expect(page.locator('[data-part="trigger"]')).not.toHaveAttribute('aria-invalid', /.*/);
  });

  test('focus moving to the next field closes the panel', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-time-picker label="When" value="2026-01-02T10:30"></empty-tortilla-date-time-picker>
       <input id="next" aria-label="next">`,
    );
    await page.locator('[data-part="trigger"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.locator('#next').focus();
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await expect(page.locator('#next')).toBeFocused();
    expect(
      await page.locator('empty-tortilla-date-time-picker').evaluate((el: any) => el.open),
    ).toBe(false);
  });

  test('reopening returns to the selected date', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-time-picker label="When" value="2026-01-02T10:30"></empty-tortilla-date-time-picker>`,
    );
    const input = page.locator('[data-part="trigger"]');
    await input.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-date="2026-01-02"] [data-part="day-button"]')).toBeFocused();
    await page.keyboard.press('PageDown');
    await expect(page.locator('[data-part="month-year"]')).toContainText('February 2026');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await input.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="month-year"]')).toContainText('January 2026');
    await expect(page.locator('[data-date="2026-01-02"] [data-part="day-button"]')).toBeFocused();
  });

  test('helper and error slots reach the field and describe the input', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-date-time-picker label="When" invalid>
         <span slot="helper">Aide</span><span slot="error">Erreur</span>
       </empty-tortilla-date-time-picker>`,
    );
    // Scoped to the date-picker's field: the inline time-picker composes a field of its own.
    await expect(page.locator('[data-part="helper"][id$="-trigger-helper"]')).toHaveText('Aide');
    await expect(page.locator('[data-part="error"][id$="-trigger-error"]')).toHaveText('Erreur');
    const describedBy = (await page
      .locator('[data-part="trigger"]')
      .getAttribute('aria-describedby'))!;
    expect(describedBy).toContain('-helper');
    expect(describedBy).toContain('-error');
  });
});
