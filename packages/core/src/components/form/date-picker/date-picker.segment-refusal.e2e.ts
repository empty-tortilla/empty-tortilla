import { test, expect } from '../../../e2e-fixtures';
import { setContent, spyOnEvent } from '../../../e2e-utils';

/**
 * A date entered in segments that the calendar rules out is refused the moment it is whole:
 * marked invalid, announced, reported with `emptyTortillaDatePickerInvalidInput`. Leaving the
 * field then puts the committed value back. That is one refusal, said and reported once: the
 * leave used to report it a second time, with the text in another form.
 */
const host = 'empty-tortilla-date-picker';
const SEG = (attrs = '') =>
  `<empty-tortilla-date-picker label="Date" input-mode="segmented" ${attrs}></empty-tortilla-date-picker>
   <input id="next" aria-label="next">`;
const seg = (page: import('@playwright/test').Page, type: string) =>
  page.locator(`[data-part="segment"][data-type="${type}"]`);
/**
 * Every message the picker's announcer says from now on, in order. An entry is one node added
 * to a lane (and removed a few seconds later), so they are recorded as they arrive.
 */
const recordSaid = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const said: string[] = [];
    (window as unknown as { said: string[] }).said = said;
    new MutationObserver((records) => {
      for (const record of records) {
        if (!(record.target as Element).hasAttribute?.('data-lane')) continue;
        for (const node of Array.from(record.addedNodes)) {
          const text = node.textContent?.trim();
          if (text) said.push(text);
        }
      }
    }).observe(document.querySelector('[data-part="announcer"]')!, {
      childList: true,
      subtree: true,
    });
  });
const said = (page: import('@playwright/test').Page) =>
  page.evaluate(() => (window as unknown as { said: string[] }).said.slice());
/** Longer than the announcer's own delay before it writes a message. */
const SETTLED = 700;
const valueOf = (page: import('@playwright/test').Page) =>
  page
    .locator(host)
    .first()
    .evaluate((el: any) => el.value);

test.describe('empty-tortilla-date-picker — a refused date in segments', () => {
  test('an empty field: reported once when entered, not again on leaving', async ({ page }) => {
    await setContent(page, SEG('min-date="2026-01-01"'));
    const refusals = await spyOnEvent(page, 'emptyTortillaDatePickerInvalidInput');
    await recordSaid(page);
    await seg(page, 'month').focus();
    await page.keyboard.type('12252019');
    await expect(seg(page, 'year')).toHaveAttribute('aria-invalid', 'true');
    await expect.poll(() => said(page)).toEqual(['Dec 25, 2019 is not available']);
    expect(await refusals()).toEqual([{ text: 'Dec 25, 2019', reason: 'unavailable' }]);

    await page.locator('#next').focus();
    // The committed (empty) value is back, still marked, with the reason in the error part.
    await expect(seg(page, 'year')).toHaveText('yyyy');
    await expect(seg(page, 'year')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator(`${host} [data-part="error"]`)).toHaveText(
      'Dec 25, 2019 is not available',
    );
    expect(await valueOf(page)).toBeUndefined();
    // negative check: the leave says and reports nothing more
    await page.waitForTimeout(SETTLED);
    expect(await said(page)).toEqual(['Dec 25, 2019 is not available']);
    expect(await refusals()).toHaveLength(1);
  });

  test('a field with a value: the same, and the value comes back', async ({ page }) => {
    await setContent(page, SEG('value="2026-03-16" min-date="2026-01-01"'));
    const refusals = await spyOnEvent(page, 'emptyTortillaDatePickerInvalidInput');
    await recordSaid(page);
    await seg(page, 'month').focus();
    // The month and the day are each a whole, allowed date with the year that stands, and are
    // committed as typed (16 December, then 25 December 2026); the year then makes it 2019.
    await page.keyboard.type('12252019');
    await expect.poll(() => said(page)).toEqual(['Dec 25, 2019 is not available']);
    expect(await refusals()).toEqual([{ text: 'Dec 25, 2019', reason: 'unavailable' }]);
    await page.locator('#next').focus();
    await expect(seg(page, 'year')).toHaveText('2026');
    await expect(seg(page, 'month')).toHaveText('12');
    expect(await valueOf(page)).toBe('2026-12-25');
    await page.waitForTimeout(SETTLED);
    expect(await said(page)).toEqual(['Dec 25, 2019 is not available']);
    expect(await refusals()).toHaveLength(1);
  });

  test('entered again after leaving, it is refused and reported again', async ({ page }) => {
    await setContent(page, SEG('min-date="2026-01-01"'));
    const refusals = await spyOnEvent(page, 'emptyTortillaDatePickerInvalidInput');
    await recordSaid(page);
    await seg(page, 'month').focus();
    await page.keyboard.type('12252019');
    await expect.poll(async () => (await said(page)).length).toBe(1);
    await page.locator('#next').focus();
    await expect(seg(page, 'year')).toHaveText('yyyy');
    await seg(page, 'month').focus();
    await page.keyboard.type('12252019');
    await expect.poll(async () => (await said(page)).length).toBe(2);
    expect(await refusals()).toHaveLength(2);
    await page.locator('#next').focus();
    await expect(seg(page, 'year')).toHaveText('yyyy');
    await page.waitForTimeout(SETTLED);
    expect(await said(page)).toHaveLength(2);
    expect(await refusals()).toHaveLength(2);
  });

  test('a refused date changed to a half-filled one is reported for what it is on leaving', async ({
    page,
  }) => {
    await setContent(page, SEG('min-date="2026-01-01"'));
    const refusals = await spyOnEvent(page, 'emptyTortillaDatePickerInvalidInput');
    await seg(page, 'month').focus();
    await page.keyboard.type('12252019');
    expect(await refusals()).toHaveLength(1);
    // The year is emptied: no longer a whole date, so no longer that refusal.
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Backspace');
    await page.locator('#next').focus();
    await expect.poll(async () => (await refusals()).length).toBe(2);
    expect((await refusals())[1]).toMatchObject({ reason: 'unparseable' });
  });

  test('a range: the refused end is reported once', async ({ page }) => {
    await setContent(page, SEG('range max-date="2026-02-01"'));
    const refusals = await spyOnEvent(page, 'emptyTortillaDatePickerInvalidInput');
    const groups = page.locator('[data-part="segments"]');
    await groups.nth(0).locator('[data-type="month"]').focus();
    await page.keyboard.type('01052026');
    await groups.nth(1).locator('[data-type="month"]').focus();
    await recordSaid(page);
    await page.keyboard.type('03032026');
    await expect.poll(() => said(page)).toEqual(['Mar 3, 2026 is not available']);
    expect(await refusals()).toEqual([{ text: 'Mar 3, 2026', reason: 'unavailable' }]);
    await page.locator('#next').focus();
    await expect(groups.nth(1).locator('[data-type="year"]')).toHaveText('yyyy');
    await page.waitForTimeout(SETTLED);
    expect(await said(page)).toEqual(['Mar 3, 2026 is not available']);
    expect(await refusals()).toHaveLength(1);
  });
});
