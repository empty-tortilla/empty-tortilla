import { test, expect } from '../../../e2e-fixtures';
import {
  setContent,
  runAxe,
  spyOnEvent,
  touchDrag,
  TOUCH_CONTEXT,
  hasTouchInput,
  NO_TOUCH_INPUT,
  isWebKit,
  WEBKIT_NO_PAN,
  oneHitTarget,
} from '../../../e2e-utils';

const ITEMS = Array.from(
  { length: 30 },
  (_, i) => `<li style="padding:8px">Item ${i + 1}</li>`,
).join('');
const MARKUP = `
  <style>
    [data-part="content"] { height: 200px; overflow: auto; }
    [data-part="indicator"] { height: 24px; }
  </style>
  <empty-tortilla-pull-to-refresh id="ptr" threshold="64" resistance="0.5">
    <ul id="list" style="margin:0;padding:0;list-style:none">${ITEMS}</ul>
  </empty-tortilla-pull-to-refresh>
`;

const root = (page: import('@playwright/test').Page) =>
  page.locator('[data-empty-tortilla-component-name="pull-to-refresh"]');
const pull = async (page: import('@playwright/test').Page, by: number, release = true) => {
  const box = (await page.locator('[data-part="content"]').boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + 20;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) await page.mouse.move(x, y + (by * i) / 6);
  if (release) await page.mouse.up();
};

test.describe('empty-tortilla-pull-to-refresh', { tag: '@mobile' }, () => {
  test('a pull released past the threshold asks for a refresh and holds until cleared', async ({
    page,
  }) => {
    await setContent(page, MARKUP);
    const refreshes = await spyOnEvent(page, 'emptyTortillaPullToRefreshRefresh');
    await pull(page, 200, false);
    await expect(root(page)).toHaveAttribute('data-state', 'ready');
    await expect(page.locator('[data-part="indicator"]')).toHaveText('Release to refresh');
    // The moves may coalesce; the distance settles at half the travel.
    await expect
      .poll(() =>
        root(page).evaluate((el) => el.style.getPropertyValue('--empty-tortilla-pull-distance')),
      )
      .toBe('100px');
    await page.mouse.up();
    await expect(root(page)).toHaveAttribute('data-state', 'refreshing');
    await expect(page.locator('#ptr')).toHaveAttribute('refreshing', '');
    await expect(page.locator('[data-part="status"]')).toHaveText('Refreshing');
    expect((await refreshes()).length).toBe(1);
    await page.evaluate(() => ((document.getElementById('ptr') as any).refreshing = false));
    await expect(root(page)).toHaveAttribute('data-state', 'idle');
    expect(
      await root(page).evaluate((el) =>
        el.style.getPropertyValue('--empty-tortilla-pull-distance'),
      ),
    ).toBe('0px');
  });

  test('a short pull snaps back; a scrolled list does not pull; the button always works', async ({
    page,
  }) => {
    await setContent(page, MARKUP);
    const refreshes = await spyOnEvent(page, 'emptyTortillaPullToRefreshRefresh');
    await pull(page, 60);
    await expect(root(page)).toHaveAttribute('data-state', 'idle');
    expect((await refreshes()).length).toBe(0);
    await page.locator('[data-part="content"]').evaluate((el) => (el.scrollTop = 120));
    await pull(page, 200);
    await expect(root(page)).toHaveAttribute('data-state', 'idle');
    expect((await refreshes()).length).toBe(0);
    await page.getByRole('button', { name: 'Refresh' }).focus();
    await page.keyboard.press('Enter');
    await expect(root(page)).toHaveAttribute('data-state', 'refreshing');
    expect((await refreshes()).length).toBe(1);
  });

  test('the content is a named Tab stop only while it scrolls', async ({ page }) => {
    await setContent(page, MARKUP);
    const content = page.locator('[data-part="content"]');
    await expect(content).toHaveAttribute('tabindex', '0');
    await expect(content).toHaveAttribute('role', 'region');
    await expect(content).toHaveAttribute('aria-label', 'Content');
    // Too short to scroll: not focusable and not a region.
    await page.evaluate(() => {
      const list = document.getElementById('list')!;
      while (list.children.length > 2) list.lastElementChild!.remove();
    });
    await expect(content).not.toHaveAttribute('tabindex', /.*/);
    await expect(content).not.toHaveAttribute('role', /.*/);
  });

  test('a mouse dragging up at the top scrolls the list by hand', async ({ page }) => {
    await setContent(page, MARKUP);
    const refreshes = await spyOnEvent(page, 'emptyTortillaPullToRefreshRefresh');
    const box = (await page.locator('[data-part="content"]').boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + 150;
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let i = 1; i <= 6; i++) await page.mouse.move(x, y - 10 * i);
    await page.mouse.up();
    await expect
      .poll(() => page.locator('[data-part="content"]').evaluate((el) => el.scrollTop))
      .toBe(60);
    await expect(root(page)).toHaveAttribute('data-state', 'idle');
    expect((await refreshes()).length).toBe(0);
  });

  test('passes axe, at rest and while refreshing', async ({ page }) => {
    await setContent(page, MARKUP);
    expect((await runAxe(page)).violations).toEqual([]);
    await page.getByRole('button', { name: 'Refresh' }).click();
    await expect(root(page)).toHaveAttribute('data-state', 'refreshing');
    expect((await runAxe(page)).violations).toEqual([]);
  });
});

/** Controls inside the list, at its top: they must work as they do anywhere else. */
const CONTROLS = `
  <style>[data-part="content"] { height: 200px; overflow: auto; }</style>
  <empty-tortilla-pull-to-refresh id="ptr">
    <div style="height:600px">
      <button id="inner" onclick="this.dataset.clicked='yes'">Open</button>
      <a id="link" href="#row-1">Row 1</a>
      <input id="field" aria-label="Note" />
    </div>
  </empty-tortilla-pull-to-refresh>`;

test.describe('empty-tortilla-pull-to-refresh: controls in the list', () => {
  test('at the top, a mouse clicks a button, follows a link and focuses an input', async ({
    page,
  }) => {
    await setContent(page, CONTROLS);
    expect(await page.locator('[data-part="content"]').evaluate((el) => el.scrollTop)).toBe(0);
    await page.locator('#inner').click();
    await expect(page.locator('#inner')).toHaveAttribute('data-clicked', 'yes');
    await page.locator('#link').click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#row-1');
    await page.locator('#field').click();
    await expect(page.locator('#field')).toBeFocused();
    await page.keyboard.type('hello');
    await expect(page.locator('#field')).toHaveValue('hello');
    await expect(root(page)).toHaveAttribute('data-state', 'idle');
  });
});

// Real touch, through the engine's protocol: the browser's own pan decision runs, which synthetic events skip.
test.describe('empty-tortilla-pull-to-refresh touch', { tag: '@mobile' }, () => {
  test.skip(({ browserName }) => !hasTouchInput(browserName), NO_TOUCH_INPUT);
  test.use(TOUCH_CONTEXT);

  const content = (page: import('@playwright/test').Page) => page.locator('[data-part="content"]');
  const centre = async (page: import('@playwright/test').Page) => {
    const box = (await content(page).boundingBox())!;
    return { x: box.x + box.width / 2, top: box.y + 20, bottom: box.y + box.height - 20 };
  };

  test('a finger-down pull at the top still reaches ready and refreshes', async ({ page }) => {
    await setContent(page, MARKUP);
    // The list moves at half the finger's speed, so the finger crosses its rows: on WebKit
    // the list is the one thing it touches.
    await oneHitTarget(page, '#list li');
    const refreshes = await spyOnEvent(page, 'emptyTortillaPullToRefreshRefresh');
    const at = await centre(page);
    // 160 px: past the threshold (64 px at half resistance is 128 px of finger) and still
    // inside the 200 px list, where a finger pulling a list stays.
    const touch = await touchDrag(
      page,
      { x: at.x, y: at.top },
      { x: at.x, y: at.top + 160 },
      { release: false },
    );
    await expect(root(page)).toHaveAttribute('data-state', 'ready');
    await touch.release();
    await expect(root(page)).toHaveAttribute('data-state', 'refreshing');
    expect((await refreshes()).length).toBe(1);
  });

  test('a finger-up swipe at the top scrolls the list', async ({ page }) => {
    await setContent(page, MARKUP);
    const at = await centre(page);
    await touchDrag(page, { x: at.x, y: at.bottom }, { x: at.x, y: at.bottom - 120 });
    await expect.poll(() => content(page).evaluate((el) => el.scrollTop)).toBeGreaterThan(60);
    await expect(root(page)).toHaveAttribute('data-state', 'idle');
  });

  test('while refreshing, the list scrolls under the finger', async ({ page }) => {
    test.skip(isWebKit(page), WEBKIT_NO_PAN);
    await setContent(page, MARKUP);
    await page.evaluate(() => ((document.getElementById('ptr') as any).refreshing = true));
    await expect(root(page)).toHaveAttribute('data-state', 'refreshing');
    const at = await centre(page);
    await touchDrag(page, { x: at.x, y: at.bottom }, { x: at.x, y: at.bottom - 120 });
    await expect.poll(() => content(page).evaluate((el) => el.scrollTop)).toBeGreaterThan(60);
  });

  test('content shorter than its box does not stop a finger-up swipe scrolling the page', async ({
    page,
  }) => {
    test.skip(isWebKit(page), WEBKIT_NO_PAN);
    await setContent(
      page,
      `<style>[data-part="content"] { height: 200px; overflow: auto; }</style>
      <empty-tortilla-pull-to-refresh id="ptr"><p>Nothing new</p></empty-tortilla-pull-to-refresh>
      <div style="height: 3000px"></div>`,
    );
    const at = await centre(page);
    await touchDrag(page, { x: at.x, y: at.bottom }, { x: at.x, y: at.bottom - 150 });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(60);
  });

  test('a tap on an input in the list at its top focuses it', async ({ page }) => {
    await setContent(page, `<input id="outside" aria-label="Outside" />${CONTROLS}`);
    await page.locator('#outside').focus();
    await page.locator('#field').tap();
    await expect(page.locator('#field')).toBeFocused();
    await page.locator('#inner').tap();
    await expect(page.locator('#inner')).toHaveAttribute('data-clicked', 'yes');
    await expect(root(page)).toHaveAttribute('data-state', 'idle');
  });
});
