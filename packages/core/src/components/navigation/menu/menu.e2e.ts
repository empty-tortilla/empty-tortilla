import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement } from '../../../e2e-utils';
import { dispatchKey } from '../../../e2e-keys';

const MENU = `
<empty-tortilla-menu aria-label="Actions">
  <empty-tortilla-menu-item value="cut">Cut</empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="copy">Copy</empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="paste" disabled>Paste</empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="delete">Delete</empty-tortilla-menu-item>
</empty-tortilla-menu>
`;

const ITEM = '[data-empty-tortilla-component-name="menu-item"]';

test.describe('empty-tortilla-menu', () => {
  test('renders a role="menu" of role="menuitem" children', async ({ page }) => {
    await setContent(page, MENU);
    await expect(page.locator('[role="menu"]')).toBeVisible();
    await expect(page.locator('[role="menuitem"]')).toHaveCount(4);
  });

  test('Tab enters on the first item; arrows, Home and End move a single Tab stop', async ({
    page,
  }) => {
    await setContent(page, MENU);
    await page.keyboard.press('Tab');
    await expect(page.locator(ITEM).nth(0)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator(ITEM).nth(1)).toBeFocused();
    // Disabled "Paste" is skipped.
    await page.keyboard.press('ArrowDown');
    await expect(page.locator(ITEM).nth(3)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator(ITEM).nth(0)).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.locator(ITEM).nth(3)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(page.locator(ITEM).nth(0)).toBeFocused();
    // Only one item is in the Tab order.
    await expect(page.locator(`${ITEM}[tabindex="0"]`)).toHaveCount(1);
  });

  test('type-ahead moves to the matching item', async ({ page }) => {
    await setContent(page, MENU);
    await page.keyboard.press('Tab');
    await page.keyboard.type('d');
    await expect(page.locator(ITEM).nth(3)).toBeFocused();
  });

  test('type-ahead: a repeated character cycles through the matches, skipping disabled', async ({
    page,
  }) => {
    await setContent(page, MENU);
    await page.keyboard.press('Tab');
    await page.keyboard.press('c');
    await expect(page.locator(ITEM).nth(1)).toBeFocused(); // Copy, after Cut
    await page.keyboard.press('c');
    await expect(page.locator(ITEM).nth(0)).toBeFocused(); // wraps to Cut
    // "p" matches only the disabled Paste: focus stays.
    // Waits out the 500 ms typeahead timeout.
    await page.waitForTimeout(600);
    await page.keyboard.press('p');
    await expect(page.locator(ITEM).nth(0)).toBeFocused();
  });

  test('Enter and click emit emptyTortillaMenuSelect; a disabled item does not', async ({
    page,
  }) => {
    await setContent(page, MENU);
    const getEvents = await spyOnEvent(page, 'emptyTortillaMenuSelect');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.locator(ITEM).nth(1).click();
    await page.locator(ITEM).nth(2).click({ force: true });
    const events = (await getEvents()) as Array<{ value: string }>;
    expect(events.map((e) => e.value)).toEqual(['cut', 'copy']);
  });

  test('ArrowLeft/ArrowRight move a horizontal menu, mirrored under RTL', async ({ page }) => {
    await setContent(
      page,
      `<div dir="rtl"><empty-tortilla-menu orientation="horizontal" aria-label="A">
        <empty-tortilla-menu-item value="a">A</empty-tortilla-menu-item>
        <empty-tortilla-menu-item value="b">B</empty-tortilla-menu-item>
      </empty-tortilla-menu></div>`,
    );
    await page.keyboard.press('Tab');
    await expect(page.locator(ITEM).nth(0)).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator(ITEM).nth(1)).toBeFocused();
  });

  test('Alt/Ctrl/Meta + arrows, Home and End are left to the browser', async ({ page }) => {
    await setContent(page, MENU);
    await page.keyboard.press('Tab');
    const first = page.locator(ITEM).nth(0);
    await expect(first).toBeFocused();
    expect(await dispatchKey(first, { key: 'ArrowDown', altKey: true })).toBe(false);
    expect(await dispatchKey(first, { key: 'ArrowUp', ctrlKey: true })).toBe(false);
    expect(await dispatchKey(first, { key: 'End', metaKey: true })).toBe(false);
    expect(await dispatchKey(first, { key: 'PageDown', altKey: true })).toBe(false);
    await expect(first).toBeFocused();
  });

  test('picking a menuitemradio unchecks the one checked before it', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-menu aria-label="Sort by">
        <empty-tortilla-menu-item value="name" type="menuitemradio" checked>Name</empty-tortilla-menu-item>
        <empty-tortilla-menu-item value="date" type="menuitemradio">Date</empty-tortilla-menu-item>
        <empty-tortilla-menu-item value="size" type="menuitemradio">Size</empty-tortilla-menu-item>
      </empty-tortilla-menu>`,
    );
    const radios = page.locator('[role="menuitemradio"]');
    await radios.nth(1).click();
    await expect(radios.nth(0)).toHaveAttribute('aria-checked', 'false');
    await expect(radios.nth(1)).toHaveAttribute('aria-checked', 'true');
    await radios.nth(2).focus();
    await page.keyboard.press('Enter');
    await expect(radios.nth(1)).toHaveAttribute('aria-checked', 'false');
    await expect(radios.nth(2)).toHaveAttribute('aria-checked', 'true');
  });

  test('type-ahead matches the label, not an icon glyph before it', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-menu aria-label="Edit">
        <empty-tortilla-menu-item value="cut"><span slot="icon" aria-hidden="true">✂</span>Cut</empty-tortilla-menu-item>
        <empty-tortilla-menu-item value="copy"><span slot="icon" aria-hidden="true">content_copy</span>Copy</empty-tortilla-menu-item>
        <empty-tortilla-menu-item value="paste"><span slot="icon" aria-hidden="true">📋</span>Paste</empty-tortilla-menu-item>
      </empty-tortilla-menu>`,
    );
    await page.keyboard.press('Tab');
    await expect(page.locator(ITEM).nth(0)).toBeFocused();
    await page.keyboard.press('p');
    await expect(page.locator(ITEM).nth(2)).toBeFocused();
  });

  test('axe audit passes', async ({ page }) => {
    await setContent(page, MENU);
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('visual: menu', async ({ page }) => {
    await setContent(page, MENU);
    await expect(page).toHaveScreenshot('menu.png');
  });
});

test.describe('empty-tortilla-menu items added after load and DOM moves', () => {
  test('an item appended after load lands inside role="menu", last, with tabindex -1', async ({
    page,
  }) => {
    await setContent(page, MENU);
    await page.evaluate(() => {
      const it = document.createElement('empty-tortilla-menu-item');
      it.setAttribute('value', 'share');
      it.textContent = 'Share';
      document.querySelector('empty-tortilla-menu')!.appendChild(it);
    });
    await expect(page.locator('[role="menu"] [role="menuitem"]')).toHaveText([
      'Cut',
      'Copy',
      'Paste',
      'Delete',
      'Share',
    ]);
    await expect(page.locator(ITEM, { hasText: 'Share' })).toHaveAttribute('tabindex', '-1');
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('after the menu is moved, disabling the item with the Tab stop moves the stop', async ({
    page,
  }) => {
    await setContent(page, MENU);
    await expect(page.locator(ITEM, { hasText: 'Cut' })).toHaveAttribute('tabindex', '0');
    await moveElement(page, 'empty-tortilla-menu');
    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-menu-item[value="cut"]') as any).disabled = true;
    });
    await expect(page.locator(ITEM, { hasText: 'Copy' })).toHaveAttribute('tabindex', '0');
    await expect(page.locator(ITEM, { hasText: 'Cut' })).toHaveAttribute('tabindex', '-1');
  });
});
