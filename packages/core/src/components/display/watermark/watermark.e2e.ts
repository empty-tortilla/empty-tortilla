import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-watermark` — the parts mock-doc cannot resolve:
 * hit-testing through the overlay, and that the SVG tile actually paints.
 *
 * The markup and ARIA contract is covered in depth by `watermark.spec.ts`.
 */
test.describe('empty-tortilla-watermark', () => {
  test('the overlay covers the content but never intercepts it', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-watermark text="CONFIDENTIAL" style="display:block;width:400px">
         <div style="padding:40px"><button id="btn">Press me</button></div>
       </empty-tortilla-watermark>`,
    );
    const overlay = (await page.locator('[data-part="overlay"]').boundingBox())!;
    const root = (await page
      .locator('[data-empty-tortilla-component-name="watermark"]')
      .boundingBox())!;
    expect(Math.round(overlay.width)).toBe(Math.round(root.width));
    expect(Math.round(overlay.height)).toBe(Math.round(root.height));

    // The real test of pointer-events: none — what does the browser hit-test over the button?
    const hitsButton = await page.locator('#btn').evaluate((el) => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    });
    expect(hitsButton).toBe(true);

    // …and it still works when clicked.
    let clicked = false;
    await page.exposeFunction('__clicked', () => (clicked = true));
    await page.evaluate(() =>
      document.getElementById('btn')!.addEventListener('click', () => (window as any).__clicked()),
    );
    await page.locator('#btn').click();
    expect(clicked).toBe(true);
  });

  test('the SVG tile actually paints', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-watermark text="DRAFT" gap-x="120" gap-y="80" style="display:block;width:360px;height:240px">
         <div style="height:240px"></div>
       </empty-tortilla-watermark>`,
    );
    // A malformed data URI leaves backgroundImage set but draws nothing, so check the browser
    // resolved a real background layer with the tile's own size.
    const painted = await page.locator('[data-part="overlay"]').evaluate((el) => {
      const cs = getComputedStyle(el);
      return { image: cs.backgroundImage, repeat: cs.backgroundRepeat };
    });
    expect(painted.image).toContain('data:image/svg+xml');
    expect(painted.repeat).toBe('repeat');

    const drawn = await page.locator('[data-part="overlay"]').screenshot();
    // A blank overlay compresses to almost nothing; a tiled one does not.
    expect(drawn.byteLength).toBeGreaterThan(1000);
  });

  test('the announcement is in the a11y tree, the overlay is not', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-watermark text="CONFIDENTIAL"><p>Body</p></empty-tortilla-watermark>`,
    );
    const note = page.locator('[data-part="announcement"]');
    const box = (await note.boundingBox())!;
    expect(box.width).toBeLessThanOrEqual(1);
    const styles = await note.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { display: cs.display, visibility: cs.visibility };
    });
    expect(styles.display).not.toBe('none');
    expect(styles.visibility).not.toBe('hidden');
    expect(await page.locator('[data-part="overlay"]').getAttribute('aria-hidden')).toBe('true');

    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });
});
