import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-action-bar` — the parts mock-doc cannot resolve:
 * a live region observed across a real state change.
 *
 * The markup and ARIA contract is covered in depth by `action-bar.spec.ts`.
 */
test.describe('empty-tortilla-action-bar', () => {
  test('the live region exists before the bar appears', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-action-bar id="ab"><button slot="actions">Archive</button></empty-tortilla-action-bar>`,
    );
    // Mounted while hidden on purpose: a region inserted at the same moment its text appears is
    // frequently missed, because screen readers watch regions that already exist.
    await expect(page.locator('[data-part="status"]')).toHaveCount(1);
    await expect(page.locator('[data-part="status"]')).toHaveText('');
    await expect(page.locator('[data-part="bar"]')).toBeHidden();

    await page.locator('#ab').evaluate((el) => ((el as HTMLElement & { count: number }).count = 3));
    await expect(page.locator('[data-part="bar"]')).toBeVisible();
    await expect(page.locator('[data-part="status"]')).toHaveText('3 selected');
  });

  test('Escape on a focused action fires the dismiss event', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-action-bar count="3"><button slot="actions">Archive</button></empty-tortilla-action-bar>`,
    );
    const fired = page.evaluate(
      () =>
        new Promise<boolean>((resolve) =>
          document.addEventListener('emptyTortillaActionBarDismiss', () => resolve(true), {
            once: true,
          }),
        ),
    );
    await page.getByRole('button', { name: 'Archive' }).focus();
    await page.keyboard.press('Escape');
    expect(await fired).toBe(true);
  });

  test('toolbar mode is one Tab stop with arrows, Home and End between the controls', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="before">Before</button>
      <empty-tortilla-action-bar count="2" toolbar>
        <button slot="actions" id="a1">Archive</button>
        <button slot="actions" id="a2">Delete</button>
      </empty-tortilla-action-bar>
      <button id="after">After</button>`,
    );
    await expect(page.locator('[role="toolbar"]')).toHaveCount(1);
    await expect(page.locator('[role="toolbar"]')).toHaveAttribute(
      'aria-label',
      'Selection actions',
    );
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#a1')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#a2')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-part="dismiss-button"]')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(page.locator('#a1')).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.locator('[data-part="dismiss-button"]')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#a2')).toBeFocused();
    // One stop: Tab leaves the bar.
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#a2')).toBeFocused();
    // Escape still clears.
    const dismissed = await spyOnEvent(page, 'emptyTortillaActionBarDismiss');
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await dismissed()).length).toBe(1);
  });

  test('turning toolbar off gives every control its own Tab stop back', async ({ page }) => {
    await setContent(
      page,
      `<button id="before">Before</button>
      <empty-tortilla-action-bar id="ab" count="2" toolbar>
        <button slot="actions" id="a1">Archive</button>
        <button slot="actions" id="a2" tabindex="0">Delete</button>
      </empty-tortilla-action-bar>
      <button id="after">After</button>`,
    );
    await page.locator('#a1').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#a2')).toBeFocused();
    await page.locator('#ab').evaluate((el) => ((el as any).toolbar = false));
    await expect(page.locator('[role="group"]')).toHaveCount(1);
    // The roving tabindex is gone; a tabindex the page set itself is kept.
    await expect(page.locator('#a1')).not.toHaveAttribute('tabindex');
    await expect(page.locator('#a2')).toHaveAttribute('tabindex', '0');
    await page.locator('#before').focus();
    for (const stop of ['#a1', '#a2', '[data-part="dismiss-button"]', '#after']) {
      await page.keyboard.press('Tab');
      await expect(page.locator(stop)).toBeFocused();
    }
  });

  test('toolbar mode mirrors the arrows under dir="rtl"', async ({ page }) => {
    await setContent(
      page,
      `<div dir="rtl"><empty-tortilla-action-bar count="2" toolbar>
        <button slot="actions" id="a1">Archive</button>
        <button slot="actions" id="a2">Delete</button>
      </empty-tortilla-action-bar></div>`,
    );
    await page.locator('#a1').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#a2')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#a1')).toBeFocused();
  });

  test('clearing from inside the bar returns focus to where it came from', async ({ page }) => {
    await setContent(
      page,
      `<input type="checkbox" id="row" aria-label="Row 1" />
      <empty-tortilla-action-bar id="ab" count="1">
        <button slot="actions">Archive</button>
      </empty-tortilla-action-bar>`,
    );
    await page
      .locator('#ab')
      .evaluate((el) =>
        el.addEventListener('emptyTortillaActionBarDismiss', () => ((el as any).count = 0)),
      );
    await page.locator('#row').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="dismiss-button"]')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-part="bar"]')).toBeHidden();
    await expect(page.locator('#row')).toBeFocused();
  });

  test('passes axe with actions', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-action-bar count="3"><button slot="actions">Archive</button></empty-tortilla-action-bar>`,
    );
    expect((await runAxe(page)).violations).toEqual([]);
  });
});
