import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

// A tall page with the affix partway down, so there's real room to scroll both
// above and below its pin point.
const tallPageContent = (offset = 0) => `
  <div style="height: 400px;">Spacer above</div>
  <empty-tortilla-affix offset="${offset}">
    <div data-testid="pinned-content" style="background: #eee; padding: 8px;">Pinned content</div>
  </empty-tortilla-affix>
  <div data-testid="spacer-below" style="height: 2000px;">Spacer below</div>
`;

test.describe('empty-tortilla-affix', () => {
  test('is not pinned before scrolling', async ({ page }) => {
    await setContent(page, tallPageContent());
    await expect(page.locator('[data-part="content"]')).toHaveAttribute('data-state', 'default');
  });

  test('pins once scrolled past the offset', async ({ page }) => {
    await setContent(page, tallPageContent());
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect(page.locator('[data-part="content"]')).toHaveAttribute('data-state', 'pinned');
    await expect(page.locator('[data-part="content"]')).toHaveCSS('position', 'fixed');
  });

  test('unpins when scrolled back above the offset', async ({ page }) => {
    await setContent(page, tallPageContent());
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect(page.locator('[data-part="content"]')).toHaveAttribute('data-state', 'pinned');
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator('[data-part="content"]')).toHaveAttribute('data-state', 'default');
  });

  test('pinned content sticks to the offset distance from the viewport top', async ({ page }) => {
    await setContent(page, tallPageContent(20));
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect(page.locator('[data-part="content"]')).toHaveAttribute('data-state', 'pinned');
    const box = await page.locator('[data-part="content"]').boundingBox();
    expect(Math.round(box!.y)).toBe(20);
  });

  test('emits emptyTortillaAffixChange when the pinned state changes', async ({ page }) => {
    await setContent(page, tallPageContent());
    const events: boolean[] = [];
    await page.exposeFunction('__onAffixChange', (v: boolean) => events.push(v));
    await page.evaluate(() => {
      document
        .querySelector('empty-tortilla-affix')!
        .addEventListener('emptyTortillaAffixChange', (e: Event) =>
          (window as any).__onAffixChange((e as CustomEvent).detail),
        );
    });
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect(page.locator('[data-part="content"]')).toHaveAttribute('data-state', 'pinned');
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator('[data-part="content"]')).toHaveAttribute('data-state', 'default');
    expect(events).toEqual([true, false]);
  });

  test('disabled never pins regardless of scroll position', async ({ page }) => {
    await setContent(
      page,
      `
      <div style="height: 400px;">Spacer above</div>
      <empty-tortilla-affix disabled>
        <div data-testid="pinned-content">Content</div>
      </empty-tortilla-affix>
      <div style="height: 2000px;">Spacer below</div>
    `,
    );
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect(page.locator('[data-part="content"]')).toHaveAttribute('data-state', 'default');
  });

  test('the rest of the page does not jump when content pins (root height is locked)', async ({
    page,
  }) => {
    await setContent(page, tallPageContent());
    const documentY = () =>
      page.evaluate(() => {
        const el = document.querySelector('[data-testid="spacer-below"]')!;
        return el.getBoundingClientRect().top + window.scrollY;
      });
    const before = await documentY();
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect(page.locator('[data-part="content"]')).toHaveAttribute('data-state', 'pinned');
    const after = await documentY();
    expect(Math.abs(before - after)).toBeLessThan(2);
  });

  test('pins with a non-zero offset on a gradual (wheel) scroll', async ({ page }) => {
    await setContent(page, tallPageContent(16));
    await page.mouse.move(200, 200);
    for (let i = 0; i < 50; i++) await page.mouse.wheel(0, 10);
    await page.waitForFunction(() => window.scrollY >= 450);
    const content = page.locator('[data-part="content"]');
    await expect(content).toHaveAttribute('data-state', 'pinned');
    await expect(content).toHaveCSS('top', '16px');
  });

  test('pinned content follows the wrapper width after the viewport narrows', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await setContent(page, tallPageContent());
    await page.evaluate(() => window.scrollTo(0, 600));
    const content = page.locator('[data-part="content"]');
    await expect(content).toHaveAttribute('data-state', 'pinned');
    await page.setViewportSize({ width: 320, height: 640 });
    await expect
      .poll(() => content.evaluate((el) => el.getBoundingClientRect().right))
      .toBeLessThanOrEqual(320);
    // The in-flow wrapper still reserves the (now taller) content's height.
    const heights = await page.evaluate(() => ({
      content: document.querySelector('[data-part="content"]')!.getBoundingClientRect().height,
      root: document
        .querySelector('[data-empty-tortilla-component-name="affix"]')!
        .getBoundingClientRect().height,
    }));
    expect(Math.abs(heights.content - heights.root)).toBeLessThan(2);
  });

  test('pinned content keeps its width when the wrapper is shrink-to-fit (flex-row item)', async ({
    page,
  }) => {
    // As a flex-row item the wrapper sizes to its content, so it collapses once the content
    // leaves flow; that collapse is the pin itself, not a resize to follow.
    await setContent(
      page,
      `<div style="display: flex; align-items: flex-start; gap: 16px;">
        <empty-tortilla-affix>
          <nav style="padding: 8px;">Sidebar nav with some text</nav>
        </empty-tortilla-affix>
        <main style="flex: 1; height: 3000px; padding-top: 400px;">Main</main>
      </div>`,
    );
    const content = page.locator('[data-part="content"]');
    const before = await content.evaluate((el) => el.getBoundingClientRect());
    await page.evaluate(() => window.scrollTo(0, 50));
    await expect(content).toHaveAttribute('data-state', 'pinned');
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );
    const after = await content.evaluate((el) => el.getBoundingClientRect());
    expect(Math.round(after.width)).toBe(Math.round(before.width));
    expect(Math.round(after.height)).toBe(Math.round(before.height));
  });

  test('pins when re-enabled while the page is already scrolled past', async ({ page }) => {
    await setContent(
      page,
      `<div style="height: 400px;">Spacer above</div>
      <empty-tortilla-affix disabled><div>Content</div></empty-tortilla-affix>
      <div style="height: 2000px;">Spacer below</div>`,
    );
    await page.evaluate(() => window.scrollTo(0, 1000));
    const content = page.locator('[data-part="content"]');
    await expect(content).toHaveAttribute('data-state', 'default');
    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-affix') as any).disabled = false;
    });
    await page.evaluate(() => window.scrollTo(0, 1200));
    await expect(content).toHaveAttribute('data-state', 'pinned');
  });

  test('still pins after being moved to another parent', async ({ page }) => {
    await setContent(
      page,
      `<div id="a"><empty-tortilla-affix><div>Content</div></empty-tortilla-affix></div>
      <div style="height: 400px;">Spacer above</div>
      <div id="b"></div>
      <div style="height: 2000px;">Spacer below</div>`,
    );
    await page.evaluate(() => {
      document.querySelector('#b')!.appendChild(document.querySelector('empty-tortilla-affix')!);
    });
    await page.evaluate(() => window.scrollTo(0, 1000));
    await expect(page.locator('[data-part="content"]')).toHaveAttribute('data-state', 'pinned');
  });

  test('picks up an offset set after load', async ({ page }) => {
    await setContent(
      page,
      `<div style="height: 50px;">Spacer above</div>
      <empty-tortilla-affix><div>Content</div></empty-tortilla-affix>
      <div style="height: 2000px;">Spacer below</div>`,
    );
    const content = page.locator('[data-part="content"]');
    await expect(content).toHaveAttribute('data-state', 'default');
    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-affix') as any).offset = 100;
    });
    await expect(content).toHaveAttribute('data-state', 'pinned');
    await expect(content).toHaveCSS('top', '100px');
  });

  test('axe audit passes — default', async ({ page }) => {
    await setContent(page, tallPageContent());
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — pinned', async ({ page }) => {
    await setContent(page, tallPageContent());
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect(page.locator('[data-part="content"]')).toHaveAttribute('data-state', 'pinned');
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: affix-default', async ({ page }) => {
    await setContent(
      page,
      `<style>
        empty-tortilla-affix [data-part="content"] { background: #f3f4f6; padding: 8px 16px; font-family: sans-serif; }
      </style>
      <div style="height: 100px;">Above</div>
      <empty-tortilla-affix>
        <div>Affix content</div>
      </empty-tortilla-affix>`,
    );
    await expect(page).toHaveScreenshot('affix-default.png');
  });
});
