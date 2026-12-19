import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent } from '../../../e2e-utils';

// setContent wraps the page in <main>, so the landing spot here is a labelled section.
const PAGE = `
<empty-tortilla-skip-nav target="#content"></empty-tortilla-skip-nav>
<nav><a href="#x">One</a><a href="#y">Two</a></nav>
<section id="content" aria-label="Article"><h2>Article</h2><p>Body</p><button type="button">In main</button></section>
`;

test.describe('empty-tortilla-skip-nav', () => {
  test('is the first tab stop, off-screen until focused, then visible', async ({ page }) => {
    await setContent(page, PAGE);
    const outer = page.locator('[data-empty-tortilla-component-name="skip-nav"]');
    await expect(outer).toHaveAttribute('data-state', 'hidden');
    const box = (await outer.boundingBox())!;
    expect(box.width).toBeLessThanOrEqual(1);
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="link"] a')).toBeFocused();
    await expect(outer).toHaveAttribute('data-state', 'visible');
    const shown = (await outer.boundingBox())!;
    expect(shown.width).toBeGreaterThan(20);
  });

  test('Enter moves focus onto main and the next Tab continues inside it', async ({ page }) => {
    await setContent(page, PAGE);
    const getEvents = await spyOnEvent(page, 'emptyTortillaSkipNavSkip');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.locator('#content')).toBeFocused();
    await expect(page.locator('#content')).toHaveAttribute('tabindex', '-1');
    await expect(page.locator('#content')).toHaveAttribute('data-skip-target', 'true');
    expect(await getEvents()).toHaveLength(1);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'In main' })).toBeFocused();
    // The fragment moved too.
    expect(await page.evaluate(() => location.hash)).toBe('#content');
  });

  test('a target without an id is given one', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-skip-nav target="article"></empty-tortilla-skip-nav><article>Text</article>`,
    );
    const href = await page.locator('[data-part="link"] a').getAttribute('href');
    expect(href).toMatch(/^#empty-tortilla-skip-target-/);
    const id = await page.locator('article').getAttribute('id');
    expect(href).toBe(`#${id}`);
  });

  test('hideUntilFocus=false shows the link at rest', async ({ page }) => {
    await setContent(
      page,
      PAGE.replace(
        '<empty-tortilla-skip-nav target="#content">',
        '<empty-tortilla-skip-nav target="#content" hide-until-focus="false">',
      ),
    );
    const outer = page.locator('[data-empty-tortilla-component-name="skip-nav"]');
    await expect(outer).toHaveAttribute('data-state', 'visible');
    expect((await outer.boundingBox())!.width).toBeGreaterThan(20);
  });

  test('axe audit passes — hidden and focused', async ({ page }) => {
    await setContent(page, PAGE);
    expect((await runAxe(page)).violations).toEqual([]);
    await page.keyboard.press('Tab');
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('visual: skip-nav focused', async ({ page }) => {
    // The Enter test above follows the link, and Firefox keeps its history across the
    // contexts of one worker: without the rule the link here is the visited purple on the
    // first attempt and the unvisited blue of the baseline only on the retry, in a new browser.
    await setContent(page, `<style>a:visited { color: LinkText; }</style>${PAGE}`);
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="link"] a')).toBeFocused();
    // The visible state lands on the next render frame; screenshot after it.
    await expect(page.locator('[data-empty-tortilla-component-name="skip-nav"]')).toHaveAttribute(
      'data-state',
      'visible',
    );
    await expect(page).toHaveScreenshot('skip-nav-focused.png');
  });
});
