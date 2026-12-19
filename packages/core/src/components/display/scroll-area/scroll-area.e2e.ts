import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

test.describe('empty-tortilla-scroll-area', () => {
  test('renders its outer element and viewport parts', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-scroll-area><p>Content</p></empty-tortilla-scroll-area>',
    );
    await expect(page.locator('[data-empty-tortilla-component-name="scroll-area"]')).toBeVisible();
    await expect(page.locator('[data-part="viewport"]')).toBeVisible();
  });

  test('default data-orientation is vertical', async ({ page }) => {
    await setContent(page, '<empty-tortilla-scroll-area></empty-tortilla-scroll-area>');
    await expect(
      page.locator('[data-empty-tortilla-component-name="scroll-area"]'),
    ).toHaveAttribute('data-orientation', 'vertical');
  });

  test('data-orientation reflects prop', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-scroll-area orientation="horizontal"></empty-tortilla-scroll-area>',
    );
    await expect(
      page.locator('[data-empty-tortilla-component-name="scroll-area"]'),
    ).toHaveAttribute('data-orientation', 'horizontal');
  });

  test('data-type reflects type prop', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-scroll-area type="overlay"></empty-tortilla-scroll-area>',
    );
    await expect(
      page.locator('[data-empty-tortilla-component-name="scroll-area"]'),
    ).toHaveAttribute('data-type', 'overlay');
  });

  const OVERFLOWING = (label = '') => `
    <empty-tortilla-scroll-area ${label} viewport-class="box">
      <div style="height: 600px">Tall content</div>
    </empty-tortilla-scroll-area>
    <style>.box { height: 120px; overflow-y: auto; }</style>`;

  test('an overflowing viewport is a focusable, named region', async ({ page }) => {
    await setContent(page, OVERFLOWING('aria-label="Log output"'));
    const viewport = page.locator('[data-part="viewport"]');
    await expect(viewport).toHaveAttribute('tabindex', '0');
    await expect(viewport).toHaveAttribute('role', 'region');
    await expect(viewport).toHaveAttribute('aria-label', 'Log output');
    await page.keyboard.press('Tab');
    await expect(viewport).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  });

  test('focusable off: an overflowing viewport is neither a tab stop nor a region, and turning it off takes them back', async ({
    page,
  }) => {
    await setContent(page, OVERFLOWING('aria-label="Log output" focusable="false"'));
    const viewport = page.locator('[data-part="viewport"]');
    await expect
      .poll(() => viewport.evaluate((el) => el.scrollHeight > el.clientHeight))
      .toBe(true);
    // Out of the Tab order, also in Firefox, which makes every scrolling box a stop of its own.
    await expect(viewport).toHaveAttribute('tabindex', '-1');
    await expect(viewport).not.toHaveAttribute('role', /.*/);
    await expect(viewport).not.toHaveAttribute('aria-label', /.*/);
    await page.keyboard.press('Tab');
    await expect(viewport).not.toBeFocused();

    await setContent(page, OVERFLOWING('aria-label="Log output"'));
    await expect(viewport).toHaveAttribute('role', 'region');
    await page
      .locator('empty-tortilla-scroll-area')
      .evaluate((el) => ((el as HTMLElement & { focusable: boolean }).focusable = false));
    await expect(viewport).toHaveAttribute('tabindex', '-1');
    await expect(viewport).not.toHaveAttribute('role', /.*/);
    await expect(viewport).not.toHaveAttribute('aria-label', /.*/);
    // And back on: the region again.
    await page
      .locator('empty-tortilla-scroll-area')
      .evaluate((el) => ((el as HTMLElement & { focusable: boolean }).focusable = true));
    await expect(viewport).toHaveAttribute('tabindex', '0');
    await expect(viewport).toHaveAttribute('role', 'region');
  });

  test('a viewport whose content fits is not a tab stop and has no role', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-scroll-area aria-label="Log output" viewport-class="box"><p>short</p></empty-tortilla-scroll-area><style>.box { height: 120px; overflow-y: auto; }</style>',
    );
    const viewport = page.locator('[data-part="viewport"]');
    await expect(viewport).not.toHaveAttribute('tabindex', /.*/);
    await expect(viewport).not.toHaveAttribute('role', /.*/);
  });

  test('the region follows the content: it goes when the content shrinks', async ({ page }) => {
    await setContent(page, OVERFLOWING());
    const viewport = page.locator('[data-part="viewport"]');
    await expect(viewport).toHaveAttribute('tabindex', '0');
    await page.evaluate(() => {
      (document.querySelector('[data-part="viewport"] > div') as HTMLElement).style.height = '20px';
    });
    await expect(viewport).not.toHaveAttribute('tabindex', /.*/);
  });

  test('content appended later makes a fixed-height viewport a tab stop', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-scroll-area aria-label="Log" viewport-class="box"><p>one</p></empty-tortilla-scroll-area><style>.box { height: 100px; overflow-y: auto; }</style>',
    );
    const viewport = page.locator('[data-part="viewport"]');
    await expect(viewport).not.toHaveAttribute('tabindex', /.*/);
    await page.evaluate(() => {
      const box = document.querySelector('[data-part="viewport"]')!;
      for (let i = 0; i < 30; i++)
        box.appendChild(Object.assign(document.createElement('p'), { textContent: `line ${i}` }));
    });
    await expect(viewport).toHaveAttribute('tabindex', '0');
    await expect(viewport).toHaveAttribute('aria-label', 'Log');
  });

  test('a label changed after load renames the region and leaves the host bare', async ({
    page,
  }) => {
    await setContent(page, OVERFLOWING('aria-label="Old"'));
    const viewport = page.locator('[data-part="viewport"]');
    const host = page.locator('empty-tortilla-scroll-area');
    await expect(viewport).toHaveAttribute('aria-label', 'Old');
    await host.evaluate((el: any) => (el.ariaLabel = 'New'));
    await expect(viewport).toHaveAttribute('aria-label', 'New');
    await host.evaluate((el) => el.setAttribute('aria-label', 'Newer'));
    await expect(viewport).toHaveAttribute('aria-label', 'Newer');
    await expect(host).not.toHaveAttribute('aria-label', /.*/);
    await host.evaluate((el: any) => (el.ariaLabel = ''));
    await expect(viewport).not.toHaveAttribute('aria-label', /.*/);
    await expect(viewport).toHaveAttribute('tabindex', '0');
  });

  test('renders slotted content', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-scroll-area><p data-testid="inner">Hello</p></empty-tortilla-scroll-area>',
    );
    await expect(page.locator('[data-testid="inner"]')).toBeVisible();
    await expect(page.locator('[data-testid="inner"]')).toContainText('Hello');
  });

  test('axe audit passes — default', async ({ page }) => {
    await setContent(page, '<empty-tortilla-scroll-area></empty-tortilla-scroll-area>');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — with aria-label', async ({ page }) => {
    await setContent(
      page,
      '<empty-tortilla-scroll-area aria-label="Log output"></empty-tortilla-scroll-area>',
    );
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: scroll-area-default', async ({ page }) => {
    await setContent(
      page,
      `<div style="width:200px">
        <empty-tortilla-scroll-area></empty-tortilla-scroll-area>
      </div>`,
    );
    await expect(page).toHaveScreenshot('scroll-area-default.png');
  });

  test('visual: scroll-area-with-content', async ({ page }) => {
    await setContent(
      page,
      `<style>
        [data-empty-tortilla-component-name="scroll-area"] { width: 200px; }
        [data-part="viewport"] { height: 80px; overflow-y: auto; }
      </style>
      <empty-tortilla-scroll-area>
        <div style="height:200px;background:linear-gradient(to bottom,#e5e7eb,#d1d5db)">Tall content</div>
      </empty-tortilla-scroll-area>`,
    );
    await expect(page).toHaveScreenshot('scroll-area-with-content.png');
  });

  test('visual: scroll-area-overlay', async ({ page }) => {
    await setContent(
      page,
      `<style>
        [data-empty-tortilla-component-name="scroll-area"][data-type="overlay"] { width: 200px; position: relative; }
        [data-empty-tortilla-component-name="scroll-area"][data-type="overlay"] [data-part="viewport"] {
          height: 80px; overflow-y: scroll; scrollbar-width: none;
        }
        [data-empty-tortilla-component-name="scroll-area"][data-type="overlay"] [data-part="viewport"]::-webkit-scrollbar { display: none; }
      </style>
      <empty-tortilla-scroll-area type="overlay">
        <div style="height:200px;background:linear-gradient(to bottom,#e0e7ff,#c7d2fe)">Tall content</div>
      </empty-tortilla-scroll-area>`,
    );
    await expect(page).toHaveScreenshot('scroll-area-overlay.png');
  });
});
