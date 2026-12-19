import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-background-image` — the parts mock-doc cannot resolve:
 * image loading, lazy intersection and stacking order.
 *
 * The markup and ARIA contract is covered in depth by `background-image.spec.ts`.
 */
test.describe('empty-tortilla-background-image', () => {
  const TILE =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="%2314b8a6"/></svg>',
    );

  test('reaches the loaded state and paints', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-background-image id="bg" min-height="160px" style="display:block;width:320px">
         <p>Caption</p>
       </empty-tortilla-background-image>
       <script>document.getElementById('bg').src = ${JSON.stringify(TILE)};</script>`,
    );
    const layer = page.locator('[data-part="image"]');
    await expect(layer).toHaveAttribute('data-state', 'loaded');
    expect(await layer.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain(
      'data:image/svg+xml',
    );
  });

  test('paints a URL holding a quote, a backslash or a newline', async ({ page }) => {
    // A raw `"` would end the CSS string and drop the whole declaration while the preloader
    // reported the image as loaded.
    const svg = (fill: string) =>
      'data:image/svg+xml;charset=utf-8,' +
      `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="${fill}"/></svg>`;
    await setContent(
      page,
      `<empty-tortilla-background-image id="bg" min-height="40px" style="display:block;width:80px"></empty-tortilla-background-image>
       <script>document.getElementById('bg').src = ${JSON.stringify(svg('%23f00'))};</script>`,
    );
    const layer = page.locator('[data-part="image"]');
    await expect(layer).toHaveAttribute('data-state', 'loaded');
    expect(await layer.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain(
      'data:image/svg+xml',
    );
  });

  test('a broken src ends in the error state, then recovers via the fallback', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-background-image id="a" min-height="80px"></empty-tortilla-background-image>
       <empty-tortilla-background-image id="b" min-height="80px"></empty-tortilla-background-image>
       <script>
         document.getElementById('a').src = '/definitely-missing.png';
         const b = document.getElementById('b');
         b.fallbackSrc = ${JSON.stringify(TILE)};
         b.src = '/definitely-missing.png';
       </script>`,
    );
    await expect(page.locator('#a [data-part="image"]')).toHaveAttribute('data-state', 'error');
    await expect(page.locator('#b [data-part="image"]')).toHaveAttribute('data-state', 'loaded');
  });

  test('content stacks above both layers without a z-index', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-background-image id="bg" min-height="160px" overlay="rgba(0,0,0,0.4)"
          style="display:block;width:320px">
         <button id="btn" style="margin:24px">Press me</button>
       </empty-tortilla-background-image>
       <script>document.getElementById('bg').src = ${JSON.stringify(TILE)};</script>`,
    );
    // The overlay is drawn over the image but must not sit over the button.
    const hitsButton = await page.locator('#btn').evaluate((el) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    });
    expect(hitsButton).toBe(true);
    const zIndex = await page
      .locator('[data-part="content"]')
      .evaluate((el) => getComputedStyle(el).zIndex);
    expect(zIndex).toBe('auto');
  });

  test('the skeleton holds the space, then gives it back', async ({ page }) => {
    // A delayed route rather than one held open indefinitely, so the loaded state can be
    // asserted afterwards. The src is assigned after the page has loaded, so the delay applies
    // only to the image and the loading state is still there to look at.
    await page.route('**/slow-bg.png', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 600));
      await route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#14b8a6"/></svg>',
      });
    });

    await setContent(
      page,
      `<empty-tortilla-background-image id="bg" show-skeleton alt="A photo" min-height="120px"
          style="display:block;width:320px"></empty-tortilla-background-image>`,
    );
    await page
      .locator('#bg')
      .evaluate((el) => ((el as HTMLElement & { src: string }).src = '/slow-bg.png'));

    const skeleton = page.locator('[data-part="skeleton"]');
    await expect(skeleton).toBeVisible();
    // It fills the wrapper without the consumer positioning it.
    const box = (await skeleton.boundingBox())!;
    const root = (await page
      .locator('[data-empty-tortilla-component-name="background-image"]')
      .boundingBox())!;
    expect(Math.round(box.width)).toBe(Math.round(root.width));
    expect(Math.round(box.height)).toBe(Math.round(root.height));
    // The labelled layer stays quiet while the skeleton speaks for it.
    await expect(page.locator('[data-part="image"]')).toHaveAttribute('aria-hidden', 'true');
    expect((await runAxe(page)).violations).toEqual([]);

    await expect(page.locator('[data-part="image"]')).toHaveAttribute('data-state', 'loaded');
    await expect(skeleton).toHaveCount(0);
    await expect(page.locator('[data-part="image"]')).not.toHaveAttribute('aria-hidden', 'true');
  });

  test('lazy loading waits for the viewport', async ({ page }) => {
    await setContent(
      page,
      `<div style="height:200vh">scroll</div>
       <empty-tortilla-background-image id="bg" loading="lazy" min-height="120px"></empty-tortilla-background-image>
       <script>document.getElementById('bg').src = ${JSON.stringify(TILE)};</script>`,
    );
    const layer = page.locator('[data-part="image"]');
    // Still below the fold: the preload must not have run, or "lazy" would be doing the
    // opposite of what it says.
    await expect(layer).toHaveAttribute('data-state', 'loading');
    await page.locator('#bg').scrollIntoViewIfNeeded();
    await expect(layer).toHaveAttribute('data-state', 'loaded');
  });

  test('clearing src while it loads leaves nothing painted', async ({ page }) => {
    await page.route('**/slow.png', async (route) => {
      await new Promise((r) => setTimeout(r, 700));
      await route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>',
      });
    });
    await setContent(
      page,
      `<empty-tortilla-background-image id="bg" min-height="80px"></empty-tortilla-background-image>`,
    );
    await page.evaluate(() => {
      const bg = document.getElementById('bg') as any;
      bg.src = '/slow.png';
      setTimeout(() => (bg.src = undefined), 100);
    });
    // negative check: past the slow response (700 ms), the cleared src stays unpainted
    await page.waitForTimeout(1500);
    const layer = page.locator('[data-part="image"]');
    await expect(layer).toHaveAttribute('data-state', 'error');
    expect(await layer.evaluate((el) => getComputedStyle(el).backgroundImage)).toBe('none');
  });

  test('moving the element while it loads still lands in loaded', async ({ page }) => {
    await page.route('**/slow-move.png', async (route) => {
      await new Promise((r) => setTimeout(r, 500));
      await route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>',
      });
    });
    await setContent(
      page,
      `<ul id="list"><li id="li1"><empty-tortilla-background-image id="bg" min-height="80px"></empty-tortilla-background-image></li><li>other</li></ul>`,
    );
    await page.evaluate(() => {
      (document.getElementById('bg') as any).src = '/slow-move.png';
      setTimeout(() => {
        const list = document.getElementById('list')!;
        list.appendChild(document.getElementById('li1')!);
      }, 100);
    });
    await expect(page.locator('[data-part="image"]')).toHaveAttribute('data-state', 'loaded', {
      timeout: 3000,
    });
  });

  test('a lazy element moved before it intersects loads once scrolled into view', async ({
    page,
  }) => {
    await setContent(
      page,
      `<div style="height:200vh">scroll</div>
       <div id="a"><empty-tortilla-background-image id="bg" loading="lazy" min-height="120px"></empty-tortilla-background-image></div>
       <div id="b"></div>
       <script>document.getElementById('bg').src = ${JSON.stringify(TILE)};</script>`,
    );
    const layer = page.locator('[data-part="image"]');
    await expect(layer).toHaveAttribute('data-state', 'loading');
    await page.evaluate(() =>
      document.getElementById('b')!.appendChild(document.getElementById('bg')!),
    );
    await page.locator('#bg').scrollIntoViewIfNeeded();
    await expect(layer).toHaveAttribute('data-state', 'loaded');
  });

  test('labelling the layer leaves the content announceable', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-background-image id="bg" alt="Vineyard at sunrise" min-height="120px">
         <h2>Harvest</h2>
       </empty-tortilla-background-image>
       <script>document.getElementById('bg').src = ${JSON.stringify(TILE)};</script>`,
    );
    // role="img" makes a subtree presentational — the heading must be outside it.
    const inLayer = await page
      .locator('[data-part="image"]')
      .evaluate((el) => !!el.querySelector('h2'));
    expect(inLayer).toBe(false);
    await expect(page.locator('[data-part="image"]')).toHaveAttribute('role', 'img');

    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });
});
