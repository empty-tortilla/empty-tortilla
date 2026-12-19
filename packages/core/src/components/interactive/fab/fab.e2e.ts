import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement } from '../../../e2e-utils';

test.describe('empty-tortilla-fab', () => {
  test('renders a button pinned to the bottom-end by default', async ({ page }) => {
    await setContent(page, '<empty-tortilla-fab aria-label="Compose"></empty-tortilla-fab>');
    const el = page.locator('empty-tortilla-button');
    await expect(el).toHaveCSS('position', 'fixed');
    const box = await el.boundingBox();
    const viewport = page.viewportSize()!;
    expect(box).not.toBeNull();
    // Bottom-right, 24px from each edge (within a few px of rounding tolerance).
    expect(Math.round(viewport.width - (box!.x + box!.width))).toBeCloseTo(24, 0);
    expect(Math.round(viewport.height - (box!.y + box!.height))).toBeCloseTo(24, 0);
  });

  test('applies the requested corner and offset', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-fab aria-label="Compose" position="top-start" offset="40px"></empty-tortilla-fab>',
    );
    const box = (await page.locator('empty-tortilla-button').boundingBox())!;
    expect(Math.round(box.x)).toBeCloseTo(40, 0);
    expect(Math.round(box.y)).toBeCloseTo(40, 0);
  });

  test('accessible name comes from aria-label', async ({ page }) => {
    await setContent(page, '<empty-tortilla-fab aria-label="Compose"></empty-tortilla-fab>');
    await expect(page.getByRole('button', { name: 'Compose' })).toBeVisible();
  });

  test('clicking emits emptyTortillaFabClick', async ({ page }) => {
    await setContent(page, '<empty-tortilla-fab aria-label="Compose"></empty-tortilla-fab>');
    const getEvents = await spyOnEvent(page, 'emptyTortillaFabClick');
    await page.getByRole('button', { name: 'Compose' }).click();
    const events = await getEvents();
    expect(events).toHaveLength(1);
  });

  test('disabled button is not clickable and not focusable', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-fab aria-label="Compose" disabled></empty-tortilla-fab>',
    );
    await expect(page.getByRole('button', { name: 'Compose' })).toBeDisabled();
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(page, '<empty-tortilla-fab aria-label="Compose"></empty-tortilla-fab>');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: fab-default', async ({ page }) => {
    await setContent(
      page,
      `<style>
        empty-tortilla-fab empty-tortilla-button [data-empty-tortilla-component-name="button"] { width: 56px; height: 56px; border-radius: 9999px; background: #4f46e5; color: #fff; border: none; box-shadow: 0 4px 12px rgba(0,0,0,0.2); display: flex; align-items: center; justify-content: center; font-size: 24px; cursor: pointer; }
      </style>
      <empty-tortilla-fab aria-label="Compose">+</empty-tortilla-fab>`,
    );
    await expect(page).toHaveScreenshot('fab-default.png');
  });
});

test.describe('empty-tortilla-fab — scroll to top', () => {
  const PAGE = `
    <div id="box" style="height:200px;overflow:auto">
      <div style="height:2000px">tall</div>
    </div>
    <empty-tortilla-fab id="top" aria-label="Back to top" reveal-after="300" scroll-action="top" scroll-target="#box">↑</empty-tortilla-fab>`;

  test('hidden until the container scrolls past the threshold, then scrolls it back on click', async ({
    page,
  }) => {
    await setContent(page, PAGE);
    const fab = page.locator('#top');
    // The host is an inline element whose only child is position: fixed, so it has no box of
    // its own; visibility is judged on the button, presence in the tab order on `hidden`.
    await expect(fab).toHaveAttribute('hidden', '');
    await expect(fab.locator('button')).toBeHidden();
    await expect(fab).toHaveAttribute('data-state', 'hidden');

    await page.locator('#box').evaluate((el) => (el.scrollTop = 800));
    await expect(fab.locator('button')).toBeVisible();
    await expect(fab).not.toHaveAttribute('hidden', '');
    await expect(fab).toHaveAttribute('data-state', 'visible');

    // Reduced motion makes the scroll instant, so the assertion does not race an animation.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await fab.locator('button').click();
    await expect.poll(() => page.locator('#box').evaluate((el) => el.scrollTop)).toBe(0);
    await expect(fab.locator('button')).toBeHidden();
  });

  test('keyboard: Enter on the viewport back-to-top button moves focus to the top of the page', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setContent(
      page,
      `<a id="first-link" href="#a">First</a>
      <div style="height:3000px">tall</div>
      <empty-tortilla-fab id="top" aria-label="Back to top" reveal-after="200" scroll-action="top">↑</empty-tortilla-fab>
      <a id="footer-link" href="#b">Footer</a>`,
    );
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const button = page.locator('#top button');
    await expect(button).toBeVisible();
    await button.focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.locator('#top')).toHaveAttribute('hidden', '');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('first-link');
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('keyboard: Enter on a container back-to-top button moves focus to the container start', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await setContent(
      page,
      `${PAGE.replace('<div style="height:2000px">tall</div>', '<a id="in-box" href="#a">In box</a><div style="height:2000px">tall</div>')}
      <a id="footer-link" href="#b">Footer</a>`,
    );
    await page.locator('#box').evaluate((el) => (el.scrollTop = 800));
    const button = page.locator('#top button');
    await expect(button).toBeVisible();
    await button.focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => page.locator('#box').evaluate((el) => el.scrollTop)).toBe(0);
    await expect(page.locator('#top')).toHaveAttribute('hidden', '');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('box');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('in-box');
    expect(await page.locator('#box').evaluate((el) => el.scrollTop)).toBe(0);
  });
});

test.describe('empty-tortilla-fab after a DOM move', () => {
  test('still reveals on scroll after it is moved', async ({ page }) => {
    await setContent(
      page,
      `<div id="box" style="height:200px;overflow:auto">
        <div style="height:2000px">tall</div>
      </div>
      <empty-tortilla-fab id="top" aria-label="Back to top" reveal-after="300" scroll-target="#box">↑</empty-tortilla-fab>`,
    );
    const fab = page.locator('#top');
    await expect(fab).toHaveAttribute('data-state', 'hidden');
    await moveElement(page, '#top');
    await page.locator('#box').evaluate((el) => (el.scrollTop = 800));
    await expect(fab).toHaveAttribute('data-state', 'visible');
  });
});
