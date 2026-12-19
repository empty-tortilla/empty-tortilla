import { test, expect } from '../../../e2e-fixtures';
import { setContent, runAxe, spyOnEvent, moveElement } from '../../../e2e-utils';
import { paintedFrames, statesOf } from '../../../e2e-frames';
import { dispatchKey } from '../../../e2e-keys';

const BASIC = `
  <style>[data-part="list"] { display: flex; gap: 4px; }</style>
  <empty-tortilla-menubar aria-label="Main">
    <empty-tortilla-menubar-menu value="file" trigger-text="File">
      <empty-tortilla-menu-item value="new">New</empty-tortilla-menu-item>
      <empty-tortilla-menu-item value="open">Open</empty-tortilla-menu-item>
      <empty-tortilla-menu-item value="save" disabled>Save</empty-tortilla-menu-item>
    </empty-tortilla-menubar-menu>
    <empty-tortilla-menubar-menu value="edit" trigger-text="Edit">
      <empty-tortilla-menu-item value="undo">Undo</empty-tortilla-menu-item>
      <empty-tortilla-menu-item value="redo">Redo</empty-tortilla-menu-item>
    </empty-tortilla-menubar-menu>
    <empty-tortilla-menubar-menu value="view" trigger-text="View">
      <empty-tortilla-menu-item value="zoom-in">Zoom In</empty-tortilla-menu-item>
    </empty-tortilla-menubar-menu>
  </empty-tortilla-menubar>
`;

test.describe('empty-tortilla-menubar', () => {
  test('renders its outer element and list parts', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(
      page.locator('[data-empty-tortilla-component-name="menubar"]').first(),
    ).toBeVisible();
    await expect(page.locator('[data-part="list"]')).toBeVisible();
    await expect(page.locator('button[data-part="trigger-button"]')).toHaveCount(3);
  });

  test('value follows the open menu, and Change carries it', async ({ page }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaMenubarChange');
    const triggers = page.locator('button[data-part="trigger-button"]');
    await triggers.first().click();
    await expect(page.locator('[data-part="panel"]:not([hidden])')).toBeVisible();
    expect(
      await page.evaluate(() => (document.querySelector('empty-tortilla-menubar') as any).value),
    ).toBe('file');
    await triggers.nth(1).click();
    await triggers.nth(1).click();
    await expect(page.locator('[data-part="panel"]:not([hidden])')).toHaveCount(0);
    // A click on another trigger closes the open menu (an outside press for it), then opens its own.
    expect(await getEvents()).toEqual(['file', null, 'edit', null]);
  });

  test('defaultValue opens a menu at load and fires nothing; value from script fires nothing', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as any).__events = [];
      document.addEventListener('emptyTortillaMenubarChange', (e) =>
        (window as any).__events.push((e as CustomEvent).detail),
      );
    });
    await setContent(
      page,
      BASIC.replace('aria-label="Main"', 'aria-label="Main" default-value="edit"'),
    );
    const triggers = page.locator('button[data-part="trigger-button"]');
    await expect(triggers.nth(1)).toHaveAttribute('aria-expanded', 'true');
    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-menubar') as any).value = 'view';
    });
    await expect(triggers.nth(2)).toHaveAttribute('aria-expanded', 'true');
    await expect(triggers.nth(1)).toHaveAttribute('aria-expanded', 'false');
    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-menubar') as any).value = null;
    });
    await expect(page.locator('[data-part="panel"]:not([hidden])')).toHaveCount(0);
    expect(await page.evaluate(() => (window as any).__events)).toEqual([]);
  });

  test('a prevented Change keeps the menus as they were', async ({ page }) => {
    await setContent(page, BASIC);
    await page.evaluate(() =>
      document
        .querySelector('empty-tortilla-menubar')!
        .addEventListener('emptyTortillaMenubarChange', (e) => e.preventDefault()),
    );
    const trigger = page.locator('button[data-part="trigger-button"]').first();
    await trigger.click();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('[data-part="panel"]:not([hidden])')).toHaveCount(0);
    expect(
      await page.evaluate(() => (document.querySelector('empty-tortilla-menubar') as any).value),
    ).toBeNull();
  });

  test('a host aria-label moves onto the menubar', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('empty-tortilla-menubar')).not.toHaveAttribute('aria-label');
    await expect(page.getByRole('menubar', { name: 'Main' })).toBeVisible();
  });

  test('list has role="menubar"', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page.locator('[data-part="list"]')).toHaveAttribute('role', 'menubar');
  });

  test('clicking a trigger opens its panel', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('button[data-part="trigger-button"]').first().click();
    await expect(page.locator('[data-part="panel"]:not([hidden])')).toBeVisible();
    await expect(page.locator('button[data-part="trigger-button"]').first()).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  test('panel has role="menu"', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('button[data-part="trigger-button"]').first().click();
    await expect(page.locator('[data-part="panel"]:not([hidden]) [role="menu"]')).toBeVisible();
  });

  test('clicking same trigger closes panel', async ({ page }) => {
    await setContent(page, BASIC);
    const trigger = page.locator('button[data-part="trigger-button"]').first();
    await trigger.click();
    await expect(page.locator('[data-part="panel"]:not([hidden])')).toBeVisible();
    await trigger.click();
    await expect(page.locator('[data-part="panel"]:not([hidden])')).not.toBeVisible();
  });

  test('a menu closed and reopened renders its items again', async ({ page }) => {
    await setContent(page, BASIC);
    const trigger = page.locator('button[data-part="trigger-button"]').first();
    await trigger.click();
    await expect(page.locator('[data-part="panel"]:not([hidden])').first()).toBeVisible();
    await expect(page.locator('[data-empty-tortilla-component-name="menu-item"]')).toHaveCount(6);
    await trigger.click();
    await expect(page.locator('[data-part="panel"]:not([hidden])').first()).toBeHidden();
    await trigger.click();
    await expect(page.locator('[data-part="panel"]:not([hidden])').first()).toBeVisible();
    await expect(
      page
        .locator('[data-part="panel"]')
        .first()
        .locator('[data-empty-tortilla-component-name="menu-item"]'),
    ).toHaveCount(3);
  });

  test('clicking second trigger closes first and opens second', async ({ page }) => {
    await setContent(page, BASIC);
    const triggers = page.locator('button[data-part="trigger-button"]');
    await triggers.nth(0).click();
    await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'true');
    await triggers.nth(1).click();
    await expect(triggers.nth(0)).toHaveAttribute('aria-expanded', 'false');
    await expect(triggers.nth(1)).toHaveAttribute('aria-expanded', 'true');
  });

  test('clicking a menu item emits emptyTortillaMenubarSelect and closes menu', async ({
    page,
  }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaMenubarSelect');
    await page.locator('button[data-part="trigger-button"]').first().click();
    await page.locator('[data-empty-tortilla-component-name="menu-item"]').first().click();
    const events = await getEvents();
    expect(events.length).toBe(1);
    expect((events[0] as any).value).toBe('new');
    await expect(page.locator('[data-part="panel"]:not([hidden])')).not.toBeVisible();
  });

  test('disabled item does not emit emptyTortillaMenubarSelect', async ({ page }) => {
    await setContent(page, BASIC);
    const getEvents = await spyOnEvent(page, 'emptyTortillaMenubarSelect');
    await page.locator('button[data-part="trigger-button"]').first().click();
    // Wait for the panel to finish rendering before trying to interact with items
    await expect(page.locator('[data-part="panel"]:not([hidden])')).toBeVisible();
    // "Save" is the third item and is disabled — force bypasses Playwright's aria-disabled check
    await page
      .locator('[data-empty-tortilla-component-name="menu-item"]')
      .nth(2)
      .click({ force: true });
    const events = await getEvents();
    expect(events.length).toBe(0);
  });

  test('one Tab stop: Tab leaves the bar in a single press', async ({ page }) => {
    await setContent(page, `${BASIC}<button id="after">After</button>`);
    await page.locator('button[data-part="trigger-button"]').first().focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#after')).toBeFocused();
  });

  test('ArrowRight moves focus to next trigger', async ({ page }) => {
    await setContent(page, BASIC);
    const triggers = page.locator('button[data-part="trigger-button"]');
    await triggers.nth(0).click();
    await expect(triggers.nth(0)).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await page.evaluate(() => window.focus());
    await expect(triggers.nth(1)).toBeFocused();
  });

  test('ArrowLeft moves focus to previous trigger', async ({ page }) => {
    await setContent(page, BASIC);
    const triggers = page.locator('button[data-part="trigger-button"]');
    await triggers.nth(1).click();
    await expect(triggers.nth(1)).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await page.evaluate(() => window.focus());
    await expect(triggers.nth(0)).toBeFocused();
  });

  test('ArrowRight wraps from last to first trigger', async ({ page }) => {
    await setContent(page, BASIC);
    const triggers = page.locator('button[data-part="trigger-button"]');
    // Use click (not .focus()) to ensure the browser window is also focused
    await triggers.nth(2).click();
    await expect(triggers.nth(2)).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await page.evaluate(() => window.focus());
    await expect(triggers.nth(0)).toBeFocused();
  });

  test('ArrowDown on trigger opens panel and focuses first item', async ({ page }) => {
    await setContent(page, BASIC);
    const triggers = page.locator('button[data-part="trigger-button"]');
    // Click to focus the trigger (does NOT auto-move focus to items)
    await triggers.nth(0).click();
    await expect(triggers.nth(0)).toBeFocused();
    // Close the panel (it opened from click)
    await triggers.nth(0).click();
    await expect(triggers.nth(0)).toBeFocused();
    // Now use keyboard ArrowDown — this opens panel AND focuses first item
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-part="panel"]:not([hidden])')).toBeVisible();
    await page.evaluate(() => window.focus());
    await expect(
      page.locator('[data-empty-tortilla-component-name="menu-item"]').first(),
    ).toBeFocused();
  });

  test('Escape closes open panel', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('button[data-part="trigger-button"]').first().click();
    await expect(page.locator('[data-part="panel"]:not([hidden])')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-part="panel"]:not([hidden])')).not.toBeVisible();
  });

  test('ArrowDown/Up cycles through items in open panel', async ({ page }) => {
    await setContent(page, BASIC);
    const triggers = page.locator('button[data-part="trigger-button"]');
    // Click to open panel; trigger retains focus (no auto-focus to items on click)
    await triggers.first().click();
    await expect(triggers.first()).toBeFocused();
    // Wait for the panel to finish rendering so _getItems() can find items
    await expect(page.locator('[data-part="panel"]:not([hidden])')).toBeVisible();
    // ArrowDown from focused trigger enters the panel and focuses first item (synchronous)
    await page.keyboard.press('ArrowDown');
    const items = page.locator('[data-empty-tortilla-component-name="menu-item"]');
    await expect(items.nth(0)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(items.nth(1)).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(items.nth(0)).toBeFocused();
  });

  test('ArrowRight from inside an open menu skips a disabled menu', async ({ page }) => {
    await setContent(
      page,
      BASIC.replace(
        'value="edit" trigger-text="Edit"',
        'value="edit" trigger-text="Edit" disabled',
      ),
    );
    const triggers = page.locator('button[data-part="trigger-button"]');
    await triggers.first().focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[role="menuitem"]', { hasText: 'New' })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(triggers.nth(2)).toBeFocused();
    await expect(page.locator('empty-tortilla-menubar-menu[value="view"]')).toHaveAttribute(
      'data-state',
      'open',
    );
    await expect(page.locator('empty-tortilla-menubar-menu[value="edit"]')).toHaveAttribute(
      'data-state',
      'closed',
    );
    await expect(page.locator('[role="menuitem"]', { hasText: 'Undo' })).toBeHidden();
  });

  test('Enter and Space on a trigger open the menu with focus on its first item', async ({
    page,
  }) => {
    await setContent(page, BASIC);
    const file = page.locator('button[data-part="trigger-button"]').first();
    await file.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[role="menuitem"]', { hasText: 'New' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(file).toBeFocused();
    await expect(page.locator('[data-part="panel"]:not([hidden])')).toHaveCount(0);
    await page.keyboard.press(' ');
    await expect(page.locator('[role="menuitem"]', { hasText: 'New' })).toBeFocused();
  });

  test('a mouse click opens the menu and leaves focus on the trigger', async ({ page }) => {
    await setContent(page, BASIC);
    const file = page.locator('button[data-part="trigger-button"]').first();
    await file.click();
    await expect(page.locator('[data-part="panel"]:not([hidden])')).toBeVisible();
    // negative check: focus does not move into the menu
    await page.waitForTimeout(100);
    await expect(page.locator('[role="menuitem"]', { hasText: 'New' })).not.toBeFocused();
  });

  test('Alt/Ctrl/Meta + arrows on a trigger or an item are left to the browser', async ({
    page,
  }) => {
    await setContent(page, BASIC);
    const file = page.locator('button[data-part="trigger-button"]').first();
    await file.focus();
    expect(await dispatchKey(file, { key: 'ArrowRight', altKey: true })).toBe(false);
    expect(await dispatchKey(file, { key: 'ArrowLeft', metaKey: true })).toBe(false);
    expect(await dispatchKey(file, { key: 'End', ctrlKey: true })).toBe(false);
    await expect(file).toBeFocused();
    await page.keyboard.press('ArrowDown');
    const item = page.locator('[role="menuitem"]', { hasText: 'New' });
    await expect(item).toBeFocused();
    expect(await dispatchKey(item, { key: 'ArrowRight', altKey: true })).toBe(false);
    expect(await dispatchKey(item, { key: 'ArrowLeft', metaKey: true })).toBe(false);
    await expect(item).toBeFocused();
    await expect(page.locator('empty-tortilla-menubar-menu[value="file"]')).toHaveAttribute(
      'data-state',
      'open',
    );
  });

  test('axe audit passes — closed', async ({ page }) => {
    await setContent(page, BASIC);
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('axe audit passes — open menu', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('button[data-part="trigger-button"]').first().click();
    const results = await runAxe(page);
    expect(results.violations).toEqual([]);
  });

  test('visual: menubar-closed', async ({ page }) => {
    await setContent(page, BASIC);
    await expect(page).toHaveScreenshot('menubar-closed.png');
  });

  test('visual: menubar-open', async ({ page }) => {
    await setContent(page, BASIC);
    await page.locator('button[data-part="trigger-button"]').first().click();
    await expect(page.locator('[data-part="panel"]:not([hidden])')).toBeVisible();
    await expect(page).toHaveScreenshot('menubar-open.png');
  });
});

test.describe('empty-tortilla-menubar menus changing after load', () => {
  const trigger = (page: import('@playwright/test').Page, text: string) =>
    page.locator('button[data-part="trigger-button"]', { hasText: text });

  test('disabling the menu that holds the Tab stop moves the stop, so Tab still enters the bar', async ({
    page,
  }) => {
    await setContent(
      page,
      `<button id="before">Before</button>${BASIC}<button id="after">After</button>`,
    );
    await trigger(page, 'Edit').focus();
    await page.locator('#before').focus();
    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-menubar-menu[value="edit"]') as any).disabled = true;
    });
    await expect(trigger(page, 'File')).toHaveAttribute('tabindex', '0');
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await expect(trigger(page, 'File')).toBeFocused();
  });

  test('a menu appended after load sits inside the menubar with tabindex -1', async ({ page }) => {
    await setContent(page, BASIC);
    await page.evaluate(() => {
      const m = document.createElement('empty-tortilla-menubar-menu');
      m.setAttribute('value', 'help');
      m.setAttribute('trigger-text', 'Help');
      m.innerHTML = '<empty-tortilla-menu-item value="about">About</empty-tortilla-menu-item>';
      document.querySelector('empty-tortilla-menubar')!.appendChild(m);
    });
    await expect(trigger(page, 'Help')).toHaveAttribute('tabindex', '-1');
    expect(
      await page.evaluate(
        () =>
          !!document
            .querySelector('empty-tortilla-menubar-menu[value="help"]')!
            .closest('[role="menubar"]'),
      ),
    ).toBe(true);
    await expect(page.locator('[role="menubar"] button[data-part="trigger-button"]')).toHaveText([
      'File',
      'Edit',
      'View',
      'Help',
    ]);
  });

  test('after the bar is moved, disabling the menu with the Tab stop still moves the stop', async ({
    page,
  }) => {
    await setContent(page, BASIC);
    await trigger(page, 'Edit').focus();
    await moveElement(page, 'empty-tortilla-menubar');
    await page.evaluate(() => {
      (document.querySelector('empty-tortilla-menubar-menu[value="edit"]') as any).disabled = true;
    });
    await expect(trigger(page, 'File')).toHaveAttribute('tabindex', '0');
  });
});

test.describe('empty-tortilla-menubar — the first painted frame (2026-11-22)', () => {
  test('a menubar built inside an animation frame paints its open menu placed under its trigger', async ({
    page,
  }) => {
    const markup = `<empty-tortilla-menubar aria-label="App" default-value="edit">
      <empty-tortilla-menubar-menu value="file" trigger-text="File">
        <empty-tortilla-menu-item value="new">New</empty-tortilla-menu-item>
      </empty-tortilla-menubar-menu>
      <empty-tortilla-menubar-menu value="edit" trigger-text="Edit">
        <empty-tortilla-menu-item value="undo">Undo</empty-tortilla-menu-item>
      </empty-tortilla-menubar-menu>
    </empty-tortilla-menubar>`;
    // Loads the components' code first (the lazy build fetches it on first use).
    await setContent(page, `<div id="host">${markup}</div>`);
    const painted = await paintedFrames(page, markup, () => {
      const menus = Array.from(document.querySelectorAll('#host empty-tortilla-menubar-menu'));
      const shown = (el: Element | null) =>
        !!el?.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true });
      if (
        !menus.length ||
        !menus.every((m) => shown(m.querySelector('[data-part="trigger-button"]')))
      )
        return null;
      return menus.map((m) => {
        const panel = m.querySelector('[data-part="panel"]');
        if (!shown(panel)) return 'closed';
        const p = panel!.getBoundingClientRect();
        const t = m.querySelector('[data-part="trigger-button"]')!.getBoundingClientRect();
        return Math.round(p.top) >= Math.round(t.bottom) &&
          Math.round(p.left) === Math.round(t.left)
          ? 'open, placed'
          : 'open, in flow';
      });
    });
    // In the custom-elements build (Storybook, the wrappers) the open menu's popover used to
    // place its panel a frame after it first painted: one frame in flow, across the bar. The
    // lazy build happened to open it after load, which the popover places in its render.
    expect(statesOf(painted)).toEqual([['closed', 'open, placed']]);
  });
});
