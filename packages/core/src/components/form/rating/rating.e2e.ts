import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

test.describe('empty-tortilla-rating', () => {
  test('renders root, control and 5 items', async ({ page }) => {
    await setContent(page, '<empty-tortilla-rating aria-label="Rating"></empty-tortilla-rating>');
    await expect(page.locator('[data-empty-tortilla-component-name="rating"]')).toBeVisible();
    await expect(page.locator('[data-part="stars"]')).toBeVisible();
    await expect(page.locator('[data-part="item"]')).toHaveCount(5);
  });

  test('max prop controls item count', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-rating aria-label="Rating" max="3"></empty-tortilla-rating>',
    );
    await expect(page.locator('[data-part="item"]')).toHaveCount(3);
  });

  test('all items empty by default', async ({ page }) => {
    await setContent(page, '<empty-tortilla-rating aria-label="Rating"></empty-tortilla-rating>');
    const items = page.locator('[data-part="item"]');
    for (let i = 0; i < 5; i++) {
      await expect(items.nth(i)).toHaveAttribute('data-state', 'empty');
    }
  });

  test('defaultValue fills correct items', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-rating aria-label="Rating" default-value="3"></empty-tortilla-rating>',
    );
    const items = page.locator('[data-part="item"]');
    await expect(items.nth(0)).toHaveAttribute('data-state', 'filled');
    await expect(items.nth(1)).toHaveAttribute('data-state', 'filled');
    await expect(items.nth(2)).toHaveAttribute('data-state', 'filled');
    await expect(items.nth(3)).toHaveAttribute('data-state', 'empty');
    await expect(items.nth(4)).toHaveAttribute('data-state', 'empty');
  });

  test('clicking a star sets value and emits change', async ({ page }) => {
    await setContent(page, '<empty-tortilla-rating aria-label="Rating"></empty-tortilla-rating>');
    const getEvents = await spyOnEvent(page, 'emptyTortillaRatingChange');
    await page.locator('[data-part="item"]').nth(2).click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
    expect(events[0]).toBe(3);
    await expect(page.locator('[data-part="stars"]')).toHaveAttribute('aria-valuenow', '3');
  });

  test('clicking the same star again clears to 0', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-rating aria-label="Rating" default-value="3"></empty-tortilla-rating>',
    );
    const getEvents = await spyOnEvent(page, 'emptyTortillaRatingChange');
    await page.locator('[data-part="item"]').nth(2).click();
    const events = await getEvents();
    expect(events[0]).toBe(0);
  });

  test('ArrowRight increases value by 1', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-rating aria-label="Rating" default-value="2"></empty-tortilla-rating>',
    );
    const control = page.locator('[data-part="stars"]');
    await control.click();
    await expect(control).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(control).toHaveAttribute('aria-valuenow', '3');
  });

  test('ArrowLeft decreases value by 1', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-rating aria-label="Rating" default-value="3"></empty-tortilla-rating>',
    );
    const control = page.locator('[data-part="stars"]');
    await control.click();
    await expect(control).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(control).toHaveAttribute('aria-valuenow', '2');
  });

  test('Home sets value to 0', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-rating aria-label="Rating" default-value="4"></empty-tortilla-rating>',
    );
    const control = page.locator('[data-part="stars"]');
    await control.click();
    await expect(control).toBeFocused();
    await page.keyboard.press('Home');
    await expect(control).toHaveAttribute('aria-valuenow', '0');
  });

  test('End sets value to max', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-rating aria-label="Rating" default-value="2"></empty-tortilla-rating>',
    );
    const control = page.locator('[data-part="stars"]');
    await control.click();
    await expect(control).toBeFocused();
    await page.keyboard.press('End');
    await expect(control).toHaveAttribute('aria-valuenow', '5');
  });

  test('ArrowRight does not exceed max', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-rating aria-label="Rating" default-value="5"></empty-tortilla-rating>',
    );
    const control = page.locator('[data-part="stars"]');
    await control.click();
    await expect(control).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(control).toHaveAttribute('aria-valuenow', '5');
  });

  test('ArrowLeft does not go below 0', async ({ page }) => {
    await setContent(page, '<empty-tortilla-rating aria-label="Rating"></empty-tortilla-rating>');
    const control = page.locator('[data-part="stars"]');
    await control.click();
    await expect(control).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(control).toHaveAttribute('aria-valuenow', '0');
  });

  test('keyboard does nothing when disabled', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-rating aria-label="Rating" default-value="2" disabled></empty-tortilla-rating>',
    );
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-part="stars"]')).toHaveAttribute('aria-valuenow', '2');
  });

  test('keyboard does nothing when readonly', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-rating aria-label="Rating" default-value="2" readonly></empty-tortilla-rating>',
    );
    const control = page.locator('[data-part="stars"]');
    await control.click();
    await expect(control).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(control).toHaveAttribute('aria-valuenow', '2');
  });

  test('axe audit passes — default', async ({ page }) => {
    await setContent(page, '<empty-tortilla-rating aria-label="Rating"></empty-tortilla-rating>');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — with value', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-rating label="Quality" default-value="3"></empty-tortilla-rating>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: rating-default', async ({ page }) => {
    await setContent(page, '<empty-tortilla-rating aria-label="Rating"></empty-tortilla-rating>');
    await expect(page).toHaveScreenshot('rating-default.png');
  });

  test('visual: rating-partial', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-rating aria-label="Rating" default-value="3"></empty-tortilla-rating>',
    );
    await expect(page).toHaveScreenshot('rating-partial.png');
  });

  test('visual: rating-full', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-rating aria-label="Rating" default-value="5"></empty-tortilla-rating>',
    );
    await expect(page).toHaveScreenshot('rating-full.png');
  });

  test('visual: rating-disabled', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-rating aria-label="Rating" default-value="3" disabled></empty-tortilla-rating>',
    );
    await expect(page).toHaveScreenshot('rating-disabled.png');
  });

  test('a name set as a property still submits the value', async ({ page }) => {
    await setContent(
      page,
      `<form id="f">
        <empty-tortilla-rating name="stars" aria-label="A" default-value="3"></empty-tortilla-rating>
        <empty-tortilla-rating id="p" aria-label="B" default-value="4"></empty-tortilla-rating>
      </form>`,
    );
    await page.locator('#p').evaluate((r: any) => (r.name = 'viaProp'));
    const entries = () =>
      page.evaluate(() => [
        ...new FormData(document.querySelector<HTMLFormElement>('#f')!).entries(),
      ]);
    await expect.poll(entries).toEqual([
      ['stars', '3'],
      ['viaProp', '4'],
    ]);
  });

  test('a value set from script moves the stars and is what the form submits', async ({ page }) => {
    await setContent(
      page,
      `<form id="f">
        <empty-tortilla-rating id="r" name="stars" aria-label="Rating" value="2"></empty-tortilla-rating>
      </form>`,
    );
    const control = page.locator('[data-part="stars"]');
    const entries = () =>
      page.evaluate(() => [
        ...new FormData(document.querySelector<HTMLFormElement>('#f')!).entries(),
      ]);
    await expect(control).toHaveAttribute('aria-valuenow', '2');
    await expect.poll(entries).toEqual([['stars', '2']]);
    await page.locator('#r').evaluate((r: any) => (r.value = 4));
    await expect(control).toHaveAttribute('aria-valuenow', '4');
    await expect(page.locator('[data-part="item"][data-state="filled"]')).toHaveCount(4);
    await expect.poll(entries).toEqual([['stars', '4']]);
    // Cleared: no rating, and nothing is submitted, as an unchecked box.
    await page.locator('#r').evaluate((r: any) => (r.value = undefined));
    await expect(control).toHaveAttribute('aria-valuenow', '0');
    await expect(control).toHaveAttribute('aria-valuetext', 'No rating');
    await expect.poll(entries).toEqual([]);
  });
});
