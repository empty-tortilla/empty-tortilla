import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe } from '../../../e2e-utils';

/**
 * Browser-level behaviour for `empty-tortilla-table-of-contents` — the parts mock-doc cannot resolve:
 * heading collection from a live document and the IntersectionObserver scroll-spy.
 *
 * The markup and ARIA contract is covered in depth by `table-of-contents.spec.ts`.
 */
test.describe('empty-tortilla-table-of-contents', () => {
  const DOC = `
    <style>body{margin:0} section{height:120vh} h2,h3{margin:0;padding-top:8px}</style>
    <empty-tortilla-table-of-contents id="toc" content="#doc" levels="2,3"
      style="position:fixed;top:0;right:0;z-index:1"></empty-tortilla-table-of-contents>
    <article id="doc">
      <section><h2 id="intro">Intro</h2></section>
      <section><h3 id="detail">Detail</h3></section>
      <section><h2 id="api">API</h2></section>
    </article>`;

  test('collects headings and nests by level', async ({ page }) => {
    await setContent(page, DOC);
    const links = page.locator('[data-part="link"]');
    await expect(links).toHaveCount(3);
    await expect(links.nth(0)).toHaveText('Intro');
    // The h3 nests under the h2 before it, which is what conveys the hierarchy.
    const nestedUnderFirst = await page
      .locator('[data-part="list"] > [data-part="item"]')
      .first()
      .evaluate((el) => !!el.querySelector('[data-part="list"]'));
    expect(nestedUnderFirst).toBe(true);
  });

  test('gives an unidentified heading an id to link to', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-table-of-contents content="#doc" levels="2"></empty-tortilla-table-of-contents>
       <article id="doc"><h2>No id here</h2></article>`,
    );
    // A contents list whose links go nowhere is worse than none.
    const href = await page.locator('[data-part="link"]').getAttribute('href');
    expect(href).toMatch(/^#.+/);
    await expect(page.locator(href!)).toHaveCount(1);
  });

  test('marks the section being read, not the next one', async ({ page }) => {
    await setContent(page, DOC);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(() => page.locator('[aria-current="location"]').textContent()).toBe('Intro');

    // Scroll so the second section's heading is near the top of the viewport.
    await page.evaluate(() => document.getElementById('detail')!.scrollIntoView());
    await expect.poll(() => page.locator('[aria-current="location"]').textContent()).toBe('Detail');
  });

  test('passes axe', async ({ page }) => {
    await setContent(page, DOC);
    await expect(page.locator('[data-part="link"]')).toHaveCount(3);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('scrolling back up into a section marks that section again', async ({ page }) => {
    await setContent(page, DOC);
    await page.evaluate(() => document.getElementById('api')!.scrollIntoView());
    await expect.poll(() => page.locator('[aria-current="location"]').textContent()).toBe('API');
    // Up into the middle of the Detail section, with API's heading below the band.
    await page.mouse.move(100, 300);
    await page.mouse.wheel(0, -Math.round(page.viewportSize()!.height * 0.6));
    await expect.poll(() => page.locator('[aria-current="location"]').textContent()).toBe('Detail');
  });

  test('items assigned after load are spied on', async ({ page }) => {
    await setContent(
      page,
      `<style>body{margin:0} section{height:120vh} h2{margin:0}</style>
      <empty-tortilla-table-of-contents style="position:fixed;top:0;right:0"></empty-tortilla-table-of-contents>
      <section><h2 id="p">P</h2></section><section><h2 id="q">Q</h2></section>`,
    );
    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-table-of-contents') as any).items = [
        { id: 'p', text: 'P', level: 2 },
        { id: 'q', text: 'Q', level: 2 },
      ];
    });
    await expect(page.locator('[data-part="link"]')).toHaveCount(2);
    await page.evaluate(() => document.getElementById('q')!.scrollIntoView());
    await expect.poll(() => page.locator('[aria-current="location"]').textContent()).toBe('Q');
  });

  test('keeps spying after being moved', async ({ page }) => {
    await setContent(page, `<div id="dest"></div>${DOC}`);
    await expect(page.locator('[data-part="link"]')).toHaveCount(3);
    await page.evaluate(() => {
      document.getElementById('dest')!.appendChild(document.getElementById('toc')!);
    });
    await page.evaluate(() => document.getElementById('api')!.scrollIntoView());
    await expect.poll(() => page.locator('[aria-current="location"]').textContent()).toBe('API');
  });
});
