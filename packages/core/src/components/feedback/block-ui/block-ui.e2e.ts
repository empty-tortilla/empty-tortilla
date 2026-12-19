import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-block-ui` — the part mock-doc cannot resolve:
 * `inert` actually keeping focus and clicks out of the region, and the overlay sitting over it.
 *
 * The markup and announcement contract is covered in `block-ui.spec.ts`.
 */
const REGION = (attrs = '') => `
  <button id="before">Before</button>
  <empty-tortilla-block-ui id="bu" ${attrs}>
    <button id="inner">Inside</button>
  </empty-tortilla-block-ui>
  <button id="after">After</button>`;

test.describe('empty-tortilla-block-ui', () => {
  test('a blocked region is skipped by Tab and its controls cannot be clicked', async ({
    page,
  }) => {
    await setContent(page, REGION('blocked'));
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();

    // The overlay covers the button; a click at its position lands on the overlay, not on it.
    const clicked = await page.evaluate(() => {
      let hit = false;
      document.getElementById('inner')!.addEventListener('click', () => (hit = true));
      const rect = document.getElementById('inner')!.getBoundingClientRect();
      const target = document.elementFromPoint(rect.left + 2, rect.top + 2);
      target?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      return hit;
    });
    expect(clicked).toBe(false);
    await expect(page.locator('[data-part="overlay"]')).toBeVisible();
  });

  test('unblocking gives the region back', async ({ page }) => {
    await setContent(page, REGION('blocked'));
    await page
      .locator('#bu')
      .evaluate((el) => ((el as HTMLElement & { blocked: boolean }).blocked = false));
    // The region is released on the next render; a Tab pressed before it still skips it.
    await expect(page.locator('[data-part="content"]')).not.toHaveAttribute('inert');
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#inner')).toBeFocused();
    await expect(page.locator('[data-part="overlay"]')).toBeHidden();
  });

  test('blocking moves focus out of the region rather than trapping it', async ({ page }) => {
    await setContent(page, REGION());
    await page.locator('#inner').focus();
    await page
      .locator('#bu')
      .evaluate((el) => ((el as HTMLElement & { blocked: boolean }).blocked = true));
    await expect(page.locator('#inner')).not.toBeFocused();
    // Focus parks on the cover, whose name says it: the region stays quiet.
    await expect(page.getByRole('group', { name: 'Loading' })).toBeFocused();
    await expect(page.locator('[data-part="status"]')).toHaveText('');
  });

  const setBlocked = (page: import('@playwright/test').Page, blocked: boolean) =>
    page
      .locator('#bu')
      .evaluate((el, b) => ((el as HTMLElement & { blocked: boolean }).blocked = b), blocked);
  const activeId = (page: import('@playwright/test').Page) =>
    page.evaluate(() => {
      const a = document.activeElement as HTMLElement | null;
      return a?.id || a?.getAttribute('data-part') || a?.tagName;
    });

  test('focus inside is parked on the overlay while blocked and comes back after', async ({
    page,
  }) => {
    await setContent(page, REGION('label="Saving"'));
    await page.locator('#inner').focus();
    await setBlocked(page, true);
    await expect.poll(() => activeId(page)).toBe('overlay');
    await expect(page.getByRole('group', { name: 'Saving' })).toBeFocused();
    // Focus says it, so the region does not say it again.
    await expect(page.locator('[data-part="status"]')).toHaveText('');
    await setBlocked(page, false);
    await expect(page.locator('#inner')).toBeFocused();
  });

  test('focus elsewhere: the region says the label once, and the cover has no name of its own', async ({
    page,
  }) => {
    await setContent(page, REGION('label="Saving"'));
    await page.locator('#before').focus();
    await setBlocked(page, true);
    await expect(page.locator('[data-part="status"]')).toHaveText('Saving');
    const overlay = page.locator('[data-part="overlay"]');
    await expect(overlay).toBeVisible();
    await expect(overlay).not.toHaveAttribute('aria-label', /.*/);
    await expect(overlay).not.toHaveAttribute('tabindex', /.*/);
    await expect(page.getByRole('group', { name: 'Saving' })).toHaveCount(0);
    await expect(page.locator('#before')).toBeFocused();
  });

  test('a parked overlay the user tabs away from loses its name and stays silent', async ({
    page,
  }) => {
    await setContent(page, REGION('label="Saving"'));
    await page.locator('#inner').focus();
    await setBlocked(page, true);
    await expect.poll(() => activeId(page)).toBe('overlay');
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
    await expect(page.locator('[data-part="overlay"]')).not.toHaveAttribute('aria-label', /.*/);
    await expect(page.locator('[data-part="status"]')).toHaveText('');
  });

  test('unblocking leaves focus alone when the user moved it during the block', async ({
    page,
  }) => {
    await setContent(page, REGION());
    await page.locator('#inner').focus();
    await setBlocked(page, true);
    await expect.poll(() => activeId(page)).toBe('overlay');
    await page.locator('#after').focus();
    await setBlocked(page, false);
    await expect(page.locator('#after')).toBeFocused();
  });

  test('fullscreen: the overlay is modal — Tab cannot reach the page behind it', async ({
    page,
  }) => {
    await setContent(page, REGION('fullscreen'));
    let afterClicks = 0;
    await page.exposeFunction('afterClicked', () => (afterClicks += 1));
    await page.evaluate(() =>
      document
        .getElementById('after')!
        .addEventListener('click', () => (window as any).afterClicked()),
    );
    await page.locator('#before').focus();
    await setBlocked(page, true);
    await expect.poll(() => activeId(page)).toBe('overlay');
    await expect(page.getByRole('group', { name: 'Loading' })).toBeFocused();
    await expect(page.locator('[data-part="status"]')).toHaveText('');
    for (const key of ['Tab', 'Tab', 'Shift+Tab', 'Enter']) {
      await page.keyboard.press(key);
      expect(await activeId(page)).toBe('overlay');
    }
    expect(afterClicks).toBe(0);
    await setBlocked(page, false);
    await expect(page.locator('#before')).toBeFocused();
    // The page is the user's again.
    await page.keyboard.press('Tab');
    await expect(page.locator('#inner')).toBeFocused();
  });

  test('passes axe blocked', async ({ page }) => {
    await setContent(page, REGION('blocked'));
    expect((await runAxe(page)).violations).toEqual([]);
  });
});
