import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

/**
 * The open button after the text input (utils/typeable-trigger-shell): the APG Date Picker
 * Combobox's "Choose Date" button. A touch screen reader's activation of an edit field only
 * brings up the keyboard, so the input alone cannot open the panel by touch.
 */
for (const [tag, label, panel] of [
  ['empty-tortilla-date-picker', 'Start date', 'Pick a date — Start date'],
  ['empty-tortilla-time-picker', 'Start time', 'Pick a time — Start time'],
  ['empty-tortilla-date-time-picker', 'Starts', 'Pick date & time — Starts'],
] as const) {
  test.describe(`${tag}: the open button in text mode`, { tag: '@mobile' }, () => {
    const html = (attrs = '') => `
      <button id="before">Before</button>
      <${tag} id="p" label="${label}" disable-animations ${attrs}></${tag}>
      <button id="after">After</button>`;
    const button = '#p [data-part="open-button"]';

    test('a real button named after the panel, not a Tab stop', async ({ page }) => {
      await setContent(page, html());
      const open = page.locator(button);
      await expect(open).toHaveAttribute('aria-label', panel);
      await expect(open).toHaveAttribute('aria-haspopup', 'dialog');
      await expect(open).toHaveAttribute('aria-expanded', 'false');
      await expect(open).toHaveAttribute('tabindex', '-1');
      expect(await open.evaluate((el) => el.tagName)).toBe('BUTTON');
      // The field is still one stop: the input, then what follows the picker.
      await page.locator('#before').focus();
      await page.keyboard.press('Tab');
      await expect(page.locator('#p [data-part="trigger"]')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(page.locator('#after')).toBeFocused();
    });

    test('activating it opens the panel with focus inside, and again closes it', async ({
      page,
    }) => {
      await setContent(page, html());
      const open = page.locator(button);
      // A reader's activation: focus, then click.
      await open.evaluate((el: HTMLElement) => {
        el.focus();
        el.click();
      });
      await expect(page.locator('#p [data-part="panel"]')).toBeVisible();
      await expect(open).toHaveAttribute('aria-expanded', 'true');
      await expect
        .poll(() =>
          page.evaluate(() => !!document.activeElement?.closest('#p [data-part="panel"]')),
        )
        .toBe(true);
      await open.evaluate((el: HTMLElement) => el.click());
      await expect(page.locator('#p [data-part="panel"]')).toBeHidden();
      await expect(open).toHaveAttribute('aria-expanded', 'false');
    });

    test('a pointer click on it opens the panel', async ({ page }) => {
      await setContent(page, html());
      await page.locator(button).click();
      await expect(page.locator('#p [data-part="panel"]')).toBeVisible();
    });

    test('disabled with the picker; read-only still opens', async ({ page }) => {
      await setContent(page, html('disabled'));
      await expect(page.locator(button)).toBeDisabled();
      await setContent(page, html('readonly'));
      await page.locator(button).click();
      await expect(page.locator('#p [data-part="panel"]')).toBeVisible();
    });

    test('axe audit passes with the button, closed and open', async ({ page }) => {
      await setContent(page, html());
      await runAxe(page);
      await page.locator(button).click();
      await expect(page.locator('#p [data-part="panel"]')).toBeVisible();
      await runAxe(page);
    });
  });
}
