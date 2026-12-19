import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement } from '../../../e2e-utils';

const MENU = `
<empty-tortilla-dropdown-menu label="Options">
  <empty-tortilla-menu-item value="edit">Edit</empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="duplicate">Duplicate</empty-tortilla-menu-item>
  <empty-tortilla-menu-item value="delete">Delete</empty-tortilla-menu-item>
</empty-tortilla-dropdown-menu>
<div style="height: 240px"></div>
<button id="after">After</button>
`;

const ITEM = '[data-empty-tortilla-component-name="menu-item"]';

test.describe('empty-tortilla-dropdown-menu', () => {
  test('is closed by default and opens on click with focus on the first item', async ({ page }) => {
    await setContent(page, MENU);
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await page.locator('[data-part="trigger-button"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await expect(page.locator('[data-part="trigger-button"]')).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await expect(page.locator(ITEM).first()).toBeFocused();
  });

  test('ArrowDown/ArrowUp on the trigger open with focus on the first/last item', async ({
    page,
  }) => {
    await setContent(page, MENU);
    await page.locator('[data-part="trigger-button"]').focus();
    await page.keyboard.press('ArrowUp');
    await expect(page.locator(ITEM).nth(2)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await expect(page.locator('[data-part="trigger-button"]')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator(ITEM).nth(0)).toBeFocused();
  });

  test('Enter on an item emits emptyTortillaDropdownMenuSelect, closes and returns focus', async ({
    page,
  }) => {
    await setContent(page, MENU);
    const getEvents = await spyOnEvent(page, 'emptyTortillaDropdownMenuSelect');
    await page.locator('[data-part="trigger-button"]').click();
    await expect(page.locator(ITEM).first()).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    const events = (await getEvents()) as Array<{ value: string }>;
    expect(events.map((e) => e.value)).toEqual(['duplicate']);
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await expect(page.locator('[data-part="trigger-button"]')).toBeFocused();
  });

  test('an outside click closes; Tab out closes without stealing the Tab', async ({ page }) => {
    await setContent(page, MENU);
    await page.locator('[data-part="trigger-button"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.locator('#after').click();
    await expect(page.locator('[data-part="panel"]')).toBeHidden();

    await page.locator('[data-part="trigger-button"]').click();
    await expect(page.locator(ITEM).first()).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('[data-part="panel"]')).toBeHidden();
    await expect(page.locator('#after')).toBeFocused();
  });

  test('a custom trigger is wired the same way', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-dropdown-menu menu-label="More">
        <button slot="trigger" id="mine">⋯</button>
        <empty-tortilla-menu-item value="a">A</empty-tortilla-menu-item>
      </empty-tortilla-dropdown-menu>`,
    );
    // The menu-button glue reaches a consumer's own trigger too (APG Menu Button).
    await expect(page.locator('#mine')).toHaveAttribute('aria-haspopup', 'menu');
    await page.locator('#mine').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await expect(page.locator('#mine')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator(ITEM).first()).toBeFocused();
  });

  test('a wrapper trigger gets aria-haspopup on its inner button', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-dropdown-menu menu-label="More">
        <empty-tortilla-button slot="trigger">More</empty-tortilla-button>
        <empty-tortilla-menu-item value="a">A</empty-tortilla-menu-item>
      </empty-tortilla-dropdown-menu>`,
    );
    const inner = page.locator('empty-tortilla-button button');
    await expect(inner).toHaveAttribute('aria-haspopup', 'menu');
    await expect(page.locator('empty-tortilla-button')).not.toHaveAttribute('aria-haspopup');
  });

  test('a custom trigger keeps an aria-haspopup it already has', async ({ page }) => {
    await setContent(
      page,
      `<empty-tortilla-dropdown-menu menu-label="More">
        <button slot="trigger" id="mine" aria-haspopup="true">⋯</button>
        <empty-tortilla-menu-item value="a">A</empty-tortilla-menu-item>
      </empty-tortilla-dropdown-menu>`,
    );
    await expect(page.locator('#mine')).toHaveAttribute('aria-haspopup', 'true');
  });

  test('axe audit passes — closed and open', async ({ page }) => {
    await setContent(page, MENU);
    expect((await runAxe(page)).violations).toEqual([]);
    await page.locator('[data-part="trigger-button"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    expect((await runAxe(page)).violations).toEqual([]);
  });

  test('visual: dropdown-menu-open', async ({ page }) => {
    await setContent(page, MENU);
    await page.locator('[data-part="trigger-button"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await expect(page).toHaveScreenshot('dropdown-menu-open.png');
  });
});

test.describe('empty-tortilla-dropdown-menu after a DOM move or a late item', () => {
  test('a re-ordered row still opens on click', async ({ page }) => {
    await setContent(page, MENU);
    await moveElement(page, 'empty-tortilla-dropdown-menu');
    await page.locator('[data-part="trigger-button"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await expect(page.locator(ITEM).first()).toBeFocused();
  });

  test('an item appended after load joins the closed menu, last in order', async ({ page }) => {
    await setContent(page, MENU);
    await page.locator('empty-tortilla-dropdown-menu').evaluate((dd) => {
      for (const label of ['Archive', 'Share']) {
        const item = document.createElement('empty-tortilla-menu-item');
        item.setAttribute('value', label.toLowerCase());
        item.textContent = label;
        dd.appendChild(item);
      }
    });
    // Hidden with the closed menu, not a stray menuitem next to the trigger.
    await expect(page.locator(ITEM, { hasText: 'Archive' })).toBeHidden();
    await expect
      .poll(() =>
        page.evaluate(() =>
          Array.from(document.querySelectorAll('[role="menuitem"]')).every((i) =>
            i.closest('[role="menu"]'),
          ),
        ),
      )
      .toBe(true);
    expect((await runAxe(page)).violations).toEqual([]);
    await page.locator('[data-part="trigger-button"]').click();
    await expect(page.locator('[role="menu"] [role="menuitem"]')).toHaveText([
      'Edit',
      'Duplicate',
      'Delete',
      'Archive',
      'Share',
    ]);
    // Opening moves focus in a frame later; End before that lands on the trigger.
    await expect(page.locator(ITEM).first()).toBeFocused();
    await page.keyboard.press('End');
    await expect(page.locator('[role="menuitem"]', { hasText: 'Share' })).toBeFocused();
  });

  test('an item appended while the menu is open lands inside the menu', async ({ page }) => {
    await setContent(page, MENU);
    await page.locator('[data-part="trigger-button"]').click();
    await expect(page.locator('[data-part="panel"]')).toBeVisible();
    await page.locator('empty-tortilla-dropdown-menu').evaluate((dd) => {
      const item = document.createElement('empty-tortilla-menu-item');
      item.setAttribute('value', 'archive');
      item.textContent = 'Archive';
      dd.appendChild(item);
    });
    await expect(page.locator('[role="menu"] [role="menuitem"]')).toHaveText([
      'Edit',
      'Duplicate',
      'Delete',
      'Archive',
    ]);
  });

  test('disabled: a custom trigger does not open the menu and says it is disabled', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-dropdown-menu disabled>
         <button slot="trigger" id="t">Actions</button>
         <empty-tortilla-menu-item value="delete">Delete</empty-tortilla-menu-item>
       </empty-tortilla-dropdown-menu>`,
    );
    const getOpen = await spyOnEvent(page, 'emptyTortillaDropdownMenuOpen');
    await expect(page.locator('#t')).toHaveAttribute('aria-disabled', 'true');
    // aria-disabled: Playwright refuses to click it, so the events go in directly.
    await page.locator('#t').dispatchEvent('click');
    await page.locator('#t').focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await page.locator('empty-tortilla-dropdown-menu').evaluate((el: any) => el.show());
    await expect(page.locator('[role="menu"]')).toBeHidden();
    expect(await getOpen()).toEqual([]);
    await page.locator('empty-tortilla-dropdown-menu').evaluate((el: any) => (el.disabled = false));
    await expect(page.locator('#t')).not.toHaveAttribute('aria-disabled', 'true');
    await page.locator('#t').click();
    await expect(page.locator('[role="menu"]')).toBeVisible();
  });

  test('a custom trigger swapped for a new element gets the menu-button ARIA again', async ({
    page,
  }) => {
    await setContent(
      page,
      `<empty-tortilla-dropdown-menu>
         <button slot="trigger" id="old">Actions</button>
         <empty-tortilla-menu-item value="a">A</empty-tortilla-menu-item>
       </empty-tortilla-dropdown-menu>`,
    );
    await page.evaluate(() => {
      const old = document.getElementById('old')!;
      const next = document.createElement('button');
      next.slot = 'trigger';
      next.id = 'new';
      next.textContent = 'More actions';
      old.replaceWith(next);
    });
    await expect(page.locator('#new')).toHaveAttribute('aria-haspopup', 'menu');
    await page.locator('#new').click();
    await expect(page.locator('[role="menu"]')).toBeVisible();
    await expect(page.locator('#new')).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(page.locator('#new')).toBeFocused();
  });

  test('emits nothing at load; Open and Close once each for an open set from outside', async ({
    page,
  }) => {
    await page.addInitScript(
      (names: string[]) => {
        (window as any).__seen = [];
        for (const name of names)
          document.addEventListener(name, () => (window as any).__seen.push(name));
      },
      ['emptyTortillaDropdownMenuOpen', 'emptyTortillaDropdownMenuClose'],
    );
    await setContent(
      page,
      `<empty-tortilla-dropdown-menu label="Options" default-open>
         <empty-tortilla-menu-item value="a">A</empty-tortilla-menu-item>
       </empty-tortilla-dropdown-menu>`,
    );
    await expect(page.locator('[role="menu"]')).toBeVisible();
    expect(await page.evaluate(() => (window as any).__seen)).toEqual([]);
    const el = page.locator('empty-tortilla-dropdown-menu');
    await el.evaluate((e: any) => (e.open = false));
    await expect(page.locator('[role="menu"]')).toBeHidden();
    await el.evaluate((e: any) => (e.open = true));
    await expect(page.locator('[role="menu"]')).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => (window as any).__seen))
      .toEqual(['emptyTortillaDropdownMenuClose', 'emptyTortillaDropdownMenuOpen']);
  });
});
